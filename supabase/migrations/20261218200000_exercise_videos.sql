-- Videos demostrativos de los ejercicios.
-- exercises.video_url ya existía (vacía) desde la primera migración; acá se garantiza, se valida
-- y se cargan los videos de los ejercicios actuales. Se puede correr más de una vez.
-- Formatos que entiende la app: YouTube (watch, youtu.be, shorts), Vimeo, .mp4/.webm/.mov o .gif/.webp
-- (por ejemplo un archivo público en Supabase Storage). null = sin video: la app muestra los pasos.

alter table public.exercises add column if not exists video_url text;

alter table public.exercises drop constraint if exists exercises_video_url_https;
alter table public.exercises
  add constraint exercises_video_url_https check (video_url is null or video_url ~ '^https://[^\s]+$');

comment on column public.exercises.video_url is
  'Video demostrativo (https): YouTube, Vimeo, .mp4/.webm o .gif. null = solo texto explicativo.';

update public.exercises as e
set video_url = v.video_url
from (values
  ('sentadilla', 'https://www.youtube.com/watch?v=ZLJBfYF_oO0'),
  ('sentadilla-goblet', 'https://www.youtube.com/watch?v=6mf0oa2GGUc'),
  ('flexiones', 'https://www.youtube.com/watch?v=zF0jbubK_jU'),
  ('flexiones-rodillas', 'https://www.youtube.com/watch?v=EgIMk-PZwo0'),
  ('remo-mancuerna', 'https://www.youtube.com/watch?v=ZRSGpBUVcNw'),
  ('press-hombro', 'https://www.youtube.com/watch?v=B-aVuyhvLHU'),
  ('peso-muerto-rumano', 'https://www.youtube.com/watch?v=hQgFixeXdZo'),
  ('zancadas', 'https://www.youtube.com/watch?v=4jjs_iNn0Hk'),
  ('puente-gluteo', 'https://www.youtube.com/watch?v=KI6fjDqGZh4'),
  ('plancha', 'https://www.youtube.com/watch?v=7xu5CsUH4os'),
  ('fondos-silla', 'https://www.youtube.com/watch?v=AWz_7B1cch0'),
  ('curl-biceps', 'https://www.youtube.com/watch?v=ykJmrZ5v0Oo'),
  ('burpees', 'https://www.youtube.com/watch?v=wGvBfVeCNko'),
  ('sentadilla-bulgara', 'https://www.youtube.com/watch?v=Ozv-OPuVw6A'),
  ('dominadas', 'https://www.youtube.com/watch?v=9yVGh3XbJ34'),
  ('flexiones-declinadas', 'https://www.youtube.com/watch?v=aq2xZxfrQlM')
) as v(slug, video_url)
where e.slug = v.slug and e.video_url is distinct from v.video_url;
