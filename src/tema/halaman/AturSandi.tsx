'use client';
// Atur sandi dari tautan email (?token=). Sukses → langsung masuk ke dasbor. MILIK ANDA.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { galatIsian, pesanGalat } from '@/inti/galat';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Isian, Pesan } from '../Isian';
import { KartuAuth } from '../Komponen';
import { Tombol } from '../Tombol';

export default function AturSandi() {
  const { toko } = useSesi();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [galat, setGalat] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    const tk = new URLSearchParams(window.location.search).get('token') || '';
    setToken(tk);
    // Token tidak perlu tetap terlihat di bilah alamat.
    if (tk) window.history.replaceState(null, '', window.location.pathname);
  }, []);

  if (token === null) return <KartuAuth judul={t('atur_sandi.judul')}>{null}</KartuAuth>;
  if (!token) {
    return (
      <KartuAuth judul={t('atur_sandi.judul')}>
        <Pesan jenis="galat">{t('atur_sandi.tanpa_token')}</Pesan>
        <p className="auth-kaki">
          <Link href="/lupa-sandi">{t('atur_sandi.minta_baru')}</Link>
        </p>
      </KartuAuth>
    );
  }

  return (
    <KartuAuth judul={t('atur_sandi.judul')} sub={t('atur_sandi.sub')}>
      <form
        className="form"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const password = String(f.get('password') || '');
          const g: Record<string, string> = {};
          if (password.length < 8) g.password = t('daftar.galat_sandi');
          if (String(f.get('ulang') || '') !== password) g.ulang = t('daftar.galat_ulang');
          setFields(g);
          setGalat('');
          if (Object.keys(g).length) return;
          setSibuk(true);
          try {
            await toko.auth.resetPassword({ token, password });
            router.replace('/dasbor');
          } catch (err) {
            setSibuk(false);
            const fi = galatIsian(err);
            if (fi.password) setFields(fi);
            else setGalat(pesanGalat(err));
          }
        }}
      >
        <div aria-live="polite">{galat ? <Pesan jenis="galat">{galat}</Pesan> : null}</div>
        <Isian
          label={t('atur_sandi.sandi')}
          name="password"
          sandi
          autoComplete="new-password"
          maxLength={100}
          bantu={t('daftar.sandi_bantu')}
          galat={fields.password}
        />
        <Isian
          label={t('atur_sandi.ulang')}
          name="ulang"
          type="password"
          autoComplete="new-password"
          galat={fields.ulang}
        />
        <Tombol type="submit" varian="utama" besar penuh sibuk={sibuk}>
          {t('atur_sandi.tombol')}
        </Tombol>
      </form>
      <p className="auth-kaki">
        <Link href="/lupa-sandi">{t('atur_sandi.minta_baru')}</Link>
      </p>
    </KartuAuth>
  );
}
