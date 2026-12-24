import { Link } from 'react-router-dom';
import { LayoutGrid, List, Bookmark, AlertTriangle } from 'lucide-react';
import BookCard from './BookCard';
import EmptyState from './EmptyState';
import AccessBadge from './AccessBadge';
import Skeleton from './Skeleton';
import { useLibraryStore } from '../stores/libraryStore';

/**
 * Shared catalogue view: grid/list toggle, results count, load-more,
 * loading skeletons and partial-failure notices.
 */
export default function BookCatalogue({
  items,
  loading = false,
  loadingMore,
  errors,
  hasMore,
  onLoadMore,
  onRetry,
  view: viewProp,
  onViewChange,
  emptyTitle = 'No results found',
  emptyDescription = 'Try adjusting your filters or search terms.',
}) {
  const view = viewProp || 'grid'; // default to grid when no view prop supplied

  // Skeletons only while nothing has loaded yet — already-available results
  // stay visible while further providers are still loading.
  if (loading && items.length === 0) {
    return (
      <div className="book-grid" aria-busy="true" aria-label="Loading results">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i}>
            <Skeleton height="0" style={{ aspectRatio: '2 / 3' }} />
            <Skeleton height="0.9rem" style={{ marginTop: 'var(--space-2)' }} />
            <Skeleton height="0.75rem" width="60%" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      {errors && errors.length > 0 && (
        <div className="catalogue-errors" role="status">
          <AlertTriangle size={16} aria-hidden />
          <span>
            {errors.length === 1
              ? `One source is unavailable (${errors[0]}). Showing results from the others.`
              : 'Some sources are unavailable right now; showing what we could load.'}
          </span>
          <button className="btn btn-ghost" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <>
          <div className="catalogue-toolbar">
            <p role="status">{items.length} shown</p>
            {onViewChange && (
              <div className="view-toggle" role="group" aria-label="View mode">
                <button
                  className={view === 'grid' ? 'active' : ''}
                  onClick={() => onViewChange('grid')}
                  aria-label="Grid view"
                  aria-pressed={view === 'grid'}
                >
                  <LayoutGrid size={16} aria-hidden />
                </button>
                <button
                  className={view === 'list' ? 'active' : ''}
                  onClick={() => onViewChange('list')}
                  aria-label="List view"
                  aria-pressed={view === 'list'}
                >
                  <List size={16} aria-hidden />
                </button>
              </div>
            )}
          </div>

          {view === 'grid' ? (
            <div className="book-grid">
              {items.map((b) => (
                <BookCard key={b.id} book={b} />
              ))}
            </div>
          ) : (
            <ul className="book-list">
              {items.map((b) => (
                <BookListItem key={b.id} book={b} />
              ))}
            </ul>
          )}

          {hasMore && onLoadMore && (
            <div style={{ textAlign: 'center', marginTop: 'var(--space-6)' }}>
              <button className="btn btn-secondary btn-lg" onClick={onLoadMore} disabled={loadingMore}>
                {loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

export function BookListItem({ book }) {
  const savedIds = useLibraryStore((s) => s.savedIds);
  const toggleSaved = useLibraryStore((s) => s.toggleSaved);
  const saved = savedIds.includes(book.id);

  return (
    <li className="book-list-item">
      <div aria-hidden className="book-list-cover" style={{ background: 'var(--color-surface-alt)', overflow: 'hidden' }}>
        {book.coverUrl ? (
          <img src={book.coverUrl} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span>{book.title}</span>
        )}
      </div>
      <div className="book-list-info">
        <Link to={`/book/${book.id}`}>
          <h3>{book.title}</h3>
        </Link>
        <p>{book.authors.join(', ') || 'Unknown author'}</p>
        <p className="meta">
          {book.formats.length > 0 ? book.formats.join(', ') : 'Catalogue entry'} · {book.attribution}
        </p>
      </div>
      <div className="book-list-actions">
        <AccessBadge level={book.accessLevel} />
        {book.readUrl && (
          <a href={book.readUrl} target="_blank" rel="noreferrer noopener" className="btn btn-primary">
            Read
          </a>
        )}
        <button
          className="btn btn-secondary"
          onClick={() => toggleSaved(book.id)}
          aria-pressed={saved}
          aria-label={saved ? 'Remove from My Library' : 'Save to My Library'}
        >
          <Bookmark size={16} aria-hidden />
        </button>
      </div>
    </li>
  );
}
