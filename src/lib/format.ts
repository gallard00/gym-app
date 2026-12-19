import { parseISODate } from "@/lib/calendar";
import type { RepUnit } from "@/lib/types";

export function formatWeight(kg: number | null): string {
  return kg === null ? "Corporal" : `${kg} kg`;
}

export function repUnitLabel(unit: RepUnit, short = false): string {
  if (unit === "segundos") return short ? "seg" : "Segundos";
  return short ? "reps" : "Reps";
}

export function formatRest(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m}:${String(s).padStart(2, "0")} min` : `${m} min`;
}

/** "viernes, 19 de diciembre" a partir de 'YYYY-MM-DD'. */
export function formatLongDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
}

/** "19 dic" a partir de 'YYYY-MM-DD'. */
export function formatShortDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}
