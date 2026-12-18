import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { requireSupabaseEnv } from "./env";

export type TypedSupabaseClient = SupabaseClient<Database>;

/** Cliente de Supabase para componentes de cliente ("use client"). @supabase/ssr lo reutiliza entre llamadas. */
export function createClient(): TypedSupabaseClient {
  const { url, anonKey } = requireSupabaseEnv();
  return createBrowserClient<Database>(url, anonKey);
}
