'use client';
// Harga: tabel paket (bonus saldo), nominal bebas, cek kupon, dan harga mulai per jenis model. MILIK ANDA.
import Link from 'next/link';
import { angka } from '@/inti/format';
import { useModel, usePaket } from '@/inti/hooks';
import { hargaRingkas, hitungPerJenis, type ModelEtalase, termurahPerJenis, URUTAN } from '@/inti/katalog';
import type { DataPublik } from '@/inti/server';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { IkonJenis, TabelPaket } from '../Etalase';
import { Ikon } from '../ikon';
import { KotakGalat, Memuat } from '../Komponen';

export default function Harga({ awal }: { awal: DataPublik }) {
  const { store } = useSesi();
  const { data, galat, memuat, muatUlang } = usePaket(awal.paket);
  const models = (useModel(undefined, awal.models).data || []) as ModelEtalase[];
  const perJenis = hitungPerJenis(models);
  const termurah = termurahPerJenis(models);
  const jenis = URUTAN.filter((j) => termurah[j] && j !== 'embedding');

  return (
    <>
      <section className="judul-halaman">
        <div className="wadah">
          <div>
            <h1>{t('harga.judul')}</h1>
            <p>{t('harga.sub')}</p>
          </div>
        </div>
      </section>
      <div className="wadah" style={{ display: 'grid', gap: 40 }}>
        {!data && memuat ? <Memuat baris={4} /> : null}
        {!data && galat ? <KotakGalat galat={galat} ulang={muatUlang} /> : null}
        {data ? (
          <>
            {data.packages.length ? (
              <TabelPaket data={data} />
            ) : (
              <div className="kartu kosong">
                <Ikon nama="tag" />
                <span>{t('harga.kosong')}</span>
              </div>
            )}
            {jenis.length ? (
              <section>
                <div className="seksi-kepala" style={{ marginBottom: 20 }}>
                  <div>
                    <h2 className="judul-seksi">{t('harga.per_jenis_judul')}</h2>
                    <p>{t('harga.per_jenis_sub')}</p>
                  </div>
                  <Link className="tautan-panah" href="/model">
                    {t('beranda.semua_model')}
                    <Ikon nama="panah" />
                  </Link>
                </div>
                <div className="kisi-model">
                  {jenis.map((j) => {
                    const m = termurah[j] as ModelEtalase;
                    const hr = hargaRingkas(m);
                    return (
                      <Link key={j} className="kartu-model" href={`/model?jenis=${j}`}>
                        <div className="kartu-model-atas">
                          <IkonJenis j={j} merek />
                          <span className="lencana">{t('beranda.n_model', { n: angka(perJenis[j]) })}</span>
                        </div>
                        <h3>{t(`beranda.jenis_judul.${j}`)}</h3>
                        <span className="redup kecil">{t('harga.mulai_dari', { model: m.name })}</span>
                        <div className="kartu-model-harga" style={{ gridTemplateColumns: '1fr' }}>
                          <div>
                            <small>{hr?.satuan || ''}</small>
                            <strong>{hr?.nilai || '-'}</strong>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ) : null}
            <p className="redup kecil">
              {typeof store?.payment_fee_percent === 'number'
                ? t('beranda.biaya_qris', { persen: String(store.payment_fee_percent).replace('.', ',') })
                : t('beranda.biaya_qris_umum')}
            </p>
          </>
        ) : null}
      </div>
    </>
  );
}
