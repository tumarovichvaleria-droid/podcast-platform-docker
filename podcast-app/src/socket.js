import { io } from 'socket.io-client';


const SOCKET_URL = window.location.origin;

export const socket = io(SOCKET_URL, {
  path: '/socket.io/',
  transports: ['websocket', 'polling']
});