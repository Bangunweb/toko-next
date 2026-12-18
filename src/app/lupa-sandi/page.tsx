import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import LupaSandi from '@/tema/halaman/LupaSandi';

export const metadata: Metadata = { title: t('meta.lupa'), robots: { index: false } };
export default LupaSandi;
