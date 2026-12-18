import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Tagihan from '@/tema/halaman/dasbor/Tagihan';

export const metadata: Metadata = { title: t('meta.tagihan'), robots: { index: false } };
export default Tagihan;
