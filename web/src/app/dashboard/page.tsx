'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { 
  CalendarBlank, 
  Clock, 
  Plus, 
  Users, 
  CheckCircle, 
  Warning,
  Sparkle,
  CaretRight,
  FileText
} from '@phosphor-icons/react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

interface Meeting {
  _id: string;
  title: string;
  date: string;
  duration: number;
  participants: string[];
  summary: string;
  keyDecisions: string[];
}

interface Task {
  _id: string;
  description: string;
  priority: string;
  status: string;
  deadline: string;
}

export default function Dashboard() {
  const router = useRouter();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = async () => {
    try {
      const meetingsData = await api.getMeetings();
      const tasksData = await api.getTasks();
      setMeetings(meetingsData);
      setTasks(tasksData);
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    
    socket.on('meeting-processed', () => {
      loadDashboardData();
    });

    return () => {
      socket.off('meeting-processed');
    };
  }, []);

  // Stats calculation
  const totalMeetings = meetings.length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'done').length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  const overdueTasks = tasks.filter(t => {
    if (t.status === 'done') return false;
    if (!t.deadline) return false;
    return new Date(t.deadline) < new Date();
  }).length;

  const chartData = [
    { name: 'T5', cuochop: 2, congviec: 3 },
    { name: 'T6', cuochop: 4, congviec: 7 },
    { name: 'T7', cuochop: 3, congviec: 5 },
    { name: 'CN', cuochop: 0, congviec: 0 },
    { name: 'T2', cuochop: 5, congviec: 12 },
    { name: 'T3', cuochop: 6, congviec: 15 },
    { name: 'T4', cuochop: totalMeetings, congviec: totalTasks }
  ];

  const triggerGlobalUpload = () => {
    router.push('?upload=true');
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        
        {/* Header Title with Button */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight sm:text-3xl">Tổng quan</h1>
            <p className="text-sm text-slate-400">Chào mừng quay trở lại. Đây là tiến độ cuộc họp & dự án của bạn.</p>
          </div>
          <button
            onClick={triggerGlobalUpload}
            className="bg-white hover:bg-slate-100 text-slate-900 font-bold flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs transition-all duration-200 shadow-sm cursor-pointer"
          >
            <Plus className="h-4.5 w-4.5" />
            Cuộc họp mới
          </button>
        </div>

        {/* Info GridFour Summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          
          <div className="glass-card p-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tổng số cuộc họp</p>
              <h3 className="text-2xl font-bold text-white mt-1">{totalMeetings}</h3>
            </div>
            <div className="h-10 w-10 rounded-lg bg-[#0ea5e9]/10 border border-[#0ea5e9]/20 flex items-center justify-center text-[#0ea5e9]">
              <CalendarBlank className="h-5 w-5" />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Nhiệm vụ Kanban</p>
              <h3 className="text-2xl font-bold text-white mt-1">{totalTasks}</h3>
            </div>
            <div className="h-10 w-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Clock className="h-5 w-5" />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tỷ lệ hoàn thành</p>
              <h3 className="text-2xl font-bold text-white mt-1">{completionRate}%</h3>
            </div>
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle className="h-5 w-5" />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Nhiệm vụ quá hạn</p>
              <h3 className="text-2xl font-bold text-white mt-1">{overdueTasks}</h3>
            </div>
            <div className="h-10 w-10 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <Warning className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Charts & Latest Q&A */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Analytics Chart */}
          <div className="glass-card p-6 lg:col-span-2 flex flex-col gap-4">
            <div>
              <h4 className="text-base font-bold text-white">Xu hướng hoạt động</h4>
              <p className="text-xs text-slate-400">Tần suất thảo luận và phân chia công việc hàng tuần</p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorMeetings" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorTasks" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#131622', borderColor: 'rgba(255,255,255,0.08)', color: '#f8fafc', borderRadius: 12 }} />
                  <Area type="monotone" dataKey="cuochop" stroke="#38bdf8" strokeWidth={2.5} fillOpacity={1} fill="url(#colorMeetings)" name="Cuộc họp" />
                  <Area type="monotone" dataKey="congviec" stroke="#a855f7" strokeWidth={2.5} fillOpacity={1} fill="url(#colorTasks)" name="Công việc" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Quick AI tips */}
          <div className="glass-card p-6 flex flex-col gap-4 justify-between">
            <div>
              <div className="flex items-center gap-2 text-[#0ea5e9] mb-2">
                <Sparkle className="h-5 w-5" />
                <h4 className="text-base font-bold text-white">Khuyến nghị từ Trợ lý</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed mb-4 font-semibold">
                Phân tích dữ liệu cuộc họp gần đây cho thấy tần suất họp của nhóm đang ổn định, tuy nhiên:
              </p>
              <ul className="space-y-3 text-xs text-slate-300 font-medium">
                <li className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0ea5e9] mt-1.5 shrink-0"></span>
                  <span><strong>Sprint 2:</strong> Có {overdueTasks} nhiệm vụ đã quá hạn chót. Cần trao đổi với các thành viên phụ trách sớm.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-purple-500 mt-1.5 shrink-0"></span>
                  <span>Thời lượng thảo luận trung bình giảm xuống còn 12 phút giúp nâng cao 25% hiệu quả làm việc.</span>
                </li>
              </ul>
            </div>
            <Link
              href="/chat"
              className="flex items-center justify-between text-xs font-bold text-[#0ea5e9] hover:text-[#38bdf8] transition-all mt-4 border-t border-white/5 pt-4"
            >
              Trò chuyện với AI về các dự án
              <CaretRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Meetings GridFour */}
        <div className="flex flex-col gap-4">
          <h4 className="text-base font-bold text-white">Cuộc họp gần đây</h4>
          {loading ? (
            <div className="flex h-32 items-center justify-center glass-card">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-t-[#0ea5e9] border-white/10"></div>
            </div>
          ) : meetings.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 glass-card text-center">
              <FileText className="h-12 w-12 text-slate-500 mb-3" />
              <p className="text-sm text-slate-400 font-medium">Bạn chưa lưu cuộc họp nào</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">Tải lên tệp âm thanh ghi âm cuộc họp đầu tiên để AI tiến hành phân tích.</p>
              <button
                onClick={triggerGlobalUpload}
                className="bg-white hover:bg-slate-100 text-slate-900 font-bold px-4 py-2 rounded-xl text-xs transition-all duration-200 shadow-sm cursor-pointer"
              >
                Tải lên ngay
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {meetings.map((meeting) => (
                <div key={meeting._id} className="glass-card p-6 flex flex-col justify-between h-56">
                  <div>
                    <span className="text-[10px] font-bold text-[#0ea5e9] bg-[#0ea5e9]/10 px-2.5 py-0.5 rounded-full uppercase border border-[#0ea5e9]/15">
                      Hoàn thành
                    </span>
                    <h5 className="font-bold text-white text-base mt-3 line-clamp-1">{meeting.title}</h5>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 font-semibold">
                      <CalendarBlank className="h-3.5 w-3.5" />
                      {new Date(meeting.date).toLocaleDateString()}
                      <Users className="h-3.5 w-3.5 ml-1.5" />
                      {meeting.participants.length} thành viên
                    </p>
                    <p className="text-xs text-slate-400 mt-3 line-clamp-3 font-medium">
                      {meeting.summary}
                    </p>
                  </div>
                  
                  <Link
                    href={`/meetings/${meeting._id}`}
                    className="mt-4 flex items-center justify-between text-xs font-bold text-[#0ea5e9] hover:text-[#38bdf8] transition-all border-t border-white/5 pt-3"
                  >
                    Xem biên bản & transcript
                    <CaretRight className="h-4 w-4" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </DashboardLayout>
  );
}
