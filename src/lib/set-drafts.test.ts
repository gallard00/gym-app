import { describe, expect, it } from "vitest";
import type { PlannedExercise } from "@/lib/workouts";
import { initialDrafts, parseDraft, setKey } from "./set-drafts";

describe("parseDraft", () => {
  it("acepta coma decimal y peso vacío como corporal", () => {
    expect(parseDraft({ reps: "10", weight: "22,5" })).toEqual({ ok: true, reps: 10, weight: 22.5 });
    expect(parseDraft({ reps: "12", weight: " " })).toEqual({ ok: true, reps: 12, weight: null });
  });
  it("rechaza valores inválidos", () => {
    expect(parseDraft({ reps: "", weight: "" }).ok).toBe(false);
    expect(parseDraft({ reps: "-1", weight: "" }).ok).toBe(false);
    expect(parseDraft({ reps: "8", weight: "abc" }).ok).toBe(false);
  });
});

describe("initialDrafts", () => {
  const plan: PlannedExercise[] = [
    { position: 1, sets: 2, reps: 10, weight_kg: 20, exercise: { id: "e1", name: "X", rep_unit: "reps", steps: [], video_url: null } },
  ];
  it("usa lo guardado si existe y lo planificado si no", () => {
    const { drafts, states } = initialDrafts(plan, [{ id: "l", exercise_id: "e1", set_number: 2, reps: 8, weight_kg: null }]);
    expect(drafts[setKey("e1", 1)]).toEqual({ reps: "10", weight: "20" });
    expect(drafts[setKey("e1", 2)]).toEqual({ reps: "8", weight: "" });
    expect(states).toEqual({ "e1:1": "idle", "e1:2": "saved" });
  });
});
