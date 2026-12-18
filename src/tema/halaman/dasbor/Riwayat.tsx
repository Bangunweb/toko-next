'use client';
// Riwayat pesanan dengan "Muat lagi" (paginasi before=id). MILIK ANDA.
import type { Order } from '@bangunweb/toko';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { pesanGalat } from '@/inti/galat';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { BarisPesanan, JudulDasbor, Kosong, KotakGalat, Memuat } from '../../Komponen';
import { useToast } from '../../Toast';
import { Tombol } from '../../Tombol';

const BATAS = 20;

export default function Riwayat() {
  const { toko } = useSesi();
  const { toast } = useToast();
  const [daftar, setDaftar] = useState<Order[] | null>(null);
  const [lagi, setLagi] = useState(false);
  const [galat, setGalat] = useState<unknown>(null);
  const [sibuk, setSibuk] = useState(false);

  const muat = useCallback(
    async (sebelum?: number) => {
      setSibuk(true);
      try {
        const r = await toko.orders.list({ limit: BATAS, before: sebelum });
        setDaftar((d) => (sebelum && d ? [...d, ...r.orders] : r.orders));
        setLagi(r.hasMore);
        setGalat(null);
      } catch (e) {
        if (sebelum) toast(pesanGalat(e), 'galat');
        else setGalat(e);
      } finally {
        setSibuk(false);
      }
    },
    [toko, toast],
  );
  useEffect(() => {
    void muat();
  }, [muat]);

  return (
    <>
      <JudulDasbor judul={t('riwayat.judul')} sub={t('riwayat.sub')} />
      {galat ? <KotakGalat galat={galat} ulang={() => muat()} /> : null}
      {!daftar && !galat ? <Memuat baris={5} /> : null}
      {daftar && daftar.length === 0 ? (
        <div className="kartu">
          <Kosong ikon="riwayat" judul={t('riwayat.kosong')}>
            <Link className="tombol tombol-utama" href="/dasbor/isi-saldo">
              {t('dasbor.isi_saldo')}
            </Link>
          </Kosong>
        </div>
      ) : null}
      {daftar?.length ? (
        <section className="kartu">
          <ul className="daftar">
            {daftar.map((o) => (
              <BarisPesanan key={o.id} o={o} />
            ))}
          </ul>
          {lagi ? (
            <div className="kartu-kaki" style={{ textAlign: 'center' }}>
              <Tombol sibuk={sibuk} onClick={() => muat(daftar[daftar.length - 1].id)}>
                {t('umum.muat_lagi')}
              </Tombol>
            </div>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
