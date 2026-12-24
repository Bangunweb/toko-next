/*
 * Disisipkan aplikasi ke setiap halaman sebelum skrip lain (Android dan desktop). Website biasa tidak memuat berkas ini.
 * - window.TOKO_APLIKASI = { jenis: 'android' | 'desktop', versi } supaya website bisa tahu sedang di dalam aplikasi.
 * - Android: unduhan <a download> (gambar QRIS) diserahkan ke aplikasi, karena WebView tidak bisa mengunduh blob.
 */
(() => {
  if (window.top !== window) return;
  window.TOKO_APLIKASI = Object.freeze({ jenis: '__JENIS__', versi: '__VERSI__' });
  document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.add('di-aplikasi'));
  if (window.TOKO_APLIKASI.jenis !== 'android') return;

  const keBase64 = (blob) =>
    new Promise((ya, tidak) => {
      const r = new FileReader();
      r.onload = () => ya(String(r.result).split(',')[1] || '');
      r.onerror = () => tidak(r.error);
      r.readAsDataURL(blob);
    });

  // SVG tidak dikenali Galeri dan aplikasi pembayaran: ubah menjadi PNG.
  async function kePng(blob) {
    const url = URL.createObjectURL(blob);
    try {
      const g = new Image();
      g.src = url;
      await g.decode();
      const k = document.createElement('canvas');
      const s = 1024;
      k.width = s;
      k.height = Math.round((s * (g.naturalHeight || 1)) / (g.naturalWidth || 1));
      const c = k.getContext('2d');
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, k.width, k.height);
      c.drawImage(g, 0, 0, k.width, k.height);
      return await new Promise((ya, tidak) => k.toBlob((b) => (b ? ya(b) : tidak(new Error('kanvas'))), 'image/png'));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  document.addEventListener(
    'click',
    (e) => {
      const a = e.target instanceof Element ? e.target.closest('a[download]') : null;
      const plugin = window.Capacitor?.Plugins?.TokoAplikasi;
      if (!a || !plugin || !/^(blob|data):/.test(a.href)) return;
      e.preventDefault();
      let nama = a.download || 'berkas';
      fetch(a.href)
        .then((r) => r.blob())
        .then(async (b) => {
          let isi = b;
          if (b.type.startsWith('image/svg')) {
            isi = await kePng(b);
            nama = `${nama.replace(/\.svg$/i, '')}.png`;
          }
          await plugin.simpan({ data: await keBase64(isi), nama, jenis: isi.type || 'application/octet-stream' });
        })
        .catch((x) => console.warn('[toko] simpan berkas:', x));
    },
    true,
  );
})();
