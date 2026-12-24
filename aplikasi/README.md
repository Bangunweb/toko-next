# Aplikasi Android & desktop

Isi `aplikasi.json`, lalu buat lewat GitHub (**Actions → Aplikasi → Run workflow**) atau di komputer sendiri:

```bash
npm ci
npm run cek        # periksa isian dan alat
npm run kunci      # sekali saja: kunci tanda tangan Android. SIMPAN folder kunci/ di tempat aman
npm run android    # hasil/*.apk dan *.aab
npm run desktop    # hasil/* untuk sistem ini
```

Panduan lengkap: https://bangunweb.github.io/mitra-kit/pemula/aplikasi

| Berkas | Isi |
|---|---|
| `aplikasi.json` | Satu-satunya yang wajib diubah |
| `android/`, `desktop/`, `jembatan.js` | Kode native (login Google lewat browser, simpan QRIS, tautan luar, versi baru) |
| `kerja/` | Proyek Android/desktop yang dibuat ulang setiap kali. Jangan diubah |
| `hasil/` | APK, AAB, dan pemasang |
