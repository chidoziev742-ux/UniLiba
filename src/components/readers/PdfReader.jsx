import { useEffect, useRef, useState, useCallback } from 'react';
import { loadPdf, resolveDest } from '../../services/readers/pdfEngine';

/**
 * PDF renderer. Renders one page at a time (memory-controlled) onto a canvas,
 * with prev/next, page selector, zoom and fit-to-width.
 *
 * Reliability rules (Phase 6.2):
 * - Page renders are serialized: the previous render task is awaited (or
 *   cancelled) before the next starts, so PDF.js never sees the same canvas
 *   in two concurrent render() operations (which blanks the canvas).
 * - `onProgress` is read through a ref and only fires when the rendered page
 *   actually changes — a parent re-render can never trigger a render loop.
 * - Zoom: `fitWidth` computes scale from the container; manual zoom replaces it.
 * - Document load progress and page-render errors are surfaced with retry.
 */
export default function PdfReader({ url, initialPage = 1, totalPages: initialTotalPages, onProgress, readerTheme }) {
  const canvasRef = useRef(null);
  const docRef = useRef(null); // { pdf, numPages }
  const renderTaskRef = useRef(null);
  const chainRef = useRef(Promise.resolve()); // serializes page renders
  const renderedPageRef = useRef(null); // last page reported via onProgress
  const onProgressRef = useRef(onProgress);
  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  const [state, setState] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [loadPct, setLoadPct] = useState(null); // document download progress
  const [renderError, setRenderError] = useState('');
  const [numPages, setNumPages] = useState(
    // Trust a persisted total only until the document's real count arrives.
    typeof initialTotalPages === 'number' && initialTotalPages > 0 ? initialTotalPages : 0,
  );
  const [page, setPage] = useState(Math.max(1, initialPage || 1));
  const [zoom, setZoom] = useState(1.25);
  const [fitWidth, setFitWidth] = useState(true);
  const [outline, setOutline] = useState([]);
  const [attempt, setAttempt] = useState(0);

  // Load document once per URL (+ manual retry).
  useEffect(() => {
    const controller = new AbortController();
    docRef.current = null;

    loadPdf(url, {
      signal: controller.signal,
      onLoadProgress: (pct) => {
        if (!controller.signal.aborted) setLoadPct(pct);
      },
      onOutline: (o) => {
        if (!controller.signal.aborted) setOutline(o); // optional metadata, non-blocking
      },
    })
      .then(({ pdf, numPages: n }) => {
        if (controller.signal.aborted) return;
        docRef.current = { pdf, numPages: n };
        setNumPages(n);
        setState('ready');
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === 'AbortError') return;
        const msg = String(err?.message || err?.name || '');
        if (msg.includes('InvalidPDFException')) setError('This file is not a valid PDF document.');
        else if (msg.includes('MissingPDFException')) setError('The PDF file is no longer available at its source.');
        else setError('This PDF could not be loaded. The source may restrict cross-origin access.');
        setState('error');
      });
    return () => {
      controller.abort();
      const doc = docRef.current;
      docRef.current = null;
      try {
        doc?.pdf?.destroy?.();
      } catch {
        /* destroy during navigation is safe to ignore */
      }
    };
  }, [url, attempt]);

  // Render current page — serialized, race-free.
  useEffect(() => {
    if (state !== 'ready') return;

    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Queue this render behind the previous one to guarantee exclusive canvas use.
    chainRef.current = chainRef.current
      .catch(() => {}) // previous render failed/cancelled — always continue
      .then(async () => {
        if (cancelled) return;
        const { pdf, numPages: n } = docRef.current || {};
        if (!pdf) return;
        try {
          // A previously saved position may exceed the real page count (older
          // buggy data saved the total instead of the current page) — clamp to
          // the last page. The queued chain serializes, so this is safe.
          const target = Math.min(Math.max(1, page), n);
          if (target !== page) {
            setPage(target);
            return;
          }
          const p = await pdf.getPage(target);
          if (cancelled || !canvasRef.current) return;

          // Size: fit-width computes scale from the container; manual zoom is absolute.
          const containerWidth = canvasRef.current.parentElement?.clientWidth || 800;
          const rawWidth = p.getViewport({ scale: 1 }).width;
          const scale = fitWidth
            ? Math.max(0.1, (containerWidth - 24) / rawWidth)
            : Math.max(0.3, Math.min(4, zoom));
          const viewport = p.getViewport({ scale });
          const dpr = Math.min(2, window.devicePixelRatio || 1);

          // Resize the canvas BEFORE starting the render (also drops stale pixels).
          canvasRef.current.width = Math.floor(viewport.width * dpr);
          canvasRef.current.height = Math.floor(viewport.height * dpr);
          canvasRef.current.style.width = `${Math.floor(viewport.width)}px`;
          canvasRef.current.style.height = `${Math.floor(viewport.height)}px`;

          const ctx = canvasRef.current.getContext('2d');
          renderTaskRef.current?.cancel();
          const task = p.render({
            canvasContext: ctx,
            viewport,
            transform: [dpr, 0, 0, dpr, 0, 0],
          });
          renderTaskRef.current = task;
          await task.promise;
          if (cancelled) return;
          setRenderError('');
          // Report progress only when the actually-rendered page changed —
          // prevents parent state update -> re-render -> render loops.
          // Contract: onProgress(percent, { page }) — percent is derived from
          // the current page; the object carries the position to persist.
          if (renderedPageRef.current !== page) {
            renderedPageRef.current = page;
            // Floor, not round: rounding makes 768/769 = 99.87 read as 100% and
            // marks the book complete before the final page. 100% only when
            // the last page is genuinely rendered.
            const pct = page >= n ? 100 : Math.floor((page / n) * 100);
            onProgressRef.current?.(pct, { page });
          }
        } catch (err) {
          if (err?.name === 'RenderingCancelledException' || cancelled) return;
          setRenderError('A page failed to render. Try again or reload the document.');
        }
      });

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [page, zoom, fitWidth, state, url]);

  // Clamp any out-of-range saved position once the page count is known
  const jumpToDest = useCallback(async (dest) => {
    const { pdf } = docRef.current || {};
    if (!pdf) return;
    const pageNum = await resolveDest(pdf, dest);
    if (pageNum) setPage(pageNum);
  }, []);

  if (state === 'loading') {
    return (
      <div className="reader-status">
        <p>Loading PDF…{loadPct != null ? ` ${loadPct}%` : ''}</p>
        {loadPct != null && (
          <div
            style={{ width: '260px', maxWidth: '80%', height: '6px', background: 'var(--color-surface-alt)', borderRadius: '999px', overflow: 'hidden', margin: 'var(--space-3) auto 0' }}
            role="progressbar"
            aria-valuenow={loadPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Loading PDF"
          >
            <div style={{ width: `${loadPct}%`, height: '100%', background: 'var(--color-primary)' }} />
          </div>
        )}
      </div>
    );
  }
  if (state === 'error') {
    return (
      <div className="reader-status reader-error">
        {error}
        <p style={{ marginTop: 'var(--space-4)' }}>
          <button className="btn btn-secondary" onClick={() => setAttempt((a) => a + 1)}>
            Try again
          </button>
        </p>
      </div>
    );
  }

  return (
    <div className="pdf-reader">
      <div className="pdf-controls">
        <button className="btn btn-secondary" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} aria-label="Previous page">
          ←
        </button>
        <label>
          Page{' '}
          <select
            value={page}
            onChange={(e) => setPage(Number(e.target.value))}
            aria-label="Select page"
          >
            {Array.from({ length: numPages }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} / {numPages}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-secondary" onClick={() => setPage((p) => Math.min(numPages, p + 1))} disabled={page >= numPages} aria-label="Next page">
          →
        </button>
        <span style={{ width: '1px', height: '20px', background: 'var(--color-border)' }} aria-hidden />
        <button className="btn btn-ghost" onClick={() => { setFitWidth(false); setZoom((z) => Math.min(4, Math.round((z + 0.25) * 100) / 100)); }} aria-label="Zoom in">
          A+
        </button>
        <button className="btn btn-ghost" onClick={() => { setFitWidth(false); setZoom((z) => Math.max(0.3, Math.round((z - 0.25) * 100) / 100)); }} aria-label="Zoom out">
          A−
        </button>
        <button className={`btn ${fitWidth ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFitWidth((f) => !f)} aria-pressed={fitWidth}>
          Fit width
        </button>
        {renderError && (
          <button className="btn btn-ghost" onClick={() => { setRenderError(''); setPage((p) => p); }} aria-label="Retry page render">
            ⟳ Retry page
          </button>
        )}
      </div>

      {renderError && (
        <div className="reader-status reader-error" role="alert" style={{ marginBottom: 'var(--space-3)' }}>
          {renderError}
        </div>
      )}

      {outline.length > 0 && (
        <details className="pdf-outline">
          <summary>Table of contents</summary>
          <ul>
            {outline.map((item, i) => (
              <li key={i}>
                <button onClick={() => jumpToDest(item.dest)}>{item.title}</button>
                {item.items?.length > 0 && (
                  <ul>
                    {item.items.map((sub, j) => (
                      <li key={j}>
                        <button onClick={() => jumpToDest(sub.dest)}>{sub.title}</button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="pdf-canvas-wrap" data-theme={readerTheme}>
        <canvas ref={canvasRef} aria-label={`PDF page ${page} of ${numPages}`} />
      </div>
    </div>
  );
}
