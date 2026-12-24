/**
 * Unified catalogue service.
 *
 * Sources, in display-priority order:
 *  1. Curated local catalogue of verified open-access academic textbooks
 *     (src/services/providers/curatedCatalogue.js) — instant, no network.
 *  2. Gutendex (Project Gutenberg) and Open Library, searched in parallel.
 *
 * Reliability rules:
 * - Each provider has an independent timeout; a slow provider never blocks or
 *   delays results that already arrived, and the user always sees curated +
 *   whatever finished in time. No automatic retries.
 * - Partial results are returned with per-provider errors.
 */

import gutendex from './providers/gutendexProvider';
import openLibrary from './providers/openLibraryProvider';
import { searchCurated, getCuratedById, curatedBooks } from './providers/curatedCatalogue';
import { isInternallyReadable } from './readers/formatDetection';

const PROVIDERS = [gutendex, openLibrary];
const CACHE_TTL = 5 * 60 * 1000;
const cache = new Map(); // key -> { at, value }

function cacheGet(key) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.value;
  if (hit) cache.delete(key);
  return undefined;
}

function cacheSet(key, value) {
  cache.set(key, { at: Date.now(), value });
  if (cache.size > 60) cache.delete(cache.keys().next().value); // simple cap
}

function normalizeTitle(t) {
  return (t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Conservative dedupe: same normalized title AND shared first author surname. */
function dedupe(books) {
  const seen = new Map();
  const out = [];
  for (const b of books) {
    const key = normalizeTitle(b.title);
    if (!key) continue;
    const surname = (b.authors[0] || '').split(' ').pop().toLowerCase();
    const dup = seen.get(key);
    if (dup && (!surname || (dup.authors[0] || '').toLowerCase().includes(surname))) {
      if ((b.accessLevel === 'full' && dup.accessLevel !== 'full') || (!dup.description && b.description)) {
        out[out.indexOf(dup)] = b;
        seen.set(key, b);
      }
      continue;
    }
    seen.set(key, b);
    out.push(b);
  }
  return out;
}

async function runProvider(provider, args) {
  try {
    const result = await provider.search(args);
    return { provider: provider.name, ok: true, ...result };
  } catch (err) {
    // AbortError is only a user cancellation when the caller's signal was
    // aborted. Provider-internal timeouts abort their own controller, so the
    // caller's signal is still live — treat that as a provider failure.
    if (err?.name === 'AbortError') {
      if (args.signal?.aborted) throw err; // genuine user cancellation
      return { provider: provider.name, ok: false, books: [], total: null, error: 'Request timed out' };
    }
    return { provider: provider.name, ok: false, books: [], total: null, error: String(err?.message || err) };
  }
}

/** Sort so internally readable academic books come first, then other full books. */
function prioritize(books) {
  const score = (b) => {
    let s = 0;
    if (isInternallyReadable(b)) s -= 6; // readable inside UniLiba — top priority
    else if (b.provider === 'openstax' || b.provider === 'opentextbooklibrary') s -= 4;
    else if (b.bookType === 'textbook') s -= 2;
    if (b.accessLevel === 'full') s -= 1;
    return s;
  };
  return [...books].sort((a, b) => score(a) - score(b));
}

/** Merge curated + external books with dedupe and priority ordering. */
export function mergeBooks(curated, external) {
  return prioritize(dedupe([...curated, ...external]));
}

/** Curated (local, instant) results for a query/subject — no network. */
export function getCuratedResults({ query = '', subject = '' } = {}) {
  return subject ? searchCurated(query, subject) : searchCurated(query, null);
}

/** Featured open textbooks straight from the local curated catalogue. */
export function getFeaturedTextbooks(limit = 8) {
  const readable = curatedBooks.filter((b) => b.bookType === 'textbook' && isInternallyReadable(b));
  const rest = curatedBooks.filter((b) => b.bookType === 'textbook' && !isInternallyReadable(b));
  return prioritize(dedupe([...readable, ...rest])).slice(0, limit);
}

function providerCacheKey(providerName, { query, subject, topic, page }) {
  return JSON.stringify(['provider', providerName, query, subject, topic, page]);
}

/**
 * Search curated + all providers.
 *
 * Returns the curated books synchronously and kicks off every provider
 * independently. Each provider reports back via `onProviderDone` as soon as
 * it settles (or fails/times out), so results merge progressively and a slow
 * or failing provider never blocks or removes already-available books.
 * Returns { books, errors, hasMore, providersPending }.
 */
export function searchCatalogue({ query = '', subject = '', topic = '', page = 1, signal, onProviderDone } = {}) {
  const args = { query, subject, topic, page, signal };

  // Curated results need no network and are always included.
  const curated = getCuratedResults({ query, subject });
  const books = prioritize(dedupe([...curated]));

  let pending = 0;
  for (const p of PROVIDERS) {
    const key = providerCacheKey(p.name, args);
    const cached = cacheGet(key);
    if (cached) {
      onProviderDone?.({ ...cached, fromCache: true });
      continue;
    }
    pending += 1;
    runProvider(p, args)
      .then((res) => {
        if (!signal?.aborted) cacheSet(key, res);
        onProviderDone?.(res);
      })
      .catch(() => {
        // User cancellation — the request is stale; report nothing.
      });
  }

  return { books, errors: [], hasMore: false, providersPending: pending };
}

/**
 * Fetch a single book by unified id (`provider-externalId`).
 * Works after a page refresh: curated ids resolve locally; provider ids hit
 * the provider's detail endpoint.
 */
export async function getBook(id, signal) {
  const cacheKey = JSON.stringify(['book', id]);
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  // Curated catalogue first (openstax-*, otl-*).
  const curated = getCuratedById(id);
  if (curated) {
    cacheSet(cacheKey, curated);
    return curated;
  }

  const [providerKey, ...rest] = id.split('-');
  const externalId = rest.join('-');
  let book = null;
  try {
    if (providerKey === 'gutenberg') book = await gutendex.getById(externalId, signal);
    else if (providerKey === 'openlibrary') book = await openLibrary.getById(externalId, signal);
  } catch (err) {
    if (err?.name === 'AbortError' || err?.name === 'TimeoutError') throw err;
    book = null;
  }
  if (book) cacheSet(cacheKey, book);
  return book;
}

export function getCuratedCount() {
  return curatedBooks.length;
}

/** Category -> provider query mapping for subject browsing. */
export const categoryQueries = {
  'computer-science': { subject: 'computer science' },
  mathematics: { subject: 'mathematics' },
  physics: { subject: 'physics' },
  chemistry: { subject: 'chemistry' },
  biology: { subject: 'biology' },
  engineering: { subject: 'engineering' },
  economics: { subject: 'economics' },
  business: { subject: 'business' },
  'social-sciences': { subject: 'social sciences' },
  'medicine-health': { subject: 'medicine' },
  literature: { subject: 'literature' },
  history: { subject: 'history' },
};
