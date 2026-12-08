'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { renderBlogPostPage } = require('../api/_lib.js');
const sitemapHandler = require('../api/sitemap.js');

test('public blog rendering includes canonical, social, structured and noindex metadata', () => {
  const html = renderBlogPostPage({
    title: 'A practical guide to building a better student portfolio',
    slug: 'practical-guide-student-portfolio',
    status: 'published',
    published_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-02T10:00:00.000Z',
    canonical_url: 'https://wrong.example/not-this-post',
    meta_title: 'Practical guide for every student portfolio',
    meta_description: 'A practical guide with useful ideas for students planning, building and improving a portfolio website with clear steps and helpful examples.',
    excerpt: 'A practical guide for students.',
    content_md: '## Introduction\n\nA useful article for students.',
    cover_image_url: 'https://example.com/cover.jpg',
    image_alt: 'Students building a portfolio website',
    author_name: 'Soniya Dhull',
    word_count: 850,
    reading_time: 5,
    language: 'English',
    category: 'Web Development',
    tags: ['portfolio', 'students', 'web design'],
    faqs: [],
    internal_links: [],
    hide_from_google: true,
    experience_notes: ['Private note that must not appear'],
    facts_to_check: ['Private fact that must not appear']
  });

  assert.match(html, /<meta name="robots" content="noindex, nofollow, noarchive, nosnippet">/);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)">/);
  assert.ok(canonical);
  assert.match(canonical[1], /\/blog\/practical-guide-student-portfolio$/);
  assert.doesNotMatch(canonical[1], /wrong\.example/);
  assert.match(html, /property="og:url"/);
  assert.match(html, /name="twitter:title"/);
  assert.match(html, /"@type":"BlogPosting"/);
  assert.match(html, /Published /);
  assert.match(html, /Updated /);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.match(html, /A useful article for students/);
  assert.doesNotMatch(html, /Private note that must not appear|Private fact that must not appear/);
});

test('sitemap excludes noindex posts and includes published posts', async (t) => {
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });
  global.fetch = async () => new Response(JSON.stringify([
    { slug: 'public-post', status: 'published', published_at: '2026-12-01T10:00:00.000Z', hide_from_google: false },
    { slug: 'hidden-post', status: 'published', published_at: '2026-12-01T10:00:00.000Z', hide_from_google: true }
  ]), { status: 200, headers: { 'Content-Type': 'application/json' } });

  const response = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(body) { this.body = body; }
  };
  await sitemapHandler({ method: 'GET' }, response);

  assert.equal(response.statusCode, 200);
  assert.match(response.body, /\/blog\/public-post/);
  assert.doesNotMatch(response.body, /\/blog\/hidden-post/);
});

const blogHandler = require('../api/blog.js');

function blogPost(overrides) {
  return Object.assign({
    title: 'A practical guide to building a better student portfolio',
    slug: 'practical-guide-student-portfolio',
    status: 'published',
    published_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-02T10:00:00.000Z',
    canonical_url: '',
    meta_title: 'Practical student portfolio guide | Soniya Dhull',
    meta_description: 'A practical guide with useful ideas for students planning, building and improving a portfolio website with clear steps and helpful examples.',
    excerpt: 'A practical guide for students.',
    content_md: '## Introduction\n\nA useful article for students.',
    cover_image_url: 'https://example.com/cover.jpg',
    image_alt: 'Students building a portfolio website together',
    author_name: 'Soniya Dhull',
    word_count: 850,
    reading_time: 5,
    language: 'English',
    category: 'Web Development',
    tags: ['portfolio', 'students'],
    faqs: [],
    internal_links: [],
    hide_from_google: false
  }, overrides || {});
}

function blogRes() {
  return {
    statusCode: 0,
    headers: {},
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(body) { this.body = body || ''; }
  };
}

async function runBlogHandler(t, slug, post) {
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });
  global.fetch = async () => new Response(JSON.stringify(post ? [post] : []), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
  const res = blogRes();
  await blogHandler({ method: 'GET', url: '/blog/' + slug, query: { slug }, headers: {} }, res);
  return res;
}

test('renders FAQPage structured data when FAQs exist', () => {
  const html = renderBlogPostPage(blogPost({
    faqs: [
      { question: 'Who is this for?', answer: 'Students building a first portfolio.' },
      { question: 'Is it free?', answer: 'You can start with free hosting.' }
    ]
  }));
  assert.match(html, /"@type":"FAQPage"/);
  assert.match(html, /"@type":"Question"/);
  assert.match(html, /"@type":"Answer"/);
  assert.match(html, /rel="canonical" href="[^"]*\/blog\/practical-guide-student-portfolio"/);
});

test('SSR handler hides drafts and future scheduled posts but shows due posts', async (t) => {
  const draft = await runBlogHandler(t, 'draft-post', blogPost({ slug: 'draft-post', status: 'draft', published_at: null }));
  assert.equal(draft.statusCode, 404);

  const future = await runBlogHandler(t, 'future-post', blogPost({ slug: 'future-post', status: 'scheduled', published_at: null, scheduled_at: '2099-01-01T00:00:00.000Z' }));
  assert.equal(future.statusCode, 404);

  const due = await runBlogHandler(t, 'due-post', blogPost({ slug: 'due-post', status: 'scheduled', published_at: null, scheduled_at: '2020-01-01T00:00:00.000Z' }));
  assert.equal(due.statusCode, 200);
  assert.match(due.body, /BlogPosting/);

  const missing = await runBlogHandler(t, 'missing-post', null);
  assert.equal(missing.statusCode, 404);
});

test('SSR handler keeps hide-from-Google posts public but noindex', async (t) => {
  const hidden = await runBlogHandler(t, 'hidden-post', blogPost({ slug: 'hidden-post', hide_from_google: true }));
  assert.equal(hidden.statusCode, 200);
  assert.match(hidden.body, /noindex, nofollow/);
  assert.match(hidden.body, /"@type":"BlogPosting"/);
});

test('SSR handler rejects non-GET methods', async () => {
  const res = blogRes();
  await blogHandler({ method: 'POST', url: '/blog/x', query: { slug: 'x' }, headers: {} }, res);
  assert.equal(res.statusCode, 405);
});
