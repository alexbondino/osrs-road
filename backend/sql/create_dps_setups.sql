-- =========================================================
-- OSRS Road — Setups guardados de la DPS Calculator
-- Pega esto en el SQL Editor de Supabase y ejecuta
-- (requiere roadmaps_table.sql, por la función set_updated_at)
-- =========================================================

create table if not exists public.dps_setups (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null default 'My Setup' check (char_length(name) <= 80),
  thumbnail_url text,
  data          jsonb not null,
  is_public     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists idx_dps_setups_user_id on public.dps_setups (user_id);

create table if not exists public.dps_setup_follows (
  user_id    uuid not null references auth.users(id)       on delete cascade,
  setup_id   uuid not null references public.dps_setups(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, setup_id)
);

create table if not exists public.dps_setup_ratings (
  user_id    uuid not null references auth.users(id)       on delete cascade,
  setup_id   uuid not null references public.dps_setups(id) on delete cascade,
  value      smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (user_id, setup_id)
);

create index if not exists idx_dps_setup_ratings_setup_id
  on public.dps_setup_ratings (setup_id);

drop trigger if exists dps_setups_set_updated_at on public.dps_setups;
create trigger dps_setups_set_updated_at
  before update on public.dps_setups
  for each row execute function public.set_updated_at();

alter table public.dps_setups        enable row level security;
alter table public.dps_setup_follows enable row level security;
alter table public.dps_setup_ratings enable row level security;

-- Se listan los públicos, los propios y los que ya sigues
drop policy if exists "read_setups_visible" on public.dps_setups;
create policy "read_setups_visible" on public.dps_setups
  for select
  using (
    is_public
    or auth.uid() = user_id
    or exists (
      select 1 from public.dps_setup_follows f
      where f.setup_id = dps_setups.id and f.user_id = auth.uid()
    )
  );

drop policy if exists "insert_own_setups" on public.dps_setups;
create policy "insert_own_setups" on public.dps_setups
  for insert with check (auth.uid() = user_id);

drop policy if exists "update_own_setups" on public.dps_setups;
create policy "update_own_setups" on public.dps_setups
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "delete_own_setups" on public.dps_setups;
create policy "delete_own_setups" on public.dps_setups
  for delete using (auth.uid() = user_id);

drop policy if exists "manage_own_setup_follows" on public.dps_setup_follows;
create policy "manage_own_setup_follows" on public.dps_setup_follows
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Acceso con el link: devuelve solo el setup cuyo id se conoce
create or replace function public.get_setup_by_link(link_id uuid)
returns setof public.dps_setups
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.dps_setups where id = link_id
$$;

grant execute on function public.get_setup_by_link(uuid) to anon, authenticated;

-- Votar: nunca un setup propio
create or replace function public.can_rate_setup(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.dps_setups s
    where s.id = target and s.user_id <> auth.uid()
  )
$$;

drop policy if exists "read_own_setup_ratings" on public.dps_setup_ratings;
create policy "read_own_setup_ratings" on public.dps_setup_ratings
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "delete_own_setup_ratings" on public.dps_setup_ratings;
create policy "delete_own_setup_ratings" on public.dps_setup_ratings
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "insert_setup_ratings" on public.dps_setup_ratings;
create policy "insert_setup_ratings" on public.dps_setup_ratings
  for insert to authenticated
  with check (auth.uid() = user_id and public.can_rate_setup(setup_id));

drop policy if exists "update_setup_ratings" on public.dps_setup_ratings;
create policy "update_setup_ratings" on public.dps_setup_ratings
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and public.can_rate_setup(setup_id));

-- Totales públicos sin exponer quién votó o sigue qué
create or replace function public.get_setup_ratings(ids uuid[])
returns table (setup_id uuid, up bigint, down bigint, my_vote smallint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.setup_id,
    count(*) filter (where r.value = 1),
    count(*) filter (where r.value = -1),
    max(r.value) filter (where r.user_id = auth.uid())
  from public.dps_setup_ratings r
  where r.setup_id = any(ids)
  group by r.setup_id
$$;

create or replace function public.get_setup_followers(ids uuid[])
returns table (setup_id uuid, followers bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select f.setup_id, count(*)
  from public.dps_setup_follows f
  where f.setup_id = any(ids)
  group by f.setup_id
$$;

grant execute on function public.get_setup_ratings(uuid[]) to anon, authenticated;
grant execute on function public.get_setup_followers(uuid[]) to anon, authenticated;