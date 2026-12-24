import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Library state: saved bookmarks, reading progress and history.
 * Persisted to localStorage under 'uniliba-library'.
 */
export const useLibraryStore = create(
  persist(
    (set) => ({
      savedIds: [],
      progress: {}, // { bookId: percent }
      positions: {}, // { bookId: { page | location | percent, at } }
      completed: [], // bookIds marked finished
      history: [], // [{ bookId, at }]
      toggleSaved: (id) =>
        set((s) => ({
          savedIds: s.savedIds.includes(id) ? s.savedIds.filter((b) => b !== id) : [...s.savedIds, id],
        })),
      setProgress: (id, percent) =>
        set((s) => ({ progress: { ...s.progress, [id]: Math.max(0, Math.min(100, percent)) } })),
      setPosition: (id, position) =>
        set((s) => ({ positions: { ...s.positions, [id]: { ...position, at: Date.now() } } })),
      markCompleted: (id) =>
        set((s) => ({ completed: s.completed.includes(id) ? s.completed : [...s.completed, id] })),
      unmarkCompleted: (id) =>
        set((s) => ({ completed: s.completed.filter((b) => b !== id) })),
      addHistory: (id) =>
        set((s) => ({
          history: [{ bookId: id, at: Date.now() }, ...s.history.filter((h) => h.bookId !== id)].slice(0, 20),
        })),
      removeHistory: (id) => set((s) => ({ history: s.history.filter((h) => h.bookId !== id) })),
      clearAll: () => set({ savedIds: [], progress: {}, positions: {}, completed: [], history: [] }),
    }),
    { name: 'uniliba-library' },
  ),
);
