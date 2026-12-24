import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * User settings beyond theme: reading preferences, low-data mode.
 * Persisted to localStorage under 'uniliba-settings'.
 */
export const useSettingsStore = create(
  persist(
    (set) => ({
      fontFamily: 'serif', // 'serif' | 'sans'
      fontSize: 'md', // 'sm' | 'md' | 'lg'
      lineSpacing: 'normal', // 'compact' | 'normal' | 'wide'
      lowDataMode: false,
      set: (patch) => set(patch),
    }),
    { name: 'uniliba-settings' },
  ),
);
