/**
 * Gutendex provider adapter — Project Gutenberg public-domain books.
 * Endpoint: https://gutendex.com/books (official, no key, CORS-enabled).
 * All Gutenberg texts are full-access public domain.
 */

const BASE = 'https://gutendex.com';
// Gutendex can be slow under load; generous timeout, and the catalogue service
// treats a timeout as a partial failure rather than an error page.
const TIMEOUT = 25000;

async function fetchJson(url, signal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Gutendex ${res.status}`);
    return await res.json();
  } catch (err) {
    // Distinguish our internal timeout from a genuine caller cancellation:
    // the catalogue treats TimeoutError as a transient failure, never as an
    // AbortError (which would be interpreted as "user left").
    if (err?.name === 'AbortError' && !signal?.aborted) {
      throw Object.assign(new Error('Gutendex request timed out'), { name: 'TimeoutError' });
    }
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

/** Pick the best authorized links from the formats map. */
function extractLinks(fmts) {
  const find = (prefix) => Object.entries(fmts).find(([k]) => k.startsWith(prefix))?.[1];
  const html = find('text/html');
  const epub = find('application/epub+zip');
  const pdf = find('application/pdf');
  const txt = find('text/plain');
  const formats = [html && 'HTML', epub && 'EPUB', pdf && 'PDF', txt && 'Plain text'].filter(Boolean);
  return { formats, readUrl: html || txt || null, downloadUrl: epub || pdf || txt || null };
}

function normalize(item) {
  const { formats, readUrl, downloadUrl } = extractLinks(item.formats || {});
  const subjects = item.subjects || item.bookshelves || [];
  return {
    id: `gutenberg-${item.id}`,
    provider: 'gutendex',
    title: item.title,
    authors: (item.authors || []).map((a) => a.name),
    description: (item.summaries || [])[0] || null,
    coverUrl: item.cover || null,
    publisher: null,
    year: item.authors?.[0]?.birth_year
      ? null // Gutendex gives author lifespan, not publication year; leave unknown.
      : null,
    language: item.languages?.[0] || null,
    subjects,
    isbn: null,
    bookType: 'literature',
    accessLevel: 'full',
    formats,
    readUrl,
    downloadUrl,
    attribution: 'Project Gutenberg (via Gutendex)',
    license: 'Public domain',
  };
}

export default {
  name: 'Gutendex',
  async search({ query = '', topic = '', page = 1, signal } = {}) {
    const params = new URLSearchParams();
    if (query) params.set('search', query);
    if (topic) params.set('topic', topic);
    params.set('page', String(page));
    const data = await fetchJson(`${BASE}/books?${params}`, signal);
    return {
      total: data.count ?? null,
      page,
      books: (data.results || []).map(normalize),
    };
  },
  async getById(numericId, signal) {
    const item = await fetchJson(`${BASE}/books/${numericId}`, signal);
    return normalize(item);
  },
};
