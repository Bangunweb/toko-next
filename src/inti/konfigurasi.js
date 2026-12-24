/*
 * INTI — jangan diedit (diperbarui otomatis). Menerapkan pengaturan di src/tema/tema.ts: merek, tampilan, menu, fitur, kontak,
 * pengumuman, tombol WhatsApp, analitik, tautan aplikasi. Isian salah diabaikan (situs tetap jalan) + peringatan di konsol.
 */
import * as berkasTeks from '../tema/teks';

// Situs dari template lama belum punya tema/tema.ts: tanpa pengaturan, tampilan seperti semula.
const TEMA = { ...berkasTeks }.TEMA || {};
// Dibangkitkan dari starter HTML (scripts/sinkron-konfigurasi.mjs).
const keAlamat = (u) => (/^(https?:|\/)/.test(u) ? u : `/${u}`); // berkas di folder public/
const diAplikasi = () => typeof window !== 'undefined' && !!window.TOKO_APLIKASI;
/** Halaman di website ini ('harga/') dari jalur server ('/harga'), atau tautan luar. */
const tujuan = (x) => x?.url || x?.path || '';
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const str = (x) => (typeof x === 'string' ? x.trim() : '');
const peringatan = (t) => console.warn(`[toko] src/tema/tema.ts: ${t}`);

function https(u, nama) {
  const s = str(u);
  if (!s) return null;
  try {
    const x = new URL(s);
    if (x.protocol === 'https:') return x.href;
  } catch {}
  peringatan(`${nama} harus alamat https:// lengkap, bukan "${s}"`);
  return null;
}

