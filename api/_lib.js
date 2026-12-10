'use strict';

const BlogLib = require('../blog-lib.js');

const SITE_URL = (process.env.SITE_URL || 'https://my-portfolio-blush-three.vercel.app').replace(/\/+$/, '');
const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://riwzykmxgmzkigbfufde.supabase.co').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_mvI6unEA1s_lCR-wJ7oYxw_FEoO-ym7';
const ADMIN_EMAIL = (process.env.BLOG_ADMIN_EMAIL || process.env.ADMIN_EMAIL || 'soniyadhull09@gmail.com').toLowerCase();
const REQUEST_TIMEOUT = Number(process.env.FETCH_TIMEOUT_MS || 45000);

function absoluteUrl(value) {
  const safe = BlogLib.safeUrl(value);
  if (!safe) return '';
  if (safe.startsWith('/')) return SITE_URL + safe;
  return safe;
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const requested = Number(timeoutMs);
  const limit = Number.isFinite(requested) && requested > 0 ? requested : REQUEST_TIMEOUT;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), limit);
  try {
    return await fetch(url, { ...(options || {}), signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function supabaseRest(path, params, options) {
  const opts = options || {};
  const url = new URL(SUPABASE_URL + '/rest/v1/' + String(path).replace(/^\/+/, ''));
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });
  const response = await fetchWithTimeout(url, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + (opts.token || SUPABASE_ANON_KEY),
      Accept: 'application/json'
    }
  });
  const text = await response.text();
  let payload = null;
  if (text) {
    try { payload = JSON.parse(text); } catch (err) { payload = text; }
  }
  if (!response.ok) {
    const message = payload && payload.message ? payload.message : 'Supabase request failed (' + response.status + ')';
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

async function getUserFromToken(token) {
  if (!token) return null;
  const response = await fetchWithTimeout(SUPABASE_URL + '/auth/v1/user', {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + token
    }
  });
  if (!response.ok) return null;
  return response.json();
}

function isVisiblePost(post, now) {
  if (!post) return false;
  const current = now ? new Date(now).getTime() : Date.now();
  if (post.status === 'published') {
    return !post.published_at || new Date(post.published_at).getTime() <= current;
  }
  if (post.status === 'scheduled') {
    return !!post.scheduled_at && new Date(post.scheduled_at).getTime() <= current;
  }
  return false;
}

