import { WS_URL } from './config';

type RoomEventCallback = (event: string, data: any) => void;

class RoomWebSocketService {
  private ws: WebSocket | null = null;
  private roomCode: string | null = null;
  private callback: RoomEventCallback | null = null;
  private reconnectTimer: any = null;
  private heartbeatTimer: any = null;
  private connected = false;

  connect(roomCode: string, callback: RoomEventCallback) {
    this.callback = callback;
    if (this.roomCode === roomCode && this.ws && this.ws.readyState === WebSocket.OPEN) {
      // Same room, just update callback
      return;
    }
    this.roomCode = roomCode;
    // Close existing connection cleanly without triggering reconnect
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
      this.ws = new WebSocket(`${WS_URL}?protocol=7&client=js&version=8.4.0`);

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
            // Strip Laravel namespace: "App\Events\RoomUpdated" -> "RoomUpdated"
            // Also handle dot-notation events like "room.updated", "question.started"
            const rawEvent = msg.event ?? '';
            const eventName = rawEvent
              .replace(/^App\\Events\\/i, '')
              .replace(/^App\/Events\//i, '');
            const data = typeof msg.data === 'string' ? JSON.parse(msg.data) : (msg.data ?? {});
            this.callback?.(eventName, data);
          }
        } catch (_) {}
      };

      this.ws.onclose = () => {
        this.connected = false;
        this.stopHeartbeat();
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
    this.ws?.close();
    this.ws = null;
    this.connected = false;
  }

  isConnected() {
    return this.connected;
  }
}

export default new RoomWebSocketService();
