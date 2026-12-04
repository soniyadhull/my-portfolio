# agent.md — Soniya Dhull Portfolio + Admin Panel

> Quick Hinglish note: Ye file project ka pura map hai. Isme code kahan hai,
> Supabase kaise connected hai, login/403 problem ka fix, aur daily kaam
> (daily tasks + log) likhne ka format diya gaya hai. Kaam khatam karne ke baad
> neeche "Daily Work Log" me entry add karo.

---

## 1. Project Overview

A static portfolio website with a Supabase-powered admin panel.

- **Public website:** `index.html` (single-file site: HTML + CSS + JS + images)
- **Admin panel:** `admin.html` + `admin.js` + `admin.css`
- **Admin URL:** `/admin.html` (`/admin/` redirects to `/admin.html`)
- **Backend:** Supabase (Postgres + Auth + Storage + Row Level Security)
- **Admin login:** Supabase Auth email + password
- **Allowed admin email:** `soniyadhull09@gmail.com` (from `config.js`)

There is no build step, no npm install, and no framework. Everything runs directly
in the browser using ES modules.

---

## 2. File Map

| File | Purpose |
| --- | --- |
| `index.html` | Public portfolio. Loads content from Supabase and falls back to a 24h localStorage cache. Also contains the "Say Hello" form which inserts into `messages`. |
| `admin.html` | Admin panel layout: login screen, sidebar, dashboard, all edit forms, modals, SVG icons. |
| `admin.css` | All admin panel styling. Colours are controlled by the `:root` variables (`--navy`, `--royal`, `--sky`, `--glass`, etc.) and the component rules below them. |
| `admin.js` | All admin logic: Supabase client, auth, CRUD for every section, image upload/resize, messages, dashboard stats. |
| `config.js` | Supabase URL, publishable (anon) key, admin email. Shared by `index.html` and `admin.js`. |
| `assets/` | Extracted site images, SVG favicon, and Open Graph image source. |
| `sitemap.xml` | XML sitemap for the public homepage. |
| `robots.txt` | Crawl rules; disallows admin, old copy, Supabase, and config. |
| `admin/index.html` | Tiny noindex redirect to `../admin.html`. |
| `supabase/setup.sql` | Creates all tables, indexes, RLS policies, storage policies, and grants. Run first on a new project. |
| `supabase/seed.sql` | Inserts default content (hero, about, skills, tools, projects, education, FAQs, etc.). |
| `supabase/fix_rls.sql` | Re-creates RLS policies + storage policies + grants (idempotent repair script). |
| `supabase/fix_permissions.sql` | **Fixes the 403/401 `permission denied for table` error.** Grants only. |
| `README.txt` | Old plain-text notes for the original single-file site. |
| `soniya-portfolio/` | Older copy of the site. Not used by the current admin setup. |
| `soniya-portfolio.zip` | Backup archive. |

---

## 3. Supabase Connection

### 3.1 Credentials

Defined in `config.js`:

```js
export const SUPABASE_URL = "https://riwzykmxgmzkigbfufde.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_mvI6unEA1s_lCR-wJ7oYxw_FEoO-ym7";
export const ADMIN_EMAIL = "soniyadhull09@gmail.com";
```

- Supabase project ref: `riwzykmxgmzkigbfufde`
- The key is a **publishable/anon key**. It is safe to ship in frontend code.
  **Never** put the `service_role` key in this repo or in the browser.
- The admin email is also enforced server-side in the RLS policies, not only in JS.

### 3.2 How the client is created

`index.html` (inside `<script type="module">`):

```js
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.3/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```

`admin.js`:

```js
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.3/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY, ADMIN_EMAIL } from './config.js';
```

### 3.3 Auth flow (admin.js)

1. `initSupabase()` creates the client.
2. It registers `supabase.auth.onAuthStateChange(...)` **before** reading the session.
3. `supabase.auth.getSession()` checks for an existing session.
4. If a session exists → `checkAdminAccess()`.
5. Login form → `supabase.auth.signInWithPassword({ email, password })`.
6. `checkAdminAccess()` compares the logged-in email with `ADMIN_EMAIL`.
7. Match → `hideLoginScreen()` then `loadDashboard()`.
8. No match → sign out and show the login screen.
9. `signOut()` (logout button) → `SIGNED_OUT` event → login screen.

Important implementation notes (already applied):

- Supabase methods are **not** called directly/awaited inside the
  `onAuthStateChange` callback (that can deadlock). The callback uses
  `setTimeout(() => checkAdminAccess(), 0)`.
