-- =========================================================
-- OSRS Road — Nombre de la cuenta y verificaciones guardadas
-- Ejecutar DESPUÉS de add_rsn_to_profiles.sql (SQL Editor de Supabase)
-- =========================================================

-- En RS "_", "-" y espacio son equivalentes, y no importan las mayúsculas
create or replace function public.rsn_key(name text)
returns text
language sql
immutable
set search_path = ''
as $$ select lower(translate(name, '_-', '  ')) $$;

-- Cada nombre de RS verificado queda guardado, con un solo dueño
create table if not exists public.rsn_verifications (
  rsn_key     text primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  rsn         text not null,
  verified_at timestamptz not null default now()
);

alter table public.rsn_verifications enable row level security;

-- Las verificaciones que ya estaban activas
insert into public.rsn_verifications (rsn_key, user_id, rsn, verified_at)
select public.rsn_key(rsn), id, rsn, rsn_verified_at
from public.profiles
where rsn is not null and rsn_verified_at is not null
on conflict (rsn_key) do nothing;

alter table public.profiles add column if not exists display_name text;

drop trigger if exists profiles_reset_rsn_verification on public.profiles;
drop function if exists public.reset_rsn_verification();
drop index if exists public.profiles_verified_rsn_key;

-- rsn_verified_at y display_name se calculan solos.
-- Nombre: el RS actual si está verificado; si no, el último verificado;
-- si no hay ninguno, el username automático.
create or replace function public.apply_rsn_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.rsn_verified_at := (
    select v.verified_at from public.rsn_verifications v
    where v.user_id = new.id and v.rsn_key = public.rsn_key(new.rsn)
  );
  new.display_name := coalesce(
    case when new.rsn_verified_at is not null then new.rsn end,
    (select v.rsn from public.rsn_verifications v
     where v.user_id = new.id order by v.verified_at desc limit 1),
    new.username
  );
  return new;
end;
$$;

drop trigger if exists profiles_apply_rsn_verification on public.profiles;
create trigger profiles_apply_rsn_verification
  before insert or update on public.profiles
  for each row execute function public.apply_rsn_verification();

-- La prueba más reciente gana: el nombre pasa al nuevo dueño
create or replace function public.verify_rsn(target uuid, name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous uuid;
begin
  select user_id into previous from public.rsn_verifications
  where rsn_key = public.rsn_key(name);

  insert into public.rsn_verifications (rsn_key, user_id, rsn)
  values (public.rsn_key(name), target, name)
  on conflict (rsn_key) do update
    set user_id = target, rsn = name, verified_at = now();

  -- Recalcula ambos perfiles
  update public.profiles set rsn = rsn where id in (target, previous);
  delete from public.rsn_challenges where user_id = target;
end;
$$;

revoke execute on function public.verify_rsn(uuid, text) from public, anon, authenticated;
grant execute on function public.verify_rsn(uuid, text) to service_role;

-- El username ya no se edita: así nadie se pone el nombre de otro jugador
revoke update (username) on public.profiles from authenticated;

-- Rellena display_name en los perfiles existentes
update public.profiles set rsn = rsn;
