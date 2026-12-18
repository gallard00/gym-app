"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { parseISODate } from "@/lib/calendar";
import {
  getPlannedExercises,
  getSession,
  getSetLogs,
  saveSet,
  setSessionStatus,
  type PlannedExercise,
  type SetLog,
  type WorkoutSession,
} from "@/lib/workouts";
import s from "./calendario.module.css";

type Draft = { reps: string; weight: string };
const key = (exerciseId: string, set: number) => `${exerciseId}:${set}`;

/** Registro de una sesión: por cada ejercicio de la rutina muestra las series
 *  planificadas, precargadas con las repeticiones y el peso de la rutina, y guarda lo que hiciste. */
export default function SessionLogger({ sessionId }: { sessionId: string }) {
  const sb = useMemo(() => createClient(), []);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [plan, setPlan] = useState<PlannedExercise[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const ses = await getSession(sb, sessionId);
        const [planned, logs] = await Promise.all([getPlannedExercises(sb, ses.routine_id), getSetLogs(sb, sessionId)]);
        const logged = new Map<string, SetLog>(logs.map((l) => [key(l.exercise_id, l.set_number), l]));
        const d: Record<string, Draft> = {};
        for (const p of planned) {
          if (!p.exercise) continue;
          for (let n = 1; n <= p.sets; n++) {
            const l = logged.get(key(p.exercise.id, n));
            d[key(p.exercise.id, n)] = {
              reps: String(l?.reps ?? p.reps),
              weight: (l?.weight_kg ?? p.weight_kg)?.toString() ?? "",
            };
          }
        }
        setSession(ses);
        setPlan(planned);
        setDrafts(d);
        setSaved(new Set(logged.keys()));
      } catch (e) {
        setError(e instanceof Error ? e.message : "No se pudo cargar la sesión");
      }
    })();
  }, [sb, sessionId]);

  async function save(exerciseId: string, n: number) {
    const k = key(exerciseId, n);
    const d = drafts[k];
    const reps = Number.parseInt(d.reps, 10);
    const weight = d.weight.trim() === "" ? null : Number(d.weight.replace(",", "."));
    if (!Number.isFinite(reps) || reps < 0 || (weight !== null && (!Number.isFinite(weight) || weight < 0))) {
      setError("Revisá las repeticiones y el peso");
      return;
    }
    try {
      setError(null);
      await saveSet(sb, sessionId, exerciseId, n, reps, weight);
      setSaved((prev) => new Set(prev).add(k));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function finish() {
    try {
      await setSessionStatus(sb, sessionId, "hecho");
      setSession((x) => (x ? { ...x, status: "hecho" } : x));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  if (error && !session) return <div className={s.wrap}><p className={s.error}>{error}</p></div>;
  if (!session) return <div className={s.wrap}><p className={s.muted}>Cargando…</p></div>;

  return (
    <div className={s.wrap}>
      <p><Link href="/calendario">← Calendario</Link></p>
      <h1>{session.routine?.name}</h1>
      <p className={s.muted}>
        {parseISODate(session.scheduled_date).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })}
        {" · "}estado: {session.status}
      </p>
      {error && <p className={s.error}>{error}</p>}

      {plan.map((p) =>
        p.exercise ? (
          <section key={p.position} className={s.panel}>
            <h2>{p.exercise.name}</h2>
            <p className={s.muted}>
              Plan: {p.sets} × {p.reps} {p.exercise.rep_unit === "segundos" ? "seg " : ""}{p.weight_kg == null ? "(peso corporal)" : `con ${p.weight_kg} kg`}
            </p>
            {Array.from({ length: p.sets }, (_, i) => i + 1).map((n) => {
              const k = key(p.exercise!.id, n);
              const d = drafts[k];
              return (
                <div key={n} className={s.row}>
                  <span>Serie {n}</span>
                  <label>
                    <input className={s.input} inputMode="numeric" value={d?.reps ?? ""} aria-label="Repeticiones"
                      onChange={(e) => setDrafts({ ...drafts, [k]: { ...d, reps: e.target.value } })} />{" "}
                    {p.exercise!.rep_unit === "segundos" ? "seg" : "reps"}
                  </label>
                  <label>
                    <input className={s.input} inputMode="decimal" value={d?.weight ?? ""} placeholder="—" aria-label="Peso en kg"
                      onChange={(e) => setDrafts({ ...drafts, [k]: { ...d, weight: e.target.value } })} /> kg
                  </label>
                  <button className={s.btn} onClick={() => save(p.exercise!.id, n)}>
                    {saved.has(k) ? "Actualizar ✓" : "Guardar"}
                  </button>
                </div>
              );
            })}
          </section>
        ) : null,
      )}

      <p style={{ marginTop: "1rem" }}>
        {session.status === "hecho" ? (
          <b>¡Entrenamiento completado!</b>
        ) : (
          <button className={`${s.btn} ${s.primary}`} onClick={finish}>Terminar entrenamiento</button>
        )}
      </p>
    </div>
  );
}
