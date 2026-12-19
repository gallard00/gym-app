import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/server";
import type { Level, Routine } from "@/lib/types";
import { LocalRoutineRepository } from "./local-repository";
import type { RoutineRepository } from "./repository";
import { SupabaseRoutineRepository } from "./supabase-repository";

export type { RoutineRepository } from "./repository";

/**
 * Factory Method: único lugar que decide qué implementación usar.
 * Si Supabase no está configurado (.env.local vacío) se usan los datos de ejemplo locales.
 */
export function createRoutineRepository(): RoutineRepository {
  return isSupabaseConfigured() ? new SupabaseRoutineRepository(createPublicClient()) : new LocalRoutineRepository();
}

/** Atajo para las páginas: rutinas de un nivel con sus ejercicios en orden. */
export function getRoutinesByLevel(level: Level): Promise<Routine[]> {
  return createRoutineRepository().getByLevel(level);
}
