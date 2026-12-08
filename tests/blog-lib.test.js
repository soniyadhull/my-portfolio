'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const BlogLib = require('../blog-lib.js');

function makePublishableBlog() {
  const outline = [
    { h2: 'Student portfolio goals' },
    { h2: 'Choose useful projects' },
    { h2: 'Explain your work' },
    { h2: 'Organize the page' },
    { h2: 'Review and share' },
    { h2: 'Conclusion' }
  ];
  const prose = 'A student portfolio presents selected work clearly for future readers. Beginners can explain their role and the steps behind each project.';
  const experience = 'I built my portfolio website for a class project. I tested my portfolio on a mobile phone. I chose project notes for my student portfolio.';
  const paragraphs = Array.from({ length: 42 }, (_, index) => (
    index === 4 || index === 30 ? experience : prose
  ));
  const content = [
    '## Introduction',
    'A student portfolio helps readers understand your work. Clear examples make the page easier to follow.',
    ...outline.map((section) => '## ' + section.h2),
    ...paragraphs
  ].join('\n\n');

  return {
    focus_keyword: 'student portfolio',
    title: 'Student Portfolio Guide for College and Career Success',
    title_options: [
      'Student Portfolio Guide for College and Career Success',
      'Build a Student Portfolio That Presents Your Best Work',
      'Student Portfolio Steps for Beginners Building Their First Site'
    ],
    slug: 'student-portfolio-guide-college-career',
    meta_title: 'Student portfolio guide | Soniya Dhull',
    meta_description: 'Learn how to build a student portfolio with project choices, helpful descriptions, and a simple structure to help readers understand your work and next steps.',
    excerpt: 'A practical guide to a clear student portfolio with useful projects and descriptions.',
    tags: ['portfolio', 'college', 'career'],
    target_reader: 'College students creating a first online portfolio',
    language: 'English',
    category: 'Web Development',
    content_md: content,
    experience_notes: [
      'I built my portfolio website for a class project',
      'I tested my portfolio on a mobile phone',
      'I chose project notes for my student portfolio'
    ],
    facts_to_check: [],
    facts_checked: true,
    outline,
    outline_text: BlogLib.outlineToText(outline),
    outline_approved: true,
    cover_image_url: 'https://example.com/cover.jpg',
    cover_image_validated: true,
    image_alt: 'College student arranging projects on a portfolio page',
    faqs: [
      { question: 'What is a student portfolio?', answer: 'It presents selected work. Readers can understand the projects and the role behind them.' },
      { question: 'Who can make one?', answer: 'Students can collect relevant examples. The page can explain what they learned from each project.' },
      { question: 'What should it show?', answer: 'Choose work that fits your goals. Add clear descriptions so readers understand your contribution.' }
    ],
    internal_links: [
      { title: 'Portfolio planning for students', url: '/blog/portfolio-planning' },
      { title: 'Student work examples', url: '/blog/student-work-examples' }
    ],
    checklist_flags: {
      read_full_blog: true,
      image_source_ok: true,
      internal_links_checked: true,
      experience_true: true
    }
  };
}

const publishedOptions = {
  siteOrigin: 'https://example.com',
  publishedSlugs: ['portfolio-planning', 'student-work-examples']
};

test('experience notes must appear in at least two separate prose blocks', () => {
  const notes = ['I built my portfolio website', 'I tested the design on mobile'];
  const onePlace = '## My process\n\nI built my portfolio website and tested the design on mobile.';
  const twoPlaces = onePlace + '\n\nI built my portfolio website before I tested the design on mobile.';

  assert.equal(BlogLib.experiencePlacementCount(onePlace, notes), 1);
  assert.equal(BlogLib.experiencePlacementCount(twoPlaces, notes), 2);
});

test('slug generation removes small words and keeps collision suffixes within 6 words', () => {
  assert.equal(BlogLib.slugify('how to make a portfolio website'), 'make-portfolio-website');
  assert.equal(BlogLib.uniqueSlug('guide for beginners', []), 'guide-beginners');
  assert.equal(
    BlogLib.uniqueSlug('one two three four five six', ['one-two-three-four-five-six']),
    'one-two-three-four-five-2'
  );
});

test('every numeric value in the article must be present in Facts to Check', () => {
  assert.deepEqual(
    BlogLib.findUnlistedNumbers('The report includes 25% growth and costs ₹1,200.', ['Growth was 25%.']),
    ['1200']
  );
});

test('a complete blog passes the requirements checklist', () => {
  const blog = makePublishableBlog();
  const analysis = BlogLib.analyzeBlog(blog, publishedOptions);

  assert.ok(analysis.wordCount >= 800 && analysis.wordCount <= 1500);
  assert.ok(analysis.expPlaces >= 2);
  assert.equal(analysis.publishOk, true, analysis.items.filter((item) => item.state !== 'pass').map((item) => item.id + ': ' + item.detail).join('; '));
});

