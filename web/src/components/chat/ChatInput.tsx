'use client';

import React from 'react';
import { Paperclip, X, TextB, TextItalic, Link as LinkIcon, ListBullets, Code, Smiley, PaperPlaneRight } from '@phosphor-icons/react';
import { EmojiGifPicker } from './EmojiGifPicker';

interface ChatInputProps {
  project: any;
  loading: boolean;
  sending: boolean;
  selectedFiles: any[];
  removeSelectedFile: (index: number) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  showMentionPopup: boolean;
  mentionSuggestions: any[];
  mentionSelectedIndex: number;
  insertMention: (targetUser: any) => void;
  editorRef: React.RefObject<HTMLDivElement | null>;
  input: string;
  setInput: (val: string) => void;
  checkActiveFormats: () => void;
  activeFormats: { bold: boolean; italic: boolean; list: boolean; code: boolean };
  executeFormatCommand: (command: string) => void;
  showEmojiPicker: boolean;
  setShowEmojiPicker: (show: boolean) => void;
  pickerTab: 'emojis' | 'stickers';
  setPickerTab: (tab: 'emojis' | 'stickers') => void;
  emojiCategory: string;
  setEmojiCategory: (cat: string) => void;
  handleEmojiSelect: (emoji: string) => void;
  handleSendSticker: (stickerUrl: string) => void;
  emojiCategories: any[];
  stickers: any[];
  handleSend: (e: React.FormEvent) => void;
  setMentionQuery: (query: string) => void;
  setShowMentionPopup: (show: boolean) => void;
  setMentionSelectedIndex: React.Dispatch<React.SetStateAction<number>>;
}

