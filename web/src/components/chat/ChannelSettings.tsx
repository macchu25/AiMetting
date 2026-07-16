'use client';

import React from 'react';
import { GearSix, X, Check, Globe, Lock, UserMinus, UserPlus, FloppyDisk } from '@phosphor-icons/react';

interface Member {
  id: string;
  name: string;
  email: string;
  role?: string;
}

interface ChannelSettingsProps {
  showSettings: boolean;
  setShowSettings: (show: boolean) => void;
  project: any;
  settingsTab: 'general' | 'members';
  setSettingsTab: (tab: 'general' | 'members') => void;
  settingsError: string;
  settingsSuccess: string;
  editName: string;
  setEditName: (name: string) => void;
  editDesc: string;
  setEditDesc: (desc: string) => void;
  editPrivate: boolean;
  setEditPrivate: (priv: boolean) => void;
  settingsLoading: boolean;
  channelMembersFull: Member[];
  workspaceMembers: Member[];
  editMembers: string[];
  handleKickMember: (memberId: string) => void;
  toggleEditMember: (memberId: string) => void;
  handleSaveSettings: () => void;
}

export function ChannelSettings({
  showSettings,
  setShowSettings,
  project,
  settingsTab,
  setSettingsTab,
  settingsError,
  settingsSuccess,
  editName,
  setEditName,
  editDesc,
  setEditDesc,
  editPrivate,
  setEditPrivate,
  settingsLoading,
  channelMembersFull,
  workspaceMembers,
  editMembers,
  handleKickMember,
  toggleEditMember,
  handleSaveSettings,
}: ChannelSettingsProps) {
  if (!showSettings) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#1a1d21] w-full max-w-lg rounded-2xl shadow-2xl border border-white/10 flex flex-col overflow-hidden max-h-[85vh]">
        
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/8 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-white/5 rounded-lg">
              <GearSix className="h-4 w-4 text-slate-300" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Cài đặt kênh</h3>
              <p className="text-[10px] text-slate-500 font-medium">#{project?.name}</p>
            </div>
          </div>
          <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-white transition-colors cursor-pointer p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/8 shrink-0 px-6">
          {(['general', 'members'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setSettingsTab(tab)}
              className={`py-2.5 px-1 mr-5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                settingsTab === tab
                  ? 'border-[#a855f7] text-white'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {tab === 'general' ? 'Thông tin chung' : 'Thành viên'}
            </button>
          ))}
        </div>

        {/* Feedback alerts */}
        {settingsError && (
          <div className="mx-6 mt-4 rounded-lg bg-rose-500/10 border border-rose-500/30 p-2.5 text-xs text-rose-400 font-medium shrink-0">{settingsError}</div>
        )}
        {settingsSuccess && (
          <div className="mx-6 mt-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2.5 text-xs text-emerald-400 font-medium flex items-center gap-2 shrink-0">
            <Check className="h-3.5 w-3.5" /> {settingsSuccess}
          </div>
        )}

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">

          {/* ── GENERAL TAB ── */}
          {settingsTab === 'general' && (
            <div className="flex flex-col gap-5">
              {/* Channel name */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-300">Tên kênh</label>
                <div className="flex items-center bg-[#222529] border border-slate-700 hover:border-slate-600 focus-within:!border-[#007a5a] rounded-lg px-3.5 transition-all">
                  <span className="text-slate-400 font-bold text-sm mr-2 select-none">#</span>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value.toLowerCase().replace(/\s+/g, '-').slice(0, 80))}
                    className="flex-1 bg-transparent border-0 outline-none text-white text-xs py-3 font-medium placeholder-slate-600"
                    disabled={settingsLoading}
                  />
                </div>
              </div>

              {/* Description */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-300">Mô tả <span className="text-slate-600 font-normal">(tuỳ chọn)</span></label>
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="Kênh này dùng để làm gì?"
                  className="bg-[#222529] border border-slate-700 hover:border-slate-600 focus:border-slate-500 rounded-lg px-3.5 py-2.5 text-white text-xs outline-none transition-colors"
                  disabled={settingsLoading}
                />
              </div>

              {/* Privacy toggle */}
              <div className="flex flex-col gap-3">
                <label className="text-xs font-bold text-slate-300">Quyền truy cập</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditPrivate(false)}
                    className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer text-left ${
                      !editPrivate ? 'border-[#007a5a] bg-[#007a5a]/10' : 'border-white/10 bg-white/3 hover:border-white/20'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg ${!editPrivate ? 'bg-[#007a5a]/20' : 'bg-white/5'}`}>
                      <Globe className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">Công khai</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">Tất cả thành viên</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditPrivate(true)}
                    className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer text-left ${
                      editPrivate ? 'border-violet-500 bg-violet-500/10' : 'border-white/10 bg-white/3 hover:border-white/20'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg ${editPrivate ? 'bg-violet-500/20' : 'bg-white/5'}`}>
                      <Lock className="h-4 w-4 text-violet-400" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">Riêng tư</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">Chỉ người được chọn</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── MEMBERS TAB ── */}
          {settingsTab === 'members' && (
            <div className="flex flex-col gap-4">
              {!editPrivate ? (
                <div className="text-center py-8 flex flex-col items-center gap-3">
                  <Globe className="h-10 w-10 text-emerald-400/40" />
                  <p className="text-xs text-slate-500 font-medium">Kênh công khai — tất cả thành viên trong workspace đều có thể tham gia</p>
                </div>
              ) : (
                <>
                  {/* Current members with kick option */}
                  {channelMembersFull.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Thành viên hiện tại ({channelMembersFull.length})</p>
                      <div className="flex flex-col gap-1 border border-white/8 rounded-xl p-2 bg-black/20">
                        {channelMembersFull.map(member => (
                          <div key={member.id} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 group">
                            <div className="h-7 w-7 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-[10px] font-black shrink-0">
                              {member.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-semibold text-white truncate">{member.name}</div>
                              <div className="text-[10px] text-slate-500 truncate">{member.email}</div>
                            </div>
                            <button
                              onClick={() => handleKickMember(member.id)}
                              disabled={settingsLoading}
                              className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all cursor-pointer"
                              title="Xóa khỏi kênh"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Add more members */}
                  <div className="flex flex-col gap-2">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Thêm thành viên từ workspace</p>
                    {workspaceMembers.filter(m => !editMembers.includes(m.id)).length === 0 ? (
                      <div className="text-center py-4 text-xs text-slate-600 border border-white/5 rounded-xl">
                        Tất cả thành viên đã được thêm vào kênh
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1 max-h-44 overflow-y-auto border border-white/8 rounded-xl p-2 bg-black/20">
                        {workspaceMembers.filter(m => !editMembers.includes(m.id)).map(member => (
                          <button
                            key={member.id}
                            onClick={() => toggleEditMember(member.id)}
                            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 border border-transparent transition-all cursor-pointer text-left w-full"
                          >
                            <div className="h-7 w-7 rounded-full bg-gradient-to-br from-slate-500 to-slate-700 flex items-center justify-center text-white text-[10px] font-black shrink-0">
                              {member.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-semibold text-white truncate">{member.name}</div>
                              <div className="text-[10px] text-slate-500 truncate">{member.email}</div>
                            </div>
                            <UserPlus className="h-3.5 w-3.5 text-slate-500" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/8 shrink-0">
          <div className="flex items-center gap-1.5">
            {editPrivate
              ? <><Lock className="h-3.5 w-3.5 text-violet-400" /><span className="text-[10px] text-violet-400 font-semibold">Kênh riêng tư</span></>
              : <><Globe className="h-3.5 w-3.5 text-emerald-400" /><span className="text-[10px] text-emerald-400 font-semibold">Kênh công khai</span></>}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowSettings(false)}
              disabled={settingsLoading}
              className="px-4 py-2 rounded-lg text-xs font-bold text-slate-400 hover:text-white bg-white/5 border border-white/5 cursor-pointer transition-colors"
            >
              Đóng
            </button>
            <button
              onClick={handleSaveSettings}
              disabled={settingsLoading || !editName.trim()}
              className="flex items-center gap-2 bg-[#007a5a] hover:bg-[#006147] disabled:bg-slate-800 disabled:text-slate-600 text-white font-extrabold px-5 py-2 rounded-lg text-xs cursor-pointer transition-colors shadow-md"
            >
              <FloppyDisk className="h-3.5 w-3.5" />
              {settingsLoading ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
