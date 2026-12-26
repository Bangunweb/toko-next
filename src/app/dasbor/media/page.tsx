import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Media from '@/tema/halaman/dasbor/Media';

export const metadata: Metadata = { title: t('meta.media'), robots: { index: false } };
export default Media;
