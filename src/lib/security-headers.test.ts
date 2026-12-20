import { describe, expect, it } from "vitest";
import { buildCsp, securityHeaders, supabaseOrigin } from "./security-headers";

const supabaseUrl = "https://abc.supabase.co";

function directive(csp: string, name: string): string[] {
  const part = csp.split("; ").find((p) => p.startsWith(`${name} `)) ?? "";
  return part.split(" ").slice(1);
}

describe("buildCsp", () => {
  it("permite la API de Supabase (https y websockets) y nada más afuera", () => {
    const connect = directive(buildCsp({ supabaseUrl }), "connect-src");
    expect(connect).toEqual(["'self'", "https://abc.supabase.co", "wss://abc.supabase.co"]);
  });

  it("solo deja embeber los reproductores de video", () => {
    expect(directive(buildCsp({ supabaseUrl }), "frame-src")).toEqual([
      "https://www.youtube-nocookie.com",
      "https://player.vimeo.com",
    ]);
  });

  it("bloquea iframes de otros sitios, plugins y cambios de <base>", () => {
    const csp = buildCsp({ supabaseUrl });
    expect(directive(csp, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(csp, "object-src")).toEqual(["'none'"]);
    expect(directive(csp, "base-uri")).toEqual(["'self'"]);
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("no usa eval en producción", () => {
    expect(buildCsp({ supabaseUrl })).not.toContain("unsafe-eval");
    expect(buildCsp({ supabaseUrl, dev: true })).toContain("unsafe-eval");
  });

  it("suma la barra de Vercel solo en vista previa", () => {
    expect(buildCsp({ supabaseUrl })).not.toContain("vercel.live");
    expect(directive(buildCsp({ supabaseUrl, preview: true }), "script-src")).toContain("https://vercel.live");
  });

  it("funciona sin Supabase configurado", () => {
    expect(directive(buildCsp(), "connect-src")).toEqual(["'self'"]);
  });
});

describe("supabaseOrigin", () => {
  it("se queda solo con el origen", () => {
    expect(supabaseOrigin("https://abc.supabase.co/rest/v1")).toBe("https://abc.supabase.co");
    expect(supabaseOrigin("no es url")).toBeNull();
    expect(supabaseOrigin("javascript:alert(1)")).toBeNull();
  });
});

describe("securityHeaders", () => {
  it("incluye HSTS en producción y no en desarrollo", () => {
    const keys = (dev: boolean) => securityHeaders({ supabaseUrl, dev }).map((h) => h.key);
    expect(keys(false)).toContain("Strict-Transport-Security");
    expect(keys(true)).not.toContain("Strict-Transport-Security");
    expect(keys(false)).toEqual(expect.arrayContaining(["X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy"]));
  });
});
