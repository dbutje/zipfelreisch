import React, { useState } from 'react';
import {
  X,
  Lock,
  Unlock,
  KeyRound,
  AlertTriangle,
  Globe,
  UserCheck,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch } from '../api';
import type { Section } from '../types';

interface SectionUnlockModalProps {
  section: Section;
  onClose: () => void;
  onUnlocked: (unlockedSection: Section, message: string) => void;
}

export const SectionUnlockModal: React.FC<SectionUnlockModalProps> = ({
  section: initialSection,
  onClose,
  onUnlocked,
}) => {
  const [section, setSection] = useState<Section>(initialSection);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifiedNotice, setVerifiedNotice] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || loading) return;

    setLoading(true);
    setError(null);
    setVerifiedNotice(null);

    try {
      const res = await apiFetch<{
        unlocked: boolean;
        keyVerified?: boolean;
        consensusComplete?: boolean;
        message: string;
        section: Section;
      }>(`/api/sections/${section.id}/unlock`, {
        method: 'POST',
        body: JSON.stringify({ password }),
      });

      setSection(res.section);
      setPassword('');

      if (res.unlocked) {
        onUnlocked(res.section, res.message);
      } else if (res.keyVerified) {
        setVerifiedNotice(res.message);
      }
    } catch (err: any) {
      setError(err.message || 'Invalid dossier password.');
      setShake(true);
      setTimeout(() => setShake(false), 500);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div
        className={`relative w-full max-w-lg rounded-2xl border border-amber-500/40 bg-[#101710] p-6 text-[#ecead8] shadow-[0_0_50px_rgba(234,179,8,0.18)] ${
          shake ? 'animate-shake' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#253323] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                // CLASSIFIED DOSSIER SECURITY GATE
              </span>
              <h3 className="font-display text-lg font-bold text-white">{section.title}</h3>
            </div>
          </div>

          <button
            onClick={() => {
              if (verifiedNotice) {
                onUnlocked(section, verifiedNotice);
              } else {
                onClose();
              }
            }}
            className="rounded-lg border border-[#2a3828] bg-[#161f15] p-1.5 text-[#9ca38f] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="flex items-center gap-2 rounded-xl border border-[#263524] bg-[#0c110c] px-3.5 py-2.5 text-xs font-mono-classified">
            {section.unlockScope === 'consensus' ? (
              <>
                <Users className="w-4 h-4 text-orange-400 shrink-0" />
                <span>
                  <strong className="text-orange-400">MULTI-OPERATIVE CONSENSUS LOCK:</strong>{' '}
                  Unlocks ONLY after every required friend enters their personal password acquired
                  from their Personalized Puzzle!
                </span>
              </>
            ) : section.unlockScope === 'global' ? (
              <>
                <Globe className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong className="text-amber-400">GLOBAL SYNDICATE VAULT:</strong> Unlocking this
                  dossier opens it for all friends and records you as the First Solver!
                </span>
              </>
            ) : (
              <>
                <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong className="text-emerald-400">INDIVIDUAL CLEARANCE:</strong> Each friend
                  must unlock this dossier for their own terminal.
                </span>
              </>
            )}
          </div>

          {/* Live Consensus Checklist inside Modal */}
          {section.unlockScope === 'consensus' && section.consensusStatus && (
            <div className="rounded-xl border border-[#283826] bg-[#090d09] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono-classified">
                <span className="text-amber-400 uppercase font-bold">
                  // OPERATIVE KEY STATUS
                </span>
                <span className="text-emerald-400 font-bold">
                  {section.consensusStatus.verifiedCount} / {section.consensusStatus.requiredCount}{' '}
                  KEYS ENTERED
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {section.consensusStatus.operatives.map((op) => (
                  <div
                    key={op.userId}
                    className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-mono-classified ${
                      op.hasVerified
                        ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                        : 'border-[#233121] bg-[#101610] text-[#9ca38f]'
                    }`}
                  >
                    <span className="font-bold">{op.username}</span>
                    <span className="text-[10px]">
                      {op.hasVerified ? '✓ KEY VERIFIED' : '🔒 PENDING'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs sm:text-sm text-[#b9c0ae]">{section.description}</p>

          {verifiedNotice && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3.5 text-xs font-mono-classified text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{verifiedNotice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            <div>
              <label className="block text-xs font-mono-classified uppercase tracking-wider text-amber-400 mb-2">
                {section.unlockScope === 'consensus'
                  ? 'ENTER YOUR PERSONAL CONSENSUS PASSWORD'
                  : 'ENTER DIRECT DOSSIER PASSWORD'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-amber-400/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    section.unlockScope === 'consensus'
                      ? 'Enter the personal password from your Personalized Puzzle...'
                      : 'Enter secret password...'
                  }
                  className="w-full rounded-xl border border-[#31452e] bg-[#080b08] pl-10 pr-4 py-3 font-mono-classified text-sm text-white placeholder-[#5c6656] focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-950/40 px-3.5 py-2.5 text-xs font-mono-classified text-red-200">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (verifiedNotice) {
                    onUnlocked(section, verifiedNotice);
                  } else {
                    onClose();
                  }
                }}
                className="rounded-xl border border-[#2c3b2a] bg-[#141c13] px-4 py-2.5 font-mono-classified text-xs uppercase text-[#b9c0ae] hover:text-white cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={loading || !password.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 font-mono-classified text-xs font-bold uppercase text-black hover:from-amber-400 hover:to-orange-400 disabled:opacity-50 cursor-pointer shadow-[0_0_20px_rgba(234,179,8,0.25)]"
              >
                <Unlock className="w-4 h-4" />
                <span>
                  {loading
                    ? 'VERIFYING...'
                    : section.unlockScope === 'consensus'
                    ? 'SUBMIT PERSONAL KEY'
                    : 'UNLOCK DOSSIER'}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
