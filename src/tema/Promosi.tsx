'use client';
// Pengumuman, popup, tombol WhatsApp, dan spanduk: dari src/tema/tema.ts atau panel mitra (menu Tampilan). MILIK ANDA.
import Link from 'next/link';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Konfigurasi } from '@/inti/konfigurasi';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Ikon } from './ikon';

function Tuju({ ke, kelas, children }: { ke: string; kelas?: string; children: ReactNode }) {
  return /^(https|mailto|tg):/.test(ke) ? (
    <a href={ke} className={kelas}>
      {children}
    </a>
  ) : (
    <Link href={ke} className={kelas}>
      {children}
    </Link>
  );
}

/** Baris paling atas. Dihitung di browser karena bergantung jadwal dan pilihan "tutup" pengunjung. */
export function Pengumuman() {
  const { store } = useSesi();
  const [p, setP] = useState<ReturnType<typeof Konfigurasi.pengumuman>>(null);
  useEffect(() => setP(Konfigurasi.pengumuman() || Konfigurasi.bannerPanel(store)), [store]);
  if (!p) return null;
  return (
    <aside className="banner banner-pengumuman" aria-label={t('pengumuman.label')}>
      <div className="wadah">
        <span>
          {p.teks} {p.alamat ? <Tuju ke={p.alamat}>{p.tombol || t('pengumuman.lihat')}</Tuju> : null}
        </span>
        {p.tutup ? (
          <button
            type="button"
            className="banner-tutup"
            aria-label={t('umum.tutup')}
            onClick={() => {
              p.tutup?.();
              setP(null);
            }}
          >
            <Ikon nama="tutup" kelas="ikon-kecil" />
          </button>
        ) : null}
      </div>
    </aside>
  );
}

/** Popup dari panel mitra: sekali per isi, per perangkat. */
export function Popup() {
  const { store } = useSesi();
  const [p, setP] = useState<ReturnType<typeof Konfigurasi.popupPanel>>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => setP(Konfigurasi.popupPanel(store)), [store]);
  useEffect(() => {
    if (p && dlg.current && !dlg.current.open) dlg.current.showModal();
  }, [p]);
  if (!p) return null;
  const tutup = () => {
    p.ingat();
    setP(null);
  };
  // biome-ignore lint/performance/noImgElement: gambar dari server toko
  const gambar = p.gambar ? <img src={p.gambar} alt={p.judul} className="popup-gambar" /> : null;
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: klik tautan di dalam popup menutupnya (Esc ditangani <dialog>)
    <dialog
      ref={dlg}
      className="dialog"
      aria-label={p.judul || t('pengumuman.label')}
      onClose={tutup}
      onClick={(e) => {
        if ((e.target as Element).closest('a')) tutup();
      }}
    >
      <div className="dialog-isi">
        {gambar && p.alamat ? <Tuju ke={p.alamat}>{gambar}</Tuju> : gambar}
        {p.judul ? <h2>{p.judul}</h2> : null}
        {p.teks ? <p className="redup">{p.teks}</p> : null}
        <div className="dialog-aksi">
          <button type="button" className="tombol" onClick={() => dlg.current?.close()}>
            {t('umum.tutup')}
          </button>
          {p.alamat ? (
            <Tuju ke={p.alamat} kelas="tombol tombol-utama">
              {p.tombol}
            </Tuju>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}

export function TombolWa() {
  const { store } = useSesi();
  const w = Konfigurasi.tombolWa(store);
  return w ? (
    <a className="wa-melayang" href={w.alamat} target="_blank" rel="noopener" aria-label={t('kaki.whatsapp')}>
      <Ikon nama="whatsapp" />
    </a>
  ) : null;
}

/** Gambar promo di atas beranda (src/tema/tema.ts → beranda.spanduk). */
export function Spanduk() {
  const [d, setD] = useState<ReturnType<typeof Konfigurasi.spanduk>>([]);
  useEffect(() => setD(Konfigurasi.spanduk()), []);
  if (!d.length) return null;
  return (
    <section className="spanduk" aria-label={t('pengumuman.label')}>
      <div className="wadah">
        {d.map((x) => {
          // biome-ignore lint/performance/noImgElement: ukuran diatur CSS, berkas milik mitra
          const g = <img key={x.gambar} src={x.gambar} alt={x.keterangan} />;
          return x.alamat ? (
            <Tuju key={x.gambar} ke={x.alamat}>
              {g}
            </Tuju>
          ) : (
            <div key={x.gambar}>{g}</div>
          );
        })}
      </div>
    </section>
  );
}

/** Bonus akun baru dari panel mitra (halaman Daftar dan Masuk). */
export function BonusDaftar() {
  const { store } = useSesi();
  const b = Konfigurasi.bonusDaftar(store);
  return b ? (
    <div className="pesan pesan-info" style={{ marginBottom: 16 }}>
      <Ikon nama="hadiah" kelas="ikon-kecil" />
      <span>
        <strong>{b.title}</strong>
        <br />
        {[b.text, b.quota_text].filter(Boolean).join('. ')}
      </span>
    </div>
  ) : null;
}
