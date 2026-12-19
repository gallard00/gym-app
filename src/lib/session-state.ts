import { STATUS_LABEL, type WorkoutSession, type WorkoutStatus } from "@/lib/workouts";

/**
 * Patrón State: cada estado de un entrenamiento sabe cómo se muestra y a qué otros
 * estados puede pasar. La UI pregunta al estado en vez de repetir if (status === …).
 * "vencida" no se guarda en la base: es una sesión pendiente de un día que ya pasó.
 */

export type SessionStateKind = WorkoutStatus | "vencida";

export type SessionTransition = {
  /** Estado que se guarda al elegir esta acción. */
  to: WorkoutStatus;
  label: string;
  variant: "success" | "default";
};

export type SessionState = {
  kind: SessionStateKind;
  label: string;
  /** Texto del botón para abrir el registro de series. */
  openLabel: string;
  transitions: readonly SessionTransition[];
};

const COMPLETE: SessionTransition = { to: "hecho", label: "✓ Hecho", variant: "success" };
const SKIP: SessionTransition = { to: "salteado", label: "Saltear", variant: "default" };
const UNDO: SessionTransition = { to: "pendiente", label: "Deshacer", variant: "default" };

const STATES: Record<SessionStateKind, SessionState> = {
  pendiente: { kind: "pendiente", label: STATUS_LABEL.pendiente, openLabel: "Entrenar", transitions: [COMPLETE, SKIP] },
  vencida: { kind: "vencida", label: "Atrasado", openLabel: "Entrenar", transitions: [COMPLETE, SKIP] },
  hecho: { kind: "hecho", label: STATUS_LABEL.hecho, openLabel: "Ver series", transitions: [UNDO] },
  salteado: { kind: "salteado", label: STATUS_LABEL.salteado, openLabel: "Entrenar", transitions: [COMPLETE, UNDO] },
};

/** Estados en el orden en que se muestran en la leyenda del calendario. */
export const SESSION_STATES: readonly SessionState[] = [STATES.pendiente, STATES.hecho, STATES.salteado, STATES.vencida];

export function sessionState(session: Pick<WorkoutSession, "status" | "scheduled_date">, todayISO: string): SessionState {
  if (session.status === "pendiente" && session.scheduled_date < todayISO) return STATES.vencida;
  return STATES[session.status];
}
