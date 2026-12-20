/**
 * Encabezados de seguridad que se mandan en todas las respuestas (ver next.config.ts).
 *
 * La Content-Security-Policy le dice al navegador de dónde puede cargar cosas la app. Si
 * alguien lograra meter código en una página, el navegador no lo deja conectarse a otros
 * sitios, cargar scripts de afuera ni mostrar la app dentro de otra página.
 *
 * Se usa 'unsafe-inline' en scripts porque las páginas de rutinas se generan estáticas (no hay
 * un nonce por pedido); igual quedan bloqueados los scripts de otros dominios. Para sumar un
 * servicio nuevo (otro proveedor de video, analytics, etc.) hay que agregar su dominio acá.
 */
export type SecurityHeaderOptions = {
  /** URL del proyecto de Supabase (NEXT_PUBLIC_SUPABASE_URL). */
  supabaseUrl?: string;
  /** true en `next dev`: React necesita eval para mostrar errores. */
  dev?: boolean;
  /** true en los deploys de vista previa de Vercel, para que funcione la barra de comentarios. */
  preview?: boolean;
};

/** Origen (https://xxx.supabase.co) a partir de la URL configurada, o null si no es válida. */
export function supabaseOrigin(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

export function buildCsp({ supabaseUrl, dev = false, preview = false }: SecurityHeaderOptions = {}): string {
  const supabase = supabaseOrigin(supabaseUrl);
  const supabaseWs = supabase?.replace(/^http/, "ws");
  const toolbar = preview ? ["https://vercel.live"] : [];

  const directives: Record<string, (string | null | undefined | false)[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", dev && "'unsafe-eval'", ...toolbar],
    "style-src": ["'self'", "'unsafe-inline'", ...toolbar],
    // Miniaturas de YouTube y archivos (GIF) que se suban a Supabase Storage.
    "img-src": ["'self'", "data:", "blob:", "https://i.ytimg.com", supabase, ...toolbar, preview && "https://vercel.com"],
    "media-src": ["'self'", "blob:", supabase],
    "font-src": ["'self'", "data:", ...toolbar],
    // Solo la API de Supabase (datos y login) y, en vista previa, la barra de Vercel.
    "connect-src": ["'self'", supabase, supabaseWs, ...toolbar, preview && "wss://ws-us3.pusher.com"],
    // Videos de los ejercicios.
    "frame-src": ["https://www.youtube-nocookie.com", "https://player.vimeo.com", ...toolbar],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    // Nadie puede mostrar la app dentro de un iframe (evita clickjacking).
    "frame-ancestors": ["'none'"],
  };

  const parts = Object.entries(directives).map(
    ([name, values]) => [name, ...values.filter((v): v is string => typeof v === "string" && v.length > 0)].join(" "),
  );
  if (!dev) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function securityHeaders(options: SecurityHeaderOptions = {}): { key: string; value: string }[] {
  const headers = [
    { key: "Content-Security-Policy", value: buildCsp(options) },
    // Solo HTTPS durante 2 años, también en subdominios.
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // La app no usa cámara, micrófono ni ubicación: se apagan para cualquier script.
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
  // En desarrollo (localhost sin https) no se manda HSTS.
  return options.dev ? headers.filter((h) => h.key !== "Strict-Transport-Security") : headers;
}
