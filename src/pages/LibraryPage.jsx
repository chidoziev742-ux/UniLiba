import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Download, ExternalLink } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import BookCard from '../components/BookCard';
import AccessBadge from '../components/AccessBadge';
import { useLibraryStore } from '../stores/libraryStore';
import { getBook } from '../services/catalogueService';

const TABS = ['saved', 'history'];

export default function LibraryPage() {
  const [tab, setTab] = useState('saved');
  const savedIds = useLibraryStore((s) => s.savedIds);
  const history = useLibraryStore((s) => s.history);
  const removeHistory = useLibraryStore((s) => s.removeHistory);
  const removeSaved = useLibraryStore((s) => s.toggleSaved);

  const savedBooks = savedIds.map((id) => ({ id })); // resolved below via cached getBook
  const historyBooks = history.filter((h) => h.bookId);

  return (
    <div className="container page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 'var(--space-4)' }}>
        <div>
          <h1 className="page-title">My Library</h1>
          <p className="page-subtitle">Saved books and history are stored locally on this device.</p>
        </div>
        <Link to="/downloads" className="btn btn-secondary">
          <Download size={16} aria-hidden /> Downloads
        </Link>
      </div>

      <div className="tabs" role="tablist" aria-label="Library sections">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? 'tab active' : 'tab'}
            onClick={() => setTab(t)}
          >
            {t === 'saved' ? 'Saved Books' : 'History'}
          </button>
        ))}
      </div>

      {tab === 'saved' &&
        (savedBooks.length === 0 ? (
          <EmptyState
            title="No saved books yet"
            description="Use the Save action on any book page to add it to your library."
          />
        ) : (
          <div className="book-grid">
            {savedBooks.map(({ id }) => (
              <SavedCard key={id} id={id} onRemove={() => removeSaved(id)} />
            ))}
          </div>
        ))}

      {tab === 'history' &&
        (historyBooks.length === 0 ? (
          <EmptyState title="No history yet" description="Books you open will appear here." />
        ) : (
          <ul className="history-list">
            {historyBooks.map(({ bookId, at }) => (
              <li key={bookId} className="history-item">
                <a href={`/book/${bookId}`}>{bookId}</a>
                <span>{new Date(at).toLocaleDateString()}</span>
                <button
                  className="btn btn-ghost"
                  onClick={() => removeHistory(bookId)}
                  aria-label={`Remove ${bookId} from history`}
                >
                  <Trash2 size={16} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}

/** Resolves a saved book id to its full record (served from the catalogue cache). */
function SavedCard({ id, onRemove }) {
  const [book, setBook] = useState(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let alive = true;
    getBook(id).then((b) => {
      if (!alive) return;
      if (b) setBook(b);
      else setMissing(true);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  if (missing) {
    return (
      <div className="book-card" style={{ padding: 'var(--space-4)', background: 'var(--color-surface)', borderRadius: 'var(--radius-md)' }}>
        <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
          Saved book <code>{id}</code> is no longer available from its source.
        </p>
        <button className="btn btn-ghost" onClick={onRemove} style={{ marginTop: 'var(--space-2)' }}>
          <Trash2 size={14} aria-hidden /> Remove
        </button>
      </div>
    );
  }

  if (!book) return null;

  return (
    <div style={{ position: 'relative' }}>
      <BookCard book={book} />
      <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
        <AccessBadge level={book.accessLevel} />
        {book.readUrl && (
          <a href={book.readUrl} target="_blank" rel="noreferrer noopener" className="btn btn-ghost" style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>
            <ExternalLink size={12} aria-hidden /> Read
          </a>
        )}
        <button
          className="btn btn-ghost"
          onClick={onRemove}
          style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}
          aria-label={`Remove ${book.title} from My Library`}
        >
          <Trash2 size={12} aria-hidden /> Remove
        </button>
      </div>
    </div>
  );
}
