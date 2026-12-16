import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { authorHref } from '@/lib/views';
import { supabasePublic } from '@/lib/supabase/public';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await supabasePublic()
    .from('articles')
    .select('slug,published_at,updated_at,author_name')
    .eq('status', 'published')
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false });
  const articles = data || [];

  const authors = Array.from(new Set(articles.map(a => (a.author_name || '').trim()).filter(Boolean)));

  return [
    { url: SITE_URL, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/collabora`, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.1 },
    ...articles.map(a => ({
      url: `${SITE_URL}/articoli/${a.slug}`,
      lastModified: new Date(a.updated_at || a.published_at),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...authors.map(name => ({ url: SITE_URL + authorHref(name), changeFrequency: 'weekly' as const, priority: 0.4 })),
  ];
}
