-- ============================================================
-- Soniya Dhull Portfolio - Database Setup (idempotent)
-- Run this in Supabase SQL Editor
-- Replace soniyadhull09@gmail.com with your actual admin email
-- ============================================================

-- Enable required extensions
create extension if not exists "pgcrypto";

-- ============================================================
-- 1. site_settings (key-value JSON store)
-- ============================================================
create table if not exists public.site_settings (
    key text primary key,
    value jsonb not null,
    updated_at timestamptz default now()
);

-- ============================================================
-- 2. nav_links (navigation menu)
-- ============================================================
create table if not exists public.nav_links (
    id bigint generated always as identity primary key,
    label text not null,
    href text not null,
    visible boolean default true,
    sort_order int default 0
);

-- ============================================================
-- 3. skills
-- ============================================================
create table if not exists public.skills (
    id bigint generated always as identity primary key,
    name text not null,
    icon text not null,
    visible boolean default true,
    sort_order int default 0
);

-- ============================================================
-- 4. tools (AI & Digital Tools)
-- ============================================================
create table if not exists public.tools (
    id bigint generated always as identity primary key,
    name text not null,
    subtitle text,
    logo_url text,
    visible boolean default true,
    sort_order int default 0
);

-- ============================================================
-- 5. education
-- ============================================================
create table if not exists public.education (
    id bigint generated always as identity primary key,
    title text not null,
    status text,
    place text,
    description text,
    visible boolean default true,
    sort_order int default 0
);

-- ============================================================
-- 6. projects
-- ============================================================
create table if not exists public.projects (
    id bigint generated always as identity primary key,
    title text not null,
    description text,
    tag text,
    image_url text,
    live_url text,
    view_url text,
    visible boolean default true,
    sort_order int default 0
);

-- ============================================================
-- 7. faqs
-- ============================================================
create table if not exists public.faqs (
    id bigint generated always as identity primary key,
    question text not null,
    answer text not null,
    visible boolean default true,
    sort_order int default 0
);

-- ============================================================
-- 8. messages (from Say Hello form)
-- ============================================================
create table if not exists public.messages (
    id bigint generated always as identity primary key,
    name text not null,
    email text not null,
    message text not null,
    is_read boolean default false,
    created_at timestamptz default now()
);

-- Add check constraint for message length (1-2000 chars)
alter table public.messages
    drop constraint if exists messages_message_length_check;
alter table public.messages
    add constraint messages_message_length_check check (char_length(message) between 1 and 2000);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
-- Enable RLS on all tables
alter table public.site_settings enable row level security;
alter table public.nav_links enable row level security;
alter table public.skills enable row level security;
alter table public.tools enable row level security;
alter table public.education enable row level security;
alter table public.projects enable row level security;
alter table public.faqs enable row level security;
alter table public.messages enable row level security;

-- ============================================================
-- POLICIES
-- ============================================================
-- Admin email is set to soniyadhull09@gmail.com
-- Example: 'soniyadhull09@gmail.com'

-- Helper: admin check
-- auth.jwt()->>'email' returns the email from the JWT

-- ----- site_settings -----
drop policy if exists "site_settings_public_select" on public.site_settings;
create policy "site_settings_public_select"
    on public.site_settings for select
    using (true);

