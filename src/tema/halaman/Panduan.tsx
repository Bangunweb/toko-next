'use client';
// Panduan / Mulai cepat: base URL, kunci API, contoh kode chat, gambar, musik, video, suara (hanya jenis yang dijual
// toko), streaming, dan arti galat umum. Model contoh diambil dari daftar model toko. MILIK ANDA.
import type { Model as ModelApi } from '@bangunweb/toko';
import Link from 'next/link';
import { type ReactNode, useEffect } from 'react';
import { useModel } from '@/inti/hooks';
import { contohModel, ENDPOINT, type Jenis, type ModelEtalase, opsiMedia, urlDetail } from '@/inti/katalog';
import { useSesi } from '@/inti/sesi';
import { t, tDaftar } from '@/inti/teks';
import { KodeInteraktif, SalinBaris, useAjak } from '../Etalase';

const JENIS: [Jenis, string][] = [
  ['text', 'chat'],
  ['image', 'gambar'],
  ['music', 'musik'],
  ['video', 'video'],
  ['audio', 'suara'],
  ['embedding', 'sematan'],
];

export default function Panduan({ awal }: { awal: ModelApi[] | null }) {
  const { toko, store } = useSesi();
  const ajak = useAjak();
  const models = (useModel(undefined, awal).data || []) as ModelEtalase[];
  const baseUrl = store?.ai_base_url || `${toko.apiUrl}/v1`;

  // Tautan jangkar dari halaman lain (/panduan#kode): gulir sesudah isi tergambar.
  useEffect(() => {
    if (!window.location.hash) return;
    const tuju = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (tuju) requestAnimationFrame(() => tuju.scrollIntoView());
  }, []);

  const bagian: [string, string, ReactNode][] = [];
  const tambah = (id: string, judul: string, isi: ReactNode) => bagian.push([id, judul, isi]);

  tambah(
    'mulai',
    t('panduan.mulai_judul'),
    <>
      <p>{t('panduan.mulai_isi')}</p>
      <ol className="panduan-langkah">
        <li>
          <span>
            {t('panduan.langkah_daftar')} <Link href="/daftar">{t('nav.daftar_gratis')}</Link>
          </span>
        </li>
        <li>
          <span>
            {t('panduan.langkah_isi')} <Link href={ajak('/dasbor/isi-saldo')}>{t('dasbor.isi_saldo')}</Link>
          </span>
        </li>
        <li>
          <span>
            {t('panduan.langkah_kunci')} <Link href={ajak('/dasbor/kunci')}>{t('dasbor.buat_kunci')}</Link>
          </span>
        </li>
      </ol>
    </>,
  );

  tambah(
    'base-url',
    t('panduan.base_judul'),
    <>
      <p>{t('panduan.base_isi')}</p>
      <SalinBaris label={t('beranda.base_url')} nilai={baseUrl} />
      <SalinBaris label={t('panduan.header')} nilai="Authorization: Bearer $API_KEY" />
      <p className="kecil">{t('panduan.base_catatan')}</p>
    </>,
  );

  let pertama = true;
  for (const [j, id] of JENIS) {
    const m = contohModel(models, j);
    if (!m && !(j === 'text' && !models.length)) continue;
    tambah(
      pertama ? 'kode' : id,
      t(`panduan.judul_${id}`),
      <>
        <p>
          {t(`panduan.isi_${id}`)} <code className="mono">{`POST /v1${ENDPOINT[j]}`}</code>
        </p>
        <KodeInteraktif base={baseUrl} jenis={[[j, m || { id: 'nama-model' }]]} opsiKode={() => opsiMedia(m)} />
        {m ? (
          <p className="kecil">
            {t('panduan.model_contoh')} <Link href={urlDetail(m)}>{m.name}</Link>
            {'. '}
            <Link href={`/model?jenis=${j}`}>
              {t('panduan.lihat_jenis', { jenis: t(`model.jenis.${j}`).toLowerCase() })}
            </Link>
          </p>
        ) : null}
      </>,
    );
    pertama = false;
  }

  tambah(
    'streaming',
    t('panduan.stream_judul'),
    <>
      <p>{t('panduan.stream_isi')}</p>
      <KodeInteraktif
        base={baseUrl}
        jenis={[['stream', contohModel(models, 'text') || { id: 'nama-model' }]]}
        bahasa="python"
      />
    </>,
  );

  tambah(
    'galat',
    t('panduan.galat_judul'),
    <>
      <p>{t('panduan.galat_isi')}</p>
      <div className="kartu">
        <div className="tabel-bungkus">
          <table className="tabel">
            <thead>
              <tr>
                <th scope="col">HTTP</th>
                <th scope="col">{t('panduan.galat_arti')}</th>
              </tr>
            </thead>
            <tbody>
              {tDaftar<[string, string]>('panduan.galat_daftar').map(([kode, arti]) => (
                <tr key={kode}>
                  <td className="sempit">
                    <code className="mono">{kode}</code>
                  </td>
                  <td>{arti}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>,
  );

  return (
    <>
      <section className="judul-halaman">
        <div className="wadah">
          <div>
            <h1>{t('panduan.judul')}</h1>
            <p>{t('panduan.sub')}</p>
          </div>
        </div>
      </section>
      <div className="wadah panduan-tata">
        <nav aria-label={t('panduan.daftar_isi')}>
          <ul className="panduan-daftar">
            {bagian.map(([id, judul]) => (
              <li key={id}>
                <a href={`#${id}`}>{judul}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="panduan-isi">
          {bagian.map(([id, judul, isi]) => (
            <section key={id} id={id}>
              <h2>{judul}</h2>
              {isi}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
