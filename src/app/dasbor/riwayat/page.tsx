import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Riwayat from '@/tema/halaman/dasbor/Riwayat';

export const metadata: Metadata = { title: t('meta.riwayat'), robots: { index: false } };
export default Riwayat;
