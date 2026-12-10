# Soniya Dhull — Portfolio

Personal portfolio for **Soniya Dhull** — digital marketing, AI tools, content creation, web development and creative projects.

## Links

| Page | Link |
| --- | --- |
| Portfolio | https://my-portfolio-blush-three.vercel.app/ |
| Blog | https://my-portfolio-blush-three.vercel.app/blog.html |
| Admin panel | https://my-portfolio-blush-three.vercel.app/admin.html |

> **Production:** hosted on Vercel at the links above. The admin panel needs the
> authorised Supabase account login.

## What's inside

- 3D animated hero built with Three.js (particles, mouse parallax, scroll response)
- Featured projects with live demos
- Skills, tools, education, goals, FAQ and contact sections
- Scroll reveals, animated headings, typing effect and fully responsive layout
- Supabase-backed admin panel for editing content and reading messages
- AI Blog Agent with draft review, SEO checks, scheduling and safe publishing
- Public blog list (`/blog.html`) and server-rendered posts (`/blog/:slug`)
- Dynamic XML sitemap at `/sitemap.xml`
- Static site: no build step and no npm install required

## Run locally

ES modules need an HTTP server:

```bash
python3 -m http.server 5500
```

Then open:

- Portfolio: http://localhost:5500/index.html
- Admin: http://localhost:5500/admin.html

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Public portfolio (HTML, CSS, JS, Supabase loading, Three.js hero) |
| `admin.html` / `admin.css` / `admin.js` | Admin panel |
| `config.js` | Supabase URL, publishable key and admin email |
| `assets/` | Images, logos and favicon |
| `supabase/` | Database setup, seed, RLS, permissions and `blog_setup.sql` |
| `blog.html` / `blog.js` | Public blog list with search and category filters |
| `blog-lib.js` | Shared blog validation, markdown, SEO and rendering helpers |
| `blog.css` | Public blog list, article and SSR styling |
| `blog-admin.js` / `blog-admin.css` | AI Blog Agent admin editor and styles |
| `api/_lib.js` | Supabase REST, auth and server-rendered blog helpers |
| `api/blog-agent.js` | Secure admin-only AI generation endpoint |
| `api/blog.js` | Server-rendered `/blog/:slug` pages |
| `api/sitemap.js` | Dynamic `/sitemap.xml` |
| `vercel.json` | Blog/sitemap rewrites and API function settings |
| `agent.md` | Project map, troubleshooting and daily work log |

## AI Blog Agent setup

The blog uses Supabase for posts and Vercel functions for AI generation and
server-side rendering.

1. In **Supabase → SQL Editor**, run `supabase/blog_setup.sql`. This creates the
   `blogs` table, RLS policies, grants, the `publish_due_blogs()` function and
   the public `blog-images` storage bucket (JPG/PNG/WEBP, 2 MB). Existing
   buckets, policies and data are never dropped or overwritten. The anonymous
   role can read only public article fields; experience notes, facts and
   publishing checklist data remain admin-only. Then run
   `supabase/verify_blog_setup.sql`; every row should say PASS (WARN is fine for
   pg_cron or for a pre-existing bucket whose settings were preserved). If your
   project blocks bucket inserts, create the `blog-images` bucket manually in
   **Storage** (public, 2 MB, same MIME types) and re-run the setup SQL.
2. Add these **Vercel environment variables** (Project → Settings → Environment
   Variables), then redeploy:
   - `AI_API_KEY` — **required**; OpenAI, Gemini, or any OpenAI-compatible
     provider key.
   - `AI_API_URL` — optional; defaults to
     `https://api.openai.com/v1/chat/completions`.
   - `AI_MODEL` — optional; defaults to `gpt-4o-mini`.
   - `AI_JSON_MODE` — optional; set to `false` if your provider rejects
     `response_format: { type: "json_object" }`.
   - `AI_TIMEOUT_MS` — optional; default `55000`. Keeps the AI request below
     the Vercel function limit and returns a clear 504 instead of a generic 500.
   - `AI_REASONING_EFFORT` — optional; `low`, `medium`, or `high` for Gemini 3
     models on `googleapis.com`. Defaults to `low` there for faster drafts;
     set `medium` or `high` for deeper reasoning. The endpoint adds matching
     token headroom so thinking does not truncate the JSON. Ignored for OpenAI.

   Gemini free-tier example:

   ```text
   AI_API_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
   AI_MODEL=gemini-3.8-flash
   AI_JSON_MODE=true
   AI_REASONING_EFFORT=low
   ```

   AI failures are logged to Vercel Functions logs as
   `[blog-agent] AI request failed` with the action, model, host, provider
   status and elapsed time. API keys, auth headers and prompt bodies are never
   logged.
   - `SITE_URL` — optional; defaults to the current production site origin.
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY` — optional; fall back to the public
     values in `config.js`.
   - `BLOG_ADMIN_EMAIL` (or `ADMIN_EMAIL`) — optional; defaults to the admin
     email configured in `config.js`.
3. If `pg_cron` is available, the SQL schedules `publish_due_blogs()` every
   minute. Otherwise call that function from an external cron job so scheduled
   posts become public on time.
4. Open `/admin/blog` (or `/admin.html` → **AI Blog Agent**). AI drafts, SEO
   checks and image compression run in the browser/admin flow; the AI endpoint
   only accepts a signed-in admin JWT. AI never publishes automatically. The
   public blog list is at `/blog`, and each article renders server-side at
   `/blog/:slug`.

The publishing checklist enforces unique 2–5-word focus keywords and meta
descriptions, 3–6-word stop-word-cleaned slugs, keyword-led metadata, a verified
1200 × 630 cover, and 2–3 internal links. While fewer than two other posts are
published, the first post(s) may use real same-origin site pages (`/`,
`/#projects`, `/blog`) as those links instead of blog links. Once two blogs are
published, all links must point to existing published blogs. The SQL setup
reports duplicate existing keywords or descriptions rather than deleting or
rewriting any posts.

Local note: AI requests need Vercel Functions, so use `vercel dev` for the full
workflow. The static list and SSR pages also depend on the deployed functions.

Run the test suites by file (the directory form does not work here):

```bash
node --test tests/blog-lib.test.js tests/blog-public.test.js tests/blog-agent.test.js tests/routes.test.js
```

`tests/routes.test.js` emulates the `vercel.json` rewrites on a local HTTP
server, so `/admin/blog`, `/blog`, `/blog/:slug` and `/sitemap.xml` are exercised
without deploying. Its Supabase calls are mocked.

Two read-only verification scripts are included:

```bash
node scripts/verify-supabase.js   # checks blogs table + blog-images bucket
node scripts/verify-ai.js         # real AI provider call; BLOCKED without AI_API_KEY
```

`verify-ai.js` mocks only Supabase auth/REST and sends the actual request to the
configured AI provider, so a PASS means the real AI path works. A `BLOCKED`
result means no key was set and nothing was sent to a provider. A `FAIL` result
now includes the provider status and message (for example
`AI provider error (400): Please pass a valid API key`) without exposing the key.

## Deployment

The site is deployed with **Vercel** from the `main` branch. Push to `main` and Vercel redeploys automatically.
`vercel.json` rewrites `/admin/blog` → `/admin.html`, `/blog` → `/blog.html`,
`/blog/:slug` → `api/blog.js` and `/sitemap.xml` → `api/sitemap.js`; do not
re-add a static `sitemap.xml` or it will shadow the dynamic one.

## Contact

- Email: soniyadhull27@gmail.com
- LinkedIn: https://www.linkedin.com/in/soniya-dhull-9373a743a
- GitHub: https://github.com/soniyadhull
