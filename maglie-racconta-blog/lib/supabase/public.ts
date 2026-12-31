import { createClient } from '@supabase/supabase-js';

// Client di sola lettura per pagine pubbliche senza sessione (sitemap, feed RSS):
// non legge i cookie, quindi si può usare anche fuori dalle pagine.
// Restituisce null se le variabili Supabase non sono disponibili (es. durante la build).
export function supabasePublic() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
