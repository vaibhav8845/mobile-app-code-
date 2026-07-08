import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export enum InternThemeMode {
  LIGHT = 'light',
  DARK = 'dark',
  AUTO = 'auto',
}

interface InternToast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
}

interface InternUIState {
  themeMode: InternThemeMode;
  setThemeMode: (mode: InternThemeMode) => void;

  toasts: InternToast[];
  addToast: (
    message: string,
    type: 'success' | 'error' | 'info' | 'warning',
    duration?: number,
  ) => void;
  removeToast: (id: string) => void;

  isAppLoading: boolean;
  setAppLoading: (loading: boolean) => void;

  navigationHistory: string[];
  pushNavigation: (screen: string) => void;
  popNavigation: () => void;
}

export const useInternUIStore = create<InternUIState>()(
  persist(
    (set) => ({
      themeMode: InternThemeMode.AUTO,
      setThemeMode: (mode) => set({ themeMode: mode }),

      toasts: [],
      addToast: (message, type, duration = 5000) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        set((state) => ({
          toasts: [
            ...state.toasts,
            {
              id,
              message,
              type,
              duration,
            },
          ],
        }));
      },
      removeToast: (id) =>
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

      isAppLoading: false,
      setAppLoading: (loading) => set({ isAppLoading: loading }),

      navigationHistory: [],
      pushNavigation: (screen) =>
        set((state) => ({ navigationHistory: [...state.navigationHistory, screen] })),
      popNavigation: () =>
        set((state) => ({ navigationHistory: state.navigationHistory.slice(0, -1) })),
    }),
    {
      name: 'ia_intern_ui_store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ themeMode: state.themeMode }),
    },
  ),
);

export default useInternUIStore;
