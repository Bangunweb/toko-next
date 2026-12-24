import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Hadiah from '@/tema/halaman/dasbor/Hadiah';

export const metadata: Metadata = { title: t('meta.hadiah'), robots: { index: false } };
export default Hadiah;