- `checkAdminAccess()` has an `adminCheckRunning` guard so it cannot run twice
  at the same time.
- The login button has a double-submit guard.
- `loadDashboard()` checks `result.error` manually because Supabase returns
  `{ data, error }` instead of throwing.
- `authErrorMessage()` turns error `42501` / "permission denied" into a clear
  instruction to run `supabase/fix_permissions.sql`.

---

## 4. Database Schema

All tables are in schema `public` and have Row Level Security (RLS) enabled.

| Table | Columns (main) | Public read | Admin write |
| --- | --- | --- | --- |
| `site_settings` | `key` (PK), `value` jsonb, `updated_at` | yes | yes |
| `nav_links` | `id`, `label`, `href`, `visible`, `sort_order` | visible only | yes |
| `skills` | `id`, `name`, `icon`, `visible`, `sort_order` | visible only | yes |
| `tools` | `id`, `name`, `subtitle`, `logo_url`, `visible`, `sort_order` | visible only | yes |
| `education` | `id`, `title`, `status`, `place`, `description`, `visible`, `sort_order` | visible only | yes |
| `projects` | `id`, `title`, `description`, `tag`, `image_url`, `live_url`, `view_url`, `visible`, `sort_order` | visible only | yes |
| `faqs` | `id`, `question`, `answer`, `visible`, `sort_order` | visible only | yes |
| `messages` | `id`, `name`, `email`, `message`, `is_read`, `created_at` | no (insert only) | yes |

`site_settings` keys used by the site: `hero`, `about`, `contact`, `footer`,
`goals`, `hero_photo`, `about_photo`.

Storage bucket: **`project-images`** (public read, admin write). Also used for
hero/about photos.

### 4.1 RLS vs GRANT (very important)

Two separate layers:

- **RLS policies** = *which rows* a role may see/change.
- **GRANTs** = *whether* a role may access the table at all.

If a table has perfect RLS policies but no GRANT, Supabase returns:

```
401/403  {"code":"42501","message":"permission denied for table projects"}
```

This is exactly the bug that made login look broken: the login itself succeeded,
but every dashboard query failed with 403.

---

## 5. The Login / 403 Bug — Root Cause & Fix

### What the console showed

```
[DEBUG] Admin check: { userEmail: 'soniyadhull09@gmail.com', adminEmail: '...', match: true }
HEAD .../rest/v1/projects?select=*&visible=eq.true 403 (Forbidden)
HEAD .../rest/v1/messages?select=* 403 (Forbidden)
```

Auth was fine. The data API was denied because the `anon` / `authenticated`
roles were missing table privileges.

### The fix (one time, in Supabase)

1. Open **Supabase Dashboard → SQL Editor → New query**.
2. Paste the contents of `supabase/fix_permissions.sql`.
3. Click **Run**.
4. Hard-reload the admin page (`Ctrl+Shift+R`) and log in again.

If tables/policies are also missing, run in this order:

```
1) supabase/setup.sql
2) supabase/seed.sql
3) supabase/fix_permissions.sql
```

Verify from a terminal (should return `200` and `[]` or data, not 401/403):

```bash
curl -i "https://riwzykmxgmzkigbfufde.supabase.co/rest/v1/projects?select=*&visible=eq.true" \
  -H "apikey: sb_publishable_mvI6unEA1s_lCR-wJ7oYxw_FEoO-ym7" \
  -H "Authorization: Bearer sb_publishable_mvI6unEA1s_lCR-wJ7oYxw_FEoO-ym7"
```

### Other login requirements

- The user `soniyadhull09@gmail.com` must exist in **Supabase → Authentication → Users**.
- The password must be set/correct there (or use "Send password recovery").
- If email confirmation is enabled, the user must be confirmed.
- `ADMIN_EMAIL` in `config.js` and the email inside the RLS policies must match
  (case-insensitive; policies compare the JWT email exactly, so keep it lowercase
  and identical).

---

## 6. Admin Panel Sections

Sidebar sections in `admin.html` and their handlers in `admin.js`:

| Section (`data-section`) | What it edits | Supabase table |
| --- | --- | --- |
| `dashboard` | Stat counters + quick actions | counts from all tables |
| `hero-nav` | Hero text, rotating phrases, side cards, marquee, nav links | `site_settings` (`hero`), `nav_links` |
| `about` | About heading/paragraphs/tags + about photo | `site_settings` (`about`, `about_photo`), storage |
| `skills` | Skills list with icons | `skills` |
| `tools` | AI/digital tools + logos | `tools`, storage |
| `projects` | Project cards + images | `projects`, storage |
| `education` | Education entries | `education` |
| `faqs` | FAQ question/answer list | `faqs` |
| `contact-footer` | Email, LinkedIn, GitHub, footer text | `site_settings` (`contact`, `footer`) |
| `messages` | Read/unread, reply, delete, pagination (20/page) | `messages` |

