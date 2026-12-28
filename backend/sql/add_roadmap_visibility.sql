-- =========================================================
-- OSRS Road — Roadmaps públicos o privados
-- Pega esto en el SQL Editor de Supabase y ejecuta
-- =========================================================

alter table public.roadmaps
  add column if not exists is_public boolean not null default true;

-- Se listan los públicos, los propios y los que ya sigues
drop policy if exists "read_roadmaps_public" on public.roadmaps;
drop policy if exists "read_roadmaps_visible" on public.roadmaps;
create policy "read_roadmaps_visible" on public.roadmaps
  for select
  using (
    is_public
    or auth.uid() = user_id
    or exists (
      select 1 from public.roadmap_follows f
      where f.roadmap_id = roadmaps.id and f.user_id = auth.uid()
    )
  );

-- Acceso con el link: devuelve solo el roadmap cuyo id se conoce
create or replace function public.get_roadmap_by_link(link_id uuid)
returns setof public.roadmaps
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.roadmaps where id = link_id
$$;

grant execute on function public.get_roadmap_by_link(uuid) to anon, authenticated;

-- Votar también un roadmap privado al que se llegó con el link
create or replace function public.can_rate_roadmap(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.roadmaps r
    where r.id = target and r.user_id <> auth.uid()
  )
$$;

drop policy if exists "insert_ratings_on_others" on public.roadmap_ratings;
create policy "insert_ratings_on_others" on public.roadmap_ratings
  for insert to authenticated
  with check (auth.uid() = user_id and public.can_rate_roadmap(roadmap_id));

drop policy if exists "update_ratings_on_others" on public.roadmap_ratings;
create policy "update_ratings_on_others" on public.roadmap_ratings
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and public.can_rate_roadmap(roadmap_id));
