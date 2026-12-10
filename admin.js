import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.3/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY, ADMIN_EMAIL } from './config.js';
import { initBlogAgent } from './blog-admin.js';

// ============================================================
// Supabase Client & State
// ============================================================
let supabase = null;
let currentUser = null;
let unsavedChanges = false;
let currentPage = 1;
const PAGE_SIZE = 20;
let messageSort = { column: 'created_at', ascending: false };
let blogAgent = null;

// ============================================================
// DOM Elements
// ============================================================
const loginScreen = document.getElementById('loginScreen');
const adminApp = document.getElementById('adminApp');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const loginBtn = document.getElementById('loginBtn');
const passwordInput = document.getElementById('loginPassword');
const passwordToggle = document.getElementById('passwordToggle');
const passwordToggleIcon = document.getElementById('passwordToggleIcon');
const logoutBtn = document.getElementById('logoutBtn');
const hamburger = document.getElementById('hamburger');
const sidebar = document.getElementById('sidebar');
const viewSiteBtn = document.getElementById('viewSiteBtn');
const navItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.admin-section');
const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');

// Stat elements
const statProjects = document.getElementById('statProjects');
const statMessages = document.getElementById('statMessages');
const statUnread = document.getElementById('statUnread');
const statSkills = document.getElementById('statSkills');
const statTools = document.getElementById('statTools');
const statEducation = document.getElementById('statEducation');
const statBlogs = document.getElementById('statBlogs');

// Forms
const heroForm = document.getElementById('heroForm');
const heroPhotoForm = document.getElementById('heroPhotoForm');
const navForm = document.getElementById('navForm');
const aboutForm = document.getElementById('aboutForm');
const aboutPhotoForm = document.getElementById('aboutPhotoForm');
const skillsForm = document.getElementById('skillsForm');
const toolsForm = document.getElementById('toolsForm');
const projectsForm = document.getElementById('projectsForm');
const educationForm = document.getElementById('educationForm');
const faqsForm = document.getElementById('faqsForm');
const contactForm = document.getElementById('contactForm');
const footerForm = document.getElementById('footerForm');

// Image previews
const heroPhotoPreview = document.getElementById('heroPhotoPreview');
const heroPhotoImg = document.getElementById('heroPhotoImg');
const aboutPhotoPreview = document.getElementById('aboutPhotoPreview');
const aboutPhotoImg = document.getElementById('aboutPhotoImg');

// Buttons
const uploadHeroPhotoBtn = document.getElementById('uploadHeroPhotoBtn');
const removeHeroPhotoBtn = document.getElementById('removeHeroPhotoBtn');
const uploadAboutPhotoBtn = document.getElementById('uploadAboutPhotoBtn');
const removeAboutPhotoBtn = document.getElementById('removeAboutPhotoBtn');
const refreshMessagesBtn = document.getElementById('refreshMessagesBtn');
const prevPageBtn = document.getElementById('prevPageBtn');
const nextPageBtn = document.getElementById('nextPageBtn');

// Modals
const confirmModal = document.getElementById('confirmModal');
const confirmMessage = document.getElementById('confirmMessage');
const confirmOk = document.getElementById('confirmOk');
const confirmCancel = document.getElementById('confirmCancel');
const unsavedModal = document.getElementById('unsavedModal');
const unsavedStay = document.getElementById('unsavedStay');
const unsavedLeave = document.getElementById('unsavedLeave');

let confirmCallback = null;

// ============================================================
// Utility Functions
// ============================================================
function $(sel, ctx = document) { return ctx.querySelector(sel); }
function $$(sel, ctx = document) { return Array.from(ctx.querySelectorAll(sel)); }

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 3800);
}

function setLoading(btn, loading) {
  if (loading) { btn.classList.add('loading'); btn.disabled = true; }
  else { btn.classList.remove('loading'); btn.disabled = false; }
}

function validateForm(form) {
  let valid = true;
  $$('input[required], textarea[required], select[required]', form).forEach(el => {
    if (!el.value.trim()) {
      el.classList.add('bad');
      valid = false;
    } else {
      el.classList.remove('bad');
    }
    if (el.type === 'email' && el.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim())) {
      el.classList.add('bad');
      valid = false;
    }
    if (el.type === 'url' && el.value.trim() && !/^https?:\/\//.test(el.value.trim())) {
      el.classList.add('bad');
      valid = false;
    }
  });
  return valid;
}

function markUnsaved() { unsavedChanges = true; }
function markSaved() { unsavedChanges = false; }

function showConfirm(message, callback) {
  confirmMessage.textContent = message;
  confirmCallback = callback;
  confirmModal.hidden = false;
}

function hideConfirm() {
  confirmModal.hidden = true;
  confirmCallback = null;
}

function showUnsavedModal(callback) {
  unsavedModal.hidden = false;
  unsavedModal.dataset.callback = callback ? 'true' : 'false';
  unsavedLeave.onclick = () => {
    unsavedModal.hidden = true;
    if (callback) callback();
  };
}

function hideUnsavedModal() {
  unsavedModal.hidden = true;
}

function debounce(fn, delay) {
  let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}

// ============================================================
// Image Resize & Upload
// ============================================================
async function resizeImage(file, maxDimension = 1600, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    reader.onload = (e) => { img.src = e.target.result; };
    reader.onerror = reject;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width > height) { height = Math.round(height * maxDimension / width); width = maxDimension; }
        else { width = Math.round(width * maxDimension / height); height = maxDimension; }
      }
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(resolve, file.type || 'image/jpeg', quality);
    };
    img.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function uploadImage(file, bucket, path) {
  const resized = await resizeImage(file);
  const { data, error } = await supabase.storage.from(bucket).upload(path, resized, {
    cacheControl: '3600',
    upsert: true,
    contentType: file.type
  });
  if (error) throw error;
  const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(data.path);
  return publicData.publicUrl;
}

async function deleteImage(bucket, path) {
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw error;
}

// ============================================================
// Supabase Init & Auth
// ============================================================
let adminCheckRunning = false;

function authErrorMessage(err) {
  if (!err) return 'Unknown error';
  const msg = String(err.message || err);
  const code = String(err.code || '');
  if (code === '42501' || /permission denied|forbidden|row-level security/i.test(msg)) {
    return 'Database permission denied. Run supabase/fix_permissions.sql in the Supabase SQL Editor, then reload this page.';
  }
  return msg;
}

async function initSupabase() {
  try {
    console.log('[DEBUG] Init Supabase:', SUPABASE_URL);
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log('[DEBUG] Supabase client created');

    // Register the listener BEFORE reading the session so we never miss an event.
    // Do not call other Supabase methods directly inside this callback: it can deadlock.
    supabase.auth.onAuthStateChange((event, session) => {
      console.log('[DEBUG] Auth state change:', event, session ? session.user?.email : null);
      if (event === 'SIGNED_OUT') {
        currentUser = null;
        showLoginScreen();
        return;
      }
      if (event === 'SIGNED_IN' && session?.user) {
        currentUser = session.user;
        setTimeout(() => { checkAdminAccess(); }, 0);
      }
    });

    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    console.log('[DEBUG] getSession:', { session: !!session, error: sessionError });
    if (session) {
      currentUser = session.user;
      console.log('[DEBUG] Existing session user:', currentUser.email);
      await checkAdminAccess();
    } else {
      showLoginScreen();
    }
  } catch (err) {
    console.error('Supabase init error:', err);
    showToast('Failed to initialize Supabase: ' + authErrorMessage(err), 'error');
    showLoginScreen();
  }
}

// Debug: test a public REST call
window.debugSupabase = async () => {
  try {
    const { data, error, status } = await supabase.from('projects').select('*').eq('visible', true).limit(1);
    console.log('[DEBUG] projects REST:', { status, data, error });
    return { status, data, error };
  } catch (err) {
    console.error('[DEBUG] projects REST exception:', err);
    return { error: err.message };
  }
};

