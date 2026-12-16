// Dati generali del sito, usati da sitemap, feed RSS, dati strutturati e piè di pagina.
// Se un giorno arriva un dominio proprio basta impostare NEXT_PUBLIC_SITE_URL su Vercel.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://maglie-racconta.vercel.app').replace(/\/$/, '');
export const SITE_NAME = 'Maglie Racconta';
export const SITE_DESCRIPTION = 'Il magazine digitale dedicato a Maglie e al territorio: cronaca, cultura, eventi, sport e comunità.';
export const LOGO_PATH = '/logo-maglie-racconta.jpg';

// Profili social mostrati nel piè di pagina: un link vuoto non viene mostrato.
export const SOCIAL_LINKS: { name: string; href: string }[] = [
  { name: 'Facebook', href: process.env.NEXT_PUBLIC_FACEBOOK_URL || '' },
  { name: 'Instagram', href: process.env.NEXT_PUBLIC_INSTAGRAM_URL || '' },
].filter(link => link.href);

export const absoluteUrl = (path: string) => (/^https?:\/\//.test(path) ? path : SITE_URL + (path.startsWith('/') ? path : '/' + path));
