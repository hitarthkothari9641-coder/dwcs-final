// Socket.IO singleton — safe to call from any 'use client' component
import { io, Socket } from 'socket.io-client';

const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ||
  (process.env.NODE_ENV === 'development' ? 'http://localhost:4000' : '');

let _socket: Socket | null = null;
let _currentToken: string | undefined;

/**
 * Returns a persistent Socket.IO connection.
 * Creates one on first call; reuses it across route changes.
 * Reconnects automatically on network loss.
 */
export function getSocket(token?: string): Socket {
  // If token changed (e.g. after login) or socket was disconnected, recreate
  if (_socket && _currentToken !== token) {
    _socket.disconnect();
    _socket = null;
  }

  if (!_socket) {
    _currentToken = token;
    const socketUrl = WS_URL || (typeof window !== 'undefined' ? window.location.origin : '');
    _socket = io(socketUrl, {
      auth: token ? { token } : {},
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
      transports: ['websocket', 'polling'],
      // Don't auto-connect — connect() is called below
      autoConnect: true,
    });
  }

  return _socket;
}

/** Hard-disconnect and destroy the socket (call on logout) */
export function destroySocket(): void {
  _socket?.disconnect();
  _socket = null;
  _currentToken = undefined;
}
