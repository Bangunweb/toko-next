import type { NextConfig } from 'next';
import { TEMA } from './src/tema/tema';

// Konfigurasi Next.js (MILIK ANDA). Header keamanan dasar; CSP sengaja longgar agar mudah dipakai:
// - script/style 'unsafe-inline' dibutuhkan Next.js tanpa nonce,
// - connect-src hanya ke alamat API toko (dari NEXT_PUBLIC_TOKO_API_URL),
// - img-src https: karena logo toko dan gambar QR dimuat dari server toko,
// - media-src blob: untuk memutar hasil lagu/suara/video yang disimpan di perangkat.
// Perketat sesuai kebutuhan (lihat docs: profesional/sesi-dan-keamanan).

const api = (() => {
  try {
    return process.env.NEXT_PUBLIC_TOKO_API_URL ? new URL(process.env.NEXT_PUBLIC_TOKO_API_URL).origin : '';
  } catch {
    return '';
  }
})();
const dev = process.env.NODE_ENV !== 'production';

// Analitik (src/tema/tema.ts): hanya domain layanan yang dipakai yang dibuka.
const a = TEMA.analitik || {};
const google =
  a.ga4 || a.gtm ? ' https://*.googletagmanager.com https://*.google-analytics.com https://*.google.com' : '';
const meta = a.meta_pixel ? ' https://connect.facebook.net https://*.facebook.com' : '';
const tiktok = a.tiktok_pixel ? ' https://analytics.tiktok.com https://*.tiktok.com' : '';
const analitik = google + meta + tiktok;

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${analitik}${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  // v1.6: hasil Lagu, video & suara diputar dari blob lokal (IndexedDB).
  "media-src 'self' blob:",
  "font-src 'self' data:",
  `connect-src 'self' data:${api ? ` ${api}` : ''}${analitik}${dev ? ' ws:' : ''}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
