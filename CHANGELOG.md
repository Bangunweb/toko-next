# toko-next

## 1.6.0

### Minor Changes

- a99514e: Halaman Lagu, video & suara (buat musik, suara, video AI dari dasbor) dan `toko.ai.gateway` untuk gerbang media.

### Patch Changes

- Updated dependencies [a99514e]
  - @bangunweb/toko@1.6.0

## 1.5.1

### Patch Changes

- @bangunweb/toko@1.5.1

## 1.5.0

### Minor Changes

- 415921c: Aplikasi Android (APK/AAB) dan desktop (Windows, macOS, Linux) dari website toko lewat folder `aplikasi/`, di komputer sendiri atau GitHub Actions; `npx create-bangunweb-toko tambah-aplikasi`. Berkas pengaturan lengkap (`tema/tema.js`, `src/tema/tema.ts`): merek, tampilan, menu, susunan beranda, spanduk, fitur, pengumuman, kontak, tombol WhatsApp, analitik. Halaman Hadiah + `toko.events` (event, check-in harian, tukar kode) dan `store.promotions` (banner, popup, bonus) dari Storefront API 1.4.

### Patch Changes

- Updated dependencies [415921c]
  - @bangunweb/toko@1.5.0

## 1.4.0

### Patch Changes

- Updated dependencies
  - @bangunweb/toko@1.4.0

## 1.3.1

### Patch Changes

- Perbaikan: kunci pesanan tidak menggandakan tagihan, pilihan tamu bertahan sampai selesai mendaftar, QR kedaluwarsa diambil ulang, alamat API tanpa https:// diterima, `waitForPayment` berhenti pada 4xx.
- Updated dependencies
  - @bangunweb/toko@1.3.1

## 1.3.0

### Minor Changes

- Jual VPS, domain, hosting, GPU, dan AI Studio di website sendiri: `toko.services.*`, `orders.create({ type })`, halaman Layanan dan Layanan saya, webhook `service.active`.

### Patch Changes

- Updated dependencies
  - @bangunweb/toko@1.3.0

## 1.2.0

### Patch Changes

- Updated dependencies
  - @bangunweb/toko@1.2.0

## 1.1.0

### Minor Changes

- Tampilan v1.1 "Etalase": beranda katalog (cari model, harga mulai per jenis, kisi penyedia berlogo, etalase, kode
  multi-endpoint, tabel paket + bonus, kalkulator biaya, FAQ), halaman Model baru (saring penyedia/harga/akses, urut,
  halaman), detail model, Panduan mulai cepat, dasbor bersidebar bergrup dengan grafik pemakaian Rupiah, Kunci API, Tagihan.
  SDK: tipe Model + `provider`, `provider_name`, `logo`, `logo_mono`, `description`, `media`; Usage + `rupiah`/`display`
  per hari dan per model; mode contoh 13 model berlogo. Batas ukuran IIFE 15 KB gzip.

### Patch Changes

- Updated dependencies
  - @bangunweb/toko@1.1.0

## 1.0.4

### Patch Changes

- Daftar model menampilkan musik, video, dan suara dengan harga per satuan
- Updated dependencies
  - @bangunweb/toko@1.0.4

## 1.0.3

### Patch Changes

- @bangunweb/toko@1.0.3

## 1.0.2

### Patch Changes

- Paket terbit di npm: starter HTML kembali memuat SDK dari jsDelivr (cadangan salinan lokal tetap), template Next.js bergantung ke `@bangunweb/toko` dari npm, dokumentasi tanpa kotak "npm belum terbit".
- Updated dependencies
  - @bangunweb/toko@1.0.2

## 1.0.1

### Patch Changes

- Perbaikan sesudah rilis pertama. SDK: GET diulang sekali saat timeout/jaringan putus (POST tidak pernah), `apiUrl`
  berakhiran `/v1` dinormalkan, Node 18 ditolak dengan galat jelas `not_supported` (butuh Node 20+). Starter: daftar akun
  diulang otomatis bila jawaban hilang, bilah Bayar lengket di HP, merek toko tetap tampil saat server lambat (tombol
  "Coba lagi"), tagihan menampilkan tanggal, daftar model dipotong 30 baris, pesan galat Daftar lebih jelas. ZIP HTML
  memakai SDK salinan lokal selama paket npm belum terbit (tanpa galat 404 CDN). Docs: status npm, sumber IP klien yang
  aman, pratinjau tautan, logo baru.
- Updated dependencies
  - @bangunweb/toko@1.0.1
