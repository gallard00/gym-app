// Genera supabase/seed.sql a partir de src/data/routines.json (una sola fuente de datos).
// Uso: npm run seed:sql
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("..", import.meta.url);
const data = JSON.parse(readFileSync(new URL("src/data/routines.json", root), "utf8"));

const q = (s) => `'${String(s).replaceAll("'", "''")}'`;
const arr = (xs) => `array[${xs.map(q).join(", ")}]::text[]`;
const num = (n) => (n === null ? "null" : String(n));
const opt = (s) => (s ? q(s) : "null");

let sql = "-- Generado por scripts/generate-seed.mjs. No editar a mano.\n\n";

sql += "insert into public.exercises (slug, name, muscle_group, rep_unit, steps, video_url) values\n";
sql += data.exercises
  .map((e) => `  (${q(e.slug)}, ${q(e.name)}, ${q(e.muscle_group)}, ${q(e.rep_unit)}, ${arr(e.steps)}, ${opt(e.video_url)})`)
  .join(",\n");
sql += "\non conflict (slug) do update set name = excluded.name, muscle_group = excluded.muscle_group, rep_unit = excluded.rep_unit, steps = excluded.steps, video_url = excluded.video_url;\n\n";

sql += "insert into public.routines (slug, name, level, description, position) values\n";
sql += data.routines
  .map((r) => `  (${q(r.slug)}, ${q(r.name)}, ${q(r.level)}, ${q(r.description)}, ${r.position})`)
  .join(",\n");
sql += "\non conflict (slug) do update set name = excluded.name, level = excluded.level, description = excluded.description, position = excluded.position;\n\n";

sql += "delete from public.routine_exercises where routine_id in (select id from public.routines where slug in (" +
  data.routines.map((r) => q(r.slug)).join(", ") + "));\n\n";

sql += "insert into public.routine_exercises (routine_id, exercise_id, position, sets, reps, weight_kg, rest_seconds)\n";
sql += "select r.id, e.id, v.position, v.sets, v.reps, v.weight_kg, v.rest_seconds\nfrom (values\n";
sql += data.routines
  .flatMap((r) =>
    r.exercises.map(
      (x, i) =>
        `  (${q(r.slug)}, ${q(x.exercise)}, ${i + 1}, ${x.sets}, ${x.reps}, ${num(x.weight_kg)}::numeric, ${x.rest_seconds})`,
    ),
  )
  .join(",\n");
sql += "\n) as v(routine_slug, exercise_slug, position, sets, reps, weight_kg, rest_seconds)\n";
sql += "join public.routines r on r.slug = v.routine_slug\njoin public.exercises e on e.slug = v.exercise_slug;\n";

writeFileSync(new URL("supabase/seed.sql", root), sql);
console.log("supabase/seed.sql generado");
