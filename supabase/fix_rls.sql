-- ============================================================
-- Supabase Fix: RLS policies for Soniya Dhull Portfolio
-- Run this in Supabase SQL Editor
-- ============================================================

-- 1. Enable RLS on all tables
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nav_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- 2. Drop existing policies (if any) then recreate
DROP POLICY IF EXISTS "projects_public" ON public.projects;
CREATE POLICY "projects_public" ON public.projects FOR SELECT USING (visible = true);

DROP POLICY IF EXISTS "skills_public" ON public.skills;
CREATE POLICY "skills_public" ON public.skills FOR SELECT USING (visible = true);

DROP POLICY IF EXISTS "tools_public" ON public.tools;
CREATE POLICY "tools_public" ON public.tools FOR SELECT USING (visible = true);

DROP POLICY IF EXISTS "education_public" ON public.education;
CREATE POLICY "education_public" ON public.education FOR SELECT USING (visible = true);

DROP POLICY IF EXISTS "nav_links_public" ON public.nav_links;
CREATE POLICY "nav_links_public" ON public.nav_links FOR SELECT USING (visible = true);

DROP POLICY IF EXISTS "faqs_public" ON public.faqs;
CREATE POLICY "faqs_public" ON public.faqs FOR SELECT USING (visible = true);

DROP POLICY IF EXISTS "site_settings_public" ON public.site_settings;
CREATE POLICY "site_settings_public" ON public.site_settings FOR SELECT USING (true);

-- 3. Admin full access (soniyadhull09@gmail.com)
DROP POLICY IF EXISTS "admin_all_projects" ON public.projects;
CREATE POLICY "admin_all_projects" ON public.projects FOR ALL USING (auth.jwt()->>'email' = 'soniyadhull09@gmail.com') WITH CHECK (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

DROP POLICY IF EXISTS "admin_all_skills" ON public.skills;
CREATE POLICY "admin_all_skills" ON public.skills FOR ALL USING (auth.jwt()->>'email' = 'soniyadhull09@gmail.com') WITH CHECK (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

DROP POLICY IF EXISTS "admin_all_tools" ON public.tools;
CREATE POLICY "admin_all_tools" ON public.tools FOR ALL USING (auth.jwt()->>'email' = 'soniyadhull09@gmail.com') WITH CHECK (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

DROP POLICY IF EXISTS "admin_all_education" ON public.education;
CREATE POLICY "admin_all_education" ON public.education FOR ALL USING (auth.jwt()->>'email' = 'soniyadhull09@gmail.com') WITH CHECK (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

DROP POLICY IF EXISTS "admin_all_nav_links" ON public.nav_links;
CREATE POLICY "admin_all_nav_links" ON public.nav_links FOR ALL USING (auth.jwt()->>'email' = 'soniyadhull09@gmail.com') WITH CHECK (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

DROP POLICY IF EXISTS "admin_all_site_settings" ON public.site_settings;
CREATE POLICY "admin_all_site_settings" ON public.site_settings FOR ALL USING (auth.jwt()->>'email' = 'soniyadhull09@gmail.com') WITH CHECK (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

DROP POLICY IF EXISTS "admin_all_faqs" ON public.faqs;
CREATE POLICY "admin_all_faqs" ON public.faqs FOR ALL USING (auth.jwt()->>'email' = 'soniyadhull09@gmail.com') WITH CHECK (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

DROP POLICY IF EXISTS "admin_all_messages" ON public.messages;
CREATE POLICY "admin_all_messages" ON public.messages FOR ALL USING (auth.jwt()->>'email' = 'soniyadhull09@gmail.com') WITH CHECK (auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

DROP POLICY IF EXISTS "messages_anon_insert" ON public.messages;
CREATE POLICY "messages_anon_insert" ON public.messages FOR INSERT WITH CHECK (true);

-- 4. Storage bucket policies
INSERT INTO storage.buckets (id, name, public) VALUES ('project-images', 'project-images', true) ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "project_images_public_read" ON storage.objects;
CREATE POLICY "project_images_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'project-images');

DROP POLICY IF EXISTS "project_images_admin_upload" ON storage.objects;
CREATE POLICY "project_images_admin_upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'project-images' AND auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

DROP POLICY IF EXISTS "project_images_admin_update" ON storage.objects;
CREATE POLICY "project_images_admin_update" ON storage.objects FOR UPDATE USING (bucket_id = 'project-images' AND auth.jwt()->>'email' = 'soniyadhull09@gmail.com') WITH CHECK (bucket_id = 'project-images' AND auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

DROP POLICY IF EXISTS "project_images_admin_delete" ON storage.objects;
CREATE POLICY "project_images_admin_delete" ON storage.objects FOR DELETE USING (bucket_id = 'project-images' AND auth.jwt()->>'email' = 'soniyadhull09@gmail.com');

-- 5. Indexes
CREATE INDEX IF NOT EXISTS idx_projects_sort ON public.projects(sort_order);
CREATE INDEX IF NOT EXISTS idx_skills_sort ON public.skills(sort_order);
CREATE INDEX IF NOT EXISTS idx_tools_sort ON public.tools(sort_order);
CREATE INDEX IF NOT EXISTS idx_education_sort ON public.education(sort_order);
CREATE INDEX IF NOT EXISTS idx_nav_links_sort ON public.nav_links(sort_order);
CREATE INDEX IF NOT EXISTS idx_faqs_sort ON public.faqs(sort_order);
CREATE INDEX IF NOT EXISTS idx_messages_created ON public.messages(created_at desc);

-- 6. Table grants (RLS alone is not enough)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.site_settings, public.nav_links, public.skills, public.tools, public.education, public.projects, public.faqs TO anon;
GRANT INSERT ON TABLE public.messages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO anon, authenticated;
