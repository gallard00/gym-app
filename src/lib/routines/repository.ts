import type { Level, Routine } from "@/lib/types";

/**
 * Patrón Repository + principio "programá a una interfaz, no a una implementación".
 * Las páginas piden rutinas sin saber de dónde salen (Supabase o los datos de ejemplo locales).
 */
export interface RoutineRepository {
  /** Rutinas de un nivel, ordenadas, con sus ejercicios en orden. */
  getByLevel(level: Level): Promise<Routine[]>;
}
