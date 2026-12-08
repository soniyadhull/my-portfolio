import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.3/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const Lib = window.BlogLib;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const grid = document.getElementById('blogGrid');
const searchInput = document.getElementById('blogSearch');
const categoriesEl = document.getElementById('blogCategories');
const countEl = document.getElementById('blogCount');
const topicCountEl = document.getElementById('blogTopicCount');
let posts = [];
let activeCategory = 'all';
let searchTerm = '';

function esc(value) {
  if (Lib) return Lib.escapeHtml(value);
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function safeImage(value) {
  if (Lib) return Lib.safeUrl(value, { imagesOnly: true });
  const text = String(value || '').trim();
  return /^https:\/\//i.test(text) ? text : '';
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fallbackImage(image) {
  image.addEventListener('error', () => {
    if (image.dataset.fallback) return;
    image.dataset.fallback = '1';
    image.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675"><rect width="100%" height="100%" fill="#e8f0ff"/><text x="50%" y="50%" fill="#4d628f" font-family="sans-serif" font-size="30" text-anchor="middle">Soniya Dhull Blog</text></svg>');
  });
}

function renderCategories() {
  const categories = Array.from(new Set(posts.map((post) => String(post.category || '').trim()).filter(Boolean))).sort();
  const buttons = ['all'].concat(categories);
  categoriesEl.innerHTML = buttons.map((category) => (
    '<button type="button" class="blog-category-btn' + (category === activeCategory ? ' is-active' : '') + '" data-category="' + esc(category) + '">' + esc(category === 'all' ? 'All' : category) + '</button>'
  )).join('');
  categoriesEl.querySelectorAll('[data-category]').forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.category;
      renderCategories();
      renderGrid();
    });
  });
}

function renderGrid() {
  const term = searchTerm.toLowerCase();
  const filtered = posts.filter((post) => {
    if (activeCategory !== 'all' && post.category !== activeCategory) return false;
    if (!term) return true;
    return [post.title, post.excerpt, post.meta_description, post.category]
      .some((value) => String(value || '').toLowerCase().includes(term));
  });

  if (!filtered.length) {
    grid.innerHTML = posts.length
      ? '<p class="blog-empty"><b>No matching posts</b>Try another search or category.</p>'
      : '<p class="blog-empty"><b>First post coming soon</b>I am working on practical guides about digital marketing, AI and learning. Check back soon.</p>';
    return;
  }

  grid.innerHTML = filtered.map((post) => {
    const cover = safeImage(post.cover_image_url);
    const image = cover
      ? '<img class="post-card__image" src="' + esc(cover) + '" alt="' + esc(post.image_alt || post.title) + '" loading="lazy" decoding="async" />'
      : '<div class="post-card__image post-card__image--empty" aria-hidden="true">SD</div>';
    const description = String(post.excerpt || post.meta_description || '').slice(0, 155);
    const reading = Number(post.reading_time || 1);
    return '<a class="post-card" href="/blog/' + encodeURIComponent(post.slug) + '">' +
      image +
      '<div class="post-card__body">' +
        '<div class="post-card__top">' +
          '<span class="post-card__category">' + esc(post.category || 'Blog') + '</span>' +
          '<span class="post-card__date">' + esc(formatDate(post.published_at || post.scheduled_at)) + '</span>' +
        '</div>' +
        '<h2>' + esc(post.title || 'Untitled blog') + '</h2>' +
        '<p>' + esc(description) + '</p>' +
        '<span class="post-card__read">Read blog · ' + reading + ' min <svg class="ic"><use href="#i-arrow"/></svg></span>' +
      '</div>' +
    '</a>';
  }).join('');

  grid.querySelectorAll('.post-card__image').forEach(fallbackImage);
}

async function loadPosts() {
  try {
    const { data, error } = await supabase
      .from('blogs')
      .select('title,slug,excerpt,meta_description,cover_image_url,image_alt,category,published_at,scheduled_at,reading_time,status')
      .in('status', ['published', 'scheduled'])
      .order('published_at', { ascending: false })
      .limit(60);
    if (error) throw error;

    const now = Date.now();
    posts = (data || []).filter((post) => {
      if (!post.slug || !post.title) return false;
      if (post.status === 'published') return true;
      return post.status === 'scheduled' && post.scheduled_at && new Date(post.scheduled_at).getTime() <= now;
    });

    countEl.textContent = posts.length;
    topicCountEl.textContent = new Set(posts.map((post) => post.category).filter(Boolean)).size;
    renderCategories();
    renderGrid();
  } catch (err) {
    console.error('Blog list error:', err);
    countEl.textContent = '0';
    topicCountEl.textContent = '0';
    grid.innerHTML = '<p class="blog-empty"><b>Blog is getting ready</b>Posts will appear here once the blog database is connected.</p>';
  }
}

searchInput.addEventListener('input', () => {
  searchTerm = searchInput.value.trim();
  renderGrid();
});

document.getElementById('blogYear').textContent = new Date().getFullYear();
loadPosts();
