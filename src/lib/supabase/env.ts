/** Variables públicas de Supabase. La clave puede ser la publishable nueva (sb_publishable_…,
 *  recomendada) o la anon key legacy. Si falta algo, la app usa los datos locales de rutinas
 *  y las pantallas privadas (calendario, progreso) muestran cómo configurarlo.
 *  Cada variable se lee de forma literal para que Next.js la incluya en el bundle del navegador. */
export function getSupabaseEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && anonKey ? { url, anonKey } : null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

export function requireSupabaseEnv(): { url: string; anonKey: string } {
  const env = getSupabaseEnv();
  if (!env) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ver .env.example).");
  return env;
}
