-- Calendario de entrenamientos y registro de progreso.
-- Depende de 20261218000000_routines.sql (routines, exercises).

create type workout_status as enum ('pendiente', 'hecho', 'salteado');

create table workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  routine_id uuid not null references routines (id) on delete restrict,
  scheduled_date date not null,
  status workout_status not null default 'pendiente',
  completed_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  -- una misma rutina no se agenda dos veces el mismo día
  unique (user_id, routine_id, scheduled_date)
);

create index workout_sessions_user_date_idx on workout_sessions (user_id, scheduled_date);

create table set_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references workout_sessions (id) on delete cascade,
  exercise_id uuid not null references exercises (id) on delete restrict,
  set_number smallint not null check (set_number > 0),
  reps smallint not null check (reps >= 0),
  weight_kg numeric(6, 2) check (weight_kg is null or weight_kg >= 0), -- null = peso corporal
  created_at timestamptz not null default now(),
  unique (session_id, exercise_id, set_number)
);

create index set_logs_exercise_idx on set_logs (exercise_id);

-- Al marcar 'hecho' se guarda la hora; al volver atrás se borra.
create function set_completed_at() returns trigger language plpgsql as $$
begin
  if new.status = 'hecho' and (old.status is distinct from 'hecho') then
    new.completed_at := now();
  elsif new.status <> 'hecho' then
    new.completed_at := null;
  end if;
  return new;
end $$;

create trigger workout_sessions_completed_at
  before insert or update of status on workout_sessions
  for each row execute function set_completed_at();

-- Seguridad: cada usuario ve y edita solo lo suyo.
alter table workout_sessions enable row level security;
alter table set_logs enable row level security;

create policy "sesiones propias" on workout_sessions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "series de sesiones propias" on set_logs
  for all using (
    exists (select 1 from workout_sessions s where s.id = session_id and s.user_id = auth.uid())
  ) with check (
    exists (select 1 from workout_sessions s where s.id = session_id and s.user_id = auth.uid())
  );

-- Progreso por ejercicio y día: peso máximo, mejor serie y volumen total.
create view exercise_progress with (security_invoker = true) as
select
  l.exercise_id,
  e.name as exercise_name,
  s.scheduled_date as day,
  max(l.weight_kg) as max_weight_kg,
  max(l.reps) as max_reps,
  sum(l.reps * coalesce(l.weight_kg, 0)) as volume_kg,
  count(*) as sets
from set_logs l
join workout_sessions s on s.id = l.session_id
join exercises e on e.id = l.exercise_id
where s.status = 'hecho'
group by l.exercise_id, e.name, s.scheduled_date;
