// Kerangka seluruh situs: gaya (inti/dasar.css lalu tema/gaya.css), metadata dari toko (SSR), warna merek.
// Isi <body> (kepala, kaki, dasbor) ada di src/tema/Kerangka.tsx.
import type { Metadata, Viewport } from 'next';
import type { CSSProperties, ReactNode } from 'react';
import { alamatSitus, warnaMerek } from '@/inti/alamat';
import { logoAman } from '@/inti/katalog';
import { Konfigurasi } from '@/inti/konfigurasi';
import { dataPublik } from '@/inti/server';
import { Kerangka } from '@/tema/Kerangka';
// Urutan penting: gaya dasar (ikut pembaruan otomatis, berisi huruf self-host) dulu, lalu token/aturan milik Anda.
import '@/inti/dasar.css';
import '@/tema/gaya.css';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { store } = await dataPublik();
  const nama = store?.name || 'Toko';
  const situs = alamatSitus(process.env.NEXT_PUBLIC_SITE_URL, store?.site_url);
  return {
    title: { default: store?.tagline ? `${nama} · ${store.tagline}` : nama, template: `%s · ${nama}` },
    description: store?.description || store?.tagline || undefined,
    metadataBase: situs ? new URL(situs) : undefined,
    icons: { icon: logoAman(store?.logo_url) || '/favicon.svg' },
    openGraph: { title: nama, description: store?.tagline || undefined, siteName: nama, type: 'website' },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const { store } = await dataPublik();
  return { themeColor: warnaMerek(store?.color)?.merek || '#0f766e' };
}

export default async function TataUtama({ children }: { children: ReactNode }) {
  const { store } = await dataPublik();
  const w = warnaMerek(store?.color);
  const gaya = (
    w ? { '--warna-merek': w.merek, '--merek-teks': w.teks, ...(w.tautan ? { '--tautan-terang': w.tautan } : {}) } : {}
  ) as CSSProperties;
  const tampilan = Konfigurasi.tampilan();
  return (
    <html lang="id" data-tema={tampilan.mode || undefined} style={{ ...gaya, ...tampilan.gaya }}>
      <Kerangka store={store}>{children}</Kerangka>
    </html>
  );
}
