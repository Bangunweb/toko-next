import type { Metadata } from 'next';
import { dataPublik } from '@/inti/server';
import { t } from '@/inti/teks';
import Harga from '@/tema/halaman/Harga';

export const revalidate = 60;
export const metadata: Metadata = { title: t('meta.harga') };
export default async function Halaman() {
  return <Harga awal={(await dataPublik()).paket} />;
}
