import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Verifikasi from '@/tema/halaman/Verifikasi';

export const metadata: Metadata = { title: t('meta.verifikasi'), robots: { index: false } };
export default Verifikasi;
