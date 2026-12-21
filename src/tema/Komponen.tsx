'use client';
// Komponen tampilan yang dipakai beberapa halaman (komponen etalase v1.1 ada di Etalase.tsx). MILIK ANDA.
import type { Package } from '@bangunweb/toko';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { rupiah } from '@/inti/format';
import { pesanGalat } from '@/inti/galat';
import { t } from '@/inti/teks';
import { Ikon, type NamaIkon } from './ikon';

/* ---------- status muat / galat ---------- */

export function Memuat({ baris = 3 }: { baris?: number }) {
  return (
    <div className="kartu kartu-isi" role="status" aria-busy="true" aria-label={t('umum.memuat')}>
      {Array.from({ length: baris }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: kerangka statis
        <span key={i} className="muat" style={{ width: `${90 - i * 18}%`, marginTop: i ? 12 : 0 }} />
      ))}
    </div>
  );
}

export function KotakGalat({ galat, ulang }: { galat: unknown; ulang?: () => void }) {
  return (
    <div className="kartu kosong" role="alert">
      <Ikon nama="peringatan" />
      <strong>{t('umum.gagal_muat')}</strong>
      <span>{pesanGalat(galat)}</span>
      {ulang ? (
        <button type="button" className="tombol" onClick={ulang}>
          <Ikon nama="segar" kelas="ikon-kecil" />
          {t('umum.coba_lagi')}
        </button>
      ) : null}
    </div>
  );
}

export function Kosong({
  ikon,
  judul,
  isi,
  children,
}: {
  ikon: NamaIkon;
  judul?: string;
  isi?: string;
  children?: ReactNode;
}) {
  return (
    <div className="kosong">
      <Ikon nama={ikon} />
      {judul ? <strong>{judul}</strong> : null}
      {isi ? <span>{isi}</span> : null}
      {children}
    </div>
  );
}

const KELAS_STATUS: Record<string, string> = {
  pending: 'lencana-peringatan',
  paid: 'lencana-sukses',
  refunded: 'lencana-merek',
};

export function LencanaStatus({ status }: { status: string }) {
  return (
    <span className={`lencana ${KELAS_STATUS[status] ?? ''}`}>
      <span className="titik" />
      {t(`riwayat.status.${status}`)}
    </span>
  );
}

/* ---------- paket ---------- */

const sorot = (p: Package) => !!p.badge && /populer|terlaris|rekomendasi/i.test(p.badge);

function IsiPaket({ p }: { p: Package }) {
  return (
    <>
      <div className="paket-atas">
        <span className="paket-nama">{p.name}</span>
        {p.badge ? <span className={`lencana ${sorot(p) ? 'lencana-merek' : ''}`}>{p.badge}</span> : null}
      </div>
      <div className="paket-harga">{rupiah(p.price)}</div>
      <div className="paket-terima">
        {t('harga.diterima')}: <strong>{p.display_value}</strong>
        {(p.bonus_tokens ?? 0) > 0 ? (
          <span className="lencana lencana-sukses" style={{ marginLeft: 6 }}>
            {t('harga.bonus')}
          </span>
        ) : null}
      </div>
      <div className="paket-rinci">
        <div className="baris">
          <span>{t('harga.harga')}</span>
          <span>{rupiah(p.price)}</span>
        </div>
        <div className="baris">
          <span>{t('harga.biaya')}</span>
          <span>{rupiah(p.fee)}</span>
        </div>
        <div className="baris">
          <span>{t('harga.total')}</span>
          <strong className="angka">{rupiah(p.total)}</strong>
        </div>
      </div>
    </>
  );
}

/** Kartu paket yang bisa dipilih (halaman isi saldo). */
export function PilihPaket({ p, terpilih, onPilih }: { p: Package; terpilih: boolean; onPilih: () => void }) {
  return (
    <button
      type="button"
      className="kartu paket paket-pilih"
      aria-pressed={terpilih}
      data-slug={p.slug}
      onClick={onPilih}
    >
      <IsiPaket p={p} />
    </button>
  );
}

export function TombolSalin({ teks, label, kelas = 'tombol' }: { teks: string; label?: string; kelas?: string }) {
  const [tersalin, setTersalin] = useState(false);
  return (
    <button
      type="button"
      className={kelas}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(teks);
        } catch {
          const ta = document.createElement('textarea');
          ta.value = teks;
          ta.style.cssText = 'position:fixed;opacity:0';
          document.body.append(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        setTersalin(true);
        setTimeout(() => setTersalin(false), 1600);
      }}
    >
      <Ikon nama={tersalin ? 'centang' : 'salin'} kelas="ikon-kecil" />
      <span>{tersalin ? t('umum.tersalin') : label || t('umum.salin')}</span>
    </button>
  );
}

/* ---------- dasbor ---------- */

export function JudulDasbor({ judul, sub, children }: { judul: string; sub?: string | null; children?: ReactNode }) {
  return (
    <div className="dasbor-judul">
      <div>
        <h1>{judul}</h1>
        {sub ? <p>{sub}</p> : null}
      </div>
      {children ? <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{children}</div> : null}
    </div>
  );
}

export function BannerVerifikasi() {
  return (
    <div className="pesan pesan-peringatan" role="note" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
      <Ikon nama="surat" kelas="ikon-kecil" />
      <span style={{ flex: 1, minWidth: 200 }}>
        <strong>{t('dasbor.verifikasi_judul')}</strong> {t('dasbor.verifikasi_isi')}
      </span>
      <Link className="tombol tombol-kecil" href="/verifikasi">
        {t('dasbor.verifikasi_tombol')}
      </Link>
    </div>
  );
}

/** Kerangka auth (masuk/daftar/dll). */
export function KartuAuth({ judul, sub, children }: { judul: string; sub?: string | null; children: ReactNode }) {
  return (
    <div className="auth">
      <div className="kartu">
        <div className="kartu-isi">
          <h1>{judul}</h1>
          {sub ? <p className="auth-sub">{sub}</p> : null}
          {children}
        </div>
      </div>
    </div>
  );
}
