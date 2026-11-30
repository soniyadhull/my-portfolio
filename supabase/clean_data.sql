-- ============================================================
-- Clean all portfolio data — start fresh from admin panel
-- Run this in Supabase SQL Editor
-- ============================================================

TRUNCATE TABLE public.projects RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.skills RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.tools RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.education RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.nav_links RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.faqs RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.messages RESTART IDENTITY CASCADE;

-- Reset site_settings to defaults (optional)
DELETE FROM public.site_settings WHERE key IN ('hero','about','contact','footer','goals');
