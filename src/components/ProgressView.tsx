"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toErrorMessage } from "@/lib/errors";
import { formatShortDate as shortDate } from "@/lib/format";
import { PROGRESS_METRICS, getMetric, listExercises, summarize, toChartPoints, type ChartPoint, type MetricId } from "@/lib/progress";
import { getProgress, type ProgressPoint } from "@/lib/workouts";
import { EmptyState, ErrorAlert, LoadingState, PageHeader, StatGrid } from "@/components/ui/Feedback";

/** Gráfico de línea en SVG, sin librerías. */
function LineChart({ points }: { points: ChartPoint[] }) {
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
  const [metric, setMetric] = useState<MetricId>("max_weight_kg");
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

  const exercises = useMemo(() => listExercises(rows ?? []), [rows]);

  const series = useMemo(() => (rows ?? []).filter((r) => r.exercise_id === exerciseId), [rows, exerciseId]);
  const selectedMetric = getMetric(metric);
  const points = toChartPoints(series, selectedMetric);
  const { last, best, delta } = summarize(points);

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
          <select className="select" value={metric} onChange={(e) => setMetric(e.target.value as MetricId)}>
            {PROGRESS_METRICS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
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
        <h2>{selectedMetric.label}</h2>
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
