/**
 * Fetches remote readable content with timeout + cancellation.
 * Returns { ok, text, contentType, finalUrl } or { ok, error, status }.
 * Never follows CORS-blocked or non-HTML/text content silently — callers
 * surface a clear limitation instead.
 */
export async function fetchReadableText(url, { signal, timeoutMs = 20000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}`, status: res.status };
    const contentType = res.headers.get('content-type') || '';
    const text = await res.text();
    return { ok: true, text, contentType, finalUrl: res.url || url };
  } catch (err) {
    if (err?.name === 'AbortError') {
      if (signal?.aborted) throw err;
      return { ok: false, error: 'The source took too long to respond.' };
    }
    return { ok: false, error: 'Network or CORS restriction prevented loading this content.' };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
