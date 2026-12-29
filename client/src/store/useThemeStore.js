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

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  const initial = saved === 'dark' ? 'dark' : 'light';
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
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, resolved);
    }
    applyThemeClass(resolved);
    set({ theme: resolved });
  },
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      }
      applyThemeClass(next);
      return { theme: next };
    }),
}));

export default useThemeStore;
