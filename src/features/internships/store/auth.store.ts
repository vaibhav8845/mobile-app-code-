import { create, type StateCreator } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { internAuthService } from '../services/api/auth.service';
import { internTokenService } from '../services/api/token.service';
import { InternUserRole, type InternCandidateProfile } from '../types/auth.types';
import { ErrorCode } from '../types/api.types';
import { store } from '../../../store';
import { apiService } from '../../../services/api';
import { normalizeProfileImageUrl } from '../utils/profile-image';

export interface InternAuthUser {
  id: string;
  email: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  role: string;
  avatarUrl?: string;
  profileCompletePct?: number;
  emailVerified?: boolean;
  candidateProfile?: Partial<InternCandidateProfile>;
}

export interface InternRegisterResult {
  userId: string;
  email: string;
  message: string;
}

interface InternAuthState {
  user: InternAuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (data: {
    google_id: string;
    name: string;
    email: string;
    avatar?: string;
  }) => Promise<void>;
  loginWithLinkedIn: (data: {
    linkedin_id: string;
    name: string;
    email: string;
    avatar?: string;
  }) => Promise<void>;
  signup: (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
    agreeToTerms?: boolean;
    role?: string;
    phone?: string;
  }) => Promise<InternRegisterResult>;
  verifyEmail: (data: { userId: string; otp: string }) => Promise<void>;
  resendOtp: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  ensureBackendSession: () => Promise<boolean>;
  clearError: () => void;
  restoreSession: () => Promise<void>;
  setUser: (user: InternAuthUser | null) => void;
  bootstrapFromMainAppAuth: (data: {
    token: string | null;
    email?: string | null;
    password?: string | null;
    user?: {
      id?: string | number | null;
      name?: string | null;
      email?: string | null;
      role?: string | null;
    } | null;
  }) => Promise<void>;
}

function getResponsePayload<T = any>(response: any): T | null {
  if (response?.data?.data !== undefined) return response.data.data as T;
  if (response?.data !== undefined) return response.data as T;
  return response ?? null;
}

function isCandidateRole(role?: string | null): boolean {
  return String(role ?? '').toUpperCase() === InternUserRole.CANDIDATE;
}

function isTerminalAuthError(error: any): boolean {
  const statusCode = Number(error?.statusCode ?? error?.response?.status ?? 0);
  const code = String(error?.code ?? error?.response?.data?.error?.code ?? '').toUpperCase();

  return (
    statusCode === 401 ||
    statusCode === 403 ||
    code === ErrorCode.UNAUTHORIZED ||
    code === ErrorCode.FORBIDDEN ||
    code === ErrorCode.INVALID_TOKEN ||
    code === ErrorCode.TOKEN_EXPIRED
  );
}

function mapBackendUserToInternUser(rawUser: any): InternAuthUser | null {
  if (!rawUser?.email) return null;

  const candidateProfile = rawUser?.candidateProfile ?? rawUser?.profile ?? undefined;
  const explicitFullName = String(
    candidateProfile?.name ??
    candidateProfile?.full_name ??
    rawUser?.name ??
    '',
  ).trim();
  const fullNameParts = explicitFullName.split(/\s+/).filter(Boolean);
  const derivedFirstName = fullNameParts[0] ?? '';
  const derivedLastName = fullNameParts.slice(1).join(' ');
  const firstName =
    candidateProfile?.firstName ??
    candidateProfile?.first_name ??
    rawUser?.firstName ??
    rawUser?.first_name ??
    derivedFirstName;
  const lastName =
    candidateProfile?.lastName ??
    candidateProfile?.last_name ??
    rawUser?.lastName ??
    rawUser?.last_name ??
    derivedLastName;
  const normalizedCandidateProfile = candidateProfile
    ? {
        ...candidateProfile,
        firstName,
        lastName,
        avatarUrl: normalizeProfileImageUrl(
          candidateProfile?.avatarUrl ??
          candidateProfile?.avatar_url ??
          candidateProfile?.profileImage ??
          candidateProfile?.profile_image ??
          candidateProfile?.image,
        ),
        profileImage: normalizeProfileImageUrl(
          candidateProfile?.profileImage ??
          candidateProfile?.profile_image ??
          candidateProfile?.avatarUrl ??
          candidateProfile?.avatar_url ??
          candidateProfile?.image,
        ),
      }
    : undefined;

  return {
    id: String(rawUser?.id ?? rawUser?.userId ?? rawUser?.email),
    email: String(rawUser.email),
    phone: rawUser?.phone ?? undefined,
    firstName: firstName || undefined,
    lastName: lastName || undefined,
    role: String(rawUser?.role ?? InternUserRole.CANDIDATE),
    avatarUrl: normalizeProfileImageUrl(
      normalizedCandidateProfile?.avatarUrl ??
      normalizedCandidateProfile?.profileImage ??
      rawUser?.avatarUrl ??
      rawUser?.avatar_url ??
      rawUser?.profileImage ??
      rawUser?.profile_image ??
      rawUser?.image,
    ),
    profileCompletePct: Number(
      normalizedCandidateProfile?.careerScore ??
      rawUser?.profileCompletePct ??
      rawUser?.profileCompleteness ??
      0,
    ),
    emailVerified: rawUser?.emailVerified,
    candidateProfile: normalizedCandidateProfile,
  };
}

