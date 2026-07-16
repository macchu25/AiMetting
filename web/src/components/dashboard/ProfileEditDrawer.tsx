'use client';

import React from 'react';
import { X } from '@phosphor-icons/react';

interface ProfileEditDrawerProps {
  showProfileModal: boolean;
  setShowProfileModal: (show: boolean) => void;
  profileError: string;
  profileSuccess: string;
  profileName: string;
  setProfileName: (val: string) => void;
  profileEmail: string;
  setProfileEmail: (val: string) => void;
  profileStatusEmoji: string;
  setProfileStatusEmoji: (val: string) => void;
  profileStatusText: string;
  setProfileStatusText: (val: string) => void;
  profilePassword: string;
  setProfilePassword: (val: string) => void;
  profileLoading: boolean;
  handleUpdateProfile: (e: React.FormEvent) => void;
}

export function ProfileEditDrawer({
  showProfileModal,
  setShowProfileModal,
  profileError,
  profileSuccess,
  profileName,
  setProfileName,
  profileEmail,
  setProfileEmail,
  profileStatusEmoji,
  setProfileStatusEmoji,
  profileStatusText,
  setProfileStatusText,
  profilePassword,
  setProfilePassword,
  profileLoading,
  handleUpdateProfile,
}: ProfileEditDrawerProps) {
  if (!showProfileModal) return null;

  return (
    <>
      <div onClick={() => setShowProfileModal(false)} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] transition-opacity animate-fade-in cursor-pointer" />
      <div className="fixed top-0 right-0 bottom-0 z-55 w-full sm:w-[450px] bg-[#1a1d21]/95 backdrop-blur-[20px] border-l border-white/10 shadow-2xl p-6 flex flex-col gap-4 animate-slide-in-right text-slate-300 h-screen overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Chỉnh sửa hồ sơ cá nhân</h3>
          <button 
            onClick={() => setShowProfileModal(false)} 
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {profileError && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-3 text-[10px] text-rose-400 font-medium text-center">
            {profileError}
          </div>
        )}
        {profileSuccess && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 text-[10px] text-emerald-400 font-medium text-center">
            {profileSuccess}
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Họ và tên</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder="Nhập tên hiển thị mới"
              className="input-glass py-2.5 text-xs"
              disabled={profileLoading}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Địa chỉ Email</label>
            <input
              type="email"
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              placeholder="Nhập địa chỉ email mới"
              className="input-glass py-2.5 text-xs"
              disabled={profileLoading}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Trạng thái hoạt động</label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={2}
                value={profileStatusEmoji}
                onChange={(e) => setProfileStatusEmoji(e.target.value)}
                placeholder="💬"
                className="input-glass w-12 text-center text-sm py-2.5"
                disabled={profileLoading}
                title="Emoji đại diện"
              />
              <input
                type="text"
                value={profileStatusText}
                onChange={(e) => setProfileStatusText(e.target.value)}
                placeholder="Bạn đang làm gì thế?"
                className="input-glass flex-1 py-2.5 text-xs"
                disabled={profileLoading}
              />
            </div>
            
            {/* Status Suggestions shortcuts */}
            <div className="flex flex-wrap gap-1.5 mt-1 bg-white/2.5 p-2 rounded-xl border border-white/5">
              {[
                { emoji: '📅', text: 'Đang họp' },
                { emoji: '🍔', text: 'Ăn trưa' },
                { emoji: '💻', text: 'Tập trung' },
                { emoji: '🚫', text: 'Bận rộn' },
                { emoji: '🏠', text: 'Remote' },
                { emoji: '🌴', text: 'Nghỉ phép' },
              ].map((status) => (
                <button
                  type="button"
                  key={status.text}
                  onClick={() => {
                    setProfileStatusEmoji(status.emoji);
                    setProfileStatusText(status.text);
                  }}
                  className="text-[10px] font-semibold bg-white/5 hover:bg-purple-500/20 hover:text-purple-300 text-slate-300 border border-white/5 hover:border-purple-500/30 px-2 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1"
                >
                  <span>{status.emoji}</span>
                  <span>{status.text}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setProfileStatusEmoji('');
                  setProfileStatusText('');
                }}
                className="text-[10px] font-black bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/10 hover:border-rose-500/25 px-2 py-1 rounded-lg transition-all cursor-pointer"
              >
                Xóa trạng thái
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Mật khẩu mới</label>
              <span className="text-[8px] text-slate-500 italic">Để trống nếu không muốn đổi</span>
            </div>
            <input
              type="password"
              value={profilePassword}
              onChange={(e) => setProfilePassword(e.target.value)}
              placeholder="Nhập mật khẩu mới"
              className="input-glass py-2.5 text-xs"
              disabled={profileLoading}
            />
          </div>

          <div className="flex gap-2 justify-end mt-2">
            <button 
              type="button" 
              onClick={() => setShowProfileModal(false)} 
              className="bg-white/5 hover:bg-white/10 text-slate-300 font-bold px-4 py-2 rounded-xl text-xs cursor-pointer"
            >
              Hủy
            </button>
            <button 
              type="submit" 
              disabled={profileLoading} 
              className="bg-[#a855f7] hover:bg-[#9333ea] text-white font-extrabold px-4 py-2 rounded-xl text-xs cursor-pointer flex items-center gap-1.5"
            >
              {profileLoading ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
