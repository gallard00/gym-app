/** Mensajes conocidos de Supabase traducidos a algo claro para la persona. */
const KNOWN: [RegExp, string][] = [
  [/invalid login credentials/i, "Email o contraseña incorrectos."],
  [/email not confirmed/i, "Confirmá tu email antes de ingresar (revisá tu casilla)."],
  [/user already registered/i, "Ya existe una cuenta con ese email. Probá ingresar."],
  [/password should be at least/i, "La contraseña tiene que tener al menos 6 caracteres."],
  [/duplicate key/i, "Esa rutina ya está agendada ese día."],
  [/failed to fetch|network/i, "No hay conexión. Revisá internet y probá de nuevo."],
  [/JWT|not authenticated/i, "Tu sesión venció. Volvé a ingresar."],
];

/** Convierte cualquier error (Error, PostgrestError, AuthError, string) en un mensaje legible. */
export function toErrorMessage(error: unknown, fallback = "Algo salió mal. Probá de nuevo."): string {
  const raw =
    typeof error === "string"
      ? error
      : error && typeof error === "object" && "message" in error && typeof error.message === "string"
        ? error.message
        : "";
  if (!raw) return fallback;
  return KNOWN.find(([re]) => re.test(raw))?.[1] ?? raw;
}
