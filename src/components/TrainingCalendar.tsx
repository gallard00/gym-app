"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { currentStreak, monthGrid, monthLabel, parseISODate, today } from "@/lib/calendar";
import { toErrorMessage } from "@/lib/errors";
import { formatLongDate } from "@/lib/format";
import { SESSION_STATES, sessionState } from "@/lib/session-state";
import {
  deleteSession,
  listDoneDates,
  listRoutines,
  listSessions,
  scheduleSession,
  setSessionStatus,
  type RoutineOption,
  type WorkoutSession,
} from "@/lib/workouts";
import { ErrorAlert, LoadingState, StatGrid } from "@/components/ui/Feedback";
import s from "./calendario.module.css";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];


export default function TrainingCalendar() {
  const sb = useMemo(() => createClient(), []);
  const todayISO = today();
  const now = parseISODate(todayISO);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState(todayISO);
  const [sessions, setSessions] = useState<WorkoutSession[] | null>(null);
  const [doneDates, setDoneDates] = useState<string[]>([]);
  const [routines, setRoutines] = useState<RoutineOption[]>([]);
  const [routineId, setRoutineId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  // Se incrementa después de cada cambio (o al reintentar) para volver a leer los datos.
  const [version, setVersion] = useState(0);

  const weeks = useMemo(() => monthGrid(year, month), [year, month]);
  const from = weeks[0][0].date;
  const to = weeks[weeks.length - 1][6].date;

  useEffect(() => {
    let cancelled = false;
    Promise.all([listSessions(sb, from, to), listDoneDates(sb)])
      .then(([list, done]) => {
        if (cancelled) return;
        setSessions(list);
        setDoneDates(done);
        setError(null);
      })
      .catch((e: unknown) => !cancelled && setError(toErrorMessage(e, "No se pudo cargar el calendario.")));
    return () => {
      cancelled = true;
    };
  }, [sb, from, to, version]);

  useEffect(() => {
    listRoutines(sb)
      .then((r) => {
        setRoutines(r);
        setRoutineId((current) => current || r[0]?.id || "");
      })
      .catch((e: unknown) => setError(toErrorMessage(e, "No se pudieron cargar las rutinas.")));
  }, [sb]);

  const byDay = useMemo(() => {
    const m = new Map<string, WorkoutSession[]>();
    for (const x of sessions ?? []) m.set(x.scheduled_date, [...(m.get(x.scheduled_date) ?? []), x]);
    return m;
  }, [sessions]);

  const stats = useMemo(() => {
    const list = sessions ?? [];
    return [
      { value: list.filter((x) => x.status === "hecho" && parseISODate(x.scheduled_date).getMonth() === month).length, label: "hechos este mes" },
      { value: currentStreak(doneDates, todayISO), label: "días seguidos" },
      { value: list.filter((x) => x.status === "pendiente" && x.scheduled_date >= todayISO).length, label: "por hacer" },
    ];
  }, [sessions, doneDates, month, todayISO]);

  function shiftMonth(delta: number) {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  }

  const run = useCallback(async (id: string, action: () => Promise<void>) => {
    setBusyId(id);
    try {
      await action();
      setError(null);
      setVersion((v) => v + 1);
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  }, []);

  const daySessions = byDay.get(selected) ?? [];

  return (
    <div>
      <div className={s.header}>
        <button type="button" className="btn btn-icon" onClick={() => shiftMonth(-1)} aria-label="Mes anterior">‹</button>
        <h1>{monthLabel(year, month)}</h1>
        <button type="button" className="btn btn-icon" onClick={() => shiftMonth(1)} aria-label="Mes siguiente">›</button>
      </div>

      <StatGrid items={stats} />

      {error && <ErrorAlert message={error} onRetry={() => setVersion((v) => v + 1)} />}

      {sessions === null && !error ? (
        <LoadingState label="Cargando calendario…" />
      ) : (
        <div className={s.grid} role="grid" aria-label={monthLabel(year, month)}>
          {WEEKDAYS.map((d) => <div key={d} className={s.weekday} role="columnheader">{d}</div>)}
          {weeks.flat().map((cell) => {
            const list = byDay.get(cell.date) ?? [];
            const cls = [s.day, !cell.inMonth && s.out, cell.date === todayISO && s.today, cell.date === selected && s.selected]
              .filter(Boolean)
              .join(" ");
            return (
              <button
                key={cell.date}
                type="button"
                className={cls}
                onClick={() => setSelected(cell.date)}
                aria-pressed={cell.date === selected}
                aria-label={`${formatLongDate(cell.date)}${list.length ? `, ${list.length} entrenamiento${list.length > 1 ? "s" : ""}` : ""}`}
              >
                <span className={s.num}>{Number(cell.date.slice(8))}</span>
                <span className={s.chips}>
                  {list.map((x) => (
                    <span key={x.id} className={`chip chip-${sessionState(x, todayISO).kind}`}>{x.routine?.name ?? "Rutina"}</span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className={s.legend}>
        {SESSION_STATES.map((st) => (
          <span key={st.kind} className={`chip chip-${st.kind}`}>{st.label}</span>
        ))}
      </div>

      <section className="panel" aria-live="polite">
        <h2 style={{ textTransform: "capitalize" }}>{formatLongDate(selected)}</h2>
        {daySessions.length === 0 && <p className="muted">No hay entrenamientos este día.</p>}

        {daySessions.map((x) => {
          const state = sessionState(x, todayISO);
          const busy = busyId === x.id;
          return (
            <div key={x.id} className={s.sessionRow}>
              <div className="row">
                <span className={`chip chip-${state.kind}`}>{state.label}</span>
                <strong className="grow">{x.routine?.name}</strong>
                <span className="muted small">{x.routine?.level}</span>
              </div>
              <div className={s.actions}>
                <Link className="btn btn-primary" href={`/sesion/${x.id}`}>
                  {state.openLabel}
                </Link>
                {state.transitions.map((t) => (
                  <button
                    key={t.to}
                    type="button"
                    className={t.variant === "success" ? "btn btn-success" : "btn"}
                    disabled={busy}
                    onClick={() => run(x.id, () => setSessionStatus(sb, x.id, t.to))}
                  >
                    {t.label}
                  </button>
                ))}
                <button type="button" className="btn btn-icon btn-danger" disabled={busy} onClick={() => run(x.id, () => deleteSession(sb, x.id))} aria-label={`Quitar ${x.routine?.name ?? "entrenamiento"}`}>
                  ✕
                </button>
              </div>
            </div>
          );
        })}

        <form
          className="stack"
          style={{ marginTop: "1rem" }}
          onSubmit={(e) => {
            e.preventDefault();
            if (routineId) run("new", () => scheduleSession(sb, routineId, selected));
          }}
        >
          <label className="field">
            <span>Agendar una rutina este día</span>
            <select className="select" value={routineId} onChange={(e) => setRoutineId(e.target.value)}>
              {routines.map((r) => (
                <option key={r.id} value={r.id}>{r.name} — {r.level}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={!routineId || busyId === "new"}>
            {busyId === "new" ? "Agendando…" : "Agendar"}
          </button>
        </form>
      </section>
    </div>
  );
}
