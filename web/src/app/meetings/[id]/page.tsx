'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import { api } from '@/lib/api';
import { 
  CalendarBlank, 
  Clock, 
  Users, 
  FileText, 
  Trash, 
  Play, 
  ArrowLeft,
  Sparkle,
  PaperPlaneRight,
  DownloadSimple,
  SpeakerHigh,
  ChatText,
  Copy,
  GridFour,
  VideoCamera,
  Monitor,
  DotsThree,
  UserPlus,
  Microphone
} from '@phosphor-icons/react';

interface TranscriptSegment {
  speaker: string;
  text: string;
}

interface Meeting {
  _id: string;
  title: string;
  date: string;
  duration: number;
  participants: string[];
  audioUrl: string;
  summary: string;
  keyDecisions: string[];
  transcript: TranscriptSegment[];
}

interface Task {
  _id: string;
  description: string;
  assignedTo: string;
  priority: string;
  status: string;
  deadline: string;
}

interface ChatMessage {
  _id?: string;
  message: string;
  response: string;
}

export default function MeetingDetail() {
  const router = useRouter();
  const params = useParams();
  const meetingId = params.id as string;

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Active speaker states
  const [activeSpeaker, setActiveSpeaker] = useState<string>('Catherine');
  const [currentCaptionIdx, setCurrentCaptionIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const playbackIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Chat Q&A state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userQuery, setUserQuery] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Triaging Tasks state
  const [pendingTasks, setPendingTasks] = useState<Task[]>([]);

  // Webcam mic/cam toggles
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);

  // Static mock webcam participants at the top matching reference
  const webcamParticipants = [
    { name: 'Angel Alcocer', initials: 'AA', bg: 'from-blue-600/20 to-indigo-950/20' },
    { name: 'Corey Osborn', initials: 'CO', bg: 'from-emerald-600/20 to-teal-950/20' },
    { name: 'Julia Ross', initials: 'JR', bg: 'from-amber-600/20 to-orange-950/20' },
    { name: 'Allan Amador', initials: 'AM', bg: 'from-purple-600/20 to-fuchsia-950/20' },
  ];

  useEffect(() => {
    const loadMeetingDetails = async () => {
      try {
        const data = await api.getMeetingDetails(meetingId);
        setMeeting(data.meeting);
        setTasks(data.tasks);

        // Treat 'todo' tasks as pending actions
        setPendingTasks(data.tasks.filter((t: Task) => t.status === 'todo'));

        if (data.meeting.transcript && data.meeting.transcript.length > 0) {
          setActiveSpeaker(data.meeting.transcript[0].speaker);
        }

        // Load chat history
        const history = await api.getChatHistory(meetingId);
        setChatMessages(history);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (meetingId) {
      loadMeetingDetails();
    }
  }, [meetingId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Handle caption updates during audio playback simulation
  useEffect(() => {
    if (isPlaying && meeting?.transcript && meeting.transcript.length > 0) {
      playbackIntervalRef.current = setInterval(() => {
        setCurrentCaptionIdx(prev => {
          const nextIdx = (prev + 1) % meeting.transcript.length;
          setActiveSpeaker(meeting.transcript[nextIdx].speaker);
          return nextIdx;
        });
      }, 4000);
    } else {
      if (playbackIntervalRef.current) clearInterval(playbackIntervalRef.current);
    }

    return () => {
      if (playbackIntervalRef.current) clearInterval(playbackIntervalRef.current);
    };
  }, [isPlaying, meeting]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuery.trim() || chatSending) return;

    const queryText = userQuery;
    setUserQuery('');
    setChatSending(true);

    const optimisticMessage: ChatMessage = {
      message: queryText,
      response: '...'
    };
    setChatMessages(prev => [...prev, optimisticMessage]);

    try {
      const chatRes = await api.chatWithMeeting(queryText, meetingId);
      setChatMessages(prev => prev.map((msg, index) => 
        index === prev.length - 1 ? chatRes : msg
      ));
    } catch (err) {
      console.error(err);
      setChatMessages(prev => prev.slice(0, -1));
    } finally {
      setChatSending(false);
    }
  };

  const handleApproveTask = async (taskId: string) => {
    try {
      await api.updateTask(taskId, { status: 'in_progress' });
      setPendingTasks(prev => prev.filter(t => t._id !== taskId));
      const data = await api.getMeetingDetails(meetingId);
      setTasks(data.tasks);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDenyTask = async (taskId: string) => {
    try {
      await api.deleteTask(taskId);
      setPendingTasks(prev => prev.filter(t => t._id !== taskId));
      const data = await api.getMeetingDetails(meetingId);
      setTasks(data.tasks);
    } catch (err) {
      console.error(err);
    }
  };

  const copyJoiningLink = () => {
    navigator.clipboard.writeText(`virtufit.co/join/${meetingId.slice(-6)}`);
    alert('Đã sao chép liên kết cuộc họp!');
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-t-[#0ea5e9] border-white/10"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!meeting) return null;

  const currentCaption = meeting.transcript?.[currentCaptionIdx] || { 
    speaker: activeSpeaker || 'Catherine', 
    text: 'I never know what made it so exciting' 
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-5 h-full text-slate-200">
        
        {/* Top Header Section */}
        <div className="flex items-center justify-between border-b border-white/5 pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/dashboard')}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 border border-white/8 text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              <ArrowLeft className="h-4.5 w-4.5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0ea5e9] shrink-0"></span>
                <h1 className="text-sm font-bold text-white tracking-tight">{meeting.title}</h1>
              </div>
              <p className="text-[10px] text-slate-500 font-semibold mt-0.5 ml-3.5">
                📅 {new Date(meeting.date).toLocaleDateString()}  •  ⏱️ {meeting.duration} mins
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <a
              href={api.getPDFDownloadUrl(meetingId)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-[10px] font-bold text-[#0ea5e9] bg-[#0ea5e9]/10 hover:bg-[#0ea5e9] hover:text-[#0c0e17] transition-all px-3 py-1.5 rounded-lg border border-[#0ea5e9]/20"
            >
              <DownloadSimple className="h-3.5 w-3.5" />
              Tải PDF
            </a>
            <button
              onClick={() => {
                if (confirm('Xóa cuộc họp này?')) {
                  api.deleteMeeting(meetingId).then(() => router.push('/dashboard'));
                }
              }}
              className="flex items-center gap-2 text-[10px] font-bold text-rose-400 bg-rose-500/10 hover:bg-rose-50 hover:text-white transition-all px-3 py-1.5 rounded-lg border border-rose-500/20 cursor-pointer"
            >
              <Trash className="h-3.5 w-3.5" />
              Xóa
            </button>
          </div>
        </div>

        {/* Dashboard Layout GridFour matching Glassmorphism style */}
        <div className="grid gap-5 lg:grid-cols-3 xl:grid-cols-4 flex-1 overflow-hidden">
          
          {/* LEFT & CENTER: Feeds + VideoCamera screen + Control footer */}
          <div className="lg:col-span-2 xl:col-span-3 flex flex-col gap-4 overflow-y-auto pr-1">
            
            {/* Top row: Webcam Panels (Glass style) */}
            <div className="grid grid-cols-4 gap-3">
              {webcamParticipants.map((member, idx) => (
                <div 
                  key={idx} 
                  className={`h-24 bg-gradient-to-br ${member.bg} rounded-2xl border border-white/5 flex flex-col justify-between p-3 relative overflow-hidden backdrop-blur-sm`}
                >
                  {/* Small soft-blue active marker */}
                  <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#0ea5e9] border border-[#131622]"></span>
                  <div className="flex-1 flex items-center justify-center">
                    <span className="text-slate-400 font-extrabold text-sm tracking-widest">{member.initials}</span>
                  </div>
                  <span className="bg-black/35 text-[9px] font-semibold text-slate-300 px-2 py-0.5 rounded-md self-start truncate max-w-full">
                    {member.name}
                  </span>
                </div>
              ))}
            </div>

            {/* Main Speaker Screen with Overlay Controls */}
            <div className="video-frame-card h-[380px] flex flex-col justify-between p-4 bg-gradient-to-b from-white/5 via-white/2 to-black/20 border border-white/5 relative">
              
              {/* Top info strip overlay */}
              <div className="flex items-center justify-between z-10">
                <span className="flex items-center gap-1.5 text-[9px] font-bold text-[#0ea5e9] bg-black/45 backdrop-blur-md px-2.5 py-1 rounded-full uppercase tracking-wider border border-white/5">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                  Recording | 04:20
                </span>
                
                <span className="text-[9px] bg-black/45 px-3 py-1 rounded-full text-slate-300 font-bold uppercase tracking-widest border border-white/5">
                  Active Feed
                </span>
              </div>

              {/* Center graphic: Speaking silhouette */}
              <div className="absolute inset-0 flex items-center justify-center opacity-5">
                <Users className="h-44 w-44 text-[#0ea5e9]" />
              </div>

              {/* Subtitle turn overlay (Catherine speaking) */}
              <div className="caption-overlay z-10 mx-auto max-w-[80%]">
                <span className="caption-speaker">{currentCaption.speaker}</span>
                <p className="caption-text font-semibold">
                  "{currentCaption.text}"
                </p>
              </div>

              {/* Bottom bar overlay controls inside webcam */}
              <div className="flex items-center justify-between z-10 mt-2 bg-black/45 backdrop-blur-md p-2 rounded-2xl border border-white/5">
                {/* Volume slider */}
                <div className="flex items-center gap-2">
                  <SpeakerHigh className="h-4 w-4 text-slate-400 hover:text-white" />
                  <div className="h-1 w-16 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full w-2/3 bg-[#0ea5e9]"></div>
                  </div>
                </div>

                {/* Main controls (Microphone, Camera, End Call, screenshare, settings) */}
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setIsMicOn(!isMicOn)}
                    className={`h-8 w-8 rounded-full flex items-center justify-center ${
                      isMicOn ? 'bg-white/5 border border-white/5 text-slate-200 hover:bg-white/10' : 'bg-rose-500/20 border border-rose-500/30 text-rose-400 hover:bg-rose-500/40'
                    } transition-all cursor-pointer`}
                  >
                    <Microphone className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={() => setIsCamOn(!isCamOn)}
                    className={`h-8 w-8 rounded-full flex items-center justify-center ${
                      isCamOn ? 'bg-white/5 border border-white/5 text-slate-200 hover:bg-white/10' : 'bg-rose-500/20 border border-rose-500/30 text-rose-400 hover:bg-rose-500/40'
                    } transition-all cursor-pointer`}
                  >
                    <VideoCamera className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="h-10 w-10 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/20 hover:scale-105 hover:bg-rose-600 transition-all cursor-pointer"
                    title={isPlaying ? 'Pause' : 'Play'}
                  >
                    <Play className="h-4 w-4 fill-white text-rose-500" />
                  </button>
                  <button className="h-8 w-8 rounded-full bg-white/5 border border-white/5 text-slate-200 hover:bg-white/10 transition-all cursor-pointer">
                    <Monitor className="h-4 w-4" />
                  </button>
                  <button className="h-8 w-8 rounded-full bg-white/5 border border-white/5 text-slate-200 hover:bg-white/10 transition-all cursor-pointer">
                    <DotsThree className="h-4 w-4" />
                  </button>
                </div>

                {/* Status chip */}
                <span className="text-[8px] bg-white/5 text-[#0ea5e9] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border border-white/5">
                  Ping 12ms
                </span>
              </div>

            </div>

            {/* Bottom participant row + copy link */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 glass-card p-4">
              <div className="flex items-center gap-3">
                <GridFour className="h-4 w-4 text-slate-500" />
                <span className="text-xs font-bold text-white">Participants ({1 + webcamParticipants.length})</span>
                
                {/* Overlapping round avatar chips */}
                <div className="flex -space-x-2">
                  <span className="h-6 w-6 rounded-full bg-[#0ea5e9] border border-[#131622] flex items-center justify-center text-[8px] font-black text-[#0c0e17]">C</span>
                  <span className="h-6 w-6 rounded-full bg-blue-500 border border-[#131622] flex items-center justify-center text-[8px] font-black text-white">A</span>
                  <span className="h-6 w-6 rounded-full bg-teal-500 border border-[#131622] flex items-center justify-center text-[8px] font-black text-white">C</span>
                  <span className="h-6 w-6 rounded-full bg-amber-500 border border-[#131622] flex items-center justify-center text-[8px] font-black text-white">J</span>
                  <span className="h-6 w-6 rounded-full bg-slate-800 border border-[#131622] flex items-center justify-center text-[8px] font-bold text-slate-400">+35</span>
                </div>

                <button className="flex items-center gap-1.5 bg-[#0ea5e9]/10 border border-[#0ea5e9]/25 text-[#0ea5e9] hover:bg-[#0ea5e9]/20 text-[10px] font-black px-2.5 py-1.5 rounded-lg transition-all cursor-pointer">
                  <UserPlus className="h-3 w-3 fill-current" />
                  Add Participant
                </button>
              </div>

              {/* Copy joining url */}
              <div className="flex items-center gap-2 bg-black/20 px-3 py-1.5 rounded-xl border border-white/5 max-w-xs w-full justify-between">
                <span className="text-[10px] text-slate-500 truncate font-semibold">virtufit.co/join/{meetingId.slice(-6)}</span>
                <button onClick={copyJoiningLink} className="text-[#0ea5e9] hover:text-white shrink-0 cursor-pointer">
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Bottom summary and key decisions */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="glass-card p-5 flex flex-col gap-2">
                <h4 className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5 border-b border-white/5 pb-2">
                  <FileText className="h-3.5 w-3.5 text-[#0ea5e9]" />
                  Tóm tắt cuộc họp
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed font-medium">
                  {meeting.summary || 'Không có tóm tắt.'}
                </p>
              </div>

              <div className="glass-card p-5 flex flex-col gap-2">
                <h4 className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5 border-b border-white/5 pb-2">
                  <Sparkle className="h-3.5 w-3.5 text-[#0ea5e9]" />
                  Quyết định chính
                </h4>
                {meeting.keyDecisions && meeting.keyDecisions.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-300 font-medium">
                    {meeting.keyDecisions.map((decision, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#0ea5e9] mt-1.5 shrink-0"></span>
                        <span>{decision}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500 italic">Chưa ghi nhận quyết định.</p>
                )}
              </div>
            </div>

          </div>

          {/* RIGHT DRAWER: Pending actions + Chat thread bubbles */}
          <div className="flex flex-col gap-4 h-[700px] lg:h-auto overflow-hidden">
            
            {/* Top pending user admit card (Glass style) */}
            <div className="pending-alert-drawer flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0ea5e9]"></span>
                  <h4 className="text-[10px] font-extrabold uppercase text-white tracking-wider">Pending</h4>
                </div>
                <span className="text-[8px] bg-[#0ea5e9]/15 text-[#0ea5e9] px-2 py-0.5 rounded-full font-bold">
                  Join Request
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-white/5 border border-white/5 flex items-center justify-center text-xs font-bold text-[#0ea5e9] shrink-0">
                  RD
                </div>
                <div className="flex-1 overflow-hidden">
                  <h5 className="text-xs font-bold text-white">Ruben Dias</h5>
                  <p className="text-[9px] text-slate-400 font-medium truncate">Want to join the meeting!</p>
                </div>
              </div>
              
              {/* Admit / Deny buttons */}
              <div className="flex gap-2 justify-end">
                <button 
                  onClick={() => alert('Đã phê duyệt tham gia cuộc họp')}
                  className="btn-cyan-small py-1 px-3.5 text-[9px] hover:bg-white/10"
                >
                  Admit
                </button>
                <button 
                  onClick={() => alert('Đã từ chối tham gia cuộc họp')}
                  className="btn-red-small py-1 px-3.5 text-[9px] hover:bg-rose-600"
                >
                  deny
                </button>
              </div>
            </div>

            {/* Bottom RAG Chat container (Glass style) */}
            <div className="glass-card flex-1 flex flex-col overflow-hidden border border-[#1b1e2c]">
              
              <div className="p-3.5 border-b border-white/5 bg-white/3 flex items-center gap-2 shrink-0">
                <Sparkle className="h-4 w-4 text-[#0ea5e9]" />
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase text-white tracking-wider">Hỏi Trợ lý AI</h4>
                  <p className="text-[9px] text-slate-500 font-semibold mt-0.5">Hỗ trợ tra cứu nhanh trong cuộc họp</p>
                </div>
              </div>

              {/* Chat Thread logs */}
              <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 bg-transparent">
                {/* Seed messages mimicking the screenshot */}
                <div className="flex flex-col gap-1">
                  <span className="text-[8px] text-slate-500 ml-1">Ruben Dias</span>
                  <div className="self-start max-w-[85%] rounded-2xl rounded-tl-sm bg-white/5 border border-white/5 text-slate-300 px-3.5 py-1.5 text-xs font-medium">
                    hello (am)
                  </div>
                  <div className="self-start max-w-[85%] rounded-2xl rounded-tl-sm bg-white/5 border border-white/5 text-slate-300 px-3.5 py-1.5 text-xs font-medium mt-1">
                    I really love your work 👍
                  </div>
                </div>

                <div className="flex flex-col gap-1 items-end">
                  <span className="text-[8px] text-slate-500 mr-1">Catherine</span>
                  <div className="self-end max-w-[85%] rounded-2xl rounded-tr-sm bg-[#0ea5e9]/10 border border-[#0ea5e9]/20 text-white px-3.5 py-1.5 text-xs font-medium">
                    hi y'all 👋
                  </div>
                  <div className="self-end max-w-[85%] rounded-2xl rounded-tr-sm bg-[#0ea5e9]/10 border border-[#0ea5e9]/20 text-white px-3.5 py-1.5 text-xs font-medium mt-1">
                    Thank you, I also love it
                  </div>
                </div>

                {/* Live chat logs from the state */}
                {chatMessages.map((msg, index) => (
                  <div key={index} className="flex flex-col gap-2">
                    <div className="flex flex-col gap-1 items-end">
                      <span className="text-[8px] text-slate-500 mr-1">User</span>
                      <div className="self-end max-w-[85%] rounded-2xl rounded-tr-sm bg-[#0ea5e9]/10 border border-[#0ea5e9]/20 text-white px-3.5 py-1.5 text-xs font-medium">
                        {msg.message}
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-1">
                      <span className="text-[8px] text-slate-500 ml-1">AI Assistant</span>
                      <div className="self-start max-w-[85%] rounded-2xl rounded-tl-sm bg-white/5 border border-white/5 text-slate-300 px-3.5 py-1.5 text-xs leading-relaxed font-medium">
                        {msg.response === '...' ? (
                          <div className="flex gap-1 py-1">
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500"></span>
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500" style={{ animationDelay: '0.2s' }}></span>
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500" style={{ animationDelay: '0.4s' }}></span>
                          </div>
                        ) : (
                          msg.response
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendChat} className="p-3 border-t border-white/5 bg-transparent flex gap-2 shrink-0">
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  className="input-glass flex-1 py-2 text-xs"
                  disabled={chatSending}
                />
                <button
                  type="submit"
                  className="flex items-center justify-center h-8 w-8 rounded-lg bg-[#0ea5e9]/10 border border-[#0ea5e9]/25 text-[#0ea5e9] hover:bg-[#0ea5e9]/20 transition-all cursor-pointer"
                  disabled={chatSending || !userQuery.trim()}
                >
                  <PaperPlaneRight className="h-3.5 w-3.5" />
                </button>
              </form>

            </div>

          </div>

        </div>

      </div>
    </DashboardLayout>
  );
}
