// INTI — jangan diedit. Bentuk pengaturan di src/tema/tema.ts + fungsi yang menerapkannya (konfigurasi.js).
import type { Promotions, Store } from '@bangunweb/toko';

export type BagianBeranda = 'penyedia' | 'etalase' | 'developer' | 'paket' | 'kalkulator' | 'faq';
export type NamaMenu = 'model' | 'harga' | 'layanan' | 'panduan' | 'kalkulator' | 'faq';

export interface Tema {
  merek?: { nama?: string; tagline?: string; deskripsi?: string; logo?: string; warna?: string };
  tampilan?: {
    mode?: 'otomatis' | 'terang' | 'gelap';
    sudut?: number | null;
    huruf?: string;
    lebar?: number | null;
  };
  menu?: { sembunyikan?: NamaMenu[]; tambah?: { teks: string; alamat: string }[] };
  beranda?: {
    spanduk?: { gambar: string; alamat?: string; keterangan?: string; mulai?: string; sampai?: string }[];
    urutan?: BagianBeranda[];
  };
  fitur?: {
    masuk_google?: boolean;
    chat?: boolean;
    /** v1.6: halaman Lagu, video & suara (dasbor/media). */
    media?: boolean;
    layanan?: boolean;
    nominal_bebas?: boolean;
    undangan?: boolean;
    promosi_panel?: boolean;
  };
  pengumuman?: {
    teks?: string;
    tombol?: string;
    alamat?: string;
    mulai?: string;
    sampai?: string;
    bisa_ditutup?: boolean;
  };
  kontak?: Partial<
    Record<
      'email' | 'whatsapp' | 'telegram' | 'instagram' | 'tiktok' | 'facebook' | 'youtube' | 'x' | 'threads' | 'discord',
      string
    >
  >;
  tombol_whatsapp?: { nyala?: boolean; pesan?: string };
  kaki?: { catatan?: string };
  isi_saldo?: { nominal_cepat?: number[] };
  chat?: { model?: string; arahan?: string };
  analitik?: { ga4?: string; gtm?: string; meta_pixel?: string; tiktok_pixel?: string };
  aplikasi?: { android?: string; windows?: string; mac?: string; linux?: string };
  /** Halaman Hadiah (event, check-in, tukar kode). */
  hadiah?: boolean;
}

interface Pita {
  teks: string;
  tombol: string;
  alamat: string;
  tutup: (() => void) | null;
}

export declare const Konfigurasi: {
  terapkan(store: Store): Store;
  tampilan(): { mode: 'terang' | 'gelap' | null; gaya: Record<string, string> };
  pasangTampilan(): void;
  menu<T extends [string, string, ...unknown[]]>(
    daftar: T[],
  ): { bawaan: T[]; tambah: { teks: string; alamat: string }[] };
  menuTampil(nama: NamaMenu): boolean;
  bagianBeranda(): BagianBeranda[];
  pengumuman(sekarang?: number): Pita | null;
  bannerPanel(store: Store | null): Pita | null;
  popupPanel(store: Store | null): {
    judul: string;
    teks: string;
    gambar: string | null;
    tombol: string;
    alamat: string;
    ingat: () => void;
  } | null;
  bonusDaftar(store: Store | null): NonNullable<Promotions['signup_bonus']> | null;
  bonusIsi(store: Store | null): Promotions['topup_bonuses'];
  hadiahDiSini(store: Store | null): boolean;
  spanduk(): { gambar: string; alamat: string; keterangan: string }[];
  tombolWa(store: Store | null): { alamat: string } | null;
  aplikasi(): ['android' | 'windows' | 'mac' | 'linux', string][];
  sosmed(): [string, string][];
  pasangAnalitik(): void;
  lacak(jenis: 'daftar' | 'beli', d?: { id?: number; nilai?: number }): void;
  chat(): { model: string; arahan: string };
  nominalCepat(): number[];
  fitur(nama: keyof NonNullable<Tema['fitur']>): boolean;
  catatanKaki(): string;
};
