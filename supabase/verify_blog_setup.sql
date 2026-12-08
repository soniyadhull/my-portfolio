-- ============================================================
-- Soniya Dhull Portfolio - Blog setup verification (read-only)
-- Run this in Supabase SQL Editor AFTER supabase/blog_setup.sql.
-- It only SELECTs data and RAISEs notices; it never writes or deletes.
--
-- Results:
--   PASS  = configured correctly
--   FAIL  = needs fixing
--   WARN  = informational / acceptable (e.g. pg_cron unavailable, or a
--           pre-existing blog-images bucket whose settings were preserved)
--
-- Note: the setup script never overwrites an existing blog-images bucket,
-- so a WARN about bucket settings means "left unchanged on purpose".
-- ============================================================

-- 1. blogs table exists
select
    case when exists (
        select 1 from information_schema.tables
        where table_schema = 'public' and table_name = 'blogs'
    ) then 'PASS' else 'FAIL' end as check_name,
    'blogs table exists' as detail;

-- 2. All required columns exist (extra columns from older versions are fine)
with required(col) as (
    values
        ('id'), ('created_by'), ('focus_keyword'), ('experience_notes'),
        ('target_reader'), ('language'), ('category'), ('title'),
        ('title_options'), ('slug'), ('meta_title'), ('meta_description'),
        ('excerpt'), ('tags'), ('cover_image_url'), ('image_alt'),
        ('content_md'), ('outline'), ('outline_text'), ('outline_approved'),
        ('faqs'), ('internal_links'), ('facts_to_check'), ('facts_checked'),
        ('hide_from_google'), ('checklist_flags'), ('status'), ('scheduled_at'),
        ('published_at'), ('author_name'), ('word_count'), ('reading_time'),
        ('seo_score'), ('canonical_url'), ('created_at'), ('updated_at')
)
select
    case when count(*) = 0 then 'PASS' else 'FAIL' end as check_name,
    'missing required columns: ' || coalesce(string_agg(required.col, ', ' order by required.col), 'none') as detail
from required
where not exists (
    select 1 from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = 'blogs'
      and c.column_name = required.col
);

-- 3. Constraints and uniqueness indexes
select
    case when exists (
        select 1 from pg_constraint
        where conname = 'blogs_publish_ready_check' and contype = 'c'
    ) then 'PASS' else 'FAIL' end as check_name,
    'blogs_publish_ready_check constraint exists' as detail;

select
    case when count(*) = 3 then 'PASS' else 'FAIL' end as check_name,
    'uniqueness indexes present: ' || count(*) || '/3 (slug, focus keyword, meta description)' as detail
from pg_indexes
where schemaname = 'public'
  and indexname in ('blogs_slug_unique', 'blogs_focus_keyword_unique', 'blogs_meta_description_unique');

-- 4. Row Level Security enabled
select
    case when relrowsecurity then 'PASS' else 'FAIL' end as check_name,
    'RLS enabled on public.blogs' as detail
from pg_class
where oid = to_regclass('public.blogs');

-- 5. blogs policies exist (create-only: existing policies are preserved)
with expected(name) as (
    values ('blogs_admin_all'), ('blogs_public_read')
)
select
    case when exists (
        select 1 from pg_policies p
        where p.schemaname = 'public' and p.tablename = 'blogs' and p.policyname = expected.name
    ) then 'PASS' else 'FAIL' end as check_name,
    expected.name || ' policy exists' as detail
from expected
order by expected.name;

-- 6. Scheduled publishing function
select
    case when exists (
        select 1 from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname = 'publish_due_blogs'
    ) then 'PASS' else 'FAIL' end as check_name,
    'publish_due_blogs() function exists' as detail;

-- 7. pg_cron job (informational only; external cron is also fine)
do $$
begin
    if to_regclass('cron.job') is null then
        raise notice 'WARN: pg_cron is not installed - call public.publish_due_blogs() from an external scheduler.';
    else
        execute $q$select 1 from cron.job where jobname = 'publish-due-blogs' limit 1$q$;
        if found then
            raise notice 'PASS: pg_cron job publish-due-blogs is scheduled.';
        else
            raise notice 'WARN: pg_cron job publish-due-blogs is missing - call public.publish_due_blogs() externally.';
        end if;
    end if;
end;
$$;

-- 8. blog-images bucket exists, and report its settings without changing them
select
    case when exists (
        select 1 from storage.buckets where id = 'blog-images'
    ) then 'PASS' else 'FAIL' end as check_name,
    'blog-images storage bucket exists' as detail;

select
    case when public is true
              and file_size_limit = 2097152
              and allowed_mime_types is not distinct from array['image/jpeg', 'image/png', 'image/webp']::text[]
         then 'PASS' else 'WARN' end as check_name,
    'blog-images settings (preserved, not overwritten): public=' || coalesce(public::text, '?')
        || ', limit=' || coalesce(file_size_limit::text, '?')
        || ', mime=' || coalesce(array_to_string(allowed_mime_types, ','), '?') as detail
from storage.buckets
where id = 'blog-images';

-- 9. storage policies exist for blog-images (create-only: existing preserved)
with expected(name) as (
    values
        ('blog_images_admin_delete'),
        ('blog_images_admin_update'),
        ('blog_images_admin_upload'),
        ('blog_images_public_read')
)
select
    case when exists (
        select 1 from pg_policies p
        where p.schemaname = 'storage' and p.tablename = 'objects' and p.policyname = expected.name
    ) then 'PASS' else 'FAIL' end as check_name,
    expected.name || ' storage policy exists' as detail
from expected
order by expected.name;

-- 10. Anonymous role can read public article columns but not private ones
select
    case when has_column_privilege('anon', 'public.blogs', 'title', 'SELECT')
              and not has_column_privilege('anon', 'public.blogs', 'experience_notes', 'SELECT')
              and not has_column_privilege('anon', 'public.blogs', 'facts_to_check', 'SELECT')
              and not has_column_privilege('anon', 'public.blogs', 'checklist_flags', 'SELECT')
         then 'PASS' else 'FAIL' end as check_name,
    'anon can read public fields but not notes/facts/checklist' as detail;

-- 11. Functional RLS sanity: anon cannot see draft rows
begin;
set local role anon;
select
    case when count(*) = 0 then 'PASS' else 'FAIL' end as check_name,
    'no draft rows visible to anon: ' || count(*) || ' found' as detail
from public.blogs
where status = 'draft';
reset role;
commit;
