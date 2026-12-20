-- Refuerzo de seguridad (revisión del 2026-12-20). Se puede correr más de una vez.

-- 1) La función del trigger tenía search_path variable (aviso del linter de Supabase):
--    se fija vacío y se nombran las cosas con su esquema.
create or replace function public.set_completed_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status = 'hecho' and (old.status is distinct from 'hecho') then
    new.completed_at := now();
  elsif new.status <> 'hecho' then
    new.completed_at := null;
  end if;
  return new;
end $$;

-- Es solo para el trigger: nadie tiene que poder llamarla por la API.
revoke execute on function public.set_completed_at() from public, anon, authenticated;

-- 2) Permisos que la API nunca usa. TRUNCATE en particular vacía una tabla entera sin pasar
--    por RLS; aunque la API no lo expone, se quita para que no dependa de eso.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
-- El visitante sin cuenta no tiene nada que hacer con los datos privados ni con los admins.
revoke all on public.workout_sessions, public.set_logs, public.exercise_progress, public.admins from anon;
revoke all on public.admins from authenticated;

-- Lo mismo para las tablas que se creen de ahora en más.
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon;

-- 3) Límites a lo que cada usuario puede guardar, para que nadie llene la base con basura
--    (notas gigantes, fechas absurdas, miles de series o pesos imposibles).
alter table public.workout_sessions drop constraint if exists workout_sessions_notes_len;
alter table public.workout_sessions
  add constraint workout_sessions_notes_len check (notes is null or char_length(notes) <= 2000);

alter table public.workout_sessions drop constraint if exists workout_sessions_date_range;
alter table public.workout_sessions
  add constraint workout_sessions_date_range check (scheduled_date between date '2000-01-01' and date '2100-12-31');

alter table public.set_logs drop constraint if exists set_logs_limits;
alter table public.set_logs
  add constraint set_logs_limits check (set_number <= 50 and reps <= 1000 and (weight_kg is null or weight_kg <= 1000));

-- 4) El usuario no puede pasar su sesión (ni sus series) a nombre de otra persona.
--    La policy ya lo impide con WITH CHECK; esto lo deja escrito en la tabla también.
create or replace function public.keep_session_owner() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'No se puede cambiar el dueño de una sesión.' using errcode = '42501';
  end if;
  return new;
end $$;
revoke execute on function public.keep_session_owner() from public, anon, authenticated;

drop trigger if exists workout_sessions_keep_owner on public.workout_sessions;
create trigger workout_sessions_keep_owner
  before update of user_id on public.workout_sessions
  for each row execute function public.keep_session_owner();
