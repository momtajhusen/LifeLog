import { create } from 'zustand';
import * as authApi from '@/api/auth';
import { clearTokens, getAccessToken, getRefreshToken } from '@/api/secureTokens';
import type { User } from '@/types/api';

type AuthState = {
  hydrated: boolean;
  user: User | null;
  isAuthenticated: boolean;
  hydrate: () => Promise<void>;
  setSession: (user: User) => void;
  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  hydrated: false,
  user: null,
  isAuthenticated: false,

  hydrate: async () => {
    try {
      const token = await getAccessToken();
      if (!token) {
        set({ hydrated: true, user: null, isAuthenticated: false });
        return;
      }
      const { user } = await authApi.fetchMe();
      set({ hydrated: true, user, isAuthenticated: true });
    } catch {
      await clearTokens();
      set({ hydrated: true, user: null, isAuthenticated: false });
    }
  },

  setSession: (user) => set({ user, isAuthenticated: true, hydrated: true }),

  logout: async () => {
    const refresh = await getRefreshToken();
    if (refresh) {
      try {
        await authApi.logout(refresh);
      } catch {
        await clearTokens();
      }
    } else {
      await clearTokens();
    }
    set({ user: null, isAuthenticated: false });
  },
}));
