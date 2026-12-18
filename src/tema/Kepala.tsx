'use client';
// Kepala situs: logo, menu, tombol masuk/daftar/dasbor, menu HP. MILIK ANDA.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Ikon, type NamaIkon } from './ikon';
import { Logo } from './Logo';

const NAV: [string, string, NamaIkon][] = [
  ['/', 'nav.beranda', 'rumah'],
  ['/harga', 'nav.harga', 'tag'],
  ['/model', 'nav.model', 'model'],
];

export function Kepala() {
  const { store, sesi } = useSesi();
  const jalur = usePathname();
  const [buka, setBuka] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tutup menu tiap pindah halaman
  useEffect(() => setBuka(false), [jalur]);
  const aktif = (j: string) => (jalur === j ? 'page' : undefined);

  return (
    <header className="kepala">
      <div className="wadah">
        <Logo store={store} />
        <nav className="nav" aria-label="Utama">
          {NAV.map(([j, k]) => (
            <Link key={j} href={j} aria-current={aktif(j)}>
              {t(k)}
            </Link>
          ))}
        </nav>
        <div className="kepala-aksi">
          {sesi ? (
            <Link className="tombol tombol-utama sembunyi-hp" href="/dasbor">
              {t('nav.dasbor')}
            </Link>
          ) : (
            <>
              <Link className="tombol tombol-hantu sembunyi-hp" href="/masuk">
                {t('nav.masuk')}
              </Link>
              <Link className="tombol tombol-utama sembunyi-hp" href="/daftar">
                {t('nav.daftar')}
              </Link>
            </>
          )}
          <button
            type="button"
            className="tombol tombol-hantu tombol-ikon tombol-menu"
            aria-expanded={buka}
            aria-controls="menu-hp"
            aria-label={t('nav.menu')}
            onClick={() => setBuka(!buka)}
          >
            <Ikon nama={buka ? 'tutup' : 'menu'} />
          </button>
        </div>
      </div>
      <div className="menu-hp" id="menu-hp" hidden={!buka}>
        {NAV.map(([j, k, i]) => (
          <Link key={j} href={j} aria-current={aktif(j)}>
            <Ikon nama={i} />
            {t(k)}
          </Link>
        ))}
        {sesi ? (
          <Link className="tombol tombol-utama" href="/dasbor">
            {t('nav.dasbor')}
          </Link>
        ) : (
          <>
            <Link href="/masuk">
              <Ikon nama="pengguna" />
              {t('nav.masuk')}
            </Link>
            <Link className="tombol tombol-utama" href="/daftar">
              {t('nav.daftar')}
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
