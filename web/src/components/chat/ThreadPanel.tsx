'use client';

import React from 'react';
import { X, Paperclip, TextB, TextItalic, Code, PaperPlaneRight } from '@phosphor-icons/react';
import { ProjectMessage } from './types';
import { AvatarWithStatus } from '../shared/AvatarWithStatus';

interface ThreadPanelProps {
  activeThreadParent: ProjectMessage | null;
  setActiveThreadParent: (msg: ProjectMessage | null) => void;
  project: any;
  threadReplies: ProjectMessage[];
  threadSending: boolean;
  threadSelectedFiles: any[];
  setThreadSelectedFiles: React.Dispatch<React.SetStateAction<any[]>>;
  threadActiveFormats: { bold: boolean; italic: boolean; code: boolean };
  executeThreadFormatCommand: (cmd: string) => void;
  handleThreadFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSendReply: (e: React.FormEvent) => void;
  checkThreadActiveFormats: () => void;
  setThreadInput: (val: string) => void;
  renderFormattedMessage: (text: string) => React.ReactNode;
  renderMessageAttachments: (msg: ProjectMessage) => React.ReactNode;
  renderMessageReactions: (msg: ProjectMessage) => React.ReactNode;
  formatTime: (iso: string) => string;
  getAvatarGradient: (name: string) => string;
  threadEditorRef: React.RefObject<HTMLDivElement | null>;
  threadFileInputRef: React.RefObject<HTMLInputElement | null>;
}

