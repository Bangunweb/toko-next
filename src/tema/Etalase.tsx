'use client';
// Komponen etalase & dasbor v1.1: logo model, ikon jenis, baris salin, kode interaktif, grafik harian,
// tabel pesanan, tabel paket (+ nominal bebas & cek kupon). MILIK ANDA — bebas diubah.
import type { Order, PackageList } from '@bangunweb/toko';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react';
import { rupiah, tanggal } from '@/inti/format';
import { pesanGalat } from '@/inti/galat';
import {
  type Bahasa,
  bonusPersen,
  IKON_JENIS,
  type Jenis,
  type JenisKode,
  kode,
  type ModelEtalase,
  type OpsiKode,
  type PaketEtalase,
  type Penyedia,
  paketSorot,
  penyedia,
  skalaBagus,
  type TitikHarian,
  warnai,
} from '@/inti/katalog';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Ikon, type NamaIkon } from './ikon';

/* ---------- salin ---------- */

export async function salinTeks(teks: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(teks);
  } catch {
    // Cadangan untuk konteks tanpa izin clipboard.
    const ta = document.createElement('textarea');
    ta.value = teks;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

/** [tersalin, salin(teks)] — tersalin true selama 1,6 detik sesudah menyalin. */
export function useSalin(): [boolean, (teks: string) => Promise<void>] {
  const [tersalin, setTersalin] = useState(false);
  useEffect(() => {
    if (!tersalin) return;
    const x = setTimeout(() => setTersalin(false), 1600);
    return () => clearTimeout(x);
  }, [tersalin]);
  return [
    tersalin,
    async (teks: string) => {
      await salinTeks(teks);
      setTersalin(true);
    },
  ];
}

/* ---------- ikon & logo ---------- */

export const ikonJenis = (j: string): NamaIkon => ((IKON_JENIS as Record<string, string>)[j] || 'model') as NamaIkon;

/** Kotak ikon jenis model (Teks, Gambar, …). */
export function IkonJenis({ j, merek }: { j: string; merek?: boolean }) {
  return (
    <span className={`ikon-kotak${merek ? ' ikon-kotak-merek' : ''}`} aria-hidden="true">
      <Ikon nama={ikonJenis(j)} />
    </span>
  );
}

/** Logo model/penyedia: gambar https/relatif saja (lihat inti/katalog logoAman), gagal → kotak huruf. */
export function LogoModel({ x, kelas }: { x: Partial<ModelEtalase> | Penyedia | null | undefined; kelas?: string }) {
  const p = x && 'kunci' in x ? x : penyedia(x as Partial<ModelEtalase>);
  const namaModel = x && 'name' in x ? x.name : '';
  // Model racikan toko: huruf awal nama model, bukan keluarga.
  const nama = (p.racikan ? namaModel : p.nama) || namaModel || '?';
  const kls = `logo-ai${kelas ? ` ${kelas}` : ''}`;
  const [gagal, setGagal] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: coba lagi bila logo berganti
  useEffect(() => setGagal(false), [p.logo]);
  if (p.logo && !gagal) {
    return (
      // biome-ignore lint/performance/noImgElement: logo SVG kecil dari server toko
      <img
        className={`${kls}${p.mono ? ' logo-ai-mono' : ''}`}
        src={p.logo}
        alt=""
        width={22}
        height={22}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setGagal(true)}
      />
    );
  }
  return (
    <span className={`${kls} logo-ai-huruf`} aria-hidden="true">
      {(String(nama).trim()[0] || '?').toUpperCase()}
    </span>
  );
}

/* ---------- baris salin ---------- */

/** Label kecil + nilai mono + tombol salin. kelas 'sambung-baris' = tombol ikon saja. */
export function SalinBaris({ label, nilai, kelas }: { label: string; nilai: string; kelas?: string }) {
  const [tersalin, salin] = useSalin();
  const ikonSaja = kelas === 'sambung-baris';
  return (
    <div className={kelas || 'salin-baris'}>
      <small>{label}</small>
      <code title={nilai}>{nilai}</code>
      <button
        type="button"
        className={ikonSaja ? 'tombol-salin-ikon' : 'tombol tombol-kecil'}
        aria-label={`${t('umum.salin')} ${label}`}
        onClick={() => salin(nilai)}
      >
        <Ikon nama={tersalin && ikonSaja ? 'centang' : 'salin'} kelas="ikon-kecil" />
        {ikonSaja ? null : <span>{tersalin ? t('umum.tersalin') : t('umum.salin')}</span>}
      </button>
    </div>
  );
}

