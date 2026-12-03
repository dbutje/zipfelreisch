import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Terminal,
  CheckCircle2,
  Lock,
  Trophy,
  Image as ImageIcon,
  Volume2,
  Video,
  Paperclip,
  HelpCircle,
  Globe,
  UserCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { apiFetch } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Puzzle } from '../types';
import { getPuzzleTypeLabel } from '../i18n/siteTexts';
import { PuzzleSolverModal } from '../components/PuzzleSolverModal';

export const PuzzlesPage: React.FC = () => {
  const { user, t, formatText, refreshDashboard } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unsolved' | 'solved' | 'personal'>('all');
  const [selectedPuzzle, setSelectedPuzzle] = useState<Puzzle | null>(null);

  const loadPuzzles = useCallback(async () => {
    try {
      const res = await apiFetch<{ puzzles: Puzzle[] }>('/api/puzzles');
      setPuzzles(res.puzzles);

      const openId = Number(searchParams.get('protocol'));
      if (openId) {
        const match = res.puzzles.find((p) => p.id === openId);
        if (match) setSelectedPuzzle(match);
      }
    } catch {
      // Ignore error
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadPuzzles();
  }, [loadPuzzles]);

  const handleSolved = async (updated: Puzzle) => {
    setPuzzles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    await Promise.all([refreshDashboard(), loadPuzzles()]);
  };

  const filteredPuzzles = puzzles.filter((p) => {
    if (filter === 'solved') return p.isSolved;
    if (filter === 'unsolved') return !p.isSolved;
    if (filter === 'personal') return Boolean(p.isPersonalized);
    return true;
  });

  const solvedCount = puzzles.filter((p) => p.isSolved).length;

  const filterLabels: Record<'all' | 'personal' | 'unsolved' | 'solved', string> = {
    all: t('puzzles.filterAll'),
    personal: t('puzzles.filterPersonal'),
    unsolved: t('puzzles.filterUnsolved'),
    solved: t('puzzles.filterSolved'),
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header Banner */}
      <div className="rounded-3xl border border-[#2a3b28] bg-[#0f160f] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-mono-classified uppercase tracking-widest text-amber-400">
            <Terminal className="w-3.5 h-3.5" />
            <span>{t('puzzles.badge')}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
            {t('puzzles.title')}
          </h1>
          <p className="text-xs sm:text-sm text-[#9ca38f] max-w-2xl">
            {t('puzzles.subtitle')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="rounded-2xl border border-[#283826] bg-[#090d09] px-5 py-3 text-center">
            <span className="block text-[10px] font-mono-classified uppercase tracking-widest text-[#9ca38f]">
              {t('puzzles.crackedLabel')}
            </span>
            <span className="font-mono-classified text-2xl font-bold text-amber-400">
              {solvedCount} / {puzzles.length}
            </span>
          </div>

          <div className="flex flex-wrap rounded-xl border border-[#273625] bg-[#090d09] p-1">
            {(['all', 'personal', 'unsolved', 'solved'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-3 py-2 text-xs font-mono-classified uppercase font-bold transition cursor-pointer ${
                  filter === tab
                    ? 'bg-amber-500 text-black'
                    : 'text-[#9ca38f] hover:text-white'
                }`}
              >
                {filterLabels[tab]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Puzzles Grid */}
      {loading ? (
        <div className="py-16 text-center font-mono-classified text-sm text-amber-400 animate-pulse">
          {t('puzzles.loading')}
        </div>
      ) : filteredPuzzles.length === 0 ? (
        <div className="rounded-2xl border border-[#263524] bg-[#0e140e] p-12 text-center font-mono-classified text-sm text-[#9ca38f]">
          {t('puzzles.empty')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPuzzles.map((puzzle, idx) => (
            <div
              key={puzzle.id}
              onClick={() => {
                setSelectedPuzzle(puzzle);
                setSearchParams({ protocol: String(puzzle.id) });
              }}
              className={`group relative flex flex-col justify-between rounded-2xl border p-6 transition duration-300 cursor-pointer ${
                puzzle.isSolved
                  ? 'border-emerald-500/40 bg-[#101911] hover:border-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.08)]'
                  : puzzle.isPersonalized
                  ? 'border-purple-500/50 bg-[#14121b] hover:border-purple-400 shadow-[0_0_30px_rgba(168,85,247,0.15)]'
                  : 'border-[#293a27] bg-[#111811] hover:border-amber-500/60 hover:shadow-[0_0_30px_rgba(234,179,8,0.12)]'
              }`}
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-mono-classified uppercase tracking-widest text-amber-300 font-bold">
                      {getPuzzleTypeLabel(puzzle.puzzleType)}
                    </span>
                    {puzzle.isPersonalized && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-purple-500/20 border border-purple-400/40 px-2 py-1 text-[10px] font-mono-classified font-bold text-purple-300">
                        <Target className="w-3 h-3" />
                        {t('home.forUser')} {user?.username.toUpperCase()}
                      </span>
                    )}
                  </div>

                  {puzzle.isSolved ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-0.5 text-[11px] font-mono-classified font-bold text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t('home.badgeSolved')}
                    </span>
                  ) : puzzle.isPrerequisiteLocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 border border-red-500/40 px-2.5 py-0.5 text-[10px] font-mono-classified font-bold text-red-300">
                      <Lock className="w-3 h-3" />
                      {t('puzzles.badgeGated')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1a2419] border border-[#2e3f2c] px-2.5 py-0.5 text-[11px] font-mono-classified text-[#b9c0ae]">
                      <Lock className="w-3 h-3 text-amber-400" />
                      {t('puzzles.badgeEncrypted')}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-[11px] font-mono-classified text-[#838c78]">
                    {t('puzzles.protocolLabel')} #{String(idx + 1).padStart(2, '0')} •{' '}
                    {puzzle.difficulty}
                  </span>
                  <h3 className="font-display text-xl font-bold text-white group-hover:text-amber-400 transition mt-0.5">
                    {formatText(puzzle.title)}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#a6ad9b] mt-2 line-clamp-3 leading-relaxed">
                    {puzzle.isPrerequisiteLocked
                      ? t('puzzles.lockedUntil', {
                          title: formatText(puzzle.requiresSectionTitle || ''),
                        })
                      : formatText(puzzle.description || puzzle.instructions)}
                  </p>
                </div>

                {!puzzle.isPrerequisiteLocked && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {puzzle.imageUrl && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#182217] px-2 py-0.5 text-[10px] font-mono-classified text-[#b9c0ae]">
                        <ImageIcon className="w-3 h-3 text-amber-400" />
                        {t('puzzles.mediaImage')}
                      </span>
                    )}
                    {puzzle.audioUrl && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#182217] px-2 py-0.5 text-[10px] font-mono-classified text-[#b9c0ae]">
                        <Volume2 className="w-3 h-3 text-amber-400" />
                        {t('puzzles.mediaAudio')}
                      </span>
                    )}
                    {puzzle.videoUrl && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#182217] px-2 py-0.5 text-[10px] font-mono-classified text-[#b9c0ae]">
                        <Video className="w-3 h-3 text-amber-400" />
                        {t('puzzles.mediaVideo')}
                      </span>
                    )}
                    {puzzle.attachments.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#182217] px-2 py-0.5 text-[10px] font-mono-classified text-[#b9c0ae]">
                        <Paperclip className="w-3 h-3 text-amber-400" />
                        {puzzle.attachments.length} {t('puzzles.mediaFiles')}
                      </span>
                    )}
                    {puzzle.totalHintsCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#182217] px-2 py-0.5 text-[10px] font-mono-classified text-[#b9c0ae]">
                        <HelpCircle className="w-3 h-3 text-amber-400" />
                        {puzzle.totalHintsCount} {t('puzzles.mediaHints')}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-[#223020] space-y-2.5">
                {puzzle.unlocksSectionTitle && (
                  <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-mono-classified text-amber-300">
                    {puzzle.unlocksSectionScope === 'global' ? (
                      <Globe className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    ) : (
                      <UserCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                    <span className="truncate">
                      {t('puzzles.unlocksLabel')} <strong>{puzzle.unlocksSectionTitle}</strong>
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] font-mono-classified">
                  {puzzle.firstSolvedByName ? (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      {t('home.firstShort')} <strong>{puzzle.firstSolvedByName}</strong>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#828c77]">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400/70" />
                      {puzzle.isPersonalized
                        ? t('puzzles.personalLabel')
                        : t('puzzles.firstBloodUnclaimed')}
                    </span>
                  )}

                  <span className="text-amber-400 font-bold group-hover:translate-x-1 transition-transform">
                    {puzzle.isSolved ? t('puzzles.reviewButton') : t('puzzles.openButton')}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedPuzzle && (
        <PuzzleSolverModal
          puzzle={selectedPuzzle}
          onClose={() => {
            setSelectedPuzzle(null);
            setSearchParams({});
          }}
          onSolved={handleSolved}
        />
      )}
    </div>
  );
};