Other admin features:

- Image resize before upload (max 1600px, JPEG quality 0.85).
- Unsaved-changes warning (`beforeunload` + modal).
- Toast notifications.
- Confirm modal for deletes.
- Sort order + visible toggles for lists.

### 6.1 Theme & Icons

All colours live in the `:root` block at the top of `admin.css`
(`--navy`, `--navy-2`, `--royal`, `--sky`, `--mist`, `--ice`, `--text`,
`--muted`, `--glass`, `--glass-border`). Change those variables to re-theme the
panel; component rules below them use the variables.

Dashboard/stat icons are inline SVG symbols in `admin.html` (`<defs>` sprite).
Dashboard icon IDs:

- `#i-projects` — briefcase
- `#i-messages` — chat bubble with lines
- `#i-mail-unread` — envelope with notification dot
- `#i-skills` — sparkles
- `#i-tools` — wrench
- `#i-grad` — graduation cap

`.stat-icon` in `admin.css` sets `fill: none`, `stroke: currentColor`,
`stroke-width: 1.8` and 13px padding, so new symbols should be stroke-style
24×24 paths. Sidebar and quick-action buttons reuse the same IDs.

---

## 7. How to Run Locally

ES modules and `import` do not work from `file://`. Use a local HTTP server.

```bash
# from the project root
python3 -m http.server 5500
```

Then open:

- Public site: `http://localhost:5500/index.html`
- Admin: `http://localhost:5500/admin.html`

In GitHub Codespaces, forward/open port `5500` and use the generated
`https://<codespace>-5500.app.github.dev/...` URL.

> The favicon 404 in the console is harmless. Add a `favicon.ico` if you want
> to remove it.

---

## 8. Deployment

Static hosting is enough (Netlify, Vercel, GitHub Pages, Cloudflare Pages).

- Publish the repo root (not `soniya-portfolio/`).
- Make sure `config.js` is deployed next to `admin.html`.
- Canonical production URL: `https://my-portfolio-blush-three.vercel.app/`.
  Update canonical, OG/Twitter URLs, sitemap, and robots if the domain changes.
- `admin.html` and `admin/index.html` have `noindex, nofollow`; the admin page
  is still public, so real protection comes from Supabase Auth + RLS.
- GitHub Pages project sites serve `robots.txt` under `/my-portfolio/robots.txt`,
  but crawlers only read the domain root. Submit `sitemap.xml` in Google Search
  Console; the `noindex` meta tags remain the reliable admin protection.
- Do not add the Supabase `service_role` key anywhere.

---

## 9. Daily Work

### 9.1 Daily checklist

Copy this each day and tick items off:

```
[ ] Open admin panel and confirm login works
[ ] Dashboard stats load (no 403/401 in console)
[ ] Check unread messages and reply/delete
[ ] Update any content that changed (hero/about/skills/tools/projects/education/FAQ/contact)
[ ] Upload images and confirm they appear on the public site
[ ] Open public site in a new tab and verify content
[ ] Commit changes with a short message
[ ] Add an entry to the Daily Work Log below
```

### 9.2 Daily Work Log

Add a new entry **after finishing the day's work** (newest at the top).
Keep it short and concrete.

**Template**

```md
### YYYY-MM-DD
- Done:
- Fixed:
- Pending / Next:
- Notes:
```

**Log**

### 2026-12-04 (personal-brand SEO)
- Done: Optimized homepage title, meta description, H1 `aria-label`/hero copy, Person/WebSite/ProfilePage JSON-LD, Open Graph/Twitter metadata and image alt text for "Soniya Dhull" and "Soniya Dhull Portfolio".
- Changed: Updated `sitemap.xml` lastmod to 2026-12-04 and validated canonical/sitemap/robots still use the Vercel domain.
- Pending / Next: Re-submit `https://my-portfolio-blush-three.vercel.app/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
- Notes: Google verification meta and admin noindex rules are unchanged; keep the Vercel URL as canonical.

### 2026-12-02 (3D hero)
- Done: Added an interactive Three.js 3D hero behind the existing content: a particle field, pointer parallax and scroll response.
- Changed: Removed the floating 3D geometry from the hero (kept the particle field) and restored the rotating CSS arc around the hero photo.
- Changed: `index.html` hero now includes `#heroCanvas`; added a `modulepreload` for Three.js, responsive canvas styling and reduced-motion handling. WebGL falls back to the CSS hero if Three.js or WebGL is unavailable.
- Pending / Next: Pre-existing Supabase duplicate rows and JSON-string settings still prevent live content from rendering cleanly, so the curated static content remains the source of truth.
- Links: Added portfolio + admin links to `README.md` and pushed to `soniyadhull/my-portfolio`. GitHub Pages must be enabled once in **Settings → Pages** (the current GitHub token cannot change repo settings / Pages via the API).
- Notes: Particle count is lowered on small screens; rendering pauses while the hero is off-screen or the tab is hidden.

