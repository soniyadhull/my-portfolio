'use strict';

// Read-only Supabase setup check for the blog feature.
// It never writes data. It only reads the REST schema and the storage bucket.
//
// Usage:
//   SUPABASE_URL=... SUPABASE_ANON_KEY=... node scripts/verify-supabase.js
// If env vars are missing it falls back to config.js, then prints BLOCKED.

const fs = require('node:fs');
const path = require('node:path');

function fromConfig() {
  try {
    const source = fs.readFileSync(path.join(__dirname, '..', 'config.js'), 'utf8');
    const url = source.match(/SUPABASE_URL\s*=\s*['"]([^'"]+)['"]/);
    const key = source.match(/SUPABASE_ANON_KEY\s*=\s*['"]([^'"]+)['"]/);
    return { url: url && url[1], key: key && key[1] };
  } catch (err) {
    return {};
  }
}

const config = fromConfig();
const SUPABASE_URL = (process.env.SUPABASE_URL || config.url || '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || config.key || '';
const BUCKET = 'blog-images';

const results = [];
function record(name, ok, detail) {
  const status = ok ? 'PASS' : 'FAIL';
  results.push({ name, status, detail });
  console.log(status + ' ' + name + (detail ? ' — ' + detail : ''));
}

function warn(name, detail) {
  results.push({ name, status: 'WARN', detail });
  console.log('WARN ' + name + (detail ? ' — ' + detail : ''));
}

async function checkBlogTable() {
  const response = await fetch(SUPABASE_URL + '/rest/v1/blogs?select=slug&limit=1', {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY }
  });
  const text = await response.text();
  if (response.ok) {
    record('blogs table exists and is readable with the anon key', true, 'HTTP ' + response.status);
  } else if (text.includes('PGRST205') || response.status === 404) {
    record('blogs table exists', false, 'not found (run supabase/blog_setup.sql)');
  } else {
    record('blogs table exists', false, 'HTTP ' + response.status + ' ' + text.slice(0, 160));
  }
}

async function checkBucket() {
  const response = await fetch(SUPABASE_URL + '/storage/v1/bucket/' + BUCKET, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY }
  });
  const text = await response.text();
  if (response.ok) {
    record(BUCKET + ' storage bucket exists', true, 'HTTP ' + response.status);
  } else if (/NoSuchBucket|Bucket not found/i.test(text)) {
    warn(BUCKET + ' storage bucket exists', 'anon key cannot confirm bucket metadata; authoritative check is supabase/verify_blog_setup.sql or Dashboard → Storage');
  } else {
    record(BUCKET + ' storage bucket exists', false, 'HTTP ' + response.status + ' ' + text.slice(0, 160));
  }
}

async function checkBucketList() {
  const response = await fetch(SUPABASE_URL + '/storage/v1/bucket', {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY }
  });
  if (!response.ok) {
    warn('storage bucket list is readable', 'HTTP ' + response.status + ' (anon key may be restricted)');
    return;
  }
  const buckets = await response.json().catch(() => []);
  const names = Array.isArray(buckets) ? buckets.map((bucket) => bucket.name || bucket.id) : [];
  record('storage bucket list is readable', true, names.length + ' bucket(s)');
  if (names.includes(BUCKET)) {
    record(BUCKET + ' is in the bucket list', true);
  } else {
    warn(BUCKET + ' is in the bucket list', 'anon key returns ' + (names.length ? names.join(', ') : 'no buckets') + '; confirm via supabase/verify_blog_setup.sql');
  }
}

async function main() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.log('BLOCKED: set SUPABASE_URL and SUPABASE_ANON_KEY (or fill config.js) to run this check.');
    process.exit(2);
  }
  console.log('Checking Supabase setup at ' + SUPABASE_URL + ' (read-only)');
  const checks = [checkBlogTable, checkBucket, checkBucketList];
  for (const check of checks) {
    try {
      await check();
    } catch (err) {
      record(check.name, false, err.message);
    }
  }
  const passed = results.filter((result) => result.status === 'PASS').length;
  const warned = results.filter((result) => result.status === 'WARN').length;
  const failed = results.filter((result) => result.status === 'FAIL').length;
  console.log('\n' + passed + ' passed, ' + warned + ' warning(s), ' + failed + ' failed.');
  process.exit(failed ? 1 : 0);
}

main();
