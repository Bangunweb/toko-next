// Tata dasbor: menu samping + pelindung wajib masuk.
import type { ReactNode } from 'react';
import { WajibMasuk } from '@/inti/sesi';
import { Memuat, MenuDasbor } from '@/tema/Komponen';

export default function TataDasbor({ children }: { children: ReactNode }) {
  return (
    <div className="wadah">
      <div className="dasbor">
        <MenuDasbor />
        <section className="dasbor-isi">
          <WajibMasuk memuat={<Memuat baris={4} />}>{children}</WajibMasuk>
        </section>
      </div>
    </div>
  );
}
