-- =========================================================
-- OSRS Road — Descripción del perfil
-- Ejecutar DESPUÉS de add_display_names.sql (SQL Editor de Supabase)
-- =========================================================

alter table public.profiles add column if not exists description text
  check (char_length(description) <= 300);

-- La política "update_own_profile" ya limita la edición al dueño
grant update (description) on public.profiles to authenticated;
