'use client';
// Kaki situs: tentang toko, tautan, kontak, hak cipta (tanpa nama platform: white-label). MILIK ANDA.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { tautanBot, urlAman } from '@/inti/alamat';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Logo } from './Logo';

/** Halaman formulir tanpa kaki agar fokus. */
const TANPA_KAKI = ['/masuk', '/daftar', '/lupa-sandi', '/atur-sandi', '/verifikasi'];

export function Kaki() {
  const { store } = useSesi();
  const jalur = usePathname();
  const c = store?.contact || {};
  const wa = urlAman(c.whatsapp_url);
  const tg = urlAman(c.telegram_url);
  const bot = tautanBot(c.telegram_bot);
  if (TANPA_KAKI.includes(jalur)) return null;
  return (
    <footer className="kaki">
      <div className="wadah">
        <div>
          <Logo store={store} />
          {store?.tagline ? <p className="kaki-tentang">{store.tagline}</p> : null}
        </div>
        <div>
          <h3>{t('kaki.produk')}</h3>
          <ul>
            <li>
              <Link href="/harga">{t('nav.harga')}</Link>
            </li>
            <li>
              <Link href="/model">{t('nav.model')}</Link>
            </li>
            <li>
              <Link href="/daftar">{t('nav.daftar')}</Link>
            </li>
            <li>
              <Link href="/dasbor">{t('nav.dasbor')}</Link>
            </li>
          </ul>
        </div>
        <div>
          <h3>{t('kaki.bantuan')}</h3>
          <ul>
            {c.email ? (
              <li>
                <a href={`mailto:${c.email}`}>{c.email}</a>
              </li>
            ) : null}
            {wa ? (
              <li>
                <a href={wa} target="_blank" rel="noopener">
                  {t('kaki.whatsapp')}
                </a>
              </li>
            ) : null}
            {tg ? (
              <li>
                <a href={tg} target="_blank" rel="noopener">
                  {t('kaki.telegram')}
                </a>
              </li>
            ) : null}
            {bot ? (
              <li>
                <a href={bot} target="_blank" rel="noopener">
                  {t('kaki.bot')}
                </a>
              </li>
            ) : null}
            <li>
              <Link href="/syarat">{t('legal.syarat_judul')}</Link>
            </li>
            <li>
              <Link href="/privasi">{t('legal.privasi_judul')}</Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="kaki-bawah">
        <div className="wadah">
          {store?.name
            ? t('kaki.hak_cipta', { tahun: new Date().getFullYear(), toko: store.name })
            : t('kaki.hak_cipta_tanpa_nama', { tahun: new Date().getFullYear() })}
        </div>
      </div>
    </footer>
  );
}
