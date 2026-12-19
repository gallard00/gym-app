import { describe, expect, it } from "vitest";
import { currentStreak, monthGrid } from "./calendar";

describe("calendar", () => {
  it("la grilla empieza en lunes y cubre el mes", () => {
    const weeks = monthGrid(2026, 11); // diciembre 2026
    expect(weeks[0][0].date).toBe("2026-11-30");
    expect(weeks.flat().filter((d) => d.inMonth)).toHaveLength(31);
  });

  it("la racha cuenta desde ayer si hoy no entrenaste", () => {
    expect(currentStreak(["2026-12-17", "2026-12-18"], "2026-12-19")).toBe(2);
    expect(currentStreak(["2026-12-17", "2026-12-18", "2026-12-19"], "2026-12-19")).toBe(3);
    expect(currentStreak(["2026-12-16"], "2026-12-19")).toBe(0);
  });
});
