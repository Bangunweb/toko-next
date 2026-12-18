import type { MetadataRoute } from 'next';
import { dataPublik } from '@/inti/server';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { store } = await dataPublik();
  const dasar = (process.env.NEXT_PUBLIC_SITE_URL || store?.site_url || 'http://localhost:3000').replace(/\/$/, '');
  return ['', '/harga', '/model', '/daftar', '/syarat', '/privasi'].map((j) => ({
    url: `${dasar}${j}`,
    changeFrequency: 'weekly',
    priority: j === '' ? 1 : 0.7,
  }));
}
