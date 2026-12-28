-- =========================================================
-- OSRS Road — Cuenta de RuneScape en el perfil
-- Ejecutar DESPUÉS de create_profiles.sql (SQL Editor de Supabase)
-- =========================================================

alter table public.profiles
  add column if not exists rsn text
    check (rsn ~ '^[A-Za-z0-9 _-]{1,12}$'),
  add column if not exists rsn_verified_at timestamptz;

-- Una cuenta de RuneScape solo puede estar verificada en un perfil
-- (en RS "_", "-" y espacio son equivalentes)
create unique index if not exists profiles_verified_rsn_key
  on public.profiles (lower(translate(rsn, '_-', '  ')))
  where rsn_verified_at is not null;

-- El usuario escribe su nombre de RS, pero no puede marcarse como verificado
grant update (rsn) on public.profiles to authenticated;

create or replace function public.reset_rsn_verification()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.rsn is distinct from old.rsn then
    new.rsn_verified_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_reset_rsn_verification on public.profiles;
create trigger profiles_reset_rsn_verification
  before update on public.profiles
  for each row execute function public.reset_rsn_verification();

-- Desafíos de verificación: sin políticas, solo los maneja el servidor
create table if not exists public.rsn_challenges (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  rsn        text not null,
  skill      text not null,
  xp         bigint not null,
  expires_at timestamptz not null
);

alter table public.rsn_challenges enable row level security;

-- La prueba más reciente gana: desverifica a quien tuviera el mismo nombre
create or replace function public.verify_rsn(target uuid, name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set rsn_verified_at = null
  where id <> target
    and lower(translate(rsn, '_-', '  ')) = lower(translate(name, '_-', '  '));

  update public.profiles set rsn_verified_at = now()
  where id = target and rsn = name;

  delete from public.rsn_challenges where user_id = target;
end;
$$;

revoke execute on function public.verify_rsn(uuid, text) from public, anon, authenticated;
grant execute on function public.verify_rsn(uuid, text) to service_role;
