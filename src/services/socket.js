import { io } from 'socket.io-client';
import { SOCKET_URL, IS_MOCK } from './api';
let socket = null;
export const connectSocket = (token, onNotification) => {
  disconnectSocket();
  if (IS_MOCK) return null; // no live server in frontend-only mode
  socket = io(SOCKET_URL, { auth: { token }, transports: ['websocket', 'polling'] });
  socket.on('notification', onNotification);
  return socket;
};
export const disconnectSocket = () => { if (socket) { socket.disconnect(); socket = null; } };
