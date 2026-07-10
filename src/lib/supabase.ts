import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** True once the two env vars are set in .env.local. */
export const isSupabaseConfigured = Boolean(url && anonKey);

// Fall back to harmless placeholders so the app still renders (and shows a
// "backend not configured" notice) before the keys are filled in.
export const supabase = createClient(
  url || "https://placeholder.supabase.co",
  anonKey || "placeholder-anon-key"
);
