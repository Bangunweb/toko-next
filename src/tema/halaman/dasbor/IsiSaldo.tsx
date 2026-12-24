'use client';
// Isi saldo: pilih paket / nominal bebas, kupon, ringkasan, buat tagihan QRIS. MILIK ANDA.
import type { CouponResult } from '@bangunweb/toko';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { buatPesanan } from '@/inti/bayar';
import { rupiah } from '@/inti/format';
import { kodeGalat, pesanGalat } from '@/inti/galat';
import { usePaket } from '@/inti/hooks';
import { Konfigurasi } from '@/inti/konfigurasi';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Isian, Pesan } from '../../Isian';
import { Ikon } from '../../ikon';
import { BannerVerifikasi, JudulDasbor, KotakGalat, Memuat, PilihPaket } from '../../Komponen';
import { Tombol } from '../../Tombol';

export default function IsiSaldo() {
  const { toko, store, sesi } = useSesi();
  const router = useRouter();
  const { data, galat, muatUlang } = usePaket();
  const [slug, setSlug] = useState<string | null>(null);
  const [nominal, setNominal] = useState('');
  const [kodeKupon, setKodeKupon] = useState('');
  const [kupon, setKupon] = useState<{ kode: string; hasil: CouponResult } | null>(null);
  const [pesanKupon, setPesanKupon] = useState<{ jenis: 'sukses' | 'galat'; teks: string } | null>(null);
  const [sibukKupon, setSibukKupon] = useState(false);
  const [pesanBayar, setPesanBayar] = useState<{ jenis: 'galat' | 'peringatan'; teks: string } | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [modeBebas, setModeBebas] = useState(false);
  // Bilah bayar lengket (HP/tablet, .bilah-bayar di gaya.css) disembunyikan saat kartu Ringkasan terlihat.
  const ringkasanRef = useRef<HTMLElement | null>(null);
  const [ringkasanTampak, setRingkasanTampak] = useState(false);
  const adaData = !!data;
  useEffect(() => {
    const el = ringkasanRef.current;
    if (!adaData || !el || !('IntersectionObserver' in window)) return;
    const o = new IntersectionObserver(([m]) => setRingkasanTampak(!!m?.isIntersecting));
    o.observe(el);
    return () => o.disconnect();
  }, [adaData]);

  // Pilihan awal dari ?paket= atau ?bebas=1, selain itu paket berlabel / pertama.
  useEffect(() => {
    if (!data) return;
    const p = new URLSearchParams(window.location.search);
    const dariUrl = p.get('paket');
    if (dariUrl && data.packages.some((x) => x.slug === dariUrl)) setSlug(dariUrl);
    else if (p.get('bebas') && data.custom_amount) {
      setModeBebas(true);
      // ?bebas=1&nominal=25000 (dari tabel paket di beranda/harga) → isian langsung terisi.
      const n = Number(p.get('nominal'));
      if (Number.isFinite(n) && n > 0) setNominal(String(Math.round(n)));
      requestAnimationFrame(() => document.getElementById('nominal-bebas')?.focus());
    } else setSlug((data.packages.find((x) => x.badge) || data.packages[0])?.slug ?? null);
  }, [data]);

  const kepala = <JudulDasbor judul={t('isi_saldo.judul')} sub={t('isi_saldo.sub')} />;
  if (galat)
    return (
      <>
        {kepala}
        <KotakGalat galat={galat} ulang={muatUlang} />
      </>
    );
  if (!data)
    return (
      <>
        {kepala}
        <Memuat baris={5} />
      </>
    );

  const bebas = store?.features?.custom_amount !== false ? data.custom_amount : null;
  const paket = data.packages.find((x) => x.slug === slug) || null;
  const n = Number(nominal);
  const nominalSah =
    !!bebas &&
    Number.isFinite(n) &&
    n >= (bebas.min ?? 0) &&
    n <= (bebas.max ?? Infinity) &&
    n % (bebas.step || 1) === 0;
  const bantuBebas = bebas
    ? t('isi_saldo.bebas_bantu', {
        min: rupiah(bebas.min),
        maks: rupiah(bebas.max),
        langkah: rupiah(bebas.step || 1000),
      })
    : '';

  // src/tema/tema.ts → isi_saldo.nominal_cepat; yang di luar batas toko tidak ditampilkan.
  const cepat = bebas
    ? Konfigurasi.nominalCepat().filter(
        (x) => x >= (bebas.min ?? 0) && x <= (bebas.max ?? Infinity) && x % (bebas.step || 1) === 0,
      )
    : [];
  function pilihNominal(v: string) {
    setNominal(v);
    setModeBebas(!!v);
    if (v) {
      setKupon(null);
      setPesanKupon(null);
    }
  }

  async function cekKupon(kode: string, s: string | null) {
    if (!kode || !s) return;
    setSibukKupon(true);
    try {
      const r = await toko.store.checkCoupon(kode, s);
      setKupon(r.valid ? { kode, hasil: r } : null);
      setPesanKupon(
        r.valid
          ? { jenis: 'sukses', teks: t('harga.kupon_berlaku', { total: rupiah(r.total) }) }
          : { jenis: 'galat', teks: r.message || t('harga.kupon_tidak') },
      );
    } catch (e) {
      setKupon(null);
      setPesanKupon({ jenis: 'galat', teks: pesanGalat(e) });
    } finally {
      setSibukKupon(false);
    }
  }

  async function bayar(dariBilah = false) {
    setPesanBayar(null);
    setSibuk(true);
    try {
      const o = await buatPesanan(
        toko,
        paket && !modeBebas ? { package: paket.slug, coupon: kupon?.kode } : { amount: n },
      );
      router.push(`/dasbor/tagihan/${o.id}`);
    } catch (e) {
      setSibuk(false);
      setPesanBayar({ jenis: kodeGalat(e) === 'email_unverified' ? 'peringatan' : 'galat', teks: pesanGalat(e) });
      // Pesan galat ada di kartu Ringkasan: bawa pelanggan ke sana bila bayar dari bilah bawah.
      if (dariBilah) ringkasanRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  const k = kupon?.hasil;
  const bisaBayar = modeBebas ? nominalSah : !!paket;
  const bilahNama = modeBebas
    ? t('isi_saldo.bebas')
    : paket
      ? `${paket.name} · ${t('isi_saldo.total')}`
      : t('isi_saldo.belum_pilih');
  const bilahTotal = modeBebas ? (nominal ? rupiah(n) : '') : paket ? rupiah(k ? k.total : paket.total) : '';
  const baris = (a: string, b: string, kuat?: boolean) => (
    <div className="baris">
      <span>{a}</span>
      {kuat ? <strong>{b}</strong> : <span>{b}</span>}
    </div>
  );

  return (
    <>
      {kepala}
      {sesi && !sesi.customer.email_verified ? <BannerVerifikasi /> : null}
      {Konfigurasi.bonusIsi(store).map((b) => (
        <div key={b.title} className="pesan pesan-info">
          <Ikon nama="hadiah" kelas="ikon-kecil" />
          <span>
            <strong>{b.title}</strong> {t('hadiah.bonus_isi', { min: rupiah(b.min_purchase), nilai: b.display_value })}
          </span>
        </div>
      ))}
      <div className="isi-saldo-tata">
        <div style={{ display: 'grid', gap: 20, minWidth: 0 }}>
          <h2 className="label">{t('isi_saldo.pilih')}</h2>
          <div className="grid-paket">
            {data.packages.map((p) => (
              <PilihPaket
                key={p.slug}
                p={p}
                terpilih={!modeBebas && p.slug === slug}
                onPilih={() => {
                  setSlug(p.slug);
                  setModeBebas(false);
                  setNominal('');
                  if (kupon) void cekKupon(kupon.kode, p.slug);
                }}
              />
            ))}
          </div>
          {bebas ? (
            <section className="kartu kartu-isi" style={{ display: 'grid', gap: 14 }}>
              <h2 style={{ fontSize: 16 }}>{t('isi_saldo.bebas')}</h2>
              {cepat.length ? (
                <div className="chip-baris">
                  {cepat.map((x) => (
                    <button key={x} type="button" className="chip" onClick={() => pilihNominal(String(x))}>
                      {rupiah(x)}
                    </button>
                  ))}
                </div>
              ) : null}
              <Isian
                id="nominal-bebas"
                label={t('isi_saldo.bebas_isian')}
                type="number"
                inputMode="numeric"
                min={bebas.min}
                max={bebas.max}
                step={bebas.step || 1000}
                value={nominal}
                autoFocus={modeBebas}
                bantu={bantuBebas}
                galat={modeBebas && nominal && !nominalSah ? bantuBebas : undefined}
                onChange={(e) => pilihNominal(e.target.value)}
              />
            </section>
          ) : null}
          {data.coupons_enabled ? (
            <section className="kartu kartu-isi" style={{ display: 'grid', gap: 12 }}>
              <label htmlFor="kupon" className="label">
                {t('isi_saldo.kupon')}
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="kupon"
                  className="input"
                  autoComplete="off"
                  maxLength={40}
                  style={{ flex: 1 }}
                  value={kodeKupon}
                  onChange={(e) => setKodeKupon(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void cekKupon(kodeKupon.trim(), modeBebas ? null : slug);
                    }
                  }}
                />
                <Tombol sibuk={sibukKupon} onClick={() => cekKupon(kodeKupon.trim(), modeBebas ? null : slug)}>
                  {t('isi_saldo.kupon_pakai')}
                </Tombol>
              </div>
              <div aria-live="polite">
                {pesanKupon ? <Pesan jenis={pesanKupon.jenis}>{pesanKupon.teks}</Pesan> : null}
              </div>
            </section>
          ) : null}
        </div>
        <aside
          ref={ringkasanRef}
          className="kartu"
          style={{ position: 'sticky', top: 'calc(var(--tinggi-kepala) + 72px)' }}
        >
          <div className="kartu-kepala">
            <h2>{t('isi_saldo.ringkasan')}</h2>
          </div>
          <div className="kartu-isi" style={{ display: 'grid', gap: 16 }}>
            <div className="rincian" style={{ padding: 0 }}>
              {modeBebas ? (
                <>
                  {baris(t('isi_saldo.harga'), nominal ? rupiah(n) : '-')}
                  <p className="redup kecil">{t('isi_saldo.biaya_bebas')}</p>
                </>
              ) : paket ? (
                <>
                  {baris(t('isi_saldo.harga'), rupiah(paket.price))}
                  {k ? baris(t('isi_saldo.potongan_kupon'), rupiah(k.price)) : null}
                  {baris(t('isi_saldo.biaya'), rupiah(k ? k.fee : paket.fee))}
                  <div className="rincian-garis" />
                  {baris(t('isi_saldo.total'), rupiah(k ? k.total : paket.total), true)}
                  {baris(t('isi_saldo.diterima'), paket.display_value)}
                </>
              ) : (
                <p className="redup kecil">{t('isi_saldo.belum_pilih')}</p>
              )}
            </div>
            <div aria-live="polite">
              {pesanBayar ? <Pesan jenis={pesanBayar.jenis}>{pesanBayar.teks}</Pesan> : null}
            </div>
            <Tombol varian="utama" besar penuh sibuk={sibuk} disabled={!bisaBayar} onClick={() => bayar()}>
              <Ikon nama="qr" kelas="ikon-kecil" />
              {t('isi_saldo.bayar')}
            </Tombol>
          </div>
        </aside>
      </div>
      <section className="bilah-bayar" aria-label={t('isi_saldo.ringkasan')} hidden={ringkasanTampak}>
        <div className="bilah-bayar-teks">
          <span className="bilah-bayar-nama">{bilahNama}</span>
          <strong className="bilah-bayar-total angka">{bilahTotal}</strong>
        </div>
        <Tombol varian="utama" sibuk={sibuk} disabled={!bisaBayar} onClick={() => bayar(true)}>
          <Ikon nama="qr" kelas="ikon-kecil" />
          {t('isi_saldo.bayar_singkat')}
        </Tombol>
      </section>
    </>
  );
}
