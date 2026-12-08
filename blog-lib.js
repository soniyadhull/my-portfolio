/**
 * Shared blog helpers for the admin agent, public pages and Vercel API.
 * UMD: works in the browser (window.BlogLib) and in Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BlogLib = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'of', 'to', 'in', 'on', 'for', 'with',
    'at', 'by', 'from', 'up', 'about', 'into', 'over', 'after', 'is', 'are', 'was',
    'were', 'be', 'been', 'being', 'this', 'that', 'these', 'those', 'it', 'its',
    'my', 'your', 'our', 'their', 'his', 'her', 'i', 'we', 'you', 'they', 'me',
    'us', 'them', 'as', 'if', 'then', 'than', 'so', 'do', 'does', 'did', 'can',
    'could', 'will', 'would', 'should', 'may', 'might', 'must', 'not', 'no', 'yes',
    'how', 'what', 'where', 'which', 'why'
  ]);

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/`/g, '&#96;');
  }

  function safeUrl(value, options) {
    const opts = options || {};
    const url = String(value == null ? '' : value).trim();
    if (!url) return '';
    if (url.startsWith('#') && url.length > 1) return url;
    if (url.startsWith('/') && !url.startsWith('//')) return url;
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:') return url;
      if (!opts.imagesOnly && parsed.protocol === 'http:') return url;
      if (!opts.imagesOnly && parsed.protocol === 'mailto:') return url;
    } catch (err) {
      return '';
    }
    return '';
  }

  function normalizeText(value) {
    return String(value == null ? '' : value)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[’']/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function wordsFrom(value) {
    return String(value == null ? '' : value)
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) || [];
  }

  function slugify(value, options) {
    const opts = options || {};
    let words = wordsFrom(value);
    if (opts.removeStopWords !== false) {
      const filtered = words.filter((word) => !STOP_WORDS.has(word));
      if (filtered.length) words = filtered;
    }
    words = words.slice(0, opts.maxWords || 6);
    return words.join('-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  }

  function uniqueSlug(base, existingSlugs) {
    const existing = new Set((existingSlugs || []).map((slug) => String(slug).toLowerCase()));
    let candidate = slugify(base) || 'blog-post';
    if (!existing.has(candidate)) return candidate;
    let index = 2;
    const baseWords = candidate.split('-').slice(0, 5);
    candidate = baseWords.join('-') + '-' + index;
    while (existing.has(candidate)) {
      index += 1;
      candidate = baseWords.join('-') + '-' + index;
    }
    return candidate;
  }

  function normalizeTags(value) {
    const list = Array.isArray(value) ? value : String(value || '').split(',');
    const seen = new Set();
    const tags = [];
    list.forEach((tag) => {
      const cleaned = wordsFrom(String(tag).replace(/^#+/, '')).slice(0, 3).join(' ');
      if (!cleaned || seen.has(cleaned)) return;
      seen.add(cleaned);
      tags.push(cleaned);
    });
    return tags.slice(0, 6);
  }

  function parseOutline(value) {
    let source = value;
    if (typeof source === 'string') {
      try {
        const parsed = JSON.parse(source);
        if (Array.isArray(parsed)) source = parsed;
      } catch (err) {
        // Not JSON; parse the markdown outline text below.
      }
    }

    const outline = [];
    if (Array.isArray(source)) {
      source.forEach((item) => {
        if (typeof item === 'string') {
          const text = item.trim();
          if (text) outline.push({ h2: text, h3: [] });
          return;
        }
        if (!item || typeof item !== 'object') return;
        const h2 = String(item.h2 || item.heading || item.title || '').trim();
        const h3 = Array.isArray(item.h3) ? item.h3.map((x) => String(x).trim()).filter(Boolean)
          : Array.isArray(item.h3s) ? item.h3s.map((x) => String(x).trim()).filter(Boolean)
          : [];
        if (h2) outline.push({ h2, h3 });
      });
      return outline;
    }

    const text = String(source || '');
    let current = null;
    text.split(/\r?\n/).forEach((line) => {
      // Markdown headings (## / ###) and numbered outlines (1. / 1) / 1.1).
      const mdH2 = line.match(/^\s*##\s+(.+?)\s*$/);
      const mdH3 = line.match(/^\s*#{3,6}\s+(.+?)\s*$/);
      const numH3 = line.match(/^\s*\d+\.\d+[.)]?\s+(.+?)\s*$/);
      const numH2 = line.match(/^\s*\d+[.)]\s+(.+?)\s*$/);
      const bullet = line.match(/^\s*[-*+]\s+(.+?)\s*$/);
      if (mdH2 || numH2) {
        current = { h2: (mdH2 || numH2)[1].trim(), h3: [] };
        outline.push(current);
      } else if (mdH3 || numH3) {
        const sub = (mdH3 || numH3)[1].trim();
        if (!current) {
          current = { h2: sub, h3: [] };
          outline.push(current);
        } else {
          current.h3.push(sub);
        }
      } else if (bullet) {
        // Indented/numbered sub-points become H3s; a leading bullet becomes H2.
        if (current) current.h3.push(bullet[1].trim());
        else {
          current = { h2: bullet[1].trim(), h3: [] };
          outline.push(current);
        }
      }
    });
    return outline;
  }

  function outlineToText(outline) {
    return parseOutline(outline).map((section) => {
      const lines = ['## ' + section.h2];
      (section.h3 || []).forEach((sub) => lines.push('### ' + sub));
      return lines.join('\n');
    }).join('\n\n');
  }

  function stripMarkdown(markdown) {
    let text = String(markdown == null ? '' : markdown);
    text = text.replace(/```[\s\S]*?```/g, (block) => block.replace(/```[^\n]*\n?/g, ''));
    text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1');
    text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    text = text.replace(/^\s{0,3}#{1,6}\s+/gm, '');
    text = text.replace(/^\s{0,3}>\s?/gm, '');
    text = text.replace(/^\s{0,3}(?:[-*+]|\d+\.)\s+/gm, '');
    text = text.replace(/^\s{0,3}(?:---+|\*\*\*+|___+)\s*$/gm, '');
    text = text.replace(/[*_~`]/g, '');
    text = text.replace(/<[^>]*>/g, ' ');
    return text.replace(/\s+/g, ' ').trim();
  }

  function countWords(value) {
    const plain = stripMarkdown(value);
    if (!plain) return 0;
    return wordsFrom(plain).length;
  }

  function readingTime(wordCount) {
    return Math.max(1, Math.ceil((Number(wordCount) || 0) / 200));
  }

  function extractHeadings(markdown) {
    const headings = [];
    String(markdown || '').split(/\r?\n/).forEach((line) => {
      const match = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
      if (match) headings.push({ level: match[1].length, text: stripMarkdown(match[2]) });
    });
    return headings;
  }

  function extractImages(markdown) {
    const images = [];
    const re = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g;
    let match;
    while ((match = re.exec(String(markdown || '')))) {
      images.push({ alt: match[1].trim(), url: match[2].trim() });
    }
    return images;
  }

  function firstParagraph(markdown) {
    const blocks = String(markdown || '').split(/\n{2,}/);
    for (const block of blocks) {
      const trimmed = block.trim();
      if (!trimmed) continue;
      if (/^(#{1,6}\s|!\[|[-*+]\s|\d+\.\s|>\s|```)/.test(trimmed)) continue;
      const plain = stripMarkdown(trimmed);
      if (plain) return plain;
    }
    return stripMarkdown(markdown).slice(0, 500);
  }

  function inlineMarkdown(text) {
    let html = escapeHtml(String(text == null ? '' : text).replace(/&amp;/g, '&'));
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (match, alt, url) => {
      const safe = safeUrl(url.replace(/&amp;/g, '&'), { imagesOnly: true });
      if (!safe || !String(alt).trim()) return alt;
      return '<img src="' + escapeAttr(safe) + '" alt="' + escapeAttr(alt) + '" loading="lazy" decoding="async">';
    });
    html = html.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (match, label, url) => {
      const safe = safeUrl(url.replace(/&amp;/g, '&'));
      if (!safe) return label;
      return '<a href="' + escapeAttr(safe) + '">' + label + '</a>';
    });
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    html = html.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    html = html.replace(/(^|[^_])_([^_\n]+)_/g, '$1<em>$2</em>');
    return html;
  }

  function renderMarkdown(markdown) {
    const lines = String(markdown == null ? '' : markdown).replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let paragraph = [];
    let listType = '';
    let listItems = [];
    let inCode = false;
    let codeLines = [];

    function flushParagraph() {
      if (!paragraph.length) return;
      out.push('<p>' + inlineMarkdown(paragraph.join(' ')) + '</p>');
      paragraph = [];
    }

    function flushList() {
      if (!listType || !listItems.length) { listType = ''; listItems = []; return; }
      const tag = listType === 'ol' ? 'ol' : 'ul';
      out.push('<' + tag + '>' + listItems.map((item) => '<li>' + inlineMarkdown(item) + '</li>').join('') + '</' + tag + '>');
      listType = '';
      listItems = [];
    }

    lines.forEach((line) => {
      if (/^\s*```/.test(line)) {
        flushParagraph();
        flushList();
        if (!inCode) {
          inCode = true;
          codeLines = [];
        } else {
          out.push('<pre><code>' + escapeHtml(codeLines.join('\n')) + '</code></pre>');
          inCode = false;
          codeLines = [];
        }
        return;
      }

      if (inCode) {
        codeLines.push(line);
        return;
      }

      if (!line.trim()) {
        flushParagraph();
        flushList();
        return;
      }

      const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
      if (heading) {
        flushParagraph();
        flushList();
        let level = heading[1].length;
        if (level === 1) level = 2;
        if (level > 3) level = 3;
        out.push('<h' + level + '>' + inlineMarkdown(heading[2]) + '</h' + level + '>');
        return;
      }

      if (/^\s{0,3}(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
        flushParagraph();
        flushList();
        out.push('<hr>');
        return;
      }

      const quote = line.match(/^\s{0,3}>\s?(.*)$/);
      if (quote) {
        flushParagraph();
        flushList();
        out.push('<blockquote><p>' + inlineMarkdown(quote[1]) + '</p></blockquote>');
        return;
      }

      const unordered = line.match(/^\s{0,3}[-*+]\s+(.+)$/);
      const ordered = line.match(/^\s{0,3}\d+\.\s+(.+)$/);
      if (unordered || ordered) {
        flushParagraph();
        const type = unordered ? 'ul' : 'ol';
        if (listType && listType !== type) flushList();
        listType = type;
        listItems.push((unordered || ordered)[1].trim());
        return;
      }

      flushList();
      paragraph.push(line.trim());
    });

    if (inCode) out.push('<pre><code>' + escapeHtml(codeLines.join('\n')) + '</code></pre>');
    flushParagraph();
    flushList();
    return out.join('\n');
  }

  function experienceUsedCount(content, notes) {
    const plain = normalizeText(stripMarkdown(content));
    const list = Array.isArray(notes) ? notes : [];
    return list.filter((note) => {
      const tokens = wordsFrom(note).filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
      if (!tokens.length) return false;
      const uniqueTokens = Array.from(new Set(tokens));
      const matches = uniqueTokens.filter((token) => plain.includes(token)).length;
      return matches >= Math.min(2, Math.ceil(uniqueTokens.length * 0.4));
    }).length;
  }

  function experiencePlacementCount(content, notes) {
    const paragraphs = String(content == null ? '' : content)
      .split(/\n\s*\n/)
      .filter((paragraph) => !/^\s{0,3}#{1,6}\s/.test(paragraph))
      .map((paragraph) => normalizeText(stripMarkdown(paragraph)))
      .filter(Boolean);
    const noteTokens = (Array.isArray(notes) ? notes : []).map((note) => {
      const tokens = Array.from(new Set(wordsFrom(note)
        .filter((word) => word.length >= 3 && !STOP_WORDS.has(word))));
      return tokens.length ? tokens : null;
    }).filter(Boolean);

    return paragraphs.filter((paragraph) => noteTokens.some((tokens) => {
      const matches = tokens.filter((token) => paragraph.includes(token)).length;
      return matches >= Math.min(2, Math.ceil(tokens.length * 0.4));
    })).length;
  }

  function findUnlistedNumbers(content, facts) {
    function numbers(value) {
      return (String(value == null ? '' : value).match(/(?:₹\s*)?\b\d[\d,]*(?:\.\d+)?/g) || [])
        .map((match) => match.match(/\d[\d,]*(?:\.\d+)?/)[0].replace(/,/g, ''));
    }

    const listed = new Set((Array.isArray(facts) ? facts : []).flatMap((fact) => (
      numbers(typeof fact === 'string' ? fact : fact && fact.text)
    )));
    return Array.from(new Set(numbers(content).filter((number) => !listed.has(number))));
  }

  function countPhraseOccurrences(text, phrase) {
    const haystack = normalizeText(text);
    const needle = normalizeText(phrase);
    if (!needle) return 0;
    let count = 0;
    let index = 0;
    while ((index = haystack.indexOf(needle, index)) !== -1) {
      count += 1;
      index += needle.length;
    }
    return count;
  }

  function wordCount(value) {
    return wordsFrom(value).length;
  }

  function internalLinkSlug(value, siteOrigin) {
    const safe = safeUrl(value);
    if (!safe) return '';
    try {
      const base = new URL(siteOrigin || 'https://portfolio.invalid');
      const url = new URL(safe, base);
      if (url.origin !== base.origin) return '';
      if (url.pathname !== '/blog' && !url.pathname.startsWith('/blog/')) return '';
      return url.pathname.split('/').filter(Boolean).slice(1).join('/');
    } catch (err) {
      return '';
    }
  }

  // Same-origin, non-admin site pages/sections that the first posts may link to
  // while there are not yet enough published blogs to link between.
  function isSitePageLink(value, siteOrigin) {
    const safe = safeUrl(value);
    if (!safe) return false;
    try {
      const base = new URL(siteOrigin || 'https://portfolio.invalid');
      const url = new URL(safe, base);
      if (url.origin !== base.origin) return false;
      const path = url.pathname.replace(/\/+$/, '') || '/';
      return path === '/' || path === '/index.html' || path === '/blog' || path === '/blog.html';
    } catch (err) {
      return false;
    }
  }

  function analyzeBlog(blog, options) {
    const b = blog || {};
    const opts = options || {};
    const otherSlugs = (opts.otherSlugs || []).map((slug) => String(slug).toLowerCase());
    const otherKeywords = (opts.otherFocusKeywords || []).map((value) => normalizeText(value));
    const otherDescriptions = (opts.otherMetaDescriptions || []).map((value) => normalizeText(value));
    const publishedSlugs = new Set((opts.publishedSlugs || []).map((slug) => String(slug).toLowerCase()));
    const content = String(b.content_md || '');
    const plainContent = stripMarkdown(content);
    const articleWordCount = countWords(content);
    const keyword = normalizeText(b.focus_keyword);
    const keywordWordCount = wordCount(b.focus_keyword);
    const keywordSlug = slugify(b.focus_keyword);
    const slug = String(b.slug || '').trim().toLowerCase();
    const title = String(b.title || '');
    const titleOptions = Array.isArray(b.title_options) ? b.title_options.map(String).map((value) => value.trim()).filter(Boolean) : [];
    const metaTitle = String(b.meta_title || '');
    const metaDescription = String(b.meta_description || '');
    const excerpt = String(b.excerpt || '');
    const authorName = String(b.author_name || 'Soniya Dhull').trim();
    const headings = extractHeadings(content);
    const h2s = headings.filter((h) => h.level === 2);
    const h3s = headings.filter((h) => h.level === 3);
    const h1s = headings.filter((h) => h.level === 1);
    const h4plus = headings.filter((h) => h.level >= 4);
    const intro = firstParagraph(content);
    const introText = normalizeText(intro.slice(0, 500));
    const introSentenceCount = (intro.match(/[.!?।]+/g) || []).length;
    const images = extractImages(content);
    const rawTags = typeof b.tags_input === 'string'
      ? b.tags_input.split(',').map((tag) => tag.trim()).filter(Boolean)
      : Array.isArray(b.tags)
      ? b.tags.map((tag) => String(tag || '').trim()).filter(Boolean)
      : String(b.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean);
    const tags = normalizeTags(rawTags);
    const tagLengthsOk = rawTags.length >= 3 && rawTags.length <= 6
      && rawTags.every((tag) => wordCount(tag.replace(/^#+/, '')) >= 1 && wordCount(tag.replace(/^#+/, '')) <= 3);
    const faqs = Array.isArray(b.faqs) ? b.faqs.filter((f) => f && f.question && f.answer) : [];
    const facts = (Array.isArray(b.facts_to_check) ? b.facts_to_check : [])
      .map((fact) => (typeof fact === 'string' ? { text: fact, checked: false } : fact))
      .filter((fact) => fact && String(fact.text || '').trim());
    const unlistedNumbers = findUnlistedNumbers(content, facts);
    const links = Array.isArray(b.internal_links) ? b.internal_links : [];
    const flags = b.checklist_flags || {};
    const experienceNotes = (Array.isArray(b.experience_notes) ? b.experience_notes : []).map((note) => String(note || '').trim()).filter(Boolean);
    const expUsed = experienceUsedCount(content, experienceNotes);
    const expPlaces = experiencePlacementCount(content, experienceNotes);
    const keywordInTitle = !!keyword && normalizeText(title).includes(keyword);
    const keywordInSlug = !!keywordSlug && slug.includes(keywordSlug);
    const keywordInIntro = !!keyword && introText.includes(keyword);
    const keywordInH2 = !!keyword && h2s.some((h) => normalizeText(h.text).includes(keyword));
    const keywordInMeta = !!keyword && normalizeText(metaDescription).includes(keyword);
    const keywordOccurrencesInMeta = countPhraseOccurrences(metaDescription, b.focus_keyword);
    const focusKeywordUnique = !!keyword && !otherKeywords.includes(keyword);
    const slugWords = slug ? slug.split('-').filter(Boolean) : [];
    const slugFormat = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
    const slugUnique = !!slug && !otherSlugs.includes(slug);
    const meaningfulAlt = (value) => wordCount(value) >= 5 && wordCount(value) <= 15;
    const imagesHaveAlt = images.every((img) => meaningfulAlt(img.alt) && !!safeUrl(img.url, { imagesOnly: true }));
    const coverOk = /^https:\/\//i.test(String(b.cover_image_url || '').trim())
      && !!safeUrl(b.cover_image_url, { imagesOnly: true })
      && b.cover_image_validated === true
      && meaningfulAlt(b.image_alt);
    const linksOk = links.length >= 2 && links.length <= 3 && links.every((link) => {
      if (!link || !String(link.title || '').trim()) return false;
      const linkedSlug = internalLinkSlug(link && link.url, opts.siteOrigin);
      if (linkedSlug && publishedSlugs.has(linkedSlug.toLowerCase())) return true;
      // Bootstrap: until two other blogs are published there is nothing to
      // link between, so real same-origin site pages are accepted instead.
      return publishedSlugs.size < 2 && isSitePageLink(link && link.url, opts.siteOrigin);
    });
    const linksBootstrap = publishedSlugs.size < 2;
    const factsAllChecked = facts.length === 0 || facts.every((fact) => fact.checked === true);
    const h2Count = h2s.length;
    const firstH2Index = headings.findIndex((h) => h.level === 2);
    const h3AfterH2 = !h3s.length || (firstH2Index >= 0 && headings.findIndex((h) => h.level === 3) > firstH2Index);
    const headingsOk = h1s.length === 0 && h2Count >= 5 && h2Count <= 8 && h4plus.length === 0 && h3AfterH2;
    const experienceOk = expPlaces >= 2;
    const metaTitleParts = metaTitle.split('|').map((part) => part.trim());
    const metaTitlePageTitle = metaTitleParts[0] || '';
    const metaTitleKeywordPosition = normalizeText(metaTitlePageTitle).indexOf(keyword);
    const metaTitleValid = metaTitle.length > 0
      && metaTitle.length <= 60
      && metaTitleParts.length === 2
      && normalizeText(metaTitleParts[1]) === normalizeText(authorName)
      && metaTitleKeywordPosition >= 0
      && metaTitleKeywordPosition <= Math.floor(metaTitlePageTitle.length / 3);
    const metaDescriptionUnique = !!metaDescription.trim()
      && !otherDescriptions.includes(normalizeText(metaDescription));
    const targetReader = normalizeText(b.target_reader);
    const targetReaderSpecific = !!targetReader
      && !/[\r\n]/.test(String(b.target_reader || ''))
      && !/^(everyone|anyone|all people|everybody|sab log|sabke liye|sabhi)( |$)/.test(targetReader);
    const validTitleOptions = titleOptions.length === 3
      && titleOptions.every((option) => option.length >= 40 && option.length <= 65
        && normalizeText(option).includes(keyword));
    const conclusionTitle = normalizeText(h2s.length ? h2s[h2s.length - 1].text : '');
    const hasConclusion = /(^| )(conclusion|summary|final thoughts|aakhri baat|nishkarsh|antim vichar|saar|निष्कर्ष|समापन|अंतिम विचार)( |$)/.test(conclusionTitle);
    const paragraphs = content.split(/\n\s*\n/)
      .filter((paragraph) => paragraph.trim() && !/^\s{0,3}#{1,6}\s/.test(paragraph));
    const paragraphLengthsOk = paragraphs.every((paragraph) => {
      const sentences = (stripMarkdown(paragraph).match(/[.!?।]+/g) || []).length;
      return sentences <= 3;
    });
    const manualImageOk = flags.image_source_ok === true;
    const manualReadOk = flags.read_full_blog === true;
    const manualLinksOk = flags.internal_links_checked === true;
    const manualExperienceOk = flags.experience_true === true;
    const items = [];
    function add(id, label, state, detail, blocking) {
      items.push({ id, label, state, detail: detail || '', blocking: blocking !== false });
    }

    add(
      'keyword',
      'Focus keyword is in the title, slug, first 2–3 lines, one H2 and meta description',
      keyword && keywordInTitle && keywordInSlug && keywordInIntro && keywordInH2 && keywordInMeta ? 'pass' : 'fail',
      keyword ? 'Keyword: ' + b.focus_keyword : 'Add a focus keyword.'
    );
    add('keyword-length', 'Focus keyword is 2–5 words', keywordWordCount >= 2 && keywordWordCount <= 5 ? 'pass' : 'fail', keywordWordCount + ' words');
    add('keyword-unique', 'Focus keyword is not used by another blog', focusKeywordUnique ? 'pass' : 'fail', focusKeywordUnique ? 'Unique' : 'Choose a different focus keyword.');
    add('titles', 'AI provides 3 valid title options', validTitleOptions ? 'pass' : 'fail', titleOptions.length + ' title option(s)');
    add('title-length', 'Title is 40–65 characters', title.length >= 40 && title.length <= 65 ? 'pass' : 'fail', title.length + ' characters');
    add('meta-title', 'Meta title starts with the keyword and ends with “| ' + authorName + '”', metaTitleValid ? 'pass' : 'fail', metaTitle.length + ' / 60 characters');
    add('meta-description', 'Meta description is 140–160 characters and uses the keyword once', metaDescription.length >= 140 && metaDescription.length <= 160 && keywordOccurrencesInMeta === 1 ? 'pass' : 'fail', metaDescription.length + ' characters · keyword ' + keywordOccurrencesInMeta + ' time(s)');
    add('meta-description-unique', 'Meta description is unique to this blog', metaDescriptionUnique ? 'pass' : 'fail', metaDescriptionUnique ? 'Unique' : 'Use a different description.');
    add('slug', 'Slug is short, small letters, hyphens only, and unique', slugFormat && slugWords.length >= 3 && slugWords.length <= 6 && slugUnique ? 'pass' : 'fail', slug || 'No slug yet');
    add('excerpt', 'Excerpt is 200 characters or less', excerpt.length > 0 && excerpt.length <= 200 ? 'pass' : 'fail', excerpt.length + ' characters');
    add('tags', 'Tags are 3–6 lowercase labels of 1–3 words', tagLengthsOk && tags.length >= 3 && tags.length <= 6 ? 'pass' : 'fail', tags.length + ' valid tag(s)');
    add('target-reader', 'Target reader is specific', targetReaderSpecific ? 'pass' : 'fail', targetReaderSpecific ? String(b.target_reader) : 'Name a specific audience, not “Everyone”.');
    add('word-count', 'Blog is 800–1500 words', articleWordCount >= 800 && articleWordCount <= 1500 ? 'pass' : 'fail', articleWordCount + ' words');
    add('headings', 'Only one H1 (the title). 5–8 H2 headings, H2 → H3, no H4.', headingsOk ? 'pass' : 'fail', h2Count + ' H2 headings' + (h4plus.length ? ', H4 found' : ''));
    add('intro', 'Opening is short and includes the focus keyword', introSentenceCount >= 1 && introSentenceCount <= 3 && keywordInIntro ? 'pass' : 'fail', introSentenceCount + ' sentence(s)');
    add('paragraphs', 'Paragraphs stay short', paragraphLengthsOk ? 'pass' : 'fail', paragraphLengthsOk ? 'No paragraph exceeds 3 sentences.' : 'Break long paragraphs into shorter ones.');
    add('conclusion', 'Blog ends with a short conclusion section', hasConclusion ? 'pass' : 'fail', h2s.length ? h2s[h2s.length - 1].text : 'Add a final conclusion heading.');
    add('cover', 'Cover image is a valid image and has 5–15-word alt text', coverOk && imagesHaveAlt ? 'pass' : 'fail', coverOk ? (images.length + ' inline image(s) with alt text') : 'Load a direct image URL and add 5–15 words of alt text.');
    add('internal-links', '2–3 links point to published blogs or real site pages and are checked', linksOk && manualLinksOk ? 'pass' : 'fail', links.length + ' verified link(s)' + (linksBootstrap ? ' (bootstrap: site pages allowed)' : ''));
    add('faqs', '3–5 FAQs added', faqs.length >= 3 && faqs.length <= 5 ? 'pass' : 'fail', faqs.length + ' FAQs');
    add('experience-notes', '3–5 real experience notes are added', experienceNotes.length >= 3 && experienceNotes.length <= 5 ? 'pass' : 'fail', experienceNotes.length + ' note(s) added');
    add('experience', 'My experience is included in at least two places and is true', experienceOk && manualExperienceOk ? 'pass' : 'fail', expPlaces + ' distinct place(s) detected');
    add('facts-items', 'Every item in Facts to Check is checked', factsAllChecked ? 'pass' : 'fail', facts.filter((fact) => !fact.checked).length + ' unchecked');
    add('facts-numbers', 'Every number in the blog is listed in Facts to Check', unlistedNumbers.length === 0 ? 'pass' : 'fail', unlistedNumbers.length ? 'Add these number(s) to Facts to Check: ' + unlistedNumbers.join(', ') : 'All numbers are listed.');
    add('facts-overall', 'Facts Checked box is ticked', b.facts_checked === true ? 'pass' : 'fail', b.facts_checked ? 'Confirmed' : 'Not confirmed');
    add('outline', 'Outline was generated, reviewed and approved', b.outline_approved === true && parseOutline(b.outline_text || b.outline).length >= 5 ? 'pass' : 'fail', parseOutline(b.outline_text || b.outline).length + ' sections');
    add('setup', 'Language, category and target reader are set', !!b.language && !!b.category && String(b.target_reader || '').trim().length > 0 ? 'pass' : 'fail', b.language + ' · ' + b.category);
    add('read-full', 'I read the full blog once. No strange lines.', manualReadOk ? 'pass' : 'fail', manualReadOk ? 'Confirmed' : 'Confirm before publishing');
    add('image-source', 'Image is mine or from a free site', manualImageOk ? 'pass' : 'fail', manualImageOk ? 'Confirmed' : 'Confirm before publishing');

    const passCount = items.filter((item) => item.state === 'pass').length;
    const warnCount = items.filter((item) => item.state === 'warn').length;
    const failCount = items.filter((item) => item.state === 'fail').length;
    const score = Math.round(((passCount + warnCount * 0.5) / items.length) * 100);
    const publishOk = items.every((item) => !item.blocking || item.state === 'pass');
    const warnings = items.filter((item) => item.state === 'warn').map((item) => item.detail);

    return {
      score,
      items,
      passCount,
      warnCount,
      failCount,
      publishOk,
      warnings,
      wordCount: articleWordCount,
      readingTime: readingTime(articleWordCount),
      h2Count,
      expUsed,
      expPlaces,
      unlistedNumbers,
      keywordInTitle,
      keywordInSlug,
      keywordInIntro,
      keywordInH2,
      keywordInMeta,
      slugUnique
    };
  }

  function canonicalFor(siteUrl, slug) {
    return String(siteUrl || '').replace(/\/+$/, '') + '/blog/' + String(slug || '').replace(/^\/+/, '');
  }

  return {
    STOP_WORDS,
    escapeHtml,
    escapeAttr,
    safeUrl,
    normalizeText,
    wordsFrom,
    slugify,
    uniqueSlug,
    normalizeTags,
    parseOutline,
    outlineToText,
    stripMarkdown,
    countWords,
    readingTime,
    extractHeadings,
    extractImages,
    firstParagraph,
    internalLinkSlug,
    isSitePageLink,
    renderMarkdown,
    experienceUsedCount,
    experiencePlacementCount,
    findUnlistedNumbers,
    analyzeBlog,
    canonicalFor
  };
});
