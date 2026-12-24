'use client';
// Beranda "Etalase": hero cari model + harga mulai per jenis, kisi penyedia berlogo, etalase per jenis, blok developer
// (kode multi-endpoint), tabel paket + nominal bebas + kupon, kalkulator biaya, tiga langkah, FAQ, ajakan.
// Semua angka dari API; bonus paket dan kalkulator hanya perkiraan tampilan. MILIK ANDA.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, useState } from 'react';
import { angka, rupiah } from '@/inti/format';
import { useModel, usePaket } from '@/inti/hooks';
import {
  contohModel,
  hargaRingkas,
  hargaUrut,
  hitungPerJenis,
  type Jenis,
  type JenisKode,
  jenis,
  kelompokPenyedia,
  type ModelEtalase,
  media,
  nilaiSaldo,
  opsiMedia,
  type PaketEtalase,
  penyedia,
  termurahPerJenis,
  URUTAN,
  urlDetail,
} from '@/inti/katalog';
import { type BagianBeranda, Konfigurasi } from '@/inti/konfigurasi';
import type { DataPublik } from '@/inti/server';
import { useSesi } from '@/inti/sesi';
import { t, tDaftar } from '@/inti/teks';
import { IkonJenis, ikonJenis, KodeInteraktif, LogoModel, SalinBaris, TabelPaket, useAjak } from '../Etalase';
import { Ikon } from '../ikon';
import { Spanduk } from '../Promosi';

const strip = (n: number | null | undefined) => (typeof n === 'number' ? rupiah(n) : '-');

