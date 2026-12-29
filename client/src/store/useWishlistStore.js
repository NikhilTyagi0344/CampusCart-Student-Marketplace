import { create } from 'zustand';
import api from '../services/api';
import useAuthStore from './useAuthStore';

/**
 * Zustand wishlist store supporting instant optimistic heart state and price-drop badges.
 */
const useWishlistStore = create((set, get) => ({
  items: [],
  wishlistedIds: [],
  loading: false,

  fetchWishlist: async () => {
    set({ loading: true });
    try {
      const { data } = await api.get('/wishlist');
      const items = data.items || [];
      set({
        items,
        wishlistedIds: items.map((i) => i.product?._id).filter(Boolean),
        loading: false,
      });
      useAuthStore.getState().setBadgeCount('wishlistCount', items.length);
    } catch {
      set({ loading: false });
    }
  },

  toggleWishlist: async (productId) => {
    const { data } = await api.post('/wishlist/toggle', { productId });
    set({ wishlistedIds: data.productIds || [] });
    useAuthStore.getState().setBadgeCount('wishlistCount', data.count || 0);
    // Refresh full list lazily if items were already loaded
    if (get().items.length > 0) {
      get().fetchWishlist();
    }
    return data;
  },

  removeFromWishlist: async (productId) => {
    const { data } = await api.delete(`/wishlist/${productId}`);
    set((state) => ({
      items: state.items.filter((i) => i.product?._id !== productId),
      wishlistedIds: state.wishlistedIds.filter((id) => id !== productId),
    }));
    useAuthStore.getState().setBadgeCount('wishlistCount', data.count || 0);
  },

  resetLocalWishlist: () => set({ items: [], wishlistedIds: [] }),
}));

export default useWishlistStore;
