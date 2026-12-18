-- Permisos de tabla para la API (PostgREST). En este proyecto los roles anon y authenticated
-- no reciben SELECT/INSERT/... por defecto, así que sin esto toda consulta da
-- "permission denied" aunque RLS lo permita. RLS sigue decidiendo qué filas se ven.

-- Rutinas: contenido público de solo lectura.
grant select on public.exercises, public.routines, public.routine_exercises to anon, authenticated;

-- Calendario y progreso: solo usuarios logueados, y RLS limita a sus propias filas.
grant select, insert, update, delete on public.workout_sessions, public.set_logs to authenticated;
grant select on public.exercise_progress to authenticated;