/** '0812…', '+62 812…', atau https://wa.me/… → https://wa.me/62812… */
function alamatWa(isi, pesan) {
  const s = str(isi);
  if (!s) return null;
  let url;
  if (/^https:\/\//i.test(s)) url = https(s, 'kontak.whatsapp');
  else {
    const n = s.replace(/[^\d]/g, '').replace(/^0/, '62');
    if (n.length < 9 || n.length > 15) return peringatan(`nomor WhatsApp "${s}" tidak benar`) || null;
    url = `https://wa.me/${n}`;
  }
  if (!url) return null;
  if (pesan) {
    const u = new URL(url);
    u.searchParams.set('text', pesan);
    return u.href;
  }
  return url;
}

// Media sosial: [kunci, nama tampil, pembuat alamat dari nama pengguna].
const SOSMED = [
  ['instagram', 'Instagram', (n) => `https://www.instagram.com/${n}`],
  ['tiktok', 'TikTok', (n) => `https://www.tiktok.com/@${n}`],
  ['facebook', 'Facebook', (n) => `https://www.facebook.com/${n}`],
  ['youtube', 'YouTube', (n) => `https://www.youtube.com/@${n}`],
  ['x', 'X', (n) => `https://x.com/${n}`],
  ['threads', 'Threads', (n) => `https://www.threads.net/@${n}`],
  ['discord', 'Discord', (n) => `https://discord.gg/${n}`],
];
function akun(isi, nama, buat) {
  const s = str(isi);
  if (!s) return null;
  if (/^https?:/i.test(s)) return https(s, `kontak.${nama}`);
  const n = s.replace(/^@/, '');
  if (/^[\w.-]{1,64}$/.test(n)) return buat(n);
  peringatan(`kontak.${nama} "${s}" tidak benar`);
  return null;
}
function sosmed() {
  const k = obj(TEMA.kontak);
  return SOSMED.map(([kunci, nama, buat]) => [nama, akun(k[kunci], kunci, buat)]).filter(([, u]) => u);
}

/** Data toko dari server + isian tema. Isian tema menang; yang kosong mengikuti panel mitra. */
function terapkan(store) {
  const s = { ...store, features: { ...store?.features }, contact: { ...store?.contact } };
  const m = obj(TEMA.merek);
  if (str(m.nama)) s.name = str(m.nama);
  if (str(m.tagline)) s.tagline = str(m.tagline);
  if (str(m.deskripsi)) s.description = str(m.deskripsi);
  if (str(m.logo)) s.logo_url = keAlamat(str(m.logo));
  if (str(m.warna)) {
    if (/^#[0-9a-f]{6}$/i.test(str(m.warna))) s.color = str(m.warna);
    else peringatan(`merek.warna harus seperti #0f766e, bukan "${m.warna}"`);
  }
  const f = obj(TEMA.fitur);
  // Hanya bisa MENYEMBUNYIKAN: fitur yang mati di panel tidak bisa dinyalakan dari website.
  if (f.masuk_google === false) s.features.google_login = false;
  if (f.nominal_bebas === false) s.features.custom_amount = false;
  if (f.undangan === false) s.features.referral = false;
  if (f.layanan === false) {
    s.features.service_orders = false;
    s.services_url = null;
  }
  const k = obj(TEMA.kontak);
  if (str(k.email)) s.contact.email = str(k.email);
  const wa = alamatWa(k.whatsapp);
  if (wa) s.contact.whatsapp_url = wa;
  const tg = akun(k.telegram, 'telegram', (n) => `https://t.me/${n}`);
  if (tg) s.contact.telegram_url = tg;
  return s;
}

/** Tampilan: { mode, gaya } — gaya = variabel CSS yang ditimpa. */
function tampilan() {
  const a = obj(TEMA.tampilan);
  const gaya = {};
  if (typeof a.sudut === 'number' && a.sudut >= 0 && a.sudut <= 32) {
    gaya['--radius'] = `${a.sudut}px`;
    gaya['--radius-kecil'] = `${Math.round(a.sudut * 0.8)}px`;
  }
  if (typeof a.lebar === 'number' && a.lebar >= 800 && a.lebar <= 1800) gaya['--lebar'] = `${a.lebar}px`;
  if (str(a.huruf)) gaya['--font-ui'] = `${str(a.huruf)}, system-ui, sans-serif`;
  return { mode: a.mode === 'terang' || a.mode === 'gelap' ? a.mode : null, gaya };
}
function pasangTampilan() {
  const { mode, gaya } = tampilan();
  if (mode) document.documentElement.dataset.tema = mode;
  for (const [k, v] of Object.entries(gaya)) document.documentElement.style.setProperty(k, v);
}

/** Menu publik: buang yang disembunyikan (nama: model, harga, layanan, panduan, kalkulator, faq) lalu tambah milik mitra. */
function menu(daftar) {
  const a = obj(TEMA.menu);
  const buang = new Set(Array.isArray(a.sembunyikan) ? a.sembunyikan : []);
  const tambah = (Array.isArray(a.tambah) ? a.tambah : [])
    .filter((x) => str(x?.teks) && str(x?.alamat))
    .map((x) => ({ teks: str(x.teks), alamat: str(x.alamat) }))
    .filter((x) => !/^[a-z][a-z0-9+.-]*:/i.test(x.alamat) || https(x.alamat, `menu "${x.teks}"`));
  return { bawaan: daftar.filter(([, kunci]) => !buang.has(kunci.replace(/^nav\./, ''))), tambah };
}
const menuTampil = (nama) => !(obj(TEMA.menu).sembunyikan || []).includes(nama);

const BAGIAN = ['penyedia', 'etalase', 'developer', 'paket', 'kalkulator', 'faq'];
/** Urutan bagian beranda. Yang tidak ditulis = disembunyikan; kosong = susunan bawaan. */
function bagianBeranda() {
  const u = obj(TEMA.beranda).urutan;
  if (!Array.isArray(u) || !u.length) return BAGIAN;
  for (const x of u)
    if (!BAGIAN.includes(x)) peringatan(`beranda.urutan: "${x}" tidak dikenal (pilihan: ${BAGIAN.join(', ')})`);
  return u.filter((x, i) => BAGIAN.includes(x) && u.indexOf(x) === i);
}

/** { mulai, sampai }: '2026-12-31' = sepanjang hari itu di jam pengunjung; kosong = tanpa batas. */
function dalamJadwal(p, sekarang = Date.now()) {
  const waktu = (x, akhir) =>
    str(x) ? new Date(/T/.test(x) ? x : `${str(x)}T${akhir ? '23:59:59' : '00:00:00'}`).getTime() : null;
  const mulai = waktu(p.mulai);
  const sampai = waktu(p.sampai, true);
  if (Number.isNaN(mulai) || Number.isNaN(sampai)) peringatan('mulai/sampai harus seperti 2026-12-31');
  return !((mulai && sekarang < mulai) || (sampai && sekarang > sampai));
}

/** Pengumuman yang sedang berlaku; null = tidak ada / di luar jadwal / sudah ditutup pengunjung. */
function pengumuman(sekarang = Date.now()) {
  const p = obj(TEMA.pengumuman);
  const teks = str(p.teks);
  if (!teks) return null;
  if (!dalamJadwal(p, sekarang)) return null;
  const tutup = p.bisa_ditutup !== false;
  let h = 0;
  for (const c of teks) h = (h * 31 + c.codePointAt(0)) | 0;
  const kunci = `toko-pengumuman:${h}`;
  try {
    if (tutup && localStorage.getItem(kunci)) return null;
  } catch {}
  return {
    teks,
    tombol: str(p.tombol),
    alamat: str(p.alamat),
    tutup: tutup
      ? () => {
          try {
            localStorage.setItem(kunci, '1');
          } catch {}
        }
      : null,
  };
}

const pernah = (k) => {
  try {
    return !!localStorage.getItem(k);
  } catch {
    return false;
  }
};
const tandai = (k) => () => {
  try {
    localStorage.setItem(k, '1');
  } catch {}
};

/** Banner dari panel mitra (dipakai bila pengumuman di src/tema/tema.ts kosong). */
function bannerPanel(store) {
  if (obj(TEMA.fitur).promosi_panel === false) return null;
  const b = (store?.promotions?.banners || []).find((x) => !(x.dismissible && pernah(`toko-banner:${x.id}`)));
  if (!b) return null;
  return {
    teks: b.text,
    tombol: b.label,
    alamat: tujuan(b),
    tutup: b.dismissible ? tandai(`toko-banner:${b.id}`) : null,
  };
}
function popupPanel(store) {
  const p = store?.promotions?.popup;
  if (!p || obj(TEMA.fitur).promosi_panel === false || pernah(`toko-popup:${p.id}`)) return null;
  return {
    judul: str(p.title),
    teks: str(p.text),
    gambar: p.image_url ? https(p.image_url, 'popup') : null,
    tombol: str(p.label),
    alamat: tujuan(p),
    ingat: tandai(`toko-popup:${p.id}`),
  };
}
/** Bonus akun baru yang sedang dibuka (halaman Daftar & Masuk). */
function bonusDaftar(store) {
  const b = store?.promotions?.signup_bonus;
  return b?.available && obj(TEMA.fitur).promosi_panel !== false ? b : null;
}
/** Bonus isi saldo (halaman Isi saldo). */
const bonusIsi = (store) => (obj(TEMA.fitur).promosi_panel === false ? [] : store?.promotions?.topup_bonuses || []);
/** Halaman Hadiah ada di situs ini (template v1.5) dan toko memakai Event. */
const hadiahDiSini = (store) => TEMA.hadiah === true && store?.promotions?.events === true;

/** Spanduk gambar di beranda (src/tema/tema.ts → beranda.spanduk), hanya yang sedang dalam jadwal. */
function spanduk() {
  const d = obj(TEMA.beranda).spanduk;
  return (Array.isArray(d) ? d : [])
    .filter((x) => str(x?.gambar) && dalamJadwal(x))
    .slice(0, 6)
    .map((x) => ({
      gambar: keAlamat(str(x.gambar)),
      alamat: str(x.alamat),
      keterangan: str(x.keterangan),
    }));
}

/** Tombol WhatsApp melayang: { alamat } atau null. */
function tombolWa(store) {
  const a = obj(TEMA.tombol_whatsapp);
  if (a.nyala !== true) return null;
  const alamat = alamatWa(obj(TEMA.kontak).whatsapp || store?.contact?.whatsapp_url, str(a.pesan));
  return alamat ? { alamat } : null;
}

/** Tautan unduh aplikasi: [['android', 'https://…'], …]. Tidak ditampilkan di dalam aplikasinya sendiri. */
function aplikasi() {
  if (diAplikasi()) return [];
  const a = obj(TEMA.aplikasi);
  return ['android', 'windows', 'mac', 'linux'].map((x) => [x, https(a[x], `aplikasi.${x}`)]).filter(([, u]) => u);
}

/* ---------- analitik ---------- */
function skrip(src) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.append(s);
}
const ID = {
  ga4: /^G-[A-Z0-9]{4,20}$/,
  gtm: /^GTM-[A-Z0-9]{4,12}$/,
  meta_pixel: /^\d{8,20}$/,
  tiktok_pixel: /^[A-Z0-9]{10,30}$/,
};
function pasangAnalitik() {
  const a = obj(TEMA.analitik);
  const id = {};
  for (const [k, pola] of Object.entries(ID)) {
    const v = str(a[k]);
    if (v && pola.test(v)) id[k] = v;
    else if (v) peringatan(`analitik.${k} "${v}" tidak benar`);
  }
  if (id.ga4 || id.gtm) window.dataLayer = window.dataLayer || [];
  if (id.gtm) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    skrip(`https://www.googletagmanager.com/gtm.js?id=${id.gtm}`);
  }
  if (id.ga4) {
    window.gtag = function gtag() {
      // biome-ignore lint/complexity/noArguments: gtag.js mengharuskan objek arguments asli
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', id.ga4);
    skrip(`https://www.googletagmanager.com/gtag/js?id=${id.ga4}`);
  }
  if (id.meta_pixel) {
    const n = (...x) => (n.callMethod ? n.callMethod(...x) : n.queue.push(x));
    Object.assign(n, { push: n, loaded: true, version: '2.0', queue: [] });
    window.fbq = n;
    window._fbq = n;
    skrip('https://connect.facebook.net/en_US/fbevents.js');
    n('init', id.meta_pixel);
    n('track', 'PageView');
  }
  if (id.tiktok_pixel) {
    const url = 'https://analytics.tiktok.com/i18n/pixel/events.js';
    const t = [];
    window.TiktokAnalyticsObject = 'ttq';
    window.ttq = t;
    for (const m of ['page', 'track', 'identify']) t[m] = (...x) => t.push([m, ...x]);
    t._i = { [id.tiktok_pixel]: Object.assign([], { _u: url }) };
    t._t = { [id.tiktok_pixel]: Date.now() };
    t._o = { [id.tiktok_pixel]: {} };
    skrip(`${url}?sdkid=${id.tiktok_pixel}&lib=ttq`);
    t.page();
  }
}

/** Kejadian untuk iklan: 'daftar' atau 'beli' ({ id, nilai } dari tagihan LUNAS menurut server). Tanpa data pribadi. */
function lacak(jenis, d = {}) {
  try {
    const beli = jenis === 'beli';
    const uang = beli ? { value: d.nilai, currency: 'IDR' } : {};
    window.gtag?.('event', beli ? 'purchase' : 'sign_up', beli ? { ...uang, transaction_id: String(d.id) } : {});
    if (!window.gtag)
      window.dataLayer?.push({
        event: beli ? 'purchase' : 'sign_up',
        ...(beli ? { ecommerce: { ...uang, transaction_id: String(d.id) } } : {}),
      });
    window.fbq?.(
      'track',
      beli ? 'Purchase' : 'CompleteRegistration',
      uang,
      ...(beli ? [{ eventID: `beli-${d.id}` }] : []),
    );
    window.ttq?.track(beli ? 'CompletePayment' : 'CompleteRegistration', uang);
  } catch {}
}

const chat = () => ({ model: str(obj(TEMA.chat).model), arahan: str(obj(TEMA.chat).arahan).slice(0, 4000) });
const nominalCepat = () =>
  (Array.isArray(obj(TEMA.isi_saldo).nominal_cepat) ? TEMA.isi_saldo.nominal_cepat : [])
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 8);
const fitur = (nama) => obj(TEMA.fitur)[nama] !== false;
const catatanKaki = () => str(obj(TEMA.kaki).catatan);

export const Konfigurasi = {
  terapkan,
  tampilan,
  pasangTampilan,
  menu,
  menuTampil,
  bagianBeranda,
  pengumuman,
  tombolWa,
  bannerPanel,
  popupPanel,
  bonusDaftar,
  bonusIsi,
  hadiahDiSini,
  spanduk,
  aplikasi,
  sosmed,
  pasangAnalitik,
  lacak,
  chat,
  nominalCepat,
  fitur,
  catatanKaki,
};