async function assertCandidateAccess(user: any) {
  if (!user) {
    throw new Error('Candidate profile not found.');
  }

  const normalizedUser = mapBackendUserToInternUser(user) ?? user;

  if (!isCandidateRole(normalizedUser.role)) {
    await internTokenService.clearTokens();
    throw new Error('Only candidate accounts can sign in to the internship app.');
  }

  return normalizedUser;
}

async function loadCurrentUser(fallback?: any) {
  try {
    const res = await internAuthService.getCurrentUser();
    return getResponsePayload(res) ?? fallback ?? null;
  } catch {
    return fallback ?? null;
  }
}

async function loadMainAppCandidateProfile() {
  const mainAuth = store.getState().auth;
  if (!mainAuth.token) return null;

  try {
    const response = await apiService.getUserProfile(mainAuth.token);
    return response?.data ?? null;
  } catch {
    return null;
  }
}

async function completeInternAuthSession(payload: any) {
  if (!payload?.accessToken) {
    throw new Error('Internship login token missing');
  }

  await internTokenService.saveTokens(payload.accessToken, payload?.refreshToken);
  return assertCandidateAccess(await loadCurrentUser(payload?.user));
}

function mapMainAppProfileToCandidateProfile(profile?: any, user?: {
  id?: string | number | null;
  name?: string | null;
  email?: string | null;
} | null): Partial<InternCandidateProfile> | undefined {
  if (!profile && !user) return undefined;

  const name = String(
    profile?.name ??
    profile?.full_name ??
    [profile?.firstName ?? profile?.first_name, profile?.lastName ?? profile?.last_name].filter(Boolean).join(' ') ??
    user?.name ??
    '',
  ).trim();
  const [firstName = '', ...lastParts] = name.split(/\s+/).filter(Boolean);
  const normalizedAvatar = normalizeProfileImageUrl(
    profile?.avatarUrl ??
    profile?.avatar_url ??
    profile?.profileImage ??
    profile?.profile_image ??
    profile?.image,
  );

  return {
    id: String(profile?.id ?? user?.id ?? 'main-app-profile'),
    userId: String(user?.id ?? profile?.id ?? 'main-app-user'),
    firstName: profile?.firstName ?? profile?.first_name ?? firstName,
    lastName: profile?.lastName ?? profile?.last_name ?? lastParts.join(' '),
    headline: profile?.headline ?? profile?.current_job_title ?? profile?.job_title ?? '',
    bio: profile?.bio ?? '',
    avatarUrl: normalizedAvatar,
    profileImage: normalizedAvatar,
    currentLocation: profile?.currentLocation ?? profile?.city ?? profile?.address ?? '',
    location: profile?.location ?? profile?.city ?? profile?.address ?? '',
    linkedinUrl: profile?.linkedinUrl ?? '',
    githubUrl: profile?.githubUrl ?? '',
    portfolioUrl: profile?.portfolioUrl ?? '',
  };
}

