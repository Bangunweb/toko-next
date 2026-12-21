'use client';
// Halaman 404. MILIK ANDA.
import Link from 'next/link';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';

export default function TidakDitemukan() {
  const { sesi } = useSesi();
  return (
    <section className="tak-ada">
      <div className="wadah">
        <div className="kode-besar" aria-hidden="true">
          404
        </div>
        <h1>{t('tak_ada.judul')}</h1>
        <p>{t('tak_ada.isi')}</p>
        <div className="hero-aksi">
          <Link className="tombol tombol-utama" href="/">
            {t('tak_ada.beranda')}
          </Link>
          <Link className="tombol" href="/model">
            {t('tak_ada.model')}
          </Link>
          {sesi ? (
            <Link className="tombol" href="/dasbor">
              {t('tak_ada.dasbor')}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
