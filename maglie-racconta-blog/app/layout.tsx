import './globals.css';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Analytics } from '@vercel/analytics/next';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

// I font sono salvati nel progetto (app/fonts, licenza OFL) e serviti dal sito stesso:
// i browser dei lettori non contattano i server di Google e la build non dipende da internet.
const dmSans = localFont({ src: './fonts/dm-sans-latin-wght-normal.woff2', weight: '100 1000', variable: '--font-dm', display: 'swap' });
const playfair = localFont({ src: './fonts/playfair-display-latin-wght-normal.woff2', weight: '400 900', variable: '--font-playfair', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Maglie Racconta | La città, le persone, le storie',
  description: SITE_DESCRIPTION,
  openGraph: { type: 'website', locale: 'it_IT', siteName: SITE_NAME, images: [{ url: '/logo-maglie-racconta.jpg' }] },
  alternates: { types: { 'application/rss+xml': [{ url: '/feed.xml', title: SITE_NAME }] } },
};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="it" className={`${dmSans.variable} ${playfair.variable}`}><body>{children}<Analytics /></body></html>; }
