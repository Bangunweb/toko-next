'use client';
// Kerangka dasbor: sidebar bergrup (PC), bilah atas (judul + saldo pil + Isi saldo), nav bawah 5 tab + laci menu (HP).
// Saldo dimuat sekali di sini dan dibagikan ke halaman lewat useSaldoDasbor(). MILIK ANDA.
import type { Customer, Store } from '@bangunweb/toko';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { angka } from '@/inti/format';
import { inisial } from '@/inti/katalog';
import { Konfigurasi } from '@/inti/konfigurasi';
import { useSesi, WajibMasuk } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { BannerContoh } from './BannerContoh';
import { Ikon, type NamaIkon } from './ikon';
import { Memuat } from './Komponen';
import { Logo } from './Logo';
import { Pengumuman } from './Promosi';

type Menu = [string, string, NamaIkon];

// [jalur, kunci teks dasbor.menu.*, ikon]
const GRUP_DASBOR: [string | null, Menu[]][] = [
  [
    null,
    [
      ['/dasbor', 'ringkasan', 'kisi'],
      ['/dasbor/chat', 'chat', 'chat'],
      ['/dasbor/media', 'media', 'musik'],
    ],
  ],
  [
    'api',
    [
      ['/dasbor/kunci', 'kunci', 'kunci'],
      ['/dasbor/pemakaian', 'pemakaian', 'grafik'],
      ['/panduan', 'panduan', 'buku'],
    ],
  ],
  [
    'layanan',
    [
      ['/dasbor/layanan', 'layanan', 'lapis'],
      ['/layanan', 'pesan_layanan', 'tambah'],
    ],
  ],
  [
    'saldo',
    [
      ['/dasbor/isi-saldo', 'isi_saldo', 'dompet'],
      ['/dasbor/hadiah', 'hadiah', 'hadiah'],
      ['/dasbor/riwayat', 'riwayat', 'riwayat'],
      ['/dasbor/tagihan', 'tagihan', 'struk'],
    ],
  ],
  ['akun', [['/dasbor/akun', 'akun', 'pengguna']]],
];

// Navigasi bawah di HP: 5 tujuan paling sering.
const NAV_BAWAH: Menu[] = [
  ['/dasbor', 'ringkasan', 'kisi'],
  ['/dasbor/kunci', 'kunci_pendek', 'kunci'],
  ['/dasbor/chat', 'chat', 'chat'],
  ['/dasbor/isi-saldo', 'saldo_pendek', 'dompet'],
  ['/dasbor/akun', 'akun_pendek', 'pengguna'],
];

interface NilaiSaldo {
  pelanggan: Customer | null;
  /** Profil + saldo; satu permintaan dipakai bersama bilah atas dan halaman. segar = muat ulang. */
  ambil: (segar?: boolean) => Promise<Customer>;
  /** Muat ulang profil + saldo (mis. sesudah tagihan lunas). */
  segarkan: () => Promise<Customer | null>;
}

const KonteksSaldo = createContext<NilaiSaldo | null>(null);

/** Profil + saldo pelanggan yang dipakai bersama bilah atas dan halaman dasbor. */
export function useSaldoDasbor(): NilaiSaldo {
  const k = useContext(KonteksSaldo);
  if (!k) throw new Error('useSaldoDasbor() harus di dalam <KerangkaDasbor>.');
  return k;
}

/** Menu yang dimatikan di src/tema/tema.ts (atau halaman Hadiah bila toko tidak memakai Event) tidak ditampilkan. */
function menuDasbor(j: string, store: Store | null): boolean {
  if (j === '/dasbor/chat') return Konfigurasi.fitur('chat');
  if (j === '/dasbor/media') return Konfigurasi.fitur('media');
  if (j === '/panduan') return Konfigurasi.menuTampil('panduan');
  if (j === '/dasbor/hadiah') return Konfigurasi.hadiahDiSini(store);
  return true;
}

function GrupNav({ jalur }: { jalur: string }) {
  const { store } = useSesi();
  // Grup Layanan hanya bila toko menjual layanan yang bisa dipesan di sini.
  const tampil = GRUP_DASBOR.filter(([g]) => g !== 'layanan' || store?.features?.service_orders);
  return tampil.map(([grup, daftar]) => (
    <div key={grup || 'utama'} className="grup-nav">
      {grup ? <small>{t(`dasbor.grup.${grup}`)}</small> : null}
      {daftar
        .filter(([j]) => menuDasbor(j, store))
        .map(([j, k, i]) => (
          <Link key={j} href={j} aria-current={aktifDi(jalur, j) ? 'page' : undefined}>
            <Ikon nama={i} />
            {t(`dasbor.menu.${k}`)}
          </Link>
        ))}
    </div>
  ));
}

/** /dasbor/tagihan/12 tetap menandai menu Tagihan. */
function aktifDi(jalur: string, j: string): boolean {
  return jalur === j || (j === '/dasbor/tagihan' && jalur.startsWith('/dasbor/tagihan/'));
}

