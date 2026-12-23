'use client';
// Daftar tagihan (/dasbor/tagihan): pesanan terbaru; pilih satu untuk melihat QR atau bukti bayar. MILIK ANDA.
import type { Order } from '@bangunweb/toko';
import Link from 'next/link';
import { useMuat, usePaket } from '@/inti/hooks';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { TabelPesanan } from '../../Etalase';
import { Ikon } from '../../ikon';
import { JudulDasbor, KotakGalat, Memuat } from '../../Komponen';

export default function DaftarTagihan() {
  const { toko } = useSesi();
  const paket = usePaket().data;
  const { data, galat, muatUlang } = useMuat<{ orders: Order[] }>(
    () => toko.orders.list({ type: 'all', limit: 50 }),
    [toko],
  );
  const namaPaket = Object.fromEntries((paket?.packages || []).map((p) => [p.slug, p.name]));
  return (
    <>
      <JudulDasbor judul={t('tagihan.daftar_judul')} sub={t('tagihan.daftar_sub')} />
      {galat ? (
        <KotakGalat galat={galat} ulang={muatUlang} />
      ) : !data ? (
        <Memuat baris={5} />
      ) : data.orders.length ? (
        <section className="kartu">
          <TabelPesanan orders={data.orders} namaPaket={namaPaket} />
        </section>
      ) : (
        <div className="kartu kosong">
          <Ikon nama="struk" />
          <strong>{t('riwayat.kosong')}</strong>
          <Link className="tombol tombol-utama" href="/dasbor/isi-saldo">
            {t('dasbor.isi_saldo')}
          </Link>
        </div>
      )}
    </>
  );
}
