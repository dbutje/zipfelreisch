import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  Terminal,
  FolderLock,
  Lock,
  Unlock,
  Trophy,
  ArrowRight,
  CheckCircle2,
  Activity,
  Globe,
  UserCheck,
  Users,
  Target,
  KeyRound,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api';
import type { Puzzle, Section } from '../types';
import { getPuzzleTypeLabel } from '../i18n/siteTexts';
import { CountdownTimer } from '../components/CountdownTimer';
import { TypewriterText } from '../components/TypewriterText';
import { RichTextRenderer } from '../components/RichTextRenderer';
import { PuzzleSolverModal } from '../components/PuzzleSolverModal';
import { SectionUnlockModal } from '../components/SectionUnlockModal';

export const HomePage: React.FC = () => {
  const { user, settings, agencyName, t, formatText, stats, activityLogs, refreshDashboard } =
    useAuth();
  const navigate = useNavigate();
  const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedPuzzle, setSelectedPuzzle] = useState<Puzzle | null>(null);
  const [unlockingSection, setUnlockingSection] = useState<Section | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [pRes, sRes] = await Promise.all([
        apiFetch<{ puzzles: Puzzle[] }>('/api/puzzles'),
        apiFetch<{ sections: Section[] }>('/api/sections'),
      ]);
      setPuzzles(pRes.puzzles);
      setSections(sRes.sections);
    } catch {
      // Ignore fetch errors
    }
  }, []);

  useEffect(() => {
    refreshDashboard();
    loadData();
  }, [refreshDashboard, loadData]);

  const handlePuzzleSolved = async (updated: Puzzle) => {
    setPuzzles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    await Promise.all([refreshDashboard(), loadData()]);
  };

  const handleSectionUnlocked = async (unlocked: Section) => {
    setUnlockingSection(null);
    setSections((prev) => prev.map((s) => (s.id === unlocked.id ? unlocked : s)));
    await Promise.all([refreshDashboard(), loadData()]);
    navigate(`/sections?dossier=${unlocked.id}`);
  };

  return (
    <div className="space-y-10 pb-16">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#2a3b28] bg-[#0e150e] shadow-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Briefing Text */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6 z-10">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1 text-xs font-mono-classified uppercase tracking-widest text-amber-400">
                  <span className="h-2 w-2 rounded-full bg-orange-500 ember-glow" />
                  <span>{formatText(settings.mission_status_label)}</span>
                </span>
                <span className="rounded-full border border-[#2a3b28] bg-[#141e14] px-3 py-1 text-[11px] font-mono-classified text-[#9ca38f]">
                  {t('home.operativeLabel')} <strong className="text-white">{user?.username}</strong>
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
                {formatText(settings.site_title)}
              </h1>

              <div className="rounded-2xl border border-[#243322] bg-[#090d09]/90 p-4 sm:p-5">
                <span className="block text-[10px] font-mono-classified uppercase tracking-widest text-amber-400/80 mb-2">
                  {t('home.directivePrefix')}
                </span>
                <div className="font-mono-classified text-sm sm:text-base text-[#d9dfd0]">
                  <TypewriterText
                    text={formatText(settings.intro_message)}
                    speedMs={15}
                    richFormatting
                  />
                </div>
              </div>

              {settings.mission_briefing_subtext && (
                <RichTextRenderer
                  text={formatText(settings.mission_briefing_subtext)}
                  className="text-xs sm:text-sm text-[#9ca38f]"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/puzzles"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3 font-mono-classified text-xs font-bold uppercase tracking-wider text-black hover:from-amber-400 hover:to-orange-400 transition shadow-[0_0_25px_rgba(234,179,8,0.25)]"
              >
                <Terminal className="w-4 h-4" />
                <span>{t('home.enterPuzzles')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/sections"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-[#151f15] px-5 py-3 font-mono-classified text-xs font-bold uppercase tracking-wider text-amber-300 hover:bg-amber-500/15 transition"
              >
                <FolderLock className="w-4 h-4" />
                <span>
                  {t('home.inspectDossiers')} ({stats.unlockedSectionsCount}/{stats.totalSections})
                </span>
              </Link>
            </div>
          </div>

          {/* Right Artwork */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full">
            <img
              src="/assets/frog-hero.jpg"
              alt={agencyName}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#0e150e] via-[#0e150e]/30 to-transparent" />
            <div className="absolute bottom-4 right-4 rounded-xl border border-amber-500/40 bg-black/80 backdrop-blur-md px-3.5 py-2 text-right">
              <span className="block text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                {t('home.patronLabel')}
              </span>
              <span className="text-xs font-mono-classified text-white font-bold">
                {t('home.patronValue')}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Countdown Timer */}
      <CountdownTimer
        enabled={settings.countdown_enabled}
        targetDate={settings.countdown_date}
        heading={formatText(settings.countdown_heading)}
        completedMessage={formatText(settings.countdown_completed_message)}
      />

      {/* Mission Status Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold uppercase tracking-wider text-white">
              {t('home.telemetryHeading')}
            </h2>
          </div>
          <span className="text-xs font-mono-classified text-amber-400">
            {t('home.telemetrySync')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Mission Status */}
          <div className="rounded-2xl border border-[#263624] bg-[#111811] p-5 flex flex-col justify-between">
            <span className="text-[11px] font-mono-classified uppercase tracking-widest text-[#9ca38f]">
              {t('home.cardStatusTag')}
            </span>
            <div className="mt-3 flex items-center gap-2.5">
              <span className="h-3 w-3 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <span className="font-mono-classified text-base sm:text-lg font-bold text-emerald-400">
                {formatText(settings.mission_status_label)}
              </span>
            </div>
            <span className="mt-3 text-[11px] font-mono-classified text-[#7c8572]">
              {t('home.cardStatusSub')}
            </span>
          </div>

          {/* Card 2: Unlocked Sections */}
          <div className="rounded-2xl border border-[#263624] bg-[#111811] p-5 flex flex-col justify-between">
            <span className="text-[11px] font-mono-classified uppercase tracking-widest text-[#9ca38f]">
              {t('home.cardDossiersTag')}
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono-classified text-3xl sm:text-4xl font-bold text-amber-400">
                {stats.unlockedSectionsCount}
              </span>
              <span className="font-mono-classified text-sm text-[#8d9683]">
                / {stats.totalSections} {t('home.cardDossiersUnit')}
              </span>
            </div>
            <span className="mt-2 text-[11px] font-mono-classified text-amber-300/80">
              {stats.globallyUnlockedSectionsCount} {t('home.cardDossiersGlobalSub')}
            </span>
          </div>

          {/* Card 3: Available Puzzles */}
          <div className="rounded-2xl border border-[#263624] bg-[#111811] p-5 flex flex-col justify-between">
            <span className="text-[11px] font-mono-classified uppercase tracking-widest text-[#9ca38f]">
              {t('home.cardPuzzlesTag')}
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono-classified text-3xl sm:text-4xl font-bold text-emerald-400">
                {stats.solvedPuzzlesCount}
              </span>
              <span className="font-mono-classified text-sm text-[#8d9683]">
                / {stats.totalPuzzles} {t('home.cardPuzzlesUnit')}
              </span>
            </div>
            <span className="mt-2 text-[11px] font-mono-classified text-[#7c8572]">
              {Math.max(0, stats.totalPuzzles - stats.solvedPuzzlesCount)}{' '}
              {t('home.cardPuzzlesRemaining')}
            </span>
          </div>

          {/* Card 4: General Progress Indicator */}
          <div className="rounded-2xl border border-amber-500/30 bg-[#131b13] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono-classified uppercase tracking-widest text-amber-400">
                {t('home.cardProgressTag')}
              </span>
              <span className="font-mono-classified text-xl font-bold text-amber-400">
                {stats.overallProgressPercent}%
              </span>
            </div>
            <div className="my-3 h-3 w-full rounded-full bg-[#090d09] border border-[#283826] overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4d7c2b] via-amber-500 to-orange-500 transition-all duration-700"
                style={{ width: `${stats.overallProgressPercent}%` }}
              />
            </div>
            <span className="text-[11px] font-mono-classified text-[#9ca38f]">
              {t('home.cardProgressSub')}
            </span>
          </div>
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 7 Cols: Dossiers */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderLock className="w-5 h-5 text-amber-400" />
              <h2 className="font-display text-xl font-bold uppercase tracking-wider text-white">
                {t('home.dossiersHeading')}
              </h2>
            </div>
            <Link
              to="/sections"
              className="text-xs font-mono-classified text-amber-400 hover:underline flex items-center gap-1"
            >
              <span>{t('home.viewAllDossiers')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {sections.map((sec) => (
              <div
                key={sec.id}
                className={`rounded-2xl border p-5 transition ${
                  sec.isUnlocked
                    ? 'border-emerald-500/40 bg-[#111a12] hover:border-emerald-400/60'
                    : 'border-[#273526] bg-[#0d130d] hover:border-amber-500/40'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {sec.isUnlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-emerald-300">
                          <Unlock className="w-3 h-3" />
                          {t('home.badgeUnlocked')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-red-300">
                          <Lock className="w-3 h-3" />
                          {t('home.badgeLocked')}
                        </span>
                      )}

                      {sec.unlockScope === 'consensus' ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-orange-300">
                          <Users className="w-3 h-3" />
                          {t('home.badgeConsensus')} (
                          {sec.consensusStatus
                            ? `${sec.consensusStatus.verifiedCount}/${sec.consensusStatus.requiredCount}`
                            : 'ALLE'}
                          )
                        </span>
                      ) : sec.unlockScope === 'global' ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-mono-classified text-amber-300">
                          <Globe className="w-3 h-3" />
                          {t('home.badgeGlobal')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#1a2419] border border-[#2d3e2b] px-2 py-0.5 text-[10px] font-mono-classified text-[#a8b09c]">
                          <UserCheck className="w-3 h-3" />
                          {t('home.badgeIndividual')}
                        </span>
                      )}

                      {sec.isPersonalized && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-purple-500/20 border border-purple-400/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-purple-300">
                          <Target className="w-3 h-3" />
                          {t('home.badgePersonalized')}
                        </span>
                      )}

                      {sec.firstUnlockedByName && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 border border-amber-400/30 px-2 py-0.5 text-[10px] font-mono-classified text-amber-300">
                          <Trophy className="w-3 h-3 text-amber-400" />
                          {t('home.firstUnlockedBy')} {sec.firstUnlockedByName}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-bold text-white pt-1">
                      {formatText(sec.title)}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#9ca38f]">
                      {formatText(sec.description)}
                    </p>
                  </div>

                  <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                    {sec.isUnlocked ? (
                      <Link
                        to={`/sections?dossier=${sec.id}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-4 py-2 text-xs font-mono-classified font-bold text-emerald-300 hover:bg-emerald-500/30 transition"
                      >
                        <span>{t('home.readDossier')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <>
                        {sec.canUsePassword && (
                          <button
                            type="button"
                            onClick={() => setUnlockingSection(sec)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 px-3.5 py-2 text-xs font-mono-classified font-bold text-amber-300 hover:bg-amber-500/25 transition cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>{t('home.enterPassword')}</span>
                          </button>
                        )}
                        {sec.linkedPuzzles.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const found = puzzles.find(
                                (p) => p.id === sec.linkedPuzzles[0].id
                              );
                              if (found) setSelectedPuzzle(found);
                              else navigate('/puzzles');
                            }}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2e3f2c] bg-[#151e15] px-3.5 py-2 text-[11px] font-mono-classified text-[#cbd2bf] hover:border-amber-500/40 hover:text-amber-300 transition cursor-pointer"
                          >
                            <Terminal className="w-3.5 h-3.5 text-amber-400" />
                            <span>
                              {t('home.solvePrefix')} {sec.linkedPuzzles[0].title.split(':')[0]}
                            </span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 5 Cols: Active Puzzles & Live Breakthrough Feed */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-amber-400" />
                <h2 className="font-display text-xl font-bold uppercase tracking-wider text-white">
                  {t('home.puzzlesHeading')}
                </h2>
              </div>
              <Link
                to="/puzzles"
                className="text-xs font-mono-classified text-amber-400 hover:underline flex items-center gap-1"
              >
                <span>{t('home.allProtocols')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {puzzles.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedPuzzle(p)}
                  className={`group rounded-2xl border p-4 transition cursor-pointer ${
                    p.isSolved
                      ? 'border-emerald-500/35 bg-[#101811] hover:border-emerald-400'
                      : 'border-[#283826] bg-[#111711] hover:border-amber-500/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                          {getPuzzleTypeLabel(p.puzzleType)}
                        </span>
                        {p.isPersonalized && (
                          <span className="inline-flex items-center gap-1 rounded bg-purple-500/20 border border-purple-400/40 px-1.5 py-0.5 text-[9px] font-mono-classified font-bold text-purple-300">
                            <Target className="w-2.5 h-2.5" />
                            {t('home.forUser')} {user?.username.toUpperCase()}
                          </span>
                        )}
                        {p.firstSolvedByName && (
                          <span className="text-[10px] font-mono-classified text-amber-300/80">
                            • 🏆 {t('home.firstShort')} {p.firstSolvedByName}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-base font-bold text-white group-hover:text-amber-400 transition">
                        {formatText(p.title)}
                      </h3>
                      <p className="text-xs text-[#9ca38f] line-clamp-2 mt-1">
                        {formatText(p.description)}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {p.isSolved ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-[10px] font-mono-classified font-bold text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t('home.badgeSolved')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 text-[10px] font-mono-classified font-bold text-amber-300 group-hover:bg-amber-500 group-hover:text-black transition">
                          {t('home.badgeDecrypt')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Breakthrough Log */}
          <div className="rounded-2xl border border-[#263624] bg-[#0e140e] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-400" />
                <h3 className="font-mono-classified text-xs uppercase tracking-widest text-amber-400 font-bold">
                  {t('home.feedHeading')}
                </h3>
              </div>
              <Link
                to="/archive"
                className="text-[11px] font-mono-classified text-[#9ca38f] hover:text-amber-300"
              >
                {t('home.hallOfFameLink')}
              </Link>
            </div>

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {activityLogs.slice(0, 8).map((log) => (
                <div
                  key={log.id}
                  className={`rounded-xl border p-3 text-xs font-mono-classified ${
                    log.is_first_blood
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                      : 'border-[#212e20] bg-[#0a0f0a] text-[#b9c0ae]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-white flex items-center gap-1">
                      {log.is_first_blood === 1 && (
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      )}
                      {log.username}
                    </span>
                    <span className="text-[10px] text-[#7c8572]">{log.created_at}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">{log.details}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {selectedPuzzle && (
        <PuzzleSolverModal
          puzzle={selectedPuzzle}
          onClose={() => setSelectedPuzzle(null)}
          onSolved={handlePuzzleSolved}
        />
      )}

      {unlockingSection && (
        <SectionUnlockModal
          section={unlockingSection}
          onClose={() => setUnlockingSection(null)}
          onUnlocked={handleSectionUnlocked}
        />
      )}
    </div>
  );
};
