import { create } from 'zustand';

const THEME_STORAGE_KEY = 'campuscart_theme';

function applyThemeClass(theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

function readSavedTheme() {
  if (typeof window === 'undefined') return 'light';
  try {
    const storage = window.localStorage;
    if (storage && typeof storage.getItem === 'function') {
      return storage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    }
  } catch {
    // Ignore storage access restrictions
  }
  return 'light';
}

function writeSavedTheme(value) {
  if (typeof window === 'undefined') return;
  try {
    const storage = window.localStorage;
    if (storage && typeof storage.setItem === 'function') {
      storage.setItem(THEME_STORAGE_KEY, value);
    }
  } catch {
    // Ignore storage access restrictions
  }
}

function getInitialTheme() {
  const initial = readSavedTheme();
  applyThemeClass(initial);
  return initial;
}

/**
 * Zustand store controlling Light / Dark UI theme persistence across sessions.
 */
const useThemeStore = create((set) => ({
  theme: getInitialTheme(),
  setTheme: (nextTheme) => {
    const resolved = nextTheme === 'dark' ? 'dark' : 'light';
    writeSavedTheme(resolved);
    applyThemeClass(resolved);
    set({ theme: resolved });
  },
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      writeSavedTheme(next);
      applyThemeClass(next);
      return { theme: next };
    }),
}));

export default useThemeStore;
