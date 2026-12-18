# Gym en casa

App de rutinas de gimnasio casero. Primera funcionalidad: elegir nivel (principiante, intermedio, pro) y ver sus rutinas, con cómo se hace cada ejercicio, series, repeticiones, peso y descanso.

- **Frontend:** Next.js (App Router) + React + TypeScript, pensado para Vercel.
- **Backend:** Supabase (Postgres con RLS). Las rutinas son contenido público de solo lectura y se leen directo con `supabase-js`.

## Correr en local

```bash
npm install
npm run dev
```

Abrí http://localhost:3000. Sin `.env.local` la app usa los datos de ejemplo de `src/data/routines.json`, así que funciona sin Supabase.

## Conectar Supabase

1. Creá un proyecto en Supabase.
2. Aplicá las migraciones (en orden) y los datos de ejemplo (con la CLI de Supabase: `supabase link` y `supabase db push`, después corré `supabase/seed.sql` en el SQL editor; o pegá los dos archivos en el SQL editor en ese orden).
3. Copiá `.env.example` a `.env.local` y completá `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. En Vercel, cargá las mismas dos variables en Project Settings > Environment Variables.

## Datos

- `src/data/routines.json` es la única fuente de los ejercicios y rutinas de ejemplo.
- `npm run seed:sql` regenera `supabase/seed.sql` a partir de ese JSON. El seed se puede correr más de una vez.

Tablas (`supabase/migrations/20261218000000_routines.sql`):

| Tabla | Qué guarda |
|---|---|
| `exercises` | Catálogo: nombre, grupo muscular, pasos de ejecución, unidad (`reps` o `segundos`), video opcional |
| `routines` | Rutinas con su nivel (`principiante`, `intermedio`, `pro`), descripción y orden |
| `routine_exercises` | Ejercicios de cada rutina: orden, series, repeticiones, peso en kg (`null` = peso corporal) y descanso |

Calendario y progreso (`supabase/migrations/20261218100000_calendar_progress.sql`), privados por usuario con RLS:

| Tabla / vista | Qué guarda |
|---|---|
| `workout_sessions` | Una rutina agendada para un día, con estado `pendiente`, `hecho` o `salteado` |
| `set_logs` | Cada serie hecha en una sesión: ejercicio, número de serie, repeticiones y peso |
| `exercise_progress` (vista) | Por ejercicio y día: peso máximo, máx. repeticiones, volumen y cantidad de series (solo sesiones hechas) |

El calendario y el progreso piden ingresar con email y contraseña (Supabase Auth). En Supabase, Authentication > Providers > Email tiene que estar activo; si dejás la confirmación por email prendida, hay que confirmar la cuenta antes de entrar.

## Estructura

```
src/app/page.tsx                 Selector de nivel
src/app/nivel/[level]/page.tsx   Rutinas del nivel con cada ejercicio
src/lib/routines.ts              Lectura de rutinas (Supabase o datos locales)
src/app/calendario/page.tsx      Calendario: agendar rutinas, marcar hecho/salteado, racha
src/app/sesion/[id]/page.tsx     Registrar series (reps y peso) de un entrenamiento
src/app/progreso/page.tsx        Gráfico e historial por ejercicio
src/components/                  Componentes del calendario, registro, progreso y login
src/lib/calendar.ts              Fechas del calendario y racha
src/lib/workouts.ts              Lectura y escritura de sesiones y series
src/lib/supabase/client.ts       Cliente para componentes de cliente (@supabase/ssr)
src/lib/supabase/server.ts       Cliente para el servidor con sesión por cookies (@supabase/ssr)
```
