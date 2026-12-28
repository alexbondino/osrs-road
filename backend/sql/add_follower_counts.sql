-- =========================================================
-- OSRS Road — Cantidad de followers por roadmap
-- Pega esto en el SQL Editor de Supabase y ejecuta
-- =========================================================

-- Totales públicos sin exponer quién sigue qué
create or replace function public.get_roadmap_followers(ids uuid[])
returns table (roadmap_id uuid, followers bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select f.roadmap_id, count(*)
  from public.roadmap_follows f
  where f.roadmap_id = any(ids)
  group by f.roadmap_id
$$;

grant execute on function public.get_roadmap_followers(uuid[]) to anon, authenticated;
