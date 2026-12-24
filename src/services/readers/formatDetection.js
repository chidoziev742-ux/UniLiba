/**
 * Format detection — decides which renderer can genuinely display a book.
 *
 * Rules:
 * - A book *details page* is NOT assumed to be a downloadable document.
 * - Direct file URLs are detected from known provider URL patterns and the
 *   URL path/extension.
 * - Gutendex format maps contain direct file URLs (verified in Phase 3.1).
 * - OpenStax curated entries carry official direct PDF URLs from the OpenStax
 *   CMS API (assets.openstax.org, Access-Control-Allow-Origin: *).
 * - Open Textbook Library links are publisher landing pages, not file URLs.
 */

const DIRECT_FILE_PATTERNS = [
  { test: (u) => /\.pdf($|\?)/i.test(u) || /gutenberg\.org\/files\/.*\.pdf/i.test(u), format: 'pdf' },
  { test: (u) => /\.epub($|\?)/i.test(u), format: 'epub' },
  { test: (u) => /\.txt($|\?)/i.test(u), format: 'text' },
  { test: (u) => /gutenberg\.org\/.*\.html(\.images)?($|\?)/i.test(u) || /\.html?($|\?)/i.test(u), format: 'html' },
];

/**
 * Hosts verified to serve files with permissive CORS (Access-Control-Allow-*)
 * and stable direct links — required for in-app rendering and offline
 * download. Anything outside this list is still renderable if its URL matches
 * a direct file pattern; download support is checked separately.
 */
export const CORS_OK_HOSTS = ['gutenberg.org', 'www.gutenberg.org', 'assets.openstax.org'];

/** Extract a direct, renderable URL from a unified book record, or null. */
export function detectRenderable(book) {
  if (!book) return null;
  const candidates = [book.readUrl, book.downloadUrl].filter(
    (u) => typeof u === 'string' && u.startsWith('http'),
  );

  for (const url of candidates) {
    for (const { test, format } of DIRECT_FILE_PATTERNS) {
      if (test(url)) {
        return { format, url };
      }
    }
  }

  // Gutendex HTML "images" URL is a single-page HTML render of the book.
  const gHtml = candidates.find((u) => /gutenberg\.org\/ebooks\/\d+\.html\.images/i.test(u));
  if (gHtml) return { format: 'html', url: gHtml };

  return null;
}

/**
 * A book is readable INSIDE UniLiba when it has a direct renderable file URL.
 * `canDownload` further requires a host verified for CORS + binary GET so the
 * offline download system can store the actual file.
 */
export function isInternallyReadable(book) {
  return !!detectRenderable(book);
}

export function canDownloadOffline(book) {
  const r = detectRenderable(book);
  if (!r) return false;
  try {
    return CORS_OK_HOSTS.includes(new URL(r.url).hostname);
  } catch {
    return false;
  }
}
