// Ikon aplikasi: dari berkas "ikon" di aplikasi.json, logo toko di panel, atau huruf pertama nama toko.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { APLIKASI, Salah, sambungan } from './umum.mjs';

async function logoToko() {
  const s = sambungan();
  if (!s) return null;
  try {
    const opsi = { signal: AbortSignal.timeout(15_000) };
    const r = await fetch(`${s.api}/toko/v1/store`, { ...opsi, headers: { 'X-Toko-Key': s.kunci } });
    if (!r.ok) return null;
    const { logo_url: logo } = await r.json();
    if (!logo) return null;
    const g = await fetch(new URL(logo, s.api), opsi);
    return g.ok ? Buffer.from(await g.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

function huruf(k) {
  const h = [...k.nama.trim()][0].toUpperCase().replace(/[<&]/g, '');
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${k.warna}"/>` +
      `<text x="512" y="512" dy=".36em" text-anchor="middle" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-weight="700" font-size="560" fill="${k.warnaTeks}">${h}</text></svg>`,
  );
}

/** Gambar sumber 1024×1024 + warna latar + apakah gambarnya penuh (tanpa bagian tembus pandang). */
export async function siapkanIkon(k) {
  let sumber;
  let dari;
  if (k.ikon) {
    const p = resolve(APLIKASI, k.ikon);
    if (!existsSync(p)) throw new Salah(`berkas ikon "${k.ikon}" tidak ada di folder aplikasi.`);
    sumber = readFileSync(p);
    dari = k.ikon;
  } else {
    sumber = await logoToko();
    dari = 'logo toko di panel';
    if (
      sumber &&
      !(await sharp(sumber)
        .metadata()
        .catch(() => null))
    )
      sumber = null;
    if (!sumber) {
      sumber = huruf(k);
      dari = 'huruf pertama nama toko';
    }
  }
  let g;
  try {
    g = await sharp(sumber, { density: 300 })
      .resize(1024, 1024, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .ensureAlpha()
      .png()
      .toBuffer();
  } catch {
    throw new Salah(`ikon (${dari}) bukan gambar PNG, JPG, WebP, atau SVG yang bisa dibaca.`);
  }
  const { data } = await sharp(g).raw().toBuffer({ resolveWithObject: true });
  const titik = (x, y) => data.subarray((y * 1024 + x) * 4, (y * 1024 + x) * 4 + 4);
  const sudut = [titik(8, 8), titik(1015, 8), titik(8, 1015), titik(1015, 1015)];
  const penuh = sudut.every((s) => s[3] > 250);
  const hex = (s) => `#${[s[0], s[1], s[2]].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
  console.log(`Ikon: ${dari}`);
  return { png: g, penuh, latar: k.ikonLatar || (penuh ? hex(sudut[0]) : '#ffffff') };
}

/** Lapisan depan ikon Android (108dp; yang terlihat hanya lingkaran 66–72dp di tengah). */
export async function ikonDepan(ikon, sisi) {
  const isi = Math.round((sisi * (ikon.penuh ? 72 : 58)) / 108);
  const tepi = Math.floor((sisi - isi) / 2);
  return sharp(ikon.png)
    .resize(isi, isi)
    .extend({
      top: tepi,
      left: tepi,
      bottom: sisi - isi - tepi,
      right: sisi - isi - tepi,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
}

/** Ikon persegi bersudut bulat (desktop 1024, Play Store 512). */
export async function ikonKotak(ikon, sisi, bulat = true) {
  const isi = Math.round(sisi * (ikon.penuh ? 1 : 0.76));
  const tepi = Math.floor((sisi - isi) / 2);
  const dasar = sharp({ create: { width: sisi, height: sisi, channels: 4, background: ikon.latar } }).composite([
    { input: await sharp(ikon.png).resize(isi, isi).toBuffer(), left: tepi, top: tepi },
  ]);
  const penuh = await dasar.png().toBuffer();
  if (!bulat) return sharp(penuh).flatten({ background: ikon.latar }).png().toBuffer();
  const topeng = Buffer.from(
    `<svg width="${sisi}" height="${sisi}"><rect width="${sisi}" height="${sisi}" rx="${Math.round(sisi * 0.2)}"/></svg>`,
  );
  return sharp(penuh)
    .composite([{ input: topeng, blend: 'dest-in' }])
    .png()
    .toBuffer();
}