async function checkAdminAccess() {
  if (adminCheckRunning) return;
  adminCheckRunning = true;
  try {
    console.log('[DEBUG] checkAdminAccess called, currentUser:', currentUser?.email);
    if (!currentUser) { showLoginScreen(); return; }
    const userEmail = currentUser.email?.toLowerCase();
    const adminEmail = ADMIN_EMAIL.toLowerCase();
    console.log('[DEBUG] Admin check:', { userEmail, adminEmail, match: userEmail === adminEmail });
    if (userEmail !== adminEmail) {
      showToast('Access denied: not authorized admin', 'error');
      await supabase.auth.signOut();
      showLoginScreen();
      return;
    }
    hideLoginScreen();
    if (!blogAgent) {
      blogAgent = initBlogAgent({
        getClient: () => supabase,
        getUser: () => currentUser,
        showToast,
        showConfirm,
        markUnsaved,
        markSaved,
        escapeHtml,
        formatDate
      });
    }
    await loadDashboard();
    openSectionFromRoute();
  } finally {
    adminCheckRunning = false;
  }
}

function setPasswordVisibility(visible) {
  passwordInput.type = visible ? 'text' : 'password';
  passwordToggle.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
  passwordToggle.setAttribute('aria-pressed', String(visible));
  passwordToggle.title = visible ? 'Hide password' : 'Show password';
  passwordToggleIcon.setAttribute('href', visible ? '#i-eye-off' : '#i-eye');
}

function showLoginScreen() {
  setPasswordVisibility(false);
  loginScreen.hidden = false;
  adminApp.hidden = true;
  document.body.style.overflow = 'hidden';
}

function hideLoginScreen() {
  loginScreen.hidden = true;
  adminApp.hidden = false;
  document.body.style.overflow = '';
}

// ============================================================
// Login / Logout
// ============================================================
passwordToggle.addEventListener('click', () => {
  setPasswordVisibility(passwordInput.type === 'password');
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (loginBtn.disabled) return;
  loginError.textContent = '';
  const email = $('#loginEmail').value.trim();
  const password = $('#loginPassword').value;
  console.log('[DEBUG] Login attempt:', email);
  if (!email || !password) { loginError.textContent = 'Please enter email and password'; return; }
  setLoading(loginBtn, true);
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    console.log('[DEBUG] signInWithPassword result:', { data: !!data, error, user: data?.user?.email });
    if (error) throw error;
    if (data?.user) {
      currentUser = data.user;
      await checkAdminAccess();
    }
  } catch (err) {
    console.error('[DEBUG] Login error:', err);
    loginError.textContent = authErrorMessage(err);
    showToast('Login failed: ' + authErrorMessage(err), 'error');
  } finally {
    setLoading(loginBtn, false);
  }
});

logoutBtn.addEventListener('click', async () => {
  if (unsavedChanges) {
    showUnsavedModal(async () => {
      await supabase.auth.signOut();
      markSaved();
    });
  } else {
    await supabase.auth.signOut();
  }
});

// ============================================================
// Sidebar Navigation
// ============================================================
hamburger.addEventListener('click', () => {
  const open = hamburger.classList.toggle('open');
  sidebar.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', String(open));
  // Create overlay if needed
  let overlay = document.querySelector('.sidebar-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', () => {
      hamburger.classList.remove('open');
      sidebar.classList.remove('open');
      overlay.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
    });
  }
  overlay.classList.toggle('open', open);
});

navItems.forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const sectionId = item.dataset.section;
    showSection(sectionId);
    navItems.forEach(i => i.classList.remove('active'));
    item.classList.add('active');
    // Close mobile sidebar
    hamburger.classList.remove('open');
    sidebar.classList.remove('open');
    const overlay = document.querySelector('.sidebar-overlay');
    if (overlay) overlay.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
  });
});

// Quick action buttons
$$('.quick-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    const sectionId = btn.dataset.section;
    showSection(sectionId);
    navItems.forEach(i => i.classList.remove('active'));
    $(`.nav-item[data-section="${sectionId}"]`)?.classList.add('active');
  });
});

function showSection(sectionId) {
  if (unsavedChanges) {
    showUnsavedModal(() => doShowSection(sectionId));
    return;
  }
  doShowSection(sectionId);
}

function doShowSection(sectionId) {
  sections.forEach(s => s.hidden = true);
  const section = $('#' + sectionId);
  if (section) section.hidden = false;
  // Load section data if needed
  loadSectionData(sectionId);
  syncSectionHash(sectionId);
  window.scrollTo(0, 0);
}

// Deep links: /admin/blog (rewritten to admin.html) and admin.html#blogs.
// Hash wins over the path so a section change on /admin/blog survives a refresh.
function sectionFromRoute() {
  try {
    const hash = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
    if (/^[a-z][a-z0-9-]*$/.test(hash) && document.querySelector('.nav-item[data-section="' + hash + '"]')) {
      return hash;
    }
    const path = window.location.pathname.replace(/\/+$/, '');
    if (path === '/admin/blog' || path.endsWith('/admin/blog')) return 'blogs';
  } catch (err) {
    console.warn('[Admin] Route section lookup failed:', err.message);
  }
  return '';
}

let routeSectionOpened = false;
function openSectionFromRoute() {
  if (routeSectionOpened) return;
  routeSectionOpened = true;
  const sectionId = sectionFromRoute();
  if (!sectionId || sectionId === 'dashboard') return;
  showSection(sectionId);
  navItems.forEach((item) => item.classList.toggle('active', item.dataset.section === sectionId));
}

// Keep the URL in sync only on the /admin/blog deep link; plain admin.html
// navigation keeps its existing behaviour.
function syncSectionHash(sectionId) {
  try {
    const path = window.location.pathname.replace(/\/+$/, '');
    if (path !== '/admin/blog' && !path.endsWith('/admin/blog')) return;
    const url = new URL(window.location.href);
    if (url.hash === '#' + sectionId) return;
    url.hash = sectionId;
    window.history.replaceState(null, '', url);
  } catch (err) {
    // History API unavailable: the deep link still works without syncing.
  }
}

async function loadSectionData(sectionId) {
  try {
    switch (sectionId) {
      case 'dashboard': await loadDashboard(); break;
      case 'hero-nav': await loadHeroNav(); break;
      case 'about': await loadAbout(); break;
      case 'skills': await loadSkills(); break;
      case 'tools': await loadTools(); break;
      case 'projects': await loadProjects(); break;
      case 'education': await loadEducation(); break;
      case 'faqs': await loadFAQs(); break;
      case 'contact-footer': await loadContactFooter(); break;
      case 'messages': await loadMessages(); break;
      case 'blogs': if (blogAgent) await blogAgent.open(); break;
    }
  } catch (err) {
    console.error(`Error loading ${sectionId}:`, err);
    showToast(`Failed to load ${sectionId}: ${err.message}`, 'error');
  }
}

// ============================================================
// Tabs
// ============================================================
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    tabPanels.forEach(p => p.classList.remove('active'));
    $('#tab-' + tab)?.classList.add('active');
  });
});

// ============================================================
// List Editor Helpers
// ============================================================
function createListEditor(containerId, templateId, getItemHtml, initialItems = []) {
  const container = $('#' + containerId);
  const itemsContainer = $('.list-items', container);
  const template = $('#' + templateId);
  const addBtn = $('[id^="add"]', container);

  function render() {
    itemsContainer.innerHTML = '';
    initialItems.forEach((item, index) => {
      const clone = template.content.cloneNode(true);
      const itemEl = $('.list-item', clone);
      getItemHtml(itemEl, item, index);
      itemsContainer.appendChild(clone);
    });
    bindListEvents();
  }

  function bindListEvents() {
    $$('.btn--move-up', itemsContainer).forEach((btn, i) => {
      btn.onclick = () => moveItem(i, -1);
    });
    $$('.btn--move-down', itemsContainer).forEach((btn, i) => {
      btn.onclick = () => moveItem(i, 1);
    });
    $$('.btn--danger', itemsContainer).forEach((btn, i) => {
      btn.onclick = () => removeItem(i);
    });
  }

  function moveItem(index, direction) {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= initialItems.length) return;
    [initialItems[index], initialItems[newIndex]] = [initialItems[newIndex], initialItems[index]];
    markUnsaved();
    render();
  }

  function removeItem(index) {
    showConfirm('Delete this item?', () => {
      initialItems.splice(index, 1);
      markUnsaved();
      render();
    });
  }

  if (addBtn) {
    addBtn.onclick = () => {
      const newItem = getDefaultItem();
      initialItems.push(newItem);
      markUnsaved();
      render();
    };
  }

  function getDefaultItem() { return {}; }

  return { render, getItems: () => initialItems, setItems: (items) => { initialItems = items; render(); } };
}

// ============================================================
// Data Loading & Saving - Hero & Nav
// ============================================================
let heroData = null;
let navLinksData = [];

async function loadHeroNav() {
  try {
    // Load hero from site_settings
    const { data: settings, error: settingsError } = await supabase
      .from('site_settings').select('value').eq('key', 'hero').single();
    if (settingsError && settingsError.code !== 'PGRST116') throw settingsError;
    if (settings) {
      heroData = settings.value;
      populateHeroForm(heroData);
    } else {
      heroData = getDefaultHero();
      populateHeroForm(heroData);
    }

    // Load hero photo
    const { data: photoSettings } = await supabase
      .from('site_settings').select('value').eq('key', 'hero_photo').single();
    if (photoSettings?.value?.url) {
      heroPhotoImg.src = photoSettings.value.url;
      heroPhotoImg.style.display = 'block';
      $('.preview-empty', heroPhotoPreview).style.display = 'none';
    }

    // Load nav links
    const { data: navLinks, error: navError } = await supabase
      .from('nav_links').select('*').order('sort_order');
    if (navError) throw navError;
    navLinksData = navLinks || [];
    renderNavLinks(navLinksData);

    markSaved();
  } catch (err) {
    console.error('Load hero/nav error:', err);
    showToast('Failed to load hero/nav: ' + err.message, 'error');
  }
}

function getDefaultHero() {
  return {
    iam: 'I am',
    firstName: 'Soniya',
    lastName: 'Dhull',
    headline: 'Aspiring Digital Marketer | AI Enthusiast | Creative Developer',
    rotatingPhrases: ['exploring AI tools', 'building websites', 'making games', 'creating digital content', 'learning digital marketing'],
    intro: 'A BA student and digital marketing learner who loves turning curiosity into creative digital projects, from websites and games to AI-powered videos and campaigns.',
    quote: 'Curiosity today, creativity tomorrow.',
    sideCards: [
      { icon: 'i-grad', title: 'BA, 2nd Year', subtitle: 'Pursuing' },
      { icon: 'i-sparkles', title: 'Digital Marketing with AI', subtitle: 'Currently learning' }
    ],
    marqueeWords: ['Digital Marketing', 'SEO', 'Social Media', 'Content Creation', 'Prompt Engineering', 'Web Development', 'Game Development', 'Graphic Design', 'Video Editing'],
    ctaText: 'View My Projects',
    ctaUrl: '#projects'
  };
}

function populateHeroForm(data) {
  $('#heroIam').value = data.iam || '';
  $('#heroFirstName').value = data.firstName || '';
  $('#heroLastName').value = data.lastName || '';
  $('#heroHeadline').value = data.headline || '';
  $('#heroIntro').value = data.intro || '';
  $('#heroQuote').value = data.quote || '';
  $('#heroCtaText').value = data.ctaText || '';
  $('#heroCtaUrl').value = data.ctaUrl || '';

  // Rotating phrases
  const phrasesEditor = createListEditor('rotatingPhrasesEditor', 'phraseItemTemplate',
    (el, item) => { $('input', el).value = item; },
    [...(data.rotatingPhrases || [])]
  );

  // Side cards
  const sideCardsEditor = createListEditor('sideCardsEditor', 'sideCardItemTemplate',
    (el, item) => {
      $('input[name="title"]', el).value = item.title || '';
      $('input[name="subtitle"]', el).value = item.subtitle || '';
      $('select[name="icon"]', el).value = item.icon || 'i-grad';
    },
    [...(data.sideCards || [])]
  );

  // Marquee words
  const marqueeEditor = createListEditor('marqueeWordsEditor', 'marqueeWordTemplate',
    (el, item) => { $('input', el).value = item; },
    [...(data.marqueeWords || [])]
  );

  // Store editors globally for saving
  window.heroEditors = { phrasesEditor, sideCardsEditor, marqueeEditor };
}

function renderNavLinks(links) {
  const container = $('#navLinksEditor');
  const itemsContainer = $('.list-items', container);
  const template = $('#navLinkTemplate');
  itemsContainer.innerHTML = '';
  links.forEach((link, index) => {
    const clone = template.content.cloneNode(true);
    const itemEl = $('.list-item', clone);
    $('input[name="label"]', itemEl).value = link.label;
    $('input[name="href"]', itemEl).value = link.href;
    $('select[name="visible"]', itemEl).value = String(link.visible);
    itemEl.dataset.id = link.id;
    itemsContainer.appendChild(clone);
  });
  bindNavLinkEvents();
}

function bindNavLinkEvents() {
  const itemsContainer = $('.list-items', $('#navLinksEditor'));
  $$('.btn--move-up', itemsContainer).forEach((btn, i) => {
    btn.onclick = () => moveNavLink(i, -1);
  });
  $$('.btn--move-down', itemsContainer).forEach((btn, i) => {
    btn.onclick = () => moveNavLink(i, 1);
  });
  $$('.btn--danger', itemsContainer).forEach((btn, i) => {
    btn.onclick = () => removeNavLink(i);
  });
}

function moveNavLink(index, direction) {
  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= navLinksData.length) return;
  [navLinksData[index], navLinksData[newIndex]] = [navLinksData[newIndex], navLinksData[index]];
  markUnsaved();
  renderNavLinks(navLinksData);
}

function removeNavLink(index) {
  showConfirm('Delete this nav link?', () => {
    navLinksData.splice(index, 1);
    markUnsaved();
    renderNavLinks(navLinksData);
  });
}

function getNavLinksFromForm() {
  const itemsContainer = $('.list-items', $('#navLinksEditor'));
  const links = [];
  $$('.list-item', itemsContainer).forEach((item, index) => {
    const id = item.dataset.id;
    links.push({
      id: id ? parseInt(id) : null,
      label: $('input[name="label"]', item).value.trim(),
      href: $('input[name="href"]', item).value.trim(),
      visible: $('select[name="visible"]', item).value === 'true',
      sort_order: index
    });
  });
  return links;
}

// Hero Form Submit
heroForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(heroForm)) { showToast('Please fill all required fields', 'error'); return; }
  const editors = window.heroEditors;
  const data = {
    iam: $('#heroIam').value.trim(),
    firstName: $('#heroFirstName').value.trim(),
    lastName: $('#heroLastName').value.trim(),
    headline: $('#heroHeadline').value.trim(),
    rotatingPhrases: editors.phrasesEditor.getItems(),
    intro: $('#heroIntro').value.trim(),
    quote: $('#heroQuote').value.trim(),
    ctaText: $('#heroCtaText').value.trim(),
    ctaUrl: $('#heroCtaUrl').value.trim(),
    sideCards: editors.sideCardsEditor.getItems(),
    marqueeWords: editors.marqueeEditor.getItems()
  };
  try {
    setLoading($('button[type="submit"]', heroForm), true);
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key: 'hero', value: data, updated_at: new Date().toISOString() });
    if (error) throw error;
    heroData = data;
    markSaved();
    showToast('Hero content saved successfully', 'success');
  } catch (err) {
    console.error('Save hero error:', err);
    showToast('Failed to save hero: ' + err.message, 'error');
  } finally {
    setLoading($('button[type="submit"]', heroForm), false);
  }
});

