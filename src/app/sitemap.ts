import type { MetadataRoute } from 'next';
import { alamatSitus } from '@/inti/alamat';
import { urlDetail } from '@/inti/katalog';
import { dataPublik } from '@/inti/server';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { store, models } = await dataPublik();
  const dasar = alamatSitus(process.env.NEXT_PUBLIC_SITE_URL, store?.site_url) || 'http://localhost:3000';
  const layanan = store?.features?.service_orders ? ['/layanan'] : [];
  const halaman = ['', '/model', '/harga', ...layanan, '/panduan', '/daftar', '/syarat', '/privasi'].map((j) => ({
    url: `${dasar}${j}`,
    changeFrequency: 'weekly' as const,
    priority: j === '' ? 1 : 0.7,
  }));
  const detail = (models || []).map((m) => ({
    url: `${dasar}${urlDetail(m)}`,
    changeFrequency: 'weekly' as const,
    priority: 0.5,
  }));
  return [...halaman, ...detail];
}
