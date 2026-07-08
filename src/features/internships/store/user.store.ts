import { create } from 'zustand';
import { InternCandidateProfile } from '../types/auth.types';
import { internUserService } from '../services/api/user.service';

interface InternUserState {
  profile: InternCandidateProfile | null;
  isLoading: boolean;
  error: string | null;

  fetchProfile: () => Promise<void>;
  updateProfile: (data: Partial<InternCandidateProfile>) => Promise<void>;
  updateProfileImage: (imageUrl: string) => Promise<void>;
  setProfile: (profile: InternCandidateProfile | null) => void;
  clearError: () => void;
}

export const useInternUserStore = create<InternUserState>((set) => ({
  profile: null,
  isLoading: false,
  error: null,

  fetchProfile: async () => {
    set({ isLoading: true, error: null });
    try {
      const profile = await internUserService.getProfile();
      set({ profile, isLoading: false });
    } catch (error: any) {
      set({ error: error?.message || 'Failed to fetch profile', isLoading: false });
    }
  },

  updateProfile: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const profile = await internUserService.updateProfile(data);
      set({ profile, isLoading: false });
    } catch (error: any) {
      set({ error: error?.message || 'Failed to update profile', isLoading: false });
      throw error;
    }
  },

  updateProfileImage: async (imageUrl) => {
    set({ isLoading: true, error: null });
    try {
      const profile = await internUserService.updateProfileImage(imageUrl);
      set({ profile, isLoading: false });
    } catch (error: any) {
      set({ error: error?.message || 'Failed to update profile image', isLoading: false });
      throw error;
    }
  },

  setProfile: (profile) => set({ profile }),
  clearError: () => set({ error: null }),
}));

export default useInternUserStore;
