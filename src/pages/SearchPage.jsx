import { useNavigate, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import SearchBar from '../components/SearchBar';
import BookCatalogue from '../components/BookCatalogue';
import { useCatalogue } from '../hooks/useCatalogue';

export default function SearchPage() {
  const [params] = useSearchParams();
  const query = params.get('q') || '';
  const [input, setInput] = useState(query);
  const navigate = useNavigate();

  // Keep the input in step with URL changes (back/forward) without an effect.
  const [lastUrlQuery, setLastUrlQuery] = useState(query);
  if (query !== lastUrlQuery) {
    setLastUrlQuery(query);
    setInput(query);
  }

  const { books, loading, loadingMore, errors, hasMore, loadMore, retry } = useCatalogue({ query });

  return (
    <div className="container page">
      <h1 className="page-title">Search</h1>
      <p className="page-subtitle">Search Project Gutenberg and Open Library simultaneously.</p>
      <SearchBar
        value={input}
        onChange={setInput}
        onSubmit={() => navigate(`/search?q=${encodeURIComponent(input)}`)}
      />

      {query ? (
        <div style={{ marginTop: 'var(--space-6)' }}>
          <h2 className="page-subtitle" style={{ marginBottom: 'var(--space-4)' }}>Results for “{query}”</h2>
          <BookCatalogue
            items={books}
            loading={loading}
            loadingMore={loadingMore}
            errors={errors}
            hasMore={hasMore}
            onLoadMore={loadMore}
            onRetry={retry}
            emptyTitle={`No results for “${query}”`}
            emptyDescription="Try different keywords or check the spelling."
          />
        </div>
      ) : (
        <p style={{ marginTop: 'var(--space-5)', color: 'var(--color-text-muted)' }}>
          Type a query above to search the connected open-access catalogues.
        </p>
      )}
    </div>
  );
}
