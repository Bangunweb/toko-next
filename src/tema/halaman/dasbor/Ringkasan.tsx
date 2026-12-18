'use client';
// Dasbor/Ringkasan: saldo, perkiraan hari, aksi cepat, pesanan terakhir, pemakaian 7 hari. MILIK ANDA.
import type { Customer, Order, Usage } from '@bangunweb/toko';
import Link from 'next/link';
import { angka, ringkas } from '@/inti/format';
import { useMuat } from '@/inti/hooks';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Ikon, type NamaIkon } from '../../ikon';
import { BannerVerifikasi, BarisPesanan, GrafikBatang, JudulDasbor, Kosong, KotakGalat, Memuat } from '../../Komponen';

const AKSI: [string, NamaIkon, string][] = [
  ['/dasbor/isi-saldo', 'isi', 'dasbor.aksi.isi'],
  ['/dasbor/kunci', 'kunci', 'dasbor.aksi.kunci'],
  ['/dasbor/chat', 'chat', 'dasbor.aksi.chat'],
  ['/model', 'model', 'dasbor.aksi.model'],
];

export default function Ringkasan() {
  const { toko, sesi } = useSesi();
  const { data, galat, muatUlang } = useMuat<[Customer, { orders: Order[] }, Usage | null]>(
    () => Promise.all([toko.me.get(), toko.orders.list({ limit: 5 }), toko.me.usage({ days: 7 }).catch(() => null)]),
    [toko],
  );
  const nama = data?.[0].name || sesi?.customer.name || '';
  const kepala = <JudulDasbor judul={t('dasbor.halo', { nama })} sub={t('dasbor.sub')} />;
  if (galat)
    return (
      <>
        {kepala}
        <KotakGalat galat={galat} ulang={muatUlang} />
      </>
    );
  if (!data)
    return (
      <>
        {kepala}
        <Memuat baris={3} />
        <Memuat baris={4} />
      </>
    );
  const [p, pesanan, pakai] = data;
  const b = p.balance;

  return (
    <>
      {kepala}
      {p.email_verified ? null : <BannerVerifikasi />}
      <div className="kartu kartu-isi saldo">
        <div>
          <div className="saldo-label">{t('dasbor.saldo')}</div>
          <div className="saldo-angka" data-uji="saldo">
            {b.display || angka(b.tokens)}
          </div>
          <p className="saldo-sub">
            {b.days_left === null || b.days_left === undefined
              ? t('dasbor.perkiraan_kosong')
              : b.days_left > 365
                ? t('dasbor.perkiraan_lama')
                : t('dasbor.perkiraan', { hari: angka(b.days_left) })}
          </p>
        </div>
        <div className="saldo-aksi">
          <Link className="tombol tombol-utama" href="/dasbor/isi-saldo">
            <Ikon nama="tambah" kelas="ikon-kecil" />
            {t('dasbor.isi_saldo')}
          </Link>
          <Link className="tombol" href="/dasbor/kunci">
            {t('dasbor.buat_kunci')}
          </Link>
        </div>
      </div>
      {pakai ? (
        <div className="kartu statistik">
          <div>
            <span>{t('dasbor.permintaan')}</span>
            <strong>{angka(pakai.requests)}</strong>
          </div>
          <div>
            <span>{t('dasbor.token')}</span>
            <strong>{ringkas(pakai.tokens)}</strong>
          </div>
          <div>
            <span>{t('dasbor.biaya')}</span>
            <strong>{pakai.display || '-'}</strong>
          </div>
        </div>
      ) : null}
      <div className="aksi-cepat">
        {AKSI.map(([j, i, k]) => (
          <Link key={j} href={j}>
            <Ikon nama={i} />
            {t(k)}
          </Link>
        ))}
      </div>
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="kartu">
          <div className="kartu-kepala">
            <h2>{t('dasbor.pesanan_terakhir')}</h2>
            {pesanan.orders.length ? (
              <Link href="/dasbor/riwayat" className="kecil">
                {t('dasbor.lihat_semua')}
              </Link>
            ) : null}
          </div>
          {pesanan.orders.length ? (
            <ul className="daftar">
              {pesanan.orders.map((o) => (
                <BarisPesanan key={o.id} o={o} />
              ))}
            </ul>
          ) : (
            <Kosong ikon="riwayat" judul={t('dasbor.belum_pesanan')} isi={t('dasbor.belum_pesanan_sub')}>
              <Link className="tombol tombol-utama" href="/dasbor/isi-saldo">
                {t('dasbor.isi_saldo')}
              </Link>
            </Kosong>
          )}
        </section>
        {pakai ? (
          <section className="kartu">
            <div className="kartu-kepala">
              <h2>{t('dasbor.pemakaian_7')}</h2>
              <Link href="/dasbor/pemakaian" className="kecil">
                {t('dasbor.lihat_semua')}
              </Link>
            </div>
            <div className="kartu-isi">
              <GrafikBatang perHari={pakai.by_day} label={t('dasbor.pemakaian_7')} />
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
