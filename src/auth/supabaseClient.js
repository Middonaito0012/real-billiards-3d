import { createClient } from '@supabase/supabase-js';

// Public Supabase credentials for RealPool 3D (Publishable key is safe for browser clients with strict RLS)
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://xbcbkgdsoseyhvgbznom.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_XIWXPRb8oT2yI7rh0_ydlw_kbtX26kH';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;
