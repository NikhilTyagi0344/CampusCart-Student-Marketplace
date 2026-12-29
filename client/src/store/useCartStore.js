import { create } from 'zustand';
import api from '../services/api';
import useAuthStore from './useAuthStore';

const INITIAL_SUMMARY = {
  activeCount: 0,
  savedCount: 0,
  subtotalOriginal: 0,
  subtotalSelling: 0,
  totalSavings: 0,
};

/**
 * Zustand shopping cart store keeping active items, Save-for-Later items,
 * and server-verified pricing synchronized with the navbar counter.
 */
const useCartStore = create((set) => ({
  items: [],
  summary: INITIAL_SUMMARY,
  loading: false,

  fetchCart: async () => {
    set({ loading: true });
    try {
      const { data } = await api.get('/cart');
      set({ items: data.items || [], summary: data.summary || INITIAL_SUMMARY, loading: false });
      useAuthStore.getState().setBadgeCount('cartCount', data.summary?.activeCount || 0);
    } catch {
      set({ loading: false });
    }
  },

  addToCart: async (productId, savedForLater = false) => {
    const { data } = await api.post('/cart/items', { productId, savedForLater });
    set({ items: data.items || [], summary: data.summary || INITIAL_SUMMARY });
    useAuthStore.getState().setBadgeCount('cartCount', data.summary?.activeCount || 0);
    return data;
  },

  toggleSaveForLater: async (productId, savedForLater) => {
    const { data } = await api.patch(`/cart/items/${productId}`, { savedForLater });
    set({ items: data.items || [], summary: data.summary || INITIAL_SUMMARY });
    useAuthStore.getState().setBadgeCount('cartCount', data.summary?.activeCount || 0);
    return data;
  },

  removeFromCart: async (productId) => {
    const { data } = await api.delete(`/cart/items/${productId}`);
    set({ items: data.items || [], summary: data.summary || INITIAL_SUMMARY });
    useAuthStore.getState().setBadgeCount('cartCount', data.summary?.activeCount || 0);
    return data;
  },

  clearCart: async () => {
    const { data } = await api.delete('/cart');
    set({ items: data.items || [], summary: data.summary || INITIAL_SUMMARY });
    useAuthStore.getState().setBadgeCount('cartCount', data.summary?.activeCount || 0);
  },

  resetLocalCart: () => set({ items: [], summary: INITIAL_SUMMARY }),
}));

export default useCartStore;
