import { describe, expect, it } from "vitest";
import type { ProgressPoint } from "@/lib/workouts";
import { getMetric, listExercises, summarize, toChartPoints } from "./progress";

const row = (day: string, p: Partial<ProgressPoint> = {}): ProgressPoint => ({
  exercise_id: "sentadilla",
  exercise_name: "Sentadilla",
  day,
  max_weight_kg: 20,
  max_reps: 10,
  volume_kg: 600,
  sets: 3,
  ...p,
});

describe("métricas de progreso", () => {
  it("cada estrategia mide su dato; peso corporal cuenta como 0", () => {
    const r = row("2026-12-01", { max_weight_kg: null });
    expect(getMetric("max_weight_kg").measure(r)).toBe(0);
    expect(getMetric("volume_kg").measure(r)).toBe(600);
    expect(getMetric("max_reps").measure(r)).toBe(10);
  });

  it("resume última marca, mejor marca y diferencia", () => {
    const pts = toChartPoints([row("2026-12-01", { max_weight_kg: 20 }), row("2026-12-05", { max_weight_kg: 32.5 }), row("2026-12-09", { max_weight_kg: 30 })], getMetric("max_weight_kg"));
    expect(summarize(pts)).toEqual({ last: 30, best: 32.5, delta: 10 });
    expect(summarize([])).toEqual({ last: null, best: 0, delta: null });
  });

  it("lista ejercicios sin repetir y ordenados", () => {
    const rows = [row("1"), row("2", { exercise_id: "b", exercise_name: "Bíceps" }), row("3")];
    expect(listExercises(rows)).toEqual([["b", "Bíceps"], ["sentadilla", "Sentadilla"]]);
  });
});
