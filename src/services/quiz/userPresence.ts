import { WS_URL } from './config';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface PresenceCallbacks {
  onUserOnline?: (data: any) => void;
  onUserOffline?: (data: any) => void;
  onPresenceUpdate?: (data: any) => void;
}

class UserPresenceService {
  private ws: WebSocket | null = null;
  private userId: string | null = null;
  private isOnline: boolean = false;
  private callbacks: PresenceCallbacks = {};
  private heartbeatInterval: any = null;
  private reconnectTimeout: any = null;

  /**
   * Initialize presence service
   */
  initialize(userId: string, callbacks: PresenceCallbacks) {
    this.userId = userId;
    this.callbacks = callbacks;
  }

  /**
   * Go online (when user clicks multiplayer)
   */
  async goOnline(category: string, type: string): Promise<void> {
    if (this.isOnline) {
      return;
    }
    
    try {
      // Step 1: Connect to WebSocket
      await this.connectToPresenceChannel();
      
      // Step 2: Mark user as online in backend
      await this.markUserOnline(category, type);
      
      // Step 3: Start heartbeat
      this.startHeartbeat();
      
      this.isOnline = true;
      
    } catch (error) {
      throw error;
    }
  }

  /**
   * Go offline (when user leaves multiplayer)
   */
  async goOffline(): Promise<void> {
    if (!this.isOnline) {
      return;
    }
    
    try {
      // Step 1: Mark user as offline in backend
      await this.markUserOffline();
      
      // Step 2: Disconnect WebSocket
      this.disconnect();
      
      this.isOnline = false;
      
    } catch (error) {
      // Still mark as offline locally
      this.disconnect();
      this.isOnline = false;
    }
  }

  /**
   * Connect to presence WebSocket channel
   */
  private async connectToPresenceChannel(): Promise<void> {
    return new Promise((resolve, reject) => {
      const wsUrl = `${WS_URL}?protocol=7&client=js&version=8.4.0`;
      
      try {
        this.ws = new WebSocket(wsUrl);
        
        this.ws.onopen = () => {
          resolve();
        };
        
        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            
            // Handle ping/pong
            if (data.event === 'pusher:ping') {
              this.ws?.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
              return;
            }
            
            if (data.event === 'pusher:connection_established') {
              this.subscribeToPresenceChannels();
            }
            
            // Handle user online events
            if (data.event === 'App\\Events\\UserOnline' || data.event === 'UserOnline') {
              let userData;
              try {
                userData = typeof data.data === 'string' ? JSON.parse(data.data) : data.data;
              } catch (e) {
                userData = data.data;
              }
              
              if (userData.user_id !== this.userId) {
                this.callbacks.onUserOnline?.(userData);
              }
            }
            
            // Handle user offline events
            if (data.event === 'App\\Events\\UserOffline' || data.event === 'UserOffline') {
              let userData;
              try {
                userData = typeof data.data === 'string' ? JSON.parse(data.data) : data.data;
              } catch (e) {
                userData = data.data;
              }
              
              if (userData.user_id !== this.userId) {
                this.callbacks.onUserOffline?.(userData);
              }
            }
            
          } catch (error) {
          }
        };
        
        this.ws.onclose = (event) => {
          
          // Auto-reconnect if still online
          if (this.isOnline && event.code !== 1000) {
            this.scheduleReconnect();
          }
        };
        
        this.ws.onerror = (error) => {
          // Don't reject - presence is optional
          resolve();
        };
        
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Subscribe to presence channels
   */
  private subscribeToPresenceChannels() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    // Subscribe to global presence channel
    const presenceChannel = 'presence.multiplayer';
    const subscribePresence = {
      event: 'pusher:subscribe',
      data: { channel: presenceChannel }
    };
    this.ws.send(JSON.stringify(subscribePresence));

    // Subscribe to personal user channel
    const userChannel = `user.${this.userId}`;
    const subscribeUser = {
      event: 'pusher:subscribe',
      data: { channel: userChannel }
    };
    this.ws.send(JSON.stringify(subscribeUser));
  }

  /**
   * Mark user as online in backend
   */
  private async markUserOnline(category: string, type: string): Promise<void> {
    try {
      const apiUrl = 'https://adminquiz.interviewaxis.com/api/user/presence/online';
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`
        },
        body: JSON.stringify({
          user_id: this.userId,
          category: category,
          type: type,
          status: 'online'
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
    } catch (error) {
      throw error;
    }
  }

  /**
   * Mark user as offline in backend
   */
  private async markUserOffline(): Promise<void> {
    try {
      const apiUrl = 'https://adminquiz.interviewaxis.com/api/user/presence/offline';
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`
        },
        body: JSON.stringify({
          user_id: this.userId,
          status: 'offline'
        })
      });

      if (!response.ok) {
      } else {
      }
      
    } catch (error) {
      // Don't throw error, just log it
    }
  }

  /**
   * Start heartbeat to maintain online status
   */
  private startHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(async () => {
      if (this.isOnline) {
        try {
          await this.sendHeartbeat();
        } catch (error) {
        }
      }
    }, 30000); // Every 30 seconds
  }

  /**
   * Send heartbeat to maintain online status
   */
  private async sendHeartbeat(): Promise<void> {
    try {
      const apiUrl = 'https://adminquiz.interviewaxis.com/api/user/presence/heartbeat';
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`
        },
        body: JSON.stringify({
          user_id: this.userId,
          timestamp: Date.now()
        })
      });

      if (response.ok) {
      }
      
    } catch (error) {
    }
  }

  /**
   * Schedule reconnect
   */
  private scheduleReconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }

    this.reconnectTimeout = setTimeout(async () => {
      if (this.isOnline) {
        try {
          await this.connectToPresenceChannel();
        } catch (error) {
          // Try again in 5 seconds
          this.scheduleReconnect();
        }
      }
    }, 3000);
  }

  /**
   * Disconnect WebSocket and cleanup
   */
  private disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
  }

  /**
   * Get auth token
   */
  private async getAuthToken(): Promise<string> {
    try {
      const token = await AsyncStorage.getItem('token');
      return token || '';
    } catch (error) {
      return '';
    }
  }

  /**
   * Get online users list
   */
  async getOnlineUsers(category: string, type: string): Promise<any> {
    try {
      const apiUrl = `https://adminquiz.interviewaxis.com/api/user/presence/online-users?category=${encodeURIComponent(category)}&type=${encodeURIComponent(type)}`;
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const result = await response.json();
      return result;
      
    } catch (error) {
      return { online_users: [], count: 0 };
    }
  }

  /**
   * Check if user is online
   */
  isUserOnline(): boolean {
    return this.isOnline;
  }

  /**
   * Force offline (for cleanup)
   */
  forceOffline() {
    this.isOnline = false;
    this.disconnect();
  }
}

export default new UserPresenceService();