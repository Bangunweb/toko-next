import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import DaftarTagihan from '@/tema/halaman/dasbor/DaftarTagihan';

export const metadata: Metadata = { title: t('meta.tagihan'), robots: { index: false } };
export default DaftarTagihan;
