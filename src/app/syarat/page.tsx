import type { Metadata } from 'next';
import { dataPublik } from '@/inti/server';
import { t } from '@/inti/teks';
import Legal from '@/tema/halaman/Legal';

export const revalidate = 3600;
export const metadata: Metadata = { title: t('meta.syarat') };
export default async function Halaman() {
  return <Legal jenis="syarat" store={(await dataPublik()).store} />;
}
