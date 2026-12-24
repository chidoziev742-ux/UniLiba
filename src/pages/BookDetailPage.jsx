import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bookmark, Download, BookOpen, Quote, Check, ExternalLink, CheckCircle2 } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import BookCard from '../components/BookCard';
import AccessBadge from '../components/AccessBadge';
import Skeleton from '../components/Skeleton';
import { getBook, searchCatalogue } from '../services/catalogueService';
import { detectRenderable, canDownloadOffline } from '../services/readers/formatDetection';
import { useLibraryStore } from '../stores/libraryStore';
import { useDownloadsStore } from '../stores/downloadsStore';
import Button from '../components/Button';

function fmtLoaded(bytes) {
  return bytes > 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

export default function BookDetailPage() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [state, setState] = useState('loading'); // loading | ready | missing | error
  const [citeOpen, setCiteOpen] = useState(false);
  const [related, setRelated] = useState([]);
  const [attempt, setAttempt] = useState(0);

  const savedIds = useLibraryStore((s) => s.savedIds);
  const toggleSaved = useLibraryStore((s) => s.toggleSaved);
  const downloads = useDownloadsStore();

  useEffect(() => {
    const controller = new AbortController();
    getBook(id, controller.signal)
      .then((b) => {
        if (controller.signal.aborted) return;
        if (b) {
          setBook(b);
          setState('ready');
          // Lightweight related search based on the book's first subject.
          // searchCatalogue is synchronous + progressive: curated related
          // books appear immediately, external results merge as they settle.
          // Its failures are isolated here and never affect the main book.
          const topic = b.subjects?.[0] || b.title.split(' ').slice(0, 2).join(' ');
          const rel = searchCatalogue({
            query: topic,
            page: 1,
            signal: controller.signal,
            onProviderDone: (res) => {
              if (controller.signal.aborted) return; // stale/cancelled
              if (!res.ok || res.books.length === 0) return; // provider failure: keep what we have
              setRelated((prev) => {
                const ids = new Set([id, ...prev.map((x) => x.id)]);
                const merged = [...prev, ...res.books.filter((x) => !ids.has(x.id))];
                return merged.slice(0, 4);
              });
            },
          });
          // Curated related books are available synchronously — show them now.
          setRelated(rel.books.filter((x) => x.id !== id).slice(0, 4));
        } else {
          setState('missing'); // genuine missing record (lookup succeeded, no data)
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        // Temporary network failure, NOT a missing record.
        setState('error');
      });
    return () => {
      controller.abort();
      setState('loading');
      setBook(null);
      setRelated([]);
    };
  }, [id, attempt]);

  if (state === 'loading') {
    return (
      <div className="container page">
        <Skeleton height="2.5rem" width="60%" />
        <Skeleton height="1rem" width="40%" />
        <Skeleton height="6rem" style={{ marginTop: 'var(--space-5)' }} />
      </div>
    );
  }

  if (state === 'missing') {
    return (
      <div className="container page">
        <EmptyState
          title="Book not found"
          description="This record could not be found. It may have been removed from the source catalogue."
        />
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

  const saved = savedIds.includes(book.id);
  const renderable = detectRenderable(book);
  const internalReadable = !!renderable;
  const isDownloaded = downloads.has(book.id);
  const activeDl = downloads.active[book.id];
  const dlError = downloads.error[book.id];

  // Downloads only for direct files on hosts verified for CORS + binary GET,
  // so offline downloads never fail on CORS-blocked providers.
  const downloadable = canDownloadOffline(book) && ['pdf', 'epub', 'text'].includes(renderable.format) && !renderable.url.startsWith('blob:');

  return (
    <div className="container page">
      <Link to="/explore" style={{ color: 'var(--color-primary)', fontSize: '0.9rem' }}>
        ← Back to Explore
      </Link>

      <div className="book-detail">
        <div aria-hidden className="book-detail-cover" style={{ background: 'var(--color-surface-alt)' }}>
          {book.coverUrl ? (
            <img
              src={book.coverUrl}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <span style={{ padding: 'var(--space-4)', color: 'var(--color-text)' }}>{book.title}</span>
          )}
        </div>

        <div className="book-detail-info">
          <h1 className="page-title">{book.title}</h1>
          <p className="page-subtitle">
            {book.authors.join(', ') || 'Unknown author'}
            {book.year ? ` · ${book.year}` : ''} · {book.attribution}
          </p>

          <div style={{ marginBottom: 'var(--space-4)' }}>
            <AccessBadge level={book.accessLevel} internal={internalReadable} />
          </div>

          {book.description && <p style={{ maxWidth: '65ch', marginBottom: 'var(--space-5)' }}>{book.description}</p>}

          <dl className="book-meta">
            {book.publisher && (
              <div>
                <dt>Publisher</dt>
                <dd>{book.publisher}</dd>
              </div>
            )}
            {book.language && (
              <div>
                <dt>Language</dt>
                <dd>{book.language}</dd>
              </div>
            )}
            <div>
              <dt>Formats</dt>
              <dd>{book.formats.length > 0 ? book.formats.join(', ') : 'Not available as full text'}</dd>
            </div>
            {book.isbn && (
              <div>
                <dt>ISBN</dt>
                <dd>{book.isbn}</dd>
              </div>
            )}
            {book.license && (
              <div>
                <dt>Licence</dt>
                <dd>{book.license}</dd>
              </div>
            )}
            <div>
              <dt>Source</dt>
              <dd>{book.attribution}</dd>
            </div>
          </dl>

          {book.subjects?.length > 0 && (
            <p style={{ marginBottom: 'var(--space-5)', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
              Subjects: {book.subjects.slice(0, 6).join(', ')}
            </p>
          )}

          {/* Reading options based on what the source genuinely offers */}
          <div className="book-actions">
            {(() => {
              if (renderable) {
                // Internally readable — primary action opens UniLiba's reader.
                return (
                  <Link to={`/read/${book.id}`} className="btn btn-primary btn-lg">
                    <BookOpen size={18} aria-hidden /> Read in UniLiba ({renderable.format.toUpperCase()})
                  </Link>
                );
              }
              if (book.readUrl) {
                // Fallback: publisher landing page or external reading only.
                return (
                  <a href={book.readUrl} target="_blank" rel="noreferrer noopener" className="btn btn-secondary btn-lg">
                    <ExternalLink size={18} aria-hidden />
                    {book.accessLevel === 'preview' ? 'Preview / borrow at source' : 'Read at source'}
                  </a>
                );
              }
              return null;
            })()}
            {downloadable && !isDownloaded && !activeDl && (
              <button
                className="btn btn-secondary"
                onClick={() => downloads.start(book, { format: renderable.format, url: renderable.url })}
              >
                <Download size={18} aria-hidden /> Download for offline
              </button>
            )}
            {activeDl && (
              <span className="download-inline" role="status">
                Downloading… {activeDl.total ? `${Math.round((activeDl.loaded / activeDl.total) * 100)}%` : fmtLoaded(activeDl.loaded)}
                <button className="btn btn-ghost" onClick={() => downloads.cancel(book.id)} aria-label="Cancel download">
                  Cancel
                </button>
              </span>
            )}
            {isDownloaded && (
              <span className="download-inline" role="status">
                <CheckCircle2 size={16} style={{ color: '#15803d' }} aria-hidden /> Downloaded —{' '}
                <Link to={`/read/${book.id}`}>read offline</Link>
              </span>
            )}
            {dlError && (
              <span className="download-inline" role="alert" style={{ color: '#b91c1c' }}>
                {dlError}
                {!isDownloaded && renderable && (
                  <button
                    className="btn btn-ghost"
                    onClick={() => downloads.start(book, { format: renderable.format, url: renderable.url })}
                  >
                    Retry
                  </button>
                )}
              </span>
            )}
            {book.readUrl && !renderable && (
              <a
                href={book.readUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="btn btn-ghost"
                title="Open the publisher's official page"
              >
                <ExternalLink size={16} aria-hidden /> Source page
              </a>
            )}
            <Button variant="secondary" onClick={() => toggleSaved(book.id)} aria-pressed={saved}>
              {saved ? <Check size={18} aria-hidden /> : <Bookmark size={18} aria-hidden />}
              {saved ? 'Saved' : 'Save'}
            </Button>
            <Button variant="ghost" onClick={() => setCiteOpen((o) => !o)} aria-expanded={citeOpen}>
              <Quote size={18} aria-hidden /> Cite
            </Button>
          </div>

          {book.accessLevel === 'metadata' && (
            <p className="citation-box" role="note">
              This record is catalogue metadata only — the source does not provide a full-text copy we can link to.
            </p>
          )}

          {citeOpen && (
            <div className="citation-box" role="region" aria-label="Suggested citation">
              <p>
                <strong>Suggested citation:</strong> {book.authors.join(', ')} ({book.year || 'n.d.'}).{' '}
                <em>{book.title}</em>. {book.publisher || book.attribution}. Verify against the source before citing.
              </p>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section aria-label="Related books">
          <h2 style={{ fontSize: '1.65rem', margin: 'var(--space-7) 0 var(--space-5)' }}>Related Books</h2>
          <div className="book-grid">
            {related.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
