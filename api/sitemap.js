'use strict';

const { SITE_URL, listVisiblePosts } = require('./_lib');

function escapeXml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function dateOnly(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    return res.end('Method not allowed');
  }

  const now = new Date();
  const staticPages = [
    { loc: SITE_URL + '/', lastmod: dateOnly(now), changefreq: 'monthly', priority: '1.0' },
    { loc: SITE_URL + '/blog.html', lastmod: dateOnly(now), changefreq: 'weekly', priority: '0.9' }
  ];

  let posts = [];
  try {
    posts = await listVisiblePosts('slug,status,published_at,scheduled_at,updated_at,hide_from_google');
  } catch (err) {
    console.error('sitemap post fetch failed:', err.message);
  }

  const blogPages = posts
    .filter((post) => post.hide_from_google !== true)
    .map((post) => ({
      loc: SITE_URL + '/blog/' + encodeURIComponent(post.slug),
      lastmod: dateOnly(post.updated_at || post.published_at || post.scheduled_at),
      changefreq: 'monthly',
      priority: '0.8'
    }));

  const urls = staticPages.concat(blogPages);
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls.map((url) => [
      '  <url>',
      '    <loc>' + escapeXml(url.loc) + '</loc>',
      url.lastmod ? '    <lastmod>' + escapeXml(url.lastmod) + '</lastmod>' : '',
      url.changefreq ? '    <changefreq>' + escapeXml(url.changefreq) + '</changefreq>' : '',
      url.priority ? '    <priority>' + escapeXml(url.priority) + '</priority>' : '',
      '  </url>'
    ].filter(Boolean).join('\n')).join('\n'),
    '</urlset>'
  ].join('\n');

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  if (req.method === 'HEAD') return res.end();
  return res.end(body);
};
