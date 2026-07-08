import AsyncStorage from '@react-native-async-storage/async-storage';
import { jwtDecode } from 'jwt-decode';
import { INTERN_APP_CONFIG } from '../../constants/app.constants';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';

interface TokenPayload {
  sub: string;
  email: string;
  role: string;
  iat: number;
  exp: number;
}

class InternTokenService {
  private unwrapPayload(response: any): any {
    if (response?.data?.data !== undefined) return response.data.data;
    if (response?.data !== undefined) return response.data;
    return response;
  }

  async saveTokens(accessToken: string, refreshToken?: string | null): Promise<void> {
    try {
      await AsyncStorage.setItem(INTERN_APP_CONFIG.STORAGE_KEYS.AUTH_TOKEN, accessToken);
      if (refreshToken) {
        await AsyncStorage.setItem(INTERN_APP_CONFIG.STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
      } else {
        await AsyncStorage.removeItem(INTERN_APP_CONFIG.STORAGE_KEYS.REFRESH_TOKEN);
      }
    } catch (error) {
      console.error('[InternTokenService] Failed to save tokens', error);
      throw new Error('Failed to save authentication tokens');
    }
  }

  async getAccessToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(INTERN_APP_CONFIG.STORAGE_KEYS.AUTH_TOKEN);
    } catch (error) {
      console.error('[InternTokenService] Failed to get access token', error);
      return null;
    }
  }

  async getRefreshToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(INTERN_APP_CONFIG.STORAGE_KEYS.REFRESH_TOKEN);
    } catch (error) {
      console.error('[InternTokenService] Failed to get refresh token', error);
      return null;
    }
  }

  isTokenExpired(token: string): boolean {
    try {
      const decoded = jwtDecode<TokenPayload>(token);
      const now = Math.floor(Date.now() / 1000);
      return decoded.exp - now < INTERN_APP_CONFIG.TOKEN_EXPIRY_BUFFER / 1000;
    } catch {
      return true;
    }
  }

  decodeToken(token: string): TokenPayload | null {
    try {
      return jwtDecode<TokenPayload>(token);
    } catch {
      return null;
    }
  }

  getTokenExpiryTime(token: string): number | null {
    try {
      const decoded = jwtDecode<TokenPayload>(token);
      return decoded.exp * 1000;
    } catch {
      return null;
    }
  }

  async clearTokens(): Promise<void> {
    try {
      await AsyncStorage.removeItem(INTERN_APP_CONFIG.STORAGE_KEYS.AUTH_TOKEN);
      await AsyncStorage.removeItem(INTERN_APP_CONFIG.STORAGE_KEYS.REFRESH_TOKEN);
    } catch (error) {
      console.error('[InternTokenService] Failed to clear tokens', error);
    }
  }

  async refreshAccessToken(): Promise<string | null> {
    try {
      const refreshToken = await this.getRefreshToken();
      if (!refreshToken) return null;

      const response = await fetch(INTERN_API_ENDPOINTS.AUTH.REFRESH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) return null;

      const raw = await response.json();
      const data = this.unwrapPayload(raw);
      if (data?.accessToken) {
        await this.saveTokens(data.accessToken, data.refreshToken || refreshToken);
        return data.accessToken;
      }
      return null;
    } catch {
      return null;
    }
  }

  async getUsableAccessToken(): Promise<string | null> {
    const token = await this.getAccessToken();
    if (!token) return null;

    if (!this.isTokenExpired(token)) {
      return token;
    }

    return this.refreshAccessToken();
  }

  isValidToken(token: string): boolean {
    if (!token || typeof token !== 'string') return false;
    return token.split('.').length === 3;
  }
}

export const internTokenService = new InternTokenService();
export default internTokenService;