drop policy if exists "site_settings_admin_all" on public.site_settings;
create policy "site_settings_admin_all"
    on public.site_settings for all
    using (auth.jwt()->>'email' = 'soniyadhull09@gmail.com')
    with check (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

-- ----- nav_links -----
drop policy if exists "nav_links_public_select" on public.nav_links;
create policy "nav_links_public_select"
    on public.nav_links for select
    using (visible = true);

drop policy if exists "nav_links_admin_all" on public.nav_links;
create policy "nav_links_admin_all"
    on public.nav_links for all
    using (auth.jwt()->>'email' = 'soniyadhull09@gmail.com')
    with check (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

-- ----- skills -----
drop policy if exists "skills_public_select" on public.skills;
create policy "skills_public_select"
    on public.skills for select
    using (visible = true);

drop policy if exists "skills_admin_all" on public.skills;
create policy "skills_admin_all"
    on public.skills for all
    using (auth.jwt()->>'email' = 'soniyadhull09@gmail.com')
    with check (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

-- ----- tools -----
drop policy if exists "tools_public_select" on public.tools;
create policy "tools_public_select"
    on public.tools for select
    using (visible = true);

drop policy if exists "tools_admin_all" on public.tools;
create policy "tools_admin_all"
    on public.tools for all
    using (auth.jwt()->>'email' = 'soniyadhull09@gmail.com')
    with check (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

-- ----- education -----
drop policy if exists "education_public_select" on public.education;
create policy "education_public_select"
    on public.education for select
    using (visible = true);

drop policy if exists "education_admin_all" on public.education;
create policy "education_admin_all"
    on public.education for all
    using (auth.jwt()->>'email' = 'soniyadhull09@gmail.com')
    with check (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

-- ----- projects -----
drop policy if exists "projects_public_select" on public.projects;
create policy "projects_public_select"
    on public.projects for select
    using (visible = true);

drop policy if exists "projects_admin_all" on public.projects;
create policy "projects_admin_all"
    on public.projects for all
    using (auth.jwt()->>'email' = 'soniyadhull09@gmail.com')
    with check (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

-- ----- faqs -----
drop policy if exists "faqs_public_select" on public.faqs;
create policy "faqs_public_select"
    on public.faqs for select
    using (visible = true);

drop policy if exists "faqs_admin_all" on public.faqs;
create policy "faqs_admin_all"
    on public.faqs for all
    using (auth.jwt()->>'email' = 'soniyadhull09@gmail.com')
    with check (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

-- ----- messages -----
-- Public (anon) can INSERT only (for Say Hello form)
drop policy if exists "messages_anon_insert" on public.messages;
create policy "messages_anon_insert"
    on public.messages for insert
    with check (true);

-- Admin can SELECT, UPDATE, DELETE
drop policy if exists "messages_admin_select" on public.messages;
create policy "messages_admin_select"
    on public.messages for select
    using (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

drop policy if exists "messages_admin_update" on public.messages;
create policy "messages_admin_update"
    on public.messages for update
    using (auth.jwt()->>'email' = 'soniyadhull09@gmail.com')
    with check (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

drop policy if exists "messages_admin_delete" on public.messages;
create policy "messages_admin_delete"
    on public.messages for delete
    using (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

-- ============================================================
-- STORAGE POLICIES (bucket: project-images)
-- ============================================================
-- These must be run after the bucket exists
-- Bucket should be public (already created per context)

-- Allow public read access to project-images
drop policy if exists "project_images_public_read" on storage.objects;
create policy "project_images_public_read"
    on storage.objects for select
    using (bucket_id = 'project-images');

-- Allow admin upload (insert)
drop policy if exists "project_images_admin_upload" on storage.objects;
create policy "project_images_admin_upload"
    on storage.objects for insert
    with check (
        bucket_id = 'project-images'
        and auth.jwt()->>'email' = 'soniyadhull09@gmail.com'
    );

-- Allow admin update
drop policy if exists "project_images_admin_update" on storage.objects;
create policy "project_images_admin_update"
    on storage.objects for update
    using (
        bucket_id = 'project-images'
        and auth.jwt()->>'email' = 'soniyadhull09@gmail.com'
    )
    with check (
        bucket_id = 'project-images'
        and auth.jwt()->>'email' = 'soniyadhull09@gmail.com'
    );

-- Allow admin delete
drop policy if exists "project_images_admin_delete" on storage.objects;
create policy "project_images_admin_delete"
    on storage.objects for delete
    using (
        bucket_id = 'project-images'
        and auth.jwt()->>'email' = 'soniyadhull09@gmail.com'
    );

-- ============================================================
-- INDEXES for performance
-- ============================================================
create index if not exists idx_nav_links_sort on public.nav_links(sort_order);
create index if not exists idx_skills_sort on public.skills(sort_order);
create index if not exists idx_tools_sort on public.tools(sort_order);
create index if not exists idx_education_sort on public.education(sort_order);
create index if not exists idx_projects_sort on public.projects(sort_order);
create index if not exists idx_faqs_sort on public.faqs(sort_order);
create index if not exists idx_messages_created on public.messages(created_at desc);
create index if not exists idx_messages_read on public.messages(is_read);

-- ============================================================
-- TABLE GRANTS (required in addition to RLS)
-- Without these, Supabase returns 401/403 "permission denied for table"
-- even when the RLS policies are correct.
-- ============================================================
grant usage on schema public to anon, authenticated;

grant select on table
    public.site_settings,
    public.nav_links,
    public.skills,
    public.tools,
    public.education,
    public.projects,
    public.faqs
to anon;

grant insert on table public.messages to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant all on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated;