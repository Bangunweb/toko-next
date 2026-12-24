// INTI — jangan diedit. Data publik toko di server (SSR + SEO), di-cache 60 detik (ISR).
// Galat apa pun TIDAK menggagalkan halaman: data kosong → komponen klien memuat ulang di browser.
import { createToko, type Model, type PackageList, type Store } from '@bangunweb/toko';
import { cache } from 'react';
import { Konfigurasi } from './konfigurasi';
import { APP_VERSION, KONFIG } from './toko';

export interface DataPublik {
  store: Store | null;
  paket: PackageList | null;
  models: Model[] | null;
}

function tokoServer() {
  return createToko({
    apiUrl: KONFIG.apiUrl || undefined,
    publishableKey: KONFIG.publishableKey || undefined,
    appVersion: APP_VERSION,
    storage: 'memory',
    timeoutMs: 8000,
    // Next.js: simpan jawaban 60 detik lalu perbarui di latar (ISR).
    fetch: (url, init) => fetch(url, { ...init, next: { revalidate: 60 } } as RequestInit),
  });
}

const ambil = cache(async (): Promise<DataPublik> => {
  let toko: ReturnType<typeof tokoServer>;
  try {
    toko = tokoServer();
  } catch (e) {
    // Isian NEXT_PUBLIC_TOKO_* salah: build tetap jalan, alasannya tampak di log deploy.
    console.error('[mitra-kit] Sambungan toko salah isi:', e instanceof Error ? e.message : e);
    return { store: null, paket: null, models: null };
  }
  const [s, p, m] = await Promise.allSettled([toko.store.get(), toko.store.packages(), toko.store.models()]);
  return {
    store: s.status === 'fulfilled' ? Konfigurasi.terapkan(s.value) : null,
    paket: p.status === 'fulfilled' ? p.value : null,
    models: m.status === 'fulfilled' ? m.value : null,
  };
});

/** Data toko + paket + model (dipakai layout, beranda, harga, model, sitemap). */
export function dataPublik(): Promise<DataPublik> {
  return ambil();
}
