'use client';
// Kunci API: daftar (terpakai, batas + meter, terakhir dipakai, dibuat), buat lewat dialog (kunci lengkap tampil SEKALI
// di kotak atas + salin), cabut dengan konfirmasi, base URL/header, contoh kode, tips. MILIK ANDA.
import type { ApiKey, ApiKeyCreated } from '@bangunweb/toko';
import Link from 'next/link';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ringkas, tanggal, waktuRelatif } from '@/inti/format';
import { galatIsian, kodeGalat, pesanGalat } from '@/inti/galat';
import { useKunci, useModel } from '@/inti/hooks';
import { contohModel, type ModelEtalase } from '@/inti/katalog';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { KodeInteraktif, TombolSalinLabel, useSalin } from '../../Etalase';
import { Isian, Pesan } from '../../Isian';
import { Ikon, type NamaIkon } from '../../ikon';
import { BannerVerifikasi, KotakGalat, Memuat } from '../../Komponen';
import { Dialog, useToast } from '../../Toast';
import { Tombol } from '../../Tombol';

const BATAS_KUNCI = 50;

function SalinKartu({ label, nilai }: { label: string; nilai: string }) {
  const [tersalin, salin] = useSalin();
  return (
    <div className="kartu">
      <small>{label}</small>
      <div className="isi">
        <code title={nilai}>{nilai}</code>
        <button
          type="button"
          className="tombol-salin-ikon"
          aria-label={`${t('umum.salin')} ${label}`}
          onClick={() => salin(nilai)}
        >
          <Ikon nama={tersalin ? 'centang' : 'salin'} kelas="ikon-kecil" />
        </button>
      </div>
    </div>
  );
}

