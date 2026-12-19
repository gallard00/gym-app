# Gym en casa

App de rutinas de gimnasio casero. Primera funcionalidad: elegir nivel (principiante, intermedio, pro) y ver sus rutinas, con cómo se hace cada ejercicio, series, repeticiones, peso y descanso.

- **Frontend:** Next.js (App Router) + React + TypeScript, pensado para Vercel.
- **Backend:** Supabase (Postgres con RLS). Las rutinas son contenido público de solo lectura y se leen directo con `supabase-js`.

## Correr en local

```bash
npm install
npm run dev
npm test        # tests de la lógica (vitest)
```

Abrí http://localhost:3000. Sin `.env.local` la app usa los datos de ejemplo de `src/data/routines.json`, así que funciona sin Supabase.

## Conectar Supabase

1. Creá un proyecto en Supabase.
2. Aplicá las migraciones (en orden) y los datos de ejemplo (con la CLI de Supabase: `supabase link` y `supabase db push`, después corré `supabase/seed.sql` en el SQL editor; o pegá los dos archivos en el SQL editor en ese orden).
3. Copiá `.env.example` a `.env.local` y completá `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o la anon key legacy en `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
4. En Vercel, cargá las mismas dos variables en Project Settings > Environment Variables.

## Datos

- `src/data/routines.json` es la única fuente de los ejercicios y rutinas de ejemplo.
- `npm run seed:sql` regenera `supabase/seed.sql` a partir de ese JSON. El seed se puede correr más de una vez.

Tablas (`supabase/migrations/20261218000000_routines.sql`):

| Tabla | Qué guarda |
|---|---|
| `exercises` | Catálogo: nombre, grupo muscular, pasos de ejecución, unidad (`reps` o `segundos`) y `video_url` |
| `routines` | Rutinas con su nivel (`principiante`, `intermedio`, `pro`), descripción y orden |
| `routine_exercises` | Ejercicios de cada rutina: orden, series, repeticiones, peso en kg (`null` = peso corporal) y descanso |

Calendario y progreso (`supabase/migrations/20261218100000_calendar_progress.sql`), privados por usuario con RLS:

| Tabla / vista | Qué guarda |
|---|---|
| `workout_sessions` | Una rutina agendada para un día, con estado `pendiente`, `hecho` o `salteado` |
| `set_logs` | Cada serie hecha en una sesión: ejercicio, número de serie, repeticiones y peso |
| `exercise_progress` (vista) | Por ejercicio y día: peso máximo, máx. repeticiones, volumen y cantidad de series (solo sesiones hechas) |

El calendario y el progreso piden ingresar con email y contraseña (Supabase Auth). En Supabase, Authentication > Providers > Email tiene que estar activo; si dejás la confirmación por email prendida, hay que confirmar la cuenta antes de entrar.

## Login con Google

El login ofrece "Continuar con Google" (Supabase Auth, OAuth) además de email y contraseña. La vuelta de Google pasa por `src/app/auth/callback/route.ts`, que guarda la sesión en cookies y vuelve a la pantalla de origen. Para que funcione:

1. En Google Cloud Console, creá un cliente OAuth (tipo Aplicación web) con el URI de redirección autorizado `https://<tu-proyecto>.supabase.co/auth/v1/callback`.
2. En Supabase, Authentication > Sign In / Providers > Google: activalo y pegá el Client ID y el Client Secret.
3. En Supabase, Authentication > URL Configuration: Site URL con tu dominio de Vercel y, en Redirect URLs, `https://<tu-dominio>/auth/callback` (y `http://localhost:3000/auth/callback` para desarrollo).

## Panel de administrador

`/admin` muestra a los administradores todos los usuarios registrados (email, cómo ingresan, fecha de registro y último ingreso, entrenamientos hechos y pendientes) y permite bloquear o desbloquear, borrar la cuenta (con su calendario y series) y dar o quitar el rol de admin. El link "Admin" aparece junto a "Salir" solo para administradores.

Todo pasa por funciones de Postgres (`supabase/migrations/20261219200000_admin.sql`) que verifican que quien llama esté en la tabla `admins`; la API no puede leer `auth.users` ni la tabla `admins` directamente, así que no hace falta la service role key en Vercel. Bloquear cierra las sesiones del usuario; el acceso que ya tenía vence cuando expira su token (1 hora por defecto).

El primer admin se agrega a mano en el SQL editor de Supabase:

