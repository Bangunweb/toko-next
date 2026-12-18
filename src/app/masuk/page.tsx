import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Masuk from '@/tema/halaman/Masuk';

export const metadata: Metadata = { title: t('meta.masuk'), robots: { index: false } };
export default Masuk;
