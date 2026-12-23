'use client';
// Kaki situs: tentang toko, Produk, Developer, Bantuan (kontak + legal), hak cipta (tanpa nama platform: white-label).
// MILIK ANDA.
import Link from 'next/link';
import { tautanBot, urlAman } from '@/inti/alamat';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Logo } from './Logo';

function Tautan({ href, k }: { href: string; k: string }) {
  return (
    <li>
      <Link href={href}>{t(k)}</Link>
    </li>
  );
}

export function Kaki() {
  const { store } = useSesi();
  const c = store?.contact || {};
  const wa = urlAman(c.whatsapp_url);
  const tg = urlAman(c.telegram_url);
  const layanan = store?.features?.service_orders ? '/layanan' : urlAman(store?.services_url);
  const bot = tautanBot(c.telegram_bot);
  const tahun = new Date().getFullYear();
  return (
    <footer className="kaki">
      <div className="wadah">
        <div>
          <Logo store={store} />
          <p className="kaki-tentang">{store?.tagline || t('kaki.tentang_cadangan')}</p>
        </div>
        <div>
          <h3>{t('kaki.produk')}</h3>
          <ul>
            <Tautan href="/model" k="nav.model" />
            <Tautan href="/harga" k="nav.harga" />
            <Tautan href="/#kalkulator" k="nav.kalkulator" />
            {layanan ? (
              <li>
                <a href={layanan}>{t('nav.layanan')}</a>
              </li>
            ) : null}
            <Tautan href="/dasbor" k="nav.dasbor" />
          </ul>
        </div>
        <div>
          <h3>{t('kaki.developer')}</h3>
          <ul>
            <Tautan href="/panduan" k="kaki.panduan" />
            <Tautan href="/panduan#kode" k="kaki.contoh_kode" />
            <Tautan href="/dasbor/kunci" k="dasbor.menu.kunci" />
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
                  {`${t('kaki.bot')} @${c.telegram_bot}`}
                </a>
              </li>
            ) : null}
            <Tautan href="/syarat" k="legal.syarat_judul" />
            <Tautan href="/privasi" k="legal.privasi_judul" />
          </ul>
        </div>
      </div>
      <div className="kaki-bawah">
        <div className="wadah">
          <span>
            {store?.name ? t('kaki.hak_cipta', { tahun, toko: store.name }) : t('kaki.hak_cipta_tanpa_nama', { tahun })}
          </span>
          <span>{t('kaki.merek_logo')}</span>
        </div>
      </div>
    </footer>
  );
}
