import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Trash2, HardDrive, X, AlertTriangle, RefreshCw, Database } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import { useDownloadsStore } from '../stores/downloadsStore';

function fmtBytes(b) {
  if (b == null) return 'unknown size';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DownloadsPage() {
  const { items, active, error, usage, quota, refresh, cancel, remove, requestPersistence: requestPersistentStorage } =
    useDownloadsStore();
  const [persistGranted, setPersistGranted] = useState(null);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const requestPersistence = async () => {
    const ok = await requestPersistentStorage();
    setPersistGranted(ok);
  };

  return (
    <div className="container page">
      <h1 className="page-title">Downloads</h1>
      <p className="page-subtitle">
        Books saved on this device for offline reading. Stored in your browser's IndexedDB (uniliba-offline).
      </p>

      {/* Storage summary */}
      <div className="storage-summary" role="status">
        <HardDrive size={20} aria-hidden />
        <span>
          {items.length} download{items.length === 1 ? '' : 's'} ·{' '}
          {fmtBytes(items.reduce((sum, i) => sum + (i.size || 0), 0))}
          {usage != null && quota ? ` of ${(quota / (1024 * 1024 * 1024)).toFixed(1)} GB origin storage` : ''}
        </span>
        {persistGranted === false && (
          <span style={{ fontSize: '0.8rem' }}>Persistent storage was not granted (best effort only).</span>
        )}
        {persistGranted == null && (
          <button className="btn btn-ghost" onClick={requestPersistence}>
            <Database size={16} aria-hidden /> Request persistent storage
          </button>
        )}
      </div>

      {/* In-flight downloads */}
      {Object.entries(active).map(([id, { loaded, total }]) => (
        <div key={id} className="download-active">
          <div style={{ flex: 1 }}>
            <strong>{items.find((i) => i.id === id)?.title || id}</strong>
            <div className="progress-bar" style={{ marginTop: 'var(--space-2)' }}>
              <div style={{ width: total ? `${Math.round((loaded / total) * 100)}%` : '40%', opacity: total ? 1 : 0.5 }} />
            </div>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              {total ? `${Math.round((loaded / total) * 100)}% of ${fmtBytes(total)}` : `${fmtBytes(loaded)} (size unknown)`}
            </span>
          </div>
          <button className="btn btn-secondary" onClick={() => cancel(id)}>
            <X size={16} aria-hidden /> Cancel
          </button>
        </div>
      ))}

      {/* Errors with manual retry */}
      {Object.entries(error)
        .filter(([, msg]) => msg)
        .map(([id, msg]) => (
          <div key={id} className="download-error" role="alert">
            <AlertTriangle size={16} aria-hidden />
            <span style={{ flex: 1 }}>
              <strong>{id}:</strong> {msg}
            </span>
            <button
              className="btn btn-secondary"
              onClick={() => {
                // Manual retry requires the original book/format — user returns to the book page.
                window.location.href = `/book/${id}`;
              }}
            >
              <RefreshCw size={16} aria-hidden /> Retry from book page
            </button>
          </div>
        ))}

      {items.length === 0 && Object.keys(active).length === 0 ? (
        <EmptyState
          icon={Download}
          title="No downloads yet"
          description="Open any book with a genuinely downloadable format (PDF, EPUB or plain text) and use its Download button. Downloaded books work without an internet connection."
        />
      ) : (
        <ul className="history-list">
          {items.map((item) => (
            <li key={item.id} className="history-item">
              <div style={{ flex: 1 }}>
                <Link to={`/book/${item.id}`}>
                  <strong>{item.title}</strong>
                </Link>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                  {item.format.toUpperCase()} · {fmtBytes(item.size)} · {item.providerName || item.provider} ·{' '}
                  {new Date(item.downloadedAt).toLocaleDateString()}
                </p>
              </div>
              <Link to={`/read/${item.id}`} className="btn btn-primary">
                Read offline
              </Link>
              <button className="btn btn-ghost" onClick={() => remove(item.id)} aria-label={`Delete ${item.title}`}>
                <Trash2 size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <p style={{ marginTop: 'var(--space-6)', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
        Clearing data in Settings removes UniLiba's downloads, progress and preferences only — it never affects other
        sites' data.
      </p>
    </div>
  );
}
