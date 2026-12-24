import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// Configure the PDF.js worker for Vite (separate-thread parsing).
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

/**
 * Loads a PDF document.
 * Returns { pdf, numPages, outline } or throws Error with a user-facing message.
 *
 * - `onLoadProgress` reports document download percentage (0-100) as chunks
 *   arrive, for large remote PDFs such as OpenStax textbooks.
 * - `onOutline` delivers the (optional) table of contents as soon as it is
 *   available, so page rendering never waits on outline metadata.
 */
export async function loadPdf(url, { signal, onLoadProgress, onOutline } = {}) {
  const task = pdfjsLib.getDocument({
    url,
    withCredentials: false,
    disableAutoFetch: true, // render only needed page ranges
    disableStream: false,
  });

  // Document download progress (PDF.js onProgress: { loaded, total }).
  if (onLoadProgress) {
    task.onProgress = ({ loaded, total }) => {
      if (total > 0) onLoadProgress(Math.min(100, Math.round((loaded / total) * 100)));
      else if (loaded > 0) onLoadProgress(null); // indeterminate — size unknown
    };
  }

  const onAbort = () => task.destroy();
  signal?.addEventListener('abort', onAbort, { once: true });

  const pdf = await task.promise;

  // Outline is optional metadata: resolve it asynchronously and hand it to the
  // caller when ready — first-page rendering must not wait for it.
  let outline = [];
  if (onOutline) {
    pdf
      .getOutline()
      .then((raw) => {
        if (Array.isArray(raw)) {
          onOutline(
            raw.slice(0, 60).map((item) => ({
              title: item.title || 'Untitled section',
              page: null, // resolved lazily by the renderer on click
              dest: item.dest,
              items: (item.items || []).slice(0, 20).map((sub) => ({
                title: sub.title || 'Untitled section',
                dest: sub.dest,
                page: null,
              })),
            })),
          );
        }
      })
      .catch(() => onOutline([]));
  } else {
    try {
      const raw = await pdf.getOutline();
      if (Array.isArray(raw)) {
        outline = raw.slice(0, 60).map((item) => ({
          title: item.title || 'Untitled section',
          dest: item.dest,
          page: null,
          items: (item.items || []).slice(0, 20).map((sub) => ({
            title: sub.title || 'Untitled section',
            dest: sub.dest,
            page: null,
          })),
        }));
      }
    } catch {
      outline = []; // outlines are optional metadata
    }
  }

  return { pdf, numPages: pdf.numPages, outline };
}

/** Resolves an outline destination to a page number (1-based). */
export async function resolveDest(pdf, dest) {
  try {
    const explicit = typeof dest === 'string' ? await pdf.getDestination(dest) : dest;
    if (!explicit) return null;
    const ref = explicit[0];
    const index = typeof ref === 'object' && ref !== null ? await pdf.getPageIndex(ref) : ref;
    return typeof index === 'number' ? index + 1 : null;
  } catch {
    return null;
  }
}
