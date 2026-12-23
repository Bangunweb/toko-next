'use client';
// Verifikasi email: kode 6 angka (?code= dari email dikirim otomatis), kirim ulang dengan jeda 60 dtk. MILIK ANDA.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { jalurAman } from '@/inti/alamat';
import { galatIsian, kodeGalat, pesanGalat } from '@/inti/galat';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Isian, Pesan } from '../Isian';
import { KartuAuth } from '../Komponen';
import { Tombol } from '../Tombol';

export default function Verifikasi() {
  const { toko, siap, sesi } = useSesi();
  const router = useRouter();
  const [kode, setKode] = useState('');
  const [pesan, setPesan] = useState<{ jenis: 'sukses' | 'galat'; teks: string } | null>(null);
  const [galatKode, setGalatKode] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [jeda, setJeda] = useState(0);
  const mengirim = useRef(false);
  const kodeUrl = useRef('');
  // Tujuan sesudah terverifikasi (?ke=, mis. paket yang dipilih sebelum mendaftar).
  const ke = useRef('/dasbor');
  const [tujuan, setTujuan] = useState('/dasbor');
  // Kode terakhir yang ditolak server + pesannya: kode yang sama tidak dikirim lagi (tidak menghabiskan percobaan).
  const ditolak = useRef<{ kode: string; pesan: string } | null>(null);

  const verifikasi = useCallback(
    async (k: string) => {
      if (mengirim.current) return;
      if (!/^\d{6}$/.test(k)) return setGalatKode(t('verifikasi.kode'));
      if (ditolak.current?.kode === k) return setGalatKode(ditolak.current.pesan);
      mengirim.current = true;
      setSibuk(true);
      setPesan(null);
      try {
        await toko.auth.verifyEmail(k);
        router.replace(ke.current);
      } catch (err) {
        mengirim.current = false;
        setSibuk(false);
        if (kodeGalat(err) === 'already_verified') return router.replace(ke.current);
        const fi = galatIsian(err);
        if (fi.code) {
          ditolak.current = { kode: k, pesan: fi.code };
          setGalatKode(fi.code);
        } else setPesan({ jenis: 'galat', teks: pesanGalat(err) });
      }
    },
    [toko, router],
  );

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    ke.current = jalurAman(p.get('ke'), '/dasbor');
    setTujuan(ke.current);
    const k = (p.get('code') || '').replace(/\D/g, '').slice(0, 6);
    kodeUrl.current = k;
    setKode(k);
  }, []);

  useEffect(() => {
    if (!siap) return;
    if (!sesi) {
      const q = new URLSearchParams();
      if (kodeUrl.current) q.set('code', kodeUrl.current);
      if (ke.current !== '/dasbor') q.set('ke', ke.current);
      router.replace(`/masuk?ke=${encodeURIComponent(`/verifikasi${q.size ? `?${q}` : ''}`)}`);
      return;
    }
    if (kodeUrl.current.length === 6 && !sesi.customer.email_verified) {
      window.history.replaceState(null, '', window.location.pathname);
      void verifikasi(kodeUrl.current);
      kodeUrl.current = '';
    }
  }, [siap, sesi, router, verifikasi]);

  useEffect(() => {
    if (jeda <= 0) return;
    const x = setTimeout(() => setJeda(jeda - 1), 1000);
    return () => clearTimeout(x);
  }, [jeda]);

  if (!siap || !sesi) return <KartuAuth judul={t('verifikasi.judul')}>{null}</KartuAuth>;
  if (sesi.customer.email_verified && !sibuk) {
    return (
      <KartuAuth judul={t('verifikasi.judul')}>
        <Pesan jenis="sukses">{t('verifikasi.sudah')}</Pesan>
        <Link className="tombol tombol-utama tombol-besar tombol-penuh" href={tujuan} style={{ marginTop: 20 }}>
          {t('nav.dasbor')}
        </Link>
      </KartuAuth>
    );
  }

  return (
    <KartuAuth judul={t('verifikasi.judul')} sub={t('verifikasi.sub', { email: sesi.customer.email })}>
      <form
        className="form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void verifikasi(kode);
        }}
      >
        <div aria-live="polite">{pesan ? <Pesan jenis={pesan.jenis}>{pesan.teks}</Pesan> : null}</div>
        <Isian
          label={t('verifikasi.kode')}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="mono"
          style={{ fontSize: 22, letterSpacing: '0.3em', textAlign: 'center' }}
          value={kode}
          galat={galatKode}
          autoFocus
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '').slice(0, 6);
            setKode(v);
            setGalatKode('');
            if (v.length === 6) void verifikasi(v);
          }}
        />
        <Tombol type="submit" varian="utama" besar penuh sibuk={sibuk}>
          {t('verifikasi.tombol')}
        </Tombol>
      </form>
      <p className="auth-kaki">
        <button
          type="button"
          className="tautan-tombol"
          disabled={jeda > 0}
          onClick={async () => {
            setPesan(null);
            try {
              await toko.auth.resendVerification();
              setPesan({ jenis: 'sukses', teks: t('verifikasi.terkirim') });
              setJeda(60);
            } catch (err) {
              if (kodeGalat(err) === 'already_verified') return router.replace(ke.current);
              setPesan({ jenis: 'galat', teks: pesanGalat(err) });
              setJeda((err as { retryAfter?: number }).retryAfter || 10);
            }
          }}
        >
          {jeda > 0 ? t('verifikasi.tunggu', { detik: jeda }) : t('verifikasi.kirim_ulang')}
        </button>
      </p>
    </KartuAuth>
  );
}
