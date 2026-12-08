'use strict';

// REAL AI provider check.
//
// This calls the real AI provider configured by AI_API_KEY / AI_API_URL /
// AI_MODEL through the actual api/blog-agent.js handler.
// Only the Supabase auth + REST calls are mocked; the AI request is real.
//
// Usage:
//   AI_API_KEY=... node scripts/verify-ai.js
//   AI_API_KEY=... node scripts/verify-ai.js --action=seo
//
// Exit codes: 0 real AI call succeeded, 1 AI call failed, 2 BLOCKED (no key).

if (!process.env.AI_API_KEY) {
  console.log('BLOCKED: AI_API_KEY is not set. Nothing was sent to a real AI provider.');
  console.log('Add AI_API_KEY in Vercel (or your local env) and run this again.');
  process.exit(2);
}

const actionArg = process.argv.find((arg) => arg.startsWith('--action='));
const action = actionArg ? actionArg.split('=')[1] : 'outline';

process.env.BLOG_ADMIN_EMAIL = process.env.BLOG_ADMIN_EMAIL || process.env.ADMIN_EMAIL || 'soniyadhull09@gmail.com';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
process.env.SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'placeholder-anon-key';

const handler = require('../api/blog-agent.js');

const scenario = {
  focus_keyword: 'student portfolio',
  experience_notes: [
    'I built my own portfolio as a college project.',
    'I tested the layout on my phone before sharing it.',
    'I wrote short notes about each project.'
  ],
  target_reader: 'college students building a first portfolio',
  language: 'English',
  category: 'Career & Learning',
  title: '',
  slug: '',
  outline: [
    { h2: 'Why a student portfolio matters', h3: ['Show real work'] },
    { h2: 'What to include', h3: ['Projects and contact'] },
    { h2: 'How to publish', h3: ['Free hosting'] },
    { h2: 'How to review', h3: ['Mobile check'] },
    { h2: 'Conclusion', h3: [] }
  ],
  outline_approved: true
};

function mockSupabaseOnly() {
  const realFetch = global.fetch;
  global.fetch = async (url, options) => {
    const target = String(url);
    if (target.includes('/auth/v1/user')) {
      return new Response(JSON.stringify({ id: 'verify-admin', email: process.env.BLOG_ADMIN_EMAIL }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    if (target.includes('/rest/v1/blogs')) {
      return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return realFetch(url, options);
  };
  return () => { global.fetch = realFetch; };
}

function call(payload) {
  return new Promise((resolve) => {
    const req = {
      method: 'POST',
      headers: { authorization: 'Bearer verify-admin-token' },
      body: JSON.stringify(payload)
    };
    const res = {
      statusCode: 0,
      setHeader() {},
      end(body) {
        let data = null;
        try { data = JSON.parse(body); } catch (err) { data = body; }
        resolve({ status: this.statusCode, data });
      }
    };
    handler(req, res);
  });
}

async function main() {
  const restore = mockSupabaseOnly();
  console.log('AI_API_URL: ' + (process.env.AI_API_URL || 'default'));
  console.log('AI_MODEL:   ' + (process.env.AI_MODEL || 'default'));
  console.log('Action:     ' + action);
  console.log('Supabase auth/REST: mocked. AI provider: REAL.\n');
  try {
    const result = await call({ action, blog: scenario });
    if (result.status !== 200 || !result.data || result.data.ok !== true) {
      console.log('FAIL real AI call did not succeed.');
      console.log(JSON.stringify(result.data, null, 2).slice(0, 1200));
      process.exitCode = 1;
      return;
    }
    const data = result.data.data || {};
    const summary = [];
    if (Array.isArray(data.titles)) summary.push(data.titles.length + ' title options');
    if (Array.isArray(data.outline)) summary.push(data.outline.length + ' outline sections');
    if (Array.isArray(data.faqs)) summary.push(data.faqs.length + ' FAQs');
    if (data.meta_title) summary.push('meta title: ' + data.meta_title);
    console.log('PASS real AI call succeeded — ' + (summary.join(', ') || 'valid JSON returned'));
  } catch (err) {
    console.log('FAIL real AI call threw: ' + err.message);
    process.exitCode = 1;
  } finally {
    restore();
  }
}

main();