export function ChatInput({
  project,
  loading,
  sending,
  selectedFiles,
  removeSelectedFile,
  fileInputRef,
  handleFileChange,
  showMentionPopup,
  mentionSuggestions,
  mentionSelectedIndex,
  insertMention,
  editorRef,
  input,
  setInput,
  checkActiveFormats,
  activeFormats,
  executeFormatCommand,
  showEmojiPicker,
  setShowEmojiPicker,
  pickerTab,
  setPickerTab,
  emojiCategory,
  setEmojiCategory,
  handleEmojiSelect,
  handleSendSticker,
  emojiCategories,
  stickers,
  handleSend,
  setMentionQuery,
  setShowMentionPopup,
  setMentionSelectedIndex,
}: ChatInputProps) {
  return (
    <div className="px-4 pb-4 pt-2 shrink-0">
      <form 
        onSubmit={handleSend}
        className="relative flex flex-col rounded-xl bg-black/45 border border-white/8 focus-within:!border-[#a855f7]/30 focus-within:shadow-[0_0_25px_rgba(168,85,247,0.12)] transition-all duration-300 shadow-2xl"
      >
        {/* Selected files preview */}
        {selectedFiles.length > 0 && (
          <div className="flex flex-wrap gap-2 p-3 bg-white/2.5 border-b border-white/5">
            {selectedFiles.map((fileObj, index) => (
              <div key={index} className="relative group rounded-lg overflow-hidden border border-white/10 bg-black/40 p-1.5 flex items-center gap-2 max-w-[150px]">
                {fileObj.fileType === 'image' && fileObj.preview ? (
                  <img src={fileObj.preview} alt="preview" className="h-8 w-8 object-cover rounded" />
                ) : (
                  <Paperclip className="h-5 w-5 text-slate-400 shrink-0" />
                )}
                <span className="text-[10px] text-slate-300 truncate flex-1 font-semibold">{fileObj.name}</span>
                {fileObj.uploading && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border border-t-[#0ea5e9] border-white/10"></div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removeSelectedFile(index)}
                  className="absolute -top-1 -right-1 bg-rose-500 hover:bg-rose-600 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-md"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          multiple 
          className="hidden" 
        />

        {/* Mention Suggestions Popup */}
        {showMentionPopup && mentionSuggestions.length > 0 && (
          <div className="absolute bottom-[100px] left-4 z-50 w-64 bg-[#1a1c29] border border-white/10 rounded-lg shadow-xl overflow-hidden">
            {mentionSuggestions.map((user, idx) => (
              <button
                key={user.id}
                type="button"
                onClick={() => insertMention(user)}
                className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 ${
                  idx === mentionSelectedIndex ? 'bg-[#a855f7]/20 text-white' : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <div className="h-5 w-5 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center text-[8px] font-black">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
                {user.name}
              </button>
            ))}
          </div>
        )}

        <div
          ref={editorRef}
          contentEditable={!loading && !sending}
          {...{ placeholder: `Nhắn tin cho #${project?.name}` } as any}
          onInput={(e) => {
            const html = e.currentTarget.innerHTML;
            const textOnly = (e.currentTarget.textContent || '');
            setInput(textOnly.trim() ? html : '');
            checkActiveFormats();

            const selection = window.getSelection();
            if (selection && selection.rangeCount > 0) {
              const range = selection.getRangeAt(0);
              const textNode = range.startContainer;
              const textContent = textNode.textContent || '';
              const cursorOffset = range.startOffset;
              const textBeforeCursor = textContent.slice(0, cursorOffset);
              const lastAtIndex = textBeforeCursor.lastIndexOf('@');
              if (lastAtIndex !== -1) {
                const query = textBeforeCursor.slice(lastAtIndex + 1);
                if (!query.includes(' ')) {
                  setMentionQuery(query);
                  setShowMentionPopup(true);
                  setMentionSelectedIndex(0);
                  return;
                }
              }
            }
            setShowMentionPopup(false);
            setMentionQuery('');
          }}
          onKeyDown={(e) => {
            if (showMentionPopup && mentionSuggestions.length > 0) {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setMentionSelectedIndex(i => (i + 1) % mentionSuggestions.length);
                return;
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setMentionSelectedIndex(i => (i - 1 + mentionSuggestions.length) % mentionSuggestions.length);
                return;
              }
              if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                insertMention(mentionSuggestions[mentionSelectedIndex]);
                return;
              }
              if (e.key === 'Escape') {
                setShowMentionPopup(false);
                return;
              }
            }
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend(e);
            }
          }}
          onKeyUp={checkActiveFormats}
          onMouseUp={checkActiveFormats}
          className="wysiwyg-editor w-full bg-transparent border-0 px-4 pt-3.5 pb-2.5 text-sm text-white focus:outline-none placeholder-slate-500 min-h-[60px] max-h-32 overflow-y-auto font-medium select-text"
        />
        <style dangerouslySetInnerHTML={{__html: `
          .wysiwyg-editor[placeholder]:empty:before {
            content: attr(placeholder);
            color: #64748b;
            cursor: text;
          }
          .wysiwyg-editor ul {
            list-style-type: disc;
            padding-left: 20px;
          }
          .wysiwyg-editor ol {
            list-style-type: decimal;
            padding-left: 20px;
          }
          .wysiwyg-editor code {
            font-family: monospace;
            background-color: rgba(0,0,0,0.4);
            color: #d8b4fe;
            padding: 2px 6px;
            border-radius: 4px;
          }
        `}} />
        <div className="flex items-center justify-between px-3 py-1.5 bg-black/20 border-t border-white/5">
          <div className="flex items-center gap-0.5 text-slate-400">
            {[
              [TextB, 'In đậm', 'bold'], [TextItalic, 'In nghiêng', 'italic'], [LinkIcon, 'Liên kết', 'link'],
              [ListBullets, 'Danh sách', 'list'], [Code, 'Code', 'code']
            ].map(([Icon, title, syntax]: any) => {
              const isActive = 
                (syntax === 'bold' && activeFormats.bold) ||
                (syntax === 'italic' && activeFormats.italic) ||
                (syntax === 'list' && activeFormats.list) ||
                (syntax === 'code' && activeFormats.code);

              return (
                <button 
                  key={title} 
                  type="button" 
                  onClick={() => executeFormatCommand(syntax)}
                  className={`h-7 w-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30 font-extrabold shadow-[0_0_8px_rgba(168,85,247,0.15)] scale-102' 
                      : 'hover:bg-white/5 hover:text-white text-slate-400'
                  }`}
                  title={title}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
            <div className="h-4 w-px bg-white/5 mx-1.5"></div>
            <button 
              type="button" 
              onClick={() => fileInputRef.current?.click()}
              className="h-7 w-7 rounded-lg flex items-center justify-center hover:bg-white/5 hover:text-white transition-colors cursor-pointer" 
              title="Đính kèm"
            >
              <Paperclip className="h-3.5 w-3.5" />
            </button>
            <div className="relative">
              <button 
                type="button" 
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="h-7 w-7 rounded-lg flex items-center justify-center hover:bg-white/5 hover:text-white transition-colors cursor-pointer" 
                title="Emoji & Stickers"
              >
                <Smiley className="h-3.5 w-3.5" />
              </button>
              {showEmojiPicker && (
                <EmojiGifPicker
                  pickerTab={pickerTab}
                  setPickerTab={setPickerTab}
                  emojiCategory={emojiCategory}
                  setEmojiCategory={setEmojiCategory}
                  handleEmojiSelect={handleEmojiSelect}
                  handleSendSticker={handleSendSticker}
                  emojiCategories={emojiCategories}
                  stickers={stickers}
                />
              )}
            </div>
          </div>
          <button
            type="submit"
            disabled={loading || sending || (!input.trim() && selectedFiles.length === 0)}
            className="h-8 w-8 rounded-xl bg-gradient-to-tr from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 disabled:from-slate-800 disabled:to-slate-900 text-white disabled:text-slate-600 flex items-center justify-center shadow-lg hover:shadow-purple-500/20 transition-all active:scale-95 cursor-pointer"
          >
            <PaperPlaneRight className="h-3.5 w-3.5 fill-current" />
          </button>
        </div>
      </form>
    </div>
  );
}
