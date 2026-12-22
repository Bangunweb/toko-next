'use client';
// Kepala situs publik: logo, menu (Model, Harga, Panduan, Kalkulator, FAQ), Masuk + Daftar gratis, menu HP. MILIK ANDA.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { urlAman } from '@/inti/alamat';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Ikon, type NamaIkon } from './ikon';
import { Logo } from './Logo';

export const NAV_PUBLIK: [string, string, NamaIkon][] = [
  ['/model', 'nav.model', 'model'],
  ['/harga', 'nav.harga', 'tag'],
  ['/panduan', 'nav.panduan', 'buku'],
  ['/#kalkulator', 'nav.kalkulator', 'kalkulator'],
  ['/#faq', 'nav.faq', 'info'],
];

export function Kepala() {
  const { store, sesi } = useSesi();
  // Layanan (VPS, domain, hosting, AI Studio) ada di alamat toko; null bila tidak dijual.
  const layanan = urlAman(store?.services_url);
  const jalur = usePathname();
  const [buka, setBuka] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tutup menu tiap pindah halaman
  useEffect(() => setBuka(false), [jalur]);
  const aktif = (j: string) =>
    !j.includes('#') && (jalur === j || jalur.startsWith(`${j}/`)) ? ('page' as const) : undefined;

  return (
    <header className="kepala">
      <div className="wadah">
        <Logo store={store} />
        <nav className="nav" aria-label="Utama">
          {NAV_PUBLIK.map(([j, k]) => (
            <Link key={j} href={j} aria-current={aktif(j)}>
              {t(k)}
            </Link>
          ))}
          {layanan ? <a href={layanan}>{t('nav.layanan')}</a> : null}
        </nav>
        <div className="kepala-aksi">
          {sesi ? (
            <Link className="tombol tombol-utama tombol-kecil sembunyi-hp" href="/dasbor">
              {t('nav.dasbor')}
            </Link>
          ) : (
            <>
              <Link className="tombol tombol-hantu tombol-kecil sembunyi-hp" href="/masuk">
                {t('nav.masuk')}
              </Link>
              <Link className="tombol tombol-utama tombol-kecil" href="/daftar">
                {t('nav.daftar_gratis')}
              </Link>
            </>
          )}
          <button
            type="button"
            className="tombol tombol-ikon tombol-menu"
            aria-expanded={buka}
            aria-controls="menu-hp"
            aria-label={t('nav.menu')}
            onClick={() => setBuka(!buka)}
          >
            <Ikon nama={buka ? 'tutup' : 'menu'} />
          </button>
        </div>
      </div>
      {/* Tautan jangkar (/#kalkulator) tidak mengganti alamat halaman: tutup menu HP sesudah diklik. */}
      <div className="menu-hp" id="menu-hp" hidden={!buka}>
        {NAV_PUBLIK.map(([j, k, i]) => (
          <Link key={j} href={j} aria-current={aktif(j)} onClick={() => setBuka(false)}>
            <Ikon nama={i} />
            {t(k)}
          </Link>
        ))}
        {layanan ? (
          <a href={layanan}>
            <Ikon nama="lapis" />
            {t('nav.layanan')}
          </a>
        ) : null}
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
              {t('nav.daftar_gratis')}
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