function mapMainAppUserToInternUser(user?: {
  id?: string | number | null;
  name?: string | null;
  email?: string | null;
  role?: string | null;
} | null): InternAuthUser | null {
  if (!user?.email) return null;

  const nameParts = (user.name ?? '').trim().split(/\s+/).filter(Boolean);
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(' ') || undefined;

  return {
    id: String(user.id ?? user.email),
    email: user.email,
    firstName,
    lastName,
    role: user.role ?? 'CANDIDATE',
    emailVerified: true,
  };
}

function mergeCandidateProfiles(
  primary?: Partial<InternCandidateProfile>,
  fallback?: Partial<InternCandidateProfile>,
): Partial<InternCandidateProfile> | undefined {
  if (!primary && !fallback) return undefined;
  return {
    ...fallback,
    ...primary,
    avatarUrl: normalizeProfileImageUrl(primary?.avatarUrl ?? primary?.profileImage ?? fallback?.avatarUrl ?? fallback?.profileImage),
    profileImage: normalizeProfileImageUrl(primary?.profileImage ?? primary?.avatarUrl ?? fallback?.profileImage ?? fallback?.avatarUrl),
  };
}

function buildMainAppInternUser(mainAuth: any, profile?: any): InternAuthUser | null {
  const mappedUser = mapMainAppUserToInternUser({
    ...mainAuth?.user,
    name: profile?.name ?? mainAuth?.user?.name,
  });

  if (!mappedUser) return null;

  return {
    ...mappedUser,
    avatarUrl: normalizeProfileImageUrl(
      profile?.avatarUrl ??
      profile?.avatar_url ??
      profile?.profileImage ??
      profile?.profile_image ??
      profile?.image,
    ),
    profileCompletePct: Number(profile?.careerScore ?? 0),
    candidateProfile: mapMainAppProfileToCandidateProfile(profile, mainAuth?.user),
  };
}