test('publishing blocks duplicate keywords and meta descriptions, invalid alt text, and non-published links', () => {
  const blog = makePublishableBlog();
  const noPublishedLinks = BlogLib.analyzeBlog(blog, { siteOrigin: 'https://example.com' });
  assert.equal(noPublishedLinks.items.find((item) => item.id === 'internal-links').state, 'fail');

  const duplicateAnalysis = BlogLib.analyzeBlog(blog, {
    ...publishedOptions,
    otherFocusKeywords: ['  STUDENT   PORTFOLIO '],
    otherMetaDescriptions: [blog.meta_description]
  });
  assert.equal(duplicateAnalysis.items.find((item) => item.id === 'keyword-unique').state, 'fail');
  assert.equal(duplicateAnalysis.items.find((item) => item.id === 'meta-description-unique').state, 'fail');

  blog.image_alt = 'Portfolio';
  blog.internal_links[0].url = 'https://another-site.example/blog/portfolio-planning';
  const invalidAnalysis = BlogLib.analyzeBlog(blog, publishedOptions);
  assert.equal(invalidAnalysis.items.find((item) => item.id === 'cover').state, 'fail');
  assert.equal(invalidAnalysis.items.find((item) => item.id === 'internal-links').state, 'fail');
});

test('guide-specific lengths, metadata format, reader and tag rules are checked', () => {
  const blog = makePublishableBlog();
  blog.focus_keyword = 'website';
  blog.meta_title = 'Blog | Soniya Dhull';
  blog.target_reader = 'Everyone';
  blog.tags_input = 'portfolio, html css web design, career';
  blog.meta_description += ' student portfolio';
  const analysis = BlogLib.analyzeBlog(blog, publishedOptions);

  for (const id of ['keyword-length', 'meta-title', 'meta-description', 'target-reader', 'tags']) {
    assert.equal(analysis.items.find((item) => item.id === id).state, 'fail', id);
  }
});

test('publishing stays blocked until Facts Checked is confirmed', () => {
  const blog = makePublishableBlog();
  blog.facts_checked = false;
  assert.equal(BlogLib.analyzeBlog(blog, publishedOptions).publishOk, false);
  blog.facts_checked = true;
  assert.equal(BlogLib.analyzeBlog(blog, publishedOptions).publishOk, true);
});

test('parseOutline accepts numbered outlines and numbered/bulleted sub-points', () => {
  const numeric = [
    '1. Plan the student portfolio',
    '  1.1 Check your goals',
    '  - Pick useful projects',
    '2) Write clear descriptions',
    '3. Publish and review',
    '   3.1 Test on a phone'
  ].join('\n');
  const outline = BlogLib.parseOutline(numeric);
  assert.deepEqual(outline.map((section) => section.h2), [
    'Plan the student portfolio',
    'Write clear descriptions',
    'Publish and review'
  ]);
  assert.deepEqual(outline[0].h3, ['Check your goals', 'Pick useful projects']);
  assert.deepEqual(outline[2].h3, ['Test on a phone']);
  assert.match(BlogLib.outlineToText(numeric), /^## Plan the student portfolio/);

  const markdown = BlogLib.parseOutline('## Intro\n### A\n## Body\n### B');
  assert.deepEqual(markdown, [{ h2: 'Intro', h3: ['A'] }, { h2: 'Body', h3: ['B'] }]);
});

test('first post can publish using real site pages when no blogs are published yet', () => {
  const blog = makePublishableBlog();
  blog.internal_links = [
    { title: 'See my projects', url: '/#projects' },
    { title: 'Read the blog', url: '/blog' }
  ];
  const firstPost = BlogLib.analyzeBlog(blog, { siteOrigin: 'https://example.com', publishedSlugs: [] });
  assert.equal(firstPost.publishOk, true, firstPost.items.filter((item) => item.state !== 'pass').map((item) => item.id + ': ' + item.detail).join('; '));
  assert.equal(firstPost.items.find((item) => item.id === 'internal-links').state, 'pass');
});

test('bootstrap links must be same-origin site pages, not arbitrary or unpublished blog links', () => {
  const blog = makePublishableBlog();
  blog.internal_links = [
    { title: 'External', url: 'https://other.example.com/page' },
    { title: 'Unpublished blog', url: '/blog/not-published-yet' }
  ];
  const analysis = BlogLib.analyzeBlog(blog, { siteOrigin: 'https://example.com', publishedSlugs: [] });
  assert.equal(analysis.items.find((item) => item.id === 'internal-links').state, 'fail');
});

test('with one published blog, bootstrap still allows a mix of blog and site links', () => {
  const blog = makePublishableBlog();
  blog.internal_links = [
    { title: 'Portfolio planning for students', url: '/blog/portfolio-planning' },
    { title: 'See my projects', url: '/#projects' }
  ];
  const analysis = BlogLib.analyzeBlog(blog, { siteOrigin: 'https://example.com', publishedSlugs: ['portfolio-planning'] });
  assert.equal(analysis.publishOk, true, analysis.items.filter((item) => item.state !== 'pass').map((item) => item.id + ': ' + item.detail).join('; '));
});

test('once two blogs are published, site-page links no longer count', () => {
  const blog = makePublishableBlog();
  blog.internal_links = [
    { title: 'See my projects', url: '/#projects' },
    { title: 'Read the blog', url: '/blog' }
  ];
  const analysis = BlogLib.analyzeBlog(blog, {
    siteOrigin: 'https://example.com',
    publishedSlugs: ['portfolio-planning', 'student-work-examples']
  });
  assert.equal(analysis.items.find((item) => item.id === 'internal-links').state, 'fail');
});
