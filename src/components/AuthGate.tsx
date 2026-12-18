"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { toErrorMessage } from "@/lib/errors";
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

  if (user === undefined) return <LoadingState />;
  if (!user) return <LoginForm />;

  return (
    <>
      <div className="row small muted" style={{ justifyContent: "flex-end", marginBottom: "0.5rem" }}>
        <span className="grow" style={{ textAlign: "right", overflow: "hidden", textOverflow: "ellipsis" }}>{user.email}</span>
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
      <form className="stack" onSubmit={onSubmit}>
        <label className="field">
          <span>Email</span>
          <input className="input" type="email" required autoComplete="email" inputMode="email"
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Contraseña</span>
          <input className="input" type="password" required minLength={6}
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
