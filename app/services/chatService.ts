import { io, Socket } from 'socket.io-client';
import { Platform } from 'react-native';

const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'https://landfinder-api.fly.dev';
// Socket.io runs on port 3002 locally, same host in production
const SOCKET_URL = API_BASE.includes('localhost')
  ? API_BASE.replace('3001', '3002')
  : API_BASE;

let socket: Socket | null = null;

export function connectSocket(token: string): Socket {
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  socket.on('connect', () => {
    console.log('[CHAT] Socket connected');
    socket?.emit('join_rooms');
  });

  socket.on('connect_error', (err) => {
    console.warn('[CHAT] Socket connection error:', err.message);
  });

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

export function getSocket(): Socket | null {
  return socket;
}

// REST API helpers
async function chatFetch(path: string, token: string, options: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export async function createOrGetRoom(
  token: string,
  recipientId: string,
  propertyId?: string,
  dealId?: string
): Promise<{ roomId: string; isNew: boolean }> {
  return chatFetch('/chat/rooms', token, {
    method: 'POST',
    body: JSON.stringify({ recipientId, propertyId, dealId }),
  });
}

export async function getRooms(token: string): Promise<{ rooms: any[] }> {
  return chatFetch('/chat/rooms', token);
}

export async function getMessages(
  token: string,
  roomId: string,
  limit = 50
): Promise<{ messages: any[] }> {
  return chatFetch(`/chat/rooms/${roomId}/messages?limit=${limit}`, token);
}

export async function sendMessageREST(
  token: string,
  roomId: string,
  body: string
): Promise<{ message: any }> {
  return chatFetch(`/chat/rooms/${roomId}/messages`, token, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}
