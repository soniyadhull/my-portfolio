'use strict';

const {
  supabaseRest,
  isVisiblePost,
  renderBlogPostPage,
  renderErrorPage,
  sendHtml,
  sendJson
} = require('./_lib');

function getSlug(req) {
  let slug = req.query && req.query.slug;
  if (Array.isArray(slug)) slug = slug[0];
  if (!slug) {
    try {
      const pathname = new URL(req.url, 'https://portfolio.local').pathname;
      const match = pathname.match(/\/blog\/([^/?#]+)/);
      if (match) slug = decodeURIComponent(match[1]);
    } catch (err) {
      slug = '';
    }
  }
  return String(slug || '').trim().toLowerCase();
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  const slug = getSlug(req);
  if (!slug || !/^[a-z0-9-]{1,120}$/.test(slug)) {
    return sendHtml(res, 404, renderErrorPage(404, 'Blog post not found.'), 0);
  }

  try {
    let post = null;
    const rows = await supabaseRest('blogs', {
      select: 'title,slug,status,published_at,scheduled_at,canonical_url,meta_title,meta_description,excerpt,cover_image_url,image_alt,content_md,faqs,internal_links,tags,hide_from_google,updated_at,author_name,word_count,reading_time,language,category',
      slug: 'eq.' + slug,
      limit: '1'
    });
    if (Array.isArray(rows) && rows.length) post = rows[0];

    if (!post || !isVisiblePost(post)) {
      return sendHtml(res, 404, renderErrorPage(404, 'This blog post is not available.'), 0);
    }

    if (req.method === 'HEAD') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
      return res.end();
    }

    return sendHtml(res, 200, renderBlogPostPage(post), 60);
  } catch (err) {
    if (err.status === 404) {
      return sendHtml(res, 404, renderErrorPage(404, 'Blog post not found.'), 0);
    }
    console.error('blog render error:', err.message);
    return sendHtml(res, 500, renderErrorPage(500, 'The blog could not load right now.'), 0);
  }
};
