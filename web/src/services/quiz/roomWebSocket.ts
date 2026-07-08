import { WS_URL, WS_URL_FALLBACK } from './config';

type RoomEventCallback = (event: string, data: any) => void;

class RoomWebSocketService {
  private ws: WebSocket | null = null;
  private roomCode: string | null = null;
  private callback: RoomEventCallback | null = null;
  private reconnectTimer: any = null;
  private heartbeatTimer: any = null;
  private connected = false;
  private useFallback = false;

  connect(roomCode: string, callback: RoomEventCallback) {
    this.callback = callback;
    if (this.roomCode === roomCode && this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }
    this.roomCode = roomCode;
    
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.openConnection();
  }

  private openConnection() {
    try {
      const baseUrl = this.useFallback ? WS_URL_FALLBACK : WS_URL;
      let wsUrl = `${baseUrl}?protocol=7&client=js&version=8.4.0`;
      
      // Auto-WSS upgrade
      if (typeof window !== 'undefined' && window.location.protocol === 'https:' && wsUrl.startsWith('ws://')) {
        wsUrl = wsUrl.replace('ws://', 'wss://');
      }

      console.log('📡 Room WebSocket connecting to:', wsUrl);
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.connected = true;
        this.startHeartbeat();
      };

      this.ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);

          if (msg.event === 'pusher:ping') {
            this.ws?.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
            return;
          }

          if (msg.event === 'pusher:connection_established') {
            this.subscribe();
            return;
          }

          const channel = `room.${this.roomCode}`;
          if (msg.channel === channel) {
            const rawEvent = msg.event ?? '';
            const eventName = rawEvent
              .replace(/^App\\Events\\/i, '')
              .replace(/^App\/Events\//i, '');
            const data = typeof msg.data === 'string' ? JSON.parse(msg.data) : (msg.data ?? {});
            this.callback?.(eventName, data);
          }
        } catch (_) {}
      };

      this.ws.onclose = (event) => {
        const wasConnected = this.connected;
        this.connected = false;
        this.stopHeartbeat();
        
        // Try fallback if initial connection fails
        if (!wasConnected && !this.useFallback) {
          console.log('🔄 Room WS primary failed, trying fallback...');
          this.useFallback = true;
          this.openConnection();
          return;
        }

        this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        this.ws?.close();
      };
    } catch (_) {}
  }

  private subscribe() {
    this.ws?.send(JSON.stringify({
      event: 'pusher:subscribe',
      data: { channel: `room.${this.roomCode}` },
    }));
  }

  private startHeartbeat() {
    this.heartbeatTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ event: 'pusher:ping', data: {} }));
      }
    }, 25000);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer || !this.roomCode) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.roomCode && this.callback) this.openConnection();
    }, 3000);
  }

  disconnect() {
    this.roomCode = null;
    this.callback = null;
    this.stopHeartbeat();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
    this.useFallback = false;
  }

  isConnected() {
    return this.connected;
  }
}

export default new RoomWebSocketService();
