import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, setStoredToken, getStoredToken } from '../api';
import type {
  User,
  PublicSettings,
  DashboardStats,
  ActivityLog,
  LeaderboardEntry,
} from '../types';

const DEFAULT_SETTINGS: PublicSettings = {
  site_title: 'OPERATION: UNKNOWN',
  site_codename: 'SYNDICATE ZIPFELKRÖTENFROSCH',
  intro_message:
    'An assignment has been prepared. Your objective is to uncover the destination. Information is classified. Access must be earned.',
  mission_briefing_subtext: '',
  mission_status_label: 'ACTIVE INVESTIGATION // PHASE I',
  countdown_enabled: false,
  countdown_date: '',
  countdown_heading: 'TIME UNTIL DEPARTURE',
  countdown_completed_message: 'THE OPERATION HAS COMMENCED. RENDEZVOUS AT DESIGNATED COORDINATES.',
  visual_theme: 'zipfel_syndicate',
  footer_text: 'CLASSIFIED TERMINAL // DIRECTORATE OF DER ZIPFELKRÖTENFROSCH',
  show_demo_credentials: true,
  demo_hint: null,
};

const DEFAULT_STATS: DashboardStats = {
  totalSections: 0,
  unlockedSectionsCount: 0,
  globallyUnlockedSectionsCount: 0,
  totalPuzzles: 0,
  solvedPuzzlesCount: 0,
  overallProgressPercent: 0,
};

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  settings: PublicSettings;
  stats: DashboardStats;
  activityLogs: ActivityLog[];
  leaderboard: LeaderboardEntry[];
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, inviteCode: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshDashboard: () => Promise<void>;
  togglePreviewMode: (enabled: boolean, resetProgress?: boolean) => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_SETTINGS);
  const [stats, setStats] = useState<DashboardStats>(DEFAULT_STATS);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const applyTheme = useCallback((theme: string) => {
    document.documentElement.setAttribute('data-theme', theme || 'zipfel_syndicate');
  }, []);

  const refreshDashboard = useCallback(async () => {
    try {
      const data = await apiFetch<{
        settings: PublicSettings;
        stats: DashboardStats;
        activityLogs: ActivityLog[];
        leaderboard: LeaderboardEntry[];
      }>('/api/public/dashboard');
      setSettings(data.settings);
      applyTheme(data.settings.visual_theme);
      setStats(data.stats);
      setActivityLogs(data.activityLogs);
      setLeaderboard(data.leaderboard);
    } catch {
      // Fallback to public bootstrap if unauthenticated
      try {
        const boot = await apiFetch<{ settings: PublicSettings }>('/api/public/bootstrap');
        setSettings(boot.settings);
        applyTheme(boot.settings.visual_theme);
      } catch {
        // Ignore network errors on bootstrap
      }
    }
  }, [applyTheme]);

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const boot = await apiFetch<{ settings: PublicSettings }>('/api/public/bootstrap');
        if (mounted) {
          setSettings(boot.settings);
          applyTheme(boot.settings.visual_theme);
        }

        const token = getStoredToken();
        if (token) {
          const me = await apiFetch<{ user: User }>('/api/auth/me');
          if (mounted) {
            setUser(me.user);
            await refreshDashboard();
          }
        }
      } catch {
        setStoredToken(null);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, [applyTheme, refreshDashboard]);

  const login = async (username: string, password: string) => {
    const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    await refreshDashboard();
  };

  const register = async (username: string, password: string, inviteCode: string) => {
    const res = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password, inviteCode }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    await refreshDashboard();
  };

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore error
    }
    setStoredToken(null);
    setUser(null);
  };

  const togglePreviewMode = async (enabled: boolean, resetProgress = false): Promise<string> => {
    const res = await apiFetch<{ previewMode: boolean; message: string }>('/api/auth/preview-mode', {
      method: 'POST',
      body: JSON.stringify({ enabled, resetProgress }),
    });
    setUser((prev) => (prev ? { ...prev, previewMode: res.previewMode } : null));
    await refreshDashboard();
    return res.message;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        settings,
        stats,
        activityLogs,
        leaderboard,
        login,
        register,
        logout,
        refreshDashboard,
        togglePreviewMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
