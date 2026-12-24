import { useEffect, useState, useCallback, useRef } from 'react';
import { searchCatalogue } from '../services/catalogueService';

/**
 * Catalogue search hook with cancellation, progressive provider merging and
 * Load More pagination.
 *
 * Curated (local) results are set synchronously; each external provider
 * reports back independently and its books are merged as they arrive. The
 * request only counts as "loading" while at least one provider is pending,
 * so a provider timeout or failure can never cause endless loading or remove
 * books already displayed. Stale/cancelled requests never touch state.
 */
export function useCatalogue({ query = '', subject = '', topic = '' }) {
  const [books, setBooks] = useState([]);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const pendingRef = useRef(0); // providers still outstanding for the active request

  useEffect(() => {
    const controller = new AbortController();
    let stale = false; // effect cleaned up / superseded

    const start = searchCatalogue({
      query,
      subject,
      topic,
      page: 1,
      signal: controller.signal,
      onProviderDone: (res) => {
        if (stale || controller.signal.aborted) return; // stale/cancelled: ignore
        pendingRef.current = Math.max(0, pendingRef.current - (res.fromCache ? 0 : 1));
        setErrors((prev) => {
          if (res.ok) return prev.filter((e) => !e.startsWith(`${res.provider}:`));
          return [...prev, `${res.provider}: ${res.error}`];
        });
        setBooks((prev) => {
          const ids = new Set(prev.map((b) => b.id));
          return [...prev, ...res.books.filter((b) => !ids.has(b.id))];
        });
        setHasMore(res.hasMore === true);
        setPage(1);
        if (pendingRef.current === 0) setLoading(false); // loading always terminates
      },
    });

    // Curated books are available immediately; external results merge in later.
    setBooks(start.books);
    pendingRef.current = start.providersPending;
    if (pendingRef.current === 0) setLoading(false);

    return () => {
      stale = true;
      controller.abort();
      setLoading(true);
      setBooks([]);
      setErrors([]);
      setHasMore(false);
    };
  }, [query, subject, topic, attempt]);

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    const controller = new AbortController();
    const next = page + 1;
    let pending = 0; // providers still outstanding for this page
    setLoadingMore(true);
    const start = searchCatalogue({
      query,
      subject,
      topic,
      page: next,
      signal: controller.signal,
      onProviderDone: (res) => {
        if (controller.signal.aborted) return;
        pending -= res.fromCache ? 0 : 1;
        setBooks((prev) => {
          const ids = new Set(prev.map((b) => b.id));
          return [...prev, ...res.books.filter((b) => !ids.has(b.id))];
        });
        if (res.ok) {
          if (res.total != null) setHasMore(next * 20 < res.total);
          else if (res.books.length === 0) setHasMore(false);
        }
        if (!res.ok) setErrors((prev) => [...prev, `${res.provider}: ${res.error}`]);
        if (pending <= 0) setLoadingMore(false); // always terminates
      },
    });
    pending = start.providersPending;
    if (pending === 0) setLoadingMore(false);
    return () => controller.abort();
  }, [query, subject, topic, page, hasMore, loadingMore]);

  return { books, loading, loadingMore, errors, hasMore, loadMore, retry: () => setAttempt((a) => a + 1) };
}
