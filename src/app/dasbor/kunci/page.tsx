import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Kunci from '@/tema/halaman/dasbor/Kunci';

export const metadata: Metadata = { title: t('meta.kunci'), robots: { index: false } };
export default Kunci;
