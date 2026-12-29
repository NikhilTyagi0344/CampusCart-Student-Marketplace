import { beforeEach, describe, expect, it } from 'vitest';
import useThemeStore from '../store/useThemeStore';
import useAuthStore from '../store/useAuthStore';

describe('Zustand Theme & Auth Stores', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('toggles dark and light theme and persists choice in localStorage', () => {
    useThemeStore.getState().setTheme('light');
    expect(useThemeStore.getState().theme).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('campuscart_theme')).toBe('dark');
  });

  it('updates navbar badge counts safely without dropping below zero', () => {
    useAuthStore.getState().setBadgeCount('cartCount', 3);
    expect(useAuthStore.getState().badges.cartCount).toBe(3);

    useAuthStore.getState().incrementBadgeCount('unreadNotifications', 2);
    expect(useAuthStore.getState().badges.unreadNotifications).toBe(2);

    useAuthStore.getState().setBadgeCount('cartCount', -5);
    expect(useAuthStore.getState().badges.cartCount).toBe(0);
  });
});