/** Tombol salin dengan label (Salin → Tersalin). */
export function TombolSalinLabel({
  teks,
  label,
  className,
  ikon = 'salin',
}: {
  teks: string;
  label: string;
  className: string;
  ikon?: NamaIkon;
}) {
  const [tersalin, salin] = useSalin();
  return (
    <button type="button" className={className} onClick={() => salin(teks)}>
      <Ikon nama={ikon} kelas="ikon-kecil" />
      <span>{tersalin ? t('umum.tersalin') : label}</span>
    </button>
  );
}

/* ---------- kode interaktif ---------- */

const BAHASA: [Bahasa, string][] = [
  ['curl', 'cURL'],
  ['python', 'Python'],
  ['js', 'JavaScript'],
];

/**
 * Blok kode: pilihan endpoint (bila >1 jenis) + tab bahasa + salin. Isi dibuat inti/katalog `kode()`.
 * jenis: [[jenis, model], …]; opsiKode(jenis, model) → { durasi, rasio, suara }.
 */
export function KodeInteraktif({
  base,
  jenis,
  awal,
  bahasa: bahasaAwal = 'python',
  judul,
  opsiKode,
}: {
  base: string;
  jenis: [JenisKode, Partial<ModelEtalase> | null | undefined][];
  awal?: JenisKode;
  bahasa?: Bahasa;
  judul?: string;
  opsiKode?: (j: JenisKode, m: Partial<ModelEtalase> | null | undefined) => Omit<OpsiKode, 'base'>;
}) {
  const daftar = jenis.filter(([, m]) => m);
  const [jenisAktif, setJenisAktif] = useState<JenisKode>(
    awal && daftar.some(([j]) => j === awal) ? awal : daftar[0]?.[0] || 'text',
  );
  const [bahasa, setBahasa] = useState<Bahasa>(bahasaAwal);
  const m = daftar.find(([j]) => j === jenisAktif)?.[1];
  const teks = kode(jenisAktif, bahasa, { base, model: m?.id || 'nama-model', ...(opsiKode?.(jenisAktif, m) || {}) });
  const token = useMemo(() => warnai(teks, bahasa), [teks, bahasa]);
  const [tersalin, salin] = useSalin();
  return (
    <div className="kode-interaktif">
      {daftar.length > 1 ? (
        // biome-ignore lint/a11y/useSemanticElements: kelompok tombol pilihan endpoint
        <div className="kode-endpoint" role="group" aria-label={t('etalase.endpoint_label')}>
          {daftar.map(([j]) => (
            <button
              key={j}
              type="button"
              className="chip"
              aria-pressed={j === jenisAktif}
              onClick={() => setJenisAktif(j)}
            >
              <Ikon nama={ikonJenis(j)} />
              {t(`etalase.endpoint.${j}`)}
            </button>
          ))}
        </div>
      ) : null}
      <div className="kode">
        <div className="kode-kepala">
          {judul ? <span className="kode-judul">{judul}</span> : null}
          <div role="tablist" style={{ display: 'flex', gap: 2 }}>
            {BAHASA.map(([k, label]) => (
              <button
                key={k}
                type="button"
                className="kode-tab"
                role="tab"
                aria-selected={k === bahasa}
                data-bahasa={k}
                onClick={() => setBahasa(k)}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="kode-salin" onClick={() => salin(teks)}>
            <Ikon nama="salin" kelas="ikon-kecil" />
            <span>{tersalin ? t('umum.tersalin') : t('umum.salin')}</span>
          </button>
        </div>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: blok kode bisa digulir dengan papan ketik */}
        <pre tabIndex={0}>
          <code>
            {token.map(([x, k], i) =>
              k ? (
                // biome-ignore lint/suspicious/noArrayIndexKey: token statis per teks
                <span key={i} className={k}>
                  {x}
                </span>
              ) : (
                x
              ),
            )}
          </code>
        </pre>
      </div>
    </div>
  );
}

/* ---------- grafik harian ---------- */

const fmtTgl = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
const tgl = (iso: string) => (iso ? fmtTgl.format(new Date(`${iso}T00:00:00`)) : '');

/** Grafik batang SVG pemakaian per hari (tanpa pustaka). Hari tertinggi disorot saat awal. */
export function GrafikHarian({
  data,
  label,
  sumbu = (n: number) => String(n),
}: {
  data: TitikHarian[];
  label: string;
  sumbu?: (n: number) => string;
}) {
  const W = 1000;
  const H = 240;
  const atasPad = 8;
  const maks = Math.max(0, ...data.map((d) => d.nilai));
  let iMaks = 0;
  data.forEach((d, i) => {
    if (d.nilai >= (data[iMaks]?.nilai ?? 0)) iMaks = i;
  });
  const [aktif, setAktif] = useState<number | null>(null);
  // Sorot hari tertinggi saat awal / data berganti; di HP (≤ 640 px) tidak, agar tidak menutupi ringkasan.
  // biome-ignore lint/correctness/useExhaustiveDependencies: sorot ulang saat data berganti
  useEffect(() => setAktif(window.innerWidth <= 640 ? null : iMaks), [data]);
  if (!data.length || maks <= 0) return <div className="grafik-kosong">{t('pemakaian.kosong')}</div>;

  const { atas, langkah } = skalaBagus(maks);
  const tinggi = H - atasPad;
  const lebar = W - 8;
  const slot = lebar / data.length;
  const lb = Math.max(2, Math.min(28, slot * 0.62));
  const garis: number[] = [];
  for (let v = 0; v <= atas + 1e-9; v += langkah) garis.push(v);
  const n = data.length;
  const titik = n <= 7 ? data.map((_, i) => i) : [0, 1, 2, 3, 4].map((k) => Math.round((k * (n - 1)) / 4));
  const batang = data.map((d, i) => {
    const hh = d.nilai > 0 ? Math.max(2, (d.nilai / atas) * tinggi) : 2;
    return { x: slot * i + (slot - lb) / 2, y: atasPad + tinggi - hh, hh };
  });
  const a = aktif !== null ? data[aktif] : null;
  const ba = aktif !== null ? batang[aktif] : null;

  return (
    <div className="grafik-svg">
      <div className="grafik-area">
        <div className="grafik-sumbu-y" aria-hidden="true">
          {garis.map((v) => (
            <span key={v} style={{ bottom: `${(((v / atas) * tinggi) / H) * 100}%` }}>
              {sumbu(v)}
            </span>
          ))}
        </div>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={label}
          onMouseLeave={() => setAktif(null)}
        >
          {garis.map((v) => {
            const y = atasPad + tinggi - (v / atas) * tinggi;
            return (
              <line key={v} className="garis-bantu" x1={0} x2={W} y1={y} y2={y} vectorEffect="non-scaling-stroke" />
            );
          })}
          {data.map((d, i) => {
            const b = batang[i];
            return (
              // biome-ignore lint/a11y/noStaticElementInteractions: batang bisa disorot/difokus untuk membaca nilai
              <rect
                key={d.date || i}
                className={`${d.nilai > 0 ? 'batang' : 'batang batang-kosong'}${aktif === i ? ' aktif' : ''}`}
                x={b.x}
                y={b.y}
                width={lb}
                height={b.hh}
                rx={Math.min(3, lb / 3)}
                tabIndex={d.nilai > 0 ? 0 : undefined}
                onMouseEnter={() => setAktif(i)}
                onFocus={() => setAktif(i)}
              >
                <title>{`${tgl(d.date)}: ${d.label}`}</title>
              </rect>
            );
          })}
        </svg>
        <div className="grafik-sumbu-x" aria-hidden="true">
          {[...new Set(titik)].map((i) => (
            <span key={i} style={{ left: `${((slot * i + slot / 2) / W) * 100}%` }}>
              {tgl(data[i].date)}
            </span>
          ))}
        </div>
        <div
          className="grafik-tip"
          hidden={!a || !ba}
          style={
            a && ba && aktif !== null
              ? { left: `${((slot * aktif + slot / 2) / W) * 100}%`, top: `${Math.max(0, (ba.y / H) * 100)}%` }
              : undefined
          }
        >
          {a ? (
            <>
              {tgl(a.date)}
              <strong>{a.label}</strong>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ---------- pesanan ---------- */

/** Tabel pesanan ringkas (Pesanan · Status · Tanggal · Total). */
export function TabelPesanan({
  orders,
  namaPaket,
  ringkas,
}: {
  orders: Order[];
  namaPaket?: Record<string, string>;
  /** Versi ringkas (kartu ringkasan dasbor). */
  ringkas?: boolean;
}) {
  return (
    <div className="tabel-bungkus">
      <table className={`tabel tabel-hp${ringkas ? ' tabel-ringkas' : ''}`}>
        <thead>
          <tr>
            <th scope="col">{t('riwayat.kol_pesanan')}</th>
            <th scope="col">{t('riwayat.kol_status')}</th>
            <th scope="col">{t('riwayat.kol_tanggal')}</th>
            <th scope="col" className="kanan">
              {t('riwayat.kol_total')}
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => {
            const tujuan = `/dasbor/tagihan/${o.id}`;
            const nama =
              o.title ||
              (o.package
                ? t('riwayat.paket_nama', { nama: namaPaket?.[o.package] || o.package })
                : t('riwayat.nominal_bebas'));
            return (
              <tr key={o.id}>
                <td>
                  <Link href={tujuan} className="tebal" style={{ color: 'inherit' }}>
                    {nama}
                  </Link>
                  <span className="tabel-sub">
                    {`#${o.id}${o.display_value ? ` · ${t('riwayat.saldo_nilai', { nilai: o.display_value })}` : ''}`}
                  </span>
                </td>
                <td data-label={t('riwayat.kol_status')}>
                  <span className={`status status-${o.status}`}>{t(`riwayat.status.${o.status}`)}</span>
                </td>
                <td data-label={t('riwayat.kol_tanggal')} className="redup">
                  {tanggal(o.created_at)}
                </td>
                <td className="kanan" data-label={t('riwayat.kol_total')}>
                  <strong>{rupiah(o.total)}</strong>
                  {o.status === 'pending' ? (
                    <Link className="tombol tombol-kecil tombol-utama" href={tujuan} style={{ marginLeft: 10 }}>
                      {t('riwayat.lanjut_bayar')}
                    </Link>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- paket ---------- */

/** Alamat tujuan: sudah masuk → langsung, belum → /masuk?ke=… */
export function useAjak(): (tujuan: string) => string {
  const { sesi } = useSesi();
  return (tujuan: string) => (sesi ? tujuan : `/masuk?ke=${encodeURIComponent(tujuan)}`);
}

/**
 * Tabel paket (Paket · Bayar · Saldo diterima · Bonus · Beli) + samping: nominal bebas & cek kupon.
 * Bonus hanya perkiraan tampilan dari angka API (balance_value ÷ price); harga tetap dari server.
 */
export function TabelPaket({ data }: { data: PackageList }) {
  const { toko, store } = useSesi();
  const router = useRouter();
  const ajak = useAjak();
  const paket = data.packages as PaketEtalase[];
  const maksBonus = Math.max(1, ...paket.map((p) => bonusPersen(p) || 0));
  const lencana = (p: PaketEtalase) =>
    p.badge ? <span className={`lencana${paketSorot(p) ? ' lencana-merek' : ''}`}>{p.badge}</span> : null;
  const beli = (p: PaketEtalase) => (
    <Link
      className={`tombol tombol-kecil${paketSorot(p) ? ' tombol-utama' : ''}`}
      href={ajak(`/dasbor/isi-saldo?paket=${encodeURIComponent(p.slug)}`)}
      aria-label={`${t('harga.beli')} ${p.name}`}
    >
      {t('harga.beli_singkat')}
    </Link>
  );
  const bebas = store?.features?.custom_amount !== false ? data.custom_amount : null;
  const [nominal, setNominal] = useState('');
  const [kodeKupon, setKodeKupon] = useState('');
  const [paketKupon, setPaketKupon] = useState(paket[0]?.slug || '');
  const [hasilKupon, setHasilKupon] = useState<{ ok: boolean; teks: string } | null>(null);
  const [sibukKupon, setSibukKupon] = useState(false);

  async function cekKupon(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const k = kodeKupon.trim();
    if (!k) {
      (e.currentTarget.elements.namedItem('kupon') as HTMLInputElement | null)?.focus();
      return;
    }
    setSibukKupon(true);
    setHasilKupon(null);
    try {
      const r = await toko.store.checkCoupon(k, paketKupon);
      setHasilKupon({
        ok: r.valid,
        teks: r.valid ? t('harga.kupon_berlaku', { total: rupiah(r.total) }) : r.message || t('harga.kupon_tidak'),
      });
    } catch (err) {
      setHasilKupon({ ok: false, teks: pesanGalat(err) });
    } finally {
      setSibukKupon(false);
    }
  }

  const samping: ReactNode[] = [];
  if (bebas) {
    samping.push(
      <section key="bebas">
        <h3>{t('harga.bebas_judul')}</h3>
        <p>{t('harga.bebas_sub', { min: rupiah(bebas.min), maks: rupiah(bebas.max) })}</p>
        <input
          className="input"
          type="number"
          inputMode="numeric"
          min={bebas.min}
          max={bebas.max}
          step={bebas.step || 1000}
          placeholder={rupiah(Math.max(bebas.min ?? 0, 25000))}
          aria-label={t('isi_saldo.bebas_isian')}
          value={nominal}
          onChange={(e) => setNominal(e.target.value)}
        />
        <button
          type="button"
          className="tombol tombol-penuh"
          onClick={() => {
            const n = Number(nominal);
            router.push(ajak(`/dasbor/isi-saldo?bebas=1${n ? `&nominal=${Math.round(n)}` : ''}`));
          }}
        >
          {t('harga.bebas_tombol_singkat')}
        </button>
      </section>,
    );
  }
  if (data.coupons_enabled) {
    samping.push(
      <form key="kupon" onSubmit={cekKupon}>
        <section>
          <h3>{t('harga.kupon_judul')}</h3>
          <p>{t('harga.kupon_sub')}</p>
          <input
            className="input"
            name="kupon"
            autoComplete="off"
            maxLength={40}
            placeholder={t('harga.kupon_placeholder')}
            aria-label={t('harga.kupon_isian')}
            value={kodeKupon}
            onChange={(e) => setKodeKupon(e.target.value)}
          />
          <select
            className="input"
            aria-label={t('harga.kupon_paket')}
            value={paketKupon}
            onChange={(e) => setPaketKupon(e.target.value)}
          >
            {paket.map((p) => (
              <option key={p.slug} value={p.slug}>
                {`${p.name} · ${rupiah(p.price)}`}
              </option>
            ))}
          </select>
          <div aria-live="polite">
            {hasilKupon ? (
              <div className={`pesan ${hasilKupon.ok ? 'pesan-sukses' : 'pesan-galat'}`}>
                <Ikon nama={hasilKupon.ok ? 'centang' : 'info'} kelas="ikon-kecil" />
                <span>{hasilKupon.teks}</span>
              </div>
            ) : null}
          </div>
          <button
            className="tombol tombol-penuh"
            type="submit"
            disabled={sibukKupon}
            aria-busy={sibukKupon || undefined}
          >
            {sibukKupon ? <span className="putar" aria-hidden="true" /> : null}
            {t('harga.kupon_cek')}
          </button>
        </section>
      </form>,
    );
  }

  return (
    <div className={samping.length ? 'paket-tata' : ''}>
      <div className="kartu paket-tabel">
        <div className="tabel-bungkus">
          <table className="tabel">
            <thead>
              <tr>
                <th scope="col">{t('harga.kol_paket')}</th>
                <th scope="col">{t('harga.kol_bayar')}</th>
                <th scope="col">{t('harga.kol_saldo')}</th>
                <th scope="col">{t('harga.kol_bonus')}</th>
                <th scope="col" className="sempit">
                  <span className="sr-only">{t('harga.beli')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {paket.map((p) => {
                const b = bonusPersen(p);
                return (
                  <tr key={p.slug}>
                    <td>
                      <span className="paket-nama">
                        {p.name}
                        {lencana(p)}
                      </span>
                    </td>
                    <td className="angka">{rupiah(p.price)}</td>
                    <td className="angka">{p.display_value}</td>
                    <td>
                      <div className="bonus">
                        <div className="bonus-meter">
                          <span style={{ width: `${b ? Math.max(6, (b / maksBonus) * 100) : 0}%` }} />
                        </div>
                        <b className={b ? 'ada' : undefined}>{b === null ? '-' : b ? `+${b}%` : '0%'}</b>
                      </div>
                    </td>
                    <td className="sempit">{beli(p)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <ul className="paket-hp">
          {paket.map((p) => {
            const b = bonusPersen(p);
            return (
              <li key={p.slug}>
                <span className="paket-nama">
                  {p.name}
                  {lencana(p)}
                </span>
                <span className="kanan tebal">{b ? `+${b}%` : ''}</span>
                <small>{t('harga.saldo_x', { nilai: p.display_value })}</small>
                <span className="kanan">
                  <small>{`${t('harga.kol_bayar')} `}</small>
                  <strong>{rupiah(p.price)}</strong>
                </span>
                <span style={{ gridColumn: '1 / -1', marginTop: 8 }}>{beli(p)}</span>
              </li>
            );
          })}
        </ul>
      </div>
      {samping.length ? <aside className="kartu paket-samping">{samping}</aside> : null}
    </div>
  );
}

/** Judul jenis untuk teks (mis. "video", "musik"). */
export const namaJenis = (j: Jenis | string) => t(`model.jenis.${j}`);

/** Pilihan rentang 7/30/90 hari. */
export function Segmen({ hari, ubah, label }: { hari: number; ubah: (n: number) => void; label: string }) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: kelompok tombol pilihan rentang
    <div className="segmen" role="group" aria-label={label}>
      {[7, 30, 90].map((n) => (
        <button key={n} type="button" aria-pressed={n === hari} onClick={() => ubah(n)}>
          {t('pemakaian.hari', { n })}
        </button>
      ))}
    </div>
  );
}
