import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Shield,
  Terminal,
  FolderLock,
  Trophy,
  Settings,
  LogOut,
  Eye,
  RotateCcw,
  Menu,
  X,
  Sparkles,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api';
import { FrogMascotBadge } from './FrogMascotBadge';

export const Navbar: React.FC = () => {
  const { user, settings, agencyName, t, formatText, stats, logout, togglePreviewMode } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [previewToast, setPreviewToast] = useState<string | null>(null);

  // Change Password Modal state
  const [showPassModal, setShowPassModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passLoading, setPassLoading] = useState(false);
  const [passStatus, setPassStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(
    null
  );

  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const isPreview = isAdmin && user.previewMode;

  const roleLabel =
    user.role === 'admin'
      ? t('role.admin')
      : user.role === 'guest'
      ? t('role.guest')
      : t('role.operative');

  const navItems = [
    {
      to: '/',
      label: t('nav.briefing'),
      icon: Shield,
      badge: null,
    },
    {
      to: '/puzzles',
      label: t('nav.puzzles'),
      icon: Terminal,
      badge: `${stats.solvedPuzzlesCount}/${stats.totalPuzzles}`,
    },
    {
      to: '/sections',
      label: t('nav.dossiers'),
      icon: FolderLock,
      badge: `${stats.unlockedSectionsCount}/${stats.totalSections}`,
    },
    {
      to: '/archive',
      label: t('nav.archive'),
      icon: Trophy,
      badge: null,
    },
  ];

  if (isAdmin && !isPreview) {
    navItems.push({
      to: '/admin',
      label: t('nav.admin'),
      icon: Settings,
      badge: t('nav.adminBadge'),
    });
  }

  const handlePreviewReset = async () => {
    const msg = await togglePreviewMode(true, true);
    setPreviewToast(msg);
    setTimeout(() => setPreviewToast(null), 3500);
  };

  const handleExitPreview = async () => {
    await togglePreviewMode(false, false);
    navigate('/admin');
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassLoading(true);
    setPassStatus(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPassStatus({ type: 'success', msg: res.message });
      setCurrentPassword('');
      setNewPassword('');
      setTimeout(() => {
        setShowPassModal(false);
        setPassStatus(null);
      }, 1500);
    } catch (err: any) {
      setPassStatus({ type: 'error', msg: err.message || 'Wachtwoord wijzigen mislukt.' });
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <>
      {/* Admin Visitor Preview Mode Top Banner */}
      {isPreview && (
        <div className="bg-amber-500 text-black px-4 py-2 text-xs font-mono-classified font-bold flex flex-wrap items-center justify-between gap-2 shadow-md z-50 relative">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 shrink-0" />
            <span>{t('nav.previewBanner')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePreviewReset}
              className="inline-flex items-center gap-1 rounded bg-black/15 hover:bg-black/25 px-2.5 py-1 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('nav.previewReset')}</span>
            </button>
            <button
              onClick={handleExitPreview}
              className="inline-flex items-center gap-1 rounded bg-black text-amber-400 hover:bg-neutral-900 px-3 py-1 transition cursor-pointer"
            >
              <span>{t('nav.previewExit')}</span>
            </button>
          </div>
        </div>
      )}

      {previewToast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-amber-400 bg-[#121a12] px-4 py-3 text-xs font-mono-classified text-amber-300 shadow-2xl">
          {previewToast}
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-[#253323] bg-[#0a0f0a]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <FrogMascotBadge size="sm" />
            <div className="flex flex-col">
              <span className="font-mono-classified text-[10px] uppercase tracking-[0.22em] text-amber-400/90">
                {agencyName}
              </span>
              <span className="font-display text-base sm:text-lg font-bold tracking-wider text-[#ecead8] group-hover:text-amber-400 transition">
                {formatText(settings.site_title)}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to);

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-mono-classified uppercase tracking-wider transition ${
                    active
                      ? 'bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-[0_0_15px_rgba(234,179,8,0.12)]'
                      : 'text-[#b5bca9] hover:bg-[#172116] hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span
                      className={`ml-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        item.badge === t('nav.adminBadge')
                          ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                          : active
                          ? 'bg-amber-400 text-black'
                          : 'bg-[#1d281c] text-[#9ca38f]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* User Operative Status, Change Password & Logout */}
          <div className="hidden md:flex items-center gap-3">
            {isAdmin && !isPreview && (
              <button
                onClick={() => togglePreviewMode(true, false)}
                title={t('nav.previewMode')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-mono-classified text-amber-300 hover:bg-amber-500/20 transition cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{t('nav.previewMode')}</span>
              </button>
            )}

            <div className="flex items-center gap-2 rounded-xl border border-[#263524] bg-[#121a12] px-3 py-1.5">
              <div className="flex flex-col text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span className="text-xs font-mono-classified font-bold text-[#ecead8]">
                    {user.username}
                  </span>
                  <span className="rounded bg-[#1e2a1d] px-1.5 py-0.5 text-[9px] font-mono-classified uppercase text-amber-300">
                    {roleLabel}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-16 h-1.5 rounded-full bg-[#1f2b1e] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#5a8f29] to-amber-400 transition-all duration-500"
                      style={{ width: `${stats.overallProgressPercent}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono-classified text-amber-400">
                    {stats.overallProgressPercent}%
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setPassStatus(null);
                  setShowPassModal(true);
                }}
                title={t('nav.changePasswordTitle')}
                className="rounded-lg p-1.5 text-[#9ca38f] hover:bg-amber-500/15 hover:text-amber-300 transition cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
              </button>

              <button
                onClick={logout}
                title={t('nav.logoutTitle')}
                className="rounded-lg p-1.5 text-[#9ca38f] hover:bg-red-950/50 hover:text-red-400 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden rounded-lg border border-[#283626] bg-[#141c13] p-2 text-amber-400"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Dropdown */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[#233022] bg-[#0d130d] px-4 py-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-3.5 py-2.5 text-xs font-mono-classified uppercase ${
                    active
                      ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                      : 'text-[#c2c8b7] hover:bg-[#162015]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="rounded bg-[#1e2a1d] px-2 py-0.5 text-[10px] text-amber-400">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            <div className="pt-3 mt-2 border-t border-[#233022] flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-mono-classified">
                <span className="text-[#9ca38f]">{roleLabel.toUpperCase()}: </span>
                <span className="text-amber-400 font-bold">{user.username}</span>
                <span className="ml-2 text-[11px] text-emerald-400">
                  ({stats.overallProgressPercent}%)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setShowPassModal(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-1.5 text-xs font-mono-classified text-amber-300"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{t('nav.mobilePassword')}</span>
                </button>
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-950/40 border border-red-500/30 px-2.5 py-1.5 text-xs font-mono-classified text-red-300"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t('nav.mobileLogout')}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Change Own Password Modal */}
      {showPassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl border border-amber-500/40 bg-[#101710] p-6 text-[#ecead8] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#253323] pb-3">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-amber-400" />
                <div>
                  <span className="text-[10px] font-mono-classified uppercase text-amber-400">
                    {t('passModal.tag')}
                  </span>
                  <h3 className="font-display text-lg font-bold text-white">
                    {t('passModal.title')}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setShowPassModal(false)}
                className="rounded-lg border border-[#2a3828] p-1.5 text-[#9ca38f] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangeOwnPassword} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                  {t('passModal.currentLabel')}
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#2d3e2b] bg-[#080c08] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                  {t('passModal.newLabel')}
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#2d3e2b] bg-[#080c08] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                />
              </div>

              {passStatus && (
                <div
                  className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-mono-classified ${
                    passStatus.type === 'success'
                      ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                      : 'border-red-500/40 bg-red-950/40 text-red-200'
                  }`}
                >
                  {passStatus.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  )}
                  <span>{passStatus.msg}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPassModal(false)}
                  className="rounded-xl border border-[#2c3b2a] px-4 py-2 font-mono-classified text-xs uppercase text-[#9ca38f] hover:text-white cursor-pointer"
                >
                  {t('passModal.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={passLoading}
                  className="rounded-xl bg-amber-500 px-5 py-2 font-mono-classified text-xs font-bold uppercase text-black hover:bg-amber-400 cursor-pointer"
                >
                  {passLoading ? t('passModal.saving') : t('passModal.submit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
