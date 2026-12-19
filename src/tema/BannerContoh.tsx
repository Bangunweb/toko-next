'use client';
// Banner atas: mode contoh, atau alamat website belum didaftarkan di panel. MILIK ANDA.
import { kodeGalat, modePengembang, pesanGalat } from '@/inti/galat';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Ikon } from './ikon';

export function BannerContoh() {
  const { toko, galatToko } = useSesi();
  return (
    <>
      {toko.isDemo ? (
        <div className="banner banner-contoh" role="note">
          <div className="wadah">
            <Ikon nama="info" kelas="ikon-kecil" />
            <span>{t('contoh.banner')}</span>
          </div>
        </div>
      ) : null}
      {galatToko ? (
        <div className="banner banner-galat" role="alert">
          <div className="wadah">
            <Ikon nama="peringatan" kelas="ikon-kecil" />
            <span>
              {kodeGalat(galatToko) === 'origin_not_allowed' ? (
                modePengembang() ? (
                  <>
                    <strong>{t('galat_origin.judul')}</strong>{' '}
                    {t('galat_origin.isi', { origin: window.location.origin })}
                  </>
                ) : (
                  t('galat_origin.pengunjung', { origin: window.location.origin })
                )
              ) : (
                pesanGalat(galatToko)
              )}
            </span>
          </div>
        </div>
      ) : null}
    </>
  );
}
