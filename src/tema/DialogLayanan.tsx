'use client';
// Dialog pesan & perpanjang layanan (dipakai /layanan dan /dasbor/layanan). MILIK ANDA.
import type { OrderInput } from '@bangunweb/toko';
import { useRouter } from 'next/navigation';
import { type ReactNode, useRef, useState } from 'react';
import { rupiah } from '@/inti/format';
import { pesanGalat } from '@/inti/galat';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Pesan } from './Isian';
import { Dialog } from './Toast';
import { Tombol } from './Tombol';

export interface PilihanSewa {
  label: string;
  harga: { price: number; fee: number; total: number };
  /** Bagian isian POST /me/orders untuk pilihan ini, mis. { period: 'quarterly' }. */
  kirim: OrderInput;
}

/** Lama sewa dari pilihan harga: { months: 3 } → "3 bulan". */
export function lamaSewa(p: { hours?: number; years?: number; months?: number }): string {
  if (p.hours) {
    return p.hours > 24 && p.hours % 24 === 0
      ? t('layanan.lama_hari', { n: p.hours / 24 })
      : t('layanan.lama_jam', { n: p.hours });
  }
  if (p.years) return t('layanan.lama_tahun', { n: p.years });
  return p.months === 12 ? t('layanan.lama_tahun', { n: 1 }) : t('layanan.lama_bulan', { n: p.months || 1 });
}

/** Tombol pilihan sejajar. */
export function Segmen({
  opsi,
  aktif,
  onPilih,
  label,
}: {
  opsi: [string, string][];
  aktif: string;
  onPilih: (v: string) => void;
  label: string;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: sama dengan filter di halaman Model
    <div className="filter" role="group" aria-label={label}>
      {opsi.map(([v, teks]) => (
        <button key={v} type="button" aria-pressed={v === aktif} onClick={() => onPilih(v)}>
          {teks}
        </button>
      ))}
    </div>
  );
}

const idBaru = () => `ly_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;

/** Harga selalu dari server; di sini hanya ditampilkan. */
export function DialogPesan({
  judul,
  pilihan,
  awal = 0,
  ambil,
  onTutup,
  isian = [],
  children,
}: {
  judul: string;
  pilihan: PilihanSewa[];
  awal?: number;
  /** Isian POST /me/orders selain lama sewa. */
  ambil: () => OrderInput;
  onTutup: () => void;
  /** Nama kolom yang menampilkan galatnya sendiri. */
  isian?: string[];
  /** Isian formulir; menerima galat per kolom dari server. */
  children?: (galat: Record<string, string>) => ReactNode;
}) {
  const { toko } = useSesi();
  const router = useRouter();
  const [ke, setKe] = useState(awal);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState('');
  // Satu kunci per isi pesanan: klik dobel, jaringan putus, atau server sibuk tidak membuat tagihan ganda;
  // pilihan yang berubah memakai kunci baru supaya tidak dijawab tagihan lama.
  const kunci = useRef({ isi: '', id: '' });
  const { harga, kirim } = pilihan[ke];
  const baris = (a: string, b: number, kuat?: boolean) => (
    <div className="baris">
      <span>{a}</span>
      {kuat ? <strong>{rupiah(b)}</strong> : <span>{rupiah(b)}</span>}
    </div>
  );

  async function kirimPesanan() {
    setPesan('');
    setGalat({});
    setSibuk(true);
    try {
      const pesanan = { ...ambil(), ...kirim };
      const isi = JSON.stringify(pesanan);
      if (kunci.current.isi !== isi) kunci.current = { isi, id: idBaru() };
      const o = await toko.orders.create({ ...pesanan, idempotencyKey: kunci.current.id });
      router.push(`/dasbor/tagihan/${o.id}`);
    } catch (e) {
      setSibuk(false);
      const g = e as { status?: number; code?: string; fields?: Record<string, string> };
      // Ditolak pasti (4xx) → kunci baru. 408/409/429/5xx = belum tentu gagal → kunci tetap.
      const s = g.status || 0;
      if (s >= 400 && s < 500 && ![408, 409, 429].includes(s)) kunci.current = { isi: '', id: '' };
      if (g.code === 'email_unverified') {
        router.push(`/verifikasi?ke=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        return;
      }
      const f = Object.fromEntries(Object.entries(g.fields || {}).map(([k, v]) => [k.replace('registrant.', ''), v]));
      setGalat(f);
      // Galat untuk kolom yang tidak ada di formulir ini tetap harus terlihat.
      if (!isian.some((k) => f[k])) setPesan(pesanGalat(e));
    }
  }

  return (
    <Dialog label={judul} onTutup={onTutup}>
      <form
        className="layanan-form"
        noValidate
        data-uji="form-layanan"
        onSubmit={(e) => {
          e.preventDefault();
          void kirimPesanan();
        }}
      >
        <h2>{judul}</h2>
        {pilihan.length > 1 ? (
          <Segmen
            opsi={pilihan.map((p, i) => [String(i), p.label])}
            aktif={String(ke)}
            onPilih={(v) => setKe(Number(v))}
            label={t('layanan.lama')}
          />
        ) : null}
        {children?.(galat)}
        <div className="rincian">
          {baris(t('isi_saldo.harga'), harga.price)}
          {baris(t('isi_saldo.biaya'), harga.fee)}
          {baris(t('isi_saldo.total'), harga.total, true)}
        </div>
        {pesan ? <Pesan jenis="galat">{pesan}</Pesan> : null}
        <div className="dialog-aksi">
          <Tombol onClick={onTutup}>{t('umum.batal')}</Tombol>
          <Tombol type="submit" varian="utama" sibuk={sibuk}>
            {t('layanan.buat_tagihan')}
          </Tombol>
        </div>
      </form>
    </Dialog>
  );
}
