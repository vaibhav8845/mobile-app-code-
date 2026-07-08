import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import axiosRetry from 'axios-retry';
import { INTERN_APP_CONFIG } from '../../constants/app.constants';
import { INTERN_API_BASE_URL } from '../../constants/api.constants';
import { internTokenService } from './token.service';
import { ApiError, ErrorCode } from '../../types/api.types';

export const internApiClient: AxiosInstance = axios.create({
  baseURL: INTERN_API_BASE_URL,
  timeout: INTERN_APP_CONFIG.API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Client-Version': INTERN_APP_CONFIG.APP_VERSION,
    'X-Client-Platform': 'mobile',
  },
});

axiosRetry(internApiClient, {
  retries: INTERN_APP_CONFIG.API_RETRY_ATTEMPTS,
  retryDelay: (retryCount) => retryCount * INTERN_APP_CONFIG.API_RETRY_DELAY,
  retryCondition: (error: AxiosError<any>) => {
    if (!error.response) return true;
    return (
      error.response.status >= 500 ||
      error.response.status === 408 ||
      error.response.status === 429
    );
  },
});

internApiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await internTokenService.getUsableAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      } else if (config.headers.Authorization) {
        delete config.headers.Authorization;
      }
    } catch (error) {
      console.warn('[InternAPI] Failed to retrieve access token', error);
    }
    return config;
  },
  (error) => Promise.reject(error),
);

internApiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<any>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const newToken = await internTokenService.refreshAccessToken();
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return internApiClient(originalRequest);
        }
      } catch (refreshError) {
        await internTokenService.clearTokens();
      }
    }

    const apiError = transformInternAxiosError(error);
    return Promise.reject(apiError);
  },
);

export function transformInternAxiosError(error: AxiosError<any>): ApiError {
  const response = error.response;
  if (!response) {
    return {
      code: ErrorCode.NETWORK_ERROR,
      message: error.message || 'Network request failed',
      statusCode: 0,
      timestamp: new Date().toISOString(),
    };
  }
  const data = response.data;
  const statusCode = response.status;
  const details = extractErrorDetails(data);
  const message = extractErrorMessage(data, error.message);

  if (data?.error) {
    return {
      code: data.error.code || getErrorCodeFromStatus(statusCode),
      message,
      statusCode,
      timestamp: new Date().toISOString(),
      details,
    };
  }
  return {
    code: getErrorCodeFromStatus(statusCode),
    message,
    statusCode,
    timestamp: new Date().toISOString(),
    path: response.config?.url,
    details,
  };
}

function extractErrorDetails(data: any): Record<string, any> | undefined {
  if (!data || typeof data !== 'object') return undefined;
  if (data.error?.details && typeof data.error.details === 'object') {
    return data.error.details;
  }
  if (data.errors && typeof data.errors === 'object' && !Array.isArray(data.errors)) {
    return data.errors;
  }
  return undefined;
}

function extractErrorMessage(data: any, fallback?: string): string {
  const detailedMessage =
    firstErrorMessage(data?.error?.details) ??
    firstErrorMessage(data?.errors);

  if (detailedMessage) return detailedMessage;
  if (typeof data?.error?.message === 'string' && data.error.message.trim()) return data.error.message;
  if (typeof data?.message === 'string' && data.message.trim()) return data.message;
  return fallback || 'An error occurred';
}

function firstErrorMessage(input: any): string | null {
  if (!input) return null;

  if (typeof input === 'string') {
    return input.trim() || null;
  }

  if (Array.isArray(input)) {
    for (const item of input) {
      const nested = firstErrorMessage(item);
      if (nested) return nested;
    }
    return null;
  }

  if (typeof input === 'object') {
    for (const value of Object.values(input)) {
      const nested = firstErrorMessage(value);
      if (nested) return nested;
    }
  }

  return null;
}

function getErrorCodeFromStatus(status: number): ErrorCode {
  switch (status) {
    case 400: return ErrorCode.INVALID_REQUEST;
    case 401: return ErrorCode.UNAUTHORIZED;
    case 403: return ErrorCode.FORBIDDEN;
    case 404: return ErrorCode.NOT_FOUND;
    case 409: return ErrorCode.CONFLICT;
    case 422: return ErrorCode.VALIDATION_ERROR;
    case 429: return ErrorCode.TOO_MANY_REQUESTS;
    case 503: return ErrorCode.SERVICE_UNAVAILABLE;
    default:  return ErrorCode.INTERNAL_SERVER_ERROR;
  }
}

export default internApiClient;
