import { describe, expect, it } from "vitest";
import { SESSION_STATES, sessionState } from "./session-state";

const TODAY = "2026-12-19";
const targets = (status: Parameters<typeof sessionState>[0]["status"], date = TODAY) =>
  sessionState({ status, scheduled_date: date }, TODAY).transitions.map((t) => t.to);

describe("sessionState", () => {
  it("una sesión pendiente de un día pasado está atrasada", () => {
    expect(sessionState({ status: "pendiente", scheduled_date: "2026-12-18" }, TODAY).kind).toBe("vencida");
    expect(sessionState({ status: "pendiente", scheduled_date: TODAY }, TODAY).kind).toBe("pendiente");
  });

  it("ofrece las mismas acciones que antes del refactor", () => {
    expect(targets("pendiente")).toEqual(["hecho", "salteado"]);
    expect(targets("pendiente", "2026-12-01")).toEqual(["hecho", "salteado"]);
    expect(targets("hecho")).toEqual(["pendiente"]);
    expect(targets("salteado")).toEqual(["hecho", "pendiente"]);
  });

  it("solo una sesión hecha muestra 'Ver series'", () => {
    expect(sessionState({ status: "hecho", scheduled_date: TODAY }, TODAY).openLabel).toBe("Ver series");
    expect(sessionState({ status: "salteado", scheduled_date: TODAY }, TODAY).openLabel).toBe("Entrenar");
  });

  it("la leyenda tiene los cuatro estados", () => {
    expect(SESSION_STATES.map((s) => s.label)).toEqual(["Por hacer", "Hecho", "Salteado", "Atrasado"]);
  });
});
