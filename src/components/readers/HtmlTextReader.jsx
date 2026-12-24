import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchReadableText } from '../../services/readers/fetchReadable';
import { sanitizeHtml, textToParagraphs } from '../../services/readers/htmlSanitizer';

/**
 * HTML / plain-text renderer for authorized readable content.
 * - HTML is sanitized (scripts, iframes, handlers stripped) before rendering.
 * - Plain text is split into paragraphs.
 * - Reading position (scroll %) is saved and restored.
 */
export default function HtmlTextReader({ url, format, initialProgress = 0, onProgress, fontSize, spacing, readerTheme, lowData }) {
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [content, setContent] = useState(null); // { html } or { paragraphs }
  const scrollRef = useRef(null);
  const restoring = useRef(initialProgress > 0);

  const paragraphs = useMemo(
    () => (content?.paragraphs ? textToParagraphs(content.paragraphs) : null),
    [content],
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchReadableText(url, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        if (!res.ok) {
          setError(
            res.status === 403 || res.status === 401
              ? 'The source does not permit direct access to this content. Use the official reader instead.'
              : res.status === 404
                ? 'This content is no longer available at its source.'
                : res.error,
          );
          setState('error');
          return;
        }
        const isText = res.contentType.includes('text/plain') || format === 'text';
        setContent(isText ? { paragraphs: res.text } : { html: sanitizeHtml(res.text, { removeImages: lowData }) });
        setState('ready');
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === 'AbortError') return;
        setError('Content could not be loaded.');
        setState('error');
      });
    return () => {
      controller.abort();
      setState('loading');
    };
  }, [url, format, lowData]);

  // Restore position once content is rendered.
  useEffect(() => {
    if (state === 'ready' && restoring.current && scrollRef.current && initialProgress > 0) {
      const el = scrollRef.current;
      el.scrollTop = (el.scrollHeight - el.clientHeight) * (initialProgress / 100);
      restoring.current = false;
    }
  }, [state, initialProgress]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || restoring.current) return;
    const max = el.scrollHeight - el.clientHeight;
    if (max > 0) onProgress?.(Math.round((el.scrollTop / max) * 100));
  };

  if (state === 'loading') return <div className="reader-status">Loading content…</div>;
  if (state === 'error') return <div className="reader-status reader-error">{error}</div>;

  return (
    <div
      ref={scrollRef}
      className={`html-reader theme-${readerTheme}`}
      onScroll={handleScroll}
      style={{
        fontFamily: 'var(--font-reader)',
        fontSize: `${fontSize}`,
        lineHeight: { compact: 1.4, normal: 1.7, wide: 2 }[spacing] || 1.7,
      }}
    >
      {paragraphs ? (
        paragraphs.map((p, i) => <p key={i}>{p}</p>)
      ) : (
        <div dangerouslySetInnerHTML={{ __html: content.html }} />
      )}
    </div>
  );
}
