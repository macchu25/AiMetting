'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { api } from '@/lib/api';

export interface User {
  id: string;
  name: string;
  email: string;
  statusText?: string;
  statusEmoji?: string;
  isAway?: boolean;
}

export interface Workspace {
  _id: string;
  name: string;
  inviteCode: string;
  owner: any;
  members: Array<{
    user: any;
    role: 'manager' | 'guest';
    _id?: string;
  }>;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  setActiveWorkspace: (ws: Workspace | null) => void;
  refreshWorkspaces: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspace, setActiveWorkspaceState] = useState<Workspace | null>(null);
  
  const router = useRouter();
  const pathname = usePathname();

  const setActiveWorkspace = (ws: Workspace | null) => {
    setActiveWorkspaceState(ws);
    if (ws) {
      localStorage.setItem('activeWorkspaceId', ws._id);
    } else {
      localStorage.removeItem('activeWorkspaceId');
    }
  };

  const refreshWorkspaces = async () => {
    try {
      let list = await api.getWorkspaces();

      const pendingCode = localStorage.getItem('pendingInviteCode');
      if (pendingCode) {
        try {
          const res = await api.joinWorkspace(pendingCode);
          localStorage.removeItem('pendingInviteCode');
          
          list = await api.getWorkspaces();
          
          const joinedWs = list.find((w: Workspace) => w._id === res.workspace?._id || w._id === res.workspace);
          if (joinedWs) {
            setActiveWorkspace(joinedWs);
            setWorkspaces(list);
            return;
          }
        } catch (joinErr) {
          console.error('Failed to auto-join workspace via link:', joinErr);
          localStorage.removeItem('pendingInviteCode');
        }
      }

      setWorkspaces(list);
      
      const storedWsId = localStorage.getItem('activeWorkspaceId');
      if (storedWsId) {
        const found = list.find((w: Workspace) => w._id === storedWsId);
        if (found) {
          setActiveWorkspaceState(found);
          return;
        }
      }
      
      // Default to first workspace if available
      if (list.length > 0) {
        setActiveWorkspace(list[0]);
      } else {
        setActiveWorkspaceState(null);
      }
    } catch (err) {
      console.error('Failed to load workspaces:', err);
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      // Capture pending invite parameter immediately if present in the URL
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const invite = params.get('invite');
        if (invite) {
          localStorage.setItem('pendingInviteCode', invite.toUpperCase());
        }
      }

      const token = localStorage.getItem('token');
      if (!token) {
        setUser(null);
        setLoading(false);
        if (pathname !== '/' && !pathname.startsWith('/auth')) {
          router.push('/');
        }
        return;
      }

      try {
        const profile = await api.getProfile();
        if (!profile) {
          localStorage.removeItem('token');
          localStorage.removeItem('activeWorkspaceId');
          setUser(null);
          if (pathname !== '/') router.push('/');
        } else {
          setUser({ 
            id: profile._id, 
            name: profile.name, 
            email: profile.email,
            statusText: profile.statusText || '',
            statusEmoji: profile.statusEmoji || '',
            isAway: profile.isAway || false
          });
          // Load user workspaces (this auto-joins the pendingInviteCode if present)
          await refreshWorkspaces();
          
          // Redirect logged-in users away from root and auth page
          if (pathname === '/' || pathname.startsWith('/auth')) {
            router.push('/dashboard');
          }
        }
      } catch (error) {
        console.error('Session expired:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('activeWorkspaceId');
        setUser(null);
        if (pathname !== '/') router.push('/');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Safe client-side Route Guard (runs on route transitions without re-fetching profile API)
  useEffect(() => {
    if (loading) return;
    const token = localStorage.getItem('token');
    
    if (!user || !token) {
      if (pathname !== '/' && !pathname.startsWith('/auth')) {
        router.push('/');
      }
    } else {
      if (pathname === '/' || pathname.startsWith('/auth')) {
        router.push('/dashboard');
      }
    }
  }, [pathname, user, loading, router]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await api.login(email, password);
      setUser(res.user);
      // Wait for workspaces list to load before redirecting
      await refreshWorkspaces();
      router.push('/dashboard');
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  const register = async (name: string, email: string, password: string) => {
    setLoading(true);
    try {
      const res = await api.register(name, email, password);
      setUser(res.user);
      await refreshWorkspaces();
      router.push('/dashboard');
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  const logout = () => {
    api.logout();
    setUser(null);
    setWorkspaces([]);
    setActiveWorkspaceState(null);
    router.push('/');
  };

  const refreshProfile = async () => {
    try {
      const profile = await api.getProfile();
      if (profile) {
        setUser({ 
          id: profile._id, 
          name: profile.name, 
          email: profile.email,
          statusText: profile.statusText || '',
          statusEmoji: profile.statusEmoji || ''
        });
      }
    } catch (err) {
      console.error('Failed to refresh profile:', err);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      login, 
      register, 
      logout,
      workspaces,
      activeWorkspace,
      setActiveWorkspace,
      refreshWorkspaces,
      refreshProfile
    }}>
      {loading ? (
        <div className="flex h-screen w-screen items-center justify-center bg-[#0d0f17]">
          <div className="flex flex-col items-center gap-4">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-t-[#0ea5e9] border-white/10"></div>
            <p className="text-sm font-medium text-slate-400">Đang tải cấu hình ứng dụng...</p>
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
};
