'use client';

import React from 'react';

interface EmojiCategory {
  name: string;
  list: string[];
}

interface Sticker {
  name: string;
  url: string;
}

interface EmojiGifPickerProps {
  pickerTab: 'emojis' | 'stickers';
  setPickerTab: (tab: 'emojis' | 'stickers') => void;
  emojiCategory: string;
  setEmojiCategory: (cat: string) => void;
  handleEmojiSelect: (emoji: string) => void;
  handleSendSticker: (stickerUrl: string) => void;
  emojiCategories: EmojiCategory[];
  stickers: Sticker[];
}

export function EmojiGifPicker({
  pickerTab,
  setPickerTab,
  emojiCategory,
  setEmojiCategory,
  handleEmojiSelect,
  handleSendSticker,
  emojiCategories,
  stickers,
}: EmojiGifPickerProps) {
  return (
    <div className="absolute bottom-9 left-0 z-50 bg-[#161822] border border-white/10 rounded-2xl p-3 shadow-2xl w-80 backdrop-blur-md flex flex-col gap-2 animate-fade-in">
      {/* Tabs Header */}
      <div className="flex items-center border-b border-white/5 pb-2">
        <button
          type="button"
          onClick={() => setPickerTab('emojis')}
          className={`flex-1 pb-1.5 text-[11px] font-black tracking-wide uppercase text-center border-b-2 transition-all cursor-pointer ${
            pickerTab === 'emojis' ? 'border-[#a855f7] text-[#c084fc]' : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          Emojis
        </button>
        <button
          type="button"
          onClick={() => setPickerTab('stickers')}
          className={`flex-1 pb-1.5 text-[11px] font-black tracking-wide uppercase text-center border-b-2 transition-all cursor-pointer ${
            pickerTab === 'stickers' ? 'border-[#a855f7] text-[#c084fc]' : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          Stickers
        </button>
      </div>

      {/* Emojis Tab Content */}
      {pickerTab === 'emojis' ? (
        <div className="flex flex-col gap-2">
          {/* Categories tags list */}
          <div className="flex gap-1 overflow-x-auto pb-1.5 border-b border-white/5 scrollbar-thin scrollbar-track-transparent">
            {emojiCategories.map(cat => (
              <button
                key={cat.name}
                type="button"
                onClick={() => setEmojiCategory(cat.name)}
                className={`text-[9px] font-bold px-2 py-0.5 rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
                  emojiCategory === cat.name 
                    ? 'bg-[#a855f7]/20 border-[#a855f7]/30 text-[#c084fc]' 
                    : 'bg-white/2 border-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
          
          {/* Selected Category Emojis Grid */}
          <div className="grid grid-cols-8 gap-1 max-h-36 overflow-y-auto pr-1">
            {(emojiCategories.find(c => c.name === emojiCategory)?.list || []).map(emoji => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleEmojiSelect(emoji)}
                className="h-7 w-7 hover:bg-white/10 rounded-lg flex items-center justify-center text-base transition-colors cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* Stickers Tab Content */
        <div className="grid grid-cols-4 gap-1.5 max-h-48 overflow-y-auto pr-1">
          {stickers.map(st => (
            <button
              key={st.name}
              type="button"
              onClick={() => handleSendSticker(st.url)}
              className="aspect-square p-1 rounded-xl bg-white/2 border border-white/5 hover:border-[#a855f7]/30 hover:bg-white/5 transition-all flex items-center justify-center cursor-pointer group"
              title={st.name}
            >
              <img 
                src={st.url} 
                alt={st.name} 
                className="max-h-full max-w-full rounded-lg object-contain select-none pointer-events-none group-hover:scale-108 transition-transform" 
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
