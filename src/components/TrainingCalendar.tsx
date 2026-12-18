"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { currentStreak, monthGrid, monthLabel, parseISODate, today } from "@/lib/calendar";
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
import s from "./calendario.module.css";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

/** Una sesión pendiente de un día que ya pasó se muestra como vencida. */
function chipClass(session: WorkoutSession, todayISO: string) {
  if (session.status === "pendiente" && session.scheduled_date < todayISO) return s.vencida;
  return s[session.status];
}

export default function TrainingCalendar() {
  const sb = useMemo(() => createClient(), []);
  const todayISO = today();
  const now = parseISODate(todayISO);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState(todayISO);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [routines, setRoutines] = useState<RoutineOption[]>([]);
  const [routineId, setRoutineId] = useState("");
  const [doneDates, setDoneDates] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const weeks = useMemo(() => monthGrid(year, month), [year, month]);
  const from = weeks[0][0].date;
  const to = weeks[weeks.length - 1][6].date;

  // Se incrementa después de cada cambio para volver a leer los datos.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listSessions(sb, from, to), listDoneDates(sb)])
      .then(([list, done]) => {
        if (cancelled) return;
        setSessions(list);
        setDoneDates(done);
        setError(null);
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "No se pudo cargar el calendario"));
    return () => {
      cancelled = true;
    };
  }, [sb, from, to, version]);

  useEffect(() => {
    listRoutines(sb)
      .then((r) => {
        setRoutines(r);
        if (r[0]) setRoutineId(r[0].id);
      })
      .catch((e) => setError(e.message));
  }, [sb]);

  const byDay = useMemo(() => {
    const m = new Map<string, WorkoutSession[]>();
    for (const x of sessions) m.set(x.scheduled_date, [...(m.get(x.scheduled_date) ?? []), x]);
    return m;
  }, [sessions]);

  const monthSessions = sessions.filter((x) => parseISODate(x.scheduled_date).getMonth() === month);
  const doneThisMonth = monthSessions.filter((x) => x.status === "hecho").length;
  const pendingAhead = sessions.filter((x) => x.status === "pendiente" && x.scheduled_date >= todayISO).length;

  function shiftMonth(delta: number) {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  }

  async function run(action: () => Promise<void>) {
    try {
      await action();
      setVersion((v) => v + 1);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg.includes("duplicate") ? "Esa rutina ya está agendada ese día" : msg);
    }
  }

  const daySessions = byDay.get(selected) ?? [];

  return (
    <div className={s.wrap}>
      <div className={s.header}>
        <button className={s.btn} onClick={() => shiftMonth(-1)} aria-label="Mes anterior">‹</button>
        <h1>{monthLabel(year, month)}</h1>
        <button className={s.btn} onClick={() => shiftMonth(1)} aria-label="Mes siguiente">›</button>
      </div>

      <div className={s.stats}>
        <div className={s.stat}><b>{doneThisMonth}</b><span>entrenamientos este mes</span></div>
        <div className={s.stat}><b>{currentStreak(doneDates, todayISO)}</b><span>días seguidos</span></div>
        <div className={s.stat}><b>{pendingAhead}</b><span>pendientes por hacer</span></div>
      </div>

      <div className={s.grid}>
        {WEEKDAYS.map((d) => <div key={d} className={s.weekday}>{d}</div>)}
        {weeks.flat().map((cell) => {
          const list = byDay.get(cell.date) ?? [];
          const cls = [s.day, !cell.inMonth && s.out, cell.date === todayISO && s.today, cell.date === selected && s.selected]
            .filter(Boolean)
            .join(" ");
          return (
            <button key={cell.date} className={cls} onClick={() => setSelected(cell.date)}>
              <span className={s.num}>{Number(cell.date.slice(8))}</span>
              {list.map((x) => (
                <span key={x.id} className={`${s.chip} ${chipClass(x, todayISO)}`}>{x.routine?.name ?? "Rutina"}</span>
              ))}
            </button>
          );
        })}
      </div>

      <div className={s.legend}>
        <span className={`${s.chip} ${s.hecho}`}>Hecho</span>
        <span className={`${s.chip} ${s.pendiente}`}>Por hacer</span>
        <span className={`${s.chip} ${s.vencida}`}>Pendiente atrasado</span>
        <span className={`${s.chip} ${s.salteado}`}>Salteado</span>
      </div>

      {error && <p className={s.error}>{error}</p>}

      <section className={s.panel}>
        <h2>
          {parseISODate(selected).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })}
        </h2>
        {daySessions.length === 0 && <p className={s.muted}>No hay entrenamientos este día.</p>}
        {daySessions.map((x) => (
          <div key={x.id} className={s.row}>
            <span className={`${s.chip} ${chipClass(x, todayISO)}`}>{x.status}</span>
            <span className={s.grow}>{x.routine?.name} <span className={s.muted}>({x.routine?.level})</span></span>
            <Link className={`${s.btn} ${s.primary}`} href={`/sesion/${x.id}`}>Registrar series</Link>
            {x.status !== "hecho" && (
              <button className={s.btn} onClick={() => run(() => setSessionStatus(sb, x.id, "hecho"))}>Marcar hecho</button>
            )}
            {x.status === "pendiente" && (
              <button className={s.btn} onClick={() => run(() => setSessionStatus(sb, x.id, "salteado"))}>Saltear</button>
            )}
            {x.status !== "pendiente" && (
              <button className={s.btn} onClick={() => run(() => setSessionStatus(sb, x.id, "pendiente"))}>Deshacer</button>
            )}
            <button className={s.btn} onClick={() => run(() => deleteSession(sb, x.id))} aria-label="Quitar">✕</button>
          </div>
        ))}
        <div className={s.row}>
          <select className={s.select} value={routineId} onChange={(e) => setRoutineId(e.target.value)}>
            {routines.map((r) => <option key={r.id} value={r.id}>{r.name} — {r.level}</option>)}
          </select>
          <button
            className={`${s.btn} ${s.primary}`}
            disabled={!routineId}
            onClick={() => run(() => scheduleSession(sb, routineId, selected))}
          >
            Agendar este día
          </button>
        </div>
      </section>
    </div>
  );
}
