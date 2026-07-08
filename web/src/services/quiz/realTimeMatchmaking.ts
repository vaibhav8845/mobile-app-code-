import { WS_URL, WS_URL_FALLBACK } from './config';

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
  private useFallback = false;
  private refCount = 0;
  private disconnectTimer: any = null;

  initialize(userId: string, callbacks: MatchmakingCallbacks) {
    this.userId = userId;
    this.callbacks = callbacks;
    console.log('🔴 Real-time matchmaking initialized for user:', userId);
  }

  async startMatchmaking(category: string, type: string): Promise<any> {
    this.category = category;
    this.type = type;
    this.refCount++;
    console.log('🔍 Starting real-time matchmaking...', { category, type, refCount: this.refCount });
    
    try {
      this.connectToMatchmakingChannel(category, type);
      
      // Use exactly the same endpoint and format as the mobile app
      const apiUrl = `https://adminquiz.interviewaxis.com/api/matchmaking/join`;
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

      const formData = new FormData();
      formData.append('category', category);
      formData.append('type', type);

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      
      if (result.status === 'INSTANT_MATCH') {
        this.handleMatchFound(result);
      } else if (result.status === 'WAITING') {
        this.isInQueue = true;
        this.callbacks.onQueueUpdate?.(result);
      }

      return result;
    } catch (error) {
      console.error('❌ Matchmaking error:', error);
      this.callbacks.onError?.(`Failed to start matchmaking: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  private connectToMatchmakingChannel(category: string, type: string) {
    const baseWsUrl = this.useFallback ? WS_URL_FALLBACK : WS_URL;
    let wsUrl = `${baseWsUrl}?protocol=7&client=js&version=8.4.0`;
    
    // Automatically switch to wss if the site is running on https
    if (typeof window !== 'undefined' && window.location.protocol === 'https:' && wsUrl.startsWith('ws://')) {
      wsUrl = wsUrl.replace('ws://', 'wss://');
    }

    // Cancel any pending lazy disconnect
    if (this.disconnectTimer) {
      clearTimeout(this.disconnectTimer);
      this.disconnectTimer = null;
      console.log('🔄 Cancelled pending disconnect. Keeping connection alive.');
    }

    // Don't connect if already connected or connecting to the same URL
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      console.log('📡 Already connecting/connected to WebSocket. Skipping...');
      return;
    }
    
    try {
      console.log('📡 Connecting to WebSocket:', wsUrl);
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        this.isConnected = true;
        if (this.reconnectInterval) {
          clearTimeout(this.reconnectInterval);
          this.reconnectInterval = null;
        }
        this.setupHeartbeat();
      };
      
      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.event === 'pusher:ping') {
            this.ws?.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
            return;
          }
          
          if (data.event === 'pusher:connection_established') {
            this.subscribeToChannels(category, type);
          }
          
          if (data.event === 'App\\Events\\UserOnline' || data.event === 'UserOnline') {
            const userData = typeof data.data === 'string' ? JSON.parse(data.data) : data.data;
            if (this.isInQueue && userData.user_id !== this.userId) {
              this.callbacks.onUserOnline?.(userData);
            }
          }
          
          if (data.event === 'App\\Events\\MatchFound' || data.event === 'MatchFound') {
            const matchData = typeof data.data === 'string' ? JSON.parse(data.data) : data.data;
            this.handleMatchFound(matchData);
          }
          
        } catch (error) {
          console.error('❌ WebSocket parse error:', error);
        }
      };
      
      this.ws.onclose = (event) => {
        const wasConnected = this.isConnected;
        this.isConnected = false;
        console.log('🔌 WebSocket closed:', event.code, 'Was connected:', wasConnected);
        
        // If it failed to connect initially, try fallback
        if (!wasConnected && !this.useFallback) {
          console.log('🔄 Primary WS failed, trying fallback...');
          this.useFallback = true;
          this.reconnect();
          return;
        }

        if (this.isInQueue && event.code !== 1000) {
          this.reconnect();
        }
      };
    } catch (error) {
      console.error('❌ WebSocket connection error:', error);
    }
  }

  private subscribeToChannels(category: string, type: string) {
    if (!this.isConnected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    const matchmakingChannel = `matchmaking.${category.replace(/ /g, '-')}.${type.replace(/ /g, '-')}`;
    this.ws.send(JSON.stringify({
      event: 'pusher:subscribe',
      data: { channel: matchmakingChannel }
    }));

    const userChannel = `user.${this.userId}`;
    this.ws.send(JSON.stringify({
      event: 'pusher:subscribe',
      data: { channel: userChannel }
    }));
  }

  private handleMatchFound(matchData: any) {
    this.isInQueue = false;
    this.disconnect();
    this.callbacks.onMatchFound?.(matchData);
  }

  async stopMatchmaking(): Promise<any> {
    try {
      // First, explicitly abandon any existing matchmaking status
      await this.abandonMatchmaking();
      
      const apiUrl = `https://adminquiz.interviewaxis.com/api/realtime-matchmaking/leave`;
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ user_id: this.userId })
      });
      this.isInQueue = false;
      this.disconnect();
      return { status: 'LEFT_QUEUE' };
    } catch (error) {
      this.isInQueue = false;
      this.disconnect();
      return { status: 'LEFT_QUEUE' };
    }
  }

  /**
   * Abandon current matchmaking to clear server state
   */
  async abandonMatchmaking(): Promise<void> {
    try {
      const apiUrl = `https://adminquiz.interviewaxis.com/api/matchmaking/abandon`;
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      
      console.log('🗑️ Abandoning existing matchmaking status...');
      
      await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ user_id: this.userId })
      });
    } catch (error) {
      console.log('🗑️ Abandon request failed (usually safe to ignore):', error);
    }
  }

  private reconnect() {
    if (this.reconnectInterval || !this.isInQueue) return;
    this.reconnectInterval = setTimeout(() => {
      if (this.category && this.type && this.isInQueue) {
        this.connectToMatchmakingChannel(this.category, this.type);
      }
      this.reconnectInterval = null;
    }, 3000);
  }

  private setupHeartbeat() {
    setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ event: 'pusher:ping', data: {} }));
      }
    }, 25000);
  }

  /**
   * Get current matchmaking status from server
   */
  async getStatus(): Promise<any> {
    try {
      const apiUrl = `https://adminquiz.interviewaxis.com/api/realtime-matchmaking/status`;
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ user_id: this.userId })
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const responseText = await response.text();
      return responseText ? JSON.parse(responseText) : {};
    } catch (error) {
      console.error('Error getting status:', error);
      throw error;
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

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const responseText = await response.text();
      return responseText ? JSON.parse(responseText) : { online_users: [], count: 0 };
    } catch (error) {
      console.error('Error getting online users:', error);
      return { online_users: [], count: 0 };
    }
  }

  /**
   * Check if currently in queue
   */
  isInMatchmakingQueue(): boolean {
    return this.isInQueue;
  }

  disconnect() {
    this.refCount = Math.max(0, this.refCount - 1);
    console.log('🔌 Disconnect requested. Remaining refs:', this.refCount);
    
    if (this.refCount > 0) {
      console.log('⏳ Keeping connection alive (used by another instance)');
      return;
    }

    // Lazy disconnect to handle React Strict Mode remounts
    if (this.disconnectTimer) clearTimeout(this.disconnectTimer);
    
    this.disconnectTimer = setTimeout(() => {
      if (this.refCount > 0) {
        console.log('🔄 Cancelled lazy disconnect (re-acquired)');
        return;
      }
      
      if (this.ws) {
        console.log('🔌 Closing WebSocket connection...');
        this.ws.onclose = null;
        this.ws.onerror = null;
        this.ws.close();
        this.ws = null;
      }
      if (this.reconnectInterval) {
        clearTimeout(this.reconnectInterval);
        this.reconnectInterval = null;
      }
      this.isConnected = false;
      this.useFallback = false;
      this.disconnectTimer = null;
      this.isInQueue = false;
    }, 500); // Increased to 500ms for safety
  }
}

export default new RealTimeMatchmakingService();
