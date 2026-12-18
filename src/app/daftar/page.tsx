import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Daftar from '@/tema/halaman/Daftar';

export const metadata: Metadata = { title: t('meta.daftar'), robots: { index: false } };
export default Daftar;
