"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { parseISODate } from "@/lib/calendar";
import { getProgress, type ProgressPoint } from "@/lib/workouts";
import s from "./calendario.module.css";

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
  if (points.length === 0) return <p className={s.muted}>Todavía no hay datos.</p>;
  const ys = points.map((p) => p.y);
  const min = Math.min(...ys), max = Math.max(...ys);
  const span = max - min || 1;
  const px = (i: number) => (points.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (points.length - 1));
  const py = (y: number) => H - P - ((y - min) / span) * (H - 2 * P);
  const path = points.map((p, i) => `${i ? "L" : "M"}${px(i)},${py(p.y)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Evolución">
      <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="var(--border, #ddd)" />
      <text x={4} y={py(max) + 4} fontSize="11" fill="var(--muted, #666)">{max}</text>
      {min !== max && <text x={4} y={py(min) + 4} fontSize="11" fill="var(--muted, #666)">{min}</text>}
      <path d={path} fill="none" stroke="var(--accent, #1f6feb)" strokeWidth={2} />
      {points.map((p, i) => (
        <g key={p.x}>
          <circle cx={px(i)} cy={py(p.y)} r={4} fill="var(--accent, #1f6feb)"><title>{`${shortDate(p.x)}: ${p.y}`}</title></circle>
          {(points.length <= 8 || i % Math.ceil(points.length / 8) === 0) && (
            <text x={px(i)} y={H - P + 16} fontSize="11" fill="var(--muted, #666)" textAnchor="middle">{shortDate(p.x)}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

export default function ProgressView() {
  const sb = useMemo(() => createClient(), []);
  const [rows, setRows] = useState<ProgressPoint[]>([]);
  const [exerciseId, setExerciseId] = useState("");
  const [metric, setMetric] = useState<Metric>("max_weight_kg");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getProgress(sb)
      .then((r) => {
        setRows(r);
        if (r.length) setExerciseId(r[r.length - 1].exercise_id); // el último entrenado
      })
      .catch((e) => setError(e.message));
  }, [sb]);

  const exercises = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of rows) m.set(r.exercise_id, r.exercise_name);
    return [...m].sort((a, b) => a[1].localeCompare(b[1]));
  }, [rows]);

  const series = rows.filter((r) => r.exercise_id === exerciseId);
  const points = series.map((r) => ({ x: r.day, y: Number(r[metric] ?? 0) }));
  const first = points[0]?.y, last = points[points.length - 1]?.y;
  const best = Math.max(0, ...points.map((p) => p.y));

  return (
    <div className={s.wrap}>
      <h1>Progreso</h1>
      {error && <p className={s.error}>{error}</p>}
      {rows.length === 0 && !error && (
        <p className={s.muted}>Registrá series en un entrenamiento terminado para ver tu progreso acá.</p>
      )}
      {rows.length > 0 && (
        <>
          <div className={s.row}>
            <select className={s.select} value={exerciseId} onChange={(e) => setExerciseId(e.target.value)}>
              {exercises.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <select className={s.select} value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
              {Object.entries(METRICS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </div>
          <div className={s.stats}>
            <div className={s.stat}><b>{last ?? "—"}</b><span>última vez</span></div>
            <div className={s.stat}><b>{best}</b><span>mejor marca</span></div>
            <div className={s.stat}>
              <b>{first != null && last != null ? `${last - first >= 0 ? "+" : ""}${+(last - first).toFixed(2)}` : "—"}</b>
              <span>desde el inicio</span>
            </div>
            <div className={s.stat}><b>{series.length}</b><span>sesiones</span></div>
          </div>
          <section className={s.panel}>
            <h2>{METRICS[metric]}</h2>
            <LineChart points={points} />
          </section>
          <section className={s.panel}>
            <h2>Historial</h2>
            <table className={s.table}>
              <thead><tr><th>Día</th><th>Series</th><th>Máx. reps</th><th>Peso máx.</th><th>Volumen</th></tr></thead>
              <tbody>
                {[...series].reverse().map((r) => (
                  <tr key={r.day}>
                    <td>{shortDate(r.day)}</td><td>{r.sets}</td><td>{r.max_reps}</td>
                    <td>{r.max_weight_kg == null ? "corporal" : `${r.max_weight_kg} kg`}</td>
                    <td>{Number(r.volume_kg)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
