# toko-next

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
