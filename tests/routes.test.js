'use strict';

// Local production-routing emulation.
// This applies vercel.json rewrites on a real HTTP server and calls the same
// API handlers Vercel uses. It does not deploy anything.
// Supabase is mocked here; these tests do NOT verify a live database.

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const vercel = require('../vercel.json');
const blogHandler = require('../api/blog.js');
const sitemapHandler = require('../api/sitemap.js');

const PUBLISHED = {
  title: 'A practical student portfolio guide for beginners',
  slug: 'student-portfolio-guide',
  status: 'published',
  published_at: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-02T10:00:00.000Z',
  canonical_url: '',
  meta_title: 'Student portfolio guide | Soniya Dhull',
  meta_description: 'A practical guide with useful ideas for students planning, building and improving a portfolio website with clear steps and helpful examples.',
  excerpt: 'A practical guide for students.',
  content_md: '## Introduction\n\nA useful article for students who want to build a portfolio.',
  cover_image_url: 'https://example.com/cover.jpg',
  image_alt: 'Students building a portfolio website together',
  author_name: 'Soniya Dhull',
  word_count: 850,
  reading_time: 5,
  language: 'English',
  category: 'Web Development',
  tags: ['portfolio', 'students'],
  faqs: [{ question: 'Who is this for?', answer: 'Students building a first portfolio.' }],
  internal_links: [],
  hide_from_google: false
};

const HIDDEN = Object.assign({}, PUBLISHED, {
  title: 'A hidden test post about student portfolios',
  slug: 'hidden-post',
  hide_from_google: true
});

const DRAFT = Object.assign({}, PUBLISHED, {
  title: 'A draft post that must never be public',
  slug: 'draft-post',
  status: 'draft',
  published_at: null
});

const FUTURE = Object.assign({}, PUBLISHED, {
  title: 'A future scheduled post about portfolios',
  slug: 'future-post',
  status: 'scheduled',
  published_at: null,
  scheduled_at: '2099-01-01T00:00:00.000Z'
});

const DUE = Object.assign({}, PUBLISHED, {
  title: 'A scheduled post whose time has arrived',
  slug: 'due-post',
  status: 'scheduled',
  published_at: null,
  scheduled_at: '2020-01-01T00:00:00.000Z'
});

const ALL_POSTS = [PUBLISHED, HIDDEN, DRAFT, FUTURE, DUE];

function jsonResponse(body) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

function startSupabaseMock() {
  const original = global.fetch;
  global.fetch = async (url, options) => {
    const target = String(url);
    if (target.includes('/rest/v1/blogs')) {
      const parsed = new URL(target);
      const slug = parsed.searchParams.get('slug');
      if (slug && slug.startsWith('eq.')) {
        const wanted = slug.slice(3);
        const match = ALL_POSTS.filter((post) => post.slug === wanted);
        return jsonResponse(match);
      }
      return jsonResponse(ALL_POSTS);
    }
    return original(url, options);
  };
  return () => { global.fetch = original; };
}

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8'
};

function serveStatic(res, filePath) {
  try {
    const body = fs.readFileSync(filePath);
    res.statusCode = 200;
    res.setHeader('Content-Type', CONTENT_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream');
    return res.end(body);
  } catch (err) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Not found');
  }
}

// Apply the same rewrite table as vercel.json (exact paths and :slug params).
function matchRewrite(pathname) {
  for (const rewrite of vercel.rewrites) {
    const source = rewrite.source;
    if (source.includes(':')) {
      const pattern = new RegExp('^' + source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:[A-Za-z0-9_]+/g, '([^/]+)') + '$');
      const match = pathname.match(pattern);
      if (match) {
        const params = {};
        const names = [...source.matchAll(/:([A-Za-z0-9_]+)/g)].map((m) => m[1]);
        names.forEach((name, index) => { params[name] = decodeURIComponent(match[index + 1]); });
        return { destination: rewrite.destination, params };
      }
    } else if (source === pathname) {
      return { destination: rewrite.destination, params: {} };
    }
  }
  return null;
}

function createApp() {
  return http.createServer((req, res) => {
    const fullUrl = new URL(req.url, 'http://127.0.0.1');
    const pathname = fullUrl.pathname;
    const rewrite = matchRewrite(pathname);

    if (rewrite) {
      if (rewrite.destination === '/admin.html') return serveStatic(res, path.join(ROOT, 'admin.html'));
      if (rewrite.destination === '/blog.html') return serveStatic(res, path.join(ROOT, 'blog.html'));
      if (rewrite.destination.startsWith('/api/blog?')) {
        req.query = rewrite.params;
        return blogHandler(req, res);
      }
      if (rewrite.destination === '/api/sitemap') return sitemapHandler(req, res);
    }

    if (pathname.startsWith('/api/')) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.end('{"error":"not found"}');
    }

    const staticTarget = path.join(ROOT, pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, ''));
    if (!staticTarget.startsWith(ROOT)) {
      res.statusCode = 400;
      return res.end('Bad request');
    }
    return serveStatic(res, staticTarget);
  });
}

