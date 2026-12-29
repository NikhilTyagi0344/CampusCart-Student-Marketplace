import { io } from 'socket.io-client';

let socketInstance = null;

/**
 * Connects or returns the authenticated Socket.IO client using HTTP-only cookies
 * via Vite's WebSocket proxy or configured VITE_SOCKET_URL.
 */
export function connectSocket() {
  if (socketInstance?.connected) {
    return socketInstance;
  }

  // Use same-origin proxy in dev so browser HTTP-only JWT cookies are sent on handshake
  const socketUrl =
    typeof window !== 'undefined' ? window.location.origin : import.meta.env.VITE_SOCKET_URL || '';

  socketInstance = io(socketUrl, {
    withCredentials: true,
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });

  return socketInstance;
}

export function getSocket() {
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
