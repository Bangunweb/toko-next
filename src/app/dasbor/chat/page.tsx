import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import Chat from '@/tema/halaman/dasbor/Chat';

export const metadata: Metadata = { title: t('meta.chat'), robots: { index: false } };
export default Chat;
