// INTI — jangan diedit. Pengambil teks dari src/tema/teks.ts: t('masuk.judul', { toko }).
// Kunci yang belum ada di tema (mis. sesudah pembaruan template) jatuh ke teks bawaan inti.
import { TEKS } from '@/tema/teks';
import { TEKS_BAWAAN } from './teks-bawaan';

type Isi = Record<string, string | number | null | undefined>;

function cariDi(akar: unknown, jalur: string): unknown {
  let o = akar;
  for (const k of jalur.split('.')) {
    if (o && typeof o === 'object' && k in (o as Record<string, unknown>)) o = (o as Record<string, unknown>)[k];
    else return undefined;
  }
  return o;
}

/** Teks tema dulu; bila tidak ada, teks bawaan. */
function cari(jalur: string): unknown {
  const v = cariDi(TEKS, jalur);
  return v === undefined ? cariDi(TEKS_BAWAAN, jalur) : v;
}

/** Teks string dengan {kunci} diganti. Jalur tak dikenal di tema maupun bawaan → jalur itu sendiri (mudah ketahuan). */
export function t(jalur: string, isi?: Isi): string {
  const v = cari(jalur);
  if (typeof v !== 'string') return jalur;
  if (!isi) return v;
  return v.replace(/\{(\w+)\}/g, (m, k: string) => (isi[k] !== undefined && isi[k] !== null ? String(isi[k]) : m));
}

/** Teks berbentuk daftar/objek (mis. FAQ). */
export function tDaftar<T>(jalur: string): T[] {
  const v = cari(jalur);
  return Array.isArray(v) ? (v as T[]) : [];
}
