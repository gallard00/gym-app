import { describe, expect, it } from "vitest";
import { LEVELS } from "@/lib/types";
import { LocalRoutineRepository } from "./local-repository";

describe("LocalRoutineRepository", () => {
  const repo = new LocalRoutineRepository();

  it.each(LEVELS)("devuelve rutinas ordenadas del nivel %s", async (level) => {
    const routines = await repo.getByLevel(level);
    expect(routines.length).toBeGreaterThan(0);
    expect(routines.every((r) => r.level === level)).toBe(true);
    expect(routines.map((r) => r.position)).toEqual([...routines.map((r) => r.position)].sort((a, b) => a - b));
  });

  it("adapta los ejercicios al modelo de la app", async () => {
    const [routine] = await repo.getByLevel("principiante");
    const first = routine.exercises[0];
    expect(first.position).toBe(1);
    expect(first.exercise).toMatchObject({ id: expect.any(String), muscleGroup: expect.any(String) });
    expect(["reps", "segundos"]).toContain(first.exercise.repUnit);
  });
});
