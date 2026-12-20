-- Panel de administrador: quién es admin y funciones para ver y gestionar usuarios.
-- Los datos de auth.users no se exponen a la API; solo se leen y cambian a través de estas
-- funciones (security definer), y cada una verifica primero que quien llama sea admin.

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Sin grants ni policies: la API no puede leer ni escribir esta tabla directamente.
alter table public.admins enable row level security;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

create function public.assert_admin() returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede hacer esto.' using errcode = '42501';
  end if;
end $$;

-- Lista de usuarios con su actividad en la app.
create function public.admin_list_users()
returns table (
  id uuid,
  email text,
  provider text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  banned boolean,
  is_admin boolean,
  sessions_done bigint,
  sessions_pending bigint,
  last_workout date
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
  select
    u.id,
    u.email::text,
    coalesce(u.raw_app_meta_data ->> 'provider', 'email'),
    u.created_at,
    u.last_sign_in_at,
    coalesce(u.banned_until > now(), false),
    exists (select 1 from public.admins a where a.user_id = u.id),
    (select count(*) from public.workout_sessions s where s.user_id = u.id and s.status = 'hecho'),
    (select count(*) from public.workout_sessions s where s.user_id = u.id and s.status = 'pendiente'),
    (select max(s.scheduled_date) from public.workout_sessions s where s.user_id = u.id and s.status = 'hecho')
  from auth.users u
  order by u.created_at desc;
end $$;

-- Bloquear / desbloquear. Al bloquear se cierran sus sesiones: no puede volver a entrar
-- y su acceso actual vence como mucho al expirar el token (1 hora por defecto).
create function public.admin_set_banned(target uuid, banned boolean) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.assert_admin();
  if target = auth.uid() then
    raise exception 'No podés bloquear tu propia cuenta.' using errcode = '42501';
  end if;
  update auth.users
     set banned_until = case when banned then now() + interval '100 years' else null end
   where id = target;
  if banned then
    delete from auth.sessions where user_id = target;
  end if;
end $$;

-- Dar o quitar permisos de administrador.
create function public.admin_set_admin(target uuid, make_admin boolean) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.assert_admin();
  if target = auth.uid() and not make_admin then
    raise exception 'No podés quitarte el rol de administrador a vos mismo.' using errcode = '42501';
  end if;
  if make_admin then
    insert into public.admins (user_id) values (target) on conflict do nothing;
  else
    delete from public.admins where user_id = target;
  end if;
end $$;

-- Borrar la cuenta y todos sus datos (calendario y series se borran en cascada).
create function public.admin_delete_user(target uuid) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.assert_admin();
  if target = auth.uid() then
    raise exception 'No podés borrar tu propia cuenta desde el panel.' using errcode = '42501';
  end if;
  delete from auth.users where id = target;
end $$;

-- Solo usuarios logueados pueden llamarlas (y adentro se verifica que sean admin).
revoke execute on function
  public.is_admin(), public.assert_admin(), public.admin_list_users(),
  public.admin_set_banned(uuid, boolean), public.admin_set_admin(uuid, boolean), public.admin_delete_user(uuid)
  from public, anon;
grant execute on function
  public.is_admin(), public.admin_list_users(),
  public.admin_set_banned(uuid, boolean), public.admin_set_admin(uuid, boolean), public.admin_delete_user(uuid)
  to authenticated;

-- El primer admin se agrega a mano en el SQL editor (no va en la migración):
--   insert into public.admins (user_id) select id from auth.users where email = 'tu@email.com';
