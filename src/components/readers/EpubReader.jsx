import { useEffect, useRef, useState } from 'react';
import ePub from 'epubjs';

/**
 * EPUB renderer using EPUB.js. Chapter navigation via TOC, font size and
 * spacing theming, location persistence. Scripted content inside books is
 * disabled (allowScriptedContent: false).
 *
 * Phase 6.2: the host element is mounted before `renderTo`, `display()` is
 * awaited (rendering failures surface as errors), and the rendition is fully
 * torn down on unmount — including StrictMode double-mounting.
 */
export default function EpubReader({ url, initialLocation, onProgress, fontSize, spacing, readerTheme }) {
  const hostRef = useRef(null);
  const bookRef = useRef(null);
  const renditionRef = useRef(null);
  const onProgressRef = useRef(onProgress);
  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [, setToc] = useState([]);
  const [section, setSection] = useState('');
  const [attempt, setAttempt] = useState(0);

  // Theme colours applied to the book content.
  const themes = {
    light: { body: { background: '#ffffff', color: '#172033' } },
    sepia: { body: { background: '#f4ecd8', color: '#3b3020' } },
    dark: { body: { background: '#171e2e', color: '#f1f5f9' } },
  };
  const theme = themes[readerTheme] || themes.light;
  const spacingLine = { compact: '1.4', normal: '1.7', wide: '2' }[spacing] || '1.7';

  useEffect(() => {
    const controller = new AbortController();
    const host = hostRef.current;
    let cancelled = false;

    if (!host) return; // host not mounted yet — nothing to render into

    const book = ePub(url);
    bookRef.current = book;
    let tocItems = [];

    const finish = async () => {
      try {
        const rendition = book.renderTo(host, {
          width: '100%',
          height: '100%',
          allowScriptedContent: false, // never execute book scripts
          flow: 'paginated',
        });
        renditionRef.current = rendition;

        rendition.themes.register('reading', theme);
        rendition.themes.select('reading');
        rendition.themes.fontSize(`${fontSize}`);
        rendition.themes.override('line-height', spacingLine);

        rendition.on('relocated', (loc) => {
          if (!loc) return;
          const pct = loc.start?.percentage ?? 0;
          const href = loc.start?.href;
          if (href) {
            const entry = tocItems.find((t) => t.href === href);
            if (entry) setSection(entry.label);
          }
          onProgressRef.current?.(Math.round(pct * 100), href);
        });

        // display() must be awaited: without it, failures resolve silently and
        // the host stays blank while state reads "ready".
        if (initialLocation) await rendition.display(initialLocation);
        else await rendition.display();

        if (cancelled || controller.signal.aborted) return;
        setState('ready');
      } catch (err) {
        if (cancelled || controller.signal.aborted) return;
        setError(
          String(err?.message || '').includes('404') || String(err?.message || '').includes('403')
            ? 'The EPUB file is no longer available at its source.'
            : 'This EPUB could not be rendered. The source may restrict cross-origin access.',
        );
        setState('error');
      }
    };

    book.loaded.navigation
      .then((nav) => {
        if (cancelled) return;
        tocItems = (nav.toc || []).slice(0, 80).map((item) => ({
          label: item.label?.trim() || 'Untitled chapter',
          href: item.href,
        }));
        setToc(tocItems); // TOC renders as soon as available; display() is independent
      })
      .catch(() => {
        /* navigation metadata is optional — the book can still render */
      });

    finish();

    return () => {
      cancelled = true;
      controller.abort();
      try {
        renditionRef.current?.destroy?.();
        bookRef.current?.destroy?.();
      } catch {
        /* epub.js destroy can throw on unmounted hosts; safe to ignore */
      }
      renditionRef.current = null;
      bookRef.current = null;
      host.innerHTML = '';
    };
    // Load once per URL (+ retry); theme/size changes go through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, attempt]);

  // Apply preference changes to the live rendition. Re-register + re-select
  // the theme on every change so epub.js repaints paginated content.
  useEffect(() => {
    const rendition = renditionRef.current;
    if (!rendition || state !== 'ready') return;
    try {
      rendition.themes.register('reading', theme);
      rendition.themes.select('reading');
      rendition.themes.override('line-height', spacingLine);
      rendition.themes.fontSize(`${fontSize}`);
    } catch {
      /* rendition destroyed mid-update */
    }
  }, [fontSize, spacingLine, readerTheme, state, theme]);

  if (state === 'loading') return <div className="reader-status">Loading EPUB…</div>;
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
    <div className="epub-reader">
      <div className="epub-controls">
        <button className="btn btn-secondary" onClick={() => renditionRef.current?.prev()} aria-label="Previous section">
          ←
        </button>
        <span className="epub-section" aria-live="polite">{section || 'Beginning'}</span>
        <button className="btn btn-secondary" onClick={() => renditionRef.current?.next()} aria-label="Next section">
          →
        </button>
      </div>
      <div ref={hostRef} className="epub-host" data-theme={readerTheme} />
    </div>
  );
}

export function EpubToc({ toc, onNavigate, currentSection }) {
  return (
    <ul className="toc">
      {toc.map((item) => (
        <li key={item.href}>
          <button
            className={item.label === currentSection ? 'toc-active' : ''}
            onClick={() => onNavigate(item.href)}
          >
            {item.label}
          </button>
        </li>
      ))}
    </ul>
  );
}
