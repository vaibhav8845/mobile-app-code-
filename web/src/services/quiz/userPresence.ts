import { WS_URL } from './config';

interface PresenceCallbacks {
  onUserOnline?: (data: any) => void;
  onUserOffline?: (data: any) => void;
}

class UserPresenceService {
  private ws: WebSocket | null = null;
  private userId: string | null = null;
  private isOnline: boolean = false;
  private callbacks: PresenceCallbacks = {};
  private heartbeatInterval: any = null;
  private reconnectTimeout: any = null;

  initialize(userId: string, callbacks: PresenceCallbacks) {
    this.userId = userId;
    this.callbacks = callbacks;
    console.log('👤 User presence service initialized for:', userId);
  }

  async goOnline(category: string, type: string): Promise<void> {
    if (this.isOnline) return;

    console.log('🟢 Going ONLINE for multiplayer presence...', { category, type });
    
    try {
      await this.connectToPresenceChannel();
      await this.markUserOnline(category, type);
      this.startHeartbeat();
      this.isOnline = true;
    } catch (error) {
      console.error('❌ Failed to go online presence:', error);
      // Still try to connect WS even if API fails
      this.isOnline = true;
    }
  }

  async goOffline(): Promise<void> {
    if (!this.isOnline) return;

    console.log('🔴 Going OFFLINE presence...');
    
    try {
      await this.markUserOffline();
      this.disconnect();
      this.isOnline = false;
    } catch (error) {
      this.disconnect();
      this.isOnline = false;
    }
  }

  private async connectToPresenceChannel(): Promise<void> {
    return new Promise((resolve) => {
      let wsUrl = `${WS_URL}?protocol=7&client=js&version=8.4.0`;
      if (typeof window !== 'undefined' && window.location.protocol === 'https:' && wsUrl.startsWith('ws://')) {
        wsUrl = wsUrl.replace('ws://', 'wss://');
      }

      try {
        this.ws = new WebSocket(wsUrl);
        this.ws.onopen = () => {
          resolve();
        };
        
        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.event === 'pusher:ping') {
              this.ws?.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
              return;
            }
            if (data.event === 'pusher:connection_established') {
              this.subscribeToPresenceChannels();
            }
            if (data.event === 'UserOnline' || data.event === 'App\\Events\\UserOnline') {
              const userData = typeof data.data === 'string' ? JSON.parse(data.data) : data.data;
              if (userData.user_id !== this.userId) this.callbacks.onUserOnline?.(userData);
            }
          } catch (_) {}
        };
        
        this.ws.onclose = (event) => {
          if (this.isOnline && event.code !== 1000) this.scheduleReconnect();
        };

        this.ws.onerror = () => resolve();
      } catch (error) {
        resolve();
      }
    });
  }

  private subscribeToPresenceChannels() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    this.ws.send(JSON.stringify({
      event: 'pusher:subscribe',
      data: { channel: 'presence.multiplayer' }
    }));

    this.ws.send(JSON.stringify({
      event: 'pusher:subscribe',
      data: { channel: `user.${this.userId}` }
    }));
  }

  private async markUserOnline(category: string, type: string): Promise<void> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    await fetch('https://adminquiz.interviewaxis.com/api/user/presence/online', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        user_id: this.userId,
        category,
        type,
        status: 'online'
      })
    });
  }

  private async markUserOffline(): Promise<void> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    await fetch('https://adminquiz.interviewaxis.com/api/user/presence/offline', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        user_id: this.userId,
        status: 'offline'
      })
    });
  }

  private startHeartbeat() {
    if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
    this.heartbeatInterval = setInterval(async () => {
      if (this.isOnline) await this.sendHeartbeat();
    }, 30000);
  }

  private async sendHeartbeat(): Promise<void> {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      await fetch('https://adminquiz.interviewaxis.com/api/user/presence/heartbeat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          user_id: this.userId,
          timestamp: Date.now()
        })
      });
    } catch (_) {}
  }

  private scheduleReconnect() {
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    this.reconnectTimeout = setTimeout(async () => {
      if (this.isOnline) await this.connectToPresenceChannel();
    }, 3000);
  }

  private disconnect() {
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
  }
}

export default new UserPresenceService();
