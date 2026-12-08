-- ============================================================
-- Soniya Dhull Portfolio - Blog Agent database setup
--
-- HOW TO RUN
-- 1. Open Supabase Dashboard -> SQL Editor -> New query.
-- 2. Paste this whole file and click Run.
-- 3. Run supabase/verify_blog_setup.sql afterwards; every row should say PASS
--    (the pg_cron row may say WARN when pg_cron is not available).
--
-- WHAT THIS CREATES
-- - public.blogs table, constraints, indexes, RLS policies and grants
-- - publish_due_blogs() function (scheduled publishing)
-- - pg_cron job when the pg_cron extension is available
-- - public "blog-images" storage bucket + storage policies
--
-- BUCKET NOTES
-- The bucket is created by this script (section 6) only when it does not
-- already exist. Existing bucket settings and existing storage policies are
-- never overwritten. If your project blocks inserts into storage.buckets,
-- create it manually instead: Storage -> New bucket -> name "blog-images" ->
-- Public: ON -> file size limit 2 MB -> MIME types image/jpeg, image/png,
-- image/webp. Then re-run section 6 only to (re)create missing storage policies.
--
-- Idempotent: safe to re-run.
-- ============================================================

create extension if not exists "pgcrypto";

-- ============================================================
-- 1. blogs table
-- ============================================================
create table if not exists public.blogs (
    id uuid primary key default gen_random_uuid(),
    created_by uuid references auth.users(id) on delete set null,
    focus_keyword text not null default '',
    experience_notes jsonb not null default '[]'::jsonb,
    target_reader text not null default '',
    language text not null default 'English',
    category text not null default 'Digital Marketing',
    title text not null default '',
    title_options jsonb not null default '[]'::jsonb,
    slug text not null default '',
    meta_title text not null default '',
    meta_description text not null default '',
    excerpt text not null default '',
    tags jsonb not null default '[]'::jsonb,
    cover_image_url text,
    image_alt text not null default '',
    content_md text not null default '',
    outline jsonb not null default '[]'::jsonb,
    outline_text text not null default '',
    outline_approved boolean not null default false,
    faqs jsonb not null default '[]'::jsonb,
    internal_links jsonb not null default '[]'::jsonb,
    facts_to_check jsonb not null default '[]'::jsonb,
    facts_checked boolean not null default false,
    hide_from_google boolean not null default false,
    checklist_flags jsonb not null default '{}'::jsonb,
    status text not null default 'draft',
    scheduled_at timestamptz,
    published_at timestamptz,
    author_name text not null default 'Soniya Dhull',
    word_count integer not null default 0,
    reading_time integer not null default 1,
    seo_score integer not null default 0,
    canonical_url text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Safe upgrades if an earlier blogs table already exists.
alter table public.blogs add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.blogs add column if not exists focus_keyword text not null default '';
alter table public.blogs add column if not exists experience_notes jsonb not null default '[]'::jsonb;
alter table public.blogs add column if not exists target_reader text not null default '';
alter table public.blogs add column if not exists language text not null default 'English';
alter table public.blogs add column if not exists category text not null default 'Digital Marketing';
alter table public.blogs add column if not exists title text not null default '';
alter table public.blogs add column if not exists title_options jsonb not null default '[]'::jsonb;
alter table public.blogs add column if not exists slug text not null default '';
alter table public.blogs add column if not exists meta_title text not null default '';
alter table public.blogs add column if not exists meta_description text not null default '';
alter table public.blogs add column if not exists excerpt text not null default '';
alter table public.blogs add column if not exists tags jsonb not null default '[]'::jsonb;
alter table public.blogs add column if not exists cover_image_url text;
alter table public.blogs add column if not exists image_alt text not null default '';
alter table public.blogs add column if not exists content_md text not null default '';
alter table public.blogs add column if not exists outline jsonb not null default '[]'::jsonb;
alter table public.blogs add column if not exists outline_text text not null default '';
alter table public.blogs add column if not exists outline_approved boolean not null default false;
alter table public.blogs add column if not exists faqs jsonb not null default '[]'::jsonb;
alter table public.blogs add column if not exists internal_links jsonb not null default '[]'::jsonb;
alter table public.blogs add column if not exists facts_to_check jsonb not null default '[]'::jsonb;
alter table public.blogs add column if not exists facts_checked boolean not null default false;
alter table public.blogs add column if not exists hide_from_google boolean not null default false;
alter table public.blogs add column if not exists checklist_flags jsonb not null default '{}'::jsonb;
alter table public.blogs add column if not exists status text not null default 'draft';
alter table public.blogs add column if not exists scheduled_at timestamptz;
alter table public.blogs add column if not exists published_at timestamptz;
alter table public.blogs add column if not exists author_name text not null default 'Soniya Dhull';
alter table public.blogs add column if not exists word_count integer not null default 0;
alter table public.blogs add column if not exists reading_time integer not null default 1;
alter table public.blogs add column if not exists seo_score integer not null default 0;
alter table public.blogs add column if not exists canonical_url text not null default '';
alter table public.blogs add column if not exists created_at timestamptz not null default now();
alter table public.blogs add column if not exists updated_at timestamptz not null default now();

-- ============================================================
-- 2. Constraints
-- ============================================================
alter table public.blogs drop constraint if exists blogs_language_check;
alter table public.blogs add constraint blogs_language_check
    check (language in ('English', 'Hindi', 'Hinglish'));

alter table public.blogs drop constraint if exists blogs_category_check;
alter table public.blogs add constraint blogs_category_check
    check (category in (
        'Digital Marketing', 'AI', 'AI Tools', 'Video Editing',
        'Web Development', 'Career & Learning', 'College Life', 'Personal Growth'
    )) not valid;

alter table public.blogs drop constraint if exists blogs_status_check;
alter table public.blogs add constraint blogs_status_check
    check (status in ('draft', 'scheduled', 'published'));

alter table public.blogs drop constraint if exists blogs_focus_keyword_check;
alter table public.blogs add constraint blogs_focus_keyword_check
    check (
        btrim(focus_keyword) = ''
        or cardinality(regexp_split_to_array(btrim(focus_keyword), '[[:space:]]+')) between 2 and 5
    ) not valid;

alter table public.blogs drop constraint if exists blogs_slug_format_check;
alter table public.blogs add constraint blogs_slug_format_check
    check (slug = '' or slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

alter table public.blogs drop constraint if exists blogs_word_count_check;
alter table public.blogs add constraint blogs_word_count_check
    check (word_count >= 0);

alter table public.blogs drop constraint if exists blogs_reading_time_check;
alter table public.blogs add constraint blogs_reading_time_check
    check (reading_time >= 1);

alter table public.blogs drop constraint if exists blogs_seo_score_check;
alter table public.blogs add constraint blogs_seo_score_check
    check (seo_score between 0 and 100);

-- A post can only be scheduled or published after it passes the
-- mandatory content, SEO, facts and image checks.
alter table public.blogs drop constraint if exists blogs_publish_ready_check;
alter table public.blogs add constraint blogs_publish_ready_check
    check (
        status = 'draft'
        or (
            char_length(title) between 40 and 65
            and cardinality(regexp_split_to_array(slug, '-')) between 3 and 6
            and cardinality(regexp_split_to_array(btrim(focus_keyword), '[[:space:]]+')) between 2 and 5
            and position(lower(btrim(focus_keyword)) in lower(title)) > 0
            and jsonb_array_length(title_options) = 3
            and char_length(meta_title) between 1 and 60
            and cardinality(regexp_split_to_array(meta_title, '[|]')) = 2
            and lower(btrim(split_part(meta_title, '|', 2))) = lower(btrim(author_name))
            and position(lower(btrim(focus_keyword)) in lower(split_part(meta_title, '|', 1))) between 1 and greatest(1, char_length(split_part(meta_title, '|', 1)) / 3)
            and char_length(meta_description) between 140 and 160
            and char_length(lower(meta_description)) - char_length(replace(lower(meta_description), lower(btrim(focus_keyword)), '')) = char_length(lower(btrim(focus_keyword)))
            and char_length(excerpt) > 0
            and char_length(coalesce(cover_image_url, '')) > 0
            and cover_image_url ~* '^https://'
            and cardinality(regexp_split_to_array(btrim(image_alt), '[[:space:]]+')) between 5 and 15
            and lower(btrim(target_reader)) not in ('everyone', 'anyone', 'all people', 'everybody', 'sab log', 'sabke liye', 'sabhi')
            and target_reader !~ E'[\\r\\n]'
            and category in (
                'Digital Marketing', 'AI', 'AI Tools', 'Video Editing',
                'Web Development', 'Career & Learning', 'College Life', 'Personal Growth'
            )
            and word_count between 800 and 1500
            and jsonb_array_length(faqs) between 3 and 5
            and jsonb_array_length(tags) between 3 and 6
            and jsonb_array_length(experience_notes) between 3 and 5
            and jsonb_array_length(outline) between 5 and 8
            and jsonb_array_length(internal_links) between 2 and 3
            and outline_approved
            and facts_checked
            and coalesce((checklist_flags->>'read_full_blog')::boolean, false)
            and coalesce((checklist_flags->>'image_source_ok')::boolean, false)
            and coalesce((checklist_flags->>'internal_links_checked')::boolean, false)
            and coalesce((checklist_flags->>'experience_true')::boolean, false)
            and (
                jsonb_array_length(facts_to_check) = 0
                or not jsonb_path_exists(facts_to_check, '$[*] ? (@.checked != true)')
            )
        )
    ) not valid;

-- Unique slugs. Empty slugs are allowed only for unsaved drafts.
create unique index if not exists blogs_slug_unique
    on public.blogs (slug)
    where slug <> '';

-- Protect uniqueness without deleting existing content. If an earlier
-- installation has collisions, report them for manual review before indexing.
do $$
begin
    if exists (
        select 1
          from public.blogs
         where btrim(focus_keyword) <> ''
         group by lower(btrim(regexp_replace(focus_keyword, '[[:space:]]+', ' ', 'g')))
        having count(*) > 1
    ) then
        raise exception 'Duplicate focus keywords exist. Resolve them before applying the blog uniqueness index.';
    end if;

    if exists (
        select 1
          from public.blogs
         where btrim(meta_description) <> ''
         group by lower(btrim(regexp_replace(meta_description, '[[:space:]]+', ' ', 'g')))
        having count(*) > 1
    ) then
        raise exception 'Duplicate meta descriptions exist. Resolve them before applying the blog uniqueness index.';
    end if;
end;
$$;

create unique index if not exists blogs_focus_keyword_unique
    on public.blogs (lower(btrim(regexp_replace(focus_keyword, '[[:space:]]+', ' ', 'g'))))
    where btrim(focus_keyword) <> '';
create unique index if not exists blogs_meta_description_unique
    on public.blogs (lower(btrim(regexp_replace(meta_description, '[[:space:]]+', ' ', 'g'))))
    where btrim(meta_description) <> '';

create index if not exists idx_blogs_public_feed
    on public.blogs (status, published_at desc);
create index if not exists idx_blogs_scheduled
    on public.blogs (scheduled_at)
    where status = 'scheduled';
create index if not exists idx_blogs_updated
    on public.blogs (updated_at desc);

-- ============================================================
-- 3. Triggers
-- ============================================================
create or replace function public.set_blog_timestamps()
returns trigger
language plpgsql
as $$
begin
    new.updated_at := now();

    if new.status = 'published' and new.published_at is null then
        new.published_at := now();
    end if;

    return new;
end;
$$;

drop trigger if exists blogs_set_timestamps on public.blogs;
create trigger blogs_set_timestamps
    before update on public.blogs
    for each row execute function public.set_blog_timestamps();

-- Never allow a published slug to be changed. The old link must keep working.
create or replace function public.protect_published_blog_slug()
returns trigger
language plpgsql
as $$
begin
    if old.status = 'published' and new.slug is distinct from old.slug then
        raise exception 'A published blog slug cannot be changed.';
    end if;
    return new;
end;
$$;

drop trigger if exists blogs_protect_published_slug on public.blogs;
create trigger blogs_protect_published_slug
    before update on public.blogs
    for each row execute function public.protect_published_blog_slug();

-- Promote scheduled posts when their time arrives.
create or replace function public.publish_due_blogs()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
    changed integer;
begin
    update public.blogs
       set status = 'published',
           published_at = coalesce(published_at, scheduled_at, now()),
           updated_at = now()
     where status = 'scheduled'
       and scheduled_at is not null
       and scheduled_at <= now();

    get diagnostics changed = row_count;
    return changed;
end;
$$;

-- This function is only for the scheduled job. The cron job runs as the
-- function owner, so revoking API access does not break scheduled publishing.
revoke execute on function public.publish_due_blogs() from public;
revoke execute on function public.publish_due_blogs() from anon, authenticated;

-- Optional: run the scheduled publisher every minute when pg_cron is available.
do $$
begin
    begin
        create extension if not exists pg_cron;
    exception when others then
        raise notice 'pg_cron is not available. Scheduled posts still become public at their time via RLS, but status promotion needs pg_cron or a manual call to publish_due_blogs().';
    end;

    if exists (select 1 from pg_extension where extname = 'pg_cron') then
        if not exists (
            select 1 from cron.job where jobname = 'publish-due-blogs'
        ) then
            perform cron.schedule(
                'publish-due-blogs',
                '* * * * *',
                $cron$select public.publish_due_blogs();$cron$
            );
        end if;
    end if;
end;
$$;

-- ============================================================
-- 4. Row Level Security
-- ============================================================
alter table public.blogs enable row level security;

-- Public can read published posts and scheduled posts whose time has arrived.
-- Existing policies are never dropped or overwritten.
do $$
begin
    if not exists (
        select 1 from pg_policies
         where schemaname = 'public' and tablename = 'blogs' and policyname = 'blogs_public_read'
    ) then
        execute $pol$
            create policy "blogs_public_read"
                on public.blogs for select
                using (
                    (status = 'published' and (published_at is null or published_at <= now()))
                    or
                    (status = 'scheduled' and scheduled_at is not null and scheduled_at <= now())
                )
        $pol$;
    end if;
end;
$$;

-- Only the authenticated admin can create, edit, schedule or publish.
do $$
begin
    if not exists (
        select 1 from pg_policies
         where schemaname = 'public' and tablename = 'blogs' and policyname = 'blogs_admin_all'
    ) then
        execute $pol$
            create policy "blogs_admin_all"
                on public.blogs for all
                using (lower(auth.jwt()->>'email') = 'soniyadhull09@gmail.com')
                with check (lower(auth.jwt()->>'email') = 'soniyadhull09@gmail.com')
        $pol$;
    end if;
end;
$$;

-- ============================================================
-- 5. Grants
-- ============================================================
grant usage on schema public to anon, authenticated;
revoke all on table public.blogs from anon;

-- Remove any older column grants before granting only fields used publicly.
do $$
declare
    blog_columns text;
begin
    select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
      into blog_columns
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'blogs';

    if blog_columns is not null then
        execute format('revoke select (%s) on table public.blogs from anon', blog_columns);
    end if;
end;
$$;

grant select (
    title, slug, status, published_at, scheduled_at, canonical_url,
    meta_title, meta_description, excerpt, cover_image_url, image_alt,
    content_md, faqs, internal_links, tags, hide_from_google, updated_at,
    author_name, word_count, reading_time, language, category
) on table public.blogs to anon;
grant select, insert, update, delete on table public.blogs to authenticated;

-- ============================================================
-- 6. Image storage (URLs only are stored in the blogs table)
-- Creates the public blog-images bucket (2 MB, JPG/PNG/WEBP) ONLY if it does
-- not exist. If the bucket already exists, its settings are left unchanged.
-- Existing storage policies are never dropped or overwritten.
-- Manual fallback: create the bucket in Storage with the same settings.
-- ============================================================
do $$
declare
    existing_public boolean;
    existing_limit bigint;
    existing_mimes text[];
begin
    select public, file_size_limit, allowed_mime_types
      into existing_public, existing_limit, existing_mimes
      from storage.buckets
     where id = 'blog-images';

    if not found then
        insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
        values (
            'blog-images',
            'blog-images',
            true,
            2097152,
            array['image/jpeg', 'image/png', 'image/webp']
        );
        raise notice 'Created the blog-images bucket.';
    elsif existing_public is distinct from true
       or existing_limit is distinct from 2097152::bigint
       or existing_mimes is distinct from array['image/jpeg', 'image/png', 'image/webp']::text[] then
        raise notice 'blog-images bucket already exists with different settings; left unchanged. Review Storage settings if uploads or public images fail.';
    else
        raise notice 'blog-images bucket already exists with the expected settings; left unchanged.';
    end if;
end;
$$;

do $$
begin
    if not exists (
        select 1 from pg_policies
         where schemaname = 'storage' and tablename = 'objects' and policyname = 'blog_images_public_read'
    ) then
        execute $pol$create policy "blog_images_public_read" on storage.objects for select using (bucket_id = 'blog-images')$pol$;
    end if;

    if not exists (
        select 1 from pg_policies
         where schemaname = 'storage' and tablename = 'objects' and policyname = 'blog_images_admin_upload'
    ) then
        execute $pol$create policy "blog_images_admin_upload" on storage.objects for insert with check (bucket_id = 'blog-images' and lower(auth.jwt()->>'email') = 'soniyadhull09@gmail.com')$pol$;
    end if;

    if not exists (
        select 1 from pg_policies
         where schemaname = 'storage' and tablename = 'objects' and policyname = 'blog_images_admin_update'
    ) then
        execute $pol$create policy "blog_images_admin_update" on storage.objects for update using (bucket_id = 'blog-images' and lower(auth.jwt()->>'email') = 'soniyadhull09@gmail.com') with check (bucket_id = 'blog-images' and lower(auth.jwt()->>'email') = 'soniyadhull09@gmail.com')$pol$;
    end if;

    if not exists (
        select 1 from pg_policies
         where schemaname = 'storage' and tablename = 'objects' and policyname = 'blog_images_admin_delete'
    ) then
        execute $pol$create policy "blog_images_admin_delete" on storage.objects for delete using (bucket_id = 'blog-images' and lower(auth.jwt()->>'email') = 'soniyadhull09@gmail.com')$pol$;
    end if;
end;
$$;

-- Ask PostgREST to refresh its schema cache.
notify pgrst, 'reload schema';
