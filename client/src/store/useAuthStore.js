import { create } from 'zustand';
import api, { ensureCsrfToken, registerUnauthorizedHandler } from '../services/api';
import { disconnectSocket } from '../services/socket';

/**
 * Zustand authentication & session store.
 * Synchronizes HTTP-only JWT cookie state, navbar badges, and session expiry cleanup.
 */
const useAuthStore = create((set, get) => {
  // Automatically clear stale local session if API returns 401 on protected actions
  registerUnauthorizedHandler(() => {
    disconnectSocket();
    set({
      user: null,
      isAuthenticated: false,
      badges: { cartCount: 0, wishlistCount: 0, unreadNotifications: 0, unreadMessages: 0 },
    });
  });

  return {
    user: null,
    isAuthenticated: false,
    isInitialized: false,
    isLoading: false,
    badges: {
      cartCount: 0,
      wishlistCount: 0,
      unreadNotifications: 0,
      unreadMessages: 0,
    },

    initAuth: async () => {
      if (get().isLoading || get().isInitialized) return;
      set({ isLoading: true });
      try {
        await ensureCsrfToken().catch(() => {});
        const { data } = await api.get('/auth/session');
        set({
          user: data.user || null,
          isAuthenticated: Boolean(data.authenticated && data.user),
          badges: data.badges || get().badges,
          isInitialized: true,
          isLoading: false,
        });
      } catch {
        set({
          user: null,
          isAuthenticated: false,
          isInitialized: true,
          isLoading: false,
        });
      }
    },

    refreshMe: async () => {
      try {
        const { data } = await api.get('/auth/me');
        set({
          user: data.user,
          isAuthenticated: Boolean(data.user),
          badges: data.badges || get().badges,
        });
      } catch {
        // Silent fallback
      }
    },

    registerStudent: async (payload) => {
      const { data } = await api.post('/auth/register', payload);
      set({
        user: data.user,
        isAuthenticated: true,
        isInitialized: true,
        badges: data.badges || get().badges,
      });
      return data;
    },

    loginStudent: async (payload) => {
      const { data } = await api.post('/auth/login', payload);
      set({
        user: data.user,
        isAuthenticated: true,
        isInitialized: true,
        badges: data.badges || get().badges,
      });
      return data;
    },

    loginAdmin: async (payload) => {
      const { data } = await api.post('/auth/admin-login', payload);
      set({
        user: data.user,
        isAuthenticated: true,
        isInitialized: true,
        badges: data.badges || get().badges,
      });
      return data;
    },

    logout: async () => {
      try {
        await api.post('/auth/logout');
      } finally {
        disconnectSocket();
        set({
          user: null,
          isAuthenticated: false,
          badges: { cartCount: 0, wishlistCount: 0, unreadNotifications: 0, unreadMessages: 0 },
        });
      }
    },

    updateUser: (updatedUser) => set({ user: updatedUser }),

    setBadgeCount: (key, count) =>
      set((state) => ({
        badges: { ...state.badges, [key]: Math.max(0, count) },
      })),

    incrementBadgeCount: (key, delta = 1) =>
      set((state) => ({
        badges: { ...state.badges, [key]: Math.max(0, (state.badges[key] || 0) + delta) },
      })),
  };
});

export default useAuthStore;
