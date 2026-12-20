import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-redirect";

const origin = "https://gym.example.com";

describe("safeNext", () => {
  it("acepta rutas internas", () => {
    expect(safeNext("/calendario", origin)).toBe("/calendario");
    expect(safeNext("/sesion/abc?x=1#y", origin)).toBe("/sesion/abc?x=1#y");
  });

  it("usa la ruta por defecto si no hay nada", () => {
    expect(safeNext(null, origin)).toBe("/calendario");
    expect(safeNext("", origin)).toBe("/calendario");
  });

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "/\\/evil.com",
    "\\\\evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "javascript:alert(1)",
    "evil.com",
  ])("rechaza %j", (value) => {
    const result = safeNext(value, origin);
    expect(result).toBe("/calendario");
    expect(new URL(result, origin).origin).toBe(origin);
  });
});
