# AGENTS.md — website toko (Next.js)

Website ini adalah tampilan toko AI yang tersambung ke server toko lewat SDK `@bangunweb/toko`.

## Aturan

1. **Jangan edit `src/inti/**`** (diganti otomatis oleh PR "Perbarui template"). Ubah `src/tema/**` dan `src/app/**`.
2. **Pakai SDK** lewat `useSesi()` (`toko`, `store`, `sesi`) dan hook di `@/inti/hooks`. Jangan `fetch` manual ke API.
3. **Jangan menghitung harga.** Tampilkan `price`/`fee`/`total`/`display_value` dari server.
4. **Teks pelanggan** hanya di `src/tema/teks.ts`, panggil dengan `t('kunci')` dari `@/inti/teks`.
5. **Tanpa emoji**, ikon dari `src/tema/ikon.tsx`, warna merek solid `var(--warna-merek)`, kartu putih.
   Token warna di `src/tema/tokens.css`, komponen di `src/tema/gaya.css`.
6. **Jangan menaruh `sk_live_…`** di mana pun yang sampai ke browser (termasuk `NEXT_PUBLIC_*`).
7. Data server ke HTML hanya lewat `renderMarkdown` di `@/inti/markdown`.
8. Tidak menyebut nama platform di halaman pelanggan (white-label).

## Menjalankan

```bash
npm install
npm run dev        # mode contoh bila .env.local kosong: kode verifikasi 123456, QR lunas 15 detik
npm run build && npm start
```

`.env.local`: `NEXT_PUBLIC_TOKO_API_URL`, `NEXT_PUBLIC_TOKO_KEY` (lihat `.env.example`). Nilai ditanam saat build.

Periksa hasil di lebar HP 390 px dan PC 1440 px: tidak boleh ada geser horizontal atau galat konsol.
Dokumentasi: https://bangunweb.github.io/mitra-kit/

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
