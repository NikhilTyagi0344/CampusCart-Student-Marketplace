import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { connectSocket, disconnectSocket } from '../services/socket';
import useAuthStore from '../store/useAuthStore';
import useNotificationStore from '../store/useNotificationStore';

/**
 * Manages authenticated Socket.IO lifecycle, wiring real-time notification
 * pushes and message badge increments at the application shell level.
 */
export default function useSocket() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const incrementBadgeCount = useAuthStore((s) => s.incrementBadgeCount);
  const pushIncomingNotification = useNotificationStore((s) => s.pushIncomingNotification);

  useEffect(() => {
    if (!isAuthenticated) {
      disconnectSocket();
      return;
    }

    const socket = connectSocket();

    const handleNewNotification = (notification) => {
      pushIncomingNotification(notification);
      if (notification?.title) {
        toast(notification.title, { icon: '🔔' });
      }
    };

    const handleConversationUpdated = () => {
      incrementBadgeCount('unreadMessages', 1);
    };

    socket.on('notification:new', handleNewNotification);
    socket.on('conversation:updated', handleConversationUpdated);

    return () => {
      socket.off('notification:new', handleNewNotification);
      socket.off('conversation:updated', handleConversationUpdated);
    };
  }, [isAuthenticated, incrementBadgeCount, pushIncomingNotification]);
}