```sql
insert into public.admins (user_id) select id from auth.users where email = 'tu@email.com';
```

## Permisos de la API

`20261218210000_api_grants.sql` da los permisos de tabla que necesita la API de Supabase: lectura pública de rutinas y lectura/escritura del calendario para usuarios logueados (RLS sigue limitando a las filas propias). Sin esta migración las consultas fallan con `permission denied`.

## Videos de los ejercicios

`exercises.video_url` acepta una URL `https` de YouTube (`watch`, `youtu.be`, `shorts`), Vimeo, un video `.mp4`/`.webm` o un `.gif`/`.webp` (por ejemplo un archivo público de Supabase Storage). Para cambiar un video, editá `video_url` en `src/data/routines.json`, corré `npm run seed:sql` y aplicá el seed, o actualizá la fila directo en Supabase.

YouTube y Vimeo se muestran como una miniatura liviana: el reproductor recién se carga al tocar ▶. Si el ejercicio no tiene video o la URL no es válida, se muestra un aviso y los pasos escritos quedan abiertos. La migración `20261218200000_exercise_videos.sql` valida que la URL sea `https` y carga los videos actuales.

## Estructura

```
src/app/page.tsx                 Selector de nivel
src/app/nivel/[level]/page.tsx   Rutinas del nivel con cada ejercicio
src/lib/routines/                Repositorio de rutinas: Supabase o datos locales
src/app/calendario/page.tsx      Calendario: agendar rutinas, marcar hecho/salteado, racha
src/app/sesion/[id]/page.tsx     Registrar series (reps y peso) de un entrenamiento
src/app/progreso/page.tsx        Gráfico e historial por ejercicio
src/app/admin/page.tsx           Panel de administrador de usuarios
src/components/ExerciseCard.tsx  Tarjeta de ejercicio: video, series/reps/peso/descanso y pasos
src/components/ExerciseVideo.tsx Video con carga diferida y fallback a texto
src/components/ui/               Piezas reutilizables: carga, error, vacío, encabezado, stats, íconos
src/components/                  Calendario, registro de series, progreso, login y navegación
src/lib/video.ts                 Interpreta video_url (YouTube, Vimeo, archivo, GIF)
src/lib/errors.ts                Mensajes de error claros en español
src/lib/calendar.ts              Fechas del calendario y racha
src/lib/workouts.ts              Lectura y escritura de sesiones y series
src/lib/session-state.ts         Estados de un entrenamiento y sus transiciones
src/lib/set-drafts.ts            Validación y borradores del registro de series
src/lib/progress.ts              Métricas de progreso y resumen
src/lib/format.ts                Formatos de peso, descanso y fechas
src/lib/supabase/client.ts       Cliente para componentes de cliente (@supabase/ssr)
src/lib/supabase/server.ts       Cliente para el servidor (con cookies o público sin sesión)
src/lib/supabase/env.ts          Variables de Supabase y si están configuradas
src/lib/supabase/database.types.ts  Tipos generados del esquema de Supabase
```

## Patrones de diseño

Se usan donde resuelven un problema concreto, siguiendo *Sumérgete en los patrones de diseño* (Shvets):

- **Repository + Factory Method** (`src/lib/routines/`): `RoutineRepository` es la interfaz; `SupabaseRoutineRepository` y `LocalRoutineRepository` la implementan, y `createRoutineRepository()` elige según haya Supabase configurado. Las páginas no saben de dónde salen los datos.
- **Adapter** (`src/lib/routines/mappers.ts`): convierte filas de Postgres y el JSON local al modelo de la app (`types.ts`).
- **State** (`src/lib/session-state.ts`): cada estado (por hacer, hecho, salteado, atrasado) define su etiqueta y a qué estados puede pasar. El calendario arma los botones a partir de eso.
- **Strategy** (`src/lib/progress.ts`): cada métrica de progreso es un objeto con su forma de medir. Agregar una métrica es sumar una entrada.
- **Cadena de responsabilidad / abierto-cerrado** (`src/lib/video.ts`): cada proveedor de video decide si la URL es suya. Sumar un proveedor no toca los demás.
- **Responsabilidad única**: la lógica pura (series, métricas, estados, fechas) vive en `src/lib/` con tests, y los componentes solo muestran y llaman.

Se dejaron afuera a propósito Singleton (el cliente de Supabase ya lo reutiliza `@supabase/ssr`), Observer (React ya resuelve el estado de la UI) y Builder/Visitor (no hay objetos complejos que lo justifiquen).
