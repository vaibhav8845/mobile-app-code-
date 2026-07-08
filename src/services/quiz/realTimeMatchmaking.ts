import { WS_URL } from './config';

interface MatchmakingCallbacks {
  onUserOnline?: (data: any) => void;
  onMatchFound?: (data: any) => void;
  onQueueUpdate?: (data: any) => void;
  onError?: (error: string) => void;
}

class RealTimeMatchmakingService {
  private ws: WebSocket | null = null;
  private reconnectInterval: any = null;
  private userId: string | null = null;
  private category: string | null = null;
  private type: string | null = null;
  private callbacks: MatchmakingCallbacks = {};
  private isConnected: boolean = false;
  private isInQueue: boolean = false;

  /**
   * Initialize real-time matchmaking
   */
  initialize(userId: string, callbacks: MatchmakingCallbacks) {
    this.userId = userId;
    this.callbacks = callbacks;
  }

  /**
   * Start matchmaking with real-time detection
   */
  async startMatchmaking(category: string, type: string): Promise<any> {
    this.category = category;
    this.type = type;
    
    try {
      // Step 1: Connect to WebSocket for real-time updates
      this.connectToMatchmakingChannel(category, type);
      this.connectToUserChannel();
      
      // Step 2: Join matchmaking queue via API
      // Try multiple API URLs
      const baseUrl = WS_URL.replace('ws://', 'http://').replace('wss://', 'https://').replace(':6001', '');
      const possibleUrls = [
        // Skip WebSocket server API (404 error)
        // `${baseUrl}/api/realtime-matchmaking/join`,
        `https://adminquiz.interviewaxis.com/api/realtime-matchmaking/join`,
        `https://adminquiz.interviewaxis.com/api/matchmaking/join` // Fallback to traditional
      ];
      
      let result = null;
      let lastError = null;
      
      for (const apiUrl of possibleUrls) {
        try {
          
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
              type: type
            })
          });
          
