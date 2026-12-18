'use client';
// Beranda: hero, model tersedia, cara kerja, keunggulan, paket, FAQ, ajakan. MILIK ANDA.
import Link from 'next/link';
import { tautanBot, urlAman } from '@/inti/alamat';
import { angka, rupiah } from '@/inti/format';
import { useModel, usePaket } from '@/inti/hooks';
import type { DataPublik } from '@/inti/server';
import { useSesi } from '@/inti/sesi';
import { t, tDaftar } from '@/inti/teks';
import { Ikon, type NamaIkon } from '../ikon';
import { BlokKode, contohKode, KartuPaket, modelContoh } from '../Komponen';

export default function Beranda({ awal }: { awal: DataPublik }) {
  const { toko, store, sesi } = useSesi();
  const paket = usePaket(awal.paket).data?.packages ?? [];
  const models = useModel(undefined, awal.models).data ?? [];
  const s = store ?? awal.store;
  const termurah = paket.length ? Math.min(...paket.map((p) => p.price)) : null;
  const keluarga = [
    ...new Set(models.map((m) => m.family).filter((f) => f && !/^(lainnya|lain|other|others)$/i.test(f))),
  ].slice(0, 9) as string[];
  const baseUrl = s?.ai_base_url || `${toko.apiUrl}/v1`;
  const kontak = s?.contact || {};
  const tautanKontak =
    urlAman(kontak.whatsapp_url) || tautanBot(kontak.telegram_bot) || (kontak.email ? `mailto:${kontak.email}` : null);

  return (
    <>
      <section className="hero">
        <div className="wadah">
          <div>
            <h1 className="hero-judul">{s?.tagline || t('beranda.judul_cadangan')}</h1>
            <p className="hero-sub">{s?.description || t('beranda.sub_cadangan')}</p>
            <div className="hero-aksi">
              <Link className="tombol tombol-utama tombol-besar" href={sesi ? '/dasbor' : '/daftar'}>
                {sesi ? t('nav.dasbor') : t('beranda.mulai')}
                <Ikon nama="panah" kelas="ikon-kecil" />
              </Link>
              <Link className="tombol tombol-besar" href="/harga">
                {t('beranda.lihat_harga')}
              </Link>
            </div>
            <div className="hero-fakta">
              {models.length ? (
                <div>
                  <strong>{angka(models.length)}</strong>
                  <span>{t('beranda.fakta_model')}</span>
                </div>
              ) : null}
              {termurah !== null ? (
                <div>
                  <strong>{rupiah(termurah)}</strong>
                  <span>{t('beranda.fakta_mulai')}</span>
                </div>
              ) : null}
              <div>
                <strong>{t('beranda.fakta_bayar')}</strong>
                <span>{t('beranda.fakta_bayar_sub')}</span>
              </div>
            </div>
          </div>
          <BlokKode contoh={contohKode(baseUrl, modelContoh(models))} judul={t('beranda.kode_judul')} />
        </div>
      </section>

      {keluarga.length > 1 ? (
        <section className="pita" aria-label={t('beranda.pita')}>
          <div className="wadah">
            <span className="pita-label">{t('beranda.pita')}</span>
            <div className="pita-isi">
              {keluarga.map((k) => (
                <span key={k}>{k}</span>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="seksi">
        <div className="wadah">
          <div className="seksi-kepala">
            <div>
              <span className="label-seksi">{t('beranda.cara_label')}</span>
              <h2 className="judul-seksi">{t('beranda.cara_judul')}</h2>
            </div>
          </div>
          <ol className="langkah">
            {tDaftar<{ judul: string; isi: string }>('beranda.cara').map((c) => (
              <li key={c.judul}>
                <h3>{c.judul}</h3>
                <p>{c.isi}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="seksi seksi-garis">
        <div className="wadah">
          <div className="seksi-kepala">
            <div>
              <span className="label-seksi">{t('beranda.fitur_label')}</span>
              <h2 className="judul-seksi">{t('beranda.fitur_judul')}</h2>
            </div>
          </div>
          <div className="grid-3">
            {tDaftar<{ ikon: NamaIkon; judul: string; isi: string }>('beranda.fitur').map((f) => (
              <div key={f.judul} className="kartu kartu-isi fitur">
                <div className="fitur-ikon">
                  <Ikon nama={f.ikon} />
                </div>
                <h3>{f.judul}</h3>
                <p>{f.isi}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {paket.length ? (
        <section className="seksi seksi-garis" id="paket">
          <div className="wadah">
            <div className="seksi-kepala">
              <div>
                <span className="label-seksi">{t('beranda.paket_label')}</span>
                <h2 className="judul-seksi">{t('beranda.paket_judul')}</h2>
                <p>{t('beranda.paket_sub')}</p>
              </div>
              <Link className="tombol" href="/harga">
                {t('beranda.semua_paket')}
                <Ikon nama="panah" kelas="ikon-kecil" />
              </Link>
            </div>
            <div className="grid-paket">
              {paket.slice(0, 3).map((p) => (
                <KartuPaket key={p.slug} p={p} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="seksi seksi-garis">
        <div className="wadah grid-2" style={{ alignItems: 'start' }}>
          <div>
            <span className="label-seksi">{t('beranda.faq_label')}</span>
            <h2 className="judul-seksi">{t('beranda.faq_judul')}</h2>
          </div>
          <div className="faq">
            {tDaftar<{ t: string; j: string }>('beranda.faq').map((f) => (
              <details key={f.t}>
                <summary>
                  {f.t}
                  <Ikon nama="tambah" />
                </summary>
                <p>{f.j}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="seksi" style={{ paddingBottom: 0 }}>
        <div className="wadah">
          <div className="ajakan">
            <div>
              <h2>{t('beranda.ajakan_judul')}</h2>
              <p>{t('beranda.ajakan_sub')}</p>
            </div>
            <div className="hero-aksi" style={{ marginTop: 0 }}>
              <Link className="tombol tombol-besar" href={sesi ? '/dasbor/isi-saldo' : '/daftar'}>
                {sesi ? t('dasbor.isi_saldo') : t('beranda.ajakan_tombol')}
              </Link>
              {tautanKontak ? (
                <a
                  className="tombol tombol-besar tombol-garis-terang"
                  href={tautanKontak}
                  target="_blank"
                  rel="noopener"
                >
                  {t('beranda.ajakan_kontak')}
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