// Nav Form Submit
navForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(navForm)) { showToast('Please fill all required fields', 'error'); return; }
  const links = getNavLinksFromForm();
  try {
    setLoading($('button[type="submit"]', navForm), true);
    // Delete all and re-insert (simple approach for reordering)
    const { error: delError } = await supabase.from('nav_links').delete().neq('id', 0);
    if (delError) throw delError;
    if (links.length > 0) {
      const { error: insError } = await supabase.from('nav_links').insert(links);
      if (insError) throw insError;
    }
    navLinksData = links.map((l, i) => ({ ...l, id: i + 1 }));
    markSaved();
    showToast('Navigation saved successfully', 'success');
  } catch (err) {
    console.error('Save nav error:', err);
    showToast('Failed to save navigation: ' + err.message, 'error');
  } finally {
    setLoading($('button[type="submit"]', navForm), false);
  }
});

// Hero Photo Upload
heroPhotoForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fileInput = $('#heroPhotoInput');
  if (!fileInput.files[0]) { showToast('Please select a file', 'error'); return; }
  const file = fileInput.files[0];
  try {
    setLoading(uploadHeroPhotoBtn, true);
    const url = await uploadImage(file, 'project-images', `hero/hero-${Date.now()}.jpg`);
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key: 'hero_photo', value: { url }, updated_at: new Date().toISOString() });
    if (error) throw error;
    heroPhotoImg.src = url;
    heroPhotoImg.style.display = 'block';
    $('.preview-empty', heroPhotoPreview).style.display = 'none';
    fileInput.value = '';
    markSaved();
    showToast('Hero photo uploaded successfully', 'success');
  } catch (err) {
    console.error('Upload hero photo error:', err);
    showToast('Failed to upload hero photo: ' + err.message, 'error');
  } finally {
    setLoading(uploadHeroPhotoBtn, false);
  }
});

removeHeroPhotoBtn.addEventListener('click', async () => {
  showConfirm('Remove hero photo?', async () => {
    try {
      setLoading(removeHeroPhotoBtn, true);
      const { error } = await supabase.from('site_settings').delete().eq('key', 'hero_photo');
      if (error) throw error;
      heroPhotoImg.src = '';
      heroPhotoImg.style.display = 'none';
      $('.preview-empty', heroPhotoPreview).style.display = 'block';
      markSaved();
      showToast('Hero photo removed', 'success');
    } catch (err) {
      console.error('Remove hero photo error:', err);
      showToast('Failed to remove hero photo: ' + err.message, 'error');
    } finally {
      setLoading(removeHeroPhotoBtn, false);
    }
  });
});

// ============================================================
// About Section
// ============================================================
let aboutData = null;
let aboutPhotoUrl = null;

async function loadAbout() {
  try {
    const { data: settings, error } = await supabase
      .from('site_settings').select('value').eq('key', 'about').single();
    if (error && error.code !== 'PGRST116') throw error;
    if (settings) {
      aboutData = settings.value;
    } else {
      aboutData = getDefaultAbout();
    }
    populateAboutForm(aboutData);

    // Load about photo
    const { data: photoSettings } = await supabase
      .from('site_settings').select('value').eq('key', 'about_photo').single();
    if (photoSettings?.value?.url) {
      aboutPhotoUrl = photoSettings.value.url;
      aboutPhotoImg.src = photoSettings.value.url;
      aboutPhotoImg.style.display = 'block';
      $('.preview-empty', aboutPhotoPreview).style.display = 'none';
    }
    markSaved();
  } catch (err) {
    console.error('Load about error:', err);
    showToast('Failed to load about: ' + err.message, 'error');
  }
}

function getDefaultAbout() {
  return {
    heading: 'About Me',
    rotatingWords: ['learner', 'creator', 'explorer', 'website builder', 'future digital marketer'],
    para1: 'Hi, I\'m Soniya Dhull. I\'m pursuing my BA (2nd Year) while also learning Digital Marketing with AI.',
    para2: 'I enjoy learning new technologies, exploring AI tools and creating digital projects that bring ideas to life. My interests meet where creativity and technology overlap: website development, digital marketing, content creation and artificial intelligence.',
    tags: ['BA 2nd Year', 'Digital Marketing with AI', 'AI Explorer'],
    script: 'Always learning, always creating.'
  };
}

function populateAboutForm(data) {
  $('#aboutHeading').value = data.heading || '';
  $('#aboutPara1').value = data.para1 || '';
  $('#aboutPara2').value = data.para2 || '';
  $('#aboutScript').value = data.script || '';

  // Rotating words
  const rotatingEditor = createListEditor('aboutRotatingEditor', 'aboutRotatingTemplate',
    (el, item) => { $('input', el).value = item; },
    [...(data.rotatingWords || [])]
  );

  // Tags
  const tagsEditor = createListEditor('aboutTagsEditor', 'aboutTagTemplate',
    (el, item) => { $('input', el).value = item; },
    [...(data.tags || [])]
  );

  window.aboutEditors = { rotatingEditor, tagsEditor };
}

aboutForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(aboutForm)) { showToast('Please fill all required fields', 'error'); return; }
  const editors = window.aboutEditors;
  const data = {
    heading: $('#aboutHeading').value.trim(),
    rotatingWords: editors.rotatingEditor.getItems(),
    para1: $('#aboutPara1').value.trim(),
    para2: $('#aboutPara2').value.trim(),
    tags: editors.tagsEditor.getItems(),
    script: $('#aboutScript').value.trim()
  };
  try {
    setLoading($('button[type="submit"]', aboutForm), true);
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key: 'about', value: data, updated_at: new Date().toISOString() });
    if (error) throw error;
    aboutData = data;
    markSaved();
    showToast('About content saved successfully', 'success');
  } catch (err) {
    console.error('Save about error:', err);
    showToast('Failed to save about: ' + err.message, 'error');
  } finally {
    setLoading($('button[type="submit"]', aboutForm), false);
  }
});

// About Photo Upload
aboutPhotoForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fileInput = $('#aboutPhotoInput');
  if (!fileInput.files[0]) { showToast('Please select a file', 'error'); return; }
  const file = fileInput.files[0];
  try {
    setLoading(uploadAboutPhotoBtn, true);
    const url = await uploadImage(file, 'project-images', `about/about-${Date.now()}.jpg`);
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key: 'about_photo', value: { url }, updated_at: new Date().toISOString() });
    if (error) throw error;
    aboutPhotoUrl = url;
    aboutPhotoImg.src = url;
    aboutPhotoImg.style.display = 'block';
    $('.preview-empty', aboutPhotoPreview).style.display = 'none';
    fileInput.value = '';
    markSaved();
    showToast('About photo uploaded successfully', 'success');
  } catch (err) {
    console.error('Upload about photo error:', err);
    showToast('Failed to upload about photo: ' + err.message, 'error');
  } finally {
    setLoading(uploadAboutPhotoBtn, false);
  }
});

removeAboutPhotoBtn.addEventListener('click', async () => {
  showConfirm('Remove about photo?', async () => {
    try {
      setLoading(removeAboutPhotoBtn, true);
      const { error } = await supabase.from('site_settings').delete().eq('key', 'about_photo');
      if (error) throw error;
      aboutPhotoUrl = null;
      aboutPhotoImg.src = '';
      aboutPhotoImg.style.display = 'none';
      $('.preview-empty', aboutPhotoPreview).style.display = 'block';
      markSaved();
      showToast('About photo removed', 'success');
    } catch (err) {
      console.error('Remove about photo error:', err);
      showToast('Failed to remove about photo: ' + err.message, 'error');
    } finally {
      setLoading(removeAboutPhotoBtn, false);
    }
  });
});

// ============================================================
// Skills Section
// ============================================================
let skillsData = [];

async function loadSkills() {
  try {
    const { data, error } = await supabase.from('skills').select('*').order('sort_order');
    if (error) throw error;
    skillsData = data || [];
    renderSkills(skillsData);
    markSaved();
  } catch (err) {
    console.error('Load skills error:', err);
    showToast('Failed to load skills: ' + err.message, 'error');
  }
}

function renderSkills(skills) {
  const container = $('#skillsEditor');
  const itemsContainer = $('.list-items', container);
  const template = $('#skillTemplate');
  itemsContainer.innerHTML = '';
  skills.forEach((skill, index) => {
    const clone = template.content.cloneNode(true);
    const itemEl = $('.list-item', clone);
    const nameInput = $('input[name="name"]', itemEl);
    const iconSelect = $('select[name="icon"]', itemEl);
    const iconPreview = $('.skill-icon-preview', itemEl);
    nameInput.value = skill.name;
    iconSelect.value = skill.icon || 'i-code';
    iconPreview.innerHTML = `<svg class="ic skill-icon"><use href="#${skill.icon || 'i-code'}" /></svg>`;
    nameInput.addEventListener('input', () => markUnsaved());
    iconSelect.addEventListener('change', () => {
      iconPreview.innerHTML = `<svg class="ic skill-icon"><use href="#${iconSelect.value}" /></svg>`;
      markUnsaved();
    });
    $('select[name="visible"]', itemEl).value = String(skill.visible);
    itemEl.dataset.id = skill.id;
    itemsContainer.appendChild(clone);
  });
  bindSkillEvents();
}

function bindSkillEvents() {
  const itemsContainer = $('.list-items', $('#skillsEditor'));
  $$('.btn--move-up', itemsContainer).forEach((btn, i) => btn.onclick = () => moveSkill(i, -1));
  $$('.btn--move-down', itemsContainer).forEach((btn, i) => btn.onclick = () => moveSkill(i, 1));
  $$('.btn--danger', itemsContainer).forEach((btn, i) => btn.onclick = () => removeSkill(i));
}

function moveSkill(index, direction) {
  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= skillsData.length) return;
  [skillsData[index], skillsData[newIndex]] = [skillsData[newIndex], skillsData[index]];
  markUnsaved();
  renderSkills(skillsData);
}

function removeSkill(index) {
  showConfirm('Delete this skill?', () => {
    skillsData.splice(index, 1);
    markUnsaved();
    renderSkills(skillsData);
  });
}

function getSkillsFromForm() {
  const itemsContainer = $('.list-items', $('#skillsEditor'));
  const skills = [];
  $$('.list-item', itemsContainer).forEach((item, index) => {
    const id = item.dataset.id;
    skills.push({
      id: id ? parseInt(id) : null,
      name: $('input[name="name"]', item).value.trim(),
      icon: $('select[name="icon"]', item).value,
      visible: $('select[name="visible"]', item).value === 'true',
      sort_order: index
    });
  });
  return skills;
}

skillsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(skillsForm)) { showToast('Please fill all required fields', 'error'); return; }
  const skills = getSkillsFromForm();
  try {
    setLoading($('button[type="submit"]', skillsForm), true);
    const { error: delError } = await supabase.from('skills').delete().neq('id', 0);
    if (delError) throw delError;
    if (skills.length > 0) {
      const { error: insError } = await supabase.from('skills').insert(skills);
      if (insError) throw insError;
    }
    skillsData = skills.map((s, i) => ({ ...s, id: i + 1 }));
    markSaved();
    showToast('Skills saved successfully', 'success');
  } catch (err) {
    console.error('Save skills error:', err);
    showToast('Failed to save skills: ' + err.message, 'error');
  } finally {
    setLoading($('button[type="submit"]', skillsForm), false);
  }
});

// ============================================================
// Tools Section
// ============================================================
let toolsData = [];

async function loadTools() {
  try {
    const { data, error } = await supabase.from('tools').select('*').order('sort_order');
    if (error) throw error;
    toolsData = data || [];
    renderTools(toolsData);
    markSaved();
  } catch (err) {
    console.error('Load tools error:', err);
    showToast('Failed to load tools: ' + err.message, 'error');
  }
}

function renderTools(tools) {
  const container = $('#toolsEditor');
  const itemsContainer = $('.list-items', container);
  const template = $('#toolTemplate');
  itemsContainer.innerHTML = '';
  tools.forEach((tool, index) => {
    const clone = template.content.cloneNode(true);
    const itemEl = $('.list-item', clone);
    $('input[name="name"]', itemEl).value = tool.name;
    $('input[name="subtitle"]', itemEl).value = tool.subtitle || '';
    // Show current logo if exists
    if (tool.logo_url) {
      const preview = document.createElement('div');
      preview.className = 'image-preview-small';
      preview.innerHTML = `<img src="${tool.logo_url}" alt="${tool.name} logo" style="max-height:60px;">`;
      $('.tool-logo-input', itemEl).prepend(preview);
    }
    $('select[name="visible"]', itemEl).value = String(tool.visible);
    itemEl.dataset.id = tool.id;
    itemsContainer.appendChild(clone);
  });
  bindToolEvents();
}

function bindToolEvents() {
  const itemsContainer = $('.list-items', $('#toolsEditor'));
  $$('.btn--move-up', itemsContainer).forEach((btn, i) => btn.onclick = () => moveTool(i, -1));
  $$('.btn--move-down', itemsContainer).forEach((btn, i) => btn.onclick = () => moveTool(i, 1));
  $$('.btn--danger', itemsContainer).forEach((btn, i) => btn.onclick = () => removeTool(i));
}

function moveTool(index, direction) {
  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= toolsData.length) return;
  [toolsData[index], toolsData[newIndex]] = [toolsData[newIndex], toolsData[index]];
  markUnsaved();
  renderTools(toolsData);
}

function removeTool(index) {
  showConfirm('Delete this tool?', async () => {
    const tool = toolsData[index];
    if (tool.logo_url) {
      try {
        // Try to delete from storage if it's our bucket
        const url = new URL(tool.logo_url);
        if (url.pathname.includes('/project-images/')) {
          const path = url.pathname.split('/project-images/')[1];
          await deleteImage('project-images', path);
        }
      } catch (e) { console.warn('Could not delete tool logo from storage:', e); }
    }
    toolsData.splice(index, 1);
    markUnsaved();
    renderTools(toolsData);
  });
}

function getToolsFromForm() {
  const itemsContainer = $('.list-items', $('#toolsEditor'));
  const tools = [];
  $$('.list-item', itemsContainer).forEach((item, index) => {
    const id = item.dataset.id;
    const fileInput = $('input[name="logoFile"]', item);
    const urlInput = $('input[name="logoUrl"]', item);
    tools.push({
      id: id ? parseInt(id) : null,
      name: $('input[name="name"]', item).value.trim(),
      subtitle: $('input[name="subtitle"]', item).value.trim(),
      logo_url: fileInput.files[0] ? 'UPLOAD_PENDING' : (urlInput.value.trim() || null),
      logo_file: fileInput.files[0] || null,
      visible: $('select[name="visible"]', item).value === 'true',
      sort_order: index
    });
  });
  return tools;
}

toolsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(toolsForm)) { showToast('Please fill all required fields', 'error'); return; }
  const tools = getToolsFromForm();
  try {
    setLoading($('button[type="submit"]', toolsForm), true);
    const { error: delError } = await supabase.from('tools').delete().neq('id', 0);
    if (delError) throw delError;

    for (const tool of tools) {
      let logoUrl = tool.logo_url;
      if (tool.logo_file) {
        logoUrl = await uploadImage(tool.logo_file, 'project-images', `tools/${tool.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.jpg`);
      }
      const { error: insError } = await supabase.from('tools').insert({
        name: tool.name,
        subtitle: tool.subtitle,
        logo_url: logoUrl,
        visible: tool.visible,
        sort_order: tool.sort_order
      });
      if (insError) throw insError;
    }
    markSaved();
    showToast('Tools saved successfully', 'success');
    await loadTools(); // Refresh to get IDs
  } catch (err) {
    console.error('Save tools error:', err);
    showToast('Failed to save tools: ' + err.message, 'error');
  } finally {
    setLoading($('button[type="submit"]', toolsForm), false);
  }
});

// ============================================================
// Projects Section
// ============================================================
let projectsData = [];

async function loadProjects() {
  try {
    const { data, error } = await supabase.from('projects').select('*').order('sort_order');
    if (error) throw error;
    projectsData = data || [];
    renderProjects(projectsData);
    markSaved();
  } catch (err) {
    console.error('Load projects error:', err);
    showToast('Failed to load projects: ' + err.message, 'error');
  }
}

function renderProjects(projects) {
  const container = $('#projectsEditor');
  const itemsContainer = $('.list-items', container);
  const template = $('#projectTemplate');
  itemsContainer.innerHTML = '';
  projects.forEach((project, index) => {
    const clone = template.content.cloneNode(true);
    const itemEl = $('.list-item', clone);
    const summary = $('summary', itemEl);
    summary.querySelector('.project-title-field').textContent = project.title || 'New Project';
    summary.querySelector('input[type="checkbox"]').checked = project.visible;

    $('input[name="title"]', itemEl).value = project.title || '';
    $('input[name="tag"]', itemEl).value = project.tag || '';
    $('textarea[name="description"]', itemEl).value = project.description || '';
    $('input[name="liveUrl"]', itemEl).value = project.live_url || '';
    $('input[name="viewUrl"]', itemEl).value = project.view_url || '';

    if (project.image_url) {
      const preview = $('[data-preview]', itemEl);
      preview.innerHTML = `<img src="${project.image_url}" alt="${project.title}">`;
    }

    itemEl.dataset.id = project.id;
    itemsContainer.appendChild(clone);
  });
  bindProjectEvents();
}

function bindProjectEvents() {
  const itemsContainer = $('.list-items', $('#projectsEditor'));
  $$('.btn--move-up', itemsContainer).forEach((btn, i) => btn.onclick = () => moveProject(i, -1));
  $$('.btn--move-down', itemsContainer).forEach((btn, i) => btn.onclick = () => moveProject(i, 1));
  $$('.btn--danger', itemsContainer).forEach((btn, i) => btn.onclick = () => removeProject(i));

  // File input preview
  $$('input[name="imageFile"]', itemsContainer).forEach(input => {
    input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      const preview = e.target.closest('.list-item').querySelector('[data-preview]');
      if (file && preview) {
        const url = URL.createObjectURL(file);
        preview.innerHTML = `<img src="${url}" alt="Preview">`;
      }
    });
  });
}

function moveProject(index, direction) {
  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= projectsData.length) return;
  [projectsData[index], projectsData[newIndex]] = [projectsData[newIndex], projectsData[index]];
  markUnsaved();
  renderProjects(projectsData);
}

function removeProject(index) {
  showConfirm('Delete this project?', async () => {
    const project = projectsData[index];
    if (project.image_url) {
      try {
        const url = new URL(project.image_url);
        if (url.pathname.includes('/project-images/')) {
          const path = url.pathname.split('/project-images/')[1];
          await deleteImage('project-images', path);
        }
      } catch (e) { console.warn('Could not delete project image from storage:', e); }
    }
    projectsData.splice(index, 1);
    markUnsaved();
    renderProjects(projectsData);
  });
}

function getProjectsFromForm() {
  const itemsContainer = $('.list-items', $('#projectsEditor'));
  const projects = [];
  $$('.list-item', itemsContainer).forEach((item, index) => {
    const id = item.dataset.id;
    const fileInput = $('input[name="imageFile"]', item);
    projects.push({
      id: id ? parseInt(id) : null,
      title: $('input[name="title"]', item).value.trim(),
      tag: $('input[name="tag"]', item).value.trim(),
      description: $('textarea[name="description"]', item).value.trim(),
      live_url: $('input[name="liveUrl"]', item).value.trim() || null,
      view_url: $('input[name="viewUrl"]', item).value.trim() || null,
      image_file: fileInput.files[0] || null,
      visible: item.querySelector('input[type="checkbox"]').checked,
      sort_order: index
    });
  });
  return projects;
}

projectsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(projectsForm)) { showToast('Please fill all required fields', 'error'); return; }
  const projects = getProjectsFromForm();
  try {
    setLoading($('button[type="submit"]', projectsForm), true);
    const { error: delError } = await supabase.from('projects').delete().neq('id', 0);
    if (delError) throw delError;

    for (const project of projects) {
      let imageUrl = project.image_url;
      if (project.image_file) {
        imageUrl = await uploadImage(project.image_file, 'project-images', `projects/${project.title.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.jpg`);
      }
      const { error: insError } = await supabase.from('projects').insert({
        title: project.title,
        tag: project.tag,
        description: project.description,
        live_url: project.live_url,
        view_url: project.view_url,
        image_url: imageUrl,
        visible: project.visible,
        sort_order: project.sort_order
      });
      if (insError) throw insError;
    }
    markSaved();
    showToast('Projects saved successfully', 'success');
    await loadProjects();
  } catch (err) {
    console.error('Save projects error:', err);
    showToast('Failed to save projects: ' + err.message, 'error');
  } finally {
    setLoading($('button[type="submit"]', projectsForm), false);
  }
});

// ============================================================
// Education Section
// ============================================================
let educationData = [];

async function loadEducation() {
  try {
    const { data, error } = await supabase.from('education').select('*').order('sort_order');
    if (error) throw error;
    educationData = data || [];
    renderEducation(educationData);
    markSaved();
  } catch (err) {
    console.error('Load education error:', err);
    showToast('Failed to load education: ' + err.message, 'error');
  }
}

function renderEducation(education) {
  const container = $('#educationEditor');
  const itemsContainer = $('.list-items', container);
  const template = $('#educationTemplate');
  itemsContainer.innerHTML = '';
  education.forEach((edu, index) => {
    const clone = template.content.cloneNode(true);
    const itemEl = $('.list-item', clone);
    $('input[name="title"]', itemEl).value = edu.title;
    $('input[name="status"]', itemEl).value = edu.status || '';
    $('input[name="place"]', itemEl).value = edu.place || '';
    $('textarea[name="description"]', itemEl).value = edu.description || '';
    $('select[name="visible"]', itemEl).value = String(edu.visible);
    itemEl.dataset.id = edu.id;
    itemsContainer.appendChild(clone);
  });
  bindEducationEvents();
}

function bindEducationEvents() {
  const itemsContainer = $('.list-items', $('#educationEditor'));
  $$('.btn--move-up', itemsContainer).forEach((btn, i) => btn.onclick = () => moveEducation(i, -1));
  $$('.btn--move-down', itemsContainer).forEach((btn, i) => btn.onclick = () => moveEducation(i, 1));
  $$('.btn--danger', itemsContainer).forEach((btn, i) => btn.onclick = () => removeEducation(i));
}

