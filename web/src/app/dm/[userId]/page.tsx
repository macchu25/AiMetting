'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import { api } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { getSocket } from '@/lib/socket';
import { PaperPlaneRight, ArrowLeft } from '@phosphor-icons/react';

interface DmMessage {
  _id: string;
  conversationId: string;
  sender: string;
  senderName: string;
  receiver: string;
  message: string;
  createdAt: string;
}

function getAvatarGradient(name: string) {
  const gradients = [
    'from-violet-500 to-purple-700',
    'from-blue-500 to-cyan-600',
    'from-emerald-500 to-teal-600',
    'from-orange-500 to-amber-600',
    'from-rose-500 to-pink-600',
    'from-indigo-500 to-blue-600',
  ];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return gradients[Math.abs(h) % gradients.length];
}

export default function DmPage() {
  const params = useParams();
  const router = useRouter();
  const otherUserId = params.userId as string;
  const { user, activeWorkspace } = useAuth();

  const [otherUser, setOtherUser] = useState<{ name: string; statusEmoji?: string; statusText?: string } | null>(null);
  const [messages, setMessages] = useState<DmMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Find otherUser info from workspace members
  useEffect(() => {
    if (activeWorkspace?.members) {
      for (const m of activeWorkspace.members) {
        const u = m.user && typeof m.user === 'object' ? m.user : m;
        const id = u._id || u.id;
        if (id === otherUserId) {
          setOtherUser({ name: u.name, statusEmoji: u.statusEmoji, statusText: u.statusText });
          break;
        }
      }
    }
  }, [activeWorkspace?._id, otherUserId]);

  // Load messages
  const loadMessages = useCallback(async () => {
    if (!activeWorkspace?._id || !otherUserId) return;
    setLoading(true);
    try {
      const msgs = await api.getDmMessages(otherUserId, activeWorkspace._id);
      setMessages(msgs);
    } catch (err) {
      console.error('[DM page] load error:', err);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id, otherUserId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  // Socket — listen for new DMs in this conversation
  useEffect(() => {
    if (!user?.id) return;
    const socket = getSocket();
    const handler = (msg: DmMessage) => {
      const isRelevant =
        (msg.sender === user.id && msg.receiver === otherUserId) ||
        (msg.sender === otherUserId && msg.receiver === user.id);
      if (!isRelevant) return;
      setMessages(prev => {
        if (prev.some(m => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    };
    socket.on('dm-message', handler);
    return () => { socket.off('dm-message', handler); };
  }, [user?.id, otherUserId]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (!loading) {
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }
  }, [messages, loading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeWorkspace?._id || sending) return;
    const text = input.trim();
    setInput('');
    setSending(true);
    try {
      await api.sendDm(otherUserId, text, activeWorkspace._id);
    } catch (err) {
      console.error('[DM page] send error:', err);
      setInput(text);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e as any);
    }
  };

  // Group messages by date
  const groupedMessages: { date: string; msgs: DmMessage[] }[] = [];
  messages.forEach(msg => {
    const d = new Date(msg.createdAt).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
    const last = groupedMessages[groupedMessages.length - 1];
    if (last && last.date === d) last.msgs.push(msg);
    else groupedMessages.push({ date: d, msgs: [msg] });
  });

  const displayName = otherUser?.name || 'Người dùng';
  const initials = displayName.slice(0, 2).toUpperCase();
  const avatarGrad = getAvatarGradient(displayName);

  return (
    <DashboardLayout>
      <div className="flex flex-col h-full bg-[#100d14]">

        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-white/8 shrink-0 bg-[#13101a]/80 backdrop-blur-sm">
          <button
            onClick={() => router.back()}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer mr-1"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="relative shrink-0">
            <div className={`h-9 w-9 rounded-xl bg-gradient-to-tr ${avatarGrad} flex items-center justify-center text-sm font-black text-white shadow-md`}>
              {initials}
            </div>
            {otherUser?.statusEmoji && (
              <span className="absolute -top-1.5 -right-1.5 text-[11px] bg-[#13101a] rounded-full p-0.5 border border-white/10 leading-none">
                {otherUser.statusEmoji}
              </span>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-black text-white truncate">{displayName}</h1>
            {otherUser?.statusText ? (
              <p className="text-[10px] text-slate-400 truncate">{otherUser.statusText}</p>
            ) : (
              <p className="text-[10px] text-slate-500">Tin nhắn riêng</p>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-t-[#a855f7] border-white/10" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center py-10">
              <div className={`h-20 w-20 rounded-2xl bg-gradient-to-tr ${avatarGrad} flex items-center justify-center text-3xl font-black text-white shadow-xl`}>
                {initials}
              </div>
              <div>
                <p className="text-white font-black text-lg">{displayName}</p>
                <p className="text-slate-400 text-sm mt-1">Đây là khởi đầu cuộc trò chuyện của bạn với <strong className="text-white">{displayName}</strong></p>
              </div>
            </div>
          ) : (
            groupedMessages.map(group => (
              <div key={group.date}>
                {/* Date divider */}
                <div className="flex items-center gap-3 my-4">
                  <div className="flex-1 h-px bg-white/8" />
                  <span className="text-[10px] font-bold text-slate-500 shrink-0">{group.date}</span>
                  <div className="flex-1 h-px bg-white/8" />
                </div>

                {group.msgs.map((msg, idx) => {
                  const isMe = msg.sender === user?.id;
                  const prevMsg = group.msgs[idx - 1];
                  const showHeader = !prevMsg || prevMsg.sender !== msg.sender;
                  const time = new Date(msg.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                  const senderName = isMe ? (user?.name || 'Bạn') : displayName;
                  const grad = getAvatarGradient(senderName);

                  return (
                    <div
                      key={msg._id}
                      className={`flex items-end gap-3 group ${isMe ? 'flex-row-reverse' : 'flex-row'} ${showHeader ? 'mt-4' : 'mt-1'}`}
                    >
                      {/* Avatar */}
                      {showHeader ? (
                        <div className={`h-8 w-8 rounded-xl bg-gradient-to-tr ${grad} flex items-center justify-center text-[10px] font-black text-white shrink-0 mb-0.5`}>
                          {senderName.slice(0, 2).toUpperCase()}
                        </div>
                      ) : (
                        <div className="w-8 shrink-0" />
                      )}

                      {/* Bubble + meta */}
                      <div className={`max-w-[65%] flex flex-col gap-0.5 ${isMe ? 'items-end' : 'items-start'}`}>
                        {showHeader && (
                          <div className={`flex items-baseline gap-2 px-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                            <span className="text-[11px] font-black text-slate-300">{isMe ? 'Bạn' : displayName}</span>
                            <span className="text-[9px] text-slate-600">{time}</span>
                          </div>
                        )}
                        <div className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed break-words ${
                          isMe
                            ? 'bg-[#a855f7] text-white rounded-tr-sm shadow-lg shadow-purple-900/30'
                            : 'bg-[#1e1726] text-slate-200 rounded-tl-sm border border-white/6'
                        }`}>
                          {msg.message}
                        </div>
                        {!showHeader && (
                          <span className="text-[8px] text-slate-700 px-1 opacity-0 group-hover:opacity-100 transition-opacity">{time}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="px-4 pb-4 pt-2 shrink-0">
          <form onSubmit={handleSend} className="flex items-center gap-3 bg-[#1a1424] border border-white/10 rounded-2xl px-4 py-3 focus-within:border-[#a855f7]/50 transition-colors shadow-xl">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Nhắn tin ${displayName}...`}
              className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none"
              disabled={sending}
              autoFocus
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="h-8 w-8 rounded-xl bg-[#a855f7] hover:bg-[#9333ea] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all cursor-pointer shrink-0 hover:scale-105 active:scale-95"
            >
              {sending ? (
                <div className="h-3.5 w-3.5 animate-spin rounded-full border border-t-white border-white/30" />
              ) : (
                <PaperPlaneRight className="h-4 w-4 text-white" weight="fill" />
              )}
            </button>
          </form>
          <p className="text-[9px] text-slate-600 text-center mt-1.5">Enter để gửi</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
