'use client';

import React, { useEffect, useState, useRef } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { api } from '@/lib/api';
import { 
  Sparkle, 
  PaperPlaneRight, 
  Robot, 
  Lightning, 
  CheckSquare, 
  CalendarBlank,
  Paperclip,
  Smiley,
  ArrowRight,
  Info
} from '@phosphor-icons/react';

interface ChatMessage {
  _id?: string;
  message: string;
  response: string;
  createdAt?: string;
}

export default function PremiumAIChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Suggested prompts with description & icons
  const suggestions = [
    {
      title: 'Tóm tắt quyết định',
      desc: 'Tổng hợp các quyết định quan trọng của tuần này.',
      prompt: 'Tóm tắt các quyết định quan trọng của tuần này?',
      icon: Lightning,
      color: 'text-[#0ea5e9] bg-[#0ea5e9]/10 border-[#0ea5e9]/20'
    },
    {
      title: 'Nhiệm vụ cá nhân',
      desc: 'Truy xuất hành động được giao của Emery Nhung.',
      prompt: 'Nhiệm vụ của Nhung trong các cuộc họp là gì?',
      icon: CheckSquare,
      color: 'text-[#a855f7] bg-[#a855f7]/10 border-[#a855f7]/20'
    },
    {
      title: 'Hạn chót công việc',
      desc: 'Kiểm tra các deadline của dự án sắp tới.',
      prompt: 'Có những deadline nào sắp tới cần lưu ý?',
      icon: CalendarBlank,
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
    }
  ];

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const history = await api.getChatHistory();
        setMessages(history);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || sending) return;

    setSending(true);
    setInput('');

    // Optimistic UI updates
    const tempMsg: ChatMessage = {
      message: textToSend,
      response: '...'
    };
    setMessages(prev => [...prev, tempMsg]);

    try {
      const res = await api.chatWithMeeting(textToSend);
      setMessages(prev => prev.map((msg, idx) => 
        idx === prev.length - 1 ? res : msg
      ));
    } catch (err) {
      console.error(err);
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col h-[calc(100vh-6.5rem)] text-slate-200 bg-transparent font-sans">
        
        {/* Header Section */}
        <div className="flex items-center justify-between border-b border-white/5 pb-3 px-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/10">
              <Sparkle className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-white tracking-tight">Trợ lý cuộc họp AI</h1>
              <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                Tổng hợp thông tin chéo giữa tất cả các cuộc họp trong không gian làm việc.
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 bg-purple-500/10 border border-purple-500/25 px-3 py-1 rounded-full text-purple-400 text-[9px] font-black uppercase tracking-widest animate-pulse">
            <span className="h-1.5 w-1.5 rounded-full bg-purple-400"></span>
            Gemini Active
          </div>
        </div>

        {/* Messaging Pane */}
        <div className="flex-1 overflow-hidden flex flex-col justify-between mt-4">
          
          {/* Scrollable conversation logs */}
          <div className="flex-1 overflow-y-auto p-4 glass-card bg-slate-950/15 flex flex-col gap-4 mb-4 select-text">
            {loading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-t-[#0ea5e9] border-white/10"></div>
              </div>
            ) : messages.length === 0 ? (
              // Stunning Empty State (ChatGPT/Claude style)
              <div className="flex-1 flex flex-col items-center justify-center text-center p-4 gap-6 max-w-2xl mx-auto my-auto">
                <div className="h-16 w-16 rounded-3xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-2xl shadow-purple-500/10 animate-bounce">
                  <Robot className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Bạn cần trợ giúp gì hôm nay?</h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed font-semibold max-w-md mx-auto">
                    Tôi là Trợ lý cuộc họp AI. Tôi có khả năng đọc hiểu và trích xuất tất cả các cuộc họp đã tải lên để trả lời câu hỏi của bạn.
                  </p>
                </div>

                {/* Interactive Suggestion Cards */}
                <div className="grid gap-3 sm:grid-cols-3 w-full mt-2">
                  {suggestions.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleSend(item.prompt)}
                        className="glass-card hover:bg-white/5 border border-white/6 hover:border-purple-500/20 text-left p-4 rounded-xl flex flex-col justify-between h-32 hover:-translate-y-1 transition-all duration-300 cursor-pointer shadow-lg group"
                      >
                        <div className={`h-8 w-8 rounded-lg flex items-center justify-center border shrink-0 ${item.color}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="mt-3">
                          <h4 className="text-xs font-bold text-white group-hover:text-purple-400 transition-colors">{item.title}</h4>
                          <p className="text-[9px] text-slate-500 font-semibold mt-0.5 leading-snug">{item.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {messages.map((msg, index) => (
                  <div key={index} className="flex flex-col gap-3">
                    
                    {/* User Bubble (Right Capsule) */}
                    <div className="self-end max-w-[75%] rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 border border-purple-500/10 text-white px-4 py-2.5 text-xs font-bold shadow-md select-text">
                      {msg.message}
                    </div>

                    {/* AI Bubble (Left aligned) */}
                    <div className="self-start max-w-[80%] flex gap-3">
                      {/* Pulsing Avatar */}
                      <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shrink-0 mt-0.5 shadow-md border border-white/5">
                        <Robot className="h-4 w-4" />
                      </div>

                      {/* Message Content box */}
                      <div className="rounded-2xl bg-[#141824]/40 border border-white/6 text-slate-300 px-4 py-3 text-xs leading-relaxed font-semibold shadow-sm select-text">
                        {msg.response === '...' ? (
                          <div className="flex gap-1.5 py-1.5 px-1">
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0ea5e9]"></span>
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0ea5e9]" style={{ animationDelay: '0.2s' }}></span>
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0ea5e9]" style={{ animationDelay: '0.4s' }}></span>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap">{msg.response}</p>
                        )}
                      </div>
                    </div>

                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Floating Pill Input Box (ChatGPT style) */}
          <div className="pb-4 pt-1 max-w-3xl mx-auto w-full shrink-0">
            <form 
              onSubmit={handleFormSubmit}
              className="flex items-center gap-3 bg-[#141824]/50 border border-white/8 focus-within:!border-purple-500/35 focus-within:shadow-[0_0_30px_rgba(168,85,247,0.12)] rounded-full px-5 py-2 transition-all duration-300 shadow-2xl"
            >
              <button 
                type="button" 
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Đính kèm tệp"
                onClick={() => alert('Đính kèm tệp sẽ khả dụng ở bản cập nhật tiếp theo')}
              >
                <Paperclip className="h-4 w-4" />
              </button>

              <input
                type="text"
                placeholder="Đặt câu hỏi chéo cho tất cả cuộc họp..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="w-full bg-transparent border-0 outline-none text-white text-xs py-2.5 placeholder-slate-500 font-medium"
                disabled={sending}
                required
              />

              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="h-8 w-8 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 disabled:from-slate-800 disabled:to-slate-900 text-white disabled:text-slate-600 flex items-center justify-center shadow-lg hover:shadow-purple-500/20 transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <PaperPlaneRight className="h-3.5 w-3.5 fill-current" />
              </button>
            </form>
            
            <p className="text-[8px] text-center text-slate-600 font-bold uppercase tracking-widest mt-2 flex items-center justify-center gap-1">
              <Info className="h-2.5 w-2.5" />
              AI có thể nhầm lẫn. Vui lòng xác nhận lại thông tin quan trọng.
            </p>
          </div>

        </div>

      </div>
    </DashboardLayout>
  );
}