function moveEducation(index, direction) {
  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= educationData.length) return;
  [educationData[index], educationData[newIndex]] = [educationData[newIndex], educationData[index]];
  markUnsaved();
  renderEducation(educationData);
}

function removeEducation(index) {
  showConfirm('Delete this education entry?', () => {
    educationData.splice(index, 1);
    markUnsaved();
    renderEducation(educationData);
  });
}

function getEducationFromForm() {
  const itemsContainer = $('.list-items', $('#educationEditor'));
  const education = [];
  $$('.list-item', itemsContainer).forEach((item, index) => {
    const id = item.dataset.id;
    education.push({
      id: id ? parseInt(id) : null,
      title: $('input[name="title"]', item).value.trim(),
      status: $('input[name="status"]', item).value.trim(),
      place: $('input[name="place"]', item).value.trim(),
      description: $('textarea[name="description"]', item).value.trim(),
      visible: $('select[name="visible"]', item).value === 'true',
      sort_order: index
    });
  });
  return education;
}

educationForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(educationForm)) { showToast('Please fill all required fields', 'error'); return; }
  const education = getEducationFromForm();
  try {
    setLoading($('button[type="submit"]', educationForm), true);
    const { error: delError } = await supabase.from('education').delete().neq('id', 0);
    if (delError) throw delError;
    if (education.length > 0) {
      const { error: insError } = await supabase.from('education').insert(education);
      if (insError) throw insError;
    }
    educationData = education.map((e, i) => ({ ...e, id: i + 1 }));
    markSaved();
    showToast('Education saved successfully', 'success');
  } catch (err) {
    console.error('Save education error:', err);
    showToast('Failed to save education: ' + err.message, 'error');
  } finally {
    setLoading($('button[type="submit"]', educationForm), false);
  }
});

// ============================================================
// FAQs Section
// ============================================================
let faqsData = [];

async function loadFAQs() {
  try {
    const { data, error } = await supabase.from('faqs').select('*').order('sort_order');
    if (error) throw error;
    faqsData = data || [];
    renderFAQs(faqsData);
    markSaved();
  } catch (err) {
    console.error('Load FAQs error:', err);
    showToast('Failed to load FAQs: ' + err.message, 'error');
  }
}

function renderFAQs(faqs) {
  const container = $('#faqsEditor');
  const itemsContainer = $('.list-items', container);
  const template = $('#faqTemplate');
  itemsContainer.innerHTML = '';
  faqs.forEach((faq, index) => {
    const clone = template.content.cloneNode(true);
    const itemEl = $('.list-item', clone);
    const summary = $('summary', itemEl);
    summary.querySelector('.faq-question-field').textContent = faq.question || 'New Question';
    summary.querySelector('input[type="checkbox"]').checked = faq.visible;

    $('input[name="question"]', itemEl).value = faq.question;
    $('textarea[name="answer"]', itemEl).value = faq.answer;

    itemEl.dataset.id = faq.id;
    itemsContainer.appendChild(clone);
  });
  bindFAQEvents();
}

function bindFAQEvents() {
  const itemsContainer = $('.list-items', $('#faqsEditor'));
  $$('.btn--move-up', itemsContainer).forEach((btn, i) => btn.onclick = () => moveFAQ(i, -1));
  $$('.btn--move-down', itemsContainer).forEach((btn, i) => btn.onclick = () => moveFAQ(i, 1));
  $$('.btn--danger', itemsContainer).forEach((btn, i) => btn.onclick = () => removeFAQ(i));
}

function moveFAQ(index, direction) {
  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= faqsData.length) return;
  [faqsData[index], faqsData[newIndex]] = [faqsData[newIndex], faqsData[index]];
  markUnsaved();
  renderFAQs(faqsData);
}

function removeFAQ(index) {
  showConfirm('Delete this FAQ?', () => {
    faqsData.splice(index, 1);
    markUnsaved();
    renderFAQs(faqsData);
  });
}

function getFAQsFromForm() {
  const itemsContainer = $('.list-items', $('#faqsEditor'));
  const faqs = [];
  $$('.list-item', itemsContainer).forEach((item, index) => {
    const id = item.dataset.id;
    faqs.push({
      id: id ? parseInt(id) : null,
      question: $('input[name="question"]', item).value.trim(),
      answer: $('textarea[name="answer"]', item).value.trim(),
      visible: item.querySelector('input[type="checkbox"]').checked,
      sort_order: index
    });
  });
  return faqs;
}

faqsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(faqsForm)) { showToast('Please fill all required fields', 'error'); return; }
  const faqs = getFAQsFromForm();
  try {
    setLoading($('button[type="submit"]', faqsForm), true);
    const { error: delError } = await supabase.from('faqs').delete().neq('id', 0);
    if (delError) throw delError;
    if (faqs.length > 0) {
      const { error: insError } = await supabase.from('faqs').insert(faqs);
      if (insError) throw insError;
    }
    faqsData = faqs.map((f, i) => ({ ...f, id: i + 1 }));
    markSaved();
    showToast('FAQs saved successfully', 'success');
  } catch (err) {
    console.error('Save FAQs error:', err);
    showToast('Failed to save FAQs: ' + err.message, 'error');
  } finally {
    setLoading($('button[type="submit"]', faqsForm), false);
  }
});

// ============================================================
// Contact & Footer Section
// ============================================================
let contactData = null;
let footerData = null;

async function loadContactFooter() {
  try {
    const [{ data: contact, error: contactError }, { data: footer, error: footerError }] = await Promise.all([
      supabase.from('site_settings').select('value').eq('key', 'contact').single(),
      supabase.from('site_settings').select('value').eq('key', 'footer').single()
    ]);
    if (contactError && contactError.code !== 'PGRST116') throw contactError;
    if (footerError && footerError.code !== 'PGRST116') throw footerError;

    contactData = contact?.value || getDefaultContact();
    footerData = footer?.value || getDefaultFooter();

    populateContactForm(contactData);
    populateFooterForm(footerData);
    markSaved();
  } catch (err) {
    console.error('Load contact/footer error:', err);
    showToast('Failed to load contact/footer: ' + err.message, 'error');
  }
}

function getDefaultContact() {
  return {
    email: 'soniyadhull27@gmail.com',
    linkedin: 'https://www.linkedin.com/in/soniya-dhull-9373a743a',
    github: 'https://github.com/soniyadhull',
    extraLinks: []
  };
}

function getDefaultFooter() {
  return { text: 'Thank you for visiting ♥' };
}

function populateContactForm(data) {
  $('#contactEmail').value = data.email || '';
  $('#contactLinkedIn').value = data.linkedin || '';
  $('#contactGitHub').value = data.github || '';

  const extraLinksEditor = createListEditor('extraLinksEditor', 'extraLinkTemplate',
    (el, item) => {
      $('input[name="label"]', el).value = item.label || '';
      $('input[name="url"]', el).value = item.url || '';
    },
    [...(data.extraLinks || [])]
  );
  window.contactEditors = { extraLinksEditor };
}

function populateFooterForm(data) {
  $('#footerText').value = data.text || '';
}

contactForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(contactForm)) { showToast('Please fill all required fields', 'error'); return; }
  const editors = window.contactEditors;
  const data = {
    email: $('#contactEmail').value.trim(),
    linkedin: $('#contactLinkedIn').value.trim(),
    github: $('#contactGitHub').value.trim(),
    extraLinks: editors.extraLinksEditor.getItems()
  };
  try {
    setLoading($('button[type="submit"]', contactForm), true);
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key: 'contact', value: data, updated_at: new Date().toISOString() });
    if (error) throw error;
    contactData = data;
    markSaved();
    showToast('Contact info saved successfully', 'success');
  } catch (err) {
    console.error('Save contact error:', err);
    showToast('Failed to save contact: ' + err.message, 'error');
  } finally {
    setLoading($('button[type="submit"]', contactForm), false);
  }
});

footerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(footerForm)) { showToast('Please fill all required fields', 'error'); return; }
  const data = { text: $('#footerText').value.trim() };
  try {
    setLoading($('button[type="submit"]', footerForm), true);
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key: 'footer', value: data, updated_at: new Date().toISOString() });
    if (error) throw error;
    footerData = data;
    markSaved();
    showToast('Footer saved successfully', 'success');
  } catch (err) {
    console.error('Save footer error:', err);
    showToast('Failed to save footer: ' + err.message, 'error');
  } finally {
    setLoading($('button[type="submit"]', footerForm), false);
  }
});

// ============================================================
// Messages Section
// ============================================================
async function loadDashboard() {
  try {
    const results = await Promise.all([
      supabase.from('projects').select('*', { count: 'exact', head: true }).eq('visible', true),
      supabase.from('messages').select('*', { count: 'exact', head: true }),
      supabase.from('messages').select('*', { count: 'exact', head: true }).eq('is_read', false),
      supabase.from('skills').select('*', { count: 'exact', head: true }).eq('visible', true),
      supabase.from('tools').select('*', { count: 'exact', head: true }).eq('visible', true),
      supabase.from('education').select('*', { count: 'exact', head: true }).eq('visible', true)
    ]);

    // Supabase returns { error } instead of throwing, so check it manually.
    const firstError = results.find(r => r.error)?.error;
    if (firstError) throw firstError;

    const [
      { count: projectsCount },
      { count: messagesCount },
      { count: unreadCount },
      { count: skillsCount },
      { count: toolsCount },
      { count: educationCount }
    ] = results;

    statProjects.textContent = projectsCount ?? '—';
    statMessages.textContent = messagesCount ?? '—';
    statUnread.textContent = unreadCount ?? '—';
    statSkills.textContent = skillsCount ?? '—';
    statTools.textContent = toolsCount ?? '—';
    statEducation.textContent = educationCount ?? '—';

    try {
      const { count: blogsCount } = await supabase
        .from('blogs')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'published');
      statBlogs.textContent = blogsCount ?? '—';
    } catch (blogErr) {
      statBlogs.textContent = '—';
    }
  } catch (err) {
    console.error('Load dashboard error:', err);
    showToast('Failed to load dashboard: ' + authErrorMessage(err), 'error');
  }
}

async function loadMessages(page = 1) {
  currentPage = page;
  try {
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const { data, error, count } = await supabase
      .from('messages')
      .select('*', { count: 'exact' })
      .order(messageSort.column, { ascending: messageSort.ascending })
      .range(from, to);

    if (error) throw error;
    renderMessages(data || []);
    updatePagination(count);
  } catch (err) {
    console.error('Load messages error:', err);
    showToast('Failed to load messages: ' + err.message, 'error');
  }
}

function renderMessages(messages) {
  const tbody = $('#messagesBody');
  if (messages.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No messages found</td></tr>';
    return;
  }
  tbody.innerHTML = messages.map(msg => `
    <tr data-id="${msg.id}">
      <td>${escapeHtml(msg.name)}</td>
      <td>${escapeHtml(msg.email)}</td>
      <td class="msg-preview">${escapeHtml(msg.message)}</td>
      <td class="msg-date">${formatDate(msg.created_at)}</td>
      <td><span class="badge ${msg.is_read ? 'badge--read' : 'badge--unread'}">${msg.is_read ? 'Read' : 'Unread'}</span></td>
      <td>
        <div class="table-actions">
          <button class="btn btn--icon btn--toggle-read" aria-label="${msg.is_read ? 'Mark unread' : 'Mark read'}">
            <svg class="ic"><use href="#i-${msg.is_read ? 'mail-open' : 'mail'}"/></svg>
          </button>
          <a href="mailto:${escapeHtml(msg.email)}?subject=Re:%20Portfolio%20message&body=${encodeURIComponent('Hi ' + msg.name + ',\n\n')}" class="btn btn--icon" aria-label="Reply via email"><svg class="ic"><use href="#i-mail"/></svg></a>
          <button class="btn btn--icon btn--danger btn--delete-msg" aria-label="Delete message"><svg class="ic"><use href="#i-trash"/></svg></button>
        </div>
      </td>
    </tr>
  `).join('');

  // Bind events
  $$('.btn--toggle-read', tbody).forEach(btn => {
    btn.onclick = async (e) => {
      const row = e.target.closest('tr');
      const id = row.dataset.id;
      const msg = messages.find(m => m.id == id);
      if (msg) await toggleMessageRead(id, !msg.is_read);
    };
  });
  $$('.btn--delete-msg', tbody).forEach(btn => {
    btn.onclick = (e) => {
      const row = e.target.closest('tr');
      const id = row.dataset.id;
      showConfirm('Delete this message?', () => deleteMessage(id));
    };
  });
}

async function toggleMessageRead(id, isRead) {
  try {
    const { error } = await supabase.from('messages').update({ is_read: isRead }).eq('id', id);
    if (error) throw error;
    showToast(isRead ? 'Marked as read' : 'Marked as unread', 'success');
    await loadMessages(currentPage);
    await loadDashboard();
  } catch (err) {
    console.error('Toggle read error:', err);
    showToast('Failed to update message: ' + err.message, 'error');
  }
}

async function deleteMessage(id) {
  try {
    const { error } = await supabase.from('messages').delete().eq('id', id);
    if (error) throw error;
    showToast('Message deleted', 'success');
    await loadMessages(currentPage);
    await loadDashboard();
  } catch (err) {
    console.error('Delete message error:', err);
    showToast('Failed to delete message: ' + err.message, 'error');
  }
}

function updatePagination(totalCount) {
  const pagination = $('#messagesPagination');
  const totalPages = Math.ceil((totalCount || 0) / PAGE_SIZE);
  if (totalPages <= 1) { pagination.hidden = true; return; }
  pagination.hidden = false;
  $('#pageInfo').textContent = `Page ${currentPage} of ${totalPages}`;
  $('#prevPageBtn').disabled = currentPage <= 1;
  $('#nextPageBtn').disabled = currentPage >= totalPages;
}

$('#prevPageBtn').addEventListener('click', () => loadMessages(currentPage - 1));
$('#nextPageBtn').addEventListener('click', () => loadMessages(currentPage + 1));
refreshMessagesBtn.addEventListener('click', () => loadMessages(currentPage));

// ============================================================
// Modal Handlers
// ============================================================
confirmCancel.addEventListener('click', hideConfirm);
confirmOk.addEventListener('click', () => { if (confirmCallback) confirmCallback(); hideConfirm(); });
confirmModal.addEventListener('click', (e) => { if (e.target === confirmModal) hideConfirm(); });

unsavedStay.addEventListener('click', hideUnsavedModal);
unsavedLeave.addEventListener('click', () => {
  const callback = unsavedModal.dataset.callback === 'true';
  hideUnsavedModal();
  if (callback) {
    // The callback is handled by showUnsavedModal's onclick
  }
});
unsavedModal.addEventListener('click', (e) => { if (e.target === unsavedModal) hideUnsavedModal(); });

// ============================================================
// Unsaved Changes Warning on Navigation
// ============================================================
window.addEventListener('beforeunload', (e) => {
  if (unsavedChanges) {
    e.preventDefault();
    e.returnValue = '';
    return '';
  }
});

// ============================================================
// Utility Functions
// ============================================================
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// ============================================================
// Initialize
// ============================================================
document.addEventListener('DOMContentLoaded', initSupabase);

// Global error handler
window.addEventListener('error', (e) => {
  console.error('Global error:', e.error);
  showToast('Unexpected error: ' + e.message, 'error');
});

window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled rejection:', e.reason);
  showToast('Async error: ' + (e.reason?.message || e.reason), 'error');
});