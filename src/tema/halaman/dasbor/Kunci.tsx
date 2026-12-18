'use client';
// Kunci API: daftar, buat (tampil sekali + salin), cabut dengan konfirmasi, contoh kode. MILIK ANDA.
import type { ApiKey, ApiKeyCreated } from '@bangunweb/toko';
import { useState } from 'react';
import { angka, waktuRelatif } from '@/inti/format';
import { galatIsian, kodeGalat, pesanGalat } from '@/inti/galat';
import { useKunci, useModel } from '@/inti/hooks';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Isian, Pesan } from '../../Isian';
import { Ikon } from '../../ikon';
import {
  BannerVerifikasi,
  BlokKode,
  contohKode,
  JudulDasbor,
  Kosong,
  KotakGalat,
  Memuat,
  modelContoh,
  TombolSalin,
} from '../../Komponen';
import { Dialog, useToast } from '../../Toast';
import { Tombol } from '../../Tombol';

export default function Kunci() {
  const { toko, store, sesi } = useSesi();
  const { toast, konfirmasi } = useToast();
  const kunci = useKunci();
  const models = useModel().data;
  const [baru, setBaru] = useState<ApiKeyCreated | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState<{ jenis: 'galat' | 'peringatan'; teks: string } | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [mencabut, setMencabut] = useState<number | null>(null);
  const baseUrl = store?.ai_base_url || `${toko.apiUrl}/v1`;

  async function buat(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    const batasTeks = String(f.get('token_limit') || '').trim();
    const batas = batasTeks ? Number(batasTeks) : null;
    setFields({});
    setPesan(null);
    if (batas !== null && (!Number.isInteger(batas) || batas < 1))
      return setFields({ token_limit: t('kunci.batas_bantu') });
    setSibuk(true);
    try {
      const k = await toko.keys.create({ name: name || undefined, tokenLimit: batas });
      form.reset();
      setBaru(k);
      await kunci.muatUlang();
    } catch (err) {
      const fi = galatIsian(err);
      if (Object.keys(fi).length) setFields(fi);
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
      await kunci.muatUlang();
    } catch (e) {
      toast(pesanGalat(e), 'galat');
    } finally {
      setMencabut(null);
    }
  }

  return (
    <>
      <JudulDasbor judul={t('kunci.judul')} sub={t('kunci.sub')} />
      {sesi && !sesi.customer.email_verified ? <BannerVerifikasi /> : null}
      {kunci.galat ? <KotakGalat galat={kunci.galat} ulang={kunci.muatUlang} /> : null}
      {!kunci.data && !kunci.galat ? <Memuat baris={3} /> : null}
      {kunci.data && kunci.data.length === 0 ? (
        <div className="kartu">
          <Kosong ikon="kunci" judul={t('kunci.kosong')} isi={t('kunci.kosong_sub')} />
        </div>
      ) : null}
      {kunci.data?.length ? (
        <section className="kartu">
          <ul className="daftar" data-uji="daftar-kunci">
            {kunci.data.map((k) => (
              <li key={k.id}>
                <div className="fitur-ikon" style={{ width: 38, height: 38 }}>
                  <Ikon nama="kunci" kelas="ikon-kecil" />
                </div>
                <div className="daftar-utama">
                  <strong>{k.name}</strong>
                  <span className="mono">{k.masked}</span>
                  <span>
                    {t('kunci.terpakai', { token: angka(k.tokens_used || 0) })}{' '}
                    {k.token_limit ? t('kunci.batas_teks', { batas: angka(k.token_limit) }) : t('kunci.tanpa_batas')} ·{' '}
                    {k.last_used_at
                      ? t('kunci.terakhir', { waktu: waktuRelatif(k.last_used_at) })
                      : t('kunci.belum_dipakai')}
                  </span>
                </div>
                <Tombol kecil varian="bahaya" sibuk={mencabut === k.id} onClick={() => cabut(k)}>
                  {t('kunci.cabut')}
                </Tombol>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <form className="kartu kartu-isi form" onSubmit={buat}>
        <h2 style={{ fontSize: 16 }}>{t('kunci.buat')}</h2>
        <div aria-live="polite">{pesan ? <Pesan jenis={pesan.jenis}>{pesan.teks}</Pesan> : null}</div>
        <div className="grid-2" style={{ gap: 14 }}>
          <Isian label={t('kunci.nama')} name="name" maxLength={60} bantu={t('kunci.nama_bantu')} galat={fields.name} />
          <Isian
            label={t('kunci.batas')}
            name="token_limit"
            type="number"
            inputMode="numeric"
            min={1}
            bantu={t('kunci.batas_bantu')}
            galat={fields.token_limit}
          />
        </div>
        <div>
          <Tombol type="submit" varian="utama" sibuk={sibuk}>
            <Ikon nama="tambah" kelas="ikon-kecil" />
            {t('kunci.buat_tombol')}
          </Tombol>
        </div>
      </form>

      <section className="kartu kartu-isi" style={{ display: 'grid', gap: 16 }}>
        <h2 style={{ fontSize: 16 }}>{t('kunci.contoh_judul')}</h2>
        <div className="isian">
          <span className="label">{t('kunci.alamat_dasar')}</span>
          <div className="kunci-tampil">
            <code>{baseUrl}</code>
            <TombolSalin teks={baseUrl} />
          </div>
        </div>
        <BlokKode contoh={contohKode(baseUrl, modelContoh(models))} />
      </section>

      {baru ? (
        <Dialog label={t('kunci.baru_judul')} tahan onTutup={() => setBaru(null)}>
          <h2>{t('kunci.baru_judul')}</h2>
          <p className="redup">{t('kunci.baru_isi')}</p>
          <div className="kunci-tampil">
            <code data-uji="kunci-baru">{baru.secret}</code>
            <TombolSalin teks={baru.secret} />
          </div>
          <div className="dialog-aksi">
            <button type="button" className="tombol tombol-utama" onClick={() => setBaru(null)}>
              {t('kunci.sudah_salin')}
            </button>
          </div>
        </Dialog>
      ) : null}
    </>
  );
}
