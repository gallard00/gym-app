"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toErrorMessage } from "@/lib/errors";
import { formatShortDate } from "@/lib/format";
import {
  USER_FILTERS, deleteUser, filterUsers, isAdmin, listUsers, providerLabel, setAdmin, setBanned, summarizeUsers,
  type AdminUser, type UserFilter,
} from "@/lib/admin";
import { EmptyState, ErrorAlert, LoadingState, PageHeader, StatGrid } from "@/components/ui/Feedback";

function formatDateTime(iso: string | null): string {
  if (!iso) return "Nunca";
  return new Date(iso).toLocaleString("es-AR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** Panel para ver quién se registró, su actividad, y bloquear, borrar o hacer admin a un usuario.
 *  Todo pasa por funciones de Supabase que verifican que quien llama sea admin. */
export default function AdminPanel() {
  const sb = useMemo(() => createClient(), []);
  const [allowed, setAllowed] = useState<boolean | undefined>(undefined);
  const [me, setMe] = useState<string | null>(null);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<UserFilter>("todos");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const ok = await isAdmin(sb);
      setAllowed(ok);
      if (!ok) return;
      const [{ data }, list] = await Promise.all([sb.auth.getUser(), listUsers(sb)]);
      setMe(data.user?.id ?? null);
      setUsers(list);
    } catch (e) {
      setError(toErrorMessage(e, "No se pudo cargar la lista de usuarios."));
    }
  }, [sb]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(user: AdminUser, action: () => Promise<void>) {
    setBusyId(user.id);
    setError(null);
    try {
      await action();
      setUsers(await listUsers(sb));
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  function onDelete(user: AdminUser) {
    const ok = window.confirm(
      `¿Borrar la cuenta de ${user.email}? Se borran también su calendario y sus series. No se puede deshacer.`,
    );
    if (ok) void run(user, () => deleteUser(sb, user.id));
  }

  if (error && users === null) return <ErrorAlert message={error} onRetry={() => void load()} />;
  if (allowed === undefined) return <LoadingState />;
  if (!allowed) {
    return (
      <EmptyState title="Sin acceso">
        Esta sección es solo para administradores.
      </EmptyState>
    );
  }
  if (users === null) return <LoadingState label="Cargando usuarios…" />;

  const stats = summarizeUsers(users);
  const shown = filterUsers(users, filter, query);

  return (
    <>
      <PageHeader title="Administrador" subtitle="Usuarios que se registraron en la app y su actividad." />
      <StatGrid
        items={[
          { value: stats.total, label: "Usuarios" },
          { value: stats.activeWeek, label: "Ingresaron en 7 días" },
          { value: stats.workoutsDone, label: "Entrenamientos hechos" },
          { value: stats.banned, label: "Bloqueados" },
        ]}
      />

      <section className="panel">
        <div className="row" style={{ marginBottom: "0.75rem" }}>
          <input
            className="input grow"
            type="search"
            placeholder="Buscar por email"
            aria-label="Buscar por email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select className="select" aria-label="Filtrar" value={filter} onChange={(e) => setFilter(e.target.value as UserFilter)}>
            {USER_FILTERS.map((f) => (
              <option key={f.id} value={f.id}>{f.label}</option>
            ))}
          </select>
        </div>

        {error && <ErrorAlert message={error} />}

        {shown.length === 0 ? (
          <p className="muted">No hay usuarios que coincidan.</p>
        ) : (
          <ul className="admin-users">
            {shown.map((u) => {
              const self = u.id === me;
              const busy = busyId === u.id;
              return (
                <li key={u.id} className="admin-user">
                  <div className="admin-user-head">
                    <b className="admin-email">{u.email}</b>
                    {self && <span className="tag">Vos</span>}
                    {u.is_admin && <span className="chip chip-hecho">Admin</span>}
                    {u.banned && <span className="chip chip-vencida">Bloqueado</span>}
                  </div>
                  <dl className="admin-meta small">
                    <div><dt>Ingreso con</dt><dd>{providerLabel(u.provider)}</dd></div>
                    <div><dt>Registrado</dt><dd>{formatDateTime(u.created_at)}</dd></div>
                    <div><dt>Último ingreso</dt><dd>{formatDateTime(u.last_sign_in_at)}</dd></div>
                    <div><dt>Entrenamientos</dt><dd>{u.sessions_done} hechos · {u.sessions_pending} pendientes</dd></div>
                    <div><dt>Último entrenamiento</dt><dd>{u.last_workout ? formatShortDate(u.last_workout) : "—"}</dd></div>
                  </dl>
                  {!self && (
                    <div className="row">
                      <button type="button" className="btn" disabled={busy}
                        onClick={() => void run(u, () => setBanned(sb, u.id, !u.banned))}>
                        {u.banned ? "Desbloquear" : "Bloquear"}
                      </button>
                      <button type="button" className="btn" disabled={busy}
                        onClick={() => void run(u, () => setAdmin(sb, u.id, !u.is_admin))}>
                        {u.is_admin ? "Quitar admin" : "Hacer admin"}
                      </button>
                      <button type="button" className="btn btn-danger" disabled={busy} onClick={() => onDelete(u)}>
                        Borrar cuenta
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
