/**
 * Open Library provider adapter.
 * Endpoint: https://openlibrary.org/search.json (official, no key, CORS-enabled).
 * Full-text access only when ebook_access === 'public' (Archive.org scan);
 * 'borrow' means preview/lending only; anything else is metadata-only.
 */

const BASE = 'https://openlibrary.org';
const TIMEOUT = 12000;

const FIELDS =
  'key,title,author_name,cover_i,first_publish_year,publisher,language,subject,isbn,ebook_access,ia,lending_edition_s';

async function fetchJson(url, signal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Open Library ${res.status}`);
    return await res.json();
  } catch (err) {
    // Internal timeout must not masquerade as user cancellation (AbortError).
    if (err?.name === 'AbortError' && !signal?.aborted) {
      throw Object.assign(new Error('Open Library request timed out'), { name: 'TimeoutError' });
    }
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

function normalize(doc) {
  const access = doc.ebook_access; // 'public' | 'borrow' | 'printdisabled' | 'no_ebook'
  const ia = doc.ia?.[0];
  const isPublic = access === 'public' && ia;
  const isBorrow = access === 'borrow';

  return {
    id: `openlibrary-${doc.key.replace('/works/', '')}`,
    provider: 'openlibrary',
    title: doc.title,
    authors: doc.author_name || [],
    description: null, // search endpoint does not return descriptions
    coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
    publisher: doc.publisher?.[0] || null,
    year: doc.first_publish_year || null,
    language: doc.language?.[0] || null,
    subjects: (doc.subject || []).slice(0, 8),
    isbn: doc.isbn?.[0] || null,
    bookType: 'literature',
    accessLevel: isPublic ? 'full' : isBorrow ? 'preview' : 'metadata',
    formats: isPublic ? ['HTML (Archive.org)', 'PDF (Archive.org)'] : [],
    readUrl: isPublic ? `https://archive.org/details/${ia}` : isBorrow ? `https://openlibrary.org${doc.key}` : null,
    downloadUrl: isPublic ? `https://archive.org/download/${ia}` : null,
    attribution: 'Open Library',
    license: isPublic ? 'Public domain / openly licensed scan' : null,
  };
}

export default {
  name: 'Open Library',
  async search({ query = '', subject = '', page = 1, signal } = {}) {
    const params = new URLSearchParams();
    params.set('q', [query, subject && `subject:"${subject}"`].filter(Boolean).join(' '));
    params.set('page', String(page));
    params.set('limit', '20');
    params.set('fields', FIELDS);
    const data = await fetchJson(`${BASE}/search.json?${params}`, signal);
    return {
      total: data.numFound ?? null,
      page,
      books: (data.docs || []).map(normalize),
    };
  },
  async getById(workId, signal) {
    // Works endpoint returns descriptions in a different shape; enrich via search-free work resource.
    const work = await fetchJson(`${BASE}/works/${workId}.json`, signal);
    const base = {
      id: `openlibrary-${workId}`,
      provider: 'openlibrary',
      title: work.title,
      authors: [],
      description:
        typeof work.description === 'string'
          ? work.description
          : work.description?.value || null,
      coverUrl: work.covers?.[0] ? `https://covers.openlibrary.org/b/id/${work.covers[0]}-M.jpg` : null,
      publisher: null,
      year: null,
      language: null,
      subjects: (work.subjects || []).slice(0, 12),
      isbn: null,
      bookType: 'literature',
      accessLevel: 'metadata',
      formats: [],
      readUrl: `https://openlibrary.org/works/${workId}`,
      downloadUrl: null,
      attribution: 'Open Library',
      license: null,
    };
    return base;
  },
};
