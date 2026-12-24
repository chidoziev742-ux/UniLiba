import { Link } from 'react-router-dom';
import AccessBadge from './AccessBadge';
import { isInternallyReadable } from '../services/readers/formatDetection';

/** Unified-model book card: cover image, access badge, authors, provider. */
export default function BookCard({ book }) {
  const firstAuthor = book.authors?.[0] || 'Unknown author';
  const internal = isInternallyReadable(book);
  return (
    <Link to={`/book/${book.id}`} className="book-card" style={{ display: 'block' }}>
      <div
        aria-hidden
        style={{
          aspectRatio: '2 / 3',
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          background: 'var(--color-surface-alt)',
          boxShadow: 'var(--shadow-md)',
          marginBottom: 'var(--space-3)',
        }}
      >
        {book.coverUrl ? (
          <img
            src={book.coverUrl}
            alt=""
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: 'var(--space-3)', textAlign: 'center' }}>
            <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 600 }}>{book.title}</span>
          </div>
        )}
      </div>
      <h3 style={{ fontSize: '1rem', fontFamily: 'var(--font-interface)', fontWeight: 600 }}>{book.title}</h3>
      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{firstAuthor}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap', marginTop: 'var(--space-1)' }}>
        <AccessBadge level={book.accessLevel} internal={internal} />
        {book.year && <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{book.year}</span>}
      </div>
    </Link>
  );
}
