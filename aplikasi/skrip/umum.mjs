// Dipakai semua skrip: baca + periksa aplikasi.json, siapkan isi website, jalankan perintah.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const APLIKASI = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PROYEK = resolve(APLIKASI, '..');
export const KERJA = join(APLIKASI, 'kerja');
export const HASIL = join(APLIKASI, 'hasil');

export class Salah extends Error {}

/** Jalankan fungsi utama; galat isian tampil sebagai pesan pendek, bukan jejak teknis. */
export function utama(fn) {
  Promise.resolve()
    .then(fn)
    .catch((e) => {
      console.error(e instanceof Salah ? `\nBelum bisa: ${e.message}\n` : e);
      process.exit(1);
    });
}

export function jalankan(perintah, args, opsi = {}) {
  // Windows: .cmd/.bat hanya bisa dijalankan lewat shell. Semua argumen di sini berasal dari skrip ini, bukan isian bebas.
  const shell = process.platform === 'win32' && !perintah.endsWith('.exe');
  const r = spawnSync(shell ? `"${perintah}"` : perintah, args, { stdio: 'inherit', shell, ...opsi });
  if (r.error) throw new Salah(`"${basename(perintah)}" tidak bisa dijalankan (${r.error.code || r.error.message}).`);
  if (r.status !== 0) throw new Salah(`"${basename(perintah)} ${args.join(' ')}" gagal. Baca pesan di atasnya.`);
}

/** Jalankan alat dari node_modules (tauri, cap) dengan Node yang sama. */
export function jalankanAlat(paket, args, opsi) {
  const pj = join(APLIKASI, 'node_modules', paket, 'package.json');
  if (!existsSync(pj)) throw new Salah('Pustaka belum dipasang. Jalankan "npm ci" di folder aplikasi.');
  const { bin } = JSON.parse(readFileSync(pj, 'utf8'));
  jalankan(process.execPath, [join(dirname(pj), typeof bin === 'string' ? bin : Object.values(bin)[0]), ...args], opsi);
}

// Kata yang tidak boleh menjadi bagian ID (nama paket Java).
const KATA_JAVA = new Set(
  (
    'abstract assert boolean break byte case catch char class const continue default do double else enum extends final ' +
    'finally float for goto if implements import instanceof int interface long native new package private protected public ' +
    'return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null'
  ).split(' '),
);

const HEX = /^#[0-9a-f]{6}$/i;

