let deps = null;
let client = null;
let user = null;
let posts = [];
let current = null;
let initialized = false;
let dirty = false;
let aiBusy = false;
let autoRetry = null;
let activeTab = 'write';
let coverValidationId = 0;
const el = {};
const SITE_ORIGIN = window.location.origin;
const MAX_IMAGE_BYTES = 300 * 1024;
const STATUS_LABELS = { draft: 'Draft', scheduled: 'Scheduled', published: 'Published' };

function $(id) { return document.getElementById(id); }
function $$(selector, ctx = document) { return Array.from(ctx.querySelectorAll(selector)); }
function esc(value) { return deps ? deps.escapeHtml(value == null ? '' : value) : String(value == null ? '' : value); }

function cacheDom() {
  [
    'blogListView', 'blogList', 'blogEditor', 'blogNotice', 'blogError', 'blogSearch', 'blogStatusFilter',
    'blogNewBtn', 'blogRefreshBtn', 'blogBackBtn', 'blogStatusPill', 'blogSaveState', 'blogStatusText',
    'blogStatusHelp', 'blogSaveBtn', 'blogPublishBtn', 'blogScheduleBtn', 'blogPreviewBtn', 'blogCheckBtn',
    'blogFocusKeyword', 'blogTargetReader', 'blogLanguage', 'blogCategory', 'blogNotesList', 'blogAddNoteBtn',
    'blogCoverFile', 'blogUploadCoverBtn', 'blogRemoveCoverBtn', 'blogCoverUrl', 'blogCoverImg',
    'blogCoverPlaceholder', 'blogImageAlt', 'blogImageAltSeo', 'blogImageNote', 'blogTitleOptions', 'blogTagSuggestions',
    'blogTitleOptionsList', 'blogTitle', 'blogTitleCount', 'blogSlug', 'blogSlugState', 'blogCanonical',
    'blogOutline', 'blogOutlineState', 'blogOutlineBtn', 'blogApproveOutlineBtn', 'blogContent',
    'blogWordInfo', 'blogWriteBtn', 'blogAutoBtn', 'blogAutoProgress', 'blogAutoRetryBtn', 'blogRegenContentBtn', 'blogFillSeoBtn', 'blogFillSeoBtn2',
    'blogCheckBtnSide', 'blogStepOutline', 'blogStepWrite', 'blogScoreBadge', 'blogScoreBadge2',
    'blogScoreBar', 'blogScoreBar2', 'blogChecklist', 'blogPublishHint', 'blogFacts', 'blogFactsChecked',
    'blogFactsCheckedSeo', 'blogMetaTitle', 'blogMetaTitleCount', 'blogMetaDescription',
    'blogMetaDescCount', 'blogExcerpt', 'blogExcerptCount', 'blogTags', 'blogAddFaqBtn', 'blogFaqs',
    'blogAddLinkBtn', 'blogLinks', 'blogScheduledAt', 'blogHideGoogle', 'blogManualRead', 'blogManualImage',
    'blogManualLinks', 'blogManualExperience', 'blogPreviewTitle', 'blogPreviewExcerpt', 'blogPreviewMeta',
    'blogPreviewContent', 'blogTabWrite', 'blogTabSeo', 'blogTabPreview'
  ].forEach((id) => { el[id] = $(id); });
}

function renderTagSuggestions() {
  if (!el.blogTagSuggestions) return;
  el.blogTagSuggestions.innerHTML = existingTags().map((tag) => '<option value="' + esc(tag) + '"></option>').join('');
}