async function withServer(t, fn) {
  const restoreFetch = startSupabaseMock();
  const server = createApp();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = 'http://127.0.0.1:' + port;
  t.after(() => new Promise((resolve) => server.close(resolve)));
  t.after(restoreFetch);
  return fn(base);
}

test('vercel.json declares every required blog route', () => {
  const map = Object.fromEntries(vercel.rewrites.map((rewrite) => [rewrite.source, rewrite.destination]));
  assert.equal(map['/admin/blog'], '/admin.html');
  assert.equal(map['/admin/blog/'], '/admin.html');
  assert.equal(map['/blog'], '/blog.html');
  assert.equal(map['/blog/'], '/blog.html');
  assert.equal(map['/blog/:slug'], '/api/blog?slug=:slug');
  assert.equal(map['/sitemap.xml'], '/api/sitemap');
});

test('static blog files exist and the old static sitemap is removed', () => {
  for (const file of ['admin.html', 'blog.html', 'blog-lib.js', 'blog.js', 'blog-admin.js', 'blog.css', 'blog-admin.css']) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), file + ' should exist');
  }
  for (const file of ['api/_lib.js', 'api/blog.js', 'api/blog-agent.js', 'api/sitemap.js', 'supabase/blog_setup.sql']) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), file + ' should exist');
  }
  assert.equal(fs.existsSync(path.join(ROOT, 'sitemap.xml')), false, 'static sitemap.xml must stay deleted');
});

test('admin and blog pages use absolute asset paths for deep routes', () => {
  const admin = fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8');
  for (const ref of ['/admin.css', '/blog-admin.css', '/blog-lib.js', '/admin.js']) {
    assert.ok(admin.includes(ref), 'admin.html should reference ' + ref);
  }
  const blog = fs.readFileSync(path.join(ROOT, 'blog.html'), 'utf8');
  for (const ref of ['/blog-lib.js', '/blog.js', '/assets/favicon.svg']) {
    assert.ok(blog.includes(ref), 'blog.html should reference ' + ref);
  }
});

test('emulated production routes: /admin/blog, /blog and /blog/:slug', async (t) => {
  await withServer(t, async (base) => {
    const admin = await fetch(base + '/admin/blog');
    assert.equal(admin.status, 200);
    const adminHtml = await admin.text();
    assert.match(adminHtml, /AI Blog Agent/);
    assert.match(adminHtml, /\/admin\.js/);

    const list = await fetch(base + '/blog');
    assert.equal(list.status, 200);
    const listHtml = await list.text();
    assert.match(listHtml, /id="blogGrid"/);

    const post = await fetch(base + '/blog/' + PUBLISHED.slug);
    assert.equal(post.status, 200);
    const postHtml = await post.text();
    assert.match(postHtml, /"@type":"BlogPosting"/);
    assert.match(postHtml, /rel="canonical" href="[^"]*\/blog\/student-portfolio-guide"/);
    assert.match(postHtml, /"@type":"FAQPage"/);
    assert.doesNotMatch(postHtml, /Private note/);

    const head = await fetch(base + '/blog/' + PUBLISHED.slug, { method: 'HEAD' });
    assert.equal(head.status, 200);

    const draft = await fetch(base + '/blog/' + DRAFT.slug);
    assert.equal(draft.status, 404);
    const future = await fetch(base + '/blog/' + FUTURE.slug);
    assert.equal(future.status, 404);

    const due = await fetch(base + '/blog/' + DUE.slug);
    assert.equal(due.status, 200);

    const hidden = await fetch(base + '/blog/' + HIDDEN.slug);
    assert.equal(hidden.status, 200);
    assert.match(await hidden.text(), /noindex, nofollow/);

    const missing = await fetch(base + '/blog/does-not-exist');
    assert.equal(missing.status, 404);
  });
});

test('emulated production routes: dynamic sitemap', async (t) => {
  await withServer(t, async (base) => {
    const response = await fetch(base + '/sitemap.xml');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') || '', /application\/xml/);
    const xml = await response.text();
    assert.match(xml, /\/blog\/student-portfolio-guide/);
    assert.match(xml, /\/blog\/due-post/);
    assert.doesNotMatch(xml, /\/blog\/hidden-post/);
    assert.doesNotMatch(xml, /\/blog\/draft-post/);
    assert.doesNotMatch(xml, /\/blog\/future-post/);
  });
});
