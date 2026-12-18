import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { requireSupabaseEnv } from "./env";

/** Cliente con la sesión del usuario (cookies), para Server Components, Route Handlers y Server Actions. */
export async function createClient() {
  const { url, anonKey } = requireSupabaseEnv();
  const cookieStore = await cookies();
  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Llamado desde un Server Component: no se pueden escribir cookies ahí. Se ignora.
        }
      },
    },
  });
}

/** Cliente sin sesión para datos públicos (rutinas). No lee cookies, así la página puede ser estática. */
export function createPublicClient() {
  const { url, anonKey } = requireSupabaseEnv();
  return createSupabaseClient<Database>(url, anonKey, { auth: { persistSession: false } });
}
