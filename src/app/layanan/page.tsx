import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Layanan from '@/tema/halaman/Layanan';

export const metadata: Metadata = { title: t('meta.layanan'), description: t('layanan.sub') };
export default Layanan;
