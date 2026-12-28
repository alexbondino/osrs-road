-- =========================================================
-- OSRS Road — Valoraciones de roadmaps (pulgar arriba / abajo)
-- Pega esto en el SQL Editor de Supabase y ejecuta
-- =========================================================

create table if not exists public.roadmap_ratings (
  user_id    uuid not null references auth.users(id)     on delete cascade,
  roadmap_id uuid not null references public.roadmaps(id) on delete cascade,
  value      smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (user_id, roadmap_id)
);

create index if not exists idx_roadmap_ratings_roadmap_id
  on public.roadmap_ratings (roadmap_id);

alter table public.roadmap_ratings enable row level security;

-- Cada usuario registrado solo ve y borra sus propios votos
create policy "read_own_ratings" on public.roadmap_ratings
  for select to authenticated
  using (auth.uid() = user_id);

create policy "delete_own_ratings" on public.roadmap_ratings
  for delete to authenticated
  using (auth.uid() = user_id);

-- Votar y cambiar el voto: nunca en un roadmap propio
create policy "insert_ratings_on_others" on public.roadmap_ratings
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.roadmaps r
      where r.id = roadmap_ratings.roadmap_id and r.user_id <> auth.uid()
    )
  );

create policy "update_ratings_on_others" on public.roadmap_ratings
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.roadmaps r
      where r.id = roadmap_ratings.roadmap_id and r.user_id <> auth.uid()
    )
  );

-- Totales públicos sin exponer quién votó qué
create or replace function public.get_roadmap_ratings(ids uuid[])
returns table (roadmap_id uuid, up bigint, down bigint, my_vote smallint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.roadmap_id,
    count(*) filter (where r.value = 1),
    count(*) filter (where r.value = -1),
    max(r.value) filter (where r.user_id = auth.uid())
  from public.roadmap_ratings r
  where r.roadmap_id = any(ids)
  group by r.roadmap_id
$$;

grant execute on function public.get_roadmap_ratings(uuid[]) to anon, authenticated;
