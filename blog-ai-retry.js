'use strict';

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BlogAiRetry = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function messageOf(error) {
    return String(error && error.message ? error.message : error || '');
  }

  function isRetryableTimeout(error) {
    if (!error) return false;
    if (String(error.code || '') === 'AI_TIMEOUT') return true;
    if (Number(error.status) === 504) return true;
    if (String(error.name || '') === 'AbortError') return true;
    return /did not respond in time|\btimed out\b|\btimeout\b/i.test(messageOf(error));
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function retryOnce(operation, options) {
    const opts = options || {};
    try {
      return await operation();
    } catch (error) {
      const shouldRetry = typeof opts.shouldRetry === 'function'
        ? opts.shouldRetry(error)
        : isRetryableTimeout(error);
      if (!shouldRetry) throw error;
      if (typeof opts.onRetry === 'function') opts.onRetry(error, 1);
      const delay = Number.isFinite(opts.delayMs) ? Math.max(0, opts.delayMs) : 0;
      if (delay) await wait(delay);
      return operation();
    }
  }

  return { isRetryableTimeout, retryOnce };
});
