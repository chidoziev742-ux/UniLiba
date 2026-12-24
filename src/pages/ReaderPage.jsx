import { lazy, Suspense, useEffect, useMemo, useState, Component, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { List, X, ExternalLink, CheckCircle2 } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import AccessBadge from '../components/AccessBadge';
import { getBook } from '../services/catalogueService';
import { detectRenderable } from '../services/readers/formatDetection';
import { useLibraryStore } from '../stores/libraryStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useThemeStore } from '../stores/themeStore';
import { useDownloadsStore } from '../stores/downloadsStore';

// Heavy engines are code-split and only load when a matching book opens.
const PdfReader = lazy(() => import('../components/readers/PdfReader'));
const EpubReader = lazy(() => import('../components/readers/EpubReader')); // default export
const EpubToc = lazy(() => import('../components/readers/EpubReader').then((m) => ({ default: m.EpubToc })));
const HtmlTextReader = lazy(() => import('../components/readers/HtmlTextReader'));

/** Error boundary: a reader engine crash shows a message instead of a blank screen. */
class ReaderErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="reader-status reader-error" role="alert">
          The reader unexpectedly stopped rendering this book.
          <p style={{ marginTop: 'var(--space-3)' }}>
            <button className="btn btn-secondary" onClick={() => this.setState({ error: null })}>
              Try again
            </button>
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

const READING_THEMES = ['light', 'sepia', 'dark'];

export default function ReaderPage() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [state, setState] = useState('loading'); // loading | ready | missing | error
  const [attempt, setAttempt] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [readingTheme, setReadingTheme] = useState('light');
  const [liveProgress, setLiveProgress] = useState(null);

  const settings = useSettingsStore();
  const positions = useLibraryStore((s) => s.positions);
  const progress = useLibraryStore((s) => s.progress);
  const completed = useLibraryStore((s) => s.completed);
  const setPosition = useLibraryStore((s) => s.setPosition);
  const setProgress = useLibraryStore((s) => s.setProgress);
  const addHistory = useLibraryStore((s) => s.addHistory);
  const markCompleted = useLibraryStore((s) => s.markCompleted);
  const appTheme = useThemeStore((s) => s.theme);

  // Default reading theme follows app theme; user can override per session.
  const [lastAppTheme, setLastAppTheme] = useState(appTheme);
  if (appTheme !== lastAppTheme) {
    setLastAppTheme(appTheme);
    setReadingTheme(appTheme === 'dark' ? 'dark' : 'light');
  }

  useEffect(() => {
    const controller = new AbortController();
    getBook(id, controller.signal)
      .then((b) => {
        if (controller.signal.aborted) return;
        if (b) {
          setBook(b);
          setState('ready');
          addHistory(b.id); // genuine internal reading session
        } else {
          setState('missing');
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        // Transient network failure is not a missing record — allow retry.
        setState(err?.name === 'TimeoutError' || err?.name === 'TypeError' ? 'error' : 'missing');
      });
    return () => {
      controller.abort();
      setState('loading');
      setBook(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run per book id
  }, [id, attempt]);

  const renderable = useMemo(() => (book ? detectRenderable(book) : null), [book]);

  // Downloaded (offline) file support: resolve a blob URL from IndexedDB.
  const getObjectUrl = useDownloadsStore((s) => s.getObjectUrl);
  const revokeObjectUrl = useDownloadsStore((s) => s.revokeObjectUrl);
  const [localFile, setLocalFile] = useState(null); // { url, format } | 'none' | null while checking

  useEffect(() => {
    let revoked = null;
    let stale = false;
    if (!book) {
      // Reset asynchronously (microtask) to avoid cascading renders; the value
      // is still dropped before any reader can mount a stale blob URL.
      Promise.resolve().then(() => setLocalFile(null));
      return;
    }
    getObjectUrl(book.id)
      .then((rec) => {
        if (stale) {
          if (rec) revokeObjectUrl(rec.url); // book changed before resolution — drop it
          return;
        }
        if (rec) {
          revoked = rec.url;
          setLocalFile({ url: rec.url, format: rec.format });
        } else {
          setLocalFile('none');
        }
      })
      .catch(() => {
        if (!stale) setLocalFile('none');
      });
    return () => {
      stale = true;
      if (revoked) revokeObjectUrl(revoked); // revoke temp object URLs on leave
    };
  }, [book, getObjectUrl, revokeObjectUrl]);

  // Prefer the downloaded local file; fall back to the remote URL.
  const effective = localFile && localFile !== 'none' ? { format: localFile.format, url: localFile.url } : renderable;

  // Reader preferences (from existing settings store).
  const fontSizePx = { sm: '15px', md: '18px', lg: '21px' }[settings.fontSize] || '18px';
  const spacing = settings.lineSpacing || 'normal';

  const savedPosition = positions[id];
  const savedPercent = progress[id] || 0;

  /** Persist genuine progress; external sessions are never recorded as progress.
   * Contract: (percent, position?) where position is either { page } for PDFs,
   * a location string for EPUBs, or undefined for scroll-based readers. */
  const handleProgress = useCallback(
    (percent, position) => {
      const pct = Math.max(0, Math.min(100, Math.round(percent) || 0));
      setLiveProgress(pct);
      setProgress(id, pct);
      if (position && typeof position === 'object' && typeof position.page === 'number') {
        // PDF: persist the CURRENT page (not the total) and the page count.
        setPosition(id, {
          type: 'page',
          page: position.page,
          totalPages: typeof position.totalPages === 'number' ? position.totalPages : undefined,
        });
      } else if (typeof position === 'string') {
        setPosition(id, { type: 'location', location: position });
      } else if (position && typeof position.percent === 'number') {
        setPosition(id, { type: 'percent', percent: position.percent });
      }
      // Completion only when the final page/percent is genuinely reached.
      if (pct >= 100) markCompleted(id);
    },
    [id, setProgress, setPosition, markCompleted],
  );

  if (state === 'loading') {
    return (
      <div className="reader-status">Loading…</div>
    );
  }

  if (state === 'missing' || (!book && state === 'missing')) {
    return (
      <div className="container page">
        <EmptyState title="Book not found" description="This record could not be loaded from the source catalogue." />
        <p style={{ textAlign: 'center' }}>
          <Link to="/explore" className="btn btn-secondary">
            Back to Explore
          </Link>
        </p>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="container page">
        <EmptyState
          title="Could not load this book"
          description="A temporary network problem prevented the record from loading. It has not been removed from the catalogue."
        />
        <p style={{ textAlign: 'center' }}>
          <button className="btn btn-primary" onClick={() => setAttempt((a) => a + 1)}>
            Try again
          </button>{' '}
          <Link to="/explore" className="btn btn-secondary">
            Back to Explore
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="reader" data-reader-theme={readingTheme}>
      <header className="reader-toolbar">
        <Link to={`/book/${book.id}`} className="btn btn-ghost" aria-label="Back to book details">
          ← Details
        </Link>
        <strong className="reader-title">{book.title}</strong>
        <span className="reader-format-badge">{renderable ? renderable.format.toUpperCase() : 'EXTERNAL'}</span>
        <div className="reader-tools">
          {READING_THEMES.map((t) => (
            <button
              key={t}
              className={`btn ${readingTheme === t ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setReadingTheme(t)}
              aria-pressed={readingTheme === t}
              aria-label={`${t} reading theme`}
              style={{ padding: '0.25rem 0.6rem', fontSize: '0.78rem', textTransform: 'capitalize' }}
            >
              {t}
            </button>
          ))}
          {renderable && (
            <button
              className="btn btn-ghost"
              onClick={() => setDrawerOpen((o) => !o)}
              aria-expanded={drawerOpen}
              aria-label="Contents and reading settings"
            >
              <List size={18} aria-hidden />
            </button>
          )}
        </div>
      </header>

      {liveProgress != null && (
        <div className="reader-progress" role="progressbar" aria-valuenow={liveProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Reading progress">
          <div style={{ width: `${liveProgress}%` }} />
        </div>
      )}

      <div className="reader-body-full">
        {!renderable ? (
          /* External reading fallback — honest, not an error */
          <div className="reader-status">
            <h2>Internal reading unavailable</h2>
            <p style={{ maxWidth: '55ch', margin: '0 auto var(--space-4)' }}>
              This book does not offer a directly readable file (PDF, EPUB, HTML or plain text) that we can render
              here. It remains available on the provider's own reader.
            </p>
            <AccessBadge level={book.accessLevel} />
            {book.readUrl && (
              <p style={{ marginTop: 'var(--space-4)' }}>
                <a href={book.readUrl} target="_blank" rel="noreferrer noopener" className="btn btn-primary btn-lg">
                  <ExternalLink size={18} aria-hidden /> Open Official Reader
                </a>
              </p>
            )}
            <p style={{ marginTop: 'var(--space-4)', fontSize: '0.85rem', color: 'var(--color-text-muted)', maxWidth: '50ch', margin: 'var(--space-4) auto 0' }}>
              Reading progress is not tracked for external sessions, because it happens outside UniLiba.
            </p>
          </div>
        ) : (
          <Suspense fallback={<div className="reader-status">Preparing reader…</div>}>
            <ReaderErrorBoundary>
              {effective.format === 'pdf' ? (
                <PdfReader
                  url={effective.url}
                  initialPage={savedPosition?.type === 'page' ? savedPosition.page : 1}
                  totalPages={savedPosition?.type === 'page' ? savedPosition.totalPages : undefined}
                  onProgress={handleProgress}
                  readerTheme={readingTheme}
                />
              ) : effective.format === 'epub' ? (
                <EpubReader
                  url={effective.url}
                  initialLocation={savedPosition?.type === 'location' ? savedPosition.location : undefined}
                  onProgress={handleProgress}
                  fontSize={fontSizePx}
                  spacing={spacing}
                  readerTheme={readingTheme}
                />
              ) : (
                <HtmlTextReader
                  url={effective.url}
                  format={effective.format}
                  initialProgress={savedPercent}
                  onProgress={handleProgress}
                  fontSize={fontSizePx}
                  spacing={spacing}
                  readerTheme={readingTheme}
                  lowData={settings.lowDataMode}
                />
              )}
            </ReaderErrorBoundary>
          </Suspense>
        )}
      </div>

      {drawerOpen && (
        <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <div className="drawer" role="dialog" aria-modal="true" aria-label="Contents and settings" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h2>Reading</h2>
              <button className="btn btn-ghost" onClick={() => setDrawerOpen(false)} aria-label="Close">
                <X size={18} aria-hidden />
              </button>
            </div>

            <div className="filter-body">
              <fieldset className="filter-group">
                <legend>Font size</legend>
                <select value={settings.fontSize} onChange={(e) => settings.set({ fontSize: e.target.value })} aria-label="Font size">
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                </select>
              </fieldset>
              <fieldset className="filter-group">
                <legend>Line spacing</legend>
                <select value={settings.lineSpacing} onChange={(e) => settings.set({ lineSpacing: e.target.value })} aria-label="Line spacing">
                  <option value="compact">Compact</option>
                  <option value="normal">Normal</option>
                  <option value="wide">Wide</option>
                </select>
              </fieldset>
              <fieldset className="filter-group">
                <legend>Completion</legend>
                {completed.includes(id) ? (
                  <p style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: '0.9rem' }}>
                    <CheckCircle2 size={16} style={{ color: '#15803d' }} aria-hidden /> Marked as completed
                  </p>
                ) : (
                  <button className="btn btn-secondary" onClick={() => markCompleted(id)}>
                    <CheckCircle2 size={16} aria-hidden /> Mark as completed
                  </button>
                )}
                {savedPercent > 0 && (
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: 'var(--space-2)' }}>
                    Progress: {savedPercent}% — resumes automatically next time.
                  </p>
                )}
              </fieldset>
            </div>

            {renderable?.format === 'epub' && (
              <EpubToc
                toc={[]}
                currentSection={null}
                onNavigate={() => {
                  // EpubReader exposes navigation through its own controls.
                  setDrawerOpen(false);
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
