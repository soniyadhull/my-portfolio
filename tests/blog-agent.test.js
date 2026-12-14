'use strict';

// IMPORTANT: every AI response in this file is a MOCK.
// These tests verify auth, guards and response handling, NOT a real AI provider.
// For a real provider check run: node scripts/verify-ai.js (needs AI_API_KEY).

process.env.AI_API_KEY = 'mock-key-for-tests';
process.env.AI_TIMEOUT_MS = '100';
process.env.BLOG_ADMIN_EMAIL = 'soniyadhull09@gmail.com';
process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_ANON_KEY = 'test-anon-key';

const assert = require('node:assert/strict');
const test = require('node:test');

const handler = require('../api/blog-agent.js');

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

function chatResponse(content, finishReason) {
  return jsonResponse({
    choices: [{
      message: { content },
      finish_reason: finishReason || 'stop'
    }]
  });
}

const VALID_TITLES = [
  'How to Build a Student Portfolio That Gets Noticed',
  'Student Portfolio Tips for Your First Website',
  'A Simple Student Portfolio Guide for Beginners'
];

function outlineResult(titles) {
  return {
    titles: titles || VALID_TITLES,
    slug: 'student-portfolio-guide',
    meta_title: 'Student portfolio guide | Soniya Dhull',
    meta_description: 'Learn how to build a student portfolio with clear projects and honest writing so readers can understand your work and next steps.',
    excerpt: 'A simple student portfolio guide.',
    tags: ['portfolio', 'students', 'career'],
    outline: [
      { h2: 'Why a student portfolio matters', h3: ['Show real work'] },
      { h2: 'What to include', h3: ['Projects'] },
      { h2: 'How to publish', h3: ['Free hosting'] },
      { h2: 'How to review', h3: ['Mobile check'] },
      { h2: 'Conclusion', h3: [] }
    ],
    image_alt: 'Student building a portfolio website on a laptop',
    facts_to_check: ['Free hosts exist']
  };
}

function startMock(t, aiResponder) {
  const original = global.fetch;
  global.fetch = async (url, options) => {
    const target = String(url);
    if (target.includes('/auth/v1/user')) {
      const auth = String((options && options.headers && options.headers.Authorization) || '');
      if (auth.includes('admin-token')) return jsonResponse({ id: 'u1', email: 'soniyadhull09@gmail.com' });
      if (auth.includes('user-token')) return jsonResponse({ id: 'u2', email: 'someone@example.com' });
      return jsonResponse({ message: 'invalid token' }, 401);
    }
    if (target.includes('/rest/v1/blogs')) return jsonResponse([]);
    if (target.includes('/chat/completions')) {
      if (aiResponder) return aiResponder(target, options);
      return jsonResponse({
        choices: [{
          message: {
            content: JSON.stringify(outlineResult())
          }
        }]
      });
    }
    throw new Error('Unexpected fetch in mock: ' + target);
  };
  t.after(() => { global.fetch = original; });
}

function call(payload, options) {
  const opts = options || {};
  return new Promise((resolve) => {
    const req = {
      method: opts.method || 'POST',
      headers: opts.token === null ? {} : { authorization: 'Bearer ' + (opts.token || 'admin-token') },
      body: payload ? JSON.stringify(payload) : ''
    };
    const res = {
      statusCode: 0,
      headers: {},
      setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
      end(body) {
        let data = null;
        try { data = JSON.parse(body); } catch (err) { data = body; }
        resolve({ status: this.statusCode, headers: this.headers, data });
      }
    };
    handler(req, res);
  });
}

const BLOG = {
  focus_keyword: 'student portfolio',
  experience_notes: ['I built my portfolio for a class project.', 'I tested it on my phone.', 'I wrote project notes for each page.'],
  target_reader: 'college students',
  language: 'English',
  category: 'Career & Learning',
  outline: [{ h2: 'Intro', h3: ['A'] }],
  outline_approved: true
};

test('rejects non-POST methods', async (t) => {
  startMock(t);
  const result = await call(null, { method: 'GET' });
  assert.equal(result.status, 405);
  assert.equal(result.headers.allow, 'POST');
});

test('requires a bearer token', async (t) => {
  startMock(t);
  const result = await call({ action: 'outline', blog: BLOG }, { token: null });
  assert.equal(result.status, 401);
});

test('rejects an invalid or expired token', async (t) => {
  startMock(t);
  const result = await call({ action: 'outline', blog: BLOG }, { token: 'expired-token' });
  assert.equal(result.status, 401);
});

test('rejects a signed-in non-admin user', async (t) => {
  startMock(t);
  const result = await call({ action: 'outline', blog: BLOG }, { token: 'user-token' });
  assert.equal(result.status, 403);
});

test('admin outline request returns validated data (MOCK AI)', async (t) => {
  startMock(t);
  const result = await call({ action: 'outline', blog: BLOG });
  assert.equal(result.status, 200);
  assert.equal(result.data.ok, true);
  assert.equal(result.data.data.outline.length, 5);
  assert.equal(result.data.data.titles.length, 3);
});

test('write and content regeneration require an approved outline', async (t) => {
  startMock(t);
  const write = await call({ action: 'write', blog: Object.assign({}, BLOG, { outline_approved: false }) });
  assert.equal(write.status, 400);
  const field = await call({ action: 'field', field: 'content_md', blog: Object.assign({}, BLOG, { outline_approved: false }) });
  assert.equal(field.status, 400);
});

