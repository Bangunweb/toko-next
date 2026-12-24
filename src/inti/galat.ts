// INTI — jangan diedit. Galat SDK (TokoError) → teks ramah untuk pelanggan.
import { isTokoError } from '@bangunweb/toko';

const CADANGAN: Record<string, string> = {
  network_error: 'Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi.',
  timeout: 'Server terlalu lama menjawab. Coba lagi sebentar lagi.',
  rate_limited: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  internal: 'Terjadi gangguan. Coba lagi sebentar lagi.',
};

/** Pesan galat untuk ditampilkan. Pesan dari server sudah bahasa Indonesia dan aman. */
export function pesanGalat(e: unknown): string {
  if (!e) return CADANGAN.internal;
  if (e instanceof Error && e.name === 'AbortError') return '';
  if (isTokoError(e)) {
    if (e.code === 'rate_limited' && e.retryAfter) {
      return e.retryAfter < 90
        ? `Terlalu banyak percobaan. Coba lagi dalam ${e.retryAfter} detik.`
        : `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(e.retryAfter / 60)} menit.`;
    }
    return e.message || CADANGAN[e.code] || CADANGAN.internal;
  }
  return CADANGAN.internal;
}

/**
 * true bila petunjuk teknis (mis. "daftarkan alamat di panel") boleh tampil: dibuka dari komputer pengembang
 * (localhost, 127.x, [::1], *.local) atau dengan ?debug di alamat. Pengunjung biasa cukup melihat pesan umum.
 */
export function modePengembang(): boolean {
  if (typeof window === 'undefined') return false;
  // Aplikasi Android/desktop juga beralamat localhost, tetapi penggunanya pelanggan.
  if ((window as { TOKO_APLIKASI?: unknown }).TOKO_APLIKASI) return false;
  const host = window.location.hostname;
  return (
    host === 'localhost' ||
    host === '[::1]' ||
    /^127\./.test(host) ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    new URLSearchParams(window.location.search).has('debug')
  );
}

/** Galat per isian (422): { email: '...', password: '...' }. */
export function galatIsian(e: unknown): Record<string, string> {
  return isTokoError(e) && e.fields ? e.fields : {};
}

export function kodeGalat(e: unknown): string | null {
  return isTokoError(e) ? e.code : null;
}

export function dibatalkan(e: unknown): boolean {
  return e instanceof Error && e.name === 'AbortError';
}
