'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { getNotifications, markNotificationAsRead } from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bell, Check, Flag, MessageSquare } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

// Helper to get an icon based on the notification message
const getNotificationIcon = (message) => {
  if (message.toLowerCase().includes('report')) {
    return <Flag className="h-5 w-5 text-red-500" />;
  }
  return <MessageSquare className="h-5 w-5 text-blue-500" />;
};

export default function NotificationBell() {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Memoize fetchNotifications to prevent unnecessary re-renders
  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    
    try {
      const { data } = await getNotifications();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;

    fetchNotifications();

    // Use a plain object as a ref so the visibilitychange handler always
    // sees the current interval ID, not a stale closure copy.
    const intervalRef = { current: null };

    const start = () => {
      intervalRef.current = setInterval(fetchNotifications, 5 * 60 * 1000); // 5 min
    };

    // Pause polling while the tab is hidden — no point burning requests
    // the user won't see. Resume (and immediately refresh) when they return.
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchNotifications();
        start();
      } else {
        clearInterval(intervalRef.current);
      }
    };

    const handleExternalUpdate = () => fetchNotifications();

    start();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('notificationsUpdated', handleExternalUpdate);

    return () => {
      clearInterval(intervalRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('notificationsUpdated', handleExternalUpdate);
    };
  }, [fetchNotifications, isAuthenticated]);

  const handleMarkAsRead = async (id) => {
    // Optimistically update UI
    setNotifications(
      notifications.map(n => (n._id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
    
    try {
      await markNotificationAsRead(id);
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
      // Revert optimistic update on failure
      fetchNotifications();
    }
  };

  if (!isAuthenticated) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="end">
        <div className="flex items-center justify-between p-3 border-b">
          <h3 className="font-semibold text-lg">Notifications</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                // Mark all as read functionality (optional)
                notifications.forEach(n => {
                  if (!n.isRead) {
                    handleMarkAsRead(n._id);
                  }
                });
              }}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Mark all read
            </Button>
          )}
        </div>
        <ScrollArea className="h-80">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-4">
                <Bell className="h-12 w-12 mb-2"/>
                <p className="font-semibold">No new notifications</p>
                <p className="text-sm">You're all caught up!</p>
            </div>
          ) : (
            notifications.map(notification => (
              <div
                key={notification._id}
                className={cn(
                  "flex items-start gap-4 p-3 border-b transition-colors hover:bg-accent/50",
                  !notification.isRead && "bg-blue-950/50 border-l-4 border-l-blue-500" // Enhanced unread style
                )}
              >
                <div className="mt-1">
                  {getNotificationIcon(notification.message)}
                </div>
                <div className="flex-1">
                    <p className={cn(
                      "text-sm",
                      !notification.isRead ? "font-semibold" : "font-medium"
                    )}>
                      {notification.message}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                    </p>
                </div>
                {!notification.isRead && (
                    <Button
                        aria-label="Mark as read"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:bg-green-100 hover:text-green-600"
                        onClick={() => handleMarkAsRead(notification._id)}>
                      <Check className="h-4 w-4" />
                    </Button>
                )}
              </div>
            ))
          )}
        </ScrollArea>
        <div className="p-2 text-center border-t">
            <Link href="/notifications" className="text-sm font-medium text-primary hover:underline">
                View all notifications
            </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}