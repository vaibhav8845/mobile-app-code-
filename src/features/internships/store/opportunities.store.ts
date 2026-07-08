import { create } from 'zustand';
import { Opportunity } from '../types/opportunity.types';
import { internOpportunitiesService } from '../services/api/opportunities.service';

interface InternOpportunitiesState {
  opportunities: Opportunity[];
  savedOpportunities: Opportunity[];
  recommendedOpportunities: Opportunity[];
  trendingOpportunities: Opportunity[];
  isLoading: boolean;
  error: string | null;
  pagination: { page: number; pageSize: number; total: number; totalPages: number };

  fetchOpportunities: (page?: number) => Promise<void>;
  searchOpportunities: (query: string, filters?: any) => Promise<void>;
  fetchSavedOpportunities: (page?: number) => Promise<void>;
  fetchRecommended: () => Promise<void>;
  fetchTrending: () => Promise<void>;
  saveOpportunity: (id: string) => Promise<void>;
  unsaveOpportunity: (id: string) => Promise<void>;
  clearError: () => void;
}

export const useInternOpportunitiesStore = create<InternOpportunitiesState>((set, get) => ({
  opportunities: [],
  savedOpportunities: [],
  recommendedOpportunities: [],
  trendingOpportunities: [],
  isLoading: false,
  error: null,
  pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },

  fetchOpportunities: async (page = 1) => {
    set({ isLoading: true, error: null });
    try {
      const response = await internOpportunitiesService.getOpportunities(page, 20);
      set({
        opportunities: response.data,
        pagination: { page: response.page, pageSize: response.pageSize, total: response.total, totalPages: response.totalPages },
        isLoading: false,
      });
    } catch (error: any) {
      set({ error: error?.message || 'Failed to fetch opportunities', isLoading: false });
    }
  },

  searchOpportunities: async (query, filters = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await internOpportunitiesService.searchOpportunities({ query, ...filters, page: 1, pageSize: 20 });
      set({
        opportunities: response.data,
        pagination: { page: response.page, pageSize: response.pageSize, total: response.total, totalPages: response.totalPages },
        isLoading: false,
      });
    } catch (error: any) {
      set({ error: error?.message || 'Search failed', isLoading: false });
    }
  },

  fetchSavedOpportunities: async (page = 1) => {
    set({ isLoading: true, error: null });
    try {
      const response = await internOpportunitiesService.getSavedOpportunities(page, 20);
      set({ savedOpportunities: response.data, isLoading: false });
    } catch (error: any) {
      set({ error: error?.message || 'Failed to fetch saved opportunities', isLoading: false });
    }
  },

  fetchRecommended: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await internOpportunitiesService.getRecommendedOpportunities(10);
      set({ recommendedOpportunities: response.data, isLoading: false });
    } catch (error: any) {
      set({ error: error?.message || 'Failed to fetch recommendations', isLoading: false });
    }
  },

  fetchTrending: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await internOpportunitiesService.getTrendingOpportunities(10);
      set({ trendingOpportunities: response.data, isLoading: false });
    } catch (error: any) {
      set({ error: error?.message || 'Failed to fetch trending', isLoading: false });
    }
  },

  saveOpportunity: async (id) => {
    try {
      await internOpportunitiesService.saveOpportunity(id);
      set((state) => ({
        opportunities: state.opportunities.map((opp) =>
          opp.id === id ? { ...opp, isSaved: true } : opp,
        ),
      }));
    } catch (error: any) {
      set({ error: error?.message || 'Failed to save opportunity' });
    }
  },

  unsaveOpportunity: async (id) => {
    try {
      await internOpportunitiesService.unsaveOpportunity(id);
      set((state) => ({
        opportunities: state.opportunities.map((opp) =>
          opp.id === id ? { ...opp, isSaved: false } : opp,
        ),
      }));
    } catch (error: any) {
      set({ error: error?.message || 'Failed to unsave opportunity' });
    }
  },

  clearError: () => set({ error: null }),
}));

export default useInternOpportunitiesStore;
