/**
 * Offline download service — IndexedDB (database: uniliba-offline).
 * Stores authorized PDF / EPUB / plain-text files as Blobs (never fully in
 * memory: responses stream into blobs via res.blob()).
 *
 * Object stores:
 *  - files:    { id (bookId), blob, mime, size, format, url, title, provider, downloadedAt }
 *  - meta:     { id (bookId), ...book record snapshot + status + size }
 *
 * Only touches the uniliba-offline database; never other databases or keys.
 */

const DB_NAME = 'uniliba-offline';
const DB_VERSION = 1;
const FILES = 'files';
const META = 'meta';

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(FILES)) db.createObjectStore(FILES, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(store, mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(store, mode);
        const s = t.objectStore(store);
        const out = fn(s);
        t.oncomplete = () => resolve(out?.result !== undefined ? out.result : out);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error || new Error('Transaction aborted'));
      }),
  );
}

/** Download a file, stream it to a Blob, validate, and store. */
export async function downloadBook(book, { format, url, onProgress, signal } = {}) {
  if (await isDownloaded(book.id)) {
    throw Object.assign(new Error('Already downloaded'), { code: 'duplicate' });
  }

  // Check quota before downloading large files.
  if (navigator.storage?.estimate) {
    const { quota, usage } = await navigator.storage.estimate();
    if (quota && usage != null && quota - usage < 1024 * 1024) {
      throw Object.assign(new Error('Not enough storage available on this device.'), { code: 'quota' });
    }
  }

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);

  const size = Number(res.headers.get('content-length')) || null;
  const mime = res.headers.get('content-type') || 'application/octet-stream';

  // Validate content type against the expected format before saving.
  const typeOk =
    (format === 'pdf' && (mime.includes('pdf') || url.endsWith('.pdf'))) ||
    (format === 'epub' && (mime.includes('epub') || mime.includes('octet-stream') || url.includes('.epub'))) ||
    (format === 'text' && (mime.includes('text/plain') || mime.includes('text/html'))) ||
    (format === 'html' && mime.includes('text/html'));
  if (!typeOk) {
    throw new Error(`The source did not return the expected ${format.toUpperCase()} file (got ${mime}).`);
  }

  // Stream into a blob with progress when size is known.
  let blob;
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      onProgress?.(size ? { loaded: received, total: size } : { loaded: received, total: null });
    }
    blob = new Blob(chunks, { type: mime });
  } else {
    blob = await res.blob();
    onProgress?.({ loaded: blob.size, total: blob.size });
  }

  // Validate: empty or suspiciously tiny blobs are treated as failures.
  if (blob.size < 512) throw new Error('Downloaded file was empty or truncated.');

  const record = {
    id: book.id,
    blob,
    mime,
    size: blob.size,
    format,
    url,
    title: book.title,
    provider: book.provider,
    downloadedAt: Date.now(),
  };

  await tx(FILES, 'readwrite', (s) => s.put(record));
  await tx(META, 'readwrite', (s) =>
    s.put({
      id: book.id,
      title: book.title,
      authors: book.authors,
      provider: book.provider,
      providerName: book.attribution,
      coverUrl: book.coverUrl,
      format,
      size: blob.size,
      mime,
      url,
      downloadedAt: record.downloadedAt,
      status: 'complete',
    }),
  );

  return record;
}

export async function isDownloaded(bookId) {
  const meta = await getMeta(bookId);
  return Boolean(meta && meta.status === 'complete');
}

export async function getMeta(bookId) {
  return new Promise((resolve, reject) => {
    openDb().then((db) => {
      const req = db.transaction(META).objectStore(META).get(bookId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  });
}

export async function listDownloads() {
  return new Promise((resolve, reject) => {
    openDb().then((db) => {
      const req = db.transaction(META).objectStore(META).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  });
}

export async function getFileBlob(bookId) {
  const rec = await new Promise((resolve, reject) => {
    openDb().then((db) => {
      const req = db.transaction(FILES).objectStore(FILES).get(bookId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  });
  return rec || null;
}

export async function deleteDownload(bookId) {
  await tx(FILES, 'readwrite', (s) => s.delete(bookId));
  await tx(META, 'readwrite', (s) => s.delete(bookId));
}

/** Request persistent storage (best effort — permission may be denied). */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist) {
      const already = await navigator.storage.persisted?.();
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch {
    /* permission denied or unsupported — non-fatal */
  }
  return false;
}

/** Estimated origin storage usage/quota. */
export async function storageEstimate() {
  if (!navigator.storage?.estimate) return null;
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    return { usage, quota };
  } catch {
    return null;
  }
}