          if (response.ok) {
            const responseText = await response.text();
            
            if (responseText && responseText.trim() !== '') {
              try {
                result = JSON.parse(responseText);
                break; // Success! Exit loop
              } catch (parseError) {
                lastError = new Error(`Invalid JSON from ${apiUrl}`);
                continue; // Try next URL
              }
            } else {
              lastError = new Error(`Empty response from ${apiUrl}`);
              continue;
            }
          } else {
            lastError = new Error(`HTTP ${response.status} from ${apiUrl}`);
            continue; // Try next URL
          }
        } catch (networkError) {
          lastError = networkError;
          continue; // Try next URL
        }
      }
      
      // If no URL worked, throw the last error
      if (!result) {
        throw lastError || new Error('All API endpoints failed');
      }
      
      if (result.status === 'INSTANT_MATCH') {
        this.handleMatchFound(result);
        return result;
      } else if (result.status === 'WAITING') {
        this.isInQueue = true;
        this.callbacks.onQueueUpdate?.(result);
        return result;
      }

      return result;

    } catch (error) {
      this.callbacks.onError?.(`Failed to start matchmaking: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  /**
   * Connect to matchmaking channel to detect other players
   */
  private connectToMatchmakingChannel(category: string, type: string) {
    const wsUrl = `${WS_URL}?protocol=7&client=js&version=8.4.0`;
    
    try {
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        this.isConnected = true;
        
        // Clear any existing reconnect attempts
        if (this.reconnectInterval) {
          clearTimeout(this.reconnectInterval);
          this.reconnectInterval = null;
        }
        
        // Setup heartbeat
        this.setupHeartbeat();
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
            this.subscribeToChannels(category, type);
          }
          
          // Handle user online events
          if (data.event === 'App\\Events\\UserOnline' || data.event === 'UserOnline') {
            let userData;
            try {
              userData = typeof data.data === 'string' ? JSON.parse(data.data) : data.data;
            } catch (e) {
              userData = data.data;
            }
            
            if (this.isInQueue && userData.user_id !== this.userId) {
              this.callbacks.onUserOnline?.(userData);
              this.checkForInstantMatch();
            }
          }
          
          // Handle match found events
          if (data.event === 'App\\Events\\MatchFound' || data.event === 'MatchFound') {
            let matchData;
            try {
              matchData = typeof data.data === 'string' ? JSON.parse(data.data) : data.data;
            } catch (e) {
              matchData = data.data;
            }
            this.handleMatchFound(matchData);
          }
          
        } catch (error) {
        }
      };
      
      this.ws.onclose = (event) => {
        this.isConnected = false;
        
        // Only reconnect if we're still in queue and it wasn't a clean close
        if (this.isInQueue && event.code !== 1000) {
          this.reconnect();
        }
      };
      
      this.ws.onerror = (error) => {
      };
      
    } catch (error) {
    }
  }

  /**
   * Subscribe to matchmaking and user channels
   */
  private subscribeToChannels(category: string, type: string) {
    if (!this.isConnected || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    // Subscribe to matchmaking channel
    const matchmakingChannel = `matchmaking.${category.replace(/ /g, '-')}.${type.replace(/ /g, '-')}`;
    const subscribeMatchmaking = {
      event: 'pusher:subscribe',
      data: { channel: matchmakingChannel }
    };
    this.ws.send(JSON.stringify(subscribeMatchmaking));

    // Subscribe to personal user channel
    const userChannel = `user.${this.userId}`;
    const subscribeUser = {
      event: 'pusher:subscribe',
      data: { channel: userChannel }
    };
    this.ws.send(JSON.stringify(subscribeUser));
  }

  /**
   * Connect to personal user channel for match notifications
   */
  private connectToUserChannel() {
    // This is handled in subscribeToChannels method
  }

  /**
   * Check for instant match when someone comes online
   */
  private async checkForInstantMatch() {
    try {
      // Small delay to avoid race conditions
      await new Promise<void>(resolve => setTimeout(resolve, 100));
      
      const baseUrl = WS_URL.replace('ws://', 'http://').replace('wss://', 'https://').replace(':6001', '');
      // Use main server instead of WebSocket server for API calls
      const response = await fetch(`https://adminquiz.interviewaxis.com/api/realtime-matchmaking/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          user_id: this.userId
        })
      });

      const status = await response.json();
      
      if (!status.in_queue) {
      }

    } catch (error) {
    }
  }

  /**
   * Handle when match is found
   */
  private handleMatchFound(matchData: any) {
    this.isInQueue = false;
    
    // Disconnect from matchmaking WebSocket
    this.disconnect();
    this.callbacks.onMatchFound?.(matchData);
  }

  /**
   * Stop matchmaking
   */
  async stopMatchmaking(): Promise<any> {
    try {
      // Use main server instead of WebSocket server for API calls
      const apiUrl = `https://adminquiz.interviewaxis.com/api/realtime-matchmaking/leave`;
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          user_id: this.userId
        })
      });

      this.isInQueue = false;
      this.disconnect();
      
      if (!response.ok) {
        return { status: 'LEFT_QUEUE' };
      }
      
      const responseText = await response.text();
      if (!responseText) {
        return { status: 'LEFT_QUEUE' };
      }
      
      return JSON.parse(responseText);

    } catch (error) {
      this.isInQueue = false;
      this.disconnect();
      return { status: 'LEFT_QUEUE' }; // Always succeed locally
    }
  }

  /**
   * Get current matchmaking status
   */
  async getStatus(): Promise<any> {
    try {
      // Use main server instead of WebSocket server for API calls
      const apiUrl = `https://adminquiz.interviewaxis.com/api/realtime-matchmaking/status`;
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          user_id: this.userId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const responseText = await response.text();
      if (!responseText) {
        throw new Error('Empty response');
      }
      
      return JSON.parse(responseText);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Reconnect WebSocket
   */
  private reconnect() {
    if (this.reconnectInterval || !this.isInQueue) return;
    
    this.reconnectInterval = setTimeout(() => {
      if (this.category && this.type && this.isInQueue) {
        this.connectToMatchmakingChannel(this.category, this.type);
      }
      this.reconnectInterval = null;
    }, 3000);
  }

  /**
   * Setup heartbeat for WebSocket
   */
  private setupHeartbeat() {
    // Send ping every 25 seconds (activity_timeout is 30)
    setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ event: 'pusher:ping', data: {} }));
      }
    }, 25000);
  }

  /**
   * Disconnect WebSocket
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.reconnectInterval) {
      clearTimeout(this.reconnectInterval);
      this.reconnectInterval = null;
    }
    this.isConnected = false;
  }

  /**
   * Get auth token for API calls
   */
  private async getAuthToken(): Promise<string> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const token = await AsyncStorage.getItem('token');
      return token || '';
    } catch (error) {
      return '';
    }
  }

  /**
   * Get online users in matchmaking
   */
  async getOnlineUsers(category: string, type: string): Promise<any> {
    try {
      const apiUrl = `https://adminquiz.interviewaxis.com/api/realtime-matchmaking/online-users?category=${encodeURIComponent(category)}&type=${encodeURIComponent(type)}`;
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const responseText = await response.text();
      if (!responseText) {
        return { online_users: [], count: 0 };
      }
      
      return JSON.parse(responseText);
    } catch (error) {
      return { online_users: [], count: 0 };
    }
  }

  /**
   * Check if currently in queue
   */
  isInMatchmakingQueue(): boolean {
    return this.isInQueue;
  }
}

export default new RealTimeMatchmakingService();