export default function Beranda({ awal }: { awal: DataPublik }) {
  const { toko, store, sesi } = useSesi();
  const router = useRouter();
  const ajak = useAjak();
  const dataPaket = usePaket(awal.paket).data;
  const models = (useModel(undefined, awal.models).data || []) as ModelEtalase[];
  const paket = (dataPaket?.packages || []) as PaketEtalase[];
  const masuk = !!sesi;
  const baseUrl = store?.ai_base_url || `${toko.apiUrl}/v1`;
  const perJenis = hitungPerJenis(models);
  const termurah = termurahPerJenis(models);
  const jenisAda = URUTAN.filter((j) => perJenis[j]);
  const daftarPenyedia = kelompokPenyedia(models);
  const bebas = store?.features?.custom_amount !== false ? dataPaket?.custom_amount : null;
  const minimum = Math.min(...paket.map((p) => p.price), ...(bebas?.min ? [bebas.min] : []), Number.POSITIVE_INFINITY);
  const [q, setQ] = useState('');
  const jenisTab = jenisAda.filter((j) => j !== 'embedding');
  const [pilihEtalase, setPilihEtalase] = useState<Jenis | null>(null);
  const jenisEtalase =
    pilihEtalase && jenisAda.includes(pilihEtalase) ? pilihEtalase : jenisAda.includes('text') ? 'text' : jenisAda[0];
  const adaPenyedia = daftarPenyedia.length > 1;
  // Susunan dari src/tema/tema.ts → beranda.urutan; latar abu berselang-seling mengikuti susunan itu.
  const kosong: Record<string, boolean> = { penyedia: !adaPenyedia, etalase: !jenisAda.length, paket: !paket.length };
  const tampil = Konfigurasi.bagianBeranda().filter((x) => !kosong[x]);
  const latar = (x: BagianBeranda) => `seksi${tampil.indexOf(x) % 2 === 0 ? ' seksi-abu' : ''}`;

  /* ---------- hero ---------- */
  const hero = (
    <section className="hero">
      <div className="wadah">
        <div>
          <div className="hero-lencana">
            {models.length ? (
              <span className="lencana">{t('beranda.lencana_model', { n: angka(models.length) })}</span>
            ) : null}
            <span className="lencana">{t('beranda.lencana_openai')}</span>
            <span className="lencana">{t('beranda.lencana_qris')}</span>
          </div>
          <h1 className="hero-judul">{store?.tagline || t('beranda.judul_cadangan')}</h1>
          <p className="hero-sub">{store?.description || t('beranda.sub_cadangan')}</p>
          {models.length ? (
            // biome-ignore lint/a11y/useSemanticElements: <form role="search"> sama dengan starter HTML
            <form
              className="hero-cari"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                const x = q.trim();
                router.push(x ? `/model?q=${encodeURIComponent(x)}` : '/model');
              }}
            >
              <Ikon nama="cari" />
              <input
                type="search"
                name="q"
                placeholder={t('beranda.cari_placeholder')}
                aria-label={t('beranda.cari_placeholder')}
                autoComplete="off"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <button className="tombol tombol-utama tombol-kecil" type="submit">
                {t('beranda.cari_tombol')}
              </button>
            </form>
          ) : (
            <div className="hero-aksi">
              <Link className="tombol tombol-utama tombol-besar" href={masuk ? '/dasbor' : '/daftar'}>
                {masuk ? t('nav.dasbor') : t('beranda.mulai')}
                <Ikon nama="panah" kelas="ikon-kecil" />
              </Link>
              <Link className="tombol tombol-besar" href="/harga">
                {t('beranda.lihat_harga')}
              </Link>
            </div>
          )}
          {jenisAda.length ? (
            <div className="chip-baris">
              {jenisAda.map((j) => (
                <Link key={j} className="chip" href={`/model?jenis=${j}`}>
                  <Ikon nama={ikonJenis(j)} />
                  {t(`model.jenis.${j}`)}
                  <b>{angka(perJenis[j])}</b>
                </Link>
              ))}
            </div>
          ) : null}
          <ul className="hero-poin">
            <li>
              <Ikon nama="centang" />
              {t('beranda.poin_daftar')}
            </li>
            {Number.isFinite(minimum) ? (
              <li>
                <Ikon nama="centang" />
                {t('beranda.poin_min', { min: rupiah(minimum) })}
              </li>
            ) : null}
            <li>
              <Ikon nama="centang" />
              {t('beranda.poin_aktif')}
            </li>
          </ul>
        </div>
        {jenisAda.length ? (
          <aside className="kartu harga-mulai" aria-label={t('beranda.harga_mulai')}>
            <div className="harga-mulai-kepala">
              <span>{t('beranda.harga_mulai')}</span>
              <span>{t('beranda.sudah_final')}</span>
            </div>
            <ul>
              {jenisAda
                .filter((j) => j !== 'embedding')
                .map((j) => {
                  const m = termurah[j];
                  const hr = m ? hargaRingkas(m) : null;
                  return (
                    <li key={j}>
                      <Link href={`/model?jenis=${j}`}>
                        <IkonJenis j={j} />
                        <div>
                          <strong>{t(`beranda.jenis_judul.${j}`)}</strong>
                          <small>{t('beranda.n_model', { n: angka(perJenis[j]) })}</small>
                        </div>
                        <div className="harga-mulai-nilai">
                          {hr ? (
                            <>
                              <strong>{hr.nilai}</strong>
                              <small>{hr.satuan}</small>
                            </>
                          ) : (
                            <span className="lencana">{t('beranda.lihat_di_model')}</span>
                          )}
                        </div>
                      </Link>
                    </li>
                  );
                })}
            </ul>
            <div className="harga-mulai-kaki">
              {typeof store?.payment_fee_percent === 'number'
                ? t('beranda.biaya_qris', { persen: String(store.payment_fee_percent).replace('.', ',') })
                : t('beranda.biaya_qris_umum')}
            </div>
          </aside>
        ) : null}
      </div>
    </section>
  );

  /* ---------- penyedia ---------- */
  const seksiPenyedia = adaPenyedia ? (
    <section className={latar('penyedia')} id="penyedia">
      <div className="wadah">
        <div className="seksi-kepala">
          <div>
            <span className="label-seksi">{t('beranda.penyedia_label')}</span>
            <h2 className="judul-seksi">{t('beranda.penyedia_judul', { n: daftarPenyedia.length })}</h2>
          </div>
          <Link className="tautan-panah" href="/model">
            {t('beranda.semua_model')}
            <Ikon nama="panah" />
          </Link>
        </div>
        <div className="kisi-penyedia">
          {daftarPenyedia.slice(0, 16).map((p) => (
            <Link key={p.kunci} href={`/model?penyedia=${encodeURIComponent(p.kunci)}`}>
              <LogoModel x={p} />
              <div>
                <strong>{p.nama}</strong>
                <small>{t('beranda.n_model', { n: p.jumlah })}</small>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  ) : null;

  /* ---------- etalase ---------- */
  /** Model unggulan sebuah jenis: satu per penyedia (urutan katalog toko), maksimal n. */
  function unggulan(j: Jenis, n: number) {
    const daftar = models.filter((m) => jenis(m) === j);
    const sudah = new Set<string>();
    const o: ModelEtalase[] = [];
    for (const m of daftar) {
      const k = penyedia(m).kunci;
      if (sudah.has(k)) continue;
      sudah.add(k);
      o.push(m);
      if (o.length >= n) break;
    }
    for (const m of daftar) {
      if (o.length >= n) break;
      if (!o.includes(m)) o.push(m);
    }
    return o;
  }

  function batasHemat(j: Jenis) {
    const harga = models
      .filter((m) => jenis(m) === j)
      .map(hargaUrut)
      .filter(Number.isFinite)
      .sort((a, b) => a - b);
    return harga.length >= 8 ? harga[Math.floor(harga.length * 0.25)] : Number.NEGATIVE_INFINITY;
  }

  function kartuModel(m: ModelEtalase, hemat: number) {
    const p = penyedia(m);
    return (
      <Link key={m.id} className="kartu-model" href={urlDetail(m)} aria-label={`${m.name} · ${p.nama || ''}`}>
        <div className="kartu-model-atas">
          <LogoModel x={m} kelas="logo-ai-besar" />
          {m.requires_purchase ? (
            <span className="lencana lencana-peringatan">{t('model.khusus_pembeli')}</span>
          ) : hargaUrut(m) <= hemat ? (
            <span className="lencana lencana-merek">{t('model.hemat')}</span>
          ) : null}
        </div>
        <h3>{m.name}</h3>
        <span className="mono">{m.id}</span>
        {media(m) ? (
          <div className="kartu-model-harga">
            <div>
              <small>{t('model.harga')}</small>
              <strong>{rupiah(m.price)}</strong>
            </div>
            <div>
              <small>{t('model.satuan')}</small>
              <strong>{m.unit_label || '-'}</strong>
            </div>
          </div>
        ) : (
          <div className="kartu-model-harga">
            <div>
              <small>{t('model.masuk')}</small>
              <strong>{strip(m.input_per_million)}</strong>
            </div>
            <div>
              <small>{t('model.keluar')}</small>
              <strong>{strip(m.output_per_million)}</strong>
            </div>
          </div>
        )}
        {media(m) ? null : <div className="kartu-model-satuan">{t('model.per_jt')}</div>}
      </Link>
    );
  }

  function daftarMedia(j: Jenis) {
    const daftar = models.filter((m) => jenis(m) === j);
    if (!daftar.length) return null;
    return (
      <section key={j} className="kartu daftar-media">
        <div className="kartu-kepala">
          <h3>
            <IkonJenis j={j} />
            {t(`model.jenis.${j}`)}
          </h3>
          <span className="lencana">{t('beranda.n_model', { n: daftar.length })}</span>
        </div>
        <ul>
          {daftar.slice(0, 3).map((m) => (
            <li key={m.id}>
              <Link href={urlDetail(m)}>
                <LogoModel x={m} />
                <span>{m.name}</span>
                <strong>{rupiah(m.price)}</strong>
                <small>{m.unit_label ? `/${m.unit_label.replace(/^per\s+/i, '')}` : ''}</small>
              </Link>
            </li>
          ))}
        </ul>
        <div className="kartu-kaki">
          <Link className="tautan-panah" href={`/model?jenis=${j}`}>
            {t('beranda.lihat_n_jenis', { n: daftar.length, jenis: t(`model.jenis.${j}`).toLowerCase() })}
            <Ikon nama="panah" />
          </Link>
        </div>
      </section>
    );
  }

  const hemat = jenisEtalase ? batasHemat(jenisEtalase) : Number.NEGATIVE_INFINITY;
  const jenisMedia = (['video', 'music', 'audio'] as Jenis[]).filter((j) => models.some((m) => jenis(m) === j));
  const seksiEtalase = jenisAda.length ? (
    <section className={latar('etalase')} id="etalase">
      <div className="wadah">
        <div className="etalase-kepala">
          <div>
            <span className="label-seksi">{t('beranda.etalase_label')}</span>
            <h2 className="judul-seksi">{t('beranda.etalase_judul')}</h2>
          </div>
          {jenisTab.length > 1 ? (
            // biome-ignore lint/a11y/useSemanticElements: kelompok tombol pilihan jenis (bukan fieldset)
            <div className="tab" role="group" aria-label={t('beranda.etalase_judul')}>
              {jenisTab.map((j) => (
                <button
                  key={j}
                  type="button"
                  aria-pressed={j === jenisEtalase}
                  data-jenis={j}
                  onClick={() => setPilihEtalase(j)}
                >
                  <Ikon nama={ikonJenis(j)} />
                  {t(`model.jenis.${j}`)}
                  <b>{angka(perJenis[j])}</b>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <div className="kisi-model">
            {jenisEtalase ? unggulan(jenisEtalase, 8).map((m) => kartuModel(m, hemat)) : null}
          </div>
          {jenisEtalase === 'text' && jenisMedia.length ? (
            <div className="kisi-media">{jenisMedia.map(daftarMedia)}</div>
          ) : null}
        </div>
      </div>
    </section>
  ) : null;

  /* ---------- developer ---------- */
  const jenisKode = (['text', 'image', 'music', 'video', 'audio'] as Jenis[])
    .filter((j) => perJenis[j])
    .map((j): [JenisKode, ModelEtalase | null] => [j, contohModel(models, j)]);
  const seksiDev = (
    <section className={latar('developer')} id="developer">
      <div className="wadah dev">
        <div>
          <span className="label-seksi">{t('beranda.dev_label')}</span>
          <h2>{t('beranda.dev_judul')}</h2>
          <p>{t('beranda.dev_sub')}</p>
          <SalinBaris label={t('beranda.base_url')} nilai={baseUrl} />
          <ul className="daftar-centang">
            {tDaftar<string>('beranda.dev_poin').map((x) => (
              <li key={x}>
                <Ikon nama="centang" />
                {x}
              </li>
            ))}
          </ul>
          <Link className="tautan-panah" href="/panduan">
            {t('beranda.buka_panduan')}
            <Ikon nama="panah" />
          </Link>
        </div>
        <KodeInteraktif
          base={baseUrl}
          jenis={jenisKode.length ? jenisKode : [['text', { id: 'nama-model' }]]}
          opsiKode={(_j, m) => opsiMedia(m)}
        />
      </div>
    </section>
  );

  /* ---------- harga ---------- */
  const seksiHarga =
    dataPaket && paket.length ? (
      <section className={latar('paket')} id="paket">
        <div className="wadah">
          <div className="seksi-kepala">
            <div>
              <span className="label-seksi">{t('beranda.paket_label')}</span>
              <h2 className="judul-seksi">{t('beranda.paket_judul_v2')}</h2>
              <p>{t('beranda.paket_sub_v2')}</p>
            </div>
          </div>
          <TabelPaket data={dataPaket} />
        </div>
      </section>
    ) : null;

  /* ---------- kalkulator + langkah ---------- */
  const seksiKalkulator = (
    <section className={latar('kalkulator')} id="kalkulator">
      <div className="wadah" style={{ display: 'grid', gap: 16 }}>
        <div className="seksi-kepala" style={{ marginBottom: 20 }}>
          <div>
            <span className="label-seksi">{t('beranda.kalkulator_label')}</span>
            <h2 className="judul-seksi">{t('beranda.kalkulator_judul')}</h2>
            <p>{t('beranda.kalkulator_sub')}</p>
          </div>
        </div>
        <Kalkulator models={models} paket={paket} ajak={ajak} />
        <ol className="langkah">
          {tDaftar<{ judul: string; isi: string }>('beranda.cara').map((c, i) => (
            <li key={c.judul}>
              <span className="langkah-no">{String(i + 1)}</span>
              <div>
                <h3>{c.judul}</h3>
                <p>{c.isi}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );

  /* ---------- FAQ & ajakan ---------- */
  const ajakan = (
    <div className="ajakan">
      <div>
        <h2>
          {Number.isFinite(minimum)
            ? t('beranda.ajakan_judul_min', { min: rupiah(minimum) })
            : t('beranda.ajakan_judul')}
        </h2>
        <p>{t('beranda.ajakan_sub_v2')}</p>
      </div>
      <div className="ajakan-aksi">
        <Link className="tombol tombol-utama" href={masuk ? '/dasbor/isi-saldo' : '/daftar'}>
          {masuk ? t('dasbor.isi_saldo') : t('nav.daftar_gratis')}
          <Ikon nama="panah" kelas="ikon-kecil" />
        </Link>
        <Link className="tombol" href="/model">
          {t('beranda.lihat_model')}
        </Link>
      </div>
    </div>
  );
  const seksiFaq = (
    <section className={latar('faq')} id="faq">
      <div className="wadah">
        <div className="seksi-kepala">
          <div>
            <span className="label-seksi">{t('beranda.faq_label')}</span>
            <h2 className="judul-seksi">{t('beranda.faq_judul')}</h2>
          </div>
        </div>
        <div className="faq">
          {tDaftar<{ t: string; j: string }>('beranda.faq').map((f, i) => (
            <details key={f.t} open={i === 0}>
              <summary>
                {f.t}
                <Ikon nama="tambah" />
              </summary>
              <p>{f.j}</p>
            </details>
          ))}
        </div>
        <div style={{ marginTop: 64 }}>{ajakan}</div>
      </div>
    </section>
  );

  const seksi = {
    penyedia: seksiPenyedia,
    etalase: seksiEtalase,
    developer: seksiDev,
    paket: seksiHarga,
    kalkulator: seksiKalkulator,
    faq: seksiFaq,
  };

  return (
    <>
      <Spanduk />
      {hero}
      {tampil.map((x) => (
        <Fragment key={x}>{seksi[x]}</Fragment>
      ))}
      {tampil.includes('faq') ? null : (
        <section className="seksi">
          <div className="wadah">{ajakan}</div>
        </section>
      )}
    </>
  );
}

/** Kalkulator biaya model teks: permintaan/hari × token masuk/keluar → per hari, 30 hari, paket yang cukup. */
function Kalkulator({
  models,
  paket,
  ajak,
}: {
  models: ModelEtalase[];
  paket: PaketEtalase[];
  ajak: (tujuan: string) => string;
}) {
  const teks = models
    .filter((m) => jenis(m) === 'text' && typeof m.input_per_million === 'number')
    .sort((a, b) => a.name.localeCompare(b.name));
  const awal = contohModel(teks, 'text') || teks[0];
  const [id, setId] = useState<string | null>(null);
  const [minta, setMinta] = useState('1000');
  const [tin, setTin] = useState('800');
  const [tout, setTout] = useState('400');
  if (!teks.length || !awal) return null;
  const m = teks.find((x) => x.id === id) || awal;
  const n = Math.max(0, Number(minta) || 0);
  const a = Math.max(0, Number(tin) || 0);
  const b = Math.max(0, Number(tout) || 0);
  const perHari = (n * (a * (m.input_per_million || 0) + b * (m.output_per_million || 0))) / 1e6;
  const acuan = paket
    .filter((p) => nilaiSaldo(p) !== null)
    .sort((x, y) => (x.balance_value as number) - (y.balance_value as number));
  // Paket terkecil yang cukup ±30 hari; bila tak ada, paket terbesar.
  const cukup = acuan.length
    ? acuan.find((x) => (x.balance_value as number) >= perHari * 30) || acuan[acuan.length - 1]
    : null;
  const isianAngka = (idIsian: string, label: string, nilai: string, ubah: (v: string) => void) => (
    <div className="isian">
      <label htmlFor={idIsian}>{label}</label>
      <input
        className="input"
        id={idIsian}
        type="number"
        min="0"
        step="1"
        inputMode="numeric"
        value={nilai}
        onChange={(e) => ubah(e.target.value)}
      />
    </div>
  );
  return (
    <div className="kartu kalkulator">
      <div>
        <div className="isian">
          <label htmlFor="kal-model">{t('beranda.kal_model')}</label>
          <select className="input" id="kal-model" value={m.id} onChange={(e) => setId(e.target.value)}>
            {teks.map((x) => (
              <option key={x.id} value={x.id}>{`${x.name} · ${x.id}`}</option>
            ))}
          </select>
        </div>
        {isianAngka('kal-minta', t('beranda.kal_permintaan'), minta, setMinta)}
        <div className="grid-2" style={{ gap: 14 }}>
          {isianAngka('kal-masuk', t('beranda.kal_masuk'), tin, setTin)}
          {isianAngka('kal-keluar', t('beranda.kal_keluar'), tout, setTout)}
        </div>
      </div>
      <div className="kalkulator-hasil" aria-live="polite">
        <div>
          <small className="redup">{t('beranda.kal_per_hari')}</small>
          <div className="besar">{rupiah(Math.ceil(perHari))}</div>
        </div>
        <div className="baris">
          <span>{t('beranda.kal_30')}</span>
          <strong className="angka">{rupiah(Math.ceil(perHari * 30))}</strong>
        </div>
        <hr />
        {cukup ? (
          <>
            <div className="baris">
              <span>{t('beranda.kal_cukup', { paket: cukup.name })}</span>
              <strong className="angka">
                {perHari > 0
                  ? t('beranda.kal_hari', { n: angka(Math.floor((cukup.balance_value as number) / perHari)) })
                  : '-'}
              </strong>
            </div>
            <Link
              className="tombol tombol-utama tombol-penuh"
              href={ajak(`/dasbor/isi-saldo?paket=${encodeURIComponent(cukup.slug)}`)}
            >
              {t('beranda.kal_beli', { paket: cukup.name })}
              <Ikon nama="panah" kelas="ikon-kecil" />
            </Link>
          </>
        ) : null}
        <p className="catatan">{t('beranda.kal_catatan')}</p>
      </div>
    </div>
  );
}
