import { create } from 'zustand';
import api from '../services/api';
import useAuthStore from './useAuthStore';

/**
 * Zustand notification store synchronized with real-time Socket.IO events.
 */
const useNotificationStore = create((set) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,

  fetchNotifications: async () => {
    set({ loading: true });
    try {
      const { data } = await api.get('/notifications');
      set({
        notifications: data.notifications || [],
        unreadCount: data.unreadCount || 0,
        loading: false,
      });
      useAuthStore.getState().setBadgeCount('unreadNotifications', data.unreadCount || 0);
    } catch {
      set({ loading: false });
    }
  },

  markRead: async (id) => {
    const { data } = await api.patch(`/notifications/${id}/read`);
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n._id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
      ),
      unreadCount: data.unreadCount ?? Math.max(0, state.unreadCount - 1),
    }));
    useAuthStore.getState().setBadgeCount('unreadNotifications', data.unreadCount || 0);
  },

  markAllRead: async () => {
    await api.patch('/notifications/read-all');
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    }));
    useAuthStore.getState().setBadgeCount('unreadNotifications', 0);
  },

  deleteNotification: async (id) => {
    const { data } = await api.delete(`/notifications/${id}`);
    set((state) => ({
      notifications: state.notifications.filter((n) => n._id !== id),
      unreadCount: data.unreadCount ?? state.unreadCount,
    }));
    useAuthStore.getState().setBadgeCount('unreadNotifications', data.unreadCount || 0);
  },

  pushIncomingNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    }));
    useAuthStore.getState().incrementBadgeCount('unreadNotifications', 1);
  },

  resetLocalNotifications: () => set({ notifications: [], unreadCount: 0 }),
}));

export default useNotificationStore;
