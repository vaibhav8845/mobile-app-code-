import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';

class InternAuthService {
  async register(data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
    agreeToTerms?: boolean;
    role?: string;
    phone?: string;
  }) {
    return internApiClient.post(INTERN_API_ENDPOINTS.AUTH.REGISTER, {
      email: data.email,
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      role: 'CANDIDATE',
      phone: data.phone || undefined,
    });
  }

  async login(credentials: { email: string; password: string }) {
    return internApiClient.post(INTERN_API_ENDPOINTS.AUTH.LOGIN, credentials);
  }

  async googleLogin(data: {
    google_id: string;
    name: string;
    email: string;
    avatar?: string;
  }) {
    return internApiClient.post(INTERN_API_ENDPOINTS.AUTH.GOOGLE_LOGIN, data);
  }

  async linkedinLogin(data: {
    linkedin_id: string;
    name: string;
    email: string;
    avatar?: string;
  }) {
    return internApiClient.post(INTERN_API_ENDPOINTS.AUTH.LINKEDIN_LOGIN, data);
  }

  async verifyEmail(data: { userId: string; otp: string }) {
    return internApiClient.post(INTERN_API_ENDPOINTS.AUTH.VERIFY_EMAIL, {
      userId: data.userId,
      code: data.otp,
    });
  }

  async resendVerification(email: string) {
    return internApiClient.post(INTERN_API_ENDPOINTS.AUTH.RESEND_VERIFICATION, { email });
  }

  async forgotPassword(email: string) {
    return internApiClient.post(INTERN_API_ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
  }

  async resetPassword(data: { token: string; email: string; newPassword: string }) {
    return internApiClient.post(INTERN_API_ENDPOINTS.AUTH.RESET_PASSWORD, data);
  }

  async refreshToken(refreshToken: string) {
    return internApiClient.post(INTERN_API_ENDPOINTS.AUTH.REFRESH, { refreshToken });
  }

  async getCurrentUser() {
    return internApiClient.get(INTERN_API_ENDPOINTS.AUTH.ME);
  }

  async logout() {
    return internApiClient.post(INTERN_API_ENDPOINTS.AUTH.LOGOUT);
  }
}

export const internAuthService = new InternAuthService();
export default internAuthService;
