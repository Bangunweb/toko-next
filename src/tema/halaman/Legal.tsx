// Syarat layanan & kebijakan privasi: teks dari tema/teks.ts (legal.*), kontak dari data toko. MILIK ANDA.
import type { Store } from '@bangunweb/toko';
import { Fragment } from 'react';
import { urlAman } from '@/inti/alamat';
import { t, tDaftar } from '@/inti/teks';

interface Bagian {
  judul: string;
  isi: string;
}

/** Ganti {toko}. Nama kosong (data toko gagal dimuat) → "kami", huruf besar bila di awal kalimat. */
function isiToko(teks: string, toko: string) {
  const nama = toko || t('legal.toko_kosong');
  return teks.replace(/\{toko\}/g, (_, i: number) =>
    !toko && /(^|[.!?]\s+)$/.test(teks.slice(0, i)) ? nama.charAt(0).toUpperCase() + nama.slice(1) : nama,
  );
}

export default function Legal({ jenis, store }: { jenis: 'syarat' | 'privasi'; store: Store | null }) {
  const toko = store?.name || '';
  const c = store?.contact || {};
  const wa = urlAman(c.whatsapp_url);
  const tg = urlAman(c.telegram_url);
  const kontak = [
    c.email ? { href: `mailto:${c.email}`, teks: c.email, luar: false } : null,
    wa ? { href: wa, teks: t('kaki.whatsapp'), luar: true } : null,
    tg ? { href: tg, teks: t('kaki.telegram'), luar: true } : null,
  ].filter((x) => x !== null);
  return (
    <>
      <section className="judul-halaman">
        <div className="wadah">
          <h1>{t(`legal.${jenis}_judul`)}</h1>
          <p>{t('legal.diperbarui', { tanggal: t('legal.tanggal') })}</p>
        </div>
      </section>
      <div className="wadah">
        <article className="prosa">
          {tDaftar<Bagian>(`legal.${jenis}`).map((b) => (
            <Fragment key={b.judul}>
              <h2>{b.judul}</h2>
              <p>{isiToko(b.isi, toko)}</p>
            </Fragment>
          ))}
          {kontak.length ? (
            <p className="prosa-kontak">
              {t('legal.kontak')}{' '}
              {kontak.map((k, i) => (
                <span key={k.href}>
                  {i ? ' · ' : null}
                  <a href={k.href} {...(k.luar ? { target: '_blank', rel: 'noopener' } : {})}>
                    {k.teks}
                  </a>
                </span>
              ))}
            </p>
          ) : null}
        </article>
      </div>
    </>
  );
}
