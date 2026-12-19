"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toErrorMessage } from "@/lib/errors";
import { initialDrafts, parseDraft, setKey, type Draft, type SetState } from "@/lib/set-drafts";
import { formatLongDate, formatWeight, repUnitLabel } from "@/lib/format";
import {
  STATUS_LABEL,
  getPlannedExercises,
  getSession,
  getSetLogs,
  saveSet,
  setSessionStatus,
  type PlannedExercise,
  type WorkoutSession,
} from "@/lib/workouts";
import ExerciseSteps from "@/components/ExerciseSteps";
import ExerciseVideo from "@/components/ExerciseVideo";
import { ErrorAlert, LoadingState } from "@/components/ui/Feedback";

/** Registro de una sesión: por cada ejercicio de la rutina muestra las series
 *  planificadas, precargadas con las repeticiones y el peso de la rutina, y guarda lo que hiciste. */
export default function SessionLogger({ sessionId }: { sessionId: string }) {
  const sb = useMemo(() => createClient(), []);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [plan, setPlan] = useState<PlannedExercise[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [setStates, setSetStates] = useState<Record<string, SetState>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ses = await getSession(sb, sessionId);
        const [planned, logs] = await Promise.all([getPlannedExercises(sb, ses.routine_id), getSetLogs(sb, sessionId)]);
        if (cancelled) return;
        const { drafts: d, states: st } = initialDrafts(planned, logs);
        setSession(ses);
        setPlan(planned);
        setDrafts(d);
        setSetStates(st);
        setLoadError(null);
      } catch (e) {
        if (!cancelled) setLoadError(toErrorMessage(e, "No se pudo cargar el entrenamiento."));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sb, sessionId, attempt]);

  const updateDraft = useCallback((k: string, patch: Partial<Draft>) => {
    setDrafts((prev) => ({ ...prev, [k]: { ...prev[k], ...patch } }));
    // Editar una serie ya guardada la vuelve a dejar pendiente de guardar.
    setSetStates((prev) => (prev[k] === "saved" ? { ...prev, [k]: "idle" } : prev));
  }, []);

  async function save(exerciseId: string, n: number) {
    const k = setKey(exerciseId, n);
    const parsed = parseDraft(drafts[k]);
    if (!parsed.ok) {
      setError(`Serie ${n}: revisá las repeticiones y el peso.`);
      return;
    }
    setError(null);
    setSetStates((prev) => ({ ...prev, [k]: "saving" }));
    try {
      await saveSet(sb, sessionId, exerciseId, n, parsed.reps, parsed.weight);
      setSetStates((prev) => ({ ...prev, [k]: "saved" }));
    } catch (e) {
      setSetStates((prev) => ({ ...prev, [k]: "idle" }));
      setError(toErrorMessage(e));
    }
  }

  async function finish() {
    setFinishing(true);
    try {
      await setSessionStatus(sb, sessionId, "hecho");
      setSession((x) => (x ? { ...x, status: "hecho" } : x));
      setError(null);
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setFinishing(false);
    }
  }

  if (loadError) {
    return (
      <>
        <Link href="/calendario" className="back-link">← Calendario</Link>
        <ErrorAlert message={loadError} onRetry={() => setAttempt((a) => a + 1)} />
      </>
    );
  }
  if (!session) return <LoadingState label="Cargando entrenamiento…" />;

  const total = Object.keys(setStates).length;
  const done = Object.values(setStates).filter((v) => v === "saved").length;

  return (
    <div>
      <Link href="/calendario" className="back-link">← Calendario</Link>
      <h1>{session.routine?.name ?? "Entrenamiento"}</h1>
      <p className="muted" style={{ textTransform: "capitalize" }}>
        {formatLongDate(session.scheduled_date)}
        {" · "}{STATUS_LABEL[session.status]}
      </p>
      <p className="small muted">
        <b>{done}</b> de {total} series guardadas
      </p>

      {error && <ErrorAlert message={error} />}

      {plan.map((p) => {
        const unit = repUnitLabel(p.exercise.rep_unit, true);
        return (
          <section key={p.position} className="panel">
            <h2>{p.exercise.name}</h2>
            <p className="muted small">
              Plan: {p.sets} × {p.reps} {unit} · {formatWeight(p.weight_kg)}
            </p>

            <details className="howto">
              <summary>Ver técnica</summary>
              <div className="stack" style={{ marginTop: "0.5rem" }}>
                <div style={{ borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
                  <ExerciseVideo url={p.exercise.video_url} title={p.exercise.name} />
                </div>
                <ExerciseSteps steps={p.exercise.steps} defaultOpen />
              </div>
            </details>

            <div className="stack" style={{ marginTop: "0.5rem" }}>
              {Array.from({ length: p.sets }, (_, i) => i + 1).map((n) => {
                const k = setKey(p.exercise.id, n);
                const d = drafts[k] ?? { reps: "", weight: "" };
                const state = setStates[k] ?? "idle";
                return (
                  <div key={n} className="row" style={{ flexWrap: "nowrap" }}>
                    <span style={{ width: "2rem", flex: "none", fontWeight: 700 }}>S{n}</span>
                    <label className="grow">
                      <span className="visually-hidden">Serie {n}: {unit}</span>
                      <input className="input" inputMode="numeric" enterKeyHint="next" value={d.reps}
                        onChange={(e) => updateDraft(k, { reps: e.target.value })} />
                    </label>
                    <span className="small muted">{unit}</span>
                    <label className="grow">
                      <span className="visually-hidden">Serie {n}: peso en kg</span>
                      <input className="input" inputMode="decimal" enterKeyHint="done" value={d.weight} placeholder="—"
                        onChange={(e) => updateDraft(k, { weight: e.target.value })} />
                    </label>
                    <span className="small muted">kg</span>
                    <button
                      type="button"
                      className={`btn btn-icon ${state === "saved" ? "btn-success" : "btn-primary"}`}
                      disabled={state === "saving"}
                      onClick={() => save(p.exercise.id, n)}
                      aria-label={state === "saved" ? `Serie ${n} guardada, volver a guardar` : `Guardar serie ${n}`}
                    >
                      {state === "saving" ? "…" : "✓"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <div style={{ marginTop: "1.25rem" }}>
        {session.status === "hecho" ? (
          <div className="alert alert-info" role="status"><p><b>¡Entrenamiento completado!</b> Buen trabajo.</p></div>
        ) : (
          <button type="button" className="btn btn-primary btn-lg btn-block" onClick={finish} disabled={finishing}>
            {finishing ? "Guardando…" : "Terminar entrenamiento"}
          </button>
        )}
      </div>
    </div>
  );
}
