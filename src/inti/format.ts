// INTI — jangan diedit. Format angka, Rupiah, tanggal, dan waktu relatif (bahasa Indonesia).
const rp = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const angkaF = new Intl.NumberFormat('id-ID');
const ringkasF = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });
const tglF = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});
const tglJamF = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});
const jamF = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
const tglPendekF = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const relatifF = new Intl.RelativeTimeFormat('id-ID', { numeric: 'auto' });

type Angka = number | null | undefined;

const sah = (iso?: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Rp27.500 (tanpa spasi). */
export const rupiah = (n: Angka) => (n === null || n === undefined ? '-' : rp.format(n).replace(/\s/g, ''));
export const angka = (n: Angka) => (n === null || n === undefined ? '-' : angkaF.format(n));
export const ringkas = (n: Angka) => (n === null || n === undefined ? '-' : ringkasF.format(n));
export const tanggal = (iso?: string | null) => (sah(iso) ? tglF.format(sah(iso)!) : '-');
export const tanggalJam = (iso?: string | null) => (sah(iso) ? tglJamF.format(sah(iso)!) : '-');
export const jam = (iso?: string | null) => (sah(iso) ? jamF.format(sah(iso)!) : '-');
const hariF = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });
const tglJamPendekF = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});
/** Batas waktu: "20.09" bila hari ini, selain itu "19 Des, 20.09" (mis. tagihan yang berlaku sampai besok). */
export const batasWaktu = (iso?: string | null) => {
  const d = sah(iso);
  if (!d) return '-';
  return hariF.format(d) === hariF.format(new Date()) ? jamF.format(d) : tglJamPendekF.format(d);
};
/** Tanggal pendek untuk sumbu grafik (input YYYY-MM-DD). */
export const tanggalPendek = (ymd?: string) => (ymd ? tglPendekF.format(new Date(`${ymd}T00:00:00Z`)) : '');

/** "5 menit yang lalu", "kemarin", dst. */
export function waktuRelatif(iso?: string | null): string {
  const d = sah(iso);
  if (!d) return '-';
  const detik = Math.round((d.getTime() - Date.now()) / 1000);
  const satuan: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [s, n] of satuan) {
    if (Math.abs(detik) >= n) return relatifF.format(Math.round(detik / n), s);
  }
  return 'baru saja';
}

/** Sisa waktu "mm:dd" atau "j:mm:dd". */
export function hitungMundur(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const j = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const d = total % 60;
  const dua = (x: number) => String(x).padStart(2, '0');
  return j > 0 ? `${j}:${dua(m)}:${dua(d)}` : `${dua(m)}:${dua(d)}`;
}
