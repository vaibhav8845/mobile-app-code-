import { WS_URL } from './config';

class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectInterval: any = null;
  private gameId: string | null = null;
  private callback: ((data: any) => void) | null = null;
  private isConnected: boolean = false;

  connect(gameId: string, callback: (data: any) => void) {
    this.gameId = gameId;
    this.callback = callback;
    
    const wsUrl = `${WS_URL}?protocol=7&client=js&version=8.4.0`;
    
    try {
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        this.isConnected = true;
        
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
            this.subscribe(gameId);
          }
          
          if (data.event === 'pusher:error') {
          }
          
          if (data.event === 'App\\Events\\GameUpdated' && data.channel === `game.${gameId}`) {
            const gameData = JSON.parse(data.data);
            callback(gameData);
          }
        } catch (error) {
        }
      };
      
      this.ws.onclose = (event) => {
        this.isConnected = false;
        this.reconnect();
      };
      
      this.ws.onerror = (error) => {
      };
    } catch (error) {
    }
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

  private subscribe(gameId: string) {
    if (this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN) {
      const subscribeMessage = {
        event: 'pusher:subscribe',
        data: {
          channel: `game.${gameId}`
        }
      };
      this.ws.send(JSON.stringify(subscribeMessage));
    }
  }
  
  private reconnect() {
    if (this.reconnectInterval) return;
    
    this.reconnectInterval = setTimeout(() => {
      if (this.gameId && this.callback) {
        this.connect(this.gameId, this.callback);
      }
      this.reconnectInterval = null;
    }, 3000);
  }

  subscribeToGame(gameId: string, callback: (data: any) => void) {
    this.connect(gameId, callback);
  }

  unsubscribeFromGame(gameId: string) {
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

  disconnect() {
    this.unsubscribeFromGame('');
  }
}

export default new WebSocketService();