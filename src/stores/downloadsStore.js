import { create } from 'zustand';
import {
  downloadBook,
  deleteDownload,
  listDownloads,
  isDownloaded,
  getFileBlob,
  storageEstimate,
  requestPersistentStorage,
} from '../services/offline/downloadService';

/**
 * Downloads state: in-flight progress, completed list, storage usage.
 * A download is marked complete only after validation + successful save.
 */
export const useDownloadsStore = create((set, get) => ({
  items: [], // completed download metadata
  active: {}, // bookId -> { loaded, total } while in flight
  error: {}, // bookId -> message
  usage: null,
  quota: null,

  refresh: async () => {
    const items = await listDownloads();
    const est = await storageEstimate();
    set({ items, usage: est?.usage ?? null, quota: est?.quota ?? null });
  },

  start: async (book, { format, url }) => {
    const id = book.id;
    if (get().active[id]) return; // duplicate prevention
    if (await isDownloaded(id)) {
      set((s) => ({ error: { ...s.error, [id]: 'Already downloaded.' } }));
      return;
    }
    set((s) => ({
      error: { ...s.error, [id]: undefined },
      active: { ...s.active, [id]: { loaded: 0, total: null } },
    }));

    try {
      const controller = new AbortController();
      set((s) => ({ active: { ...s.active, [id]: { ...s.active[id], controller } } }));
      await downloadBook(book, {
        format,
        url,
        signal: controller.signal,
        onProgress: ({ loaded, total }) =>
          set((s) => (s.active[id] ? { active: { ...s.active, [id]: { loaded, total } } } : s)),
      });
      await get().refresh();
    } catch (err) {
      if (err?.name === 'AbortError') {
        // cancelled — nothing stored
      } else {
        set((s) => ({ error: { ...s.error, [id]: err?.message || 'Download failed.' } }));
      }
    } finally {
      set((s) => {
        const rest = { ...s.active };
        delete rest[id];
        return { active: rest };
      });
    }
  },

  cancel: (bookId) => {
    const a = get().active[bookId];
    a?.controller?.abort();
  },

  remove: async (bookId) => {
    await deleteDownload(bookId);
    await get().refresh();
  },

  requestPersistence: async () => {
    await requestPersistentStorage();
  },

  /** Resolve a downloaded blob to an object URL for the reader. */
  getObjectUrl: async (bookId) => {
    const rec = await getFileBlob(bookId);
    if (!rec) return null;
    return { url: URL.createObjectURL(rec.blob), format: rec.format, mime: rec.mime };
  },

  revokeObjectUrl: (url) => {
    if (url) URL.revokeObjectURL(url);
  },

  has: (bookId) => get().items.some((i) => i.id === bookId),
}));
