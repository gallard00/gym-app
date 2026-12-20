"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { toErrorMessage } from "@/lib/errors";
import { isAdmin } from "@/lib/admin";
import { EmptyState, ErrorAlert, LoadingState } from "@/components/ui/Feedback";

/** El calendario y el progreso son de cada persona: pide ingresar con email y contraseña
 *  (Supabase Auth) antes de mostrar el contenido. */
export default function AuthGate({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <EmptyState title="Falta conectar Supabase">
        El calendario y el progreso necesitan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ver .env.example).
      </EmptyState>
    );
  }
  return <SignedIn>{children}</SignedIn>;
}

type Mode = "login" | "signup";

function SignedIn({ children }: { children: ReactNode }) {
  const sb = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    sb.auth.getUser().then(({ data }) => active && setUser(data.user ?? null));
    const { data } = sb.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [sb]);

  // El link al panel solo aparece para administradores (la base vuelve a verificarlo en cada acción).
  const [admin, setAdmin] = useState(false);
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return setAdmin(false);
    let active = true;
    isAdmin(sb).then((ok) => active && setAdmin(ok), () => active && setAdmin(false));
    return () => {
      active = false;
    };
  }, [sb, userId]);

  if (user === undefined) return <LoadingState />;
  if (!user) return <LoginForm />;

  return (
    <>
      <div className="row small muted" style={{ justifyContent: "flex-end", marginBottom: "0.5rem" }}>
        <span className="grow" style={{ textAlign: "right", overflow: "hidden", textOverflow: "ellipsis" }}>{user.email}</span>
        {admin && <Link href="/admin" className="btn btn-ghost">Admin</Link>}
        <button type="button" className="btn btn-ghost" onClick={() => sb.auth.signOut()}>Salir</button>
      </div>
      {children}
    </>
  );
}

function LoginForm() {
  const sb = useMemo(() => createClient(), []);
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Si el login con Google falló, /auth/callback vuelve con ?auth_error=1.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("auth_error")) {
      setError("No se pudo ingresar con Google. Probá de nuevo.");
    }
  }, []);

  async function signInWithGoogle() {
    setBusy(true);
    setError(null);
    const next = window.location.pathname;
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    // Si sale bien, el navegador ya se fue a Google; solo llegamos acá si hubo un error.
    if (error) {
      setError(toErrorMessage(error));
      setBusy(false);
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === "login") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await sb.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) setInfo("Te mandamos un email para confirmar la cuenta. Después volvé y entrá.");
      }
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel" style={{ maxWidth: 420, margin: "1.5rem auto" }}>
      <h2>{mode === "login" ? "Ingresá para ver tu calendario" : "Creá tu cuenta"}</h2>
      <p className="muted small">Tu calendario y tu progreso se guardan en tu cuenta.</p>
      <button type="button" className="btn btn-lg btn-block" onClick={signInWithGoogle} disabled={busy}>
        <GoogleIcon /> Continuar con Google
      </button>
      <p className="divider"><span>o con email</span></p>
      <form className="stack" onSubmit={onSubmit}>
        <label className="field">
          <span>Email</span>
          <input className="input" type="email" required autoComplete="email" inputMode="email"
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Contraseña</span>
          <input className="input" type="password" required minLength={8} maxLength={72}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <ErrorAlert message={error} />}
        {info && <div className="alert alert-info" role="status"><p>{info}</p></div>}
        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy}>
          {busy ? "Un momento…" : mode === "login" ? "Ingresar" : "Crear cuenta"}
        </button>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(null); setInfo(null); }}>
          {mode === "login" ? "¿No tenés cuenta? Creala" : "Ya tengo cuenta"}
        </button>
      </form>
    </section>
  );
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
