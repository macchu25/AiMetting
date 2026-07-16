'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from './AuthProvider';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { 
  Plus, 
  GearSix, 
  UserPlus, 
  PencilSimpleLine, 
  MagnifyingGlass, 
  Headphones, 
  Hash, 
  VideoCamera, 
  CheckSquare, 
  Sparkle, 
  SignOut,
  X,
  FileAudio,
  Lock,
  Globe,
  Check,
  CaretLeft,
  CaretRight,
  Bell,
  List,
  Smiley
} from '@phosphor-icons/react';

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { 
    user, 
    logout, 
    workspaces, 
    activeWorkspace, 
    setActiveWorkspace, 
    refreshWorkspaces,
    refreshProfile
  } = useAuth();

  const isOwner = activeWorkspace && (activeWorkspace.owner?._id === user?.id || activeWorkspace.owner === user?.id);

  // Dropdowns & Modals
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showProjModal, setShowProjModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);

  // Dynamic Lists
  const [projects, setProjects] = useState<any[]>([]);
  const [recentMeetings, setRecentMeetings] = useState<any[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  // Form states
  const [newWsName, setNewWsName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [newProjName, setNewProjName] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [isPrivateProj, setIsPrivateProj] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [workspaceMembers, setWorkspaceMembers] = useState<any[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [mentionChannels, setMentionChannels] = useState<string[]>([]);
  
  // Upload states
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadParticipants, setUploadParticipants] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // In-App Notification Center states
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  // Edit Profile modal states
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileStatusText, setProfileStatusText] = useState('');
  const [profileStatusEmoji, setProfileStatusEmoji] = useState('');

  // Direct Message (DM) states — unread badges only, chat is on /dm/[userId] page
  const [dmUnread, setDmUnread] = useState<Record<string, number>>({});

  // Slack style profile dropdown states
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isAway, setIsAway] = useState(false);
  const [showThemePromo, setShowThemePromo] = useState(true);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Sync isAway state with context
  useEffect(() => {
    if (user) {
      setIsAway(!!user.isAway);
    }
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(data.notifications || []);
      setUnreadNotifCount(data.unreadCount || 0);
    } catch (err) {
      console.error('[Notification UI] Load error:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.markAllNotificationsAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadNotifCount(0);
    } catch (err) {
      console.error('[Notification UI] Mark read-all error:', err);
    }
  };

  const handleNotificationClick = async (notif: any) => {
    try {
      if (!notif.isRead) {
        await api.markNotificationAsRead(notif._id);
        setNotifications(prev => prev.map(n => n._id === notif._id ? { ...n, isRead: true } : n));
        setUnreadNotifCount(prev => Math.max(0, prev - 1));
      }
      setShowNotifPanel(false);
      router.push(notif.link);
    } catch (err) {
      console.error('[Notification UI] Mark read single error:', err);
      // Fallback redirect
      router.push(notif.link);
    }
  };

  const handleOpenProfileModal = () => {
    setProfileName(user?.name || '');
    setProfileEmail(user?.email || '');
    setProfilePassword('');
    setProfileStatusText(user?.statusText || '');
    setProfileStatusEmoji(user?.statusEmoji || '');
    setProfileSuccess('');
    setProfileError('');
    setShowProfileModal(true);
  };

  const openDmPanel = (member: { id: string; name: string }) => {
    if (member.id === user?.id) return;
    setDmUnread(prev => { const next = { ...prev }; delete next[member.id]; return next; });
    router.push(`/dm/${member.id}`);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileSuccess('');
    setProfileError('');
    try {
      await api.updateProfile(
        profileName, 
        profileEmail, 
        profilePassword || undefined,
        profileStatusText,
        profileStatusEmoji
      );
      await refreshProfile();
      await refreshWorkspaces();
      await fetchWorkspaceMembers();
      setProfileSuccess('Cập nhật hồ sơ thành công!');
      setTimeout(() => setShowProfileModal(false), 1500);
    } catch (err: any) {
      setProfileError(err.message || 'Lỗi khi cập nhật hồ sơ');
    } finally {
      setProfileLoading(false);
    }
  };

  // Input refs for automatic focusing
  const projInputRef = useRef<HTMLInputElement>(null);

  // Sync with URL query params to trigger Upload Modal globally
  useEffect(() => {
    if (searchParams.get('upload') === 'true') {
      setShowUploadModal(true);
      const url = new URL(window.location.href);
      url.searchParams.delete('upload');
      window.history.replaceState(null, '', url.pathname + url.search);
    }
  }, [searchParams]);

  // Request desktop notification permission on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
          console.log('[System Notification] Permission state:', permission);
        });
      }
    }
  }, []);

  const playNotificationSound = (isMention = false) => {
    if (typeof window === 'undefined') return;
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      if (isMention) {
        // Tiếng "ting ting" kép vui tai cho lượt Tag
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.setValueAtTime(880.00, ctx.currentTime + 0.1); // A5
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.35);
      } else {
        // Tiếng "pop" nhẹ cho tin nhắn thường
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.08); // G5
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.2);
      }
    } catch (e) {
      console.warn('AudioContext blocked or not supported:', e);
    }
  };

  const projectsRef = useRef<any[]>([]);

  // Load projects & meetings lists
  const loadSidebarData = async () => {
    if (activeWorkspace) {
      try {
        const projList = await api.getProjects();
        setProjects(projList);
        projectsRef.current = projList;
        
        const meetList = await api.getMeetings();
        setRecentMeetings(meetList.slice(0, 4));
      } catch (err) {
        console.error('Lỗi khi tải thông tin sidebar:', err);
      }
    }
  };

  useEffect(() => {
    loadSidebarData();
    
    if (activeWorkspace?._id) {
      // Fetch workspace members to display in sidebar
      fetchWorkspaceMembers();
      
      // Fetch notifications on load/switch
      fetchNotifications();

      const socket = getSocket();

      // Request online users list
      socket.emit('join-workspace', activeWorkspace._id);
      socket.emit('get-online-users');

      socket.on('online-users-list', (usersList: string[]) => {
        setOnlineUsers(usersList);
      });

      socket.on('user-online', (data: { userId: string }) => {
        setOnlineUsers(prev => prev.includes(data.userId) ? prev : [...prev, data.userId]);
      });

      socket.on('user-offline', (data: { userId: string }) => {
        setOnlineUsers(prev => prev.filter(id => id !== data.userId));
      });

      // Handle custom status updates broadcast from other members
      socket.on('user-status-updated', (data: { userId: string, statusText: string, statusEmoji: string, isAway?: boolean }) => {
        setWorkspaceMembers(prev => prev.map(member => 
          member.id === data.userId 
            ? { ...member, statusText: data.statusText, statusEmoji: data.statusEmoji, isAway: data.isAway || false } 
            : member
        ));
      });

      // Handle real-time user-specific notification broadcasts
      socket.on('new-notification', (notif: any) => {
        setNotifications(prev => [notif, ...prev]);
        setUnreadNotifCount(prev => prev + 1);
        
        // Play notification sound (ting ting for mention, pop for others)
        const isMention = notif.type === 'mention' || notif.type === 'mention_all';
        playNotificationSound(isMention);
        
        // Push notification popup for mentioned users
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          const sysNotif = new Notification(notif.title, {
            body: notif.content
          });
          sysNotif.onclick = () => {
            window.focus();
            router.push(notif.link || '/notifications');
          };
        }
      });

      socket.on('new-message', (msg: any) => {
        // Find if this project name exists locally via Ref to avoid dependency re-triggering
        const projName = projectsRef.current.find(p => p._id === msg.projectId)?.name || 'kênh';
        
        // Extract project ID from pathname (e.g. /projects/[id])
        const projectMatch = pathname?.match(/\/projects\/([a-fA-F0-9]+)/);
        const currentActiveProjectId = projectMatch ? projectMatch[1] : null;

        const isMentioned = msg.message && (
          msg.message.includes(`data-user-id="${user?.id}"`) || 
          msg.message.includes('data-user-id="all"')
        );

        // Trigger notification if not currently viewing this channel
        if (msg.projectId !== currentActiveProjectId && msg.sender !== user?.id) {
          setUnreadCounts(prev => ({
            ...prev,
            [msg.projectId]: (prev[msg.projectId] || 0) + 1
          }));

          if (isMentioned) {
            setMentionChannels(prev => prev.includes(msg.projectId) ? prev : [...prev, msg.projectId]);
          }

          // Play sound
          playNotificationSound(isMentioned);

          if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
            const cleanText = msg.message.replace(/<[^>]+>/g, '');
            const title = isMentioned 
              ? `🔥 Bạn được gắn thẻ trong #${projName}!` 
              : `Tin nhắn mới trong #${projName}`;

            const sysNotif = new Notification(title, {
              body: `${msg.senderName}: ${cleanText.slice(0, 60)}${cleanText.length > 60 ? '...' : ''}`,
            });
            sysNotif.onclick = () => {
              window.focus();
              router.push(`/projects/${msg.projectId}`);
            };
          }
        } else if (msg.projectId === currentActiveProjectId && msg.sender !== user?.id && isMentioned) {
          // Play sound even in active project if mention lands
          playNotificationSound(true);
          
          // Play a gentle sound or push notification if user is mentioned in active room but tab is hidden
          if (document.hidden && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
            const cleanText = msg.message.replace(/<[^>]+>/g, '');
            const sysNotif = new Notification(`🔥 Bạn được nhắc tới trong #${projName}!`, {
              body: `${msg.senderName}: ${cleanText.slice(0, 60)}${cleanText.length > 60 ? '...' : ''}`,
            });
            sysNotif.onclick = () => {
              window.focus();
              router.push(`/projects/${msg.projectId}`);
            };
          }
        }
      });

      socket.on('meeting-processed', () => {
        loadSidebarData();
      });

      // Handle incoming DMs
      socket.on('dm-message', (msg: any) => {
        const otherUserId = msg.sender === user?.id ? msg.receiver : msg.sender;
        // If DM panel is open with this user, append message
        setDmUser(prev => {
          if (prev?.id === otherUserId || msg.sender === user?.id) {
            setDmMessages(prevMsgs => {
              if (prevMsgs.some(m => m._id === msg._id)) return prevMsgs;
              return [...prevMsgs, msg];
            });
          } else {
            // Show unread badge
            setDmUnread(prev => ({ ...prev, [otherUserId]: (prev[otherUserId] || 0) + 1 }));
            playNotificationSound(false);
          }
          return prev;
        });
      });

      return () => {
        socket.off('online-users-list');
        socket.off('user-online');
        socket.off('user-offline');
        socket.off('user-status-updated');
        socket.off('new-notification');
        socket.off('new-message');
        socket.off('meeting-processed');
        socket.off('dm-message');
      };
    }
  }, [activeWorkspace, pathname, user]);

  // Request notification permissions and handle active project read status
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);


  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };
    if (showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showUserMenu]);

  useEffect(() => {
    const projectMatch = pathname?.match(/\/projects\/([a-fA-F0-9]+)/);
    if (projectMatch) {
      const activeProjId = projectMatch[1];
      setUnreadCounts(prev => {
        if (!prev[activeProjId]) return prev;
        const copy = { ...prev };
        delete copy[activeProjId];
        return copy;
      });
      setMentionChannels(prev => prev.filter(id => id !== activeProjId));
    }
  }, [pathname]);

  const handleSwitchWorkspace = (ws: any) => {
    setActiveWorkspace(ws);
    setDropdownOpen(false);
    window.location.reload();
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim() || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const ws = await api.createWorkspace(newWsName.trim());
      await refreshWorkspaces();
      setActiveWorkspace(ws);
      setShowCreateModal(false);
      setNewWsName('');
      window.location.reload();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi tạo Workspace.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim() || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.joinWorkspace(inviteCode.trim().toUpperCase());
      await refreshWorkspaces();
      setActiveWorkspace(res.workspace);
      setShowJoinModal(false);
      setInviteCode('');
      window.location.reload();
    } catch (err: any) {
      setError(err.message || 'Mã mời không chính xác.');
    } finally {
      setSubmitting(false);
    }
  };

  const fetchWorkspaceMembers = async () => {
    if (!activeWorkspace?._id) return;
    try {
      const details = await api.getWorkspaceDetails(activeWorkspace._id);
      const members = (details.members || []).map((m: any) => ({
        id: m.user?._id || m.user,
        name: m.user?.name || 'Unknown',
        email: m.user?.email || '',
        role: m.role,
        statusText: m.user?.statusText || '',
        statusEmoji: m.user?.statusEmoji || '',
        isAway: m.user?.isAway || false
      }));
      setWorkspaceMembers(members);
    } catch (err) {
      console.error('Lỗi khi tải thành viên workspace:', err);
    }
  };

  const handleOpenProjModal = async () => {
    setIsPrivateProj(false);
    setSelectedMembers([]);
    setNewProjName('');
    setNewProjDesc('');
    setError('');
    setShowProjModal(true);
    await fetchWorkspaceMembers();
  };

  const toggleMember = (memberId: string) => {
    setSelectedMembers(prev =>
      prev.includes(memberId) ? prev.filter(id => id !== memberId) : [...prev, memberId]
    );
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim() || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const proj = await api.createProject(
        newProjName.trim(),
        newProjDesc.trim(),
        isPrivateProj,
        isPrivateProj ? selectedMembers : []
      );
      await loadSidebarData();
      setShowProjModal(false);
      setNewProjName('');
      setNewProjDesc('');
      setIsPrivateProj(false);
      setSelectedMembers([]);
      router.push(`/projects/${proj._id}`);
    } catch (err: any) {
      setError(err.message || 'Lỗi khi tạo Kênh.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile || submitting) return;
    setSubmitting(true);
    setError('');
    
    const formData = new FormData();
    formData.append('audio', audioFile);
    formData.append('title', uploadTitle.trim());
    formData.append('participants', uploadParticipants.trim());

    try {
      const res = await api.uploadMeeting(formData);
      setShowUploadModal(false);
      setUploadTitle('');
      setUploadParticipants('');
      setAudioFile(null);
      router.push(`/meetings/${res.meeting._id}`);
    } catch (err: any) {
      setError(err.message || 'Lỗi khi tải tệp ghi âm lên.');
      setSubmitting(false);
    }
  };

  const handlePrefixClick = (prefix: string) => {
    setNewProjName(prefix + '-');
    setTimeout(() => {
      projInputRef.current?.focus();
    }, 50);
  };

  const copyInviteCode = () => {
    setShowInviteModal(true);
    setInviteCopied(false);
  };

  const handleCopyLink = () => {
    if (activeWorkspace) {
      const inviteUrl = `${window.location.origin}/?invite=${activeWorkspace.inviteCode}`;
      navigator.clipboard.writeText(inviteUrl);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2500);
    }
  };

  // 1. SCREEN BLOCKING OVERLAY: If logged in but has no active workspace
  if (user && !activeWorkspace) {
    return (
      <main className="flex min-h-screen w-screen bg-[#343854] items-center justify-center p-4 relative font-sans">
        <div className="absolute inset-0 bg-cover bg-center filter blur-[40px] brightness-[0.42] z-[-1]" style={{ backgroundImage: "url('/dusk_background.png')" }}></div>
        
        <div className="glass-card w-full max-w-md p-6 sm:p-8 flex flex-col gap-6 shadow-2xl">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-white">Chào mừng, {user.name}</h2>
            <p className="text-xs text-slate-400 mt-1.5 font-semibold">Để bắt đầu làm việc, bạn cần tham gia hoặc tạo Không gian làm việc mới.</p>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-3.5 text-xs text-rose-400 font-medium text-center">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-5">
            <form onSubmit={handleJoinWorkspace} className="flex flex-col gap-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tham gia Workspace bằng Mã mời</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nhập mã 6 ký tự (VD: AG3K8F)"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  className="input-glass flex-1 py-2 text-xs uppercase"
                  disabled={submitting}
                  required
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-white hover:bg-slate-100 text-slate-900 font-bold px-4 rounded-xl text-xs flex items-center gap-1 cursor-pointer transition-all duration-200"
                >
                  Tham gia
                </button>
              </div>
            </form>

            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/5"></div>
              </div>
              <span className="relative bg-[#202438] px-3 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                hoặc
              </span>
            </div>

            <form onSubmit={handleCreateWorkspace} className="flex flex-col gap-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tạo Không gian làm việc mới</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Tên Workspace của bạn"
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  className="input-glass flex-1 py-2 text-xs"
                  disabled={submitting}
                  required
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#0ea5e9]/10 border border-[#0ea5e9]/25 hover:bg-[#0ea5e9]/20 text-[#0ea5e9] font-bold px-4 rounded-xl text-xs flex items-center gap-1 cursor-pointer transition-all duration-200"
                >
                  Tạo mới
                </button>
              </div>
            </form>
          </div>

          <button
            onClick={logout}
            className="w-full bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20 text-rose-400 hover:text-white font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer mt-2"
          >
            Đăng xuất
          </button>
        </div>
      </main>
    );
  }

  return (
    <>
      {/* Mobile Hamburger Menu Button */}
      <div className="md:hidden fixed top-3.5 left-4 z-40">
        <button
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          className="p-1.5 rounded-xl bg-[#241628]/90 border border-white/10 text-white shadow-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
          title="Mở menu"
        >
          <List className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Mobile Drawer Overlay Backdrop */}
      {mobileSidebarOpen && (
        <div 
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      <div className="flex h-screen w-screen overflow-hidden bg-transparent font-sans">
        
        {/* Eggplant Translucent Glass Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-45 md:relative md:flex flex-col bg-[#241628]/95 backdrop-blur-[25px] border-r border-white/5 p-3 text-[#c5b7c8] justify-between shrink-0 transition-all duration-300 ${
          sidebarCollapsed ? 'w-16 items-center px-1.5' : 'w-68'
        } ${
          mobileSidebarOpen ? 'translate-x-0 w-68' : '-translate-x-full md:translate-x-0'
        }`}>
          
          <div className="flex flex-col h-[calc(100%-85px)] overflow-hidden w-full">
            {/* Header: Workspace title dropdown & Slack action buttons */}
            <div className={`flex items-center mb-2 relative shrink-0 ${
              sidebarCollapsed ? 'flex-col gap-2.5 justify-center w-full' : 'justify-between px-2.5 py-1.5'
            }`}>
              <button 
                onClick={() => {
                  if (sidebarCollapsed) {
                    setSidebarCollapsed(false);
                  } else {
                    setDropdownOpen(!dropdownOpen);
                  }
                }}
                className={`flex items-center gap-1.5 text-white font-extrabold hover:bg-white/5 rounded-lg truncate cursor-pointer ${
                  sidebarCollapsed ? 'h-9 w-9 items-center justify-center bg-white/5 border border-white/10' : 'text-sm px-2 py-1 max-w-[160px] text-left'
                }`}
                title={activeWorkspace?.name}
              >
                {sidebarCollapsed ? (
                  <span className="text-sm font-black uppercase text-purple-400">
                    {activeWorkspace?.name?.slice(0, 1) || 'W'}
                  </span>
                ) : (
                  <>
                    <span className="truncate">{activeWorkspace?.name}</span>
                    <span className="text-[10px] text-slate-400 font-normal">▼</span>
                  </>
                )}
              </button>

              {/* Quick Actions (GearSix, Invite, Compose Meeting) */}
              {!sidebarCollapsed ? (
                <div className="flex items-center gap-1 text-slate-400 shrink-0 relative">
                  <button onClick={() => setDropdownOpen(true)} className="p-1.5 rounded hover:bg-white/5 hover:text-white transition-colors cursor-pointer" title="Cài đặt Workspace">
                    <GearSix className="h-3.5 w-3.5" />
                  </button>
                  {isOwner && (
                    <button onClick={copyInviteCode} className="p-1.5 rounded hover:bg-white/5 hover:text-white transition-colors cursor-pointer" title="Mời thành viên (Copy Link)">
                      <UserPlus className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button onClick={() => setShowUploadModal(true)} className="p-1.5 rounded hover:bg-white/5 hover:text-white transition-colors cursor-pointer" title="Tải lên ghi âm cuộc họp mới">
                    <PencilSimpleLine className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 items-center w-full shrink-0">
                  <button 
                    onClick={() => setShowUploadModal(true)} 
                    className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-white/5 text-slate-400 hover:text-white cursor-pointer border border-white/5"
                    title="Tải lên ghi âm"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Switcher Dropdown */}
              {dropdownOpen && !sidebarCollapsed && (
                <div className="absolute top-10 left-2.5 right-2.5 z-50 glass-card p-2 flex flex-col gap-1 border border-white/10 shadow-2xl bg-[#2e1d32]/95">
                  <p className="text-[9px] font-bold text-slate-400 px-3 py-1 uppercase tracking-wider">Chọn Workspace</p>
                  <div className="max-h-36 overflow-y-auto flex flex-col gap-1">
                    {workspaces.map((ws) => (
                      <button
                        key={ws._id}
                        onClick={() => handleSwitchWorkspace(ws)}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold truncate transition-colors cursor-pointer ${
                          ws._id === activeWorkspace?._id 
                            ? 'bg-[#522655] text-white' 
                            : 'text-[#c5b7c8] hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        {ws.name}
                      </button>
                    ))}
                  </div>
                  
                  <div className="border-t border-white/5 my-1.5"></div>
                  
                  <button
                    onClick={() => { setShowJoinModal(true); setDropdownOpen(false); }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-[10px] uppercase font-bold text-slate-300 hover:bg-white/5 hover:text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    Tham gia mã mời
                  </button>
                  <button
                    onClick={() => { setShowCreateModal(true); setDropdownOpen(false); }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-[10px] uppercase font-bold text-slate-300 hover:bg-white/5 hover:text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    Tạo Workspace mới
                  </button>
                </div>
              )}
            </div>

            {/* Quick MagnifyingGlass */}
            <div 
              onClick={() => setShowSearchModal(true)}
              className={`flex items-center border border-white/5 text-slate-400 rounded-lg cursor-pointer shrink-0 transition-all ${
                sidebarCollapsed ? 'h-9 w-9 justify-center mx-0 mb-3 bg-[#190a1a]/60 hover:bg-[#190a1a]/85' : 'justify-between bg-[#190a1a]/60 hover:bg-[#190a1a]/85 text-[10px] px-2.5 py-1.5 mx-2.5 mb-3.5'
              }`}
              title="Tìm kiếm hội thoại"
            >
              {!sidebarCollapsed && <span className="font-semibold">Tìm kiếm hội thoại...</span>}
              <MagnifyingGlass className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            </div>

            {/* Huddles Item */}
            <div className={`mb-2 shrink-0 w-full ${sidebarCollapsed ? 'px-0' : 'px-1.5'}`}>
              <Link
                href="/meetings/active"
                className={`flex items-center rounded-lg text-xs font-bold transition-all ${
                  sidebarCollapsed ? 'h-9 w-9 justify-center' : 'gap-2 px-2.5 py-1.5'
                } ${
                  pathname === '/meetings/active'
                    ? 'bg-[#522655] text-white'
                    : 'hover:bg-white/5 hover:text-white'
                }`}
                title="Huddles (Họp Live)"
              >
                <Headphones className="h-4 w-4 shrink-0 text-slate-400" />
                {!sidebarCollapsed && <span>Huddles (Họp Live)</span>}
              </Link>
            </div>

            <div className="h-px bg-white/5 my-1 mx-2 shrink-0"></div>

            {/* Main Navigation Scrollbar Area */}
            <nav className="flex-1 overflow-y-auto pr-1.5 pl-1.5">
              
              {/* CHANNELS SECTION */}
              <div className="space-y-0.5">
                {!sidebarCollapsed && (
                  <span className="text-[9px] font-black text-[#8e858f] uppercase tracking-wider px-2.5 block mb-1">
                    Channels
                  </span>
                )}
                {projects.map((proj) => {
                  const href = `/projects/${proj._id}`;
                  const isActive = pathname === href;
                  const unreadCount = unreadCounts[proj._id] || 0;
                  const hasMention = mentionChannels.includes(proj._id);
                  return (
                    <Link
                      key={proj._id}
                      href={href}
                      onClick={() => setMobileSidebarOpen(false)}
                      className={`flex items-center rounded-lg text-xs transition-colors relative ${
                        sidebarCollapsed ? 'h-9 w-9 justify-center' : 'gap-2 px-2.5 py-1.5'
                      } ${
                        isActive 
                          ? 'bg-[#522655] text-white font-semibold' 
                          : unreadCount > 0 
                            ? 'text-white font-black hover:bg-white/4' 
                            : 'hover:bg-white/4 hover:text-white font-semibold'
                      }`}
                      title={proj.name}
                    >
                      <div className="relative flex items-center justify-center shrink-0">
                        {proj.isPrivate
                          ? <Lock className={`h-3.5 w-3.5 shrink-0 ${unreadCount > 0 ? (hasMention ? 'text-amber-400 animate-pulse' : 'text-[#a855f7]') : 'text-slate-400'}`} />
                          : <Hash className={`h-4 w-4 shrink-0 ${unreadCount > 0 ? (hasMention ? 'text-amber-400 animate-pulse' : 'text-[#a855f7]') : 'text-slate-400'}`} />}
                        
                        {sidebarCollapsed && unreadCount > 0 && (
                          <span className={`absolute -top-1 -right-1 h-2 w-2 rounded-full border border-[#241628] ${
                            hasMention 
                              ? 'bg-[#f59e0b] shadow-[0_0_8px_rgba(245,158,11,0.75)] animate-ping'
                              : 'bg-[#f43f5e] shadow-[0_0_6px_rgba(244,63,94,0.6)]'
                          }`} />
                        )}
                      </div>
                      {!sidebarCollapsed && (
                        <>
                          <span className="truncate flex-1">{proj.name}</span>
                          {unreadCount > 0 && (
                            <span className={`text-white text-[9px] font-black h-4 px-1.2 min-w-4 flex items-center justify-center rounded-full animate-pulse shrink-0 ${
                              hasMention
                                ? 'bg-[#f59e0b] shadow-[0_0_8px_rgba(245,158,11,0.5)] font-black'
                                : 'bg-[#f43f5e] shadow-[0_0_8px_rgba(244,63,94,0.45)]'
                            }`}>
                              {unreadCount}
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  );
                })}
                
                {isOwner && !sidebarCollapsed && (
                  <button 
                    onClick={handleOpenProjModal} 
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#8e858f] hover:bg-white/4 hover:text-white transition-colors text-left cursor-pointer"
                  >
                    <Plus className="h-4 w-4 shrink-0 text-slate-500" />
                    <span>Thêm kênh thảo luận</span>
                  </button>
                )}
              </div>

              {/* MEETINGS LIST SECTION */}
              <div className="space-y-0.5 mt-4">
                {!sidebarCollapsed && (
                  <span className="text-[9px] font-black text-[#8e858f] uppercase tracking-wider px-2.5 block mb-1">
                    Meetings & Audio
                  </span>
                )}
                {recentMeetings.map((meet) => {
                  const href = `/meetings/${meet._id}`;
                  const isActive = pathname === href;
                  return (
                    <Link
                      key={meet._id}
                      href={href}
                      onClick={() => setMobileSidebarOpen(false)}
                      className={`flex items-center rounded-lg text-xs font-semibold transition-colors ${
                        sidebarCollapsed ? 'h-9 w-9 justify-center' : 'gap-2 px-2.5 py-1.5'
                      } ${
                        isActive ? 'bg-[#522655] text-white' : 'hover:bg-white/4 hover:text-white'
                      }`}
                      title={meet.title}
                    >
                      <VideoCamera className="h-4 w-4 text-slate-400 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{meet.title}</span>}
                    </Link>
                  );
                })}
                
                {!sidebarCollapsed && (
                  <button 
                    onClick={() => setShowUploadModal(true)} 
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#8e858f] hover:bg-white/4 hover:text-white transition-colors text-left cursor-pointer"
                  >
                    <Plus className="h-4 w-4 shrink-0 text-slate-500" />
                    <span>Tải lên ghi âm mới</span>
                  </button>
                )}
              </div>

              {/* APPS & KANBAN SECTION */}
              <div className="space-y-0.5 mt-4">
                {!sidebarCollapsed && (
                  <span className="text-[9px] font-black text-[#8e858f] uppercase tracking-wider px-2.5 block mb-1">
                    Apps
                  </span>
                )}
                <Link
                  href="/kanban"
                  onClick={() => setMobileSidebarOpen(false)}
                  className={`flex items-center rounded-lg text-xs font-semibold transition-colors ${
                    sidebarCollapsed ? 'h-9 w-9 justify-center' : 'gap-2 px-2.5 py-1.5'
                  } ${
                    pathname === '/kanban' ? 'bg-[#522655] text-white' : 'hover:bg-white/4 hover:text-white'
                  }`}
                  title="Nhiệm vụ Kanban"
                >
                  <CheckSquare className="h-4 w-4 text-slate-400 shrink-0" />
                  {!sidebarCollapsed && <span>Nhiệm vụ Kanban</span>}
                </Link>
                <Link
                  href="/chat"
                  onClick={() => setMobileSidebarOpen(false)}
                  className={`flex items-center rounded-lg text-xs font-semibold transition-colors ${
                    sidebarCollapsed ? 'h-9 w-9 justify-center' : 'gap-2 px-2.5 py-1.5'
                  } ${
                    pathname === '/chat' ? 'bg-[#522655] text-white' : 'hover:bg-white/4 hover:text-white'
                  }`}
                  title="Trợ lý AI Chat"
                >
                  <Sparkle className="h-4 w-4 text-slate-400 shrink-0" />
                  {!sidebarCollapsed && <span>Trợ lý AI Chat</span>}
                </Link>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileSidebarOpen(false)}
                  className={`flex items-center rounded-lg text-xs font-semibold transition-colors ${
                    sidebarCollapsed ? 'h-9 w-9 justify-center' : 'gap-2 px-2.5 py-1.5'
                  } ${
                    pathname === '/dashboard' ? 'bg-[#522655] text-white' : 'hover:bg-white/4 hover:text-white'
                  }`}
                  title="Tổng quan Dashboard"
                >
                  <VideoCamera className="h-4 w-4 text-slate-400 shrink-0" />
                  {!sidebarCollapsed && <span>Tổng quan Dashboard</span>}
                </Link>

                {/* Notifications App Link Item */}
                <Link
                  href="/notifications"
                  onClick={() => setMobileSidebarOpen(false)}
                  className={`flex items-center rounded-lg text-xs font-semibold transition-colors ${
                    sidebarCollapsed ? 'h-9 w-9 justify-center' : 'gap-2 px-2.5 py-1.5'
                  } ${
                    pathname === '/notifications' ? 'bg-[#522655] text-white' : 'hover:bg-white/4 hover:text-white'
                  }`}
                  title="Thông báo"
                >
                  <div className="relative flex items-center justify-center shrink-0">
                    <Bell className="h-4 w-4 text-slate-400 shrink-0" />
                    {unreadNotifCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-[#f43f5e] border border-[#241628] shadow-[0_0_8px_rgba(244,63,94,0.8)] animate-pulse" />
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <span className="truncate flex-1 flex items-center justify-between">
                      <span>Thông báo</span>
                      {unreadNotifCount > 0 && (
                        <span className="bg-[#f43f5e] text-white text-[9px] font-black h-4 px-1.5 min-w-4 flex items-center justify-center rounded-full shadow-[0_0_8px_rgba(244,63,94,0.45)] shrink-0 animate-bounce">
                          {unreadNotifCount}
                        </span>
                      )}
                    </span>
                  )}
                </Link>
              </div>

              {/* MEMBERS LIST SECTION */}
              <div className="space-y-0.5 mt-4">
                {!sidebarCollapsed ? (
                  <span className="text-[9px] font-black text-[#8e858f] uppercase tracking-wider px-2.5 block mb-1">
                    Thành viên ({workspaceMembers.length})
                  </span>
                ) : (
                  <span className="text-[9px] font-black text-[#8e858f] text-center block mb-1" title="Thành viên">
                    👤
                  </span>
                )}
                {workspaceMembers.map((member) => {
                  const isOnline = onlineUsers.includes(member.id);
                  const isMe = member.id === user?.id;
                  return (
                    <div
                      key={member.id}
                      onClick={() => !isMe && openDmPanel(member)}
                      className={`flex items-center rounded-lg text-xs font-semibold transition-colors select-none ${
                        sidebarCollapsed ? 'h-9 w-9 justify-center' : 'gap-2.5 px-2.5 py-1.5'
                      } ${isMe ? 'cursor-default' : 'cursor-pointer hover:bg-white/5'} text-slate-300 hover:text-white`}
                      title={`${member.name} (${isOnline ? 'Online' : 'Offline'})${member.statusText ? ` - ${member.statusEmoji} ${member.statusText}` : ''}${isMe ? ' (Bạn)' : ' — Nhắn tin riêng'}`}
                    >
                      <div className="relative shrink-0">
                        <div className="h-5 w-5 rounded-md bg-white/10 flex items-center justify-center text-[10px] font-black text-white uppercase">
                          {member.name.slice(0, 2)}
                        </div>
                        <span className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-[#241628] ${
                          isOnline ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-500'
                        }`} />
                        {(isMe ? user?.statusEmoji : member.statusEmoji) && (
                          <span className="absolute -top-1.5 -right-1.5 text-[9px] bg-[#241628] rounded-full p-0.2 border border-white/10 leading-none select-none" title={isMe ? user?.statusText : member.statusText}>
                            {isMe ? user?.statusEmoji : member.statusEmoji}
                          </span>
                        )}
                      </div>
                      {!sidebarCollapsed && (
                        <span className="truncate flex-1 flex items-center justify-between gap-1">
                          <span className="truncate flex items-center gap-1">
                            <span className="truncate">{member.name}</span>
                            {isMe && <span className="text-[8px] text-[#a855f7] font-black bg-[#a855f7]/10 px-1 rounded shrink-0">(Bạn)</span>}
                          </span>
                          {!isMe && dmUnread[member.id] > 0 && (
                            <span className="text-[8px] font-black bg-[#a855f7] text-white rounded-full min-w-[14px] h-3.5 flex items-center justify-center px-1 shrink-0">
                              {dmUnread[member.id]}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

            </nav>
          </div>

          {/* Bottom profile and workspace Invite Teammates button */}
          <div className={`border-t border-white/5 pt-2 flex flex-col gap-2 shrink-0 ${
            sidebarCollapsed ? 'items-center px-1' : ''
          }`}>
            {isOwner && !sidebarCollapsed && (
              <button 
                onClick={copyInviteCode}
                className="w-full flex items-center justify-center gap-1.5 bg-white/5 border border-white/8 hover:bg-white/10 text-white font-bold py-2 rounded-xl text-[10px] tracking-wide uppercase transition-all cursor-pointer shadow-sm"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#0ea5e9]" />
                Mời thành viên
              </button>
            )}

            <div className="relative w-full">
              {showUserMenu && (
                <div 
                  ref={userMenuRef}
                  className="absolute bottom-12 left-0 z-55 w-72 bg-[#1a1d21]/95 backdrop-blur-[20px] border border-white/10 rounded-xl shadow-2xl p-3 flex flex-col gap-2.5 animate-fade-in text-slate-300"
                >
                  {/* Miles Davis themes banner */}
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
              )}

              <div className={`flex items-center justify-between pt-1 ${
                sidebarCollapsed ? 'flex-col gap-2 px-0 w-full' : 'px-2'
              }`}>
                <button 
                  type="button"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className={`flex items-center gap-2 overflow-hidden hover:bg-white/5 p-1 rounded-xl cursor-pointer text-left transition-all select-none group ${
                    showUserMenu ? 'bg-white/5 ring-1 ring-white/10' : ''
                  } ${sidebarCollapsed ? 'w-9 h-9 justify-center' : 'max-w-[78%]'}`} 
                  title={user?.statusText ? `Trạng thái: ${user.statusEmoji} ${user.statusText}` : "Chỉnh sửa hồ sơ"}
                >
                  <div className="relative shrink-0">
                    <div className="h-8 w-8 rounded-lg bg-white/10 group-hover:bg-[#a855f7]/20 group-hover:text-[#c084fc] flex items-center justify-center text-xs font-bold text-white transition-colors">
                      {user?.name?.slice(0, 2).toUpperCase()}
                    </div>
                    <span className={`absolute -bottom-1 -right-1 h-2.5 w-2.5 rounded-full border border-[#241628] ${
                      isAway ? 'bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.5)]' : 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]'
                    }`} />
                    {user?.statusEmoji && (
                      <span className="absolute -top-1.5 -right-1.5 text-[9px] bg-[#241628] rounded-full p-0.5 border border-white/10 leading-none select-none">
                        {user.statusEmoji}
                      </span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-black text-white group-hover:text-purple-300 transition-colors truncate leading-none">{user?.name}</span>
                      <span className="text-[9px] text-[#a855f7] font-bold uppercase tracking-wider mt-0.5 truncate max-w-full">
                        {user?.statusText ? `${user.statusEmoji} ${user.statusText}` : (isAway ? 'Away' : 'Active')}
                      </span>
                    </div>
                  )}
                </button>
                {!sidebarCollapsed && (
                  <button 
                    onClick={logout}
                    className="text-slate-400 hover:text-rose-400 transition-colors p-1.5 rounded-lg hover:bg-rose-500/10 cursor-pointer shrink-0"
                    title="Đăng xuất"
                  >
                    <SignOut className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col min-w-0 relative">
          {children}
        </main>

        {/* Create Workspace Modal */}
        {/* Create Workspace Modal */}
        {showCreateModal && (
          <>
            <div onClick={() => setShowCreateModal(false)} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] transition-opacity animate-fade-in cursor-pointer" />
            <div className="fixed top-0 right-0 bottom-0 z-55 w-full sm:w-[450px] bg-[#1a1d21]/95 backdrop-blur-[20px] border-l border-white/10 shadow-2xl p-6 flex flex-col gap-4 animate-slide-in-right text-slate-300 h-screen overflow-y-auto">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Tạo Workspace mới</h3>
                <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
              </div>
              {error && <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-3 text-[10px] text-rose-400 font-medium text-center">{error}</div>}
              <form onSubmit={handleCreateWorkspace} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Tên không gian làm việc</label>
                  <input
                    type="text"
                    placeholder="Nhập tên workspace (VD: Dev Team)"
                    value={newWsName}
                    onChange={(e) => setNewWsName(e.target.value)}
                    className="input-glass py-2.5 text-xs"
                    disabled={submitting}
                    required
                  />
                </div>
                <div className="flex gap-2 justify-end mt-2">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="bg-white/5 hover:bg-white/10 text-slate-300 font-bold px-4 py-2 rounded-xl text-xs cursor-pointer">Hủy</button>
                  <button type="submit" disabled={submitting} className="bg-white hover:bg-slate-100 text-slate-900 font-extrabold px-4 py-2 rounded-xl text-xs cursor-pointer flex items-center gap-1.5">{submitting ? 'Đang tạo...' : 'Tạo mới'}</button>
                </div>
              </form>
            </div>
          </>
        )}

        {/* Join Workspace Modal */}
        {showJoinModal && (
          <>
            <div onClick={() => setShowJoinModal(false)} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] transition-opacity animate-fade-in cursor-pointer" />
            <div className="fixed top-0 right-0 bottom-0 z-55 w-full sm:w-[450px] bg-[#1a1d21]/95 backdrop-blur-[20px] border-l border-white/10 shadow-2xl p-6 flex flex-col gap-4 animate-slide-in-right text-slate-300 h-screen overflow-y-auto">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Tham gia Workspace</h3>
                <button onClick={() => setShowJoinModal(false)} className="text-slate-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
              </div>
              {error && <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-3 text-[10px] text-rose-400 font-medium text-center">{error}</div>}
              <form onSubmit={handleJoinWorkspace} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Mã mời</label>
                  <input
                    type="text"
                    placeholder="Mã gồm 6 chữ số"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    className="input-glass py-2.5 text-xs uppercase"
                    disabled={submitting}
                    required
                  />
                </div>
                <div className="flex gap-2 justify-end mt-2">
                  <button type="button" onClick={() => setShowJoinModal(false)} className="bg-white/5 hover:bg-white/10 text-slate-300 font-bold px-4 py-2 rounded-xl text-xs cursor-pointer">Hủy</button>
                  <button type="submit" disabled={submitting} className="bg-white hover:bg-slate-100 text-slate-900 font-extrabold px-4 py-2 rounded-xl text-xs cursor-pointer flex items-center gap-1.5">{submitting ? 'Đang gửi...' : 'Tham gia'}</button>
                </div>
              </form>
            </div>
          </>
        )}

        {/* Create Project Modal */}
        {showProjModal && (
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
        )}

        {/* Global Search Dialog Modal */}
        {showSearchModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="glass-card w-full max-w-lg flex flex-col max-h-[75vh] shadow-2xl border border-white/10 animate-fade-in">
              <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/10 shrink-0">
                <div className="flex items-center gap-2 flex-1 max-w-sm">
                  <MagnifyingGlass className="h-4.5 w-4.5 text-purple-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Tìm kiếm kênh hoặc cuộc họp..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent border-0 text-sm text-white focus:outline-none w-full placeholder-slate-500 font-medium"
                    autoFocus
                  />
                </div>
                <button 
                  onClick={() => { setShowSearchModal(false); setSearchQuery(''); }}
                  className="text-slate-400 hover:text-white text-xs font-bold bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  Đóng
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-5">
                {/* Filtered Channels */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider px-2">Kênh thảo luận ({projects.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase())).length})</p>
                  {projects.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 ? (
                    <p className="text-xs text-slate-500 italic px-2">Không tìm thấy kênh nào</p>
                  ) : (
                    projects
                      .filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
                      .map(p => (
                        <Link
                          key={p._id}
                          href={`/projects/${p._id}`}
                          onClick={() => { setShowSearchModal(false); setSearchQuery(''); }}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-white/5 transition-colors text-xs text-slate-300 hover:text-white font-semibold"
                        >
                          <Hash className="h-4 w-4 text-purple-400 shrink-0" />
                          <span>{p.name}</span>
                        </Link>
                      ))
                  )}
                </div>

                {/* Filtered Meetings */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider px-2">Cuộc họp & ghi âm ({recentMeetings.filter(m => m.title.toLowerCase().includes(searchQuery.toLowerCase())).length})</p>
                  {recentMeetings.filter(m => m.title.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 ? (
                    <p className="text-xs text-slate-500 italic px-2">Không tìm thấy cuộc họp nào</p>
                  ) : (
                    recentMeetings
                      .filter(m => m.title.toLowerCase().includes(searchQuery.toLowerCase()))
                      .map(m => (
                        <Link
                          key={m._id}
                          href={`/meetings/${m._id}`}
                          onClick={() => { setShowSearchModal(false); setSearchQuery(''); }}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-white/5 transition-colors text-xs text-slate-300 hover:text-white font-semibold"
                        >
                          <VideoCamera className="h-4 w-4 text-[#0ea5e9] shrink-0" />
                          <span>{m.title}</span>
                        </Link>
                      ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        {/* Edit Profile Modal */}
        {showProfileModal && (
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
        )}

        {/* Embedded right slide-in animation styles */}
        <style jsx global>{`
          @keyframes slideInRight {
            from {
              transform: translateX(100%);
            }
            to {
              transform: translateX(0);
            }
          }
          .animate-slide-in-right {
            animation: slideInRight 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
        `}</style>

      </div>
    </>
  );
}

// Wrap inside Suspense for useSearchParams hooks
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div className="flex h-screen w-screen items-center justify-center bg-[#0d0f17]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-t-[#0ea5e9] border-white/10"></div>
      </div>
    }>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </Suspense>
  );
}
