'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { isRetryableTimeout, retryOnce } = require('../blog-ai-retry.js');

function timeoutError() {
  const error = new Error('The AI provider did not respond in time.');
  error.status = 504;
  error.code = 'AI_TIMEOUT';
  return error;
}

test('recognizes only temporary timeout failures as retryable', () => {
  assert.equal(isRetryableTimeout(timeoutError()), true);
  assert.equal(isRetryableTimeout({ status: 504 }), true);
  assert.equal(isRetryableTimeout({ code: 'AI_TIMEOUT' }), true);

  const abort = new Error('The operation was aborted.');
  abort.name = 'AbortError';
  assert.equal(isRetryableTimeout(abort), true);

  const config = new Error('AI is not configured yet.');
  config.status = 503;
  assert.equal(isRetryableTimeout(config), false);

  const auth = new Error('Please sign in again.');
  auth.status = 401;
  assert.equal(isRetryableTimeout(auth), false);

  const provider = new Error('AI provider error (429): quota exhausted');
  provider.status = 502;
  assert.equal(isRetryableTimeout(provider), false);

  assert.equal(isRetryableTimeout(new Error('timeoutResponse is not defined')), false);
});

test('retries a timeout exactly once and returns the second result', async () => {
  let calls = 0;
  let retries = 0;
  const result = await retryOnce(async () => {
    calls += 1;
    if (calls === 1) throw timeoutError();
    return 'outline-ready';
  }, {
    delayMs: 0,
    onRetry: () => { retries += 1; }
  });

  assert.equal(result, 'outline-ready');
  assert.equal(calls, 2);
  assert.equal(retries, 1);
});

test('does not retry non-timeout errors', async () => {
  let calls = 0;
  const error = new Error('Bad request');
  error.status = 400;

  await assert.rejects(() => retryOnce(async () => {
    calls += 1;
    throw error;
  }, { delayMs: 0 }), /Bad request/);

  assert.equal(calls, 1);
});

test('surfaces the second timeout without retrying again', async () => {
  let calls = 0;
  await assert.rejects(() => retryOnce(async () => {
    calls += 1;
    const error = timeoutError();
    error.message = 'The AI provider did not respond in time. Attempt ' + calls;
    throw error;
  }, { delayMs: 0 }), /Attempt 2/);

  assert.equal(calls, 2);
});