async function listVisiblePosts(select) {
  const rows = await supabaseRest('blogs', {
    select: select || '*',
    status: 'in.(published,scheduled)',
    order: 'published_at.desc.nullslast'
  });
  return (Array.isArray(rows) ? rows : []).filter((post) => isVisiblePost(post));
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function languageCode(language) {
  if (language === 'Hindi') return 'hi-IN';
  return 'en-IN';
}

function renderHead(options) {
  const o = options || {};
  const title = BlogLib.escapeHtml(o.title || 'Soniya Dhull Blog');
  const description = BlogLib.escapeHtml(o.description || '');
  const canonical = BlogLib.escapeHtml(o.canonical || SITE_URL);
  const image = BlogLib.escapeHtml(o.image || (SITE_URL + '/assets/img/hero-soniya.jpg'));
  const imageAlt = BlogLib.escapeHtml(o.imageAlt || 'Soniya Dhull portfolio');
  const robots = o.noindex
    ? 'noindex, nofollow, noarchive, nosnippet'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const type = o.type || 'article';
  const tags = Array.isArray(o.tags) ? o.tags : [];

  return [
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>' + title + '</title>',
    '<meta name="description" content="' + description + '">',
    '<meta name="robots" content="' + robots + '">',
    '<link rel="canonical" href="' + canonical + '">',
    '<meta property="og:type" content="' + BlogLib.escapeAttr(type) + '">',
    '<meta property="og:site_name" content="Soniya Dhull Portfolio">',
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:description" content="' + description + '">',
    '<meta property="og:url" content="' + canonical + '">',
    '<meta property="og:image" content="' + image + '">',
    '<meta property="og:image:alt" content="' + imageAlt + '">',
    '<meta property="og:locale" content="' + languageCode(o.language).replace('-', '_') + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + title + '">',
    '<meta name="twitter:description" content="' + description + '">',
    '<meta name="twitter:image" content="' + image + '">',
    '<meta name="twitter:image:alt" content="' + imageAlt + '">',
    o.published ? '<meta property="article:published_time" content="' + BlogLib.escapeAttr(o.published) + '">' : '',
    o.modified ? '<meta property="article:modified_time" content="' + BlogLib.escapeAttr(o.modified) + '">' : '',
    o.author ? '<meta property="article:author" content="' + BlogLib.escapeAttr(o.author) + '">' : '',
    tags.map((tag) => '<meta property="article:tag" content="' + BlogLib.escapeAttr(tag) + '">').join('\n'),
    '<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">',
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    '<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">',
    '<link rel="stylesheet" href="/blog.css">'
  ].filter(Boolean).join('\n');
}

function renderNav() {
  return [
    '<header class="blog-nav">',
    '  <a class="blog-brand" href="/" aria-label="Soniya Dhull portfolio home"><span>SD</span>Soniya Dhull</a>',
    '  <nav class="blog-nav__links" aria-label="Blog navigation">',
    '    <a href="/">Portfolio</a>',
    '    <a href="/blog.html">All Blogs</a>',
    '    <a class="blog-nav__cta" href="/#hello">Say Hello</a>',
    '  </nav>',
    '</header>'
  ].join('\n');
}

function renderFooter() {
  return [
    '<footer class="blog-footer">',
    '  <p>© ' + new Date().getFullYear() + ' Soniya Dhull · <a href="/">Portfolio</a> · <a href="/blog.html">Blog</a></p>',
    '  <p class="blog-footer__note">Written by Soniya Dhull. AI-assisted drafts are reviewed and fact-checked before publishing.</p>',
    '</footer>'
  ].join('\n');
}

function renderBlogPostPage(post) {
  const canonical = BlogLib.canonicalFor(SITE_URL, post.slug);
  const cover = absoluteUrl(post.cover_image_url);
  const description = post.meta_description || post.excerpt || '';
  const contentHtml = BlogLib.renderMarkdown(post.content_md || '');
  const faqs = Array.isArray(post.faqs) ? post.faqs.filter((faq) => faq && faq.question && faq.answer) : [];
  const links = Array.isArray(post.internal_links) ? post.internal_links.filter((link) => link && link.title && BlogLib.safeUrl(link.url)) : [];
  const tags = BlogLib.normalizeTags(post.tags);
  const published = post.published_at || post.scheduled_at;
  const faqHtml = faqs.length ? [
    '<section class="blog-faq" aria-labelledby="blog-faq-title">',
    '  <h2 id="blog-faq-title">Frequently Asked Questions</h2>',
    faqs.map((faq) => '<details><summary>' + BlogLib.escapeHtml(faq.question) + '</summary><p>' + BlogLib.escapeHtml(faq.answer) + '</p></details>').join(''),
    '</section>'
  ].join('\n') : '';
  const linksHtml = links.length ? [
    '<aside class="blog-related" aria-labelledby="blog-related-title">',
    '  <h2 id="blog-related-title">Related reading</h2>',
    '  <ul>' + links.map((link) => '<li><a href="' + BlogLib.escapeAttr(BlogLib.safeUrl(link.url)) + '">' + BlogLib.escapeHtml(link.title) + '</a></li>').join('') + '</ul>',
    '</aside>'
  ].join('\n') : '';

  const blogPosting = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description,
    image: cover ? [cover] : undefined,
    datePublished: published || undefined,
    dateModified: post.updated_at || published || undefined,
    author: { '@type': 'Person', name: post.author_name || 'Soniya Dhull', url: SITE_URL + '/' },
    publisher: { '@type': 'Organization', name: 'Soniya Dhull Portfolio', url: SITE_URL + '/' },
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    url: canonical,
    articleSection: post.category || undefined,
    keywords: tags.length ? tags.join(', ') : undefined,
    wordCount: post.word_count || BlogLib.countWords(post.content_md || ''),
    timeRequired: 'PT' + (post.reading_time || BlogLib.readingTime(post.word_count || 0)) + 'M',
    inLanguage: languageCode(post.language)
  };
  const jsonLd = [blogPosting];
  if (faqs.length) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer }
      }))
    });
  }

  return [
    '<!doctype html>',
    '<html lang="' + (post.language === 'Hindi' ? 'hi' : 'en') + '">',
    '<head>',
    renderHead({
      title: post.meta_title || post.title,
      description,
      canonical,
      image: cover,
      imageAlt: post.image_alt,
      type: 'article',
      noindex: post.hide_from_google === true,
      language: post.language,
      published: published || '',
      modified: post.updated_at || '',
      author: post.author_name || 'Soniya Dhull',
      tags
    }),
    '<script type="application/ld+json">' + JSON.stringify(jsonLd).replace(/</g, '\\u003c') + '</script>',
    '</head>',
    '<body class="blog-page">',
    renderNav(),
    '<main class="blog-main blog-main--post">',
    '  <a class="blog-back" href="/blog.html">← All blogs</a>',
    '  <article class="blog-article">',
    '    <header class="blog-article__head">',
    '      <p class="blog-kicker">' + BlogLib.escapeHtml(post.category || 'Blog') + '</p>',
    '      <h1>' + BlogLib.escapeHtml(post.title) + '</h1>',
    '      <p class="blog-lead">' + BlogLib.escapeHtml(post.excerpt || description) + '</p>',
    '      <div class="blog-meta">',
    '        <span>By ' + BlogLib.escapeHtml(post.author_name || 'Soniya Dhull') + '</span>',
    '        <span>Published ' + BlogLib.escapeHtml(formatDate(published)) + '</span>',
    post.updated_at && post.updated_at !== published
      ? '        <span>Updated ' + BlogLib.escapeHtml(formatDate(post.updated_at)) + '</span>'
      : '',
    '        <span>' + (post.reading_time || BlogLib.readingTime(post.word_count || 0)) + ' min read</span>',
    '      </div>',
    '    </header>',
    cover ? '    <figure class="blog-cover"><img src="' + BlogLib.escapeAttr(cover) + '" alt="' + BlogLib.escapeAttr(post.image_alt || post.title) + '" width="1200" height="630" fetchpriority="high" decoding="async"><figcaption>' + BlogLib.escapeHtml(post.image_alt || '') + '</figcaption></figure>' : '',
    '    <div class="blog-content" id="blogContent">' + contentHtml + '</div>',
    faqHtml,
    linksHtml,
    '    <footer class="blog-author">',
    '      <span class="blog-author__avatar">SD</span>',
    '      <div><strong>Soniya Dhull</strong><p>BA student and aspiring digital marketer exploring AI tools, SEO, content creation and web development.</p></div>',
    '    </footer>',
    '  </article>',
    '</main>',
    renderFooter(),
    '<script>',
    'document.querySelectorAll(".blog-content img,.blog-cover img").forEach(function(img){img.addEventListener("error",function(){if(img.dataset.fallback)return;img.dataset.fallback="1";img.src="data:image/svg+xml,"+encodeURIComponent("<svg xmlns=\\"http://www.w3.org/2000/svg\\" width=\\"1200\\" height=\\"630\\"><rect width=\\"100%\\" height=\\"100%\\" fill=\\"#e8f0ff\\"/><text x=\\"50%\\" y=\\"50%\\" fill=\\"#4d628f\\" font-family=\\"sans-serif\\" font-size=\\"28\\" text-anchor=\\"middle\\">Image unavailable</text></svg>");});});',
    '</script>',
    '</body>',
    '</html>'
  ].filter(Boolean).join('\n');
}

