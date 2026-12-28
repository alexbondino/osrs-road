-- =========================================================
-- OSRS Road — Perfiles y nombres de usuario
-- Pega esto en el SQL Editor de Supabase y ejecuta
-- =========================================================

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  created_at timestamptz not null default now()
);

-- Único sin distinguir mayúsculas: "Zezima" y "zezima" son el mismo nombre
create unique index if not exists profiles_username_key
  on public.profiles (lower(username));

alter table public.profiles enable row level security;

drop policy if exists "read_profiles" on public.profiles;
create policy "read_profiles" on public.profiles
  for select using (true);

drop policy if exists "update_own_profile" on public.profiles;
create policy "update_own_profile" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Desde el sitio solo se puede cambiar el nombre
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (username) on public.profiles to authenticated;

-- Crea el perfil con un nombre al azar, reintentando si ya existe
create or replace function public.create_profile(user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  adjectives text[] := array['Brave','Swift','Lucky','Sneaky','Mighty','Ancient',
    'Golden','Iron','Rune','Dragon','Mystic','Grim','Jolly','Fierce','Silent'];
  nouns text[] := array['Goblin','Wizard','Slayer','Ranger','Knight','Miner',
    'Fisher','Gnome','Dwarf','Imp','Druid','Archer','Smith','Cow','Chicken'];
begin
  loop
    begin
      insert into public.profiles (id, username)
      values (
        user_id,
        adjectives[1 + floor(random() * array_length(adjectives, 1))::int]
          || nouns[1 + floor(random() * array_length(nouns, 1))::int]
          || (1000 + floor(random() * 9000))::int
      )
      on conflict (id) do nothing;
      return;
    exception when unique_violation then
      -- nombre repetido: se sortea otro
    end;
  end loop;
end;
$$;

revoke execute on function public.create_profile(uuid) from public, anon, authenticated;

-- Usuarios nuevos
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.create_profile(new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Usuarios que ya existían
do $$
declare
  u record;
begin
  for u in select id from auth.users loop
    perform public.create_profile(u.id);
  end loop;
end;
$$;
