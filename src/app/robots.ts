import type { MetadataRoute } from 'next';
import { alamatSitus } from '@/inti/alamat';

export default function robots(): MetadataRoute.Robots {
  const situs = alamatSitus(process.env.NEXT_PUBLIC_SITE_URL);
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dasbor', '/masuk', '/daftar', '/verifikasi', '/atur-sandi', '/lupa-sandi'],
      },
    ],
    sitemap: situs ? `${situs.replace(/\/$/, '')}/sitemap.xml` : undefined,
  };
}
