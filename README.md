# Website toko AI — template Next.js

Template resmi [Mitra Kit](https://github.com/Bangunweb/mitra-kit) untuk website toko AI yang tersambung ke akun mitra:
harga, saldo, pembayaran QRIS, dan gerbang AI tetap diproses server toko.

## Mulai

```bash
npm install
cp .env.example .env.local   # isi alamat API + kunci publik dari panel, atau kosongkan untuk mode contoh
npm run dev                  # http://localhost:3000
```

Deploy: [Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FBangunweb%2Ftoko-next&env=NEXT_PUBLIC_TOKO_API_URL,NEXT_PUBLIC_TOKO_KEY) ·
[Netlify](https://app.netlify.com/start/deploy?repository=https://github.com/Bangunweb/toko-next) · VPS (`npm run build && npm start`).
Sesudah online, daftarkan alamat website di panel: **Saluran → Website sendiri → Alamat website yang diizinkan**.

## Ubah tampilan

| Folder | Isi |
|---|---|
| `src/tema/` | **milik Anda**: `tokens.css` (warna, huruf), `gaya.css` (komponen), `teks.ts` (semua tulisan), `ikon.tsx`, halaman di `halaman/` |
| `src/app/` | rute tipis (boleh diubah) |
| `src/inti/` | logika, **jangan diedit**: diperbarui otomatis lewat PR "Perbarui template" |

Panduan: [Ganti tampilan](https://bangunweb.github.io/mitra-kit/pemula/ganti-tampilan) ·
[Ubah pakai AI](https://bangunweb.github.io/mitra-kit/pemula/pakai-ai) · aturan agen AI di [AGENTS.md](./AGENTS.md).

Lisensi MIT.
