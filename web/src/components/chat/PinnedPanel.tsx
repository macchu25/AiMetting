'use client';

import React from 'react';
import { PushPin, X } from '@phosphor-icons/react';
import { ProjectMessage } from './types';
import { AvatarWithStatus } from '../shared/AvatarWithStatus';

interface PinnedPanelProps {
  showPinnedPanel: boolean;
  setShowPinnedPanel: (show: boolean) => void;
  pinnedMessages: ProjectMessage[];
  handlePinMessage: (messageId: string) => void;
  formatTime: (iso: string) => string;
  renderFormattedMessage: (text: string) => React.ReactNode;
}

export function PinnedPanel({
  showPinnedPanel,
  setShowPinnedPanel,
  pinnedMessages,
  handlePinMessage,
  formatTime,
  renderFormattedMessage,
}: PinnedPanelProps) {
  if (!showPinnedPanel) return null;

  return (
    <div className="mx-4 my-2 rounded-xl border border-[#a855f7]/20 bg-[#1a0f2e]/90 backdrop-blur-md shadow-2xl shrink-0 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5">
        <div className="flex items-center gap-2">
          <PushPin className="h-3.5 w-3.5 text-[#a855f7]" weight="fill" />
          <span className="text-xs font-black text-white">Tin nhắn đã ghim</span>
          <span className="text-[9px] font-bold text-[#a855f7] bg-[#a855f7]/15 px-1.5 py-0.5 rounded-full">{pinnedMessages.length}</span>
        </div>
        <button onClick={() => setShowPinnedPanel(false)} className="text-slate-400 hover:text-white cursor-pointer transition-colors">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="max-h-52 overflow-y-auto flex flex-col divide-y divide-white/4">
        {pinnedMessages.length === 0 ? (
          <div className="p-4 text-xs text-slate-500 text-center">Chưa có tin nhắn nào được ghim</div>
        ) : pinnedMessages.map((msg) => (
          <div key={msg._id} className="flex items-start gap-3 px-4 py-2.5 hover:bg-white/3 transition-colors group/pinned">
            <AvatarWithStatus name={msg.senderName} size="xs" />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-1.5 mb-0.5">
                <span className="text-[10px] font-black text-white">{msg.senderName}</span>
                <span className="text-[8px] text-slate-500">{formatTime(msg.createdAt)}</span>
              </div>
              <div className="text-[10px] text-slate-300 leading-relaxed line-clamp-2">{renderFormattedMessage(msg.message)}</div>
            </div>
            <button
              onClick={() => handlePinMessage(msg._id)}
              className="opacity-0 group-hover/pinned:opacity-100 p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-400/10 transition-all cursor-pointer shrink-0"
              title="Bỏ ghim"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
