import AsyncStorage from '@react-native-async-storage/async-storage';
import UserPresenceService from './userPresence';
import RealTimeMatchmakingService from './realTimeMatchmaking';

class LogoutCleanupService {
  /**
   * Complete logout cleanup - clears everything
   */
  async performCompleteLogout(): Promise<void> {
    
    try {
      // Step 1: Get current user ID before clearing storage
      const userId = await AsyncStorage.getItem('userId');
      
      // Step 2: Stop all real-time services
      await this.stopRealTimeServices();
      
      // Step 3: Clean backend user sessions
      if (userId) {
        await this.cleanBackendSessions(userId);
      }
      
      // Step 4: Clear all local storage
      await this.clearLocalStorage();
      
      // Step 5: Reset all service states
      this.resetServiceStates();
      
    } catch (error) {
      // Still clear local storage even if other steps fail
      await this.clearLocalStorage();
    }
  }

  /**
   * Stop all real-time services
   */
  private async stopRealTimeServices(): Promise<void> {
    
    try {
      // Stop presence service
      if (UserPresenceService.isUserOnline()) {
        await UserPresenceService.goOffline();
      }
      
      // Stop matchmaking service
      if (RealTimeMatchmakingService.isInMatchmakingQueue()) {
        await RealTimeMatchmakingService.stopMatchmaking();
      }
      
      // Force disconnect all WebSocket connections
      UserPresenceService.forceOffline();
      RealTimeMatchmakingService.disconnect();
      
    } catch (error) {
    }
  }

  /**
   * Clean backend user sessions
   */
  private async cleanBackendSessions(userId: string): Promise<void> {
    
    const cleanupTasks = [
      this.markUserOffline(userId),
      this.leaveMatchmakingQueues(userId),
      this.abandonActiveGames(userId),
      this.clearUserCache(userId)
    ];
    
    // Run all cleanup tasks in parallel, don't wait for all to succeed
    const results = await Promise.allSettled(cleanupTasks);
    
    results.forEach((result, index) => {
      const taskNames = ['User Offline', 'Leave Queues', 'Abandon Games', 'Clear Cache'];
      if (result.status === 'fulfilled') {
      } else {
      }
    });
  }

  /**
   * Mark user as offline in backend
   */
  private async markUserOffline(userId: string): Promise<void> {
    try {
      const response = await fetch('https://adminquiz.interviewaxis.com/api/user/presence/offline', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          user_id: userId
        })
      });
      
      if (response.ok) {
      } else {
      }
    } catch (error) {
    }
  }

  /**
   * Leave all matchmaking queues
   */
  private async leaveMatchmakingQueues(userId: string): Promise<void> {
    try {
      const tasks = [
        // Leave real-time matchmaking
        fetch('https://adminquiz.interviewaxis.com/api/realtime-matchmaking/leave', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ user_id: userId })
        }),
        
        // Leave regular matchmaking
        fetch('https://adminquiz.interviewaxis.com/api/matchmaking/abandon', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ user_id: userId })
        })
      ];
      
      await Promise.allSettled(tasks);
      
    } catch (error) {
    }
  }

  /**
   * Abandon any active games
   */
  private async abandonActiveGames(userId: string): Promise<void> {
    try {
      const response = await fetch('https://adminquiz.interviewaxis.com/api/realtime-matchmaking/abandon', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          user_id: userId
        })
      });
      
      if (response.ok) {
      } else {
      }
    } catch (error) {
    }
  }

  /**
   * Clear user cache in backend
   */
  private async clearUserCache(userId: string): Promise<void> {
    try {
      const response = await fetch('https://adminquiz.interviewaxis.com/api/user/presence/force-cleanup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          user_id: userId,
          force_cleanup: true
        })
      });
      
      if (response.ok) {
        const result = await response.json();
      } else {
      }
    } catch (error) {
    }
  }

  /**
   * Clear all local storage
   */
  private async clearLocalStorage(): Promise<void> {
    
    try {
      const keysToRemove = [
        'token',
        'user',
        'userId',
        'selectedType',
        'gameData',
        'matchmakingSession',
        'presenceSession',
        'lastOpponent',
        'recentOpponents'
      ];
      
      await AsyncStorage.multiRemove(keysToRemove);
      
    } catch (error) {
    }
  }

  /**
   * Reset all service states
   */
  private resetServiceStates(): void {
    
    try {
      // Force reset presence service
      UserPresenceService.forceOffline();
      
      // Force disconnect matchmaking service
      RealTimeMatchmakingService.disconnect();
      
    } catch (error) {
    }
  }

  /**
   * Quick logout (for app switching)
   */
  async performQuickLogout(): Promise<void> {
    
    try {
      const userId = await AsyncStorage.getItem('userId');
      
      // Quick cleanup - don't wait for all to complete
      if (userId) {
        this.markUserOffline(userId); // Fire and forget
        this.leaveMatchmakingQueues(userId); // Fire and forget
      }
      
      // Stop services immediately
      UserPresenceService.forceOffline();
      RealTimeMatchmakingService.disconnect();
      
      // Clear storage
      await this.clearLocalStorage();
      
    } catch (error) {
    }
  }

  /**
   * Emergency cleanup (for app crashes)
   */
  async performEmergencyCleanup(): Promise<void> {
    
    try {
      // Just clear everything locally
      await this.clearLocalStorage();
      this.resetServiceStates();
      
    } catch (error) {
    }
  }
}

export default new LogoutCleanupService();