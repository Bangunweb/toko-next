'use client';
// Dasbor/Ringkasan: saldo + perkiraan hari, pemakaian 7 hari, kunci aktif, grafik harian 7/30/90 hari (Rupiah bila
// server mengirim), model terbanyak, pesanan terakhir, sambungkan aplikasi. MILIK ANDA.
import type { ApiKey, Customer, Order, PackageList } from '@bangunweb/toko';
import Link from 'next/link';
import { useState } from 'react';
import { angka, ringkas, rupiah } from '@/inti/format';
import { useMuat } from '@/inti/hooks';
import { biayaTampil, contohModel, dataHarian, type ModelEtalase, type PemakaianEtalase } from '@/inti/katalog';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { GrafikHarian, LogoModel, SalinBaris, Segmen, TabelPesanan } from '../../Etalase';
import { Ikon } from '../../ikon';
import { useSaldoDasbor } from '../../KerangkaDasbor';
import { BannerVerifikasi, JudulDasbor, KotakGalat, Memuat } from '../../Komponen';

const BATAS_KUNCI = 50;

interface Data {
  pelanggan: Customer;
  pesanan: { orders: Order[] };
  pakai7: PemakaianEtalase | null;
  kunci: ApiKey[] | null;
  models: ModelEtalase[];
  paket: PackageList | { packages: [] };
}

export default function Ringkasan() {
  const { toko, store, sesi } = useSesi();
  const { ambil } = useSaldoDasbor();
  const baseUrl = store?.ai_base_url || `${toko.apiUrl}/v1`;
  const { data, galat, muatUlang } = useMuat<Data>(async () => {
    const [pelanggan, pesanan, pakai7, kunci, models, paket] = await Promise.all([
      ambil(),
      toko.orders.list({ limit: 4 }),
      toko.me.usage({ days: 7 }).catch(() => null),
      toko.keys.list().catch(() => null),
      toko.store.models().catch(() => []),
      toko.store.packages().catch(() => ({ packages: [] as [] })),
    ]);
    return {
      pelanggan,
      pesanan,
      pakai7: pakai7 as PemakaianEtalase | null,
      kunci,
      models: models as ModelEtalase[],
      paket,
    };
  }, [toko, ambil]);

  const nama = data?.pelanggan.name || sesi?.customer.name || '';
  const judul = (
    <JudulDasbor judul={t('dasbor.halo', { nama: String(nama).split(' ')[0] })} sub={t('dasbor.sub_v2')}>
      <Link className="tombol sembunyi-hp-kecil" href="/dasbor/chat">
        <Ikon nama="chat" kelas="ikon-kecil" />
        {t('dasbor.buka_playground')}
      </Link>
    </JudulDasbor>
  );
  if (galat)
    return (
      <>
        {judul}
        <KotakGalat galat={galat} ulang={muatUlang} />
      </>
    );
  if (!data)
    return (
      <>
        {judul}
        <Memuat baris={3} />
        <Memuat baris={5} />
      </>
    );

  const { pelanggan, pesanan, pakai7, kunci, models } = data;
  const perId = new Map(models.map((m) => [m.id, m]));
  const namaPaket = Object.fromEntries(data.paket.packages.map((p) => [p.slug, p.name]));
  const b = pelanggan.balance;
  const jumlahModel7 = (pakai7?.by_model || []).filter((m) => (m.requests || 0) > 0 || (m.tokens || 0) > 0).length;
  const nilaiModel = (x: { rupiah?: number | null; tokens?: number }) => x.rupiah ?? x.tokens ?? 0;
  const teratas = [...(pakai7?.by_model || [])].sort((x, y) => nilaiModel(y) - nilaiModel(x)).slice(0, 4);
  const maksTeratas = Math.max(1, ...teratas.map(nilaiModel));
  const contoh = contohModel(models, 'text');
  const kunciPertama = kunci?.[0];

  return (
    <>
      {judul}
      {pelanggan.email_verified ? null : <BannerVerifikasi />}
      <div className="stat-kisi">
        <section className="kartu stat">
          <div className="stat-label">
            <Ikon nama="dompet" />
            {t('dasbor.saldo')}
          </div>
          <div className="stat-angka" data-uji="saldo">
            {b?.display || angka(b?.tokens)}
          </div>
          <p className="stat-sub">
            {b?.days_left === null || b?.days_left === undefined
              ? t('dasbor.perkiraan_kosong')
              : b.days_left > 365
                ? t('dasbor.perkiraan_lama')
                : t('dasbor.perkiraan_v2', { hari: angka(b.days_left) })}
          </p>
          <div className="stat-aksi">
            <Link className="tombol tombol-utama tombol-kecil" href="/dasbor/isi-saldo">
              {t('dasbor.isi_saldo')}
            </Link>
            <Link className="tombol tombol-kecil" href="/harga">
              {t('dasbor.lihat_paket')}
            </Link>
          </div>
        </section>
        <section className="kartu stat">
          <div className="stat-label">
            <Ikon nama="grafik" />
            {t('dasbor.pemakaian_7')}
          </div>
          <div className="stat-angka">
            {pakai7 ? (typeof pakai7.rupiah === 'number' ? rupiah(pakai7.rupiah) : pakai7.display || '-') : '-'}
          </div>
          <p className="stat-sub">
            {pakai7
              ? t('dasbor.ringkas_7', { permintaan: angka(pakai7.requests), model: angka(jumlahModel7) })
              : t('umum.gagal_muat')}
          </p>
        </section>
        <section className="kartu stat sembunyi-hp-kecil">
          <div className="stat-label">
            <Ikon nama="kunci" />
            {t('dasbor.kunci_aktif')}
          </div>
          <div className="stat-angka">{kunci ? angka(kunci.length) : '-'}</div>
          <p className="stat-sub">{t('dasbor.dari_batas', { n: BATAS_KUNCI })}</p>
          <Link className="tautan-panah" href="/dasbor/kunci">
            {t('dasbor.kelola_kunci')}
            <Ikon nama="panah" />
          </Link>
        </section>
      </div>

      <div className="dasbor-dua">
        <KartuGrafik pakai7={pakai7} />
        <section className="kartu">
          <div className="kartu-kepala">
            <h2>{t('dasbor.model_terbanyak')}</h2>
            <span className="redup kecil">{t('pemakaian.hari', { n: 7 })}</span>
          </div>
          {teratas.length ? (
            <ul className="model-teratas">
              {teratas.map((x) => {
                const m = perId.get(x.model || '');
                return (
                  <li key={x.model}>
                    <LogoModel x={m || { id: x.model, name: x.name || x.model }} />
                    <span className="nama">{x.name || m?.name || x.model}</span>
                    <span className="nilai">
                      <strong>{biayaTampil(x)}</strong>
                      {t('dasbor.n_permintaan', { n: angka(x.requests || 0) })}
                    </span>
                    <div className="meter">
                      <span style={{ width: `${Math.max(3, (nilaiModel(x) / maksTeratas) * 100)}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="kosong">
              <Ikon nama="grafik" />
              <span>{t('pemakaian.kosong')}</span>
            </div>
          )}
        </section>
      </div>

      <div className="dasbor-dua">
        <section className="kartu">
          <div className="kartu-kepala">
            <h2>{t('dasbor.pesanan_terakhir')}</h2>
            {pesanan.orders.length ? (
              <Link className="tautan-panah" href="/dasbor/riwayat">
                {t('dasbor.semua_riwayat')}
                <Ikon nama="panah" />
              </Link>
            ) : null}
          </div>
          {pesanan.orders.length ? (
            <TabelPesanan orders={pesanan.orders} namaPaket={namaPaket} ringkas />
          ) : (
            <div className="kosong">
              <Ikon nama="riwayat" />
              <strong>{t('dasbor.belum_pesanan')}</strong>
              <span>{t('dasbor.belum_pesanan_sub')}</span>
              <Link className="tombol tombol-utama" href="/dasbor/isi-saldo">
                {t('dasbor.isi_saldo')}
              </Link>
            </div>
          )}
        </section>
        <section className="kartu">
          <div className="kartu-isi" style={{ paddingBottom: 14 }}>
            <h2 style={{ fontSize: 17 }}>{t('dasbor.sambung_judul')}</h2>
            <p className="redup" style={{ marginTop: 4 }}>
              {t('dasbor.sambung_sub')}
            </p>
          </div>
          <div className="sambung">
            <SalinBaris label={t('beranda.base_url')} nilai={baseUrl} kelas="sambung-baris" />
            {kunciPertama ? (
              <div className="sambung-baris">
                <small>{t('dasbor.kunci')}</small>
                <code>{`${kunciPertama.masked} · ${kunciPertama.name}`}</code>
                <span className="redup kecil">{t('dasbor.tersamar')}</span>
              </div>
            ) : (
              <Link className="sambung-baris" href="/dasbor/kunci" style={{ color: 'inherit' }}>
                <small>{t('dasbor.kunci')}</small>
                <code>{t('dasbor.belum_kunci')}</code>
                <Ikon nama="panah" kelas="ikon-kecil" />
              </Link>
            )}
            {contoh ? <SalinBaris label={t('dasbor.model')} nilai={contoh.id} kelas="sambung-baris" /> : null}
            <Link className="tautan-panah" href="/panduan#kode" style={{ marginTop: 6 }}>
              {t('dasbor.lihat_kode')}
              <Ikon nama="panah" />
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

/** Kartu grafik pemakaian harian dengan pilihan 7/30/90 hari. */
function KartuGrafik({ pakai7 }: { pakai7: PemakaianEtalase | null }) {
  const { toko } = useSesi();
  const [hari, setHari] = useState(30);
  const u = useMuat<PemakaianEtalase>(
    async () => (hari === 7 && pakai7 ? pakai7 : ((await toko.me.usage({ days: hari })) as PemakaianEtalase)),
    [toko, hari, pakai7],
  );
  let isi = (
    <div style={{ padding: 22 }}>
      <Memuat baris={4} />
    </div>
  );
  if (u.galat)
    isi = (
      <div style={{ padding: 22 }}>
        <KotakGalat galat={u.galat} ulang={u.muatUlang} />
      </div>
    );
  else if (u.data && !u.memuat) {
    const { rupiah: pakaiRp, data } = dataHarian(u.data);
    const total = data.reduce((a, d) => a + d.nilai, 0);
    const tertinggi = Math.max(0, ...data.map((d) => d.nilai));
    const fmt = (n: number) => (pakaiRp ? rupiah(Math.round(n)) : `${ringkas(n)} token`);
    isi = (
      <>
        <div className="grafik-ringkas">
          <div>
            <small>{t('dasbor.total_n', { n: hari })}</small>
            <strong>{pakaiRp ? fmt(total) : u.data.display || fmt(total)}</strong>
          </div>
          <div>
            <small>{t('dasbor.rata_hari')}</small>
            <strong>{fmt(total / Math.max(1, data.length))}</strong>
          </div>
          <div>
            <small>{t('dasbor.tertinggi')}</small>
            <strong>{fmt(tertinggi)}</strong>
          </div>
        </div>
        <GrafikHarian
          data={data}
          label={t('dasbor.pemakaian_harian')}
          sumbu={(n) => (pakaiRp ? angka(n) : ringkas(n))}
        />
      </>
    );
  }
  return (
    <section className="kartu">
      <div className="kartu-kepala">
        <h2>{t('dasbor.pemakaian_harian')}</h2>
        <Segmen hari={hari} ubah={setHari} label={t('dasbor.pemakaian_harian')} />
      </div>
      {isi}
    </section>
  );
}