function renderErrorPage(status, message) {
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    renderHead({
      title: status + ' | Soniya Dhull Blog',
      description: message,
      canonical: SITE_URL + '/blog.html',
      noindex: true
    }),
    '</head>',
    '<body class="blog-page">',
    renderNav(),
    '<main class="blog-main blog-main--error">',
    '  <p class="blog-kicker">Error ' + status + '</p>',
    '  <h1>' + BlogLib.escapeHtml(message) + '</h1>',
    '  <p><a class="blog-button" href="/blog.html">Browse all blogs</a></p>',
    '</main>',
    renderFooter(),
    '</body>',
    '</html>'
  ].join('\n');
}

function sendHtml(res, status, html, cacheSeconds) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cacheSeconds ? 'public, s-maxage=' + cacheSeconds + ', stale-while-revalidate=300' : 'no-store');
  res.end(html);
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body); } catch (err) { return {}; }
}

module.exports = {
  SITE_URL,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  ADMIN_EMAIL,
  absoluteUrl,
  fetchWithTimeout,
  supabaseRest,
  getUserFromToken,
  isVisiblePost,
  listVisiblePosts,
  formatDate,
  renderHead,
  renderBlogPostPage,
  renderErrorPage,
  renderNav,
  renderFooter,
  sendHtml,
  sendJson,
  parseBody,
  languageCode
};
