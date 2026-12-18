import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Pemakaian from '@/tema/halaman/dasbor/Pemakaian';

export const metadata: Metadata = { title: t('meta.pemakaian'), robots: { index: false } };
export default Pemakaian;
