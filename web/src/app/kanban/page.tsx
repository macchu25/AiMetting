'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { api } from '@/lib/api';
import { 
  Plus, 
  CalendarBlank, 
  User as UserIcon, 
  FileText,
  Trash,
  CheckCircle,
  Clock,
  Briefcase
} from '@phosphor-icons/react';

interface Meeting {
  _id: string;
  title: string;
}

interface Task {
  _id: string;
  description: string;
  assignedTo: string;
  priority: 'high' | 'medium' | 'low';
  status: 'todo' | 'in_progress' | 'done';
  deadline: string;
  meetingId: Meeting;
}

export default function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  
  // Create task states
  const [description, setDescription] = useState('');
  const [meetingId, setMeetingId] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [deadline, setDeadline] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activeDragColumn, setActiveDragColumn] = useState<'todo' | 'in_progress' | 'done' | null>(null);

  const loadKanbanData = async () => {
    try {
      const tasksData = await api.getTasks();
      const meetingsData = await api.getMeetings();
      setTasks(tasksData);
      setMeetings(meetingsData);
      
      if (meetingsData.length > 0) {
        setMeetingId(meetingsData[0]._id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadKanbanData();
  }, []);

  // HTML5 Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('taskId', id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: 'todo' | 'in_progress' | 'done') => {
    e.preventDefault();
    setActiveDragColumn(null);
    const taskId = e.dataTransfer.getData('taskId');
    if (!taskId) return;

    // Optimistically update status local state
    setTasks(prev => prev.map(t => t._id === taskId ? { ...t, status: targetStatus } : t));

    try {
      await api.updateTask(taskId, { status: targetStatus });
    } catch (err) {
      console.error(err);
      // Revert if error
      loadKanbanData();
    }
  };

  const handleCreateTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !meetingId) {
      setError('Vui lòng điền mô tả và chọn cuộc họp tương ứng');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const newTask = await api.createTask({
        description,
        meetingId,
        assignedTo,
        priority,
        deadline: deadline || null,
        status: 'todo'
      });
      
      setTasks(prev => [...prev, newTask]);
      setModalOpen(false);
      setDescription('');
      setAssignedTo('');
      setDeadline('');
      
      await loadKanbanData();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi tạo nhiệm vụ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!confirm('Bạn có muốn xóa nhiệm vụ này?')) return;
    try {
      await api.deleteTask(id);
      setTasks(prev => prev.filter(t => t._id !== id));
    } catch (err) {
      alert('Không thể xóa nhiệm vụ');
    }
  };

  const columns: { id: 'todo' | 'in_progress' | 'done'; title: string; colorClass: string; icon: any }[] = [
    { id: 'todo', title: 'Cần làm', colorClass: 'border-t-amber-500 bg-amber-500/5', icon: Clock },
    { id: 'in_progress', title: 'Đang làm', colorClass: 'border-t-cyan-500 bg-cyan-500/5', icon: Briefcase },
    { id: 'done', title: 'Hoàn thành', colorClass: 'border-t-emerald-500 bg-emerald-500/5', icon: CheckCircle }
  ];

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 h-full">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight sm:text-3xl">Bảng Kanban</h1>
            <p className="text-sm text-slate-400">Kéo thả các thẻ công việc để thay đổi trạng thái và theo dõi tiến độ.</p>
          </div>
          {meetings.length > 0 && (
            <button
              onClick={() => setModalOpen(true)}
              className="glow-btn flex items-center justify-center gap-2 px-4 py-2.5 text-sm"
            >
              <Plus className="h-4.5 w-4.5" />
              Thêm công việc
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-t-purple-600 border-purple-900/30"></div>
          </div>
        ) : (
          /* Kanban Columns */
          <div className="grid gap-6 md:grid-cols-3 flex-1 overflow-hidden min-h-[500px]">
            {columns.map(col => {
              const colTasks = tasks.filter(t => t.status === col.id);
              const ColIcon = col.icon;
              const isCurrentDragOver = activeDragColumn === col.id;
              
              return (
                <div
                  key={col.id}
                  onDragOver={handleDragOver}
                  onDragEnter={() => setActiveDragColumn(col.id)}
                  onDragLeave={() => setActiveDragColumn(null)}
                  onDrop={(e) => handleDrop(e, col.id)}
                  className={`flex flex-col rounded-xl border border-slate-900 border-t-4 ${
                    isCurrentDragOver 
                      ? 'border-[#a855f7] bg-[#a855f7]/5 shadow-[0_0_15px_rgba(168,85,247,0.1)] scale-[1.01]' 
                      : col.colorClass
                  } p-4 max-h-[70vh] overflow-hidden transition-all duration-200`}
                >
                  <div className="flex items-center justify-between mb-4 border-b border-slate-900 pb-2.5">
                    <div className="flex items-center gap-2">
                      <ColIcon className="h-4.5 w-4.5 text-slate-400" />
                      <h4 className="text-sm font-bold text-white uppercase tracking-wider">{col.title}</h4>
                    </div>
                    <span className="text-xs bg-slate-950/60 text-slate-400 px-2 py-0.5 rounded-full font-bold">
                      {colTasks.length}
                    </span>
                  </div>

                  {/* Cards Container */}
                  <div className="flex-1 space-y-3.5 overflow-y-auto pr-1">
                    {colTasks.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-center text-slate-600">
                        <p className="text-xs font-semibold">Chưa có nhiệm vụ</p>
                        <p className="text-[10px] mt-0.5">Kéo thả thẻ vào đây</p>
                      </div>
                    ) : (
                      colTasks.map(task => (
                        <div
                          key={task._id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, task._id)}
                          className="glass-card p-4 border border-slate-900 bg-[#0c1122]/90 hover:bg-[#0c1122] cursor-grab active:cursor-grabbing flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex justify-between items-start gap-2">
                              <span className={`badge badge-${task.priority} text-[9px]`}>
                                {task.priority}
                              </span>
                              <button
                                onClick={() => handleDeleteTask(task._id)}
                                className="text-slate-500 hover:text-red-400 transition-all"
                              >
                                <Trash className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="text-xs font-semibold text-slate-200 mt-2 line-clamp-2">
                              {task.description}
                            </p>
                          </div>

                          <div className="mt-4 border-t border-slate-950 pt-2 flex flex-col gap-1">
                            {task.meetingId && (
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-bold truncate">
                                <FileText className="h-3 w-3 shrink-0" />
                                <span className="truncate">{task.meetingId.title}</span>
                              </div>
                            )}
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium">
                              <span className="flex items-center gap-1">
                                <UserIcon className="h-3 w-3" />
                                {task.assignedTo}
                              </span>
                              {task.deadline && (
                                <span className="flex items-center gap-1">
                                  <CalendarBlank className="h-3 w-3" />
                                  {new Date(task.deadline).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Task Creation Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="glass-card w-full max-w-md p-6 flex flex-col gap-4 border border-purple-500/20 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                <h4 className="text-base font-bold text-white">Thêm nhiệm vụ thủ công</h4>
                <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              {error && (
                <div className="rounded-lg bg-red-950/40 border border-red-500/30 p-3 text-xs text-red-400">
                  {error}
                </div>
              )}

              <form onSubmit={handleCreateTaskSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-400">Liên kết cuộc họp</label>
                  <select
                    value={meetingId}
                    onChange={(e) => setMeetingId(e.target.value)}
                    className="input-field bg-slate-950"
                    required
                  >
                    {meetings.map(m => (
                      <option key={m._id} value={m._id}>{m.title}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-400">Mô tả công việc</label>
                  <textarea
                    rows={2}
                    placeholder="VD: Cập nhật schema cho cơ sở dữ liệu"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="input-field resize-none"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-400">Người phụ trách</label>
                  <input
                    type="text"
                    placeholder="VD: Nhung Nguyễn"
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-400">Độ ưu tiên</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as any)}
                      className="input-field bg-slate-950"
                    >
                      <option value="low">Thấp</option>
                      <option value="medium">Trung bình</option>
                      <option value="high">Cao</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-400">Hạn chót</label>
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="input-field bg-slate-950"
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end mt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-900"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    className="glow-btn px-4 py-2 text-xs"
                    disabled={submitting}
                  >
                    Tạo nhiệm vụ
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
