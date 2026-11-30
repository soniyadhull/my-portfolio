-- Clean up duplicate/extra projects — keeps table empty
-- Run in Supabase SQL Editor, then re-add your 2 projects from admin panel

DELETE FROM public.projects;

-- Optional: reset identity counter
ALTER SEQUENCE public.projects_id_seq RESTART WITH 1;
