"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { parseISODate } from "@/lib/calendar";
import { toErrorMessage } from "@/lib/errors";
import { getProgress, type ProgressPoint } from "@/lib/workouts";
import { EmptyState, ErrorAlert, LoadingState, PageHeader, StatGrid } from "@/components/ui/Feedback";

type Metric = "max_weight_kg" | "volume_kg" | "max_reps";
const METRICS: Record<Metric, string> = {
  max_weight_kg: "Peso máximo (kg)",
  volume_kg: "Volumen (reps × kg)",
  max_reps: "Máx. repeticiones",
};

const shortDate = (d: string) => parseISODate(d).toLocaleDateString("es-AR", { day: "numeric", month: "short" });

/** Gráfico de línea en SVG, sin librerías. */
function LineChart({ points }: { points: { x: string; y: number }[] }) {
  const W = 640, H = 240, P = 36;
  if (points.length === 0) return <p className="muted">Todavía no hay datos.</p>;
  const ys = points.map((p) => p.y);
  const min = Math.min(...ys), max = Math.max(...ys);
  const span = max - min || 1;
  const px = (i: number) => (points.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (points.length - 1));
  const py = (y: number) => H - P - ((y - min) / span) * (H - 2 * P);
  const path = points.map((p, i) => `${i ? "L" : "M"}${px(i)},${py(p.y)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Evolución">
      <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="var(--border)" />
      <text x={4} y={py(max) + 4} fontSize="11" fill="var(--muted)">{max}</text>
      {min !== max && <text x={4} y={py(min) + 4} fontSize="11" fill="var(--muted)">{min}</text>}
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2} />
      {points.map((p, i) => (
        <g key={p.x}>
          <circle cx={px(i)} cy={py(p.y)} r={4} fill="var(--accent)"><title>{`${shortDate(p.x)}: ${p.y}`}</title></circle>
          {(points.length <= 8 || i % Math.ceil(points.length / 8) === 0) && (
            <text x={px(i)} y={H - P + 16} fontSize="11" fill="var(--muted)" textAnchor="middle">{shortDate(p.x)}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

export default function ProgressView() {
  const sb = useMemo(() => createClient(), []);
  const [rows, setRows] = useState<ProgressPoint[] | null>(null);
  const [exerciseId, setExerciseId] = useState("");
  const [metric, setMetric] = useState<Metric>("max_weight_kg");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getProgress(sb)
      .then((r) => {
        if (cancelled) return;
        setRows(r);
        setError(null);
        // Por defecto, el último ejercicio entrenado.
        setExerciseId((current) => current || r[r.length - 1]?.exercise_id || "");
      })
      .catch((e: unknown) => !cancelled && setError(toErrorMessage(e, "No se pudo cargar tu progreso.")));
    return () => {
      cancelled = true;
    };
  }, [sb, attempt]);

  const exercises = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of rows ?? []) m.set(r.exercise_id, r.exercise_name);
    return [...m].sort((a, b) => a[1].localeCompare(b[1], "es"));
  }, [rows]);

  const series = useMemo(() => (rows ?? []).filter((r) => r.exercise_id === exerciseId), [rows, exerciseId]);
  const points = series.map((r) => ({ x: r.day, y: Number(r[metric] ?? 0) }));
  const first = points[0]?.y;
  const last = points[points.length - 1]?.y;
  const best = Math.max(0, ...points.map((p) => p.y));
  const delta = first != null && last != null ? +(last - first).toFixed(2) : null;

  if (error) return <><PageHeader title="Progreso" /><ErrorAlert message={error} onRetry={() => setAttempt((a) => a + 1)} /></>;
  if (rows === null) return <LoadingState label="Cargando progreso…" />;
  if (rows.length === 0) {
    return (
      <>
        <PageHeader title="Progreso" />
        <EmptyState title="Todavía no hay datos" action={<Link href="/calendario" className="btn btn-primary">Ir al calendario</Link>}>
          Registrá series en un entrenamiento y marcalo como hecho para ver tu evolución acá.
        </EmptyState>
      </>
    );
  }

  return (
    <div>
      <PageHeader title="Progreso" />
      <div className="stack">
        <label className="field">
          <span>Ejercicio</span>
          <select className="select" value={exerciseId} onChange={(e) => setExerciseId(e.target.value)}>
            {exercises.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Métrica</span>
          <select className="select" value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
            {(Object.keys(METRICS) as Metric[]).map((k) => <option key={k} value={k}>{METRICS[k]}</option>)}
          </select>
        </label>
      </div>

      <StatGrid
        items={[
          { value: last ?? "—", label: "última vez" },
          { value: best, label: "mejor marca" },
          { value: delta === null ? "—" : `${delta >= 0 ? "+" : ""}${delta}`, label: "desde el inicio" },
          { value: series.length, label: "sesiones" },
        ]}
      />

      <section className="panel">
        <h2>{METRICS[metric]}</h2>
        <LineChart points={points} />
      </section>

      <section className="panel">
        <h2>Historial</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Día</th><th>Series</th><th>Máx. reps</th><th>Peso máx.</th><th>Volumen</th></tr></thead>
            <tbody>
              {[...series].reverse().map((r) => (
                <tr key={r.day}>
                  <td>{shortDate(r.day)}</td>
                  <td>{r.sets}</td>
                  <td>{r.max_reps}</td>
                  <td>{r.max_weight_kg == null ? "corporal" : `${r.max_weight_kg} kg`}</td>
                  <td>{r.volume_kg}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
