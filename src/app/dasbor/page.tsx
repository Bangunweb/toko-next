import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Ringkasan from '@/tema/halaman/dasbor/Ringkasan';

export const metadata: Metadata = { title: t('meta.dasbor'), robots: { index: false } };
export default Ringkasan;
