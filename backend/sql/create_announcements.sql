-- =========================================================
-- OSRS Road — Noticias de updates (campana de la barra superior)
-- Pega esto en el SQL Editor de Supabase y ejecuta.
-- Para publicar: Table Editor > announcements > Insert row
-- (basta con title y body)
-- =========================================================

create table if not exists public.announcements (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  body       text not null default '',
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

-- Solo lectura desde el sitio: sin políticas de escritura,
-- únicamente se publica desde el panel de Supabase
drop policy if exists "read_announcements" on public.announcements;
create policy "read_announcements" on public.announcements
  for select using (true);
