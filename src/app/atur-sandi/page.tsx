import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import AturSandi from '@/tema/halaman/AturSandi';

export const metadata: Metadata = { title: t('meta.atur_sandi'), robots: { index: false } };
export default AturSandi;