function normalizeTagInputs(value) {
  const list = Array.isArray(value) ? value : String(value || '').split(',');
  return list.map((tag) => BlogLib.wordsFrom(String(tag).replace(/^#+/, '')).join(' ')).filter(Boolean);
}

function existingTags() {
  const seen = new Set();
  return posts.flatMap((post) => Array.isArray(post.tags) ? post.tags : [])
    .map((tag) => BlogLib.normalizeTags([tag])[0])
    .filter((tag) => {
      if (!tag || seen.has(tag)) return false;
      seen.add(tag);
      return true;
    })
    .slice(0, 60);
}

function emptyBlog() {
  return {
    id: null,
    cover_image_validated: false,
    focus_keyword: '',
    experience_notes: ['', '', ''],
    target_reader: '',
    language: 'English',
    category: 'Digital Marketing',
    title: '',
    title_options: [],
    slug: '',
    meta_title: '',
    meta_description: '',
    excerpt: '',
    tags: [],
    cover_image_url: '',
    image_alt: '',
    content_md: '',
    outline: [],
    outline_text: '',
    outline_approved: false,
    faqs: [],
    internal_links: [],
    facts_to_check: [],
    facts_checked: false,
    hide_from_google: false,
    checklist_flags: {},
    status: 'draft',
    scheduled_at: null,
    published_at: null,
    author_name: 'Soniya Dhull',
    word_count: 0,
    reading_time: 1,
    seo_score: 0,
    canonical_url: '',
    created_at: null,
    updated_at: null
  };
}

function normalizeRow(row) {
  const data = Object.assign(emptyBlog(), row || {});
  data.experience_notes = Array.isArray(data.experience_notes) ? data.experience_notes.map(String) : [];
  data.title_options = Array.isArray(data.title_options) ? data.title_options.map(String) : [];
  data.tags = normalizeTagInputs(Array.isArray(data.tags) ? data.tags : []);
  data.tags_input = data.tags.join(', ');
  data.faqs = Array.isArray(data.faqs) ? data.faqs.filter((faq) => faq && (faq.question || faq.answer)) : [];
  data.internal_links = Array.isArray(data.internal_links) ? data.internal_links.filter((link) => link && (link.title || link.url)) : [];
  data.facts_to_check = Array.isArray(data.facts_to_check)
    ? data.facts_to_check.map((fact) => typeof fact === 'string' ? { text: fact, checked: false } : fact).filter((fact) => fact && fact.text)
    : [];
  data.outline = BlogLib.parseOutline(data.outline || data.outline_text || []);
  data.checklist_flags = data.checklist_flags && typeof data.checklist_flags === 'object' ? data.checklist_flags : {};
  data.cover_image_url = data.cover_image_url || '';
  data.cover_image_validated = false;
  data.scheduled_at = data.scheduled_at || null;
  data.published_at = data.published_at || null;
  return data;
}

function clone(value) { return JSON.parse(JSON.stringify(value)); }

function markDirty() {
  if (dirty) return;
  dirty = true;
  if (deps && deps.markUnsaved) deps.markUnsaved();
}

function clearDirty() {
  dirty = false;
  if (deps && deps.markSaved) deps.markSaved();
}

function showError(message) {
  if (!el.blogError) return;
  el.blogError.textContent = message;
  el.blogError.hidden = !message;
}

function showNotice(message) {
  if (!el.blogNotice) return;
  el.blogNotice.textContent = message;
  el.blogNotice.hidden = !message;
}

function clearNotices() {
  showError('');
  showNotice('');
}

function friendlyError(err) {
  const message = String(err && err.message ? err.message : err || 'Something went wrong.');
  if (/relation .*blogs.* does not exist|could not find the table|42P01/i.test(message)) {
    return 'The blogs table is not set up yet. Run supabase/blog_setup.sql in the Supabase SQL Editor, then reload.';
  }
  if (/bucket|storage/i.test(message) && /not found|does not exist/i.test(message)) {
    return 'The blog-images storage bucket is missing. Run supabase/blog_setup.sql again, then reload.';
  }
  if (/row-level security|permission denied/i.test(message)) {
    return 'The database blocked this action. Check that you are signed in as the admin and the blog SQL was run.';
  }
  return message;
}

function hideAutoRetry() {
  autoRetry = null;
  if (!el.blogAutoRetryBtn) return;
  el.blogAutoRetryBtn.hidden = true;
  el.blogAutoRetryBtn.disabled = aiBusy;
}

function setAutoRetry(stage) {
  if (!el.blogAutoRetryBtn || (stage !== 'outline' && stage !== 'write')) {
    hideAutoRetry();
    return;
  }
  autoRetry = { stage };
  el.blogAutoRetryBtn.hidden = false;
  el.blogAutoRetryBtn.textContent = stage === 'outline' ? 'Retry Outline' : 'Retry Full Blog';
  el.blogAutoRetryBtn.disabled = aiBusy;
}

function setAutoProgress(message, state) {
  if (!el.blogAutoProgress) return;
  const text = String(message || '').trim();
  el.blogAutoProgress.hidden = !text;
  el.blogAutoProgress.textContent = text;
  el.blogAutoProgress.classList.toggle('is-success', state === 'success');
  el.blogAutoProgress.classList.toggle('is-error', state === 'error');
  if (!text) hideAutoRetry();
}

function setAiBusy(value) {
  aiBusy = value;
  [
    el.blogOutlineBtn, el.blogWriteBtn, el.blogAutoBtn, el.blogStepOutline, el.blogStepWrite, el.blogFillSeoBtn,
    el.blogFillSeoBtn2, el.blogRegenContentBtn
  ].forEach((button) => {
    if (button) button.disabled = value || (button === el.blogWriteBtn && !(current && current.outline_approved));
  });
  $$('[data-regen-field]', el.blogEditor).forEach((button) => { button.disabled = value; });
  if (el.blogAutoRetryBtn) el.blogAutoRetryBtn.disabled = value || !autoRetry;
  refreshDerived();
}

async function loadPosts(options) {
  const opts = options || {};
  if (!client) return;
  try {
    const { data, error } = await client.from('blogs').select('*').order('updated_at', { ascending: false });
    if (error) throw error;
    posts = Array.isArray(data) ? data : [];
    renderTagSuggestions();
    renderList();
    if (!opts.silent) clearNotices();
  } catch (err) {
    console.error('Load blogs error:', err);
    const message = friendlyError(err);
    showError(message);
    el.blogList.innerHTML = '<p class="blog-empty">' + esc(message) + '</p>';
  }
}

function renderList() {
  if (!el.blogList) return;
  const term = String(el.blogSearch.value || '').trim().toLowerCase();
  const status = el.blogStatusFilter.value;
  const filtered = posts.filter((post) => {
    if (status !== 'all' && post.status !== status) return false;
    if (!term) return true;
    return [post.title, post.focus_keyword, post.slug, post.category]
      .some((value) => String(value || '').toLowerCase().includes(term));
  });

  if (!posts.length) {
    el.blogList.innerHTML = '<div class="blog-empty-state"><b>No blogs yet</b><p>Click “New Blog” to generate your first draft.</p></div>';
    return;
  }
  if (!filtered.length) {
    el.blogList.innerHTML = '<div class="blog-empty-state"><b>No matching blogs</b><p>Try a different search or status filter.</p></div>';
    return;
  }

  el.blogList.innerHTML = filtered.map((post) => {
    const title = post.title || 'Untitled draft';
    const statusLabel = STATUS_LABELS[post.status] || post.status;
    const when = post.updated_at ? deps.formatDate(post.updated_at) : 'Not saved yet';
    const publishedLink = post.status === 'published' && post.slug
      ? '<a class="btn btn--ghost btn--sm" href="/blog/' + encodeURIComponent(post.slug) + '" target="_blank" rel="noopener">View</a>'
      : '';
    return [
      '<article class="blog-list-card">',
      '  <div class="blog-list-card__main">',
      '    <div class="blog-list-card__top">',
      '      <span class="blog-status-pill blog-status-pill--' + esc(post.status) + '">' + esc(statusLabel) + '</span>',
      '      <span class="blog-list-card__category">' + esc(post.category || 'Uncategorised') + '</span>',
      '    </div>',
      '    <h3>' + esc(title) + '</h3>',
      '    <p class="blog-list-card__slug">/blog/' + esc(post.slug || 'no-slug-yet') + '</p>',
      '    <p class="blog-list-card__meta">Updated ' + esc(when) + ' · ' + Number(post.word_count || 0) + ' words · SEO ' + Number(post.seo_score || 0) + '%</p>',
      '  </div>',
      '  <div class="blog-list-card__actions">',
      publishedLink,
      '    <button type="button" class="btn btn--outline btn--sm" data-blog-edit="' + esc(post.id) + '">Edit</button>',
      '    <button type="button" class="btn btn--ghost btn--sm blog-delete" data-blog-delete="' + esc(post.id) + '">Delete</button>',
      '  </div>',
      '</article>'
    ].filter(Boolean).join('');
  }).join('');
}

function showList() {
  el.blogListView.hidden = false;
  el.blogEditor.hidden = true;
  current = null;
  activeTab = 'write';
  setTab('write');
  renderList();
}

function showEditor() {
  el.blogListView.hidden = true;
  el.blogEditor.hidden = false;
  renderEditor();
  window.scrollTo(0, 0);
}

function startNewBlog() {
  current = emptyBlog();
  clearDirty();
  clearNotices();
  setAutoProgress('');
  showEditor();
  el.blogFocusKeyword.focus();
}

function editBlog(id) {
  const found = posts.find((post) => String(post.id) === String(id));
  if (!found) return;
  current = normalizeRow(clone(found));
  clearDirty();
  clearNotices();
  setAutoProgress('');
  showEditor();
}

function renderEditor() {
  if (!current) return;
  renderMessage();
  renderNotes();
  renderCover();
  renderCoreFields();
  renderFaqs();
  renderLinks();
  renderFacts();
  renderTitleOptions();
  renderStatus();
  refreshDerived();
}

function renderMessage() {
  el.blogError.hidden = true;
  el.blogNotice.hidden = true;
}

function renderNotes() {
  const notes = Array.isArray(current.experience_notes) ? current.experience_notes.slice() : [];
  while (notes.length < 3) notes.push('');
  current.experience_notes = notes.slice(0, 5);
  el.blogNotesList.innerHTML = current.experience_notes.map((note, index) => (
    '<div class="blog-note-row">' +
      '<span class="blog-note-number">' + (index + 1) + '</span>' +
      '<input type="text" class="blog-note-input" maxlength="600" value="' + esc(note) + '" placeholder="A real detail only you know…" />' +
      '<button type="button" class="btn btn--ghost btn--sm blog-note-remove" data-remove-note aria-label="Remove note ' + (index + 1) + '">×</button>' +
    '</div>'
  )).join('');
}

function renderCover() {
  el.blogCoverUrl.value = current.cover_image_url || '';
  el.blogImageAlt.value = current.image_alt || '';
  el.blogImageAltSeo.value = current.image_alt || '';
  updateCoverPreview();
}

function updateCoverPreview() {
  const raw = String(el.blogCoverUrl.value || '').trim();
  const safe = BlogLib.safeUrl(raw, { imagesOnly: true });
  const validationId = ++coverValidationId;
  el.blogCoverUrl.classList.toggle('bad', !!raw && !safe);
  current.cover_image_validated = false;
  if (safe) {
    el.blogImageNote.textContent = 'Checking that this is a direct image URL…';
    const finish = (valid) => {
      if (!current || validationId !== coverValidationId || el.blogCoverUrl.value.trim() !== raw) return;
      current.cover_image_validated = valid;
      el.blogCoverImg.hidden = !valid;
      el.blogCoverPlaceholder.hidden = valid;
      el.blogImageNote.textContent = valid
        ? 'Image loaded. Uploads are cropped to 1200 × 630 and compressed under 300 KB where practical.'
        : 'This URL did not load as an image. Use a direct HTTPS image link or upload a file.';
      refreshDerived();
    };
    el.blogCoverImg.onload = () => finish(el.blogCoverImg.naturalWidth > 0);
    el.blogCoverImg.onerror = () => finish(false);
    el.blogCoverImg.src = safe;
    el.blogCoverImg.alt = current && current.image_alt ? current.image_alt : 'Cover image preview';
    el.blogRemoveCoverBtn.disabled = false;
    if (el.blogCoverImg.complete) finish(el.blogCoverImg.naturalWidth > 0);
  } else {
    el.blogImageNote.textContent = raw
      ? 'Use a valid HTTPS image URL or upload a JPG, PNG or WEBP file.'
      : 'Uploads are cropped to 1200 × 630 and compressed under 300 KB where practical.';
    el.blogCoverImg.removeAttribute('src');
    el.blogCoverImg.hidden = true;
    el.blogCoverPlaceholder.hidden = false;
    el.blogRemoveCoverBtn.disabled = !raw;
  }
}

function renderCoreFields() {
  el.blogFocusKeyword.value = current.focus_keyword || '';
  el.blogTargetReader.value = current.target_reader || '';
  el.blogLanguage.value = current.language || 'English';
  el.blogCategory.value = current.category || 'Digital Marketing';
  el.blogTitle.value = current.title || '';
  el.blogSlug.value = current.slug || '';
  el.blogMetaTitle.value = current.meta_title || '';
  el.blogMetaDescription.value = current.meta_description || '';
  el.blogExcerpt.value = current.excerpt || '';
  el.blogTags.value = current.tags_input != null ? current.tags_input : (current.tags || []).join(', ');
  renderTagSuggestions();
  el.blogOutline.value = current.outline_text || BlogLib.outlineToText(current.outline || []);
  el.blogContent.value = current.content_md || '';
  el.blogScheduledAt.value = toLocalInput(current.scheduled_at);
  el.blogHideGoogle.checked = current.hide_from_google === true;
  el.blogFactsChecked.checked = current.facts_checked === true;
  el.blogFactsCheckedSeo.checked = current.facts_checked === true;
  const flags = current.checklist_flags || {};
  el.blogManualRead.checked = flags.read_full_blog === true;
  el.blogManualImage.checked = flags.image_source_ok === true;
  el.blogManualLinks.checked = flags.internal_links_checked === true;
  el.blogManualExperience.checked = flags.experience_true === true;
}

function renderTitleOptions() {
  const options = Array.isArray(current.title_options) ? current.title_options.filter(Boolean).slice(0, 3) : [];
  if (!options.length) {
    el.blogTitleOptions.hidden = true;
    el.blogTitleOptionsList.innerHTML = '';
    return;
  }
  el.blogTitleOptions.hidden = false;
  el.blogTitleOptionsList.innerHTML = options.map((title) => (
    '<button type="button" class="blog-title-option' + (title === current.title ? ' is-selected' : '') + '" data-title-option="' + esc(title) + '">' + esc(title) + '</button>'
  )).join('');
}

function renderStatus() {
  const status = current.status || 'draft';
  el.blogStatusPill.textContent = STATUS_LABELS[status] || status;
  el.blogStatusPill.className = 'blog-status-pill blog-status-pill--' + status;
  el.blogStatusText.textContent = STATUS_LABELS[status] || status;
  if (status === 'published') {
    el.blogStatusHelp.textContent = 'Live on the website. The published slug is locked.';
  } else if (status === 'scheduled') {
    el.blogStatusHelp.textContent = current.scheduled_at
      ? 'Goes live automatically on ' + deps.formatDate(current.scheduled_at) + '.'
      : 'Add a future date and time to schedule.';
  } else {
    el.blogStatusHelp.textContent = 'Only you can see this draft.';
  }
  el.blogSlug.readOnly = status === 'published';
}

function renderFacts() {
  const facts = Array.isArray(current.facts_to_check) ? current.facts_to_check : [];
  el.blogFacts.innerHTML = facts.map((fact, index) => (
    '<div class="blog-fact-row">' +
      '<input type="checkbox" class="blog-fact-check" ' + (fact.checked ? 'checked' : '') + ' aria-label="Fact checked" />' +
      '<input type="text" class="blog-fact-input" maxlength="400" value="' + esc(fact.text) + '" />' +
      '<button type="button" class="btn btn--ghost btn--sm blog-fact-remove" data-remove-fact="' + index + '" aria-label="Remove fact">×</button>' +
    '</div>'
  )).join('') + (
    '<div class="blog-fact-add">' +
      '<input type="text" id="blogNewFact" maxlength="400" placeholder="Add a fact that needs checking" />' +
      '<button type="button" class="btn btn--outline btn--sm" id="blogAddFactBtn">Add fact</button>' +
    '</div>'
  );
}

function resetFactChecks() {
  if (!current) return;
  current.facts_checked = false;
  current.facts_to_check = current.facts_to_check.map((fact) => Object.assign({}, fact, { checked: false }));
  if (el.blogFactsChecked) el.blogFactsChecked.checked = false;
  if (el.blogFactsCheckedSeo) el.blogFactsCheckedSeo.checked = false;
  $$('.blog-fact-check', el.blogFacts).forEach((checkbox) => { checkbox.checked = false; });
}

function renderFaqs() {
  const faqs = Array.isArray(current.faqs) ? current.faqs : [];
  el.blogFaqs.innerHTML = faqs.map((faq, index) => (
    '<div class="blog-repeat-row blog-faq-row">' +
      '<div class="blog-repeat-row__head"><b>FAQ ' + (index + 1) + '</b><button type="button" class="btn btn--ghost btn--sm blog-row-remove" data-remove-faq="' + index + '">× Remove</button></div>' +
      '<input type="text" class="blog-faq-question" maxlength="240" value="' + esc(faq.question) + '" placeholder="Question" />' +
      '<textarea class="blog-faq-answer" rows="3" maxlength="900" placeholder="Short answer">' + esc(faq.answer) + '</textarea>' +
    '</div>'
  )).join('') || '<p class="blog-empty">No FAQs yet. Generate them with the AI or add one manually.</p>';
}

function renderLinks() {
  const links = Array.isArray(current.internal_links) ? current.internal_links : [];
  el.blogLinks.innerHTML = links.map((link, index) => (
    '<div class="blog-repeat-row blog-link-row">' +
      '<div class="blog-repeat-row__head"><b>Link ' + (index + 1) + '</b><button type="button" class="btn btn--ghost btn--sm blog-row-remove" data-remove-link="' + index + '">× Remove</button></div>' +
      '<input type="text" class="blog-link-title" maxlength="180" value="' + esc(link.title) + '" placeholder="Published blog title" />' +
      '<input type="text" class="blog-link-url" maxlength="500" value="' + esc(link.url) + '" placeholder="/blog/post-slug" />' +
    '</div>'
  )).join('') || '<p class="blog-empty">No internal links yet.</p>';
}

function syncFromDom() {
  if (!current) return;
  const value = (id) => {
    const node = el[id];
    return node ? String(node.value || '').trim() : '';
  };

  current.focus_keyword = value('blogFocusKeyword').replace(/\s+/g, ' ');
  current.target_reader = value('blogTargetReader');
  current.language = el.blogLanguage.value || 'English';
  current.category = el.blogCategory.value || 'Digital Marketing';
  current.experience_notes = $$('.blog-note-input', el.blogNotesList).map((input) => input.value.trim()).filter(Boolean);
  current.title = value('blogTitle');
  current.slug = value('blogSlug').toLowerCase();
  current.meta_title = value('blogMetaTitle');
  current.meta_description = value('blogMetaDescription');
  current.excerpt = value('blogExcerpt');
  current.tags_input = el.blogTags.value;
  current.tags = normalizeTagInputs(current.tags_input);
  current.image_alt = value('blogImageAlt');
  current.cover_image_url = value('blogCoverUrl');
  current.outline_text = el.blogOutline.value;
  current.outline = BlogLib.parseOutline(current.outline_text);
  current.content_md = el.blogContent.value;
  current.faqs = $$('.blog-faq-row', el.blogFaqs).map((row) => ({
    question: String(row.querySelector('.blog-faq-question')?.value || '').trim(),
    answer: String(row.querySelector('.blog-faq-answer')?.value || '').trim()
  }));
  current.internal_links = $$('.blog-link-row', el.blogLinks).map((row) => ({
    title: String(row.querySelector('.blog-link-title')?.value || '').trim(),
    url: String(row.querySelector('.blog-link-url')?.value || '').trim()
  }));
  current.facts_to_check = $$('.blog-fact-row', el.blogFacts).map((row) => ({
    text: String(row.querySelector('.blog-fact-input')?.value || '').trim(),
    checked: !!row.querySelector('.blog-fact-check')?.checked
  })).filter((fact) => fact.text);
  current.facts_checked = el.blogFactsChecked.checked;
  current.hide_from_google = el.blogHideGoogle.checked;
  current.checklist_flags = Object.assign({}, current.checklist_flags, {
    image_source_ok: el.blogManualImage.checked,
    read_full_blog: el.blogManualRead.checked,
    internal_links_checked: el.blogManualLinks.checked,
    experience_true: el.blogManualExperience.checked
  });
  current.scheduled_at = fromLocalInput(el.blogScheduledAt.value);
  current.word_count = BlogLib.countWords(current.content_md);
  current.reading_time = BlogLib.readingTime(current.word_count);
  current.canonical_url = current.slug ? BlogLib.canonicalFor(SITE_ORIGIN, current.slug) : '';
  current.seo_score = getAnalysis().score;
}

function otherSlugs() {
  if (!current) return [];
  return posts.filter((post) => String(post.id) !== String(current.id)).map((post) => String(post.slug || '')).filter(Boolean);
}

function getAnalysis() {
  if (!current) return null;
  const otherPosts = posts.filter((post) => String(post.id) !== String(current.id));
  return BlogLib.analyzeBlog(current, {
    otherSlugs: otherSlugs(),
    otherFocusKeywords: otherPosts.map((post) => post.focus_keyword),
    otherMetaDescriptions: otherPosts.map((post) => post.meta_description),
    publishedSlugs: otherPosts.filter((post) => post.status === 'published').map((post) => post.slug),
    siteOrigin: SITE_ORIGIN
  });
}

function setCounter(node, length, max, min) {
  if (!node) return;
  node.textContent = length + ' / ' + max;
  const invalid = (min != null && length < min) || length > max;
  node.classList.toggle('bad', invalid);
}

function refreshDerived() {
  if (!current) return;
  const analysis = getAnalysis();
  if (!analysis) return;
  current.word_count = analysis.wordCount;
  current.reading_time = analysis.readingTime;
  current.seo_score = analysis.score;
  current.canonical_url = current.slug ? BlogLib.canonicalFor(SITE_ORIGIN, current.slug) : '';

  setCounter(el.blogTitleCount, String(current.title || '').length, 65, 40);
  setCounter(el.blogMetaTitleCount, String(current.meta_title || '').length, 60, 1);
  setCounter(el.blogMetaDescCount, String(current.meta_description || '').length, 160, 140);
  setCounter(el.blogExcerptCount, String(current.excerpt || '').length, 200, 1);
  el.blogWordInfo.textContent = analysis.wordCount + ' words · ' + analysis.readingTime + ' min read';
  el.blogWordInfo.classList.toggle('bad', analysis.wordCount < 800 || analysis.wordCount > 1500);
  el.blogCanonical.value = current.canonical_url;

  const slug = String(current.slug || '');
  if (current.status === 'published' && current.slug) {
    el.blogSlugState.textContent = 'Published slug locked';
  } else if (!slug) {
    el.blogSlugState.textContent = 'Add a slug';
  } else if (otherSlugs().includes(slug)) {
    el.blogSlugState.textContent = 'Already used';
  } else {
    el.blogSlugState.textContent = 'Available';
  }
  el.blogSlugState.classList.toggle('bad', !!slug && otherSlugs().includes(slug));
  el.blogOutlineState.textContent = current.outline_approved ? 'Approved' : 'Not approved';
  el.blogOutlineState.classList.toggle('is-approved', !!current.outline_approved);

  const outlineSections = BlogLib.parseOutline(current.outline_text || current.outline).length;
  el.blogApproveOutlineBtn.disabled = aiBusy || outlineSections < 5;
  el.blogWriteBtn.disabled = aiBusy || !current.outline_approved;
  el.blogStepWrite.disabled = aiBusy || !current.outline_approved;
  el.blogOutlineBtn.disabled = aiBusy;
  el.blogAutoBtn.disabled = aiBusy || current.status === 'published' || current.status === 'scheduled';
  el.blogAutoBtn.title = current.status === 'published' || current.status === 'scheduled'
    ? 'Auto Blog Generate is available for new drafts only.'
    : 'Generate outline, full blog and SEO fields, then save as a draft';
  el.blogStepOutline.disabled = aiBusy;
  el.blogFillSeoBtn.disabled = aiBusy;
  el.blogFillSeoBtn2.disabled = aiBusy;
  el.blogRegenContentBtn.disabled = aiBusy || !current.outline_approved;

  el.blogPublishBtn.disabled = aiBusy || !analysis.publishOk;
  const scheduleDate = current.scheduled_at ? new Date(current.scheduled_at) : null;
  el.blogScheduleBtn.disabled = aiBusy || current.status === 'published' || !analysis.publishOk || !scheduleDate || scheduleDate.getTime() <= Date.now();
  el.blogSaveBtn.disabled = aiBusy;
  el.blogSaveBtn.textContent = current.status === 'published'
    ? 'Update Published'
    : current.status === 'scheduled' ? 'Save Changes' : 'Save Draft';
  el.blogPublishBtn.textContent = current.status === 'published' ? 'Update Published' : 'Publish Now';

  el.blogScoreBadge.textContent = analysis.score + '%';
  el.blogScoreBadge2.textContent = analysis.score + '%';
  el.blogScoreBar.style.width = analysis.score + '%';
  el.blogScoreBar2.style.width = analysis.score + '%';
  el.blogChecklist.innerHTML = analysis.items.map((item) => (
    '<div class="blog-check-item blog-check-item--' + item.state + '">' +
      '<span class="blog-check-dot" aria-hidden="true"></span>' +
      '<div><b>' + esc(item.label) + '</b><small>' + esc(item.detail) + '</small></div>' +
    '</div>'
  )).join('');
  el.blogPublishHint.textContent = analysis.publishOk
    ? 'All checks passed. You can schedule or publish.'
    : analysis.failCount + ' blocking check' + (analysis.failCount === 1 ? '' : 's') + ' still need attention.';
  el.blogPublishHint.classList.toggle('is-ready', analysis.publishOk);
  el.blogSaveState.textContent = aiBusy ? 'AI working…' : dirty ? 'Unsaved changes' : current.id ? 'Saved' : 'New draft';
  renderStatus();

  if (activeTab === 'preview') renderPreview();
}

function setTab(tab) {
  activeTab = tab;
  $$('[data-blog-tab]', el.blogEditor).forEach((button) => {
    const active = button.dataset.blogTab === tab;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  el.blogTabWrite.hidden = tab !== 'write';
  el.blogTabSeo.hidden = tab !== 'seo';
  el.blogTabPreview.hidden = tab !== 'preview';
  if (tab === 'preview') renderPreview();
}

function renderPreview() {
  if (!current) return;
  const title = current.title || 'Untitled blog';
  const excerpt = current.excerpt || current.meta_description || '';
  el.blogPreviewTitle.textContent = title;
  el.blogPreviewExcerpt.textContent = excerpt;
  const dates = [];
  if (current.published_at) dates.push('Published ' + deps.formatDate(current.published_at));
  if (current.updated_at) dates.push('Updated ' + deps.formatDate(current.updated_at));
  if (current.status === 'scheduled' && current.scheduled_at) dates.push('Scheduled ' + deps.formatDate(current.scheduled_at));
  el.blogPreviewMeta.textContent = [
    'By ' + (current.author_name || 'Soniya Dhull'),
    (current.reading_time || 1) + ' min read',
    STATUS_LABELS[current.status] || 'Draft'
  ].concat(dates).join(' · ');
  const cover = BlogLib.safeUrl(current.cover_image_url, { imagesOnly: true });
  const coverHtml = cover
    ? '<figure class="blog-preview-cover"><img src="' + esc(cover) + '" alt="' + esc(current.image_alt || title) + '"></figure>'
    : '';
  const content = BlogLib.renderMarkdown(current.content_md || '');
  el.blogPreviewContent.innerHTML = coverHtml + (content || '<p class="blog-empty">Nothing written yet.</p>');
}

function mergeFacts(incoming, replace) {
  if (!Array.isArray(incoming) || !incoming.length) return;
  const existing = replace ? [] : (current.facts_to_check || []);
  const map = new Map(existing.map((fact) => [String(fact.text || '').trim().toLowerCase(), fact]));
  incoming.forEach((raw) => {
    const text = String(raw == null ? '' : raw).trim();
    if (!text) return;
    const key = text.toLowerCase();
    if (!map.has(key)) map.set(key, { text, checked: false });
  });
  current.facts_to_check = Array.from(map.values()).slice(0, 40);
  current.facts_checked = false;
  if (el.blogFactsChecked) el.blogFactsChecked.checked = false;
  if (el.blogFactsCheckedSeo) el.blogFactsCheckedSeo.checked = false;
}

function normalizeFaqs(value) {
  if (!Array.isArray(value)) return [];
  return value.map((faq) => ({
    question: String(faq && faq.question || '').trim(),
    answer: String(faq && faq.answer || '').trim()
  })).filter((faq) => faq.question && faq.answer).slice(0, 5);
}

function internalPath(value) {
  const safe = BlogLib.safeUrl(value);
  if (!safe) return '';
  if (safe.startsWith('/blog/')) return safe;
  try {
    const parsed = new URL(safe, SITE_ORIGIN);
    if (parsed.origin === SITE_ORIGIN && parsed.pathname.startsWith('/blog/')) {
      return parsed.pathname + parsed.search + parsed.hash;
    }
  } catch (err) { /* ignore invalid URLs */ }
  return '';
}

function filterInternalLinks(value) {
  if (!Array.isArray(value)) return [];
  const published = new Set(posts.filter((post) => post.status === 'published' && String(post.id) !== String(current.id)).map((post) => String(post.slug || '')));
  return value.map((link) => ({
    title: String(link && link.title || '').trim(),
    url: internalPath(link && link.url || '')
  })).filter((link) => {
    if (!link.title || !link.url) return false;
    const slug = link.url.split(/[?#]/)[0].split('/').filter(Boolean).pop();
    return published.has(slug);
  }).slice(0, 3);
}

function applyOutline(data, options) {
  const replace = !!(options && options.replace);
  const titles = Array.isArray(data.titles) ? data.titles.map(String).map((title) => title.trim()).filter(Boolean).slice(0, 3) : [];
  if (titles.length) {
    current.title_options = titles;
    if (replace || !current.title) current.title = titles[0];
  }
  const slugParts = String(current.slug || '').split('-').filter(Boolean);
  const keywordSlug = BlogLib.slugify(current.focus_keyword);
  const currentSlugValid = slugParts.length >= 3 && slugParts.length <= 6
    && String(current.slug || '').toLowerCase().includes(keywordSlug)
    && !otherSlugs().includes(String(current.slug || '').toLowerCase());
  if (data.slug && current.status !== 'published' && (replace || !currentSlugValid)) {
    current.slug = BlogLib.uniqueSlug(data.slug, otherSlugs());
  }
  if ((replace || !current.meta_title) && data.meta_title) current.meta_title = String(data.meta_title).trim();
  if ((replace || !current.meta_description) && data.meta_description) current.meta_description = String(data.meta_description).trim();
  if ((replace || !current.excerpt) && data.excerpt) current.excerpt = String(data.excerpt).trim();
  if ((replace || !current.image_alt) && data.image_alt) current.image_alt = String(data.image_alt).trim();
  if ((replace || !current.tags.length) && Array.isArray(data.tags)) current.tags = BlogLib.normalizeTags(data.tags);
  if (current.tags.length) current.tags_input = current.tags.join(', ');
  if (Array.isArray(data.outline) && data.outline.length) {
    current.outline = BlogLib.parseOutline(data.outline);
    current.outline_text = BlogLib.outlineToText(current.outline);
  }
  current.outline_approved = false;
  mergeFacts(data.facts_to_check, replace);
}

function applyWrite(data) {
  if (data.content_md) current.content_md = String(data.content_md).trim();
  const faqs = normalizeFaqs(data.faqs);
  if (faqs.length) current.faqs = faqs;
  const links = filterInternalLinks(data.internal_links);
  if (links.length) {
    current.internal_links = links;
    current.checklist_flags.internal_links_checked = false;
  }
  current.checklist_flags.read_full_blog = false;
  resetFactChecks();
  mergeFacts(data.facts_to_check, false);
}

function applySeo(data) {
  if (Array.isArray(data.titles) && data.titles.length) {
    current.title_options = data.titles.map(String).map((title) => title.trim()).filter(Boolean).slice(0, 3);
    if (!current.title && current.title_options.length) current.title = current.title_options[0];
  }
  if (data.meta_title) current.meta_title = String(data.meta_title).trim();
  if (data.meta_description) current.meta_description = String(data.meta_description).trim();
  if (data.excerpt) current.excerpt = String(data.excerpt).trim();
  if (Array.isArray(data.tags)) {
    current.tags = normalizeTagInputs(data.tags);
    current.tags_input = current.tags.join(', ');
  }
  if (data.image_alt) current.image_alt = String(data.image_alt).trim();
  if (current.status !== 'published' && data.slug) current.slug = BlogLib.uniqueSlug(data.slug, otherSlugs());
  if (Array.isArray(data.faqs) && data.faqs.length) current.faqs = normalizeFaqs(data.faqs);
  mergeFacts(data.facts_to_check, false);
}

function applyField(field, data) {
  const value = data[field];
  if (field === 'title' && Array.isArray(data.titles)) {
    current.title_options = data.titles.map(String).map((title) => title.trim()).filter(Boolean).slice(0, 3);
    if (current.title_options.length) current.title = current.title_options[0];
  } else if (field === 'slug' && value) {
    if (current.status === 'published') {
      deps.showToast('A published slug cannot be changed.', 'error');
    } else {
      current.slug = BlogLib.uniqueSlug(value, otherSlugs());
    }
  } else if (field === 'meta_title' && value) {
    current.meta_title = String(value).trim();
  } else if (field === 'meta_description' && value) {
    current.meta_description = String(value).trim();
  } else if (field === 'excerpt' && value) {
    current.excerpt = String(value).trim();
  } else if (field === 'tags' && Array.isArray(value)) {
    current.tags = normalizeTagInputs(value);
    current.tags_input = current.tags.join(', ');
  } else if (field === 'image_alt' && value) {
    current.image_alt = String(value).trim();
  } else if (field === 'content_md' && value) {
    current.content_md = String(value).trim();
    current.checklist_flags.read_full_blog = false;
    resetFactChecks();
  } else if (field === 'outline' && Array.isArray(value)) {
    current.outline = BlogLib.parseOutline(value);
    current.outline_text = BlogLib.outlineToText(current.outline);
    current.outline_approved = false;
  } else if (field === 'faqs') {
    current.faqs = normalizeFaqs(value);
  } else if (field === 'internal_links') {
    current.internal_links = filterInternalLinks(value);
    current.checklist_flags.internal_links_checked = false;
  } else if (field === 'facts_to_check') {
    mergeFacts(value, true);
  }
}

async function fetchAiOnce(action, field) {
  const sessionResult = await client.auth.getSession();
  const session = sessionResult && sessionResult.data ? sessionResult.data.session : null;
  if (!session || !session.access_token) throw new Error('Your session expired. Please sign in again.');
  syncFromDom();
  const aiBlog = clone(current);
  aiBlog.existing_tags = existingTags();
  aiBlog.existing_meta_descriptions = posts
    .filter((post) => post.status === 'published' && String(post.id) !== String(current.id))
    .map((post) => post.meta_description)
    .filter(Boolean);
  const response = await fetch('/api/blog-agent', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + session.access_token
    },
    body: JSON.stringify({ action, field, blog: aiBlog })
  });
  let payload = null;
  try { payload = await response.json(); } catch (err) { payload = null; }
  if (!response.ok) {
    const error = new Error(payload && payload.error ? payload.error : 'The AI request failed. Please try again.');
    error.status = response.status;
    if (payload && payload.code) error.code = payload.code;
    throw error;
  }
  return payload && payload.data ? payload.data : {};
}

async function fetchAi(action, field, options) {
  const opts = options || {};
  if (!window.BlogAiRetry) return fetchAiOnce(action, field);
  return window.BlogAiRetry.retryOnce(() => fetchAiOnce(action, field), {
    delayMs: 500,
    onRetry: opts.onRetry
  });
}

async function runAi(action, field, sourceButton) {
  if (aiBusy || !current) return;
  setAutoProgress('');
  syncFromDom();
  if (!current.focus_keyword) {
    deps.showToast('Add a focus keyword first.', 'error');
    el.blogFocusKeyword.focus();
    return;
  }
  if (action === 'outline' && current.experience_notes.length < 3) {
    deps.showToast('Add at least 3 real experience notes first.', 'error');
    return;
  }
  if ((action === 'write' || (action === 'field' && field === 'content_md')) && !current.outline_approved) {
    deps.showToast('Review and approve the outline before writing the full blog.', 'error');
    return;
  }
  if (action === 'seo' && !current.content_md.trim()) {
    deps.showToast('Write the blog before filling SEO fields.', 'error');
    return;
  }
  setAiBusy(true);
  if (sourceButton) sourceButton.classList.add('is-loading');
  try {
    const data = await fetchAi(action, field, {
      onRetry: () => deps.showToast('The AI request timed out. Retrying once…', 'info')
    });
    if (action === 'outline') {
      applyOutline(data);
      deps.showToast('Outline generated. Review it, then click Approve Outline.', 'success');
    } else if (action === 'write') {
      applyWrite(data);
      deps.showToast('Full blog drafted. Review the content and facts carefully.', 'success');
    } else if (action === 'seo') {
      applySeo(data);
      deps.showToast('SEO fields filled. Check the counters before publishing.', 'success');
    } else if (action === 'field') {
      applyField(field, data);
      deps.showToast('Field regenerated.', 'success');
    }
    markDirty();
    renderEditor();
  } catch (err) {
    console.error('Blog AI error:', err);
    deps.showToast(friendlyError(err), 'error');
  } finally {
    if (sourceButton) sourceButton.classList.remove('is-loading');
    setAiBusy(false);
  }
}

async function runAutoGenerate(sourceButton) {
  if (aiBusy || !current) return;
  syncFromDom();
  if (!current.focus_keyword) {
    deps.showToast('Add a focus keyword/topic first.', 'error');
    el.blogFocusKeyword.focus();
    return;
  }
  if (current.experience_notes.length < 3 || current.experience_notes.length > 5) {
    deps.showToast('Add 3–5 real experience notes first.', 'error');
    return;
  }
  if (current.status === 'published' || current.status === 'scheduled') {
    deps.showToast('Auto Blog Generate is available for new drafts only.', 'error');
    return;
  }
  if (current.id || current.content_md.trim()) {
    deps.showConfirm('Replace this draft with a new auto-generated article?', () => autoGenerateNow(sourceButton));
    return;
  }
  const hasOutline = String(current.outline_text || '').trim() || (Array.isArray(current.outline) && current.outline.length);
  const stage = current.outline_approved && hasOutline ? 'write' : 'outline';
  await autoGenerateNow(sourceButton, { stage });
}

async function autoGenerateNow(sourceButton, options) {
  if (aiBusy || !current) return;
  const opts = options || {};
  let stage = opts.stage === 'write' ? 'write' : 'outline';
  clearNotices();
  hideAutoRetry();
  setAutoProgress(stage === 'write' ? 'Retrying the full article from the approved outline…' : 'Generating a title, outline, slug and SEO fields…');
  setAiBusy(true);
  if (sourceButton) sourceButton.classList.add('is-loading');
  try {
    if (stage === 'outline') {
      const outlineData = await fetchAi('outline', null, {
        onRetry: () => setAutoProgress('The AI outline request timed out. Retrying once…')
      });
      applyOutline(outlineData, { replace: true });
      current.outline_approved = true;
      markDirty();
      renderEditor();
      setAutoProgress('Outline ready. Writing the full article now…');
    }
    stage = 'write';
    const writeData = await fetchAi('write', null, {
      onRetry: () => setAutoProgress('The AI writing request timed out. Retrying once…')
    });
    applyWrite(writeData);
    current.status = 'draft';
    current.scheduled_at = null;
    current.published_at = null;
    markDirty();
    renderEditor();
    setAutoProgress('Full article ready. Saving as a draft…');
    stage = 'save';
    const saved = await saveBlog('save', { fromAuto: true, silent: true });
    if (!saved) {
      hideAutoRetry();
      setAutoProgress('The article was generated but could not be saved as a draft. Review it and click Save Draft to retry.', 'error');
      return;
    }
    hideAutoRetry();
    setAutoProgress('Auto draft saved. Review, edit and verify every fact before publishing.', 'success');
    deps.showToast('Auto Blog draft generated and saved. Review it before publishing.', 'success');
  } catch (err) {
    console.error('Auto blog generate error:', err);
    const message = friendlyError(err);
    const prefix = stage === 'write'
      ? 'The outline is ready, but writing the full article failed. '
      : stage === 'save' ? 'Saving the auto draft failed. ' : 'Auto generate stopped. ';
    setAutoRetry(stage);
    setAutoProgress(prefix + message, 'error');
    deps.showToast(message, 'error');
  } finally {
    if (sourceButton) sourceButton.classList.remove('is-loading');
    setAiBusy(false);
  }
}

function toLocalInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (number) => String(number).padStart(2, '0');
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + 'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}

function fromLocalInput(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

async function compressCover(file) {
  if (!file.type || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new Error('Use a JPG, PNG or WEBP image.');
  }
  if (file.size > 8 * 1024 * 1024) throw new Error('That image is too large. Use one under 8 MB.');

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('The image could not be read.'));
    });
    const sourceWidth = image.naturalWidth || image.width;
    const sourceHeight = image.naturalHeight || image.height;
    const width = 1200;
    const height = 630;
    const targetRatio = width / height;
    const sourceRatio = sourceWidth / sourceHeight;
    let cropWidth = sourceWidth;
    let cropHeight = sourceHeight;
    let cropX = 0;
    let cropY = 0;
    if (sourceRatio > targetRatio) {
      cropWidth = sourceHeight * targetRatio;
      cropX = (sourceWidth - cropWidth) / 2;
    } else {
      cropHeight = sourceWidth / targetRatio;
      cropY = (sourceHeight - cropHeight) / 2;
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, cropX, cropY, cropWidth, cropHeight, 0, 0, width, height);
    let blob = null;
    for (const quality of [0.82, 0.7, 0.58, 0.46]) {
      blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (blob && blob.size <= MAX_IMAGE_BYTES) break;
    }
    if (!blob) throw new Error('The image could not be compressed.');
    if (blob.size > MAX_IMAGE_BYTES) throw new Error('The image is still over 300 KB after compression. Try a simpler image.');
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function uploadCover(file) {
  const blob = await compressCover(file);
  const name = BlogLib.slugify(String(file.name || 'cover').replace(/\.[^.]+$/, ''), { maxWords: 4 }) || 'cover';
  const path = 'covers/' + Date.now() + '-' + name + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
  const { data, error } = await client.storage.from('blog-images').upload(path, blob, {
    cacheControl: '3600',
    upsert: true,
    contentType: 'image/jpeg'
  });
  if (error) throw error;
  const { data: publicData } = client.storage.from('blog-images').getPublicUrl(data.path);
  return publicData.publicUrl;
}

async function saveBlog(mode, options) {
  const opts = options || {};
  if ((aiBusy && !opts.fromAuto) || !current) return false;
  syncFromDom();
  let status = current.status || 'draft';

  if (!current.title && !current.focus_keyword) {
    deps.showToast('Add a title or focus keyword before saving.', 'error');
    return false;
  }
  if (!current.slug && (current.focus_keyword || current.title)) {
    current.slug = BlogLib.uniqueSlug(current.focus_keyword || current.title, otherSlugs());
  } else if (current.status !== 'published' && current.slug && otherSlugs().includes(current.slug)) {
    current.slug = BlogLib.uniqueSlug(current.slug, otherSlugs());
  }
  current.canonical_url = current.slug ? BlogLib.canonicalFor(SITE_ORIGIN, current.slug) : '';
  const analysis = getAnalysis();
  if (mode === 'publish') status = 'published';
  if (mode === 'schedule') status = 'scheduled';
  if (mode === 'save' && status !== 'draft' && status !== 'published' && status !== 'scheduled') status = 'draft';

  if (status === 'published' && current.status === 'published') status = 'published';
  if (mode !== 'publish' && mode !== 'schedule' && current.status === 'scheduled' && current.scheduled_at) status = 'scheduled';
  if (mode === 'schedule' && current.status === 'published') {
    deps.showToast('This blog is already published. Update it instead.', 'error');
    return false;
  }
  if (status === 'scheduled') {
    const scheduled = current.scheduled_at ? new Date(current.scheduled_at) : null;
    if (!scheduled || Number.isNaN(scheduled.getTime()) || scheduled.getTime() <= Date.now()) {
      deps.showToast('Choose a future date and time before scheduling.', 'error');
      return false;
    }
  }
  if (status !== 'draft' && !analysis.publishOk) {
    deps.showToast('Fix the blocking checklist items before publishing or scheduling.', 'error');
    setTab('seo');
    return false;
  }
  if (current.status === 'published' && !analysis.publishOk) {
    deps.showToast('This published blog no longer passes the checklist. Fix it before saving.', 'error');
    setTab('seo');
    return false;
  }

  const now = new Date().toISOString();
  const completeFaqs = current.faqs.filter((faq) => faq && faq.question && faq.answer);
  const completeLinks = current.internal_links.filter((link) => link && link.title && BlogLib.safeUrl(link.url));
  const completeFacts = current.facts_to_check.filter((fact) => fact && String(fact.text || '').trim());
  const publishing = status !== 'draft';
  const payload = {
    focus_keyword: current.focus_keyword,
    experience_notes: current.experience_notes,
    target_reader: current.target_reader,
    language: current.language,
    category: current.category,
    title: current.title,
    title_options: current.title_options,
    slug: current.slug,
    meta_title: current.meta_title,
    meta_description: current.meta_description,
    excerpt: current.excerpt,
    tags: current.tags,
    cover_image_url: current.cover_image_url || null,
    image_alt: current.image_alt,
    content_md: current.content_md,
    outline: current.outline,
    outline_text: current.outline_text,
    outline_approved: current.outline_approved,
    faqs: publishing ? completeFaqs : current.faqs,
    internal_links: publishing ? completeLinks : current.internal_links,
    facts_to_check: publishing ? completeFacts : current.facts_to_check,
    facts_checked: current.facts_checked,
    hide_from_google: current.hide_from_google,
    checklist_flags: current.checklist_flags,
    status,
    scheduled_at: status === 'scheduled' ? current.scheduled_at : null,
    published_at: status === 'published' ? (current.published_at || now) : null,
    author_name: current.author_name || 'Soniya Dhull',
    word_count: current.word_count,
    reading_time: current.reading_time,
    seo_score: current.seo_score,
    canonical_url: current.canonical_url
  };

  const saveButton = mode === 'publish' ? el.blogPublishBtn : mode === 'schedule' ? el.blogScheduleBtn : el.blogSaveBtn;
  const oldText = saveButton.textContent;
  saveButton.disabled = true;
  saveButton.textContent = 'Saving…';
  try {
    let result;
    if (current.id) {
      result = await client.from('blogs').update(payload).eq('id', current.id).select().single();
    } else {
      const activeUser = deps.getUser ? deps.getUser() : user;
      payload.created_by = activeUser ? activeUser.id : null;
      result = await client.from('blogs').insert(payload).select().single();
    }
    if (result.error) throw result.error;
    current = normalizeRow(result.data);
    clearDirty();
    renderEditor();
    await loadPosts({ silent: true });
    if (!opts.silent) {
      if (mode === 'publish') deps.showToast(current.published_at && current.status === 'published' ? 'Blog published successfully.' : 'Changes saved.', 'success');
      else if (mode === 'schedule') deps.showToast('Blog scheduled for ' + deps.formatDate(current.scheduled_at) + '.', 'success');
      else deps.showToast(current.status === 'published' ? 'Published changes saved.' : 'Draft saved.', 'success');
    }
    return true;
  } catch (err) {
    console.error('Save blog error:', err);
    deps.showToast(friendlyError(err), 'error');
    return false;
  } finally {
    saveButton.textContent = oldText;
    refreshDerived();
  }
}

async function removeBlog(id) {
  const found = posts.find((post) => String(post.id) === String(id));
  if (!found) return;
  deps.showConfirm('Delete “' + (found.title || 'this draft') + '”? This cannot be undone.', async () => {
    try {
      const { error } = await client.from('blogs').delete().eq('id', id);
      if (error) throw error;
      if (current && String(current.id) === String(id)) showList();
      deps.showToast('Blog deleted.', 'success');
      await loadPosts({ silent: true });
    } catch (err) {
      console.error('Delete blog error:', err);
      deps.showToast(friendlyError(err), 'error');
    }
  });
}

function bindEvents() {
  el.blogNewBtn.addEventListener('click', startNewBlog);
  el.blogRefreshBtn.addEventListener('click', () => loadPosts());
  el.blogSearch.addEventListener('input', renderList);
  el.blogStatusFilter.addEventListener('change', renderList);

  el.blogList.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-blog-edit]');
    if (edit) { editBlog(edit.dataset.blogEdit); return; }
    const remove = event.target.closest('[data-blog-delete]');
    if (remove) removeBlog(remove.dataset.blogDelete);
  });

  el.blogBackBtn.addEventListener('click', () => {
    if (dirty) {
      deps.showConfirm('Discard unsaved changes and go back?', () => { clearDirty(); showList(); loadPosts(); });
      return;
    }
    showList();
    loadPosts();
  });

  el.blogSaveBtn.addEventListener('click', () => saveBlog('save'));
  el.blogPublishBtn.addEventListener('click', () => saveBlog('publish'));
  el.blogScheduleBtn.addEventListener('click', () => saveBlog('schedule'));
  el.blogPreviewBtn.addEventListener('click', () => setTab('preview'));
  el.blogCheckBtn.addEventListener('click', () => {
    syncFromDom();
    refreshDerived();
    const analysis = getAnalysis();
    setTab('seo');
    deps.showToast(analysis.publishOk ? 'All checks passed. Ready to publish.' : analysis.failCount + ' blocking item(s) need attention.', analysis.publishOk ? 'success' : 'error');
  });
  el.blogCheckBtnSide.addEventListener('click', () => el.blogCheckBtn.click());

  $$('[data-blog-tab]', el.blogEditor).forEach((button) => {
    button.addEventListener('click', () => setTab(button.dataset.blogTab));
  });

  el.blogEditor.addEventListener('input', handleEditorInput);
  el.blogEditor.addEventListener('change', handleEditorInput);

  el.blogAddNoteBtn.addEventListener('click', () => {
    const rows = $$('.blog-note-row', el.blogNotesList);
    if (rows.length >= 5) { deps.showToast('Use up to 5 experience notes.', 'error'); return; }
    const row = document.createElement('div');
    row.className = 'blog-note-row';
    row.innerHTML = '<span class="blog-note-number">' + (rows.length + 1) + '</span><input type="text" class="blog-note-input" maxlength="600" placeholder="A real detail only you know…" /><button type="button" class="btn btn--ghost btn--sm blog-note-remove" data-remove-note aria-label="Remove note">×</button>';
    el.blogNotesList.appendChild(row);
    markDirty();
    syncFromDom();
    refreshDerived();
    row.querySelector('input').focus();
  });

  el.blogNotesList.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-remove-note]');
    if (!remove) return;
    remove.closest('.blog-note-row').remove();
    current.outline_approved = false;
    current.checklist_flags.experience_true = false;
    el.blogManualExperience.checked = false;
    $$('.blog-note-row', el.blogNotesList).forEach((row, index) => {
      const number = row.querySelector('.blog-note-number');
      if (number) number.textContent = index + 1;
    });
    markDirty();
    syncFromDom();
    refreshDerived();
  });

  el.blogUploadCoverBtn.addEventListener('click', () => el.blogCoverFile.click());
  el.blogCoverFile.addEventListener('change', async () => {
    const file = el.blogCoverFile.files && el.blogCoverFile.files[0];
    el.blogCoverFile.value = '';
    if (!file) return;
    try {
      el.blogUploadCoverBtn.disabled = true;
      el.blogUploadCoverBtn.textContent = 'Compressing…';
      const url = await uploadCover(file);
      if (!current) return;
      current.cover_image_url = url;
      el.blogCoverUrl.value = url;
      current.checklist_flags.image_source_ok = false;
      el.blogManualImage.checked = false;
      markDirty();
      updateCoverPreview();
      refreshDerived();
      deps.showToast('Cover uploaded. Add clear alt text next.', 'success');
    } catch (err) {
      console.error('Cover upload error:', err);
      deps.showToast(friendlyError(err), 'error');
    } finally {
      el.blogUploadCoverBtn.disabled = false;
      el.blogUploadCoverBtn.textContent = 'Upload image';
    }
  });

  el.blogRemoveCoverBtn.addEventListener('click', () => {
    if (!current) return;
    current.cover_image_url = '';
    el.blogCoverUrl.value = '';
    current.checklist_flags.image_source_ok = false;
    el.blogManualImage.checked = false;
    updateCoverPreview();
    markDirty();
    refreshDerived();
  });

  el.blogAutoBtn.addEventListener('click', () => runAutoGenerate(el.blogAutoBtn));
  if (el.blogAutoRetryBtn) {
    el.blogAutoRetryBtn.addEventListener('click', () => {
      if (!autoRetry || aiBusy) return;
      autoGenerateNow(el.blogAutoRetryBtn, { stage: autoRetry.stage });
    });
  }
  el.blogOutlineBtn.addEventListener('click', () => runAi('outline', null, el.blogOutlineBtn));
  el.blogStepOutline.addEventListener('click', () => runAi('outline', null, el.blogStepOutline));
  el.blogWriteBtn.addEventListener('click', () => runAi('write', null, el.blogWriteBtn));
  el.blogStepWrite.addEventListener('click', () => runAi('write', null, el.blogStepWrite));
  el.blogFillSeoBtn.addEventListener('click', () => runAi('seo', null, el.blogFillSeoBtn));
  el.blogFillSeoBtn2.addEventListener('click', () => runAi('seo', null, el.blogFillSeoBtn2));
  el.blogRegenContentBtn.addEventListener('click', () => runAi('field', 'content_md', el.blogRegenContentBtn));

  $$('[data-regen-field]', el.blogEditor).forEach((button) => {
    button.addEventListener('click', () => runAi('field', button.dataset.regenField, button));
  });

  el.blogApproveOutlineBtn.addEventListener('click', () => {
    syncFromDom();
    if (BlogLib.parseOutline(current.outline_text || current.outline).length < 5) {
      deps.showToast('Add at least 5 outline sections before approving.', 'error');
      return;
    }
    current.outline_approved = true;
    markDirty();
    refreshDerived();
    deps.showToast('Outline approved. You can write the full blog now.', 'success');
  });

  el.blogTitleOptionsList.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-title-option]');
    if (!choice || !current) return;
    current.title = choice.dataset.titleOption;
    el.blogTitle.value = current.title;
    renderTitleOptions();
    markDirty();
    refreshDerived();
  });

  el.blogAddFaqBtn.addEventListener('click', () => {
    if (!current) return;
    syncFromDom();
    if (current.faqs.length >= 5) { deps.showToast('Use up to 5 FAQs.', 'error'); return; }
    current.faqs.push({ question: '', answer: '' });
    renderFaqs();
    markDirty();
    const rows = $$('.blog-faq-row', el.blogFaqs);
    rows[rows.length - 1]?.querySelector('.blog-faq-question')?.focus();
  });

  el.blogFaqs.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-remove-faq]');
    if (!remove || !current) return;
    const row = remove.closest('.blog-faq-row');
    if (row) row.remove();
    syncFromDom();
    renderFaqs();
    markDirty();
    refreshDerived();
  });

  el.blogAddLinkBtn.addEventListener('click', () => {
    if (!current) return;
    syncFromDom();
    if (current.internal_links.length >= 3) { deps.showToast('Use up to 3 internal links.', 'error'); return; }
    current.internal_links.push({ title: '', url: '' });
    current.checklist_flags.internal_links_checked = false;
    el.blogManualLinks.checked = false;
    renderLinks();
    markDirty();
    const rows = $$('.blog-link-row', el.blogLinks);
    rows[rows.length - 1]?.querySelector('.blog-link-title')?.focus();
  });

  el.blogLinks.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-remove-link]');
    if (!remove || !current) return;
    const row = remove.closest('.blog-link-row');
    if (row) row.remove();
    current.checklist_flags.internal_links_checked = false;
    el.blogManualLinks.checked = false;
    syncFromDom();
    renderLinks();
    markDirty();
    refreshDerived();
  });

  el.blogFacts.addEventListener('click', (event) => {
    if (!current) return;
    const remove = event.target.closest('[data-remove-fact]');
    if (remove) {
      const row = remove.closest('.blog-fact-row');
      if (row) row.remove();
      resetFactChecks();
      syncFromDom();
      renderFacts();
      markDirty();
      refreshDerived();
      return;
    }
    if (event.target.closest('#blogAddFactBtn')) {
      const input = $('blogNewFact');
      const text = String(input?.value || '').trim();
      if (!text) return;
      syncFromDom();
      current.facts_to_check.push({ text, checked: false });
      resetFactChecks();
      renderFacts();
      markDirty();
      refreshDerived();
    }
  });
}

