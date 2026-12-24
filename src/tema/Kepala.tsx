'use client';
// Kepala situs publik: logo, menu (Model, Harga, Panduan, Kalkulator, FAQ), Masuk + Daftar gratis, menu HP. MILIK ANDA.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { urlAman } from '@/inti/alamat';
import { Konfigurasi } from '@/inti/konfigurasi';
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
  // Layanan (VPS, domain, hosting, GPU, AI Studio): halaman /layanan bila bisa dipesan lewat API, selain itu alamat toko.
  const layanan = store?.features?.service_orders ? '/layanan' : urlAman(store?.services_url);
  // Susunan dari src/tema/tema.ts → menu. Bagian beranda yang disembunyikan tidak ikut di menu.
  const { bawaan, tambah } = Konfigurasi.menu<(typeof NAV_PUBLIK)[number]>(
    layanan ? [...NAV_PUBLIK.slice(0, 2), [layanan, 'nav.layanan', 'lapis'], ...NAV_PUBLIK.slice(2)] : NAV_PUBLIK,
  );
  const bagian: string[] = Konfigurasi.bagianBeranda();
  const nav: [string, string, NamaIkon][] = [
    ...bawaan
      .filter(([j]) => !j.startsWith('/#') || bagian.includes(j.slice(2)))
      .map(([j, k, i]): [string, string, NamaIkon] => [j, t(k), i]),
    ...tambah.map((x): [string, string, NamaIkon] => [
      x.alamat,
      x.teks,
      /^https:/.test(x.alamat) ? 'eksternal' : 'kanan',
    ]),
  ];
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
          {nav.map(([j, k]) => (
            <Link key={j} href={j} aria-current={aktif(j)}>
              {k}
            </Link>
          ))}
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
        {nav.map(([j, k, i]) => (
          <Link key={j} href={j} aria-current={aktif(j)} onClick={() => setBuka(false)}>
            <Ikon nama={i} />
            {k}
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
              {t('nav.daftar_gratis')}
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
