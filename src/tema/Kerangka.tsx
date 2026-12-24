'use client';
// Kerangka <body> seluruh situs. MILIK ANDA.
//   - halaman publik: banner + kepala + isi + kaki
//   - halaman masuk/daftar/dll (tata-auth): tanpa kaki agar fokus
//   - /dasbor/*: kerangka bersidebar sendiri (src/app/dasbor/layout.tsx), tanpa kepala/kaki publik
// Kelas body (tata-biasa | tata-auth | tata-dasbor) dipakai gaya dasar (inti/dasar.css).
import type { Store } from '@bangunweb/toko';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { SesiProvider } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { BannerContoh } from './BannerContoh';
import { Kaki } from './Kaki';
import { Kepala } from './Kepala';
import { Pengumuman, Popup, TombolWa } from './Promosi';
import { ToastProvider } from './Toast';

const HALAMAN_AUTH = ['/masuk', '/daftar', '/lupa-sandi', '/atur-sandi', '/verifikasi'];

export function tataHalaman(jalur: string): 'biasa' | 'auth' | 'dasbor' {
  if (jalur === '/dasbor' || jalur.startsWith('/dasbor/')) return 'dasbor';
  return HALAMAN_AUTH.includes(jalur) ? 'auth' : 'biasa';
}

export function Kerangka({ store, children }: { store: Store | null; children: ReactNode }) {
  const tata = tataHalaman(usePathname() || '/');
  return (
    <body className={`tata-${tata}`}>
      <SesiProvider storeAwal={store}>
        <ToastProvider>
          <a className="lompat" href="#isi">
            {t('umum.lewati')}
          </a>
          {tata === 'dasbor' ? (
            children
          ) : (
            <>
              <Pengumuman />
              <BannerContoh />
              <Kepala />
              <main id="isi" tabIndex={-1}>
                {children}
              </main>
              {tata === 'auth' ? null : (
                <>
                  <Kaki />
                  <TombolWa />
                  <Popup />
                </>
              )}
            </>
          )}
        </ToastProvider>
      </SesiProvider>
    </body>
  );
}
