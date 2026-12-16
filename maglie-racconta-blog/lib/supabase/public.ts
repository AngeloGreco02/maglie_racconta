import { createClient } from '@supabase/supabase-js';

// Client di sola lettura per pagine pubbliche senza sessione (sitemap, feed RSS):
// non legge i cookie, quindi si può usare anche fuori dalle pagine.
export function supabasePublic() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
