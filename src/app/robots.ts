import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const situs = process.env.NEXT_PUBLIC_SITE_URL;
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
