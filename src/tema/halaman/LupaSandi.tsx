'use client';
// Lupa sandi: pesan selalu sama agar keberadaan email tidak bisa ditebak. MILIK ANDA.
import Link from 'next/link';
import { useState } from 'react';
import { galatIsian, pesanGalat } from '@/inti/galat';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Isian, Pesan } from '../Isian';
import { KartuAuth } from '../Komponen';
import { Tombol } from '../Tombol';

export default function LupaSandi() {
  const { toko } = useSesi();
  const [pesan, setPesan] = useState<{ jenis: 'sukses' | 'galat'; teks: string } | null>(null);
  const [galatEmail, setGalatEmail] = useState('');
  const [sibuk, setSibuk] = useState(false);
  return (
    <KartuAuth judul={t('lupa.judul')} sub={t('lupa.sub')}>
      <form
        className="form"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const email = String(new FormData(form).get('email') || '').trim();
          setPesan(null);
          setGalatEmail('');
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setGalatEmail(t('lupa.email'));
          setSibuk(true);
          try {
            await toko.auth.forgotPassword(email);
            setPesan({ jenis: 'sukses', teks: t('lupa.terkirim') });
            form.reset();
          } catch (err) {
            const fi = galatIsian(err);
            if (fi.email) setGalatEmail(fi.email);
            else setPesan({ jenis: 'galat', teks: pesanGalat(err) });
          } finally {
            setSibuk(false);
          }
        }}
      >
        <div aria-live="polite">{pesan ? <Pesan jenis={pesan.jenis}>{pesan.teks}</Pesan> : null}</div>
        <Isian label={t('lupa.email')} name="email" type="email" autoComplete="email" galat={galatEmail} />
        <Tombol type="submit" varian="utama" besar penuh sibuk={sibuk}>
          {t('lupa.tombol')}
        </Tombol>
      </form>
      <p className="auth-kaki">
        <Link href="/masuk">{t('lupa.kembali')}</Link>
      </p>
    </KartuAuth>
  );
}
