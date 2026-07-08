import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useInternAuthStore } from '../store/auth.store';
import { ApiError } from '../types/api.types';

export function useInternAuthenticatedQuery<T>(
  queryKey: string[],
  queryFn: () => Promise<T>,
  options = {},
) {
  return useQuery({
    queryKey,
    queryFn,
    retry: 2,
    staleTime: 5 * 60 * 1000,
    ...options,
  });
}

export function useInternSession() {
  const user = useInternAuthStore((state) => state.user);
  const isAuthenticated = useInternAuthStore((state) => state.isAuthenticated);
  const logout = useInternAuthStore((state) => state.logout);
  return { user, isAuthenticated, logout };
}

export function useInternHandleError() {
  const [error, setError] = useState<ApiError | null>(null);

  const handleError = (err: any) => {
    const apiError: ApiError = {
      code: err?.code || 'UNKNOWN_ERROR',
      message: err?.message || 'An error occurred',
      statusCode: err?.statusCode || 500,
      timestamp: new Date().toISOString(),
    };
    setError(apiError);
  };

  const clearError = () => setError(null);
  return { error, handleError, clearError };
}
