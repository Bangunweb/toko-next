'use client';
// Daftar model AI: filter jenis + cari. MILIK ANDA.
// Teks/gambar: harga per 1 juta token (kolom Input/Output). Musik, suara, video: harga per satuan
// (`price` + `unit_label`, mis. "per video") dalam satu sel lebar.
// Daftar panjang dipotong BATAS baris (tombol "Tampilkan semua"); kolom Konteks hanya tampil bila sebagian besar model yang tampil punya datanya.
import type { Model as TModel } from '@bangunweb/toko';
import { useMemo, useState } from 'react';
import { angka, ringkas, rupiah } from '@/inti/format';
import { useModel } from '@/inti/hooks';
import { kelompokModel, modelMedia, URUTAN_JENIS } from '@/inti/model';
import { t } from '@/inti/teks';
import { Ikon } from '../ikon';
import { KotakGalat, Memuat } from '../Komponen';

const BATAS = 30;
const harga = (n?: number | null) => (n === null || n === undefined ? '-' : rupiah(n));

function SelHarga({ m }: { m: TModel }) {
  if (modelMedia(m)) {
    return (
      <td className="kanan" colSpan={2} data-label={t('model.kol_harga')}>
        <span>
          {rupiah(m.price)}
          {m.unit_label ? <span className="redup kecil"> {m.unit_label}</span> : null}
        </span>
      </td>
    );
  }
  return (
    <>
      <td className="kanan" data-label={t('model.kol_masuk')}>
        {harga(m.input_per_million)}
      </td>
      <td className="kanan" data-label={t('model.kol_keluar')}>
        {harga(m.output_per_million)}
      </td>
    </>
  );
}

export default function Model({ awal }: { awal: TModel[] | null }) {
  const { data, galat, memuat, muatUlang } = useModel(undefined, awal);
  const [jenis, setJenis] = useState('semua');
  const [cari, setCari] = useState('');
  const [semua, setSemua] = useState(false);
  const models = data ?? [];
  const ada = useMemo(() => URUTAN_JENIS.filter((k) => models.some((m) => kelompokModel(m) === k)), [models]);
  const tampil = models.filter(
    (m) =>
      (jenis === 'semua' || kelompokModel(m) === jenis) &&
      (!cari || `${m.name} ${m.id} ${m.family || ''}`.toLowerCase().includes(cari.toLowerCase())),
  );
  const adaMedia = models.some(modelMedia);
  const semuaMedia = tampil.length > 0 && tampil.every(modelMedia);
  const adaKonteks = tampil.length > 0 && tampil.filter((m) => m.context).length * 2 >= tampil.length;
  const potong = !semua && !cari && tampil.length > BATAS;
  const baris = potong ? tampil.slice(0, BATAS) : tampil;

  return (
    <>
      <section className="judul-halaman">
        <div className="wadah">
          <h1>{t('model.judul')}</h1>
          <p>{adaMedia ? t('model.sub_media') : t('model.sub')}</p>
        </div>
      </section>
      <div className="wadah">
        {!data && memuat ? <Memuat baris={6} /> : null}
        {!data && galat ? <KotakGalat galat={galat} ulang={muatUlang} /> : null}
        {data ? (
          <div className="kartu">
            <div className="kartu-kepala" style={{ flexWrap: 'wrap' }}>
              <fieldset className="filter">
                <legend className="sr-only">{t('model.kol_jenis')}</legend>
                {['semua', ...ada].map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={k === jenis}
                    onClick={() => {
                      setJenis(k);
                      setSemua(false);
                    }}
                  >
                    {k === 'semua' ? t('model.semua') : t(`model.jenis.${k}`)}
                  </button>
                ))}
              </fieldset>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="redup kecil">{t('model.jumlah', { n: angka(tampil.length) })}</span>
                <input
                  className="input"
                  type="search"
                  placeholder={t('model.cari')}
                  aria-label={t('model.cari')}
                  style={{ maxWidth: 280, minHeight: 40 }}
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                />
              </div>
            </div>
            <div className="tabel-bungkus">
              <table className="tabel tabel-hp">
                <thead>
                  <tr>
                    <th scope="col">{t('model.kol_model')}</th>
                    <th scope="col">{t('model.kol_jenis')}</th>
                    {semuaMedia ? (
                      <th scope="col" className="kanan" colSpan={2}>
                        {t('model.kol_harga')}
                      </th>
                    ) : (
                      <>
                        <th scope="col" className="kanan">
                          {t('model.kol_masuk')}
                        </th>
                        <th scope="col" className="kanan">
                          {t('model.kol_keluar')}
                        </th>
                      </>
                    )}
                    {adaKonteks ? (
                      <th scope="col" className="kanan">
                        {t('model.kol_konteks')}
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {baris.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <span className="tabel-model-nama">{m.name}</span>
                        {m.requires_purchase ? (
                          <span className="lencana" style={{ marginLeft: 8 }}>
                            {t('model.khusus_pembeli')}
                          </span>
                        ) : null}
                        <span className="tabel-model-id">{m.id}</span>
                        {modelMedia(m) && m.endpoint ? <span className="tabel-model-id">{m.endpoint}</span> : null}
                      </td>
                      <td data-label={t('model.kol_jenis')}>{t(`model.jenis.${kelompokModel(m)}`)}</td>
                      <SelHarga m={m} />
                      {adaKonteks ? (
                        <td className="kanan" data-label={t('model.kol_konteks')}>
                          {m.context ? ringkas(m.context) : '-'}
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {potong ? (
              <div className="kartu-kaki" style={{ textAlign: 'center' }}>
                <button type="button" className="tombol" onClick={() => setSemua(true)}>
                  {t('model.tampilkan_semua', { n: angka(tampil.length) })}
                </button>
              </div>
            ) : null}
            {tampil.length === 0 ? (
              <div className="kosong">
                <Ikon nama="cari" />
                <span>{t('model.kosong')}</span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}
