'use client';
// Daftar: nama, email, sandi (+ulang), setuju; ?ref= undangan, ?dari= sumber kampanye. MILIK ANDA.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { jalurAman } from '@/inti/alamat';
import { galatIsian, kodeGalat, pesanGalat } from '@/inti/galat';
import { Konfigurasi } from '@/inti/konfigurasi';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Isian, Pesan } from '../Isian';
import { Ikon, LogoGoogle } from '../ikon';
import { KartuAuth } from '../Komponen';
import { BonusDaftar } from '../Promosi';
import { Tombol } from '../Tombol';

export default function Daftar() {
  const { toko, store, siap, sesi } = useSesi();
  const router = useRouter();
  const [ref, setRef] = useState('');
  const [dari, setDari] = useState('');
  // ?ke= dari halaman Masuk (mis. paket yang sudah dipilih) diteruskan sampai verifikasi selesai.
  const [ke, setKe] = useState('');
  const [galat, setGalat] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    // ?ref dan ?dari disimpan di sessionStorage agar tidak hilang bila pengunjung pindah halaman dulu.
    const p = new URLSearchParams(window.location.search);
    const r = (p.get('ref') || sessionStorage.getItem('toko-ref') || '').slice(0, 40);
    const d = (p.get('dari') || sessionStorage.getItem('toko-dari') || '').slice(0, 60);
    if (p.get('ref')) sessionStorage.setItem('toko-ref', r);
    if (p.get('dari')) sessionStorage.setItem('toko-dari', d);
    setRef(r);
    setDari(d);
    if (p.has('ke')) setKe(jalurAman(p.get('ke'), ''));
  }, []);

  useEffect(() => {
    if (siap && sesi && !sibuk) router.replace(ke || '/dasbor');
  }, [siap, sesi, sibuk, ke, router]);

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get('name') || '').trim();
    const email = String(f.get('email') || '').trim();
    const password = String(f.get('password') || '');
    const ulang = String(f.get('ulang') || '');
    const g: Record<string, string> = {};
    if (name.length < 2) g.name = t('daftar.galat_nama');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) g.email = t('daftar.galat_email');
    if (password.length < 8) g.password = t('daftar.galat_sandi');
    if (ulang !== password) g.ulang = t('daftar.galat_ulang');
    if (!f.get('setuju')) g.setuju = t('daftar.galat_setuju');
    setFields(g);
    setGalat('');
    if (Object.keys(g).length) return;
    setSibuk(true);
    try {
      const isian = { name, email, password, referral: ref || undefined, source: dari || undefined };
      try {
        await toko.auth.register(isian);
      } catch (err) {
        // Jawaban hilang (server lambat/jaringan putus) padahal akun mungkin sudah dibuat:
        // daftar ulang dengan sandi sama dijawab sesi oleh server (bukan "email sudah terdaftar").
        const k = kodeGalat(err);
        if (k !== 'timeout' && k !== 'network_error') throw err;
        await toko.auth.register(isian);
      }
      Konfigurasi.lacak('daftar');
      sessionStorage.removeItem('toko-ref');
      sessionStorage.removeItem('toko-dari');
      router.replace(ke ? `/verifikasi?ke=${encodeURIComponent(ke)}` : '/verifikasi');
    } catch (err) {
      setSibuk(false);
      const fi = galatIsian(err);
      if (Object.keys(fi).length) setFields(fi);
      else setGalat(pesanGalat(err));
    }
  }

  return (
    <KartuAuth judul={t('daftar.judul')} sub={t('daftar.sub')}>
      <BonusDaftar />
      <form className="form" noValidate onSubmit={kirim}>
        <div aria-live="polite">{galat ? <Pesan jenis="galat">{galat}</Pesan> : null}</div>
        {ref && store?.features?.referral ? (
          <div className="pesan pesan-info">
            <Ikon nama="hadiah" kelas="ikon-kecil" />
            <span>{t('daftar.diundang', { kode: ref })}</span>
          </div>
        ) : null}
        <Isian label={t('daftar.nama')} name="name" autoComplete="name" maxLength={60} galat={fields.name} />
        <Isian label={t('daftar.email')} name="email" type="email" autoComplete="email" galat={fields.email} />
        <Isian
          label={t('daftar.sandi')}
          name="password"
          sandi
          autoComplete="new-password"
          maxLength={100}
          bantu={t('daftar.sandi_bantu')}
          galat={fields.password}
        />
        <Isian
          label={t('daftar.ulang')}
          name="ulang"
          type="password"
          autoComplete="new-password"
          maxLength={100}
          galat={fields.ulang}
        />
        <div className="isian">
          <label className="centang" htmlFor="setuju">
            <input type="checkbox" id="setuju" name="setuju" />
            <span>{t('daftar.setuju', { toko: store?.name || '' })}</span>
          </label>
          <p className="kecil redup tautan-legal">
            <a href="/syarat" target="_blank" rel="noopener">
              {t('legal.syarat_judul')}
            </a>
            {' · '}
            <a href="/privasi" target="_blank" rel="noopener">
              {t('legal.privasi_judul')}
            </a>
          </p>
          {fields.setuju ? <div className="isian-galat">{fields.setuju}</div> : null}
        </div>
        <Tombol type="submit" varian="utama" besar penuh sibuk={sibuk}>
          {t('daftar.tombol')}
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
            onClick={() =>
              toko.auth
                .loginWithGoogle({
                  returnTo: `${window.location.origin}/masuk?ke=${encodeURIComponent(ke || '/dasbor')}`,
                  // Dipakai hanya bila Google membuat akun baru (undangan/kampanye tetap tercatat).
                  referral: ref || undefined,
                  source: dari || undefined,
                })
                .catch((e) => setGalat(pesanGalat(e)))
            }
          >
            <LogoGoogle />
            {t('daftar.google')}
          </Tombol>
        </>
      ) : null}
      <p className="auth-kaki">
        {t('daftar.sudah_punya')}{' '}
        <Link href={ke ? `/masuk?ke=${encodeURIComponent(ke)}` : '/masuk'}>{t('daftar.masuk')}</Link>
      </p>
    </KartuAuth>
  );
}
