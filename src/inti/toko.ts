// INTI — jangan diedit. Klien SDK untuk browser (satu instance per tab).
import { createToko, type Toko } from '@bangunweb/toko';
import { VERSI } from './versi';

/** Konfigurasi dari .env (NEXT_PUBLIC_* ditanam saat build). Kosong = mode contoh. */
export const KONFIG = {
  apiUrl: process.env.NEXT_PUBLIC_TOKO_API_URL?.trim() || '',
  publishableKey: process.env.NEXT_PUBLIC_TOKO_KEY?.trim() || '',
};

export const APP_VERSION = `toko-next/${VERSI}`;

let klien: Toko | null = null;

/** Klien SDK di browser. Jangan dipanggil di komponen server (pakai `inti/server`). */
export function tokoBrowser(): Toko {
  if (!klien) {
    klien = createToko({
      apiUrl: KONFIG.apiUrl || undefined,
      publishableKey: KONFIG.publishableKey || undefined,
      appVersion: APP_VERSION,
    });
  }
  return klien;
}
