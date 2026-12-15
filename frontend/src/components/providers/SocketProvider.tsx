'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import Cookies from 'js-cookie';
import { toast } from 'sonner';
import { API_URL } from '@/constants/endpoints';
import dayjs from 'dayjs';
import { useNotificationStore } from '@/store/notificationStore';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const token = Cookies.get('accessToken');
    if (!token) return;

    let socketUrl = window.location.origin;
    try {
      socketUrl = new URL(API_URL, window.location.origin).origin;
    } catch {
      socketUrl = window.location.origin;
    }

    const socketInstance = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketInstance.on('connect', () => setIsConnected(true));
    socketInstance.on('disconnect', () => setIsConnected(false));

    socketInstance.on('profileUpdated', (data: any) => {
      const { ma_ho_so, ten_san_pham, action, time, noi_dung } = data;

      let title = 'Cập nhật hồ sơ';
      let description = `Hồ sơ ${ma_ho_so} - ${ten_san_pham} vừa được cập nhật.`;

      if (action === 'THAY_DOI') {
        title = 'Có thay đổi mới trên hồ sơ';
        description = `Hồ sơ ${ma_ho_so} vừa có cập nhật: ${noi_dung || 'N/A'}.`;
      } else if (action === 'UPDATE_LICH_SU') {
        title = 'Cập nhật trạng thái thay đổi';
        description = `Hồ sơ ${ma_ho_so} vừa được cập nhật lịch sử thay đổi.`;
      }

      description += `\nThời gian: ${dayjs(time).format('DD/MM/YYYY HH:mm:ss')}`;

      toast.info(title, { description, duration: 5000 });

      useNotificationStore.getState().addNotification({
        title,
        message: description,
        maHoSo: ma_ho_so,
        link: ma_ho_so ? `/ho-so?id=${data.hoSoId || ''}` : undefined,
      });
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