### 2026-11-30 (SEO)
- Done: Added static SEO metadata (unique title/description, canonical, OG/Twitter, Person/WebSite/ProfilePage/ItemList/FAQ JSON-LD); kept a single H1.
- Changed: Extracted 12 inline base64 images to `assets/img/`, added width/height, lazy loading, `decoding="async"`, hero `fetchpriority="high"` + preload; added preconnects for Supabase and jsDelivr.
- Added: `sitemap.xml`, `robots.txt`, SVG favicon; `noindex, nofollow` on admin and the old `soniya-portfolio` copy; fixed the admin redirect to relative `../admin.html`.
- Pending / Next: Commit/push the site files and enable GitHub Pages so the canonical URL goes live, then submit the sitemap in Search Console.
- Notes: `robots.txt` lives under the project path; GitHub Pages project sites need manual sitemap submission because the domain-root `robots.txt` is not controlled by this repo.

### 2026-11-30
- Done: Started the local server on port 5500 and made the Codespaces port public.
- Changed: Dashboard stat icons (Projects, Messages, Unread, Skills, Tools) replaced with new stroke SVG symbols; sidebar + quick actions updated to match; `.stat-icon` polished (padding, stroke, hover lift).
- Pending / Next: Verify icons render on `/admin.html` after a hard reload.
- Notes: New icon IDs are listed in section 6.1.

### 2026-11-28
- Done: Diagnosed admin login issue.
- Fixed: Root cause was missing table GRANTs, not auth. Added `supabase/fix_permissions.sql`, added grants to `setup.sql` / `fix_rls.sql`, hardened `admin.js` auth flow and error messages. Then fixed the login screen not hiding: `.login-screen { display: grid }` / `.admin-app { display: flex }` were overriding the HTML `hidden` attribute; added `[hidden] { display: none !important; }` to `admin.css`.
- Theme: Changed admin panel to a dark blue + light blue palette (dark topbar/sidebar, light blue page and cards).
- Pending / Next: Hard-reload `/admin.html`, log in, and verify dashboard stats + messages load.
- Notes: Auth was succeeding all along (`match: true`); REST calls returned `42501 permission denied for table ...`.

---

## 10. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Login succeeds but panel looks empty / console 403 | Missing GRANTs | Run `supabase/fix_permissions.sql` |
| `permission denied for table X` (code `42501`) | Same as above | Run `supabase/fix_permissions.sql` |
| Login says "Invalid login credentials" | Wrong password or user missing | Check Supabase Auth users, reset password |
| "Access denied: not authorized admin" | Logged-in email ≠ `ADMIN_EMAIL` | Use the admin email or update `config.js` + RLS policies |
| Login succeeds but login screen stays visible | CSS `display: grid/flex` overrides the `hidden` attribute | Keep `[hidden] { display: none !important; }` in `admin.css` |
| Public site shows old content | 24h localStorage cache | Hard reload or clear site data |
| Images upload fails | Storage bucket/policies missing | Run `setup.sql` or `fix_rls.sql` (creates `project-images` bucket + policies) |
| `favicon.ico 404` | No favicon file | Harmless; optionally add one |
| `file://` import error | ES modules need HTTP | Run `python3 -m http.server 5500` |

---

## 11. Rules for Agents / Editors

- Read `config.js` first; never hardcode credentials elsewhere.
- Never commit `service_role` keys or `.env` secrets.
- Keep the no-build, vanilla JS style. Do not add a framework/bundler unless asked.
- Use `escapeHtml()` before injecting user data into HTML.
- After changing SQL policies, update **both** `setup.sql` and `fix_rls.sql` so
  fresh installs and repairs stay in sync.
- After changing auth logic, run a syntax check:
  `cp admin.js /tmp/admin_check.mjs && node --check /tmp/admin_check.mjs`
- Add a Daily Work Log entry after any non-trivial change.
