// INTI — jangan diedit. Klien SDK untuk browser (satu instance per tab).
import { createToko, normalizeApiUrl, type Toko } from '@bangunweb/toko';
import { VERSI } from './versi';

/** Konfigurasi dari .env (NEXT_PUBLIC_* ditanam saat build). Kosong = mode contoh. */
export const KONFIG = {
  apiUrl: process.env.NEXT_PUBLIC_TOKO_API_URL?.trim() || '',
  publishableKey: process.env.NEXT_PUBLIC_TOKO_KEY?.trim() || '',
};

export const APP_VERSION = `toko-next/${VERSI}`;

let klien: Toko | null = null;

/** Alasan bila alamat API salah isi (null = benar). Situs tetap bisa dibangun dan menampilkan alasannya. */
function alamatSalah(): string | null {
  if (!KONFIG.publishableKey) return null; // mode contoh
  try {
    normalizeApiUrl(KONFIG.apiUrl);
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/** Klien SDK di browser. Jangan dipanggil di komponen server (pakai `inti/server`). */
export function tokoBrowser(): Toko {
  if (!klien) {
    const salah = alamatSalah();
    klien = createToko({
      apiUrl: salah ? 'https://alamat-api-salah.invalid' : KONFIG.apiUrl || undefined,
      publishableKey: KONFIG.publishableKey || undefined,
      appVersion: APP_VERSION,
      ...(salah
        ? {
            fetch: async () =>
              new Response(JSON.stringify({ error: { code: 'invalid_request', message: salah } }), {
                status: 422,
                headers: { 'Content-Type': 'application/json' },
              }),
          }
        : {}),
    });
  }
  return klien;
}
