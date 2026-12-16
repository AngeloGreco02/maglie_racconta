import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/site';
import { supabasePublic } from '@/lib/supabase/public';

// Generato a ogni richiesta: così non dipende dalle variabili disponibili in fase di build.
export const dynamic = 'force-dynamic';

const xml = (value: string) => value
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

// Feed RSS con gli ultimi 30 articoli: serve a lettori di notizie, aggregatori e Google News.
export async function GET() {
  const db = supabasePublic();
  const { data } = !db ? { data: [] as any[] } : await db
    .from('articles')
    .select('title,slug,excerpt,category,cover_url,author_name,published_at')
    .eq('status', 'published')
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false })
    .limit(30);

  const items = (data || []).map(a => {
    const link = `${SITE_URL}/articoli/${a.slug}`;
    return `    <item>
      <title>${xml(a.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(a.published_at).toUTCString()}</pubDate>
      ${a.category ? `<category>${xml(a.category)}</category>` : ''}
      ${a.author_name ? `<dc:creator>${xml(a.author_name)}</dc:creator>` : ''}
      <description>${xml(a.excerpt || '')}</description>
      ${a.cover_url ? `<enclosure url="${xml(absoluteUrl(a.cover_url))}" type="image/jpeg" length="0" />` : ''}
    </item>`;
  }).join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(SITE_NAME)}</title>
    <link>${SITE_URL}</link>
    <description>${xml(SITE_DESCRIPTION)}</description>
    <language>it-it</language>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
