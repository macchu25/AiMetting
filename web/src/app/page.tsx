'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { Eye, EyeSlash, Globe, GitBranch, Cpu, ChatText } from '@phosphor-icons/react';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const invite = params.get('invite');
      if (invite) {
        localStorage.setItem('pendingInviteCode', invite.toUpperCase());
        console.log('Saved pending invite code:', invite);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (isLogin) {
        await login(email, password);

      } else {
        if (!name.trim()) {
          throw new Error('Vui lòng nhập tên của bạn');
        }
        await register(name, email, password);
      }
    } catch (err: any) {
      setError(err.message || 'Đã xảy ra lỗi, vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen w-screen bg-[#d6f0c2] overflow-y-auto p-4 md:p-8 font-sans items-center justify-center relative">
      
      {/* 
         Unified main card container wrapping both sides. 
         Bo góc [32px], ẩn phần tràn (overflow-hidden) và đổ bóng shadow-lg.
         Đã loại bỏ hoàn toàn các hiệu ứng hover lên layout để giữ khối cấu trúc tĩnh sạch sẽ.
      */}
      <div className="flex flex-col md:flex-row w-full max-w-7xl bg-white rounded-[32px] overflow-hidden shadow-lg min-h-[760px]">
        
        {/* LEFT PANEL: Full bleed illustration (65% width, static image) */}
        <div className="hidden md:block md:w-[65%] bg-[#d6f0c2] relative overflow-hidden">
          <img 
            src="/login_character_tall.png" 
            alt="AI Meeting Illustration" 
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>

        {/* RIGHT PANEL: Pure White Form (35% width, meets the green side directly with a curved boundary) */}
        <div className="w-full md:w-[35%] bg-white pt-6 pb-6 pl-4 pr-8 sm:py-10 sm:pl-6 sm:pr-14 lg:pl-6 lg:pr-16 flex flex-col justify-between min-h-[740px] relative">
          
          {/* 
             Curved SVG wave divider on the left boundary.
             Hoàn toàn tĩnh, không di dịch hay thay đổi kích thước khi di chuột vào thẻ.
          */}
          <svg 
            className="absolute top-0 bottom-0 -left-16 w-20 h-full hidden md:block text-white fill-current z-10" 
            viewBox="0 0 100 100" 
            preserveAspectRatio="none"
            style={{ 
              filter: 'drop-shadow(-6px 0 8px rgba(0, 0, 0, 0.12))',
              clipPath: 'inset(0px 8px 0px -100px)'
            }}
          >
            <path d="M100,0 L100,100 L80,100 C60,92 0,88 0,82 C0,72 80,68 80,58 C80,48 0,44 0,34 C0,24 80,16 80,6 C80,3 70,1 80,0 Z" />
          </svg>
          
          {/* Top Form Segment */}
          <div>
            {/* Centered logo */}
            <div className="flex items-center justify-center gap-2 mb-8 mt-2 transition-transform duration-300 hover:scale-105">
              {/* Green square message icon */}
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#98d949] text-white shadow-sm shadow-[#98d949]/30">
                <ChatText className="h-3.5 w-3.5 fill-white text-[#98d949]" />
              </div>
              <span className="font-extrabold text-slate-800 text-[18px] tracking-tight lowercase">ai companion</span>
            </div>

            {/* Centered Title */}
            <div className="text-center mb-8">
              <h2 className="text-3xl font-extrabold tracking-tight text-[#111827]">
                {isLogin ? 'Log in' : 'Create account'}
              </h2>
            </div>

            {/* Form Inputs & Submit */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-100 p-3 text-xs text-rose-600 font-medium text-center">
                  {error}
                </div>
              )}

              {!isLogin && (
                <div className="w-full">
                  <input
                    type="text"
                    placeholder="Full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-[14px] border border-slate-200 text-sm text-slate-800 bg-[#f8fafc] focus:outline-none focus:border-[#98d949] focus:bg-white focus:scale-[1.01] focus:ring-4 focus:ring-[#98d949]/15 transition-all font-semibold placeholder:text-slate-400 placeholder:font-medium duration-300"
                    required={!isLogin}
                  />
                </div>
              )}

              <div className="w-full">
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3.5 rounded-[14px] border border-slate-200 text-sm text-slate-800 bg-[#f8fafc] focus:outline-none focus:border-[#98d949] focus:bg-white focus:scale-[1.01] focus:ring-4 focus:ring-[#98d949]/15 transition-all font-semibold placeholder:text-slate-400 placeholder:font-medium duration-300"
                  required
                />
              </div>

              <div className="w-full relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3.5 pr-10 rounded-[14px] border border-slate-200 text-sm text-slate-800 bg-[#f8fafc] focus:outline-none focus:border-[#98d949] focus:bg-white focus:scale-[1.01] focus:ring-4 focus:ring-[#98d949]/15 transition-all font-semibold placeholder:text-slate-400 placeholder:font-medium duration-300"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-4 text-slate-400 hover:text-slate-600 transition-colors duration-200"
                >
                  {showPassword ? <EyeSlash className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>

              {/* Lime-green primary button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#98d949] hover:bg-[#82c537] text-white font-bold py-3.5 rounded-[14px] shadow-sm hover:shadow-lg hover:shadow-[#98d949]/20 hover:scale-[1.02] active:scale-[0.98] transition-all text-xs tracking-wider flex items-center justify-center gap-2 mt-2 cursor-pointer duration-300"
              >
                {submitting ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-t-white border-white/20"></div>
                    Processing...
                  </>
                ) : isLogin ? (
                  'Log in'
                ) : (
                  'Create account'
                )}
              </button>

              {/* Separator */}
              <div className="relative my-3 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-100"></div>
                </div>
                <span className="relative bg-white px-3 text-[10px] uppercase font-bold text-slate-300 tracking-wider">
                  or sign up with
                </span>
              </div>

              {/* Social login row */}
              <div className="flex gap-4 justify-center mb-1">
                <button 
                  type="button" 
                  className="flex items-center justify-center h-10 w-10 rounded-[14px] border border-slate-100 bg-[#f8fafc] hover:bg-slate-50 hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-sm text-slate-600 transition-all cursor-pointer duration-300"
                >
                  <Globe className="h-4 w-4" />
                </button>
                <button 
                  type="button" 
                  className="flex items-center justify-center h-10 w-10 rounded-[14px] border border-slate-100 bg-[#f8fafc] hover:bg-slate-50 hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-sm text-slate-600 transition-all cursor-pointer duration-300"
                >
                  <Cpu className="h-4 w-4" />
                </button>
                <button 
                  type="button" 
                  className="flex items-center justify-center h-10 w-10 rounded-[14px] border border-slate-100 bg-[#f8fafc] hover:bg-slate-50 hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-sm text-slate-600 transition-all cursor-pointer duration-300"
                >
                  <GitBranch className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Bottom segment */}
          <div>
            {/* Legal terms */}
            <p className="text-[10px] text-center text-slate-400 mt-6 leading-relaxed max-w-xs mx-auto font-semibold">
              By creating an account you agree to Companion's <span className="font-semibold text-slate-500 underline cursor-pointer hover:text-slate-700 transition-colors">Terms of Services</span> and <span className="font-semibold text-slate-500 underline cursor-pointer hover:text-slate-700 transition-colors">Privacy Policy</span>.
            </p>

            {/* Footer switcher */}
            <div className="mt-6 text-center text-xs">
              <span className="text-slate-400 font-semibold">
                {isLogin ? "Don't have an account? " : 'Have an account? '}
              </span>
              <button
                onClick={() => { setIsLogin(!isLogin); setError(''); }}
                className="font-bold text-[#98d949] hover:text-[#82c537] transition-all underline cursor-pointer duration-200"
              >
                {isLogin ? 'Create one' : 'Log in'}
              </button>
            </div>
          </div>

        </div>

      </div>
    </main>
  );
}
