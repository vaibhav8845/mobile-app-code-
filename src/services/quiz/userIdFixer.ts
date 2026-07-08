import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Utility to fix userId storage issues
 */
export class UserIdFixer {
  
  /**
   * Get userId with multiple fallback methods
   */
  static async getUserId(): Promise<string | null> {
    try {
      // Method 1: Direct userId
      let userId = await AsyncStorage.getItem('userId');
      if (userId) {
        return userId;
      }

      // Method 2: Extract from user object
      const userStr = await AsyncStorage.getItem('user');
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          if (user && user.id) {
            userId = user.id.toString();
            // Store it for future use
            await AsyncStorage.setItem('userId', userId);
            return userId;
          }
        } catch (parseError) {
        }
      }

      // Method 3: Check token and try to get user info
      const token = await AsyncStorage.getItem('token');
      if (token) {
        return null;
      }
      return null;

    } catch (error) {
      return null;
    }
  }

  /**
   * Force store userId (for debugging)
   */
  static async setUserId(userId: string): Promise<void> {
    try {
      await AsyncStorage.setItem('userId', userId);
    } catch (error) {
    }
  }

  /**
   * Clear all auth data
   */
  static async clearAuthData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove(['userId', 'user', 'token']);
    } catch (error) {
    }
  }

  /**
   * Debug: Show all stored auth data
   */
  static async debugAuthData(): Promise<void> {
    try {
      const userId = await AsyncStorage.getItem('userId');
      const user = await AsyncStorage.getItem('user');
      const token = await AsyncStorage.getItem('token');

      if (user) {
        try {
          const userObj = JSON.parse(user);
        } catch (e) {
        }
      }
    } catch (error) {
    }
  }
}

export default UserIdFixer;