import {useEffect} from 'react';
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {GoogleSignin} from '@react-native-google-signin/google-signin';
import {apiService, RegisterRequest, LoginRequest, GoogleLoginRequest, LinkedInLoginRequest, AppleLoginRequest} from '../services/api';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {loginSuccess, logout, setLoading, updateUser} from '../store/authSlice';
import {extractErrorMessage} from '../utils/errorHandler';
import Toast from 'react-native-toast-message';

export const useRegister = (navigation?: any, onSuccessCallback?: () => void) => {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: RegisterRequest) => apiService.register(data),
    onMutate: () => {
      dispatch(setLoading(true));
    },
    onSuccess: (response) => {
      dispatch(setLoading(false));
      
      // Check for successful registration (user created)
      if (response.success && response.data?.user) {
        // Show success message first
        Toast.show({
          type: 'success',
          text1: 'Registration Successful',
          text2: response.message || 'Please login with your credentials',
        });
        
        // Reset form and navigate to login screen after a short delay
        setTimeout(() => {
          // Reset form values
          if (onSuccessCallback) {
            onSuccessCallback();
          }
          if (navigation) {
            navigation.navigate('Login');
          }
        }, 1500);
        
        queryClient.invalidateQueries({queryKey: ['profile']});
      }
    },
    onError: (error: any) => {
      dispatch(setLoading(false));
      
      const errorMessage = extractErrorMessage(error, 'Please try again');
      
      Toast.show({
        type: 'error',
        text1: 'Registration Failed',
        text2: errorMessage,
      });
    },
  });
};

export const useLogin = () => {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LoginRequest & {plainPassword?: string}) => apiService.login(data),
    onMutate: () => {
      dispatch(setLoading(true));
    },
    onSuccess: (response, variables) => {
      if (response.success && response.data?.user && response.data?.token) {
        dispatch(loginSuccess({
          user: response.data.user,
          token: response.data.token,
          password: variables.plainPassword, // Store the plain password for builder auth
        }));
        Toast.show({
          type: 'success',
          text1: 'Login Successful',
          text2: `Welcome back, ${response.data.user.name}!`,
        });
        queryClient.invalidateQueries({queryKey: ['profile']});
      }
    },
    onError: (error: any) => {
      dispatch(setLoading(false));
      
      const errorMessage = extractErrorMessage(error, 'Please check your credentials');
      
      Toast.show({
        type: 'error',
        text1: 'Login Failed',
        text2: errorMessage,
      });
    },
  });
};

export const useGoogleLogin = () => {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: GoogleLoginRequest) => apiService.googleLogin(data),
    onMutate: () => {
      dispatch(setLoading(true));
    },
    onSuccess: (response) => {
      if (response.success && response.data?.user && response.data?.token) {
        dispatch(loginSuccess({
          user: response.data.user,
          token: response.data.token,
        }));
        Toast.show({
          type: 'success',
          text1: 'Login Successful',
          text2: `Welcome, ${response.data.user.name}!`,
        });
        queryClient.invalidateQueries({queryKey: ['profile']});
      }
    },
    onError: (error: any) => {
      dispatch(setLoading(false));
      
      const errorMessage = extractErrorMessage(error, 'Google login failed');
      
      Toast.show({
        type: 'error',
        text1: 'Google Login Failed',
        text2: errorMessage,
      });
    },
  });
};

export const useLinkedInLogin = () => {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LinkedInLoginRequest) => apiService.linkedinLogin(data),
    onMutate: () => {
      dispatch(setLoading(true));
    },
    onSuccess: (response) => {
      if (response.success && response.data?.user && response.data?.token) {
        dispatch(loginSuccess({
          user: response.data.user,
          token: response.data.token,
        }));
        Toast.show({
          type: 'success',
          text1: 'Login Successful',
          text2: `Welcome, ${response.data.user.name}!`,
        });
        queryClient.invalidateQueries({queryKey: ['profile']});
      }
    },
    onError: (error: any) => {
      dispatch(setLoading(false));
      
      const errorMessage = extractErrorMessage(error, 'LinkedIn login failed');
      
      Toast.show({
        type: 'error',
        text1: 'LinkedIn Login Failed',
        text2: errorMessage,
      });
    },
  });
};

export const useAppleLogin = () => {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: AppleLoginRequest) => apiService.appleLogin(data),
    onMutate: () => {
      dispatch(setLoading(true));
    },
    onSuccess: (response) => {
      if (response.success && response.data?.user && response.data?.token) {
        dispatch(loginSuccess({
          user: response.data.user,
          token: response.data.token,
        }));
        Toast.show({
          type: 'success',
          text1: 'Login Successful',
          text2: `Welcome, ${response.data.user.name}!`,
        });
        queryClient.invalidateQueries({queryKey: ['profile']});
      }
    },
    onError: (error: any) => {
      dispatch(setLoading(false));
      
      const errorMessage = extractErrorMessage(error, 'Apple login failed');
      
      Toast.show({
        type: 'error',
        text1: 'Apple Login Failed',
        text2: errorMessage,
      });
    },
  });
};

