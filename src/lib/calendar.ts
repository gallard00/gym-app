// Utilidades de fechas sin dependencias. Las fechas de calendario se manejan
// como texto 'YYYY-MM-DD' en la zona horaria local, igual que la columna date.

export type DayCell = { date: string; inMonth: boolean };

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function today(): string {
  return toISODate(new Date());
}

/** Grilla de semanas (lunes a domingo) que cubre el mes. month: 0-11. */
export function monthGrid(year: number, month: number): DayCell[][] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // lunes = 0
  const start = new Date(year, month, 1 - offset);
  const weeks: DayCell[][] = [];
  const cursor = new Date(start);
  do {
    const week: DayCell[] = [];
    for (let i = 0; i < 7; i++) {
      week.push({ date: toISODate(cursor), inMonth: cursor.getMonth() === month });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  } while (cursor.getMonth() === month);
  return weeks;
}

export function monthLabel(year: number, month: number): string {
  const s = new Date(year, month, 1).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Días consecutivos con al menos una sesión hecha, contando hacia atrás desde hoy
 *  (si hoy todavía no entrenaste, la racha empieza a contar desde ayer). */
export function currentStreak(doneDates: Iterable<string>, from: string = today()): number {
  const set = new Set(doneDates);
  const d = parseISODate(from);
  if (!set.has(from)) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (set.has(toISODate(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
