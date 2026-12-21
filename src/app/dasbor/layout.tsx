// Tata dasbor: kerangka bersidebar (src/tema/KerangkaDasbor.tsx) + pelindung wajib masuk.
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { KerangkaDasbor } from '@/tema/KerangkaDasbor';

export const metadata: Metadata = { robots: { index: false } };

export default function TataDasbor({ children }: { children: ReactNode }) {
  return <KerangkaDasbor>{children}</KerangkaDasbor>;
}