export const useLogout = () => {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const {token} = useAppSelector((state) => state.auth);

  return useMutation({
    mutationFn: async () => {
      // Immediately clear local state for instant logout UX
      dispatch(logout());
      queryClient.clear();
      GoogleSignin.revokeAccess().catch(() => {});
      GoogleSignin.signOut().catch(() => {});
      
      // Then try to notify server in background (don't wait for it)
      if (token) {
        // Fire and forget - don't await
        apiService.logout(token).catch((error) => {
        });
      }
      
      return Promise.resolve();
    },
    onSuccess: () => {
      Toast.show({
        type: 'success',
        text1: 'Logged Out',
        text2: 'See you next time!',
      });
    },
    onError: (error: any) => {
      // State is already cleared in mutationFn, just show toast
      Toast.show({
        type: 'info',
        text1: 'Logged Out',
        text2: 'You have been logged out',
      });
    },
  });
};

export const useProfile = () => {
  const {token, isAuthenticated} = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();

  const query = useQuery({
    queryKey: ['profile'],
    queryFn: () => {
      if (!token) throw new Error('No token available');
      return apiService.getUserProfile(token);
    },
    enabled: isAuthenticated && !!token,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes (renamed from cacheTime)
  });

  useEffect(() => {
    if (!query.data?.data || query.isLoading) {
      return;
    }

    const userData = query.data.data;
    dispatch(updateUser({
      id: Number(userData.id),
      name: userData.name,
      email: userData.email,
      role: userData.role,
      credits: userData.credits,
      free_interview_limit: userData.free_interview_limit ?? 0,
      is_profile_updated: userData.is_profile_updated,
      first_login: userData.first_login ?? 0,
      resume_builder_access: userData.resume_builder_access ?? 0,
      resume_builder: userData.resume_builder ?? 0,
      resume_modifier: userData.resume_modifier ?? 0,
      resume_transform: userData.resume_transform ?? 0,
      quiz_game: userData.quiz_game ?? 0,
      default_interview: userData.default_interview ?? 0,
      custom_interview: userData.custom_interview ?? 0,
    }));
  }, [dispatch, query.data, query.isLoading]);

  useEffect(() => {
    if (!query.error) {
      return;
    }

    if ('status' in query.error && (query.error as any).status === 401) {
      dispatch(logout());
      Toast.show({
        type: 'error',
        text1: 'Session Expired',
        text2: 'Please login again',
      });
    }
  }, [dispatch, query.error]);

  return query;
};
export const useForgotPassword = (navigation?: any) => {
  return useMutation({
    mutationFn: (email: string) => apiService.forgotPassword(email),
    onSuccess: (response, email) => {
      Toast.show({
        type: 'success',
        text1: 'OTP Sent',
        text2: response.message || 'Please check your email for the OTP',
      });
      
      // Navigate to OTP verification screen
      if (navigation) {
        setTimeout(() => {
          navigation.navigate('VerifyOTP', { email });
        }, 1500);
      }
    },
    onError: (error: any) => {
      const errorMessage = extractErrorMessage(error, 'Failed to send OTP');
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: errorMessage,
      });
    },
  });
};

export const useVerifyOTP = (navigation?: any) => {
  return useMutation({
    mutationFn: ({email, otp}: {email: string; otp: string}) => 
      apiService.verifyOTP(email, otp),
    onSuccess: (response, variables) => {
      Toast.show({
        type: 'success',
        text1: 'OTP Verified',
        text2: response.message || 'OTP verified successfully',
      });
      
      // Navigate to reset password screen
      if (navigation) {
        setTimeout(() => {
          navigation.navigate('ResetPassword', { 
            email: variables.email, 
            otp: variables.otp 
          });
        }, 1500);
      }
    },
    onError: (error: any) => {
      const errorMessage = extractErrorMessage(error, 'Invalid or expired OTP');
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: errorMessage,
      });
    },
  });
};

export const useResetPassword = (navigation?: any) => {
  return useMutation({
    mutationFn: ({
      email,
      otp,
      password,
      password_confirmation,
    }: {
      email: string;
      otp: string;
      password: string;
      password_confirmation: string;
    }) => apiService.resetPassword(email, otp, password, password_confirmation),
    onSuccess: (response) => {
      Toast.show({
        type: 'success',
        text1: 'Password Reset Successful',
        text2: response.message || 'You can now login with your new password',
      });
      
      // Navigate to login screen
      if (navigation) {
        setTimeout(() => {
          navigation.navigate('Login');
        }, 2000);
      }
    },
    onError: (error: any) => {
      const errorMessage = extractErrorMessage(error, 'Failed to reset password');
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: errorMessage,
      });
    },
  });
};
