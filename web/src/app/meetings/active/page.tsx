'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import { api } from '@/lib/api';
import { 
  Microphone, 
  MicrophoneSlash, 
  VideoCamera, 
  VideoCameraSlash, 
  PhoneSlash, 
  Users, 
  RadioButton, 
  SpeakerHigh, 
  Monitor, 
  DotsThree,
  FileText,
  UserPlus
} from '@phosphor-icons/react';

export default function ActiveMeeting() {
  const router = useRouter();

  // Media streams & recorders
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [title, setTitle] = useState('Cuộc họp thiết kế Sprint 3');
  const [participants, setParticipants] = useState('Emery George, Allan Amador, Julia Ross, Corey Osborn');

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize media devices (webcam & microphone)
  const startMedia = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      // Initialize recorder
      const mediaRecorder = new MediaRecorder(mediaStream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        setSubmitting(true);
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/mp3' });
        
        // Compile FormData
        const formData = new FormData();
        formData.append('audio', audioBlob, 'live_meeting.mp3');
        formData.append('title', title || 'Cuộc họp trực tuyến ' + new Date().toLocaleDateString());
        formData.append('participants', participants);
        formData.append('date', new Date().toISOString());

        try {
          const res = await api.uploadMeeting(formData);
          router.push(`/meetings/${res.meeting._id}`);
        } catch (err) {
          console.error('Lỗi tải cuộc họp lên:', err);
          alert('Đã xảy ra lỗi khi phân tích cuộc họp live.');
          setSubmitting(false);
        }
      };

      // Start recording automatically
      mediaRecorder.start(1000); // chunk every 1 sec
      setIsRecording(true);

      // Start duration timer
      setRecordTime(0);
      timerRef.current = setInterval(() => {
        setRecordTime(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.error('Không tiếp cận được thiết bị webcam/microphone:', err);
      alert('Vui lòng cấp quyền truy cập camera & mic để tham gia cuộc họp!');
    }
  };

  useEffect(() => {
    startMedia();

    return () => {
      // Clean streams & timers on unmount
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Toggle Microphone
  const toggleMic = () => {
    if (stream) {
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMicOn(audioTrack.enabled);
      }
    }
  };

  // Toggle Camera
  const toggleCam = () => {
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsCamOn(videoTrack.enabled);
      }
    }
  };

  // Stop meeting & upload
  const endMeeting = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    }
  };

  // Format seconds to MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-5 h-full text-slate-200">
        
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-white/5 pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse"></span>
            <div>
              <h1 className="text-sm font-bold text-white tracking-tight">Đang ghi âm cuộc họp trực tuyến...</h1>
              <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                Các thành viên trong phòng: {participants}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 bg-[#0ea5e9]/10 border border-[#0ea5e9]/20 px-3.5 py-1.5 rounded-xl">
            <RadioButton className="h-3.5 w-3.5 text-[#0ea5e9] animate-pulse" />
            <span className="text-[10px] font-black text-[#0ea5e9] tracking-wider uppercase">Live Room</span>
          </div>
        </div>

        {/* Live Meet GridFour */}
        <div className="grid gap-5 lg:grid-cols-3 xl:grid-cols-4 flex-1 overflow-hidden">
          
          {/* Main Webcam View Column */}
          <div className="lg:col-span-2 xl:col-span-3 flex flex-col gap-4 overflow-hidden justify-between">
            
            {/* Main Speaker Screen displaying actual User WebCam */}
            <div className="video-frame-card flex-1 flex flex-col justify-between p-4 bg-black/40 border border-white/5 relative min-h-[400px]">
              
              {/* Top overlay badges */}
              <div className="flex items-center justify-between z-10">
                <span className="flex items-center gap-1.5 text-[9px] font-bold text-rose-400 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full uppercase tracking-wider border border-white/5">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping"></span>
                  Ghi âm live | {formatTime(recordTime)}
                </span>
                
                <span className="text-[9px] bg-black/50 px-3 py-1 rounded-full text-slate-300 font-bold uppercase tracking-widest border border-white/5">
                  You (Presenter)
                </span>
              </div>

              {/* Local video feed element */}
              <div className="absolute inset-0 w-full h-full bg-slate-950 overflow-hidden flex items-center justify-center">
                {isCamOn ? (
                  <video ref={videoRef} 
                    autoPlay 
                    playsInline 
                    muted 
                    className="w-full h-full object-cover scale-x-[-1]" 
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="h-20 w-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xl font-bold text-slate-400">
                      EG
                    </div>
                    <span className="text-xs text-slate-500 font-semibold">Camera của bạn đã tắt</span>
                  </div>
                )}
              </div>

              {/* Live recording loader when analyzing */}
              {submitting && (
                <div className="absolute inset-0 z-30 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center gap-4">
                  <div className="h-12 w-12 animate-spin rounded-full border-4 border-t-[#0ea5e9] border-white/10"></div>
                  <div className="text-center">
                    <p className="text-sm font-semibold text-white">Đang xử lý biên bản cuộc họp...</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
                      AI đang chuyển đổi giọng nói thành văn bản và phân tích tóm tắt hành động cuộc họp.
                    </p>
                  </div>
                </div>
              )}

              {/* Bottom control overlays inside Google Meet card */}
              <div className="flex items-center justify-between z-10 bg-black/50 backdrop-blur-md p-2 rounded-2xl border border-white/5 mt-auto">
                <div className="flex items-center gap-2">
                  <SpeakerHigh className="h-4 w-4 text-slate-400" />
                  <div className="h-1 w-16 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full w-full bg-[#0ea5e9]"></div>
                  </div>
                </div>

                {/* Google Meet controls */}
                <div className="flex items-center gap-3">
                  <button 
                    onClick={toggleMic}
                    className={`h-9 w-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      isMicOn ? 'bg-white/5 border border-white/5 text-slate-200 hover:bg-white/10' : 'bg-rose-500/20 border border-rose-500/30 text-rose-400'
                    }`}
                  >
                    {isMicOn ? <Microphone className="h-4 w-4" /> : <MicrophoneSlash className="h-4 w-4" />}
                  </button>
                  
                  <button 
                    onClick={toggleCam}
                    className={`h-9 w-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      isCamOn ? 'bg-white/5 border border-white/5 text-slate-200 hover:bg-white/10' : 'bg-rose-500/20 border border-rose-500/30 text-rose-400'
                    }`}
                  >
                    {isCamOn ? <VideoCamera className="h-4 w-4" /> : <VideoCameraSlash className="h-4 w-4" />}
                  </button>

                  <button 
                    onClick={endMeeting}
                    disabled={submitting}
                    className="h-11 w-11 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/25 hover:bg-rose-600 hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:bg-slate-800 disabled:text-slate-600"
                    title="Gác máy & Phân tích cuộc họp"
                  >
                    <PhoneSlash className="h-5 w-5 fill-current" />
                  </button>

                  <button className="h-9 w-9 rounded-full bg-white/5 border border-white/5 text-slate-200 hover:bg-white/10 transition-all cursor-pointer">
                    <Monitor className="h-4 w-4" />
                  </button>
                  <button className="h-9 w-9 rounded-full bg-white/5 border border-white/5 text-slate-200 hover:bg-white/10 transition-all cursor-pointer">
                    <DotsThree className="h-4 w-4" />
                  </button>
                </div>

                <span className="text-[8px] bg-[#0ea5e9]/10 border border-[#0ea5e9]/20 text-[#0ea5e9] px-2 py-0.5 rounded-full font-bold uppercase">
                  Connected
                </span>
              </div>

            </div>

          </div>

          {/* Right Column: GearSix and Mock Participants */}
          <div className="flex flex-col gap-4 overflow-y-auto">
            
            {/* Meeting GearSix Form */}
            <div className="glass-card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                <FileText className="h-4 w-4 text-[#0ea5e9]" />
                <h4 className="text-[10px] font-extrabold uppercase text-white tracking-wider">Thông tin cuộc họp</h4>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Tên cuộc họp</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-glass text-xs"
                  placeholder="VD: Họp thiết kế Sprint 3"
                  disabled={submitting}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Thành viên tham gia</label>
                <input
                  type="text"
                  value={participants}
                  onChange={(e) => setParticipants(e.target.value)}
                  className="input-glass text-xs"
                  placeholder="VD: Emery, Allan, Julia"
                  disabled={submitting}
                />
              </div>
            </div>

            {/* Mock Active Participants list */}
            <div className="glass-card p-5 flex-1 flex flex-col gap-3 min-h-[220px]">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#0ea5e9]" />
                  <h4 className="text-[10px] font-extrabold uppercase text-white tracking-wider">Thành viên (3)</h4>
                </div>
                <span className="text-[8px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                  Online
                </span>
              </div>

              <div className="flex flex-col gap-3 flex-1 overflow-y-auto">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-blue-500 border border-white/10 flex items-center justify-center text-xs font-black text-white shrink-0">AA</div>
                  <div className="flex-1 overflow-hidden">
                    <h5 className="text-xs font-bold text-white truncate">Allan Amador</h5>
                    <p className="text-[9px] text-slate-500 font-semibold truncate">Microphone On • Cam On</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-amber-500 border border-white/10 flex items-center justify-center text-xs font-black text-white shrink-0">JR</div>
                  <div className="flex-1 overflow-hidden">
                    <h5 className="text-xs font-bold text-white truncate">Julia Ross</h5>
                    <p className="text-[9px] text-slate-500 font-semibold truncate">Microphone On • Cam On</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-purple-500 border border-white/10 flex items-center justify-center text-xs font-black text-white shrink-0">CO</div>
                  <div className="flex-1 overflow-hidden">
                    <h5 className="text-xs font-bold text-white truncate">Corey Osborn</h5>
                    <p className="text-[9px] text-slate-500 font-semibold truncate">Microphone On • Cam On</p>
                  </div>
                </div>
              </div>

              <button 
                type="button"
                className="flex items-center justify-center gap-2 w-full bg-white/5 border border-white/8 hover:bg-white/10 text-white font-bold py-2 rounded-xl text-[10px] tracking-wide uppercase transition-all cursor-pointer mt-auto"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Mời thành viên
              </button>
            </div>

          </div>

        </div>

      </div>
    </DashboardLayout>
  );
}