const createInternAuthState: StateCreator<InternAuthState> = (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const res = await internAuthService.login({ email, password });
          const payload = getResponsePayload<any>(res);
          const currentUser = await completeInternAuthSession(payload);
          set({ user: currentUser, isAuthenticated: true, isLoading: false });
        } catch (err: any) {
          await internTokenService.clearTokens();
          set({ error: err?.message ?? 'Login failed', isLoading: false });
          throw err;
        }
      },

      loginWithGoogle: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const res = await internAuthService.googleLogin(data);
          const payload = getResponsePayload<any>(res);
          const currentUser = await completeInternAuthSession(payload);
          set({ user: currentUser, isAuthenticated: true, isLoading: false });
        } catch (err: any) {
          await internTokenService.clearTokens();
          set({ error: err?.message ?? 'Google login failed', isLoading: false });
          throw err;
        }
      },

      loginWithLinkedIn: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const res = await internAuthService.linkedinLogin(data);
          const payload = getResponsePayload<any>(res);
          const currentUser = await completeInternAuthSession(payload);
          set({ user: currentUser, isAuthenticated: true, isLoading: false });
        } catch (err: any) {
          await internTokenService.clearTokens();
          set({ error: err?.message ?? 'LinkedIn login failed', isLoading: false });
          throw err;
        }
      },

      signup: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const res = await internAuthService.register(data);
          const payload = getResponsePayload<any>(res);
          set({ isLoading: false });
          const normalizedResult: InternRegisterResult = {
            userId: String(payload?.userId ?? payload?.user?.id ?? payload?.id ?? ''),
            email: String(payload?.email ?? payload?.user?.email ?? data.email ?? ''),
            message: String(payload?.message ?? payload?.msg ?? 'Registration successful'),
          };
          if (!normalizedResult.userId || !normalizedResult.email) {
            throw new Error('Internship registration response is invalid');
          }
          return normalizedResult;
        } catch (err: any) {
          set({ error: err?.message ?? 'Registration failed', isLoading: false });
          throw err;
        }
      },

      verifyEmail: async ({ userId, otp }) => {
        set({ isLoading: true, error: null });
        try {
          const res = await internAuthService.verifyEmail({ userId, otp });
          const payload = getResponsePayload<any>(res);
          const currentUser = await completeInternAuthSession(payload);
          set({ user: currentUser, isAuthenticated: true, isLoading: false });
        } catch (err: any) {
          await internTokenService.clearTokens();
          set({ error: err?.message ?? 'OTP verification failed', isLoading: false });
          throw err;
        }
      },

      resendOtp: async (email) => {
        await internAuthService.resendVerification(email);
      },

      logout: async () => {
        set({ isLoading: true });
        try { await internAuthService.logout(); } catch { /* ignore */ }
        try { await GoogleSignin.revokeAccess(); } catch { /* ignore */ }
        try { await GoogleSignin.signOut(); } catch { /* ignore */ }
        await internTokenService.clearTokens();
        set({ user: null, isAuthenticated: false, isLoading: false, error: null });
      },

      refreshUser: async () => {
        try {
          const currentUser = await loadCurrentUser();
          if (currentUser) {
            const candidateUser = await assertCandidateAccess(currentUser);
            set({ user: candidateUser, isAuthenticated: true });
          } else {
            set({ user: null, isAuthenticated: false });
          }
        } catch (error) {
          if (isTerminalAuthError(error)) {
            await internTokenService.clearTokens();
            set({ user: null, isAuthenticated: false });
          }
        }
      },

      ensureBackendSession: async (): Promise<boolean> => {
        const currentState = get();
        const token = await internTokenService.getAccessToken();

        if (
          currentState.isAuthenticated &&
          token &&
          !internTokenService.isTokenExpired(token)
        ) {
          return true;
        }

        await get().restoreSession();

        return get().isAuthenticated;
      },

      clearError: () => set({ error: null }),

      bootstrapFromMainAppAuth: async ({
        token,
        email,
        password,
        user,
      }: Parameters<InternAuthState['bootstrapFromMainAppAuth']>[0]) => {
        await internTokenService.clearTokens();
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          error: 'Please sign in to your internship candidate account.',
        });
      },

      restoreSession: async () => {
        set({ isLoading: true });
        try {
          const token = await internTokenService.getAccessToken();
          if (!token) { set({ isLoading: false }); return; }

          if (internTokenService.isTokenExpired(token)) {
            const refreshToken = await internTokenService.getRefreshToken();
            if (!refreshToken) {
              set({ user: null, isAuthenticated: false, isLoading: false });
              return;
            }
            const res = await internAuthService.refreshToken(refreshToken);
            const payload = getResponsePayload<any>(res);
            if (!payload?.accessToken) {
              throw new Error('Internship refresh token missing');
            }
            await internTokenService.saveTokens(payload?.accessToken, payload?.refreshToken);
            const currentUser = await assertCandidateAccess(await loadCurrentUser(payload?.user));
            if (currentUser) {
              set({ user: currentUser, isAuthenticated: true, isLoading: false });
            } else {
              await internTokenService.clearTokens();
              set({ user: null, isAuthenticated: false, isLoading: false });
            }
          } else {
            const currentUser = await assertCandidateAccess(await loadCurrentUser());
            if (currentUser) {
              set({ user: currentUser, isAuthenticated: true, isLoading: false });
            } else {
              await internTokenService.clearTokens();
              set({ user: null, isAuthenticated: false, isLoading: false });
            }
          }
        } catch (error) {
          if (isTerminalAuthError(error)) {
            await internTokenService.clearTokens();
            set({ user: null, isAuthenticated: false, isLoading: false });
            return;
          }

          const previousState = get();
          set({
            user: previousState.user,
            isAuthenticated: previousState.isAuthenticated && Boolean(previousState.user?.email),
            isLoading: false,
          });
        }
      },

      setUser: (user: InternAuthUser | null) => set({ user, isAuthenticated: user !== null }),
    });

export const useInternAuthStore = create<InternAuthState>()(
  persist(
    createInternAuthState,
    {
      name: 'ia_intern_auth_store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ user: s.user, isAuthenticated: s.isAuthenticated }),
    },
  ),
);

export default useInternAuthStore;
