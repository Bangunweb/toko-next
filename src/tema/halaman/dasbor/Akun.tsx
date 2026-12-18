'use client';
// Akun: ubah nama, ganti sandi lewat email, undangan, keluar (perangkat ini / semua). MILIK ANDA.
import { useState } from 'react';
import { tanggal } from '@/inti/format';
import { galatIsian, pesanGalat } from '@/inti/galat';
import { useSaldo } from '@/inti/hooks';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Isian, Pesan } from '../../Isian';
import { Ikon, LogoGoogle } from '../../ikon';
import { BannerVerifikasi, JudulDasbor, KotakGalat, Memuat, TombolSalin } from '../../Komponen';
import { Tombol } from '../../Tombol';

type Psn = { jenis: 'sukses' | 'galat'; teks: string } | null;

export default function Akun() {
  const { toko, store, keluar: keluarSesi } = useSesi();
  const { data: p, galat, muatUlang, setData } = useSaldo();
  const [pesanProfil, setPesanProfil] = useState<Psn>(null);
  const [galatNama, setGalatNama] = useState('');
  const [sibukNama, setSibukNama] = useState(false);
  const [pesanSandi, setPesanSandi] = useState<Psn>(null);
  const [sibukSandi, setSibukSandi] = useState(false);
  const [keluar, setKeluar] = useState<'ini' | 'semua' | null>(null);

  const kepala = <JudulDasbor judul={t('akun.judul')} sub={t('akun.sub')} />;
  if (galat)
    return (
      <>
        {kepala}
        <KotakGalat galat={galat} ulang={muatUlang} />
      </>
    );
  if (!p)
    return (
      <>
        {kepala}
        <Memuat baris={4} />
      </>
    );

  async function keluarkan(semua: boolean) {
    setKeluar(semua ? 'semua' : 'ini');
    await keluarSesi(semua);
  }

  return (
    <>
      {kepala}
      {p.email_verified ? null : <BannerVerifikasi />}
      <form
        className="kartu"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const name = String(new FormData(e.currentTarget).get('name') || '').trim();
          setPesanProfil(null);
          setGalatNama('');
          if (name.length < 2) return setGalatNama(t('akun.nama'));
          setSibukNama(true);
          try {
            setData(await toko.me.update({ name }));
            setPesanProfil({ jenis: 'sukses', teks: t('akun.tersimpan') });
          } catch (err) {
            const fi = galatIsian(err);
            if (fi.name) setGalatNama(fi.name);
            else setPesanProfil({ jenis: 'galat', teks: pesanGalat(err) });
          } finally {
            setSibukNama(false);
          }
        }}
      >
        <div className="kartu-kepala">
          <h2>{t('akun.profil')}</h2>
          {p.created_at ? (
            <span className="redup kecil">{t('akun.sejak', { tanggal: tanggal(p.created_at) })}</span>
          ) : null}
        </div>
        <div className="kartu-isi form">
          <div aria-live="polite">
            {pesanProfil ? <Pesan jenis={pesanProfil.jenis}>{pesanProfil.teks}</Pesan> : null}
          </div>
          <div className="grid-2" style={{ gap: 14 }}>
            <Isian
              label={t('akun.nama')}
              name="name"
              autoComplete="name"
              maxLength={60}
              defaultValue={p.name}
              galat={galatNama}
            />
            <Isian label={t('akun.email')} type="email" readOnly value={p.email} bantu={t('akun.email_bantu')} />
          </div>
          {p.google_linked ? (
            <p className="kecil redup" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <LogoGoogle />
              {t('akun.google')}
            </p>
          ) : null}
          <div>
            <Tombol type="submit" varian="utama" sibuk={sibukNama}>
              {t('akun.simpan')}
            </Tombol>
          </div>
        </div>
      </form>

      <section className="kartu">
        <div className="kartu-kepala">
          <h2>{t('akun.sandi')}</h2>
        </div>
        <div className="kartu-isi form">
          <p className="redup">{t('akun.sandi_isi')}</p>
          <div aria-live="polite">{pesanSandi ? <Pesan jenis={pesanSandi.jenis}>{pesanSandi.teks}</Pesan> : null}</div>
          <div>
            <Tombol
              sibuk={sibukSandi}
              onClick={async () => {
                setSibukSandi(true);
                try {
                  await toko.auth.forgotPassword(p.email);
                  setPesanSandi({ jenis: 'sukses', teks: t('akun.sandi_terkirim', { email: p.email }) });
                } catch (e) {
                  setPesanSandi({ jenis: 'galat', teks: pesanGalat(e) });
                } finally {
                  setSibukSandi(false);
                }
              }}
            >
              {t('akun.sandi_tombol')}
            </Tombol>
          </div>
        </div>
      </section>

      {store?.features?.referral && (p.referral_url || p.referral_code) ? (
        <section className="kartu">
          <div className="kartu-kepala">
            <h2>{t('akun.undang')}</h2>
          </div>
          <div className="kartu-isi form">
            <p className="redup">{t('akun.undang_isi')}</p>
            {p.referral_code ? (
              <div className="isian">
                <span className="label">{t('akun.kode_undang')}</span>
                <div className="kunci-tampil">
                  <code>{p.referral_code}</code>
                </div>
              </div>
            ) : null}
            {p.referral_url ? (
              <div className="kunci-tampil">
                <code>{p.referral_url}</code>
                <TombolSalin teks={p.referral_url} />
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="kartu">
        <div className="kartu-kepala">
          <h2>{t('akun.sesi')}</h2>
        </div>
        <div className="kartu-isi form">
          <p className="redup">{t('akun.sesi_isi')}</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Tombol sibuk={keluar === 'ini'} onClick={() => keluarkan(false)}>
              <Ikon nama="keluar" kelas="ikon-kecil" />
              {t('akun.keluar')}
            </Tombol>
            <Tombol varian="bahaya" sibuk={keluar === 'semua'} onClick={() => keluarkan(true)}>
              {t('akun.keluar_semua')}
            </Tombol>
          </div>
        </div>
      </section>
    </>
  );
}
