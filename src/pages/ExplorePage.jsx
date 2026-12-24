import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import SearchBar from '../components/SearchBar';
import BookCatalogue from '../components/BookCatalogue';
import { MobileFilterDrawer } from '../components/FilterPanel';
import { useCatalogue } from '../hooks/useCatalogue';
import { isInternallyReadable } from '../services/readers/formatDetection';

const SORTS = [
  { value: 'title', label: 'Title A–Z' },
  { value: 'year-desc', label: 'Newest first' },
  { value: 'year-asc', label: 'Oldest first' },
  { value: 'author', label: 'Author A–Z' },
];

// Filters that can be applied client-side to unified results.
const AVAILABILITY = [
  { value: '', label: 'All availability' },
  { value: 'full', label: 'Full book' },
  { value: 'internal', label: 'Readable in UniLiba' },
  { value: 'preview', label: 'Preview / lend' },
  { value: 'metadata', label: 'Metadata only' },
];

// Quick toggle: hide everything without genuinely readable full text.
const fullOnly = (b) => b.accessLevel === 'full';
// Quick toggle: only books that can actually be read inside UniLiba.
const readableInApp = (b) => isInternallyReadable(b);

const TYPE = [
  { value: '', label: 'All types' },
  { value: 'textbook', label: 'Textbooks' },
  { value: 'literature', label: 'Literature' },
];

const SUBJECTS = [
  { value: '', label: 'All subjects' },
  { value: 'mathematics', label: 'Mathematics' },
  { value: 'computer science', label: 'Computer Science' },
  { value: 'biology', label: 'Biology' },
  { value: 'economics', label: 'Economics' },
  { value: 'philosophy', label: 'Philosophy' },
  { value: 'physics', label: 'Physics' },
  { value: 'history', label: 'History' },
  { value: 'literature', label: 'Literature' },
  { value: 'fiction', label: 'Fiction' },
  { value: 'poetry', label: 'Poetry' },
];

export default function ExplorePage() {
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState('grid');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const query = params.get('q') || '';
  const subject = params.get('subject') || '';
  const availability = params.get('availability') || '';
  const fullBooksOnly = params.get('full') === '1';
  const readableOnly = params.get('readable') === '1';
  const type = params.get('type') || '';
  const sort = params.get('sort') || 'title';

  const { books, loading, loadingMore, errors, hasMore, loadMore, retry } = useCatalogue({ query, subject });

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const filtered = books
    .filter((b) => (fullBooksOnly ? fullOnly(b) : true))
    .filter((b) => (readableOnly ? readableInApp(b) : true))
    .filter((b) => (availability ? (availability === 'internal' ? readableInApp(b) : b.accessLevel === availability) : true))
    .filter((b) => (type ? (type === 'textbook' ? b.bookType === 'textbook' : b.bookType !== 'textbook') : true));

  const sorted = [...filtered].sort((a, b) => {
    switch (sort) {
      case 'year-desc':
        return (b.year || 0) - (a.year || 0);
      case 'year-asc':
        return (a.year || 9999) - (b.year || 9999);
      case 'author':
        return (a.authors[0] || '').localeCompare(b.authors[0] || '');
      default:
        return a.title.localeCompare(b.title);
    }
  });

  const filterGroups = [
    { key: 'subject', label: 'Subject', options: SUBJECTS },
    { key: 'type', label: 'Book type', options: TYPE },
    { key: 'availability', label: 'Availability', options: AVAILABILITY },
  ];
  const values = { subject, availability, type };
  const clearAll = () => setParams(query ? { q: query } : {}, { replace: true });

  return (
    <div className="container page">
      <h1 className="page-title">Explore the catalogue</h1>
      <p className="page-subtitle">
        Real results from Project Gutenberg (Gutendex) and Open Library. Full-text availability is shown per book.
      </p>

      <div className="explore-controls">
        <SearchBar value={query} onChange={(v) => setParam('q', v)} placeholder="Search by title, author or subject…" />
        <div className="explore-toolbar">
          <label className="sort-control" style={{ whiteSpace: 'nowrap' }}>
            <input
              type="checkbox"
              checked={readableOnly}
              onChange={(e) => setParam('readable', e.target.checked ? '1' : '')}
            />
            Readable in UniLiba
          </label>
          <label className="sort-control" style={{ whiteSpace: 'nowrap' }}>
            <input
              type="checkbox"
              checked={fullBooksOnly}
              onChange={(e) => setParam('full', e.target.checked ? '1' : '')}
            />
            Full books only
          </label>
          <button className="btn btn-secondary filter-toggle" onClick={() => setDrawerOpen(true)}>
            <SlidersHorizontal size={16} aria-hidden /> Filters
          </button>
          <label className="sort-control">
            Sort
            <select value={sort} onChange={(e) => setParam('sort', e.target.value)} aria-label="Sort results">
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="explore-layout">
        <div className="explore-sidebar">
          <aside className="filter-panel" aria-label="Catalogue filters">
            <div className="filter-body">
              {filterGroups.map((g) => (
                <fieldset key={g.key} className="filter-group">
                  <legend>{g.label}</legend>
                  <select
                    value={values[g.key] || ''}
                    onChange={(e) => setParam(g.key, e.target.value)}
                    aria-label={`Filter by ${g.label.toLowerCase()}`}
                  >
                    {g.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </fieldset>
              ))}
              <button className="btn btn-ghost" onClick={clearAll}>
                Clear all filters
              </button>
            </div>
          </aside>
        </div>
        <div>
          <BookCatalogue
            items={sorted}
            view={view}
            onViewChange={setView}
            loading={loading}
            loadingMore={loadingMore}
            errors={errors}
            hasMore={hasMore}
            onLoadMore={loadMore}
            onRetry={retry}
            emptyTitle={query ? `No results for “${query}”` : 'No books match these filters'}
            emptyDescription="Try removing some filters or using different keywords."
          />
        </div>
      </div>

      <MobileFilterDrawer
        groups={filterGroups}
        values={values}
        onChange={setParam}
        onClear={clearAll}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
