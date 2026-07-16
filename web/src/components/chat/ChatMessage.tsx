'use client';

import React from 'react';
import { Smiley, ArrowBendUpLeft, PushPin, SpeakerHigh, PencilSimple, Trash, Check } from '@phosphor-icons/react';
import { ProjectMessage } from './types';
import { AvatarWithStatus } from '../shared/AvatarWithStatus';

const POPULAR_EMOJIS = ['👍', '❤️', '🔥', '😂', '😮', '😢', '🙏', '👏', '🎉', '🚀', '👀', '✨', '💯', '✅', '❌'];

interface ChatMessageProps {
  msg: ProjectMessage;
  isGrouped: boolean;
  user: any;
  isOwner: boolean;
  hoveredMessageId: string | null;
  setHoveredMessageId: (id: string | null) => void;
  editingMessageId: string | null;
  setEditingMessageId: (id: string | null) => void;
  editingText: string;
  setEditingText: (text: string) => void;
  deletingMessageId: string | null;
  pinningMessageId: string | null;
  speakingMsgId: string | null;
  emojiPickerForMessage: string | null;
  setEmojiPickerForMessage: React.Dispatch<React.SetStateAction<string | null>>;
  handleToggleReaction: (messageId: string, emoji: string) => void;
  handleEditMessage: (messageId: string) => void;
  handleDeleteMessage: (messageId: string) => void;
  handlePinMessage: (messageId: string) => void;
  handleSpeakText: (messageId: string, text: string) => void;
  setActiveThreadParent: (msg: ProjectMessage) => void;
  loadThreadReplies: (messageId: string) => void;
  renderFormattedMessage: (text: string) => React.ReactNode;
  renderMessageAttachments: (msg: ProjectMessage) => React.ReactNode;
  renderMessageReactions: (msg: ProjectMessage) => React.ReactNode;
  formatTime: (iso: string) => string;
  stripHtml: (html: string) => string;
}

