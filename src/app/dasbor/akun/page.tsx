import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Akun from '@/tema/halaman/dasbor/Akun';

export const metadata: Metadata = { title: t('meta.akun'), robots: { index: false } };
export default Akun;
