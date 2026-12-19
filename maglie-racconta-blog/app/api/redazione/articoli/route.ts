import { createHash, randomUUID, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import sanitizeHtml from 'sanitize-html';

// Porta sicura di redazione: permette a un assistente autorizzato (Yeti o
// Claude) di inserire un articolo senza login admin e senza conoscere la
// chiave principale di Supabase, che resta solo nelle variabili di Vercel.
//
// Protezioni:
// - richiede il token segreto REDAZIONE_API_TOKEN (header Authorization);
// - puo' solo INSERIRE un articolo nuovo: niente lettura, modifica o
//   cancellazione di articoli esistenti;
// - di default crea una BOZZA: pubblica solo con "publish": true esplicito;
// - slug duplicato = errore 409, nessun articolo viene sovrascritto;
// - HTML ripulito con la stessa lista di tag consentiti della pagina articolo;
// - copertina facoltativa caricata nel bucket "article-covers" (max 5 MB).

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CATEGORIES = [
  'Cronaca',
  'Politica',
  'Cultura',
  'Eventi',
  'Sport',
  'Comunità',
  'Scuola',
  'Territorio',
  'Opinioni',
];

const COVER_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_COVER_BYTES = 5 * 1024 * 1024;

function json(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function tokenIsValid(request: NextRequest): boolean {
  const expected = process.env.REDAZIONE_API_TOKEN || '';
  if (expected.length < 32) return false;
  const header = request.headers.get('authorization') || '';
  const provided = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!provided) return false;
  // Confronto a tempo costante sugli hash, per non rivelare la lunghezza.
  const a = createHash('sha256').update(provided).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function cleanBody(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      'p', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li',
      'blockquote', 'a', 'br', 'hr', 'figure', 'figcaption', 'img',
    ],
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height', 'loading'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: { img: ['https'] },
    transformTags: {
      a: sanitizeHtml.simpleTransform(
        'a',
        { rel: 'nofollow noopener noreferrer', target: '_blank' },
        true
      ),
    },
  });
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export async function POST(request: NextRequest) {
  if (!process.env.REDAZIONE_API_TOKEN || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: 'Porta di redazione non configurata sul server.' }, 503);
  }
  if (!tokenIsValid(request)) {
    return json({ error: 'Token mancante o non valido.' }, 401);
  }

  let input: any;
  try {
    input = await request.json();
  } catch {
    return json({ error: 'Corpo della richiesta non valido: serve JSON.' }, 400);
  }

  const title = text(input?.title, 200);
  const bodyHtml = typeof input?.body_html === 'string' ? input.body_html : '';
  const category = text(input?.category, 40) || 'Cronaca';
  const slug = slugify(text(input?.slug, 160) || title);
  const publish = input?.publish === true;

  if (!title) return json({ error: 'Titolo mancante.' }, 400);
  if (!bodyHtml.trim()) return json({ error: 'Testo articolo (body_html) mancante.' }, 400);
  if (bodyHtml.length > 200_000) return json({ error: 'Testo articolo troppo lungo.' }, 400);
  if (!slug) return json({ error: 'Slug non valido.' }, 400);
  if (!CATEGORIES.includes(category)) {
    return json({ error: `Categoria non valida. Ammesse: ${CATEGORIES.join(', ')}.` }, 400);
  }

  let coverUrl = text(input?.cover_url, 500) || null;
  if (coverUrl && !coverUrl.startsWith('https://')) {
    return json({ error: 'cover_url deve iniziare con https://' }, 400);
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  // Copertina caricata direttamente: finisce nel bucket pubblico del sito,
  // non su un ramo GitHub che potrebbe essere cancellato.
  if (typeof input?.cover_base64 === 'string' && input.cover_base64) {
    const contentType = text(input?.cover_content_type, 60);
    const ext = COVER_TYPES[contentType];
    if (!ext) {
      return json({ error: 'cover_content_type ammessi: image/jpeg, image/png, image/webp.' }, 400);
    }
    let bytes: Buffer;
    try {
      bytes = Buffer.from(input.cover_base64, 'base64');
    } catch {
      return json({ error: 'cover_base64 non valida.' }, 400);
    }
    if (!bytes.length || bytes.length > MAX_COVER_BYTES) {
      return json({ error: 'Copertina vuota o oltre 5 MB.' }, 400);
    }
    const path = `${slug}-${randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('article-covers')
      .upload(path, bytes, { contentType, upsert: false });
    if (uploadError) {
      return json({ error: `Caricamento copertina non riuscito: ${uploadError.message}` }, 502);
    }
    coverUrl = supabase.storage.from('article-covers').getPublicUrl(path).data.publicUrl;
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('articles')
    .insert({
      title,
      slug,
      excerpt: text(input?.excerpt, 500),
      body_html: cleanBody(bodyHtml),
      category,
      author_name: text(input?.author_name, 120) || 'Angelo Greco',
      status: publish ? 'published' : 'draft',
      published_at: publish ? now : null,
      cover_url: coverUrl,
      cover_alt: text(input?.cover_alt, 300) || null,
      seo_title: text(input?.seo_title, 70) || null,
      seo_description: text(input?.seo_description, 170) || null,
      updated_at: now,
    })
    .select('id, slug, status')
    .single();

  if (error) {
    if (error.code === '23505') {
      return json({ error: `Esiste gia' un articolo con slug "${slug}".` }, 409);
    }
    return json({ error: `Inserimento non riuscito: ${error.message}` }, 502);
  }

  return json(
    {
      ok: true,
      id: data.id,
      slug: data.slug,
      status: data.status,
      url: `https://maglie-racconta.vercel.app/articoli/${data.slug}`,
      cover_url: coverUrl,
    },
    201
  );
}
