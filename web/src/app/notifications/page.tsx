'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { 
  Bell, 
  Gear, 
  MagnifyingGlass, 
  Funnel, 
  Check, 
  CheckSquare, 
  Chat, 
  List, 
  X,
  Chats,
  At
} from '@phosphor-icons/react';

interface NotificationItem {
  _id: string;
  recipient: string;
  sender: string;
  senderName: string;
  type: 'mention' | 'mention_all' | 'task_deadline' | 'system';
  title: string;
  content: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'mentions' | 'threads'>('all');
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  const loadNotifications = async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      console.error('[Activity] Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAllAsRead = async () => {
    try {
      await api.markAllNotificationsAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('[Activity] Mark read-all error:', err);
    }
  };

  const handleNotificationClick = async (notif: NotificationItem) => {
    try {
      if (!notif.isRead) {
        await api.markNotificationAsRead(notif._id);
        setNotifications(prev => prev.map(n => n._id === notif._id ? { ...n, isRead: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
      router.push(notif.link);
    } catch (err) {
      console.error('[Activity] Mark read error:', err);
      router.push(notif.link);
    }
  };

  // Group notifications by Date
  const groupNotificationsByDate = (items: NotificationItem[]) => {
    const groups: Record<string, NotificationItem[]> = {};
    
    items.forEach(item => {
      const date = new Date(item.createdAt);
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(today.getDate() - 1);

      let dateString = '';
      if (date.toDateString() === today.toDateString()) {
        dateString = 'Hôm nay';
      } else if (date.toDateString() === yesterday.toDateString()) {
        dateString = 'Hôm qua';
      } else {
        dateString = date.toLocaleDateString('vi-VN', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });
      }

      if (!groups[dateString]) {
        groups[dateString] = [];
      }
      groups[dateString].push(item);
    });

    return groups;
  };

  // Filters logic
  const filteredNotifications = notifications.filter(item => {
    // 1. Tab filter
    if (activeTab === 'mentions' && item.type !== 'mention' && item.type !== 'mention_all') return false;
    if (activeTab === 'threads' && item.type === 'system') return false; // assuming system notifications are not threads

    // 2. Unread filter
    if (onlyUnread && item.isRead) return false;

    // 3. Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchTitle = item.title.toLowerCase().includes(query);
      const matchContent = item.content.toLowerCase().includes(query);
      const matchSender = item.senderName.toLowerCase().includes(query);
      return matchTitle || matchContent || matchSender;
    }

    return true;
  });

  const grouped = groupNotificationsByDate(filteredNotifications);

  return (
    <DashboardLayout>
      <div className="flex flex-col h-full w-full bg-[#1e152a] text-slate-100 font-sans">
        {/* Header Block */}
        <div className="flex flex-col border-b border-white/5 p-4 shrink-0 bg-[#251b33]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black text-white tracking-wide">Activity</h1>
              <Gear className="h-4 w-4 text-slate-400 hover:text-white cursor-pointer" />
            </div>
            {unreadCount > 0 && (
              <button 
                onClick={handleMarkAllAsRead}
                className="text-xs font-bold text-purple-400 hover:text-purple-300 transition-colors flex items-center gap-1 cursor-pointer bg-purple-500/10 border border-purple-500/20 px-2.5 py-1 rounded-lg"
              >
                <Check className="h-3.5 w-3.5" />
                Đánh dấu tất cả đã đọc
              </button>
            )}
          </div>

          {/* Sub tabs list exactly like Slack */}
          <div className="flex items-center gap-6 mt-4 border-b border-white/5 pb-0.5">
            <button 
              onClick={() => setActiveTab('all')}
              className={`text-xs font-extrabold pb-2 border-b-2 transition-all cursor-pointer ${
                activeTab === 'all' ? 'border-purple-500 text-white' : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              All
            </button>
            <button 
              onClick={() => setActiveTab('mentions')}
              className={`text-xs font-extrabold pb-2 border-b-2 transition-all cursor-pointer ${
                activeTab === 'mentions' ? 'border-purple-500 text-white' : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              @ Mentions
            </button>
            <button 
              onClick={() => setActiveTab('threads')}
              className={`text-xs font-extrabold pb-2 border-b-2 transition-all cursor-pointer ${
                activeTab === 'threads' ? 'border-purple-500 text-white' : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              Threads
            </button>
          </div>

          {/* Filters Panel */}
          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setOnlyUnread(!onlyUnread)}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                  onlyUnread 
                    ? 'bg-purple-500/20 border-purple-500/40 text-purple-300' 
                    : 'border-white/5 bg-white/2.5 text-slate-400 hover:text-white'
                }`}
              >
                Unreads
              </button>
              <div className="relative flex items-center">
                <input
                  type="text"
                  placeholder="Lọc hoạt động..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-black/25 border border-white/5 rounded-lg pl-8 pr-3 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500/40 w-44 sm:w-56 font-semibold"
                />
                <MagnifyingGlass className="absolute left-2.5 h-3.5 w-3.5 text-slate-500" />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-2.5 text-slate-500 hover:text-white">
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Activity notifications stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3 text-slate-500">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-t-purple-500 border-white/10"></div>
              <span className="text-xs font-bold">Đang tải hoạt động...</span>
            </div>
          ) : Object.keys(grouped).length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-2">
              <Bell className="h-10 w-10 text-slate-600" />
              <p className="text-xs font-bold">Không có hoạt động nào được tìm thấy</p>
            </div>
          ) : (
            Object.keys(grouped).map(dateKey => (
              <div key={dateKey} className="space-y-3">
                {/* Date separator line block */}
                <div className="relative flex items-center justify-center my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/5"></div>
                  </div>
                  <span className="relative bg-[#1e152a] px-3.5 text-[10px] uppercase font-black text-slate-500 tracking-wider">
                    {dateKey}
                  </span>
                </div>

                {/* Notifications items in group */}
                <div className="space-y-2.5">
                  {grouped[dateKey].map(notif => {
                    const isAll = notif.type === 'mention_all';
                    
                    return (
                      <div 
                        key={notif._id}
                        onClick={() => handleNotificationClick(notif)}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer relative group flex items-start gap-3.5 ${
                          notif.isRead 
                            ? 'bg-[#181123] border-white/5 opacity-70 hover:opacity-100' 
                            : 'bg-[#291e3b] border-purple-500/25 shadow-[0_0_12px_rgba(168,85,247,0.05)] hover:border-purple-500/40'
                        }`}
                      >
                        {/* Sender Initial Bubble */}
                        <div className="h-8 w-8 rounded-lg bg-purple-500/10 border border-purple-500/20 text-xs font-black text-purple-300 flex items-center justify-center shrink-0">
                          {notif.senderName.slice(0, 2).toUpperCase()}
                        </div>

                        {/* Notification content block */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-xs font-black text-white group-hover:text-purple-300 transition-colors">
                              {notif.senderName}
                            </span>
                            <span className="text-[10px] text-slate-500 font-semibold shrink-0">
                              {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>

                          <div className="text-[10px] text-purple-400 font-bold mt-0.5">
                            {isAll 
                              ? `📢 Channel mention in #${notif.title.split('#')[1] || 'general'}` 
                              : `💬 Mention in #${notif.title.split('#')[1] || 'general'}`}
                          </div>

                          {/* Preview message parsing custom mention tag highlight color styling */}
                          <p className="text-xs text-slate-300 mt-1.5 font-medium leading-relaxed break-words">
                            {notif.content.includes('@') ? (
                              // highlight mention tag pattern with soft amber/purple glow
                              notif.content.split(' ').map((word, i) => {
                                if (word.startsWith('@')) {
                                  return (
                                    <span key={i} className="bg-amber-500/20 text-amber-300 font-bold px-1 rounded mx-0.5">
                                      {word}
                                    </span>
                                  );
                                }
                                return word + ' ';
                              })
                            ) : (
                              notif.content
                            )}
                          </p>
                        </div>

                        {/* Blue pulse dot for unread status */}
                        {!notif.isRead && (
                          <div className="h-2 w-2 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.8)] animate-pulse shrink-0 self-center" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
