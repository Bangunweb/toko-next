import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import LayananSaya from '@/tema/halaman/dasbor/LayananSaya';

export const metadata: Metadata = { title: t('meta.layanan_saya'), robots: { index: false } };
export default LayananSaya;
