import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-redirect";

/** Vuelta del login con Google (OAuth, flujo PKCE): canjea el código por una sesión en cookies
 *  y vuelve a la pantalla desde la que se inició el login. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"), url.origin);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }

  const back = new URL(next, url.origin);
  back.searchParams.set("auth_error", "1");
  return NextResponse.redirect(back);
}
