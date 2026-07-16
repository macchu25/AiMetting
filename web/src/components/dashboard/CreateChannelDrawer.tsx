'use client';

import React from 'react';
import { X } from '@phosphor-icons/react';

interface Member {
  id: string;
  name: string;
}

interface CreateChannelDrawerProps {
  showProjModal: boolean;
  setShowProjModal: (show: boolean) => void;
  error: string;
  newProjName: string;
  setNewProjName: (name: string) => void;
  newProjDesc: string;
  setNewProjDesc: (desc: string) => void;
  isPrivateProj: boolean;
  setIsPrivateProj: (priv: boolean) => void;
  workspaceMembers: Member[];
  selectedMembers: string[];
  setSelectedMembers: React.Dispatch<React.SetStateAction<string[]>>;
  submitting: boolean;
  handlePrefixClick: (prefix: string) => void;
  handleCreateProject: (e: React.FormEvent) => void;
  fetchWorkspaceMembers: () => void;
  projInputRef: React.RefObject<HTMLInputElement | null>;
}

export function CreateChannelDrawer({
  showProjModal,
  setShowProjModal,
  error,
  newProjName,
  setNewProjName,
  newProjDesc,
  setNewProjDesc,
  isPrivateProj,
  setIsPrivateProj,
  workspaceMembers,
  selectedMembers,
  setSelectedMembers,
  submitting,
  handlePrefixClick,
  handleCreateProject,
  fetchWorkspaceMembers,
  projInputRef,
}: CreateChannelDrawerProps) {
  if (!showProjModal) return null;

  return (
    <>
      <div onClick={() => setShowProjModal(false)} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] transition-opacity animate-fade-in cursor-pointer" />
      <div className="fixed top-0 right-0 bottom-0 z-55 w-full sm:w-[450px] bg-[#1a1d21]/95 backdrop-blur-[20px] border-l border-white/10 shadow-2xl p-6 flex flex-col gap-4 animate-slide-in-right text-slate-300 h-screen overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Tạo Kênh mới</h3>
          <button onClick={() => setShowProjModal(false)} className="text-slate-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
        </div>
        {error && <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-3 text-[10px] text-rose-400 font-medium text-center">{error}</div>}
        
        <div className="flex flex-wrap gap-1.5 mb-1 bg-white/2.5 p-2 rounded-xl border border-white/5">
          <span className="text-[9px] text-slate-400 w-full block mb-0.5 font-bold uppercase tracking-wider">Gợi ý chủ đề:</span>
          {['sprint', 'dev', 'design', 'bugs', 'marketing'].map((prefix) => (
            <button
              type="button"
              key={prefix}
              onClick={() => handlePrefixClick(prefix)}
              className="text-[10px] font-bold bg-[#a855f7]/10 hover:bg-[#a855f7]/20 text-[#c084fc] border border-[#a855f7]/15 px-2 py-0.5 rounded-lg transition-all cursor-pointer"
            >
              #{prefix}
            </button>
          ))}
        </div>

        <form onSubmit={handleCreateProject} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Tên kênh</label>
            <input
              type="text"
              ref={projInputRef}
              placeholder="VD: sprint-3-design"
              value={newProjName}
              onChange={(e) => setNewProjName(e.target.value)}
              className="input-glass py-2.5 text-xs"
              disabled={submitting}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Mô tả kênh</label>
            <input
              type="text"
              placeholder="Mục đích kênh này"
              value={newProjDesc}
              onChange={(e) => setNewProjDesc(e.target.value)}
              className="input-glass py-2.5 text-xs"
              disabled={submitting}
            />
          </div>
          <div className="flex items-center justify-between bg-white/2.5 p-3 rounded-xl border border-white/5">
            <div className="flex flex-col">
              <span className="text-xs font-bold text-white">Đặt kênh này là Riêng tư</span>
              <span className="text-[9px] text-slate-400 font-semibold mt-0.5">Chỉ thành viên được mời mới có thể vào xem</span>
            </div>
            <input
              type="checkbox"
              checked={isPrivateProj}
              onChange={(e) => {
                setIsPrivateProj(e.target.checked);
                if (e.target.checked) fetchWorkspaceMembers();
              }}
              className="h-4 w-4 rounded border-white/10 bg-black/40 text-purple-600 focus:ring-purple-500 focus:ring-opacity-25"
            />
          </div>
          {isPrivateProj && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Chọn thành viên tham gia</span>
              <div className="max-h-28 overflow-y-auto flex flex-col gap-1.5 border border-white/5 rounded-xl p-2 bg-black/20">
                {workspaceMembers.length === 0 ? (
                  <span className="text-[10px] text-slate-500 italic p-1">Không tìm thấy thành viên khả dụng</span>
                ) : workspaceMembers.map((member) => (
                  <label key={member.id} className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedMembers.includes(member.id)}
                      onChange={() => {
                        setSelectedMembers(prev =>
                          prev.includes(member.id) ? prev.filter(id => id !== member.id) : [...prev, member.id]
                        );
                      }}
                      className="rounded border-white/10 bg-black/40 text-purple-600 focus:ring-purple-500"
                    />
                    <span>{member.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="flex gap-2 justify-end mt-2">
            <button type="button" onClick={() => setShowProjModal(false)} className="bg-white/5 hover:bg-white/10 text-slate-300 font-bold px-4 py-2 rounded-xl text-xs cursor-pointer">Hủy</button>
            <button type="submit" disabled={submitting} className="bg-[#a855f7] hover:bg-[#9333ea] text-white font-extrabold px-4 py-2 rounded-xl text-xs cursor-pointer flex items-center gap-1.5">{submitting ? 'Đang tạo...' : 'Tạo kênh'}</button>
          </div>
        </form>
      </div>
    </>
  );
}
