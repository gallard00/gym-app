"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import s from "./calendario.module.css";

/** El calendario y el progreso son de cada persona: pide ingresar con email y contraseña
 *  (Supabase Auth) antes de mostrar el contenido. */
export default function AuthGate({ children }: { children: ReactNode }) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return (
      <div className={s.wrap}>
        <p className={s.muted}>
          El calendario y el progreso necesitan Supabase. Completá NEXT_PUBLIC_SUPABASE_URL y
          NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local (ver .env.example).
        </p>
      </div>
    );
  }
  return <SignedIn>{children}</SignedIn>;
}

function SignedIn({ children }: { children: ReactNode }) {
  const sb = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    sb.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data } = sb.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  async function submit(mode: "login" | "signup") {
    setBusy(true);
    setMessage(null);
    const { data, error } =
      mode === "login"
        ? await sb.auth.signInWithPassword({ email, password })
        : await sb.auth.signUp({ email, password });
    setBusy(false);
    if (error) setMessage(error.message);
    else if (mode === "signup" && !data.session) setMessage("Te mandamos un email para confirmar la cuenta.");
  }

  if (user === undefined) return <div className={s.wrap}><p className={s.muted}>Cargando…</p></div>;
  if (user) {
    return (
      <>
        <div className={s.wrap} style={{ paddingBottom: 0, textAlign: "right" }}>
          <span className={s.muted}>{user.email} · </span>
          <button className={s.btn} onClick={() => sb.auth.signOut()}>Salir</button>
        </div>
        {children}
      </>
    );
  }

  return (
    <div className={s.wrap}>
      <section className={s.panel} style={{ maxWidth: 380, margin: "2rem auto" }}>
        <h2>Ingresá para ver tu calendario</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit("login");
          }}
        >
          <p><input className={s.select} style={{ width: "100%" }} type="email" placeholder="Email" required
            value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></p>
          <p><input className={s.select} style={{ width: "100%" }} type="password" placeholder="Contraseña" required minLength={6}
            value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></p>
          <div className={s.row}>
            <button className={`${s.btn} ${s.primary}`} type="submit" disabled={busy}>Ingresar</button>
            <button className={s.btn} type="button" disabled={busy || !email || password.length < 6} onClick={() => submit("signup")}>
              Crear cuenta
            </button>
          </div>
        </form>
        {message && <p className={s.muted}>{message}</p>}
      </section>
    </div>
  );
}