test('rejects unknown AI actions and unknown fields', async (t) => {
  startMock(t);
  const action = await call({ action: 'delete-everything', blog: BLOG });
  assert.equal(action.status, 400);
  const field = await call({ action: 'field', field: 'password', blog: BLOG });
  assert.equal(field.status, 400);
});

test('surfaces Gemini array provider errors instead of dropping the message (MOCK AI)', async (t) => {
  startMock(t, () => jsonResponse([{
    error: { code: 400, message: 'Please pass a valid API key', status: 'INVALID_ARGUMENT' }
  }], 400));
  const result = await call({ action: 'outline', blog: BLOG });
  assert.equal(result.status, 502);
  assert.match(result.data.error, /Please pass a valid API key/);
  assert.match(result.data.error, /400/);
});

test('treats a provider error inside HTTP 200 as a failure (MOCK AI)', async (t) => {
  startMock(t, () => jsonResponse({ error: { message: 'Quota exhausted for this model' } }, 200));
  const result = await call({ action: 'seo', blog: BLOG });
  assert.equal(result.status, 502);
  assert.match(result.data.error, /Quota exhausted/);
});

test('maps an AI timeout to 504 instead of a generic 500 (MOCK AI)', async (t) => {
  startMock(t, (target, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => {
      const error = new Error('The operation was aborted.');
      error.name = 'AbortError';
      reject(error);
    });
  }));
  const result = await call({ action: 'outline', blog: BLOG });
  assert.equal(result.status, 504);
  assert.equal(result.data.code, 'AI_TIMEOUT');
  assert.match(result.data.error, /did not respond in time/);
});

test('reports truncated AI output clearly (MOCK AI)', async (t) => {
  startMock(t, () => jsonResponse({
    choices: [{ message: { content: '{"titles":' }, finish_reason: 'length' }]
  }, 200));
  const result = await call({ action: 'outline', blog: BLOG });
  assert.equal(result.status, 502);
  assert.match(result.data.error, /cut off/);
});


test('accepts Gemini text-part content and trims title whitespace (MOCK AI)', async (t) => {
  const spaced = VALID_TITLES.map((title) => '  ' + title + '  ');
  startMock(t, () => jsonResponse({
    choices: [{
      message: {
        content: [{ type: 'text', text: JSON.stringify(outlineResult(spaced)) }]
      }
    }]
  }));
  const result = await call({ action: 'outline', blog: BLOG });
  assert.equal(result.status, 200);
  assert.deepEqual(result.data.data.titles, VALID_TITLES);
});

test('retries titles with a compact correction prompt and preserves the outline (MOCK AI)', async (t) => {
  let calls = 0;
  const prompts = [];
  const maxTokens = [];
  startMock(t, (target, options) => {
    calls += 1;
    const body = JSON.parse(options.body);
    prompts.push(body.messages[body.messages.length - 1].content);
    maxTokens.push(body.max_tokens);
    if (calls === 1) {
      return chatResponse(JSON.stringify(outlineResult(['Too short', VALID_TITLES[1], VALID_TITLES[2]])));
    }
    return chatResponse(JSON.stringify({ titles: VALID_TITLES }));
  });
  const result = await call({ action: 'outline', blog: BLOG });
  assert.equal(result.status, 200);
  assert.equal(calls, 2);
  assert.match(prompts[1], /CORRECTION REQUIRED/);
  assert.match(prompts[1], /Return ONLY JSON/);
  assert.doesNotMatch(prompts[1], /TASK: Create a blog outline/);
  assert.doesNotMatch(prompts[1], /BLOG DATA:/);
  assert.equal(maxTokens[1], 600);
  assert.deepEqual(result.data.data.titles, VALID_TITLES);
  assert.deepEqual(result.data.data.outline, outlineResult().outline);
  assert.equal(result.data.data.slug, outlineResult().slug);
});

test('does not accept titles that are still invalid after one retry (MOCK AI)', async (t) => {
  let calls = 0;
  const invalid = ['Too short', VALID_TITLES[1], VALID_TITLES[2]];
  startMock(t, () => {
    calls += 1;
    return chatResponse(JSON.stringify(outlineResult(invalid)));
  });
  const result = await call({ action: 'outline', blog: BLOG });
  assert.equal(result.status, 502);
  assert.equal(calls, 2);
  assert.match(result.data.error, /after retrying/);
});

test('rejects duplicate titles after one retry (MOCK AI)', async (t) => {
  let calls = 0;
  const duplicates = [VALID_TITLES[0], VALID_TITLES[0], VALID_TITLES[2]];
  startMock(t, () => {
    calls += 1;
    return chatResponse(JSON.stringify(outlineResult(duplicates)));
  });
  const result = await call({ action: 'outline', blog: BLOG });
  assert.equal(result.status, 502);
  assert.equal(calls, 2);
  assert.match(result.data.error, /after retrying/);
});

test('retries title field regeneration and keeps OpenAI-compatible parsing (MOCK AI)', async (t) => {
  let calls = 0;
  startMock(t, () => {
    calls += 1;
    const payload = calls === 1
      ? { titles: ['Short', VALID_TITLES[1], VALID_TITLES[2]] }
      : { titles: VALID_TITLES };
    return jsonResponse({ choices: [{ message: { content: JSON.stringify(payload) } }] });
  });
  const result = await call({ action: 'field', field: 'title', blog: BLOG });
  assert.equal(result.status, 200);
  assert.equal(calls, 2);
  assert.deepEqual(result.data.data.titles, VALID_TITLES);
});
