-- ============================================================
-- FIX: 403 / 401 "permission denied for table ..." (error 42501)
-- Project: riwzykmxgmzkigbfufde
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================
--
-- Why this is needed:
--   RLS policies decide WHICH rows a role can see.
--   GRANTs decide WHETHER a role can touch the table at all.
--   If GRANTs are missing, PostgREST returns:
--     401/403 {"code":"42501","message":"permission denied for table projects"}
--   Login itself works, but every data query fails -> admin panel looks broken.
-- ============================================================

begin;

-- 1. Let anon + authenticated use the public schema
grant usage on schema public to anon, authenticated;

-- 2. Public website (anon role): read-only content tables
grant select on table
  public.site_settings,
  public.nav_links,
  public.skills,
  public.tools,
  public.education,
  public.projects,
  public.faqs
to anon;

-- 3. Public "Say Hello" form: anon may only INSERT messages
grant insert on table public.messages to anon;

-- 4. Logged-in admin (authenticated role): full CRUD on all tables.
--    RLS policies still restrict rows to the admin email.
grant select, insert, update, delete on all tables in schema public to authenticated;

-- 5. Sequences are needed for INSERT (identity columns)
grant usage, select on all sequences in schema public to anon, authenticated;

-- 6. Future tables created in public get sane defaults
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant all on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated;

commit;

-- ============================================================
-- Verify (optional). Both should return rows without errors.
-- ============================================================
-- select * from public.projects limit 1;
-- select * from public.messages limit 1;

-- ============================================================
-- IMPORTANT: this file only fixes GRANTs.
-- If tables/policies are also missing, run in this order:
--   1) supabase/setup.sql      (creates tables + policies)
--   2) supabase/seed.sql       (inserts default content)
--   3) supabase/fix_permissions.sql
-- ============================================================
