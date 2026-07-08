import {useMutation, useQuery} from '@tanstack/react-query';
import {apiService, BuilderLoginRequest} from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useAppSelector} from '../store/hooks';
import Toast from 'react-native-toast-message';
import CryptoJS from 'crypto-js';

// Storage keys
const BUILDER_USER_DATA_KEY = 'builder_user_data';
const BUILDER_AUTH_STATUS_KEY = 'builder_auth_status';

/**
 * Hash user data using SHA-256 (matching web implementation)
 * This replicates the web's password hashing mechanism
 */
export const hashUserData = async (data: string): Promise<string> => {
  try {
    // Use CryptoJS for SHA-256 hashing
    const hash = CryptoJS.SHA256(data);
    const hashHex = hash.toString(CryptoJS.enc.Hex);
    return hashHex;
  } catch (error) {
    throw new Error('Failed to hash password');
  }
};

/**
 * Store user data for builder authentication
 */
export const storeBuilderUserData = async (userData: {
  user_email: string;
  user_name: string;
}) => {
  try {
    await AsyncStorage.setItem(BUILDER_USER_DATA_KEY, JSON.stringify(userData));
  } catch (error) {
  }
};

/**
 * Get stored user data for builder authentication
 */
export const getBuilderUserData = async (): Promise<{
  user_email: string;
  user_name: string;
} | null> => {
  try {
    const data = await AsyncStorage.getItem(BUILDER_USER_DATA_KEY);
    if (data) {
      return JSON.parse(data);
    }
    return null;
  } catch (error) {
    return null;
  }
};

/**
 * Clear builder authentication data
 */
export const clearBuilderAuthData = async () => {
  try {
    await AsyncStorage.multiRemove([BUILDER_USER_DATA_KEY, BUILDER_AUTH_STATUS_KEY]);
  } catch (error) {
  }
};

/**
 * Custom hook to perform builder login
 * This should be called when user navigates to resume section
 */
export const useBuilderLogin = () => {
  return useMutation({
    mutationFn: async (data: BuilderLoginRequest) => {
      return await apiService.builderLogin(data);
    },
    onSuccess: async (response) => {
      
      // Mark as authenticated in storage
      await AsyncStorage.setItem(BUILDER_AUTH_STATUS_KEY, 'authenticated');
      
      Toast.show({
        type: 'success',
        text1: 'Builder Authentication Successful',
        text2: `Welcome, ${response.user.name}!`,
      });
    },
    onError: (error: any) => {
      
      
    },
  });
};

/**
 * Custom hook to logout from builder
 */
export const useBuilderLogout = () => {
  return useMutation({
    mutationFn: async () => {
      return await apiService.builderLogout();
    },
    onSuccess: async () => {
      await clearBuilderAuthData();
    },
    onError: async (error: any) => {
      // Clear local data even if API call fails
      await clearBuilderAuthData();
    },
  });
};

/**
 * Custom hook to check builder session
 */
export const useBuilderSession = (enabled: boolean = true) => {
  return useQuery({
    queryKey: ['builderSession'],
    queryFn: async () => {
      return await apiService.builderCheckSession();
    },
    enabled,
    retry: false, // Don't retry on failure
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Main hook to handle builder authentication flow
 * This replicates the web's authentication logic for the resume section
 */
export const useBuilderAuthentication = () => {
  const mainAuthUser = useAppSelector(state => state.auth.user);
  const builderLoginMutation = useBuilderLogin();

  /**
   * Authenticate user with builder API
   * Uses the same password hashing mechanism as web
   */
  const authenticateWithBuilder = async () => {
    try {

      // Get user data from main auth
      if (!mainAuthUser || !mainAuthUser.email) {
        throw new Error('User not authenticated in main app');
      }

      // Fetch user data from main API (matching web's fetchAllUsersData)
      let userRole = 'user';
      try {
        const response = await fetch('https://www.interviewaxis.com/api/v1/user-data', {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (response.ok) {
          const data = await response.json();
          
          // Find matching user
          const usersArray = Array.isArray(data.data) ? data.data : [];
          const matchedUser = usersArray.find((u: any) => u.id === mainAuthUser.id);
          
          if (matchedUser) {
          }
        }
      } catch (error) {
      }

      // Check session status (matching web's checkSessionStatus)
      try {
        const sessionResponse = await fetch('https://www.interviewaxis.com/api/v1/check-session', {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (sessionResponse.ok) {
          const sessionData = await sessionResponse.json();
          
          if (sessionData.logged_in && sessionData.user) {
            userRole = sessionData.user.role || 'user';
          }
        }
      } catch (error) {
      }

      // Prepare user data object (EXACTLY matching web's localStorage structure)
      const userData = {
        user_id: mainAuthUser.id,
        user_name: mainAuthUser.name,
        user_role: userRole,
        user_email: mainAuthUser.email,
      };

      // Store user data for future use
      await storeBuilderUserData({
        user_email: mainAuthUser.email,
        user_name: mainAuthUser.name,
      });

      // Hash the ENTIRE user_data JSON string (matching web implementation)
      // Web does: hashUserData(localStorage.getItem('user_data'))
      const userDataString = JSON.stringify(userData);
      const hashedPassword = await hashUserData(userDataString);

      // Try to logout first (to clear any existing session)
      try {
        await apiService.builderLogout();
      } catch {
      }

      // Perform builder login
      const loginData: BuilderLoginRequest = {
        identifier: mainAuthUser.email,
        password: hashedPassword,
      };

      const result = await builderLoginMutation.mutateAsync(loginData);
      
      return result;
    } catch (error: any) {
      throw error;
    }
  };

  return {
    authenticateWithBuilder,
    isAuthenticating: builderLoginMutation.isPending,
    isAuthenticated: builderLoginMutation.isSuccess,
    error: builderLoginMutation.error,
  };
};
