import { io } from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
  }

  connect(userId) {
    if (this.socket) {
      this.disconnect();
    }

    // Connect through the API tunnel instead of directly to backend
    const tunnelUrl = process.env.REACT_APP_tunnelUrl || 'https://endpoints-tunnel.vercel.app';
    
    this.socket = io(tunnelUrl, {
      transports: ['websocket', 'polling'],
      upgrade: true,
      autoConnect: true
    });

    this.socket.on('connect', () => {
      console.log('🔌 Connected to Socket.IO server:', this.socket.id);
      this.isConnected = true;
      
      // Join student room
      if (userId) {
        this.socket.emit('join-student', userId);
        console.log('🎓 Joined student room:', userId);
      }
    });

    this.socket.on('disconnect', () => {
      console.log('🔌 Disconnected from Socket.IO server');
      this.isConnected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('🔌 Socket connection error:', error);
      this.isConnected = false;
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      console.log('🔌 Socket disconnected manually');
    }
  }

  // Listen for new replies from schools
  onNewReply(callback) {
    if (this.socket) {
      this.socket.on('new-reply', callback);
    }
  }

  // Remove reply listener
  offNewReply() {
    if (this.socket) {
      this.socket.off('new-reply');
    }
  }

  // Check connection status
  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      socketId: this.socket?.id || null
    };
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService;