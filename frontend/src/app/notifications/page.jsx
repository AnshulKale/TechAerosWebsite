'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getNotifications, markNotificationAsRead } from '@/lib/api';
import {
  Bell, Check, CheckCheck, Flag, MessageSquare,
  ShoppingBag, Star, ChevronRight, Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

// ─── Notification icon mapping ────────────────────────────────────────────────
// Derives an icon from the notification message text.
// Each case maps a keyword in the message to an icon and colour pair.
function NotifIcon({ message }) {
  const m = message.toLowerCase();
  if (m.includes('report')) return <Flag className="h-5 w-5 text-red-400" />;
  if (m.includes('review') || m.includes('rating') || m.includes('star'))
    return <Star className="h-5 w-5 text-amber-400" />;
  if (m.includes('purchase') || m.includes('order') || m.includes('sale'))
    return <ShoppingBag className="h-5 w-5 text-emerald-400" />;
  return <MessageSquare className="h-5 w-5 text-blue-400" />;
}

// ─── Single notification row ──────────────────────────────────────────────────
function NotifRow({ notif, onMarkRead, markingId }) {
  const isUnread = !notif.isRead;
  const isMarking = markingId === notif._id;

  return (
    <div
      className={cn(
        'flex items-start gap-4 px-5 py-4 border-b transition-colors last:border-0',
        'hover:bg-accent/40',
        isUnread && 'bg-blue-950/30 border-l-4 border-l-blue-500',
        !isUnread && 'border-l-4 border-l-transparent',
      )}
    >
      {/* Icon */}
      <div className="mt-0.5 shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
        <NotifIcon message={notif.message} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className={cn('text-sm leading-relaxed', isUnread ? 'font-semibold' : 'font-normal text-muted-foreground')}>
          {notif.message}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {notif.link && (
          <Button asChild variant="ghost" size="icon" className="h-8 w-8" title="View">
            <Link href={notif.link}>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </Button>
        )}
        {isUnread && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 hover:bg-green-500/10 hover:text-green-400"
            title="Mark as read"
            disabled={isMarking}
            onClick={() => onMarkRead(notif._id)}
          >
            {isMarking
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <Check className="h-4 w-4" />
            }
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── Skeleton loader ──────────────────────────────────────────────────────────
function NotifSkeleton() {
  return Array.from({ length: 5 }).map((_, i) => (
    <div key={i} className="flex items-start gap-4 px-5 py-4 border-b last:border-0">
      <Skeleton className="h-8 w-8 rounded-full shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-24" />
      </div>
    </div>
  ));
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function NotificationsPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount]     = useState(0);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState(null);
  const [tab, setTab]                     = useState('all');     // 'all' | 'unread'
  const [markingId, setMarkingId]         = useState(null);      // ID currently being marked
  const [markingAll, setMarkingAll]       = useState(false);

  // ── Redirect if not logged in ──────────────────────────────────────────────
  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
  }, [authLoading, isAuthenticated, router]);

  // ── Fetch all notifications ────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    try {
      const { data } = await getNotifications();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      setError('Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAuthenticated) fetchAll();
  }, [authLoading, isAuthenticated, fetchAll]);

  // ── Mark one as read ───────────────────────────────────────────────────────
  const handleMarkRead = async (id) => {
    setMarkingId(id);
    // Optimistic update
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
    try {
      await markNotificationAsRead(id);
    } catch {
      toast.error('Could not mark as read. Please try again.');
      // Revert
      fetchAll();
    } finally {
      setMarkingId(null);
    }
  };

  // ── Mark all as read ───────────────────────────────────────────────────────
  const handleMarkAllRead = async () => {
    const unread = notifications.filter(n => !n.isRead);
    if (unread.length === 0) return;
    setMarkingAll(true);
    // Optimistic
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await Promise.all(unread.map(n => markNotificationAsRead(n._id)));
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Could not mark all as read.');
      fetchAll();
    } finally {
      setMarkingAll(false);
    }
  };

  // ── Filtered list ──────────────────────────────────────────────────────────
  const displayed = tab === 'unread'
    ? notifications.filter(n => !n.isRead)
    : notifications;

  if (authLoading) return null;

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Bell className="h-7 w-7" />
            Notifications
          </h1>
          {!loading && (
            <p className="text-muted-foreground mt-1 text-sm">
              {unreadCount > 0
                ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}`
                : 'You\'re all caught up'}
            </p>
          )}
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            disabled={markingAll}
            onClick={handleMarkAllRead}
            className="gap-2"
          >
            {markingAll
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <CheckCheck className="h-4 w-4" />
            }
            Mark all read
          </Button>
        )}
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">
            All
            {!loading && notifications.length > 0 && (
              <span className="ml-2 text-xs text-muted-foreground">
                {notifications.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="unread">
            Unread
            {unreadCount > 0 && (
              <span className="ml-2 text-xs bg-blue-500 text-white rounded-full px-1.5 py-0.5">
                {unreadCount}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* List card */}
      <div className="rounded-xl border bg-card overflow-hidden">
        {loading && <NotifSkeleton />}

        {!loading && error && (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <p className="text-destructive font-medium">{error}</p>
            <Button variant="ghost" size="sm" className="mt-3" onClick={fetchAll}>
              Try again
            </Button>
          </div>
        )}

        {!loading && !error && displayed.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <Bell className="h-10 w-10 text-muted-foreground mb-3" />
            <p className="font-semibold">
              {tab === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {tab === 'unread'
                ? 'Switch to "All" to see your full history.'
                : "When something happens, you'll see it here."}
            </p>
          </div>
        )}

        {!loading && !error && displayed.map(notif => (
          <NotifRow
            key={notif._id}
            notif={notif}
            onMarkRead={handleMarkRead}
            markingId={markingId}
          />
        ))}
      </div>

    </div>
  );
}
