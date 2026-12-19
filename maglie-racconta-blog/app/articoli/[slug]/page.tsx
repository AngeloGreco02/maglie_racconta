import Header from '@/components/Header';
import { supabaseServer } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import sanitizeHtml from 'sanitize-html';
import LikeButton from '@/components/engagement/LikeButton';
import ShareButtons from '@/components/engagement/ShareButtons';
import Comments from '@/components/engagement/Comments';
import ViewCounter from '@/components/engagement/ViewCounter';
import { authorHref, withViews } from '@/lib/views';
import Footer from '@/components/Footer';
import ArticleCard from '@/components/ArticleCard';
import { LOGO_PATH, SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/site';

const cleanArticleHtml = (html: string) => sanitizeHtml(html, {
  allowedTags: [
    'p', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li',
    'blockquote', 'a', 'br', 'hr', 'figure', 'figcaption', 'img'
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'width', 'height', 'loading']
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: { img: ['https'] },
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'nofollow noopener noreferrer', target: '_blank' }, true)
  }
});

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const { data: article } = await supabaseServer()
    .from('articles')
    .select('title,seo_title,seo_description,excerpt,cover_url,cover_alt')
    .eq('slug', params.slug)
    .eq('status', 'published')
    .maybeSingle();

  const title = article?.seo_title || article?.title || 'Articolo | Maglie Racconta';
  const description = article?.seo_description || article?.excerpt || '';
  const image = article?.cover_url ? [{ url: article.cover_url, alt: article.cover_alt || title }] : [];

  return {
    title,
    description,
    alternates: { canonical: `/articoli/${params.slug}` },
    openGraph: {
      url: `/articoli/${params.slug}`,
      type: 'article',
      locale: 'it_IT',
      siteName: 'Maglie Racconta',
      title,
      description,
      ...(image.length ? { images: image } : {})
    },
    twitter: {
      card: image.length ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(image.length ? { images: image.map(item => item.url) } : {})
    }
  };
}

export default async function Article({ params }: { params: { slug: string } }) {
  const { data: article } = await supabaseServer()
    .from('articles')
    .select('*')
    .eq('slug', params.slug)
    .eq('status', 'published')
    .maybeSingle();

  if (!article) notFound();

  // Solo i commenti approvati sono leggibili dal pubblico (policy RLS).
  const { data: comments } = await supabaseServer()
    .from('article_comments')
    .select('id,author_name,body,created_at')
    .eq('article_id', article.id)
    .eq('status', 'approved')
    .order('created_at', { ascending: true });

  // Se views.sql non è ancora stato eseguito la query fallisce in silenzio e il contatore parte da 0.
  const { data: views } = await supabaseServer()
    .from('article_views')
    .select('view_count')
    .eq('article_id', article.id)
    .maybeSingle();

  const safeBody = cleanArticleHtml(article.body_html || '');

  // Articoli correlati: gli ultimi tre della stessa categoria; se non bastano, i più recenti.
  const relatedFields = 'id,title,slug,excerpt,cover_url,cover_alt,category,published_at,author_name';
  const nowIso = new Date().toISOString();
  const { data: sameCategory } = await supabaseServer()
    .from('articles').select(relatedFields)
    .eq('status', 'published').lte('published_at', nowIso)
    .eq('category', article.category).neq('id', article.id)
    .order('published_at', { ascending: false }).limit(3);
  let relatedRaw = sameCategory || [];
  if (relatedRaw.length < 3) {
    const { data: recent } = await supabaseServer()
      .from('articles').select(relatedFields)
      .eq('status', 'published').lte('published_at', nowIso).neq('id', article.id)
      .order('published_at', { ascending: false }).limit(6);
    const seen = new Set(relatedRaw.map((a: any) => a.id));
    relatedRaw = [...relatedRaw, ...(recent || []).filter((a: any) => !seen.has(a.id))].slice(0, 3);
  }
  const related = await withViews(supabaseServer(), relatedRaw as any[]);

  // Dati strutturati NewsArticle: aiutano Google a riconoscere la notizia, la data e l'autore.
  const articleUrl = `${SITE_URL}/articoli/${article.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    mainEntityOfPage: { '@type': 'WebPage', '@id': articleUrl },
    url: articleUrl,
    headline: (article.seo_title || article.title || '').slice(0, 110),
    description: article.seo_description || article.excerpt || undefined,
    image: article.cover_url ? [absoluteUrl(article.cover_url)] : [absoluteUrl(LOGO_PATH)],
    datePublished: article.published_at,
    dateModified: article.updated_at || article.published_at,
    articleSection: article.category || undefined,
    inLanguage: 'it-IT',
    author: article.author_name
      ? { '@type': 'Person', name: article.author_name, url: SITE_URL + authorHref(article.author_name) }
      : { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: { '@type': 'ImageObject', url: absoluteUrl(LOGO_PATH) } },
  };

  return (
    <>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <main className="wrap">
        <article className="content">
          <div className="eyebrow">
            {article.category} · {new Date(article.published_at).toLocaleDateString('it-IT')}
          </div>
          <h1>{article.title}</h1>
          <p className="lead">{article.excerpt}</p>
          <p className="article-byline">
            {article.author_name && <span>Di <a className="author-link" href={authorHref(article.author_name)}>{article.author_name}</a></span>}
            <ViewCounter articleId={article.id} initialCount={Number(views?.view_count ?? 0)} />
          </p>
          {article.cover_url && (
            <img
              src={article.cover_url}
              alt={article.cover_alt || article.title}
              style={{ width: '100%', margin: '18px 0' }}
            />
          )}
          <div dangerouslySetInnerHTML={{ __html: safeBody }} />
          <div className="engage-bar">
            <LikeButton articleId={article.id} initialCount={article.like_count ?? 0} />
            <ShareButtons title={article.title} />
          </div>
          <p style={{ fontSize: 13, color: 'var(--muted)' }}>
            Maglie Racconta · La città, le persone, le storie.
          </p>
          <Comments articleId={article.id} comments={comments || []} />
        </article>
        {related.length > 0 && (
          <section className="related-section" aria-labelledby="related-title">
            <div className="section-heading"><div className="eyebrow" id="related-title">Leggi anche</div></div>
            <div className="category-grid">{related.map((a: any) => <ArticleCard key={a.id} article={a} />)}</div>
          </section>
        )}
      </main>
      <Footer backLink />
    </>
  );
}
