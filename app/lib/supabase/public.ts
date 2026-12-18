import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseUrl } from "./config";

// Public reads must never inherit a visitor's or an administrator's session.
// This keeps them safe to share across the server cache and visitors.
export function createPublicClient() {
  if (!supabaseUrl || !supabaseAnonKey) throw new Error("Supabase is not configured.");
  return createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
