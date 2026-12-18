-- Rutinas por nivel: catálogo de ejercicios, rutinas y ejercicios de cada rutina.
-- Es contenido público de solo lectura; los datos de cada usuario (sesiones, progreso) van en otras tablas.

create type public.training_level as enum ('principiante', 'intermedio', 'pro');

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  muscle_group text not null,
  steps text[] not null default '{}',     -- pasos de ejecución, en orden
  rep_unit text not null default 'reps' check (rep_unit in ('reps', 'segundos')), -- plancha y otros isométricos: segundos
  video_url text,                         -- opcional, para sumar un video o GIF más adelante
  created_at timestamptz not null default now()
);

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  level public.training_level not null,
  description text not null default '',
  position int not null default 1,        -- orden dentro del nivel
  created_at timestamptz not null default now()
);

create index routines_level_idx on public.routines (level, position);

create table public.routine_exercises (
  routine_id uuid not null references public.routines (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  position int not null,
  sets int not null check (sets > 0),
  reps int not null check (reps > 0),     -- se lee según exercises.rep_unit
  weight_kg numeric(5, 2) check (weight_kg is null or weight_kg >= 0), -- null = peso corporal
  rest_seconds int not null default 60 check (rest_seconds >= 0),
  primary key (routine_id, position)
);

create index routine_exercises_exercise_idx on public.routine_exercises (exercise_id);

-- Lectura pública (anon y usuarios logueados); nadie escribe desde el cliente.
alter table public.exercises enable row level security;
alter table public.routines enable row level security;
alter table public.routine_exercises enable row level security;

create policy "exercises son públicos" on public.exercises for select to anon, authenticated using (true);
create policy "routines son públicas" on public.routines for select to anon, authenticated using (true);
create policy "routine_exercises son públicos" on public.routine_exercises for select to anon, authenticated using (true);
