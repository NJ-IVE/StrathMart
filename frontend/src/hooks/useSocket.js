import { useEffect } from 'react';
import { getSocket, disconnectSocket } from '../services/socket';
import { useAuth } from './useAuth';

export function useSocket() {
  const { token } = useAuth();

  useEffect(() => {
    if (!token) return;
    const socket = getSocket();
    if (!socket.connected) {
      socket.connect();
    }
    return () => {
      disconnectSocket();
    };
  }, [token]);

  return getSocket();
}
