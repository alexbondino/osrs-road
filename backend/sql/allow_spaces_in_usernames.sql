-- =========================================================
-- OSRS Road — Espacios en el nombre de usuario
-- Pega esto en el SQL Editor de Supabase y ejecuta
-- =========================================================

-- Espacios simples entre palabras, nunca al inicio ni al final
alter table public.profiles
  drop constraint if exists profiles_username_check,
  add constraint profiles_username_check check (
    username ~ '^[A-Za-z0-9_]+( [A-Za-z0-9_]+)*$'
    and char_length(username) between 3 and 20
  );
