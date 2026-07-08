import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '../services/api';
import { ApiResume } from '../types';
import { useAppSelector } from '../store/hooks';

// Query keys for better organization and cache management
export const resumeKeys = {
  all: ['resumes'] as const,
  lists: () => [...resumeKeys.all, 'list'] as const,
  list: (filters?: any) => [...resumeKeys.lists(), filters] as const,
  details: () => [...resumeKeys.all, 'detail'] as const,
  detail: (id: string) => [...resumeKeys.details(), id] as const,
};

/**
 * Custom hook to fetch all resumes for the authenticated user
 * Uses React Query for caching, background updates, and error handling
 * @param enableFetch - Optional flag to control when to fetch resumes (default: true)
 */
export const useResumes = (enableFetch: boolean = true) => {
  const token = useAppSelector(state => state.auth.token);
  
  console.log('🔐 useResumes - Token check:', {
    hasToken: !!token,
    tokenLength: token?.length || 0,
    fullToken: token,
    enableFetch,
  });
  
  return useQuery<ApiResume[], Error>({
    queryKey: resumeKeys.lists(),
    queryFn: async () => {
      if (!token) {
        throw new Error('Authentication token is required');
      }
      return await apiService.getResumes(token);
    },
    enabled: !!token && enableFetch, // Only run query if token exists and fetch is enabled
    staleTime: 1000 * 60 * 5, // Consider data fresh for 5 minutes
    gcTime: 1000 * 60 * 30, // Keep data in cache for 30 minutes (previously cacheTime)
    retry: 2, // Retry failed requests twice
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
  });
};

/**
 * Custom hook to fetch a single resume by ID
 * @param resumeId - The ID of the resume to fetch
 */
export const useResume = (resumeId: string) => {
  const token = useAppSelector(state => state.auth.token);
  
  return useQuery<ApiResume, Error>({
    queryKey: resumeKeys.detail(resumeId),
    queryFn: async () => {
      if (!token) {
        throw new Error('Authentication token is required');
      }
      return await apiService.getResumeById(resumeId, token);
    },
    enabled: !!token && !!resumeId,
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Custom hook to delete a resume
 * Automatically invalidates and refetches the resumes list on success
 */
export const useDeleteResume = () => {
  const token = useAppSelector(state => state.auth.token);
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (resumeId: string) => {
      if (!token) {
        throw new Error('Authentication token is required');
      }
      await apiService.deleteResume(resumeId, token);
    },
    onSuccess: () => {
      // Invalidate and refetch resumes list
      queryClient.invalidateQueries({ queryKey: resumeKeys.lists() });
    },
  });
};

/**
 * Custom hook to create a new resume
 * Automatically invalidates and refetches the resumes list on success
 */
export const useCreateResume = () => {
  const token = useAppSelector(state => state.auth.token);
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (payload: any) => {
      if (!token) {
        throw new Error('Authentication token is required');
      }
      return await apiService.createResume(payload, token);
    },
    onSuccess: () => {
      // Invalidate and refetch resumes list
      queryClient.invalidateQueries({ queryKey: resumeKeys.lists() });
    },
  });
};

/**
 * Custom hook to update an existing resume
 * Automatically invalidates and refetches the resumes list on success
 */
export const useUpdateResume = () => {
  const token = useAppSelector(state => state.auth.token);
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (payload: { id: string; data: Partial<ApiResume> }) => {
      if (!token) {
        throw new Error('Authentication token is required');
      }
      return await apiService.updateResume(payload.id, payload.data, token);
    },
    onSuccess: (data, variables) => {
      // Invalidate lists
      queryClient.invalidateQueries({ queryKey: resumeKeys.lists() });
      // Invalidate the specific resume detail
      queryClient.invalidateQueries({ queryKey: resumeKeys.detail(variables.id) });
    },
  });
};

/**
 * Custom hook to download/export a resume
 */
export const useDownloadResume = () => {
  const token = useAppSelector(state => state.auth.token);
  
  return useMutation({
    mutationFn: async (resumeId: string) => {
      if (!token) {
        throw new Error('Authentication token is required');
      }
      // You'll need to implement the download endpoint
      // This might return a PDF blob or URL
      return await apiService.downloadResume(resumeId, token);
    },
  });
};
