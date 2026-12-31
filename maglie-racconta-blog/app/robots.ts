import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/collabora/invia', '/collabora/login', '/collabora/nuova-password'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
