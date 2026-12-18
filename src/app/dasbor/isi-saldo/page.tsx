import type { Metadata } from 'next';
import { t } from '@/inti/teks';
import IsiSaldo from '@/tema/halaman/dasbor/IsiSaldo';

export const metadata: Metadata = { title: t('meta.isi_saldo'), robots: { index: false } };
export default IsiSaldo;
