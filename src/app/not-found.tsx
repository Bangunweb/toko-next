import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import TidakDitemukan from '@/tema/halaman/TidakDitemukan';

export const metadata: Metadata = { title: t('meta.tak_ada'), robots: { index: false } };
export default TidakDitemukan;