export default function Kunci() {
  const { toko, store, sesi } = useSesi();
  const { toast, konfirmasi } = useToast();
  const kunci = useKunci();
  const models = (useModel().data || []) as ModelEtalase[];
  const contoh = contohModel(models, 'text');
  const baseUrl = store?.ai_base_url || `${toko.apiUrl}/v1`;
  const [baru, setBaru] = useState<ApiKeyCreated | null>(null);
  const [form, setForm] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState<{ jenis: 'galat' | 'peringatan'; teks: string } | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [mencabut, setMencabut] = useState<number | null>(null);
  const kotakBaru = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (baru) kotakBaru.current?.scrollIntoView({ block: 'nearest' });
  }, [baru]);

  function bukaForm() {
    setFields({});
    setPesan(null);
    setForm(true);
  }

  async function buat(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get('name') || '').trim();
    const batasTeks = String(f.get('token_limit') || '').trim();
    const batas = batasTeks ? Number(batasTeks) : null;
    setFields({});
    setPesan(null);
    if (batas !== null && (!Number.isInteger(batas) || batas < 1)) {
      setFields({ token_limit: t('kunci.batas_bantu') });
      return;
    }
    setSibuk(true);
    try {
      const k = await toko.keys.create({ name: name || undefined, tokenLimit: batas });
      setForm(false);
      setBaru(k);
      await kunci.muatUlang();
    } catch (err) {
      const fi = galatIsian(err);
      if (fi.name || fi.token_limit) setFields(fi);
      else setPesan({ jenis: kodeGalat(err) === 'email_unverified' ? 'peringatan' : 'galat', teks: pesanGalat(err) });
    } finally {
      setSibuk(false);
    }
  }

  async function cabut(k: ApiKey) {
    const ya = await konfirmasi({
      judul: t('kunci.cabut_tanya', { nama: k.name }),
      isi: t('kunci.cabut_isi'),
      ya: t('kunci.cabut_ya'),
      bahaya: true,
    });
    if (!ya) return;
    setMencabut(k.id);
    try {
      await toko.keys.revoke(k.id);
      toast(t('kunci.dicabut'));
      if (baru?.id === k.id) setBaru(null);
      await kunci.muatUlang();
    } catch (e) {
      toast(pesanGalat(e), 'galat');
    } finally {
      setMencabut(null);
    }
  }

  const daftar = kunci.data;
  let isiDaftar = <Memuat baris={3} />;
  if (kunci.galat && !daftar) isiDaftar = <KotakGalat galat={kunci.galat} ulang={kunci.muatUlang} />;
  else if (daftar && !daftar.length)
    isiDaftar = (
      <div className="kartu kosong">
        <Ikon nama="kunci" />
        <strong>{t('kunci.kosong')}</strong>
        <span>{t('kunci.kosong_sub')}</span>
        <button type="button" className="tombol tombol-utama" onClick={bukaForm}>
          {t('kunci.buat_tombol')}
        </button>
      </div>
    );
  else if (daftar)
    isiDaftar = (
      <section className="kartu">
        <div className="tabel-bungkus">
          <table className="tabel tabel-hp" data-uji="daftar-kunci">
            <thead>
              <tr>
                <th scope="col">{t('kunci.kol_nama')}</th>
                <th scope="col">{t('kunci.kol_terpakai')}</th>
                <th scope="col">{t('kunci.kol_batas')}</th>
                <th scope="col">{t('kunci.kol_terakhir')}</th>
                <th scope="col">{t('kunci.kol_dibuat')}</th>
                <th scope="col" className="sempit">
                  <span className="sr-only">{t('kunci.cabut')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {daftar.map((k) => {
                const persen = k.token_limit ? Math.min(100, ((k.tokens_used || 0) / k.token_limit) * 100) : 0;
                const baruSaja = k.last_used_at && Date.now() - new Date(k.last_used_at).getTime() < 3600e3;
                return (
                  <tr key={k.id}>
                    <td>
                      <strong className="tebal">
                        {k.name}
                        {k.id === baru?.id ? (
                          <span className="lencana lencana-merek" style={{ marginLeft: 8 }}>
                            {t('kunci.baru')}
                          </span>
                        ) : null}
                      </strong>
                      <span className="tabel-sub mono">{k.masked}</span>
                    </td>
                    <td data-label={t('kunci.kol_terpakai')}>
                      <strong className="angka">{t('kunci.n_token', { n: ringkas(k.tokens_used || 0) })}</strong>
                    </td>
                    <td data-label={t('kunci.kol_batas')}>
                      {k.token_limit ? (
                        <div>
                          <strong className="angka">{t('kunci.n_token', { n: ringkas(k.token_limit) })}</strong>
                          <div className="meter meter-batas">
                            <span style={{ width: `${persen}%` }} />
                          </div>
                        </div>
                      ) : (
                        <div>
                          <strong>{t('kunci.tanpa_batas_v2')}</strong>
                          <span className="tabel-sub">{t('kunci.pakai_saldo')}</span>
                        </div>
                      )}
                    </td>
                    <td data-label={t('kunci.kol_terakhir')} className="redup">
                      {k.last_used_at ? (
                        <span className={baruSaja ? 'status status-paid' : ''}>{waktuRelatif(k.last_used_at)}</span>
                      ) : (
                        t('kunci.belum_dipakai')
                      )}
                    </td>
                    <td data-label={t('kunci.kol_dibuat')} className="redup">
                      {k.created_at ? tanggal(k.created_at) : '-'}
                    </td>
                    <td className="kanan tanpa-label">
                      <button
                        type="button"
                        className="tombol-teks-bahaya"
                        disabled={mencabut === k.id}
                        aria-busy={mencabut === k.id || undefined}
                        onClick={() => cabut(k)}
                      >
                        {mencabut === k.id ? (
                          <span className="putar" aria-hidden="true" />
                        ) : (
                          <Ikon nama="sampah" kelas="ikon-kecil" />
                        )}
                        {t('kunci.cabut')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    );

  const tips: [NamaIkon, string][] = [
    ['perisai', 'kunci.aman_1'],
    ['kunci', 'kunci.aman_2'],
    ['waktu', 'kunci.aman_3'],
  ];

  return (
    <>
      <div className="dasbor-judul">
        <div>
          <h1>{t('kunci.judul')}</h1>
          <p>{daftar ? t('kunci.sub_v2', { n: daftar.length, batas: BATAS_KUNCI }) : t('kunci.sub')}</p>
        </div>
        <button type="button" className="tombol tombol-utama" onClick={bukaForm}>
          <Ikon nama="tambah" kelas="ikon-kecil" />
          {t('kunci.buat_tombol')}
        </button>
      </div>
      {sesi && !sesi.customer.email_verified ? <BannerVerifikasi /> : null}
      <div ref={kotakBaru}>
        {baru ? (
          <section className="kunci-baru" role="status">
            <span className="ikon-kotak">
              <Ikon nama="centang" />
            </span>
            <h2>{t('kunci.baru_dibuat', { nama: baru.name })}</h2>
            <p>{t('kunci.baru_isi_v2')}</p>
            <div className="kunci-tampil">
              <code data-uji="kunci-baru">{baru.secret}</code>
              <TombolSalinLabel
                teks={baru.secret}
                label={t('kunci.salin_kunci')}
                className="tombol tombol-utama tombol-kecil"
              />
            </div>
          </section>
        ) : null}
      </div>
      <div className="info-kisi">
        <SalinKartu label={t('kunci.alamat_dasar_v2')} nilai={baseUrl} />
        <SalinKartu label={t('kunci.header')} nilai="Authorization: Bearer sk-…" />
        <div className="kartu">
          <small>{t('kunci.format')}</small>
          <div className="isi" style={{ justifyContent: 'space-between' }}>
            <span>{t('kunci.kompatibel')}</span>
            <Link className="tautan-panah" href="/panduan">
              {t('dasbor.menu.panduan')}
              <Ikon nama="panah" />
            </Link>
          </div>
        </div>
      </div>
      {isiDaftar}
      <div className="dasbor-dua">
        <KodeInteraktif base={baseUrl} jenis={[['text', contoh || { id: 'nama-model' }]]} bahasa="curl" />
        <section className="kartu">
          <div className="kartu-isi" style={{ paddingBottom: 12 }}>
            <h2 style={{ fontSize: 17 }}>{t('kunci.aman_judul')}</h2>
          </div>
          <ul className="tips">
            {tips.map(([i, k]) => (
              <li key={k}>
                <Ikon nama={i} />
                <span>{t(k)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {form ? (
        <Dialog label={t('kunci.buat')} onTutup={() => setForm(false)}>
          <form className="form" onSubmit={buat}>
            <h2>{t('kunci.buat')}</h2>
            <div aria-live="polite">{pesan ? <Pesan jenis={pesan.jenis}>{pesan.teks}</Pesan> : null}</div>
            <Isian
              id="nama-kunci"
              label={t('kunci.nama')}
              name="name"
              maxLength={60}
              bantu={t('kunci.nama_bantu')}
              galat={fields.name}
              autoFocus
            />
            <Isian
              id="batas-kunci"
              label={t('kunci.batas')}
              name="token_limit"
              type="number"
              inputMode="numeric"
              min={1}
              bantu={t('kunci.batas_bantu')}
              galat={fields.token_limit}
            />
            <div className="dialog-aksi">
              <button type="button" className="tombol" onClick={() => setForm(false)}>
                {t('umum.batal')}
              </button>
              <Tombol type="submit" varian="utama" sibuk={sibuk}>
                {t('kunci.buat_tombol')}
              </Tombol>
            </div>
          </form>
        </Dialog>
      ) : null}
    </>
  );
}
