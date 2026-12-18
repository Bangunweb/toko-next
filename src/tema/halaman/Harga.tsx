'use client';
// Harga: semua paket, nominal bebas, cek kupon. MILIK ANDA.
import type { CouponResult, PackageList } from '@bangunweb/toko';
import Link from 'next/link';
import { useState } from 'react';
import { rupiah } from '@/inti/format';
import { pesanGalat } from '@/inti/galat';
import { usePaket } from '@/inti/hooks';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Pesan } from '../Isian';
import { Ikon } from '../ikon';
import { KartuPaket, Kosong, KotakGalat, Memuat } from '../Komponen';

export default function Harga({ awal }: { awal: PackageList | null }) {
  const { store, sesi } = useSesi();
  const { data, galat, memuat, muatUlang } = usePaket(awal);
  const bebas = store?.features?.custom_amount !== false ? data?.custom_amount : null;
  const tujuanBebas = '/dasbor/isi-saldo?bebas=1';

  return (
    <>
      <section className="judul-halaman">
        <div className="wadah">
          <h1>{t('harga.judul')}</h1>
          <p>{t('harga.sub')}</p>
        </div>
      </section>
      <div className="wadah" style={{ display: 'grid', gap: 28 }}>
        {!data && memuat ? <Memuat baris={4} /> : null}
        {!data && galat ? <KotakGalat galat={galat} ulang={muatUlang} /> : null}
        {data ? (
          <>
            {data.packages.length ? (
              <div className="grid-paket">
                {data.packages.map((p) => (
                  <KartuPaket key={p.slug} p={p} />
                ))}
              </div>
            ) : (
              <div className="kartu">
                <Kosong ikon="tag" isi={t('harga.kosong')} />
              </div>
            )}
            {bebas || (data.coupons_enabled && data.packages.length) ? (
              <div className="grid-2">
                {bebas ? (
                  <div className="kartu kartu-isi">
                    <h2 style={{ fontSize: 18 }}>{t('harga.bebas_judul')}</h2>
                    <p className="redup" style={{ margin: '6px 0 18px' }}>
                      {t('harga.bebas_sub', { min: rupiah(bebas.min), maks: rupiah(bebas.max) })}
                    </p>
                    <Link className="tombol" href={sesi ? tujuanBebas : `/masuk?ke=${encodeURIComponent(tujuanBebas)}`}>
                      {t('harga.bebas_tombol')}
                      <Ikon nama="panah" kelas="ikon-kecil" />
                    </Link>
                  </div>
                ) : null}
                {data.coupons_enabled && data.packages.length ? <FormKupon paket={data} /> : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </>
  );
}

function FormKupon({ paket }: { paket: PackageList }) {
  const { toko } = useSesi();
  const [kode, setKode] = useState('');
  const [slug, setSlug] = useState(paket.packages[0]?.slug || '');
  const [hasil, setHasil] = useState<CouponResult | null>(null);
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  return (
    <form
      className="kartu kartu-isi form"
      onSubmit={async (e) => {
        e.preventDefault();
        setSibuk(true);
        setGalat('');
        setHasil(null);
        try {
          setHasil(await toko.store.checkCoupon(kode.trim(), slug));
        } catch (err) {
          setGalat(pesanGalat(err));
        } finally {
          setSibuk(false);
        }
      }}
    >
      <div>
        <h2 style={{ fontSize: 18 }}>{t('harga.kupon_judul')}</h2>
        <p className="redup" style={{ marginTop: 6 }}>
          {t('harga.kupon_sub')}
        </p>
      </div>
      <div className="grid-2" style={{ gap: 12 }}>
        <div className="isian">
          <label htmlFor="kupon">{t('harga.kupon_isian')}</label>
          <input
            className="input"
            id="kupon"
            required
            maxLength={40}
            autoComplete="off"
            value={kode}
            onChange={(e) => setKode(e.target.value)}
          />
        </div>
        <div className="isian">
          <label htmlFor="kupon-paket">{t('harga.kupon_paket')}</label>
          <select className="input" id="kupon-paket" value={slug} onChange={(e) => setSlug(e.target.value)}>
            {paket.packages.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name} · {rupiah(p.price)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div aria-live="polite">
        {hasil?.valid ? <Pesan jenis="sukses">{t('harga.kupon_berlaku', { total: rupiah(hasil.total) })}</Pesan> : null}
        {hasil && !hasil.valid ? <Pesan jenis="galat">{hasil.message || t('harga.kupon_tidak')}</Pesan> : null}
        {galat ? <Pesan jenis="galat">{galat}</Pesan> : null}
      </div>
      <div>
        <button className="tombol" type="submit" disabled={sibuk}>
          {sibuk ? <span className="putar" aria-hidden="true" /> : null}
          {t('harga.kupon_cek')}
        </button>
      </div>
    </form>
  );
}
