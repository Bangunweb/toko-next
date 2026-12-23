'use client';
// Riwayat pesanan (tabel) dengan "Muat lagi" (paginasi before=id). MILIK ANDA.
import type { Order } from '@bangunweb/toko';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { pesanGalat } from '@/inti/galat';
import { usePaket } from '@/inti/hooks';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { TabelPesanan } from '../../Etalase';
import { Ikon } from '../../ikon';
import { JudulDasbor, KotakGalat, Memuat } from '../../Komponen';
import { useToast } from '../../Toast';
import { Tombol } from '../../Tombol';

const BATAS = 20;

export default function Riwayat() {
  const { toko } = useSesi();
  const { toast } = useToast();
  const paket = usePaket().data;
  const [daftar, setDaftar] = useState<Order[] | null>(null);
  const [lagi, setLagi] = useState(false);
  const [galat, setGalat] = useState<unknown>(null);
  const [sibuk, setSibuk] = useState(false);

  async function muat(lanjut: boolean) {
    if (lanjut) setSibuk(true);
    else setGalat(null);
    try {
      const terakhir = lanjut && daftar?.length ? daftar[daftar.length - 1].id : undefined;
      const r = await toko.orders.list({ type: 'all', limit: BATAS, before: terakhir });
      setDaftar((d) => (lanjut ? [...(d || []), ...r.orders] : r.orders));
      setLagi(r.hasMore);
    } catch (e) {
      if (lanjut) toast(pesanGalat(e), 'galat');
      else setGalat(e);
    } finally {
      setSibuk(false);
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: muat sekali saat halaman dibuka
  useEffect(() => {
    void muat(false);
  }, [toko]);

  const namaPaket = Object.fromEntries((paket?.packages || []).map((p) => [p.slug, p.name]));
  const kepala = <JudulDasbor judul={t('riwayat.judul')} sub={t('riwayat.sub')} />;
  if (galat)
    return (
      <>
        {kepala}
        <KotakGalat galat={galat} ulang={() => muat(false)} />
      </>
    );
  if (!daftar)
    return (
      <>
        {kepala}
        <Memuat baris={5} />
      </>
    );
  if (!daftar.length)
    return (
      <>
        {kepala}
        <div className="kartu kosong">
          <Ikon nama="riwayat" />
          <strong>{t('riwayat.kosong')}</strong>
          <Link className="tombol tombol-utama" href="/dasbor/isi-saldo">
            {t('dasbor.isi_saldo')}
          </Link>
        </div>
      </>
    );
  return (
    <>
      {kepala}
      <section className="kartu">
        <TabelPesanan orders={daftar} namaPaket={namaPaket} />
        {lagi ? (
          <div className="kartu-kaki" style={{ textAlign: 'center' }}>
            <Tombol sibuk={sibuk} onClick={() => muat(true)}>
              {t('umum.muat_lagi')}
            </Tombol>
          </div>
        ) : null}
      </section>
    </>
  );
}