function handleEditorInput(event) {
  if (!current) return;
  const target = event.target;
  if (!target || !target.id && !target.closest('.blog-fact-row, .blog-faq-row, .blog-link-row, .blog-note-row')) return;

  if (target.id === 'blogImageAlt') {
    el.blogImageAltSeo.value = target.value;
    if (el.blogCoverImg && !el.blogCoverImg.hidden) el.blogCoverImg.alt = target.value || 'Cover image preview';
  }
  if (target.id === 'blogImageAltSeo') {
    el.blogImageAlt.value = target.value;
    if (el.blogCoverImg && !el.blogCoverImg.hidden) el.blogCoverImg.alt = target.value || 'Cover image preview';
  }
  if (target.id === 'blogNewFact') return;
  if (target.id === 'blogFactsChecked') el.blogFactsCheckedSeo.checked = target.checked;
  if (target.id === 'blogFactsCheckedSeo') el.blogFactsChecked.checked = target.checked;
  if (target.id === 'blogCoverUrl') {
    updateCoverPreview();
    current.checklist_flags.image_source_ok = false;
    el.blogManualImage.checked = false;
  }
  if (target.id === 'blogContent') {
    el.blogManualRead.checked = false;
    resetFactChecks();
  }
  if (target.classList.contains('blog-fact-input')) resetFactChecks();
  if (target.closest('.blog-link-row')) {
    current.checklist_flags.internal_links_checked = false;
    el.blogManualLinks.checked = false;
  }
  if (target.classList.contains('blog-note-input')) {
    current.checklist_flags.experience_true = false;
    el.blogManualExperience.checked = false;
    current.outline_approved = false;
  }
  if (['blogFocusKeyword', 'blogTargetReader', 'blogLanguage', 'blogCategory', 'blogOutline'].includes(target.id)) {
    current.outline_approved = false;
  }
  if (target.id === 'blogSlug' && current.status === 'published') {
    el.blogSlug.value = current.slug || '';
    return;
  }
  if (target.id === 'blogFocusKeyword' && !el.blogSlug.value.trim() && current.status !== 'published') {
    el.blogSlug.value = BlogLib.uniqueSlug(target.value, otherSlugs());
  }

  syncFromDom();
  markDirty();
  refreshDerived();
}

export function initBlogAgent(options) {
  if (initialized) return { open: openSection, refresh: loadPosts };
  deps = options || {};
  client = deps.getClient ? deps.getClient() : null;
  user = deps.getUser ? deps.getUser() : null;
  if (!client) return { open: function () {}, refresh: function () {} };
  cacheDom();
  bindEvents();
  initialized = true;
  return { open: openSection, refresh: loadPosts };
}

function openSection() {
  if (!initialized) return;
  clearNotices();
  el.blogListView.hidden = false;
  el.blogEditor.hidden = true;
  current = null;
  loadPosts();
}