export function ChatMessage({
  msg,
  isGrouped,
  user,
  isOwner,
  hoveredMessageId,
  setHoveredMessageId,
  editingMessageId,
  setEditingMessageId,
  editingText,
  setEditingText,
  deletingMessageId,
  pinningMessageId,
  speakingMsgId,
  emojiPickerForMessage,
  setEmojiPickerForMessage,
  handleToggleReaction,
  handleEditMessage,
  handleDeleteMessage,
  handlePinMessage,
  handleSpeakText,
  setActiveThreadParent,
  loadThreadReplies,
  renderFormattedMessage,
  renderMessageAttachments,
  renderMessageReactions,
  formatTime,
  stripHtml,
}: ChatMessageProps) {
  const isHovered = hoveredMessageId === msg._id;
  const timeStr = formatTime(msg.createdAt);

  const toolbar = isHovered && editingMessageId !== msg._id && (
    <div className="absolute right-4 -top-3.5 z-10 flex items-center gap-1 bg-[#1a1c29]/95 border border-white/10 rounded-lg p-1 shadow-lg shadow-black/30 backdrop-blur-md">
      {/* Quick emoji reactions */}
      <button onClick={() => handleToggleReaction(msg._id, '👍')} className="p-1 rounded hover:bg-white/10 text-xs transition-colors cursor-pointer">👍</button>
      <button onClick={() => handleToggleReaction(msg._id, '❤️')} className="p-1 rounded hover:bg-white/10 text-xs transition-colors cursor-pointer">❤️</button>
      <button onClick={() => handleToggleReaction(msg._id, '🔥')} className="p-1 rounded hover:bg-white/10 text-xs transition-colors cursor-pointer">🔥</button>
      
      {/* More emojis popup */}
      <div className="relative">
        <button
          onClick={() => setEmojiPickerForMessage(v => v === msg._id ? null : msg._id)}
          className="p-1.5 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
          title="Thêm reaction"
        >
          <Smiley className="h-3 w-3" />
        </button>
        {emojiPickerForMessage === msg._id && (
          <div className="absolute right-0 top-6 z-30 bg-[#1a1c29] border border-white/10 rounded-xl p-2 shadow-2xl flex flex-wrap gap-1 w-48 animate-fade-in">
            {POPULAR_EMOJIS.map(em => (
              <button
                key={em}
                onClick={() => { handleToggleReaction(msg._id, em); setEmojiPickerForMessage(null); }}
                className="p-1.5 rounded hover:bg-white/10 text-sm transition-colors cursor-pointer"
              >
                {em}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="w-px h-3 bg-white/10 mx-1"></div>

      {/* Reply button */}
      <button 
        onClick={() => {
          setActiveThreadParent(msg);
          loadThreadReplies(msg._id);
        }}
        className="p-1.5 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
        title="Phản hồi"
      >
        <ArrowBendUpLeft className="h-3 w-3" />
      </button>

      {/* Pin button */}
      <button
        onClick={() => handlePinMessage(msg._id)}
        disabled={pinningMessageId === msg._id}
        className={`p-1.5 rounded transition-colors cursor-pointer disabled:opacity-50 ${
          msg.isPinned
            ? 'bg-[#a855f7]/20 text-[#a855f7] hover:bg-[#a855f7]/30'
            : 'hover:bg-[#a855f7]/10 text-slate-400 hover:text-[#a855f7]'
        }`}
        title={msg.isPinned ? 'Bỏ ghim' : 'Ghim tin nhắn'}
      >
        <PushPin className="h-3 w-3" weight={msg.isPinned ? 'fill' : 'regular'} />
      </button>

      {/* Speaker (Read Text) button */}
      <button
        onClick={() => handleSpeakText(msg._id, msg.message)}
        className={`p-1.5 rounded transition-all duration-200 cursor-pointer ${
          speakingMsgId === msg._id
            ? 'bg-amber-500/20 text-amber-400 animate-pulse hover:bg-amber-500/30'
            : 'hover:bg-[#a855f7]/10 text-slate-400 hover:text-amber-400'
        }`}
        title={speakingMsgId === msg._id ? 'Dừng đọc tin nhắn' : 'Đọc tin nhắn bằng AI'}
      >
        <SpeakerHigh className="h-3 w-3" weight={speakingMsgId === msg._id ? 'fill' : 'regular'} />
      </button>

      {(msg.sender === user?.id || isOwner) && (
        <>
          <div className="w-px h-3 bg-white/10 mx-0.5"></div>
          {msg.sender === user?.id && (
            <button
              onClick={() => { setEditingMessageId(msg._id); setEditingText(stripHtml(msg.message)); }}
              className="p-1.5 rounded hover:bg-[#a855f7]/20 text-slate-400 hover:text-[#a855f7] transition-colors cursor-pointer"
              title="Chỉnh sửa"
            >
              <PencilSimple className="h-3 w-3" />
            </button>
          )}
          <button
            onClick={() => handleDeleteMessage(msg._id)}
            disabled={deletingMessageId === msg._id}
            className="p-1.5 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors cursor-pointer disabled:opacity-50"
            title="Xóa tin nhắn"
          >
            <Trash className="h-3 w-3" />
          </button>
        </>
      )}
    </div>
  );

  if (isGrouped) {
    return (
      <div 
        onMouseEnter={() => setHoveredMessageId(msg._id)}
        onMouseLeave={() => setHoveredMessageId(null)}
        className="group flex items-start pl-16 pr-4 py-1 hover:bg-white/3 transition-colors relative rounded-lg"
      >
        <span className="absolute left-3.5 top-1.5 opacity-0 group-hover:opacity-100 text-[8.5px] text-slate-500 font-bold select-none transition-opacity duration-150">
          {timeStr}
        </span>
        <div className="flex flex-col w-full">
          {editingMessageId === msg._id ? (
            <div className="flex flex-col gap-2 mt-1">
              <textarea
                autoFocus
                className="w-full text-sm bg-[#1a1c29] border border-[#a855f7]/40 rounded-lg px-3 py-2 text-slate-100 resize-none focus:outline-none focus:border-[#a855f7]/70"
                rows={3}
                value={editingText}
                onChange={e => setEditingText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleEditMessage(msg._id); }
                  if (e.key === 'Escape') { setEditingMessageId(null); setEditingText(''); }
                }}
              />
              <div className="flex items-center gap-2">
                <button onClick={() => handleEditMessage(msg._id)} className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#a855f7] hover:bg-[#9333ea] text-white text-xs font-bold transition-colors cursor-pointer">
                  <Check className="h-3 w-3" /> Lưu
                </button>
                <button onClick={() => { setEditingMessageId(null); setEditingText(''); }} className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold transition-colors cursor-pointer">
                  Hủy
                </button>
                <span className="text-[10px] text-slate-500">Enter để lưu • Esc để hủy</span>
              </div>
            </div>
          ) : (
            <div className="text-sm text-slate-200 leading-relaxed w-full">
              {renderFormattedMessage(msg.message)}
              {msg.isEdited && <span className="text-[9px] text-slate-500 ml-1.5 italic">(đã chỉnh sửa)</span>}
            </div>
          )}
          {renderMessageAttachments(msg)}
          {renderMessageReactions(msg)}
          {msg.replyCount ? msg.replyCount > 0 && (
            <button 
              onClick={() => {
                setActiveThreadParent(msg);
                loadThreadReplies(msg._id);
              }}
              className="flex items-center gap-1.5 text-[10px] text-[#0ea5e9] hover:text-[#38bdf8] font-bold mt-1 py-0.5 px-2 rounded-lg bg-[#0ea5e9]/5 hover:bg-[#0ea5e9]/10 border border-[#0ea5e9]/10 transition-colors w-fit cursor-pointer"
            >
              <ArrowBendUpLeft className="h-3 w-3" />
              <span>{msg.replyCount} câu trả lời</span>
            </button>
          ) : null}
        </div>
        {toolbar}
      </div>
    );
  }

  return (
    <div 
      onMouseEnter={() => setHoveredMessageId(msg._id)}
      onMouseLeave={() => setHoveredMessageId(null)}
      className="flex items-start gap-3 px-4 pt-3.5 pb-1.5 hover:bg-white/3 transition-colors relative rounded-lg"
    >
      <AvatarWithStatus name={msg.senderName} size="sm" />
      <div className="flex-1 overflow-hidden">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-black text-white hover:underline cursor-pointer">{msg.senderName}</span>
          <span className="text-[9px] text-slate-500 font-bold">{timeStr}</span>
        </div>
        {editingMessageId === msg._id ? (
          <div className="flex flex-col gap-2 mt-1">
            <textarea
              autoFocus
              className="w-full text-sm bg-[#1a1c29] border border-[#a855f7]/40 rounded-lg px-3 py-2 text-slate-100 resize-none focus:outline-none focus:border-[#a855f7]/70"
              rows={3}
              value={editingText}
              onChange={e => setEditingText(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleEditMessage(msg._id); }
                if (e.key === 'Escape') { setEditingMessageId(null); setEditingText(''); }
              }}
            />
            <div className="flex items-center gap-2">
              <button onClick={() => handleEditMessage(msg._id)} className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#a855f7] hover:bg-[#9333ea] text-white text-xs font-bold transition-colors cursor-pointer">
                <Check className="h-3 w-3" /> Lưu
              </button>
              <button onClick={() => { setEditingMessageId(null); setEditingText(''); }} className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold transition-colors cursor-pointer">
                Hủy
              </button>
              <span className="text-[10px] text-slate-500">Enter để lưu • Esc để hủy</span>
            </div>
          </div>
        ) : (
          <div className="text-sm text-slate-200 mt-1 leading-relaxed w-full">
            {renderFormattedMessage(msg.message)}
            {msg.isEdited && <span className="text-[9px] text-slate-500 ml-1.5 italic">(đã chỉnh sửa)</span>}
          </div>
        )}
        {renderMessageAttachments(msg)}
        {renderMessageReactions(msg)}
        {msg.replyCount ? msg.replyCount > 0 && (
          <button 
            onClick={() => {
              setActiveThreadParent(msg);
              loadThreadReplies(msg._id);
            }}
            className="flex items-center gap-1.5 text-[10px] text-[#0ea5e9] hover:text-[#38bdf8] font-bold mt-2 py-0.5 px-2 rounded-lg bg-[#0ea5e9]/5 hover:bg-[#0ea5e9]/10 border border-[#0ea5e9]/10 transition-colors w-fit cursor-pointer"
          >
            <ArrowBendUpLeft className="h-3 w-3" />
            <span>{msg.replyCount} câu trả lời</span>
          </button>
        ) : null}
      </div>
      {toolbar}
    </div>
  );
}
