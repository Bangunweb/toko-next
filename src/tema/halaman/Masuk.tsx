'use client';
// Masuk: email + sandi, Google (PKCE lewat SDK), ?ke= tujuan sesudah masuk. MILIK ANDA.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { jalurAman } from '@/inti/alamat';
import { galatIsian, pesanGalat } from '@/inti/galat';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Isian, Pesan } from '../Isian';
import { LogoGoogle } from '../ikon';
import { KartuAuth } from '../Komponen';
import { BonusDaftar } from '../Promosi';
import { Tombol } from '../Tombol';

export default function Masuk() {
  const { toko, store, siap, sesi } = useSesi();
  const router = useRouter();
  const [ke, setKe] = useState('/dasbor');
  const [adaKe, setAdaKe] = useState(false);
  const [tukar, setTukar] = useState(false);
  const [galat, setGalat] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [sibuk, setSibuk] = useState(false);
  const [sibukGoogle, setSibukGoogle] = useState(false);
  const sudahTukar = useRef(false);

  // Baca ?ke= dan tangani kembali dari Google (?code&state / ?error).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const tujuan = jalurAman(p.get('ke'), '/dasbor');
    setKe(tujuan);
    setAdaKe(p.has('ke'));
    if ((p.has('code') || p.has('error')) && !sudahTukar.current) {
      sudahTukar.current = true;
      setTukar(true);
      toko.auth
        .handleRedirect()
        .then((c) => {
          if (c) router.replace(tujuan);
          else setTukar(false);
        })
        .catch((e) => {
          setGalat(pesanGalat(e));
          setTukar(false);
        });
    }
  }, [toko, router]);

  // Sudah masuk → langsung ke tujuan.
  useEffect(() => {
    if (siap && sesi && !tukar) router.replace(ke);
  }, [siap, sesi, tukar, ke, router]);

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email') || '').trim();
    const password = String(f.get('password') || '');
    setGalat('');
    setFields({});
    if (!email) return setFields({ email: t('masuk.email') });
    if (!password) return setFields({ password: t('masuk.sandi') });
    setSibuk(true);
    try {
      await toko.auth.login({ email, password });
      router.replace(ke);
    } catch (err) {
      setSibuk(false);
      const fi = galatIsian(err);
      if (Object.keys(fi).length) setFields(fi);
      else setGalat(pesanGalat(err));
    }
  }

  if (tukar)
    return (
      <KartuAuth judul={t('masuk.judul')} sub={t('umum.memuat')}>
        {null}
      </KartuAuth>
    );

  return (
    <KartuAuth judul={t('masuk.judul')} sub={t('masuk.sub', { toko: store?.name || '' })}>
      <BonusDaftar />
      <form className="form" noValidate onSubmit={kirim}>
        <div aria-live="polite">{galat ? <Pesan jenis="galat">{galat}</Pesan> : null}</div>
        <Isian label={t('masuk.email')} name="email" type="email" autoComplete="email" galat={fields.email} autoFocus />
        <div style={{ display: 'grid', gap: 6 }}>
          <Isian
            label={t('masuk.sandi')}
            name="password"
            sandi
            autoComplete="current-password"
            galat={fields.password}
          />
          <Link href="/lupa-sandi" className="kecil" style={{ justifySelf: 'end' }}>
            {t('masuk.lupa')}
          </Link>
        </div>
        <Tombol type="submit" varian="utama" besar penuh sibuk={sibuk}>
          {t('masuk.tombol')}
        </Tombol>
      </form>
      {store?.features?.google_login ? (
        <>
          <div className="pemisah" style={{ margin: '20px 0' }}>
            {t('masuk.atau')}
          </div>
          <Tombol
            besar
            penuh
            sibuk={sibukGoogle}
            onClick={async () => {
              setSibukGoogle(true);
              try {
                await toko.auth.loginWithGoogle({
                  returnTo: `${window.location.origin}/masuk?ke=${encodeURIComponent(ke)}`,
                  // Undangan/kampanye yang tersimpan dari halaman daftar (hanya dipakai bila akun baru).
                  referral: sessionStorage.getItem('toko-ref') || undefined,
                  source: sessionStorage.getItem('toko-dari') || undefined,
                });
              } catch (err) {
                setSibukGoogle(false);
                setGalat(pesanGalat(err));
              }
            }}
          >
            <LogoGoogle />
            {t('masuk.google')}
          </Tombol>
        </>
      ) : null}
      <p className="auth-kaki">
        {t('masuk.belum_punya')}{' '}
        <Link href={adaKe ? `/daftar?ke=${encodeURIComponent(ke)}` : '/daftar'}>{t('masuk.daftar')}</Link>
      </p>
    </KartuAuth>
  );
}
