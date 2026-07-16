'use client';

import React from 'react';
import { X, Smiley } from '@phosphor-icons/react';
import { api } from '@/lib/api';

interface UserMenuDropdownProps {
  showUserMenu: boolean;
  setShowUserMenu: (show: boolean) => void;
  userMenuRef: React.RefObject<HTMLDivElement | null>;
  showThemePromo: boolean;
  setShowThemePromo: (show: boolean) => void;
  user: any;
  isAway: boolean;
  setIsAway: (away: boolean) => void;
  logout: () => void;
  handleOpenProfileModal: () => void;
  refreshProfile: () => Promise<void>;
  refreshWorkspaces: () => Promise<void>;
  fetchWorkspaceMembers: () => Promise<void>;
}

export function UserMenuDropdown({
  showUserMenu,
  setShowUserMenu,
  userMenuRef,
  showThemePromo,
  setShowThemePromo,
  user,
  isAway,
  setIsAway,
  logout,
  handleOpenProfileModal,
  refreshProfile,
  refreshWorkspaces,
  fetchWorkspaceMembers,
}: UserMenuDropdownProps) {
  if (!showUserMenu) return null;

  return (
    <div 
      ref={userMenuRef}
      className="absolute bottom-12 left-0 z-55 w-72 bg-[#1a1d21]/95 backdrop-blur-[20px] border border-white/10 rounded-xl shadow-2xl p-3 flex flex-col gap-2.5 animate-fade-in text-slate-300"
    >
      {/* Themes banner */}
      {showThemePromo && (
        <div className="relative bg-[#a855f7]/15 border border-[#a855f7]/25 rounded-lg p-2 flex items-center justify-between text-[10px] font-bold text-[#c084fc] select-none">
          <div className="flex items-center gap-1.5 truncate">
            <span>✨</span>
            <span className="truncate">Chế độ tối ưu AI đã mở khóa →</span>
          </div>
          <button 
            onClick={(e) => { e.stopPropagation(); setShowThemePromo(false); }} 
            className="text-slate-400 hover:text-white cursor-pointer p-0.5"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* User profile details header */}
      <div className="flex items-center gap-3 px-1 pt-0.5">
        <div className="relative shrink-0">
          <div className="h-10 w-10 rounded-lg bg-white/10 border border-white/5 flex items-center justify-center text-sm font-black text-white uppercase select-none">
            {user?.name?.slice(0, 2).toUpperCase()}
          </div>
          <span className={`absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-[#1a1d21] ${
            isAway ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
          }`} />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-black text-white truncate leading-tight select-text">{user?.name}</span>
          <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1 mt-0.5 select-none">
            <span className={`h-1.5 w-1.5 rounded-full ${isAway ? 'bg-amber-500' : 'bg-emerald-500'}`} />
            {isAway ? 'Away' : 'Active'}
          </span>
        </div>
      </div>

      {/* Update status bar input button */}
      <button
        onClick={() => {
          setShowUserMenu(false);
          handleOpenProfileModal();
        }}
        className="w-full flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg px-2.5 py-2 text-left text-xs text-slate-400 hover:text-white transition-all cursor-pointer select-none"
      >
        <Smiley className="h-4.5 w-4.5 text-slate-400 shrink-0" />
        <span className="truncate flex-1 font-bold">
          {user?.statusText ? `${user.statusEmoji} ${user.statusText}` : 'Update your status'}
        </span>
      </button>

      {/* Actions block 1 */}
      <div className="flex flex-col gap-0.5 border-t border-white/5 pt-1.5 select-none">
        <button
          onClick={async () => {
            const newAway = !isAway;
            setIsAway(newAway);
            setShowUserMenu(false);
            try {
              await api.updateProfile(
                user?.name,
                user?.email,
                undefined,
                user?.statusText,
                user?.statusEmoji,
                newAway
              );
              await refreshProfile();
              await refreshWorkspaces();
              await fetchWorkspaceMembers();
            } catch (err) {
              console.error('Lỗi khi cập nhật trạng thái Away/Active:', err);
            }
          }}
          className="w-full text-left px-2.5 py-1.5 text-xs rounded-lg hover:bg-[#a855f7] hover:text-white transition-all cursor-pointer font-extrabold flex justify-between items-center"
        >
          <span>Đặt bản thân là {isAway ? 'Active' : 'Away'}</span>
        </button>
        <div className="w-full text-left px-2.5 py-1.5 text-xs rounded-lg hover:bg-white/5 transition-all flex justify-between items-center text-slate-400 font-semibold">
          <span>Thông báo</span>
          <span className="text-[9px] text-[#a855f7] font-black uppercase bg-[#a855f7]/10 px-1.5 py-0.5 rounded">Bật</span>
        </div>
      </div>

      {/* Actions block 2 */}
      <div className="flex flex-col gap-0.5 border-t border-white/5 pt-1.5 select-none">
        <button
          onClick={() => {
            setShowUserMenu(false);
            handleOpenProfileModal();
          }}
          className="w-full text-left px-2.5 py-1.5 text-xs rounded-lg hover:bg-[#a855f7] hover:text-white transition-all cursor-pointer font-extrabold"
        >
          Hồ sơ cá nhân (Profile)
        </button>
        <button
          onClick={() => setShowUserMenu(false)}
          className="w-full text-left px-2.5 py-1.5 text-xs rounded-lg hover:bg-white/5 transition-all cursor-pointer font-bold text-slate-400 hover:text-white"
        >
          Tùy chỉnh (Preferences)
        </button>
      </div>

      {/* Actions block 3 */}
      <div className="flex flex-col gap-0.5 border-t border-white/5 pt-1.5 select-none text-slate-400">
        <div className="w-full px-2.5 py-1.5 text-xs rounded-lg flex justify-between items-center font-semibold">
          <span>Tải về (Downloads)</span>
          <span className="text-[9px] text-slate-500 font-bold">Ctrl+Shift+J</span>
        </div>
      </div>

      {/* Actions block 4 */}
      <div className="flex flex-col gap-0.5 border-t border-white/5 pt-1.5 select-none">
        <button
          onClick={() => {
            setShowUserMenu(false);
            logout();
          }}
          className="w-full text-left px-2.5 py-1.5 text-xs rounded-lg hover:bg-rose-500 hover:text-white transition-all cursor-pointer font-extrabold text-rose-400"
        >
          Đăng xuất khỏi workspace
        </button>
      </div>
    </div>
  );
}
