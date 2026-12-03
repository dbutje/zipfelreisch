import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { apiFetch, setStoredToken, getStoredToken } from '../api';
import type {
  User,
  PublicSettings,
  DashboardStats,
  ActivityLog,
  LeaderboardEntry,
} from '../types';
import { interpolateVariables, resolveSiteText, type TextKey } from '../i18n/siteTexts';

const DEFAULT_SETTINGS: PublicSettings = {
  site_title: 'OPERATIE: ONBEKEND',
  group_name: 'Syndicate Zipfelkrötenfrosch',
  agency_name: 'Directoraat der Inlichtingendienst',
  site_codename: 'SYNDICATE ZIPFELKRÖTENFROSCH',
  intro_message:
    'Er is een geheime opdracht voorbereid. Jouw doel is om de bestemming te achterhalen. Alle informatie is geheim. Toegang moet worden verdiend.',
  mission_briefing_subtext: '',
  mission_status_label: 'ACTIEF ONDERZOEK // FASE I',
  countdown_enabled: false,
  countdown_date: '',
  countdown_heading: 'TIJD TOT VERTREK',
  countdown_completed_message: 'DE OPERATIE IS BEGONNEN. VERZAMEL OP DE AANGEWEZEN COÖRDINATEN.',
  visual_theme: 'zipfel_syndicate',
  footer_text: 'GEHEIME TERMINAL // DIRECTORAAT VAN SYNDICATE ZIPFELKRÖTENFROSCH',
  show_demo_credentials: true,
  ui_texts: {},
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
  groupName: string;
  agencyName: string;
  agentName: string;
  templateVars: Record<string, string | number>;
  t: (key: TextKey, vars?: Record<string, string | number>) => string;
  formatText: (
    text: string | null | undefined,
    vars?: Record<string, string | number>
  ) => string;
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

  const groupName =
    (settings.group_name && settings.group_name.trim()) ||
    (settings.site_codename && settings.site_codename.trim()) ||
    'Syndicate Zipfelkrötenfrosch';

  const agencyName =
    (settings.agency_name && settings.agency_name.trim()) ||
    'Directoraat der Inlichtingendienst';

  const agentName = user?.username || 'Agent';

  const templateVars = useMemo<Record<string, string | number>>(() => {
    const now = new Date();
    const hour = now.getHours();
    const greeting =
      hour < 6
        ? 'Goedenacht'
        : hour < 12
        ? 'Goedemorgen'
        : hour < 18
        ? 'Goedemiddag'
        : 'Goedenavond';

    const today = now.toLocaleDateString('nl-NL', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const roleKey: TextKey =
      user?.role === 'admin'
        ? 'role.admin'
        : user?.role === 'guest'
        ? 'role.guest'
        : 'role.operative';
    const agentRole = resolveSiteText(settings.ui_texts, roleKey, { groupName });

    let daysUntilDeparture = 'onbekend';
    let departureDate = 'Nog geheim';
    if (settings.countdown_date && settings.countdown_date.trim()) {
      const target = new Date(settings.countdown_date);
      if (!Number.isNaN(target.getTime())) {
        const diffDays = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
        daysUntilDeparture = String(diffDays);
        departureDate = target.toLocaleDateString('nl-NL', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
      }
    }

    const rankIdx = user ? leaderboard.findIndex((e) => e.id === user.id) : -1;
    const agentRank = rankIdx >= 0 ? `#${rankIdx + 1}` : '-';
    const topAgent = leaderboard.length > 0 ? leaderboard[0].username : 'Nog onbekend';

    return {
      agentName,
      username: agentName,
      agentRole,
      AgencyName: agencyName,
      agencyName,
      groupName,
      siteTitle: settings.site_title || 'OPERATIE: ONBEKEND',
      missionStatus: settings.mission_status_label || 'ACTIEF ONDERZOEK // FASE I',
      progressPercent: `${stats.overallProgressPercent}%`,
      solvedPuzzles: stats.solvedPuzzlesCount,
      totalPuzzles: stats.totalPuzzles,
      remainingPuzzles: Math.max(0, stats.totalPuzzles - stats.solvedPuzzlesCount),
      unlockedDossiers: stats.unlockedSectionsCount,
      totalDossiers: stats.totalSections,
      remainingDossiers: Math.max(0, stats.totalSections - stats.unlockedSectionsCount),
      globalDossiers: stats.globallyUnlockedSectionsCount,
      topAgent,
      agentRank,
      totalAgents: leaderboard.length,
      greeting,
      today,
      daysUntilDeparture,
      departureDate,
    };
  }, [user, settings, groupName, agencyName, agentName, stats, leaderboard]);

  const formatText = useCallback(
    (text: string | null | undefined, vars?: Record<string, string | number>) =>
      interpolateVariables(text, { ...templateVars, ...vars }),
    [templateVars]
  );

  useEffect(() => {
    document.title = `${formatText(settings.site_title || 'OPERATIE: ONBEKEND')} // ${agencyName}`;
  }, [settings.site_title, agencyName, formatText]);

  const t = useCallback(
    (key: TextKey, vars?: Record<string, string | number>) =>
      resolveSiteText(settings.ui_texts, key, {
        ...templateVars,
        ...vars,
      }),
    [settings.ui_texts, templateVars]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        settings,
        groupName,
        agencyName,
        agentName,
        templateVars,
        t,
        formatText,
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
