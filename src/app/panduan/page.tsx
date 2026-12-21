import type { Metadata } from 'next';
import { dataPublik } from '@/inti/server';
import { t } from '@/inti/teks';
import Panduan from '@/tema/halaman/Panduan';

export const revalidate = 60;
export const metadata: Metadata = { title: t('meta.panduan') };
export default async function Halaman() {
  return <Panduan awal={(await dataPublik()).models} />;
}
