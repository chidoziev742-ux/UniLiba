import DOMPurify from 'dompurify';

/**
 * Sanitizes fetched HTML for safe reading:
 * - strips scripts, event handlers, iframes, objects
 * - strips style attributes/elements that could break reader theming
 * - removes remote images optionally (low-data mode)
 */
export function sanitizeHtml(html, { removeImages = false } = {}) {
  const clean = DOMPurify.sanitize(html, {
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'base'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'style', 'srcset'],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'id', 'class', 'colspan', 'rowspan'],
    ALLOW_DATA_ATTR: false,
    ...((removeImages ? { FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'base', 'img'] } : {})),
  });
  return clean;
}

/**
 * Extracts plain readable text (for text/plain responses), normalizing
 * whitespace while keeping paragraph breaks.
 */
export function textToParagraphs(raw) {
  return raw
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}
