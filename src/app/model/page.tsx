import type { Metadata } from 'next';
import { dataPublik } from '@/inti/server';
import { t } from '@/inti/teks';
import Model from '@/tema/halaman/Model';

export const revalidate = 60;
export const metadata: Metadata = { title: t('meta.model') };
export default async function Halaman() {
  return <Model awal={(await dataPublik()).models} />;
}