export function KerangkaDasbor({ children }: { children: ReactNode }) {
  const { toko, store, sesi } = useSesi();
  const jalur = usePathname() || '/dasbor';
  const laci = useRef<HTMLDialogElement>(null);
  const [pelanggan, setPelanggan] = useState<Customer | null>(null);
  const [saldoGagal, setSaldoGagal] = useState(false);
  const idPelanggan = sesi?.customer.id;

  const janji = useRef<{ id: number | undefined; p: Promise<Customer> } | null>(null);

  const ambil = useCallback(
    (segar = false) => {
      const id = toko.auth.session()?.customer.id;
      if (!janji.current || segar || janji.current.id !== id) {
        const p = toko.me.get();
        janji.current = { id, p };
        p.then(
          (x) => {
            setPelanggan(x);
            setSaldoGagal(false);
          },
          () => {
            if (janji.current?.p === p) janji.current = null;
            setSaldoGagal(true);
          },
        );
      }
      return janji.current.p;
    },
    [toko],
  );
  const segarkan = useCallback(() => ambil(true).catch(() => null), [ambil]);

  useEffect(() => {
    if (idPelanggan) ambil().catch(() => {});
  }, [idPelanggan, ambil]);

  // Pindah halaman → tutup laci menu HP.
  // biome-ignore lint/correctness/useExhaustiveDependencies: dipicu pindah halaman
  useEffect(() => {
    laci.current?.close();
  }, [jalur]);

  const entri = GRUP_DASBOR.flatMap(([, d]) => d).find(([j]) => aktifDi(jalur, j));
  const judul = entri ? t(`dasbor.menu.${entri[1]}`) : t('nav.dasbor');
  const p = pelanggan || sesi?.customer || null;
  const saldo = saldoGagal ? '-' : pelanggan ? pelanggan.balance?.display || angka(pelanggan.balance?.tokens) : '…';

  return (
    <KonteksSaldo.Provider value={{ pelanggan, ambil, segarkan }}>
      <div className="das">
        <div className="das-kolom">
          <aside className="das-sisi" aria-label="Dasbor">
            <Logo store={store} />
            <GrupNav jalur={jalur} />
            <Link className="das-sisi-kaki" href="/dasbor/akun" style={{ color: 'inherit' }}>
              <span className="avatar" aria-hidden="true">
                {inisial(p?.name)}
              </span>
              <div>
                <strong>{p?.name || ''}</strong>
                <span>{p?.email || ''}</span>
              </div>
            </Link>
          </aside>
        </div>
        <div className="das-utama">
          <Pengumuman />
          <BannerContoh />
          <header className="das-atas">
            <button
              type="button"
              className="tombol tombol-ikon tombol-menu"
              aria-label={t('nav.menu')}
              onClick={() => laci.current?.showModal()}
            >
              <Ikon nama="menu" />
            </button>
            <div className="das-atas-judul">{judul}</div>
            <div className="das-atas-kanan">
              <Link className="saldo-pil" href="/dasbor/isi-saldo" aria-label={t('dasbor.saldo')}>
                <Ikon nama="dompet" />
                <span data-uji="saldo-atas">{saldo}</span>
              </Link>
              <Link className="tombol tombol-utama tombol-kecil sembunyi-hp" href="/dasbor/isi-saldo">
                <Ikon nama="tambah" kelas="ikon-kecil" />
                {t('dasbor.isi_saldo')}
              </Link>
            </div>
          </header>
          <main id="isi" className="dasbor-isi" tabIndex={-1}>
            <WajibMasuk memuat={<Memuat baris={4} />}>{children}</WajibMasuk>
          </main>
        </div>
        <nav className="nav-bawah" aria-label="Dasbor">
          {NAV_BAWAH.filter(([j]) => menuDasbor(j, store)).map(([j, k, i]) => (
            <Link key={j} href={j} aria-current={jalur === j ? 'page' : undefined}>
              <Ikon nama={i} />
              {t(`dasbor.menu.${k}`)}
            </Link>
          ))}
        </nav>
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: klik latar laci = tutup (Esc ditangani <dialog>) */}
        <dialog
          ref={laci}
          className="das-laci"
          aria-label={t('nav.menu')}
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
        >
          <div className="das-laci-atas">
            <Logo store={store} />
            <button
              type="button"
              className="tombol tombol-hantu tombol-ikon"
              aria-label={t('umum.tutup')}
              onClick={() => laci.current?.close()}
            >
              <Ikon nama="tutup" />
            </button>
          </div>
          <GrupNav jalur={jalur} />
          <div className="grup-nav">
            <Link href="/">
              <Ikon nama="rumah" />
              {t('dasbor.ke_situs')}
            </Link>
          </div>
        </dialog>
      </div>
    </KonteksSaldo.Provider>
  );
}
