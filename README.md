# Soniya Dhull — Portfolio

Personal portfolio for **Soniya Dhull** — digital marketing, AI tools, content creation, web development and creative projects.

## Links

| Page | Link |
| --- | --- |
| Portfolio | https://soniyadhull.github.io/my-portfolio/ |
| Admin panel | https://soniyadhull.github.io/my-portfolio/admin.html |

> **One-time setup:** this repo’s GitHub Pages site is not enabled yet. Go to
> **Settings → Pages → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
> The links above go live after the first Pages build. The admin panel then needs the
> authorised Supabase account login.
>
> To show the portfolio link on the repository page, add
> `https://soniyadhull.github.io/my-portfolio/` under
> **About → Website**.

## What's inside

- 3D animated hero built with Three.js (floating geometry, particles, mouse parallax, scroll response)
- Featured projects with live demos
- Skills, tools, education, goals, FAQ and contact sections
- Scroll reveals, animated headings, typing effect and fully responsive layout
- Supabase-backed admin panel for editing content and reading messages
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
| `supabase/` | Database setup, seed, RLS and permission scripts |
| `agent.md` | Project map, troubleshooting and daily work log |

## Deployment

The site is deployed with **GitHub Pages** from the `main` branch. Push to `main` and GitHub Pages republishes automatically.

## Contact

- Email: soniyadhull27@gmail.com
- LinkedIn: https://www.linkedin.com/in/soniya-dhull-9373a743a
- GitHub: https://github.com/soniyadhull
