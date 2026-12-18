# Website toko AI — template Next.js

Template resmi [Mitra Kit](https://github.com/Bangunweb/mitra-kit) untuk website toko AI yang tersambung ke akun mitra:
harga, saldo, pembayaran QRIS, dan gerbang AI tetap diproses server toko.

[![Deploy ke Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FBangunweb%2Ftoko-next&env=NEXT_PUBLIC_TOKO_API_URL,NEXT_PUBLIC_TOKO_KEY&envDescription=Alamat%20API%20dan%20kunci%20publik%20dari%20panel%20mitra&envLink=https%3A%2F%2Fbangunweb.github.io%2Fmitra-kit%2Fpemula%2Fdeploy-vercel&project-name=toko-ai&repository-name=toko-ai)
[![Deploy ke Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Bangunweb/toko-next)

[Coba demo](https://bangunweb.github.io/mitra-kit/demo/) ·
[Panduan pemula (tanpa koding)](https://bangunweb.github.io/mitra-kit/pemula/deploy-vercel) ·
[Dokumentasi](https://bangunweb.github.io/mitra-kit/)

<a href="https://bangunweb.github.io/mitra-kit/demo/"><img src="https://raw.githubusercontent.com/Bangunweb/mitra-kit/main/docs/public/gambar/hero.png" alt="Contoh website toko dari template ini di komputer dan HP" width="760"></a>

Saat deploy, Vercel/Netlify meminta dua nilai dari panel mitra (**Saluran → Website sendiri → Kunci & alamat API**):
`NEXT_PUBLIC_TOKO_API_URL` (Alamat API, mis. `https://namatoko.bangunweb.com`) dan `NEXT_PUBLIC_TOKO_KEY` (kunci publik
`pk_live_…`). Kosongkan keduanya untuk mencoba dalam mode contoh.

## Mulai

```bash
npm install
cp .env.example .env.local   # isi alamat API + kunci publik dari panel, atau kosongkan untuk mode contoh
npm run dev                  # http://localhost:3000
```

Deploy: [Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FBangunweb%2Ftoko-next&env=NEXT_PUBLIC_TOKO_API_URL,NEXT_PUBLIC_TOKO_KEY&envDescription=Alamat%20API%20dan%20kunci%20publik%20dari%20panel%20mitra&envLink=https%3A%2F%2Fbangunweb.github.io%2Fmitra-kit%2Fpemula%2Fdeploy-vercel&project-name=toko-ai&repository-name=toko-ai) ·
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