export function ThreadPanel({
  activeThreadParent,
  setActiveThreadParent,
  project,
  threadReplies,
  threadSending,
  threadSelectedFiles,
  setThreadSelectedFiles,
  threadActiveFormats,
  executeThreadFormatCommand,
  handleThreadFileChange,
  handleSendReply,
  checkThreadActiveFormats,
  setThreadInput,
  renderFormattedMessage,
  renderMessageAttachments,
  renderMessageReactions,
  formatTime,
  getAvatarGradient,
  threadEditorRef,
  threadFileInputRef,
}: ThreadPanelProps) {
  if (!activeThreadParent) return null;

  return (
    <>
      {/* Thread Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/5 shrink-0 bg-transparent">
        <div className="flex flex-col">
          <span className="text-sm font-black text-white">Luồng thảo luận</span>
          <span className="text-[10px] text-slate-400 font-bold">#{project?.name}</span>
        </div>
        <button 
          onClick={() => setActiveThreadParent(null)} 
          className="text-slate-400 hover:text-white transition-colors cursor-pointer p-1 bg-white/5 rounded-lg hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Replies Scroll Container */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        {/* Parent Message Render */}
        <div className="flex items-start gap-3 p-3 bg-white/3 rounded-xl border border-white/5">
          <AvatarWithStatus name={activeThreadParent.senderName} size="sm" />
          <div className="flex-1 overflow-hidden">
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-black text-white">{activeThreadParent.senderName}</span>
              <span className="text-[8px] text-slate-500 font-bold">{formatTime(activeThreadParent.createdAt)}</span>
            </div>
            <div className="text-xs text-slate-300 mt-1 leading-relaxed w-full">
              {renderFormattedMessage(activeThreadParent.message)}
            </div>
            {renderMessageAttachments(activeThreadParent)}
            {renderMessageReactions(activeThreadParent)}
          </div>
        </div>

        {/* Replies separator */}
        <div className="flex items-center gap-2 px-1 py-1 shrink-0">
          <div className="h-px bg-white/5 flex-1"></div>
          <span className="text-[9px] text-slate-500 font-extrabold uppercase tracking-wider">
            {threadReplies.length} câu trả lời
          </span>
          <div className="h-px bg-white/5 flex-1"></div>
        </div>

        {/* Thread Reply items */}
        <div className="flex flex-col gap-3">
          {threadReplies.map((reply) => (
            <div key={reply._id} className="flex items-start gap-3 px-1.5 py-1">
              <AvatarWithStatus name={reply.senderName} size="sm" />
              <div className="flex-1 overflow-hidden">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-black text-white">{reply.senderName}</span>
                  <span className="text-[8px] text-slate-500 font-bold">{formatTime(reply.createdAt)}</span>
                </div>
                <div className="text-xs text-slate-300 mt-0.5 leading-relaxed w-full">
                  {renderFormattedMessage(reply.message)}
                </div>
                {renderMessageAttachments(reply)}
                {renderMessageReactions(reply)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Thread Input box */}
      <div className="p-4 bg-transparent border-t border-white/5 shrink-0 flex flex-col gap-2">
        <form 
          onSubmit={handleSendReply}
          className="flex flex-col rounded-xl bg-black/45 border border-white/8 focus-within:!border-[#a855f7]/30 overflow-hidden transition-all shadow-2xl"
        >
          {/* Selected files preview */}
          {threadSelectedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2 p-2 bg-white/2.5 border-b border-white/5">
              {threadSelectedFiles.map((fileObj, index) => (
                <div key={index} className="relative group rounded-lg overflow-hidden border border-white/10 bg-black/40 p-1 flex items-center gap-1.5 max-w-[120px]">
                  {fileObj.fileType === 'image' && fileObj.preview ? (
                    <img src={fileObj.preview} alt="preview" className="h-6 w-6 object-cover rounded" />
                  ) : (
                    <Paperclip className="h-4 w-4 text-slate-400 shrink-0" />
                  )}
                  <span className="text-[9px] text-slate-300 truncate flex-1 font-semibold">{fileObj.name}</span>
                  {fileObj.uploading && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <div className="h-3 w-3 animate-spin rounded-full border border-t-[#0ea5e9] border-white/10"></div>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setThreadSelectedFiles(prev => prev.filter(f => f.file !== fileObj.file))}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Thread contentEditable Editor */}
          <div
            ref={threadEditorRef}
            contentEditable={!threadSending}
            {...{ placeholder: "Trả lời thread..." } as any}
            onInput={(e) => {
              const html = e.currentTarget.innerHTML;
              setThreadInput(html);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendReply(e);
              }
            }}
            onKeyUp={checkThreadActiveFormats}
            onMouseUp={checkThreadActiveFormats}
            className="w-full min-h-[50px] max-h-24 overflow-y-auto bg-transparent px-3 py-2 text-xs text-slate-200 outline-none select-text border-b border-white/4 cursor-text font-medium leading-relaxed font-sans placeholder-shown:text-slate-500 contenteditable-editor"
          />

          {/* Thread Toolbar */}
          <div className="flex items-center justify-between px-3 py-1.5 bg-black/20">
            <div className="flex items-center gap-1.5">
              {[
                [TextB, 'In đậm', 'bold'],
                [TextItalic, 'In nghiêng', 'italic'],
                [Code, 'Đoạn mã', 'code']
              ].map(([Icon, title, syntax]: any) => {
                const isActive = 
                  (syntax === 'bold' && threadActiveFormats.bold) ||
                  (syntax === 'italic' && threadActiveFormats.italic) ||
                  (syntax === 'code' && threadActiveFormats.code);

                return (
                  <button
                    key={syntax}
                    type="button"
                    onClick={() => executeThreadFormatCommand(syntax)}
                    className={`p-1 rounded transition-colors cursor-pointer ${
                      isActive 
                        ? 'bg-[#a855f7]/15 text-[#a855f7]' 
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                    title={title}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}

              <div className="w-px h-3.5 bg-white/10 mx-1"></div>

              {/* Attachment button */}
              <input
                type="file"
                ref={threadFileInputRef}
                onChange={handleThreadFileChange}
                className="hidden"
                multiple
              />
              <button
                type="button"
                onClick={() => threadFileInputRef.current?.click()}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                title="Đính kèm tệp"
              >
                <Paperclip className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Send button */}
            <button
              type="submit"
              disabled={threadSending}
              className="p-1 rounded bg-[#a855f7] hover:bg-[#9333ea] disabled:bg-slate-800 text-white disabled:text-slate-600 transition-all cursor-pointer"
            >
              <PaperPlaneRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