/** Baca aplikasi.json dan kembalikan isian yang sudah diperiksa. Semua masalah dikumpulkan lalu ditampilkan sekaligus. */
export function bacaKonfigurasi(folder = APLIKASI) {
  let k;
  try {
    k = JSON.parse(readFileSync(join(folder, 'aplikasi.json'), 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Salah(`aplikasi.json tidak bisa dibaca (${e.message}). Periksa tanda kutip dan koma.`);
  }
  const m = [];
  const nama = String(k.nama ?? '').trim();
  if (!nama || nama.length > 40 || /[<>:"/\\|?*{}$`\p{Cc}]/u.test(nama))
    m.push('"nama" wajib diisi, maksimal 40 karakter, tanpa < > : " / \\ | ? * { } $ `');
  const id = String(k.id ?? '');
  if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/.test(id) || id.length > 100)
    m.push('"id" harus seperti com.namatoko.aplikasi (huruf kecil dan angka, minimal dua bagian dipisah titik)');
  else if (id.split('.').some((x) => KATA_JAVA.has(x))) m.push(`"id" memakai kata yang dilarang Android: ${id}`);
  else if (id.endsWith('.app')) m.push('"id" jangan berakhiran .app (ditolak macOS). Contoh: com.namatoko.aplikasi');
  else if (id === 'com.tokosaya.aplikasi')
    m.push('"id" masih contoh. Ganti com.tokosaya.aplikasi dengan nama Anda sendiri');
  const versi = String(k.versi ?? '');
  const v = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(versi);
  if (!v) m.push('"versi" harus tiga angka, misalnya 1.0.0');
  const isi = String(k.isi ?? '').trim();
  if (!isi) m.push('"isi" wajib: "bawaan" (starter HTML), alamat website https://…, atau folder website statis');
  else if (/^[a-z]+:\/\//i.test(isi)) {
    let u = null;
    try {
      u = new URL(isi);
    } catch {}
    if (u?.protocol !== 'https:' || u.username || u.hash) m.push('"isi" harus alamat https:// yang benar');
  }
  const warna = String(k.warna || '#0f766e');
  if (!HEX.test(warna)) m.push('"warna" harus seperti #0f766e');
  const latar = String(k.ikon_latar || '');
  if (latar && !HEX.test(latar)) m.push('"ikon_latar" harus seperti #ffffff, atau dikosongkan');
  const orientasi = k.android?.orientasi || 'bebas';
  if (!['bebas', 'tegak', 'mendatar'].includes(orientasi))
    m.push('"android.orientasi" pilih: bebas, tegak, atau mendatar');
  const lebar = Number(k.desktop?.lebar ?? 1200);
  const tinggi = Number(k.desktop?.tinggi ?? 800);
  if (!(lebar >= 360 && lebar <= 4000 && tinggi >= 400 && tinggi <= 3000))
    m.push('"desktop.lebar"/"tinggi" di luar batas wajar');
  let pembaruan = String(k.pembaruan || '').trim();
  if (/^github:[\w.-]+\/[\w.-]+$/.test(pembaruan))
    pembaruan = `https://api.github.com/repos/${pembaruan.slice(7)}/releases/latest`;
  else if (pembaruan && !/^https:\/\/[^\s"'\\]+$/.test(pembaruan))
    m.push('"pembaruan" isi github:pemilik/repo, alamat https://…/versi.json, atau kosongkan');
  if (m.length) throw new Salah(`isian aplikasi.json perlu dibetulkan:\n  - ${m.join('\n  - ')}`);
  const [, a, b, c] = v.map(Number);
  return {
    nama,
    id,
    versi,
    // 1.2.3 → 1002003: selalu naik bila versi naik (syarat Android).
    kodeVersi: Math.max(1, a * 1_000_000 + b * 1000 + c),
    isi,
    situs: /^https:/i.test(isi) ? new URL(isi).href : null,
    warna,
    warnaTeks: teksDi(warna),
    ikon: String(k.ikon || ''),
    ikonLatar: latar,
    pembaruan,
    orientasi,
    lebar,
    tinggi,
    penerbit: String(k.desktop?.penerbit || nama).trim(),
    slug:
      nama
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'aplikasi',
  };
}

function teksDi(warna) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => Number.parseInt(warna.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? '#0e1726' : '#ffffff';
}

/** Sambungan toko dari config.js (starter HTML) atau .env.local (Next). null = belum diisi. */
export function sambungan(folder = PROYEK) {
  const baca = (f) => (existsSync(join(folder, f)) ? readFileSync(join(folder, f), 'utf8') : '');
  const js = baca('config.js').replace(/\/\*[\s\S]*?\*\//g, '');
  const env = baca('.env.local');
  const api =
    /apiUrl["']?\s*:\s*["'`]([^"'`]+)/.exec(js)?.[1] ||
    /^NEXT_PUBLIC_TOKO_API_URL=(\S+)/m.exec(env)?.[1] ||
    process.env.TOKO_API_URL;
  const kunci =
    /publishableKey["']?\s*:\s*["'`]([^"'`]+)/.exec(js)?.[1] ||
    /^NEXT_PUBLIC_TOKO_KEY=(\S+)/m.exec(env)?.[1] ||
    process.env.TOKO_KEY;
  return api && kunci ? { api: api.replace(/\/+$/, '').replace(/\/toko\/v1$/, ''), kunci } : null;
}

// Berkas proyek yang bukan bagian website.
const BUKAN_SITUS = new Set([
  'aplikasi',
  'node_modules',
  'package.json',
  'package-lock.json',
  'serve.json',
  'AGENTS.md',
  'CHANGELOG.md',
  'README.md',
  'LICENSE',
]);

/** Ganti __NAMA__ dst. di teks template. */
export function isikan(teks, k, tambahan = {}) {
  const peta = {
    ID: k.id,
    NAMA: k.nama.replace(/&/g, '&amp;').replace(/</g, '&lt;'),
    VERSI: k.versi,
    WARNA: k.warna,
    WARNA_TEKS: k.warnaTeks,
    ...tambahan,
  };
  return teks.replace(/__([A-Z_]+?)__/g, (s, x) => peta[x] ?? s);
}

/** Folder kerja/www: isi website yang ikut di dalam aplikasi (mode alamat website: hanya halaman tanpa internet). */
export function siapkanIsi(k) {
  const www = join(KERJA, 'www');
  rmSync(www, { recursive: true, force: true });
  mkdirSync(www, { recursive: true });
  if (!k.situs) {
    const sumber = k.isi === 'bawaan' ? PROYEK : resolve(APLIKASI, k.isi);
    if (!existsSync(join(sumber, 'index.html')))
      throw new Salah(
        k.isi === 'bawaan'
          ? 'isi "bawaan" hanya untuk starter HTML. Untuk Next.js atau website lain, isi "isi" dengan alamat websitenya, misalnya "https://tokosaya.com".'
          : `folder "${k.isi}" tidak punya index.html.`,
      );
    if (k.isi !== 'bawaan' && `${APLIKASI}${sep}`.startsWith(sumber + sep))
      throw new Salah('folder "isi" tidak boleh memuat folder aplikasi ini.');
    // Per entri: folder tujuan ada di dalam folder sumber, jadi tidak bisa disalin sekaligus.
    for (const n of readdirSync(sumber)) {
      if (n.startsWith('.') || (k.isi === 'bawaan' && BUKAN_SITUS.has(n))) continue;
      cpSync(join(sumber, n), join(www, n), { recursive: true, filter: (p) => !basename(p).startsWith('.') });
    }
    rapikanHtml(www);
    if (k.isi === 'bawaan' && !sambungan())
      console.warn(
        'Peringatan: config.js masih kosong. Aplikasi akan berjalan dalam MODE CONTOH (data bukan sungguhan).',
      );
    for (const f of berkas(www))
      if (/\.(js|html|json)$/.test(f) && /sk_live_[A-Za-z0-9]{20}/.test(readFileSync(f, 'utf8')))
        throw new Salah(
          `kunci rahasia sk_live_ ada di ${relative(www, f)}. Kunci itu bisa dibaca siapa pun dari aplikasi. Hapus dulu, lalu buat kunci baru di panel.`,
        );
  } else writeFileSync(join(www, 'index.html'), '<!doctype html><meta charset="utf-8"><title>Memuat</title>');
  writeFileSync(
    join(www, 'tanpa-internet.html'),
    isikan(readFileSync(join(APLIKASI, 'tanpa-internet.html'), 'utf8'), k, { AWAL: k.situs || '/' }),
  );
  return www;
}

export function berkas(d) {
  return readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? berkas(p) : [p];
  });
}

/** SDK dari salinan lokal (tanpa CDN): aplikasi terbuka lebih cepat dan tidak bergantung pihak ketiga. */
function rapikanHtml(www) {
  for (const f of berkas(www)) {
    if (!f.endsWith('.html')) continue;
    const isi = readFileSync(f, 'utf8');
    if (isi.includes('inti/muat.js') && !isi.includes('data-sdk='))
      writeFileSync(f, isi.replace(/<html\b/, '<html data-sdk="lokal"'));
  }
}
