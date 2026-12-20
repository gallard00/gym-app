/**
 * Después del login se vuelve a la pantalla desde la que se entró (?next=/calendario).
 * Solo se aceptan rutas de esta misma app: sin esto, un link armado como
 * /auth/callback?next=//sitio-falso.com (o /\sitio-falso.com, que el navegador lee igual)
 * mandaría a la persona, ya logueada, a otra página que se haga pasar por la app.
 */
export function safeNext(value: string | null | undefined, origin: string, fallback = "/calendario"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  // Barras invertidas y caracteres de control: los navegadores los "corrigen" y pueden saltar a otro dominio.
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return fallback;
  try {
    const target = new URL(value, origin);
    if (target.origin !== new URL(origin).origin) return fallback;
    return target.pathname + target.search + target.hash;
  } catch {
    return fallback;
  }
}
