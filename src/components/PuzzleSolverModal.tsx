import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Unlock,
  Trophy,
  Download,
  Volume2,
  Video,
  ArrowRight,
  KeyRound,
  Globe,
  UserCheck,
} from 'lucide-react';
import { apiFetch } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Puzzle } from '../types';
import { getPuzzleTypeLabel } from '../i18n/siteTexts';
import { InteractivePuzzleWidgets } from './InteractivePuzzleWidgets';

interface PuzzleSolverModalProps {
  puzzle: Puzzle;
  onClose: () => void;
  onSolved: (updatedPuzzle: Puzzle) => void;
}

export const PuzzleSolverModal: React.FC<PuzzleSolverModalProps> = ({
  puzzle: initialPuzzle,
  onClose,
  onSolved,
}) => {
  const { t, formatText } = useAuth();
  const navigate = useNavigate();
  const [puzzle, setPuzzle] = useState<Puzzle>(initialPuzzle);
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [shake, setShake] = useState(false);
  const [revealedHintCount, setRevealedHintCount] = useState<number>(
    initialPuzzle.isSolved ? initialPuzzle.visibleHints.length : 0
  );
  const [unlockedSectionAlert, setUnlockedSectionAlert] = useState<{
    id: number;
    title: string;
    unlockScope: string;
    isFirstBlood: boolean;
    missionStatusLabel?: string | null;
  } | null>(null);
  const [revealedSectionsAlert, setRevealedSectionsAlert] = useState<
    Array<{ id: number; title: string; unlockScope: string }>
  >([]);
  const [revealedPuzzlesAlert, setRevealedPuzzlesAlert] = useState<
    Array<{ id: number; title: string }>
  >([]);
  const [liveElapsedSeconds, setLiveElapsedSeconds] = useState<number>(
    initialPuzzle.elapsedSeconds || 0
  );

  useEffect(() => {
    let active = true;
    apiFetch<{ elapsedSeconds: number }>(`/api/puzzles/${initialPuzzle.id}/open`, {
      method: 'POST',
    })
      .then((res) => {
        if (active && typeof res.elapsedSeconds === 'number') {
          setLiveElapsedSeconds(res.elapsedSeconds);
        }
      })
      .catch(() => {});

    const timer = setInterval(() => {
      setLiveElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [initialPuzzle.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim() || submitting) return;

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await apiFetch<{
        correct: boolean;
        isFirstBlood?: boolean;
        message: string;
        unlockedSection?: {
          id: number;
          title: string;
          unlockScope: string;
          isFirstBlood: boolean;
        } | null;
        revealedSections?: Array<{ id: number; title: string; unlockScope: string }>;
        revealedPuzzles?: Array<{ id: number; title: string }>;
        puzzle: Puzzle;
      }>(`/api/puzzles/${puzzle.id}/solve`, {
        method: 'POST',
        body: JSON.stringify({ answer }),
      });

      setPuzzle(res.puzzle);
      onSolved(res.puzzle);

      if (!res.correct) {
        setFeedback({ type: 'error', message: res.message });
        setShake(true);
        setTimeout(() => setShake(false), 500);
      } else {
        setFeedback({ type: 'success', message: res.message });
        setAnswer('');
        if (res.unlockedSection) {
          setUnlockedSectionAlert(res.unlockedSection);
        }
        if (Array.isArray(res.revealedSections)) {
          setRevealedSectionsAlert(res.revealedSections);
        }
        if (Array.isArray(res.revealedPuzzles)) {
          setRevealedPuzzlesAlert(res.revealedPuzzles);
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Verification failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-md overflow-y-auto">
      <div
        className={`relative my-auto w-full max-w-3xl rounded-2xl border ${
          puzzle.isSolved
            ? 'border-emerald-500/50 shadow-[0_0_50px_rgba(16,185,129,0.18)]'
            : 'border-amber-500/40 shadow-[0_0_50px_rgba(234,179,8,0.15)]'
        } bg-[#101610] text-[#ecead8] overflow-hidden`}
      >
        {/* Top Terminal Header */}
        <div className="flex items-center justify-between border-b border-[#253323] bg-[#0b100b] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-amber-400" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono-classified uppercase tracking-widest text-amber-400">
                  {getPuzzleTypeLabel(puzzle.puzzleType)}
                </span>
                <span className="text-xs text-[#546350]">•</span>
                <span className="text-[11px] font-mono-classified text-[#9ca38f]">
                  {puzzle.difficulty}
                </span>
                {puzzle.isSolved && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-0.5 text-[10px] font-mono-classified font-bold text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" />
                    {t('home.badgeSolved')}
                  </span>
                )}
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white mt-0.5">
                {formatText(puzzle.title)}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg border border-[#2a3828] bg-[#161f15] p-2 text-[#9ca38f] hover:text-white hover:border-amber-500/40 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="max-h-[80vh] overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* First Blood & Target Unlock Info Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#243222] bg-[#0c110c] px-4 py-3 text-xs font-mono-classified">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              {puzzle.firstSolvedByName ? (
                <span>
                  {t('solver.firstSolvedBy')}{' '}
                  <strong className="text-amber-400">{puzzle.firstSolvedByName}</strong>
                </span>
              ) : (
                <span className="text-amber-300/90">{t('solver.firstBloodUnclaimed')}</span>
              )}
            </div>

            {puzzle.unlocksSectionTitle && (
              <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-300">
                {puzzle.unlocksSectionScope === 'global' ? (
                  <Globe className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>
                  {t('puzzles.unlocksLabel')} <strong>{puzzle.unlocksSectionTitle}</strong> (
                  {puzzle.unlocksSectionScope === 'global'
                    ? t('solver.unlocksGlobal')
                    : t('solver.unlocksIndividual')}
                  )
                </span>
              </div>
            )}
          </div>

          {/* Description */}
          {puzzle.description && (
            <p className="text-sm text-[#b9c0ae] leading-relaxed">
              {formatText(puzzle.description)}
            </p>
          )}

          {/* Main Riddle / Cipher Box */}
          <div className="rounded-xl border border-[#2d3e2a] bg-[#090d09] p-5 shadow-inner">
            <div className="text-[11px] font-mono-classified uppercase tracking-widest text-amber-400/80 mb-2.5 flex items-center justify-between">
              <span>{t('solver.transmissionHeader')}</span>
              <span>
                {t('solver.attemptsLogged')} {puzzle.failedAttempts}
              </span>
            </div>
            <div className="font-mono-classified text-sm sm:text-base text-[#ecead8] whitespace-pre-wrap leading-relaxed">
              {formatText(puzzle.instructions)}
            </div>
          </div>

          {/* Interactive Escape-Room Widget for Specific Puzzle Types */}
          {!puzzle.isPrerequisiteLocked && puzzle.widgetPayload && (
            <InteractivePuzzleWidgets
              puzzleType={puzzle.puzzleType}
              widgetPayload={puzzle.widgetPayload}
              failedAttempts={puzzle.failedAttempts}
              elapsedSeconds={liveElapsedSeconds}
              isSolved={puzzle.isSolved}
              currentAnswer={answer}
              onUpdateAnswer={(val) => setAnswer(val)}
            />
          )}

          {/* Optional Image */}
          {puzzle.imageUrl && (
            <div className="rounded-xl border border-[#2c3c29] bg-[#0b100b] p-3">
              <div className="text-[11px] font-mono-classified uppercase tracking-wider text-[#9ca38f] mb-2">
                {t('solver.visualEvidence')}
              </div>
              <a
                href={puzzle.imageUrl}
                target="_blank"
                rel="noreferrer"
                className="block overflow-hidden rounded-lg border border-[#233022]"
              >
                <img
                  src={puzzle.imageUrl}
                  alt={puzzle.title}
                  className="max-h-96 w-full object-contain bg-black/60 hover:scale-[1.02] transition-transform duration-300"
                />
              </a>
            </div>
          )}

          {/* Optional Audio */}
          {puzzle.audioUrl && (
            <div className="rounded-xl border border-[#2c3c29] bg-[#0b100b] p-4">
              <div className="flex items-center gap-2 text-xs font-mono-classified uppercase text-amber-400 mb-2">
                <Volume2 className="w-4 h-4" />
                <span>{t('solver.audioTitle')}</span>
              </div>
              <audio controls src={puzzle.audioUrl} className="w-full" />
            </div>
          )}

          {/* Optional Video */}
          {puzzle.videoUrl && (
            <div className="rounded-xl border border-[#2c3c29] bg-[#0b100b] p-4">
              <div className="flex items-center gap-2 text-xs font-mono-classified uppercase text-amber-400 mb-2">
                <Video className="w-4 h-4" />
                <span>{t('solver.videoTitle')}</span>
              </div>
              {puzzle.videoUrl.includes('youtube.com') || puzzle.videoUrl.includes('youtu.be') ? (
                <iframe
                  src={puzzle.videoUrl.replace('watch?v=', 'embed/')}
                  title={puzzle.title}
                  className="w-full aspect-video rounded-lg border border-[#253323]"
                  allowFullScreen
                />
              ) : (
                <video controls src={puzzle.videoUrl} className="w-full rounded-lg max-h-96" />
              )}
            </div>
          )}

          {/* Optional File Attachments */}
          {puzzle.attachments && puzzle.attachments.length > 0 && (
            <div className="rounded-xl border border-[#2c3c29] bg-[#0b100b] p-4 space-y-2">
              <div className="text-xs font-mono-classified uppercase text-amber-400">
                {t('solver.attachmentsHeader')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {puzzle.attachments.map((att, idx) => (
                  <a
                    key={idx}
                    href={att.url}
                    download={att.name}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg border border-[#2a3928] bg-[#141c14] px-3.5 py-2.5 text-xs font-mono-classified text-[#ecead8] hover:border-amber-500/50 hover:text-amber-300 transition"
                  >
                    <span className="truncate">{att.name}</span>
                    <Download className="w-4 h-4 shrink-0 ml-2 text-amber-400" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Hints Section */}
          {puzzle.totalHintsCount > 0 && (
            <div className="rounded-xl border border-[#2b3b28] bg-[#0d140d] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-mono-classified uppercase tracking-wider text-amber-400">
                  <HelpCircle className="w-4 h-4" />
                  <span>{t('solver.hintsTitle', { count: puzzle.totalHintsCount })}</span>
                </div>

                {puzzle.visibleHints.length > revealedHintCount && (
                  <button
                    type="button"
                    onClick={() => setRevealedHintCount((c) => c + 1)}
                    className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-mono-classified font-semibold text-amber-300 hover:bg-amber-500/25 transition cursor-pointer"
                  >
                    {t('solver.revealHint', { num: revealedHintCount + 1 })}
                  </button>
                )}
              </div>

              {puzzle.hintsLockedReason && (
                <p className="mt-2 text-xs font-mono-classified text-[#9ca38f]">
                  🔒 {puzzle.hintsLockedReason}
                </p>
              )}

              {revealedHintCount > 0 && puzzle.visibleHints.length > 0 && (
                <div className="mt-3 space-y-2">
                  {puzzle.visibleHints.slice(0, revealedHintCount).map((hint, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-3.5 py-2.5 text-xs font-mono-classified text-amber-200"
                    >
                      <strong className="text-amber-400">
                        {t('solver.hintLabel', { num: idx + 1 })}
                      </strong>{' '}
                      {formatText(hint)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Answer Input Form */}
          <form onSubmit={handleSubmit} className={`space-y-3 ${shake ? 'animate-shake' : ''}`}>
            <label className="block text-xs font-mono-classified uppercase tracking-wider text-amber-400">
              {puzzle.isSolved ? t('solver.answerLabelSolved') : t('solver.answerLabel')}
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <KeyRound className="w-4 h-4 text-amber-400/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder={t('solver.answerPlaceholder')}
                  className="w-full rounded-xl border border-[#31452e] bg-[#080b08] pl-10 pr-4 py-3 font-mono-classified text-sm text-white placeholder-[#5c6656] focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || !answer.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3 font-mono-classified text-xs font-bold uppercase tracking-wider text-black hover:from-amber-400 hover:to-orange-400 disabled:opacity-50 transition cursor-pointer shrink-0 shadow-[0_0_20px_rgba(234,179,8,0.25)]"
              >
                <Unlock className="w-4 h-4" />
                <span>{submitting ? t('solver.verifying') : t('solver.verifyButton')}</span>
              </button>
            </div>
          </form>

          {/* Instant Feedback Alert */}
          {feedback && (
            <div
              className={`rounded-xl border p-4 font-mono-classified text-xs sm:text-sm flex items-start gap-3 ${
                feedback.type === 'success'
                  ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                  : 'border-red-500/50 bg-red-950/40 text-red-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <p className="font-bold">{formatText(feedback.message)}</p>
              </div>
            </div>
          )}

          {/* Post-Solve Explanation & Next Clues */}
          {puzzle.isSolved && (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-5 space-y-4">
              <div className="flex items-center gap-2 text-emerald-400 font-mono-classified text-xs uppercase tracking-widest font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>{t('solver.rewardHeader')}</span>
              </div>

              {puzzle.successMessage && (
                <div className="rounded-xl border border-emerald-500/30 bg-[#0b130d] p-4 font-mono-classified text-sm text-emerald-300 font-semibold">
                  {formatText(puzzle.successMessage)}
                </div>
              )}

              {puzzle.explanation && (
                <div className="text-xs sm:text-sm text-[#cfd6c4] space-y-1">
                  <span className="font-mono-classified text-[11px] uppercase text-amber-400 block">
                    {t('solver.explanationHeader')}
                  </span>
                  <p className="leading-relaxed">{formatText(puzzle.explanation)}</p>
                </div>
              )}

              {puzzle.nextClueText && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs sm:text-sm font-mono-classified text-amber-200">
                  <strong className="text-amber-400 block mb-1">
                    {t('solver.nextClueHeader')}
                  </strong>
                  {formatText(puzzle.nextClueText)}
                </div>
              )}

              {(unlockedSectionAlert || puzzle.unlocksSectionId) && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-500/15 to-emerald-500/15 p-4">
                  <div>
                    <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-300 block">
                      {unlockedSectionAlert?.unlockScope === 'global' ||
                      puzzle.unlocksSectionScope === 'global'
                        ? t('solver.unlockedGlobalTag')
                        : t('solver.unlockedIndividualTag')}
                    </span>
                    <h4 className="font-display font-bold text-white text-base">
                      {unlockedSectionAlert?.title || puzzle.unlocksSectionTitle}
                    </h4>
                    {unlockedSectionAlert?.missionStatusLabel && (
                      <span className="mt-1 inline-block rounded bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-emerald-300">
                        {t('solver.missionStatusUpdated')} {unlockedSectionAlert.missionStatusLabel}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(
                        `/sections?dossier=${
                          unlockedSectionAlert?.id || puzzle.unlocksSectionId
                        }`
                      );
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 font-mono-classified text-xs font-bold uppercase text-black hover:bg-amber-300 transition cursor-pointer shrink-0"
                  >
                    <span>{t('solver.openUnlockedDossier')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {revealedSectionsAlert.length > 0 && (
                <div className="space-y-2">
                  {revealedSectionsAlert.map((rs) => (
                    <div
                      key={rs.id}
                      className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-500/10 p-4"
                    >
                      <div>
                        <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-300 block">
                          {t('solver.revealedDossierTag')}
                        </span>
                        <h4 className="font-display font-bold text-white text-base">
                          {rs.title}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          navigate(`/sections?dossier=${rs.id}`);
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 font-mono-classified text-xs font-bold uppercase text-black hover:bg-amber-300 transition cursor-pointer shrink-0"
                      >
                        <span>{t('solver.viewDossier')}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {revealedPuzzlesAlert.length > 0 && (
                <div className="space-y-2">
                  {revealedPuzzlesAlert.map((rp) => (
                    <div
                      key={rp.id}
                      className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-purple-400/50 bg-purple-500/10 p-4"
                    >
                      <div>
                        <span className="text-[10px] font-mono-classified uppercase tracking-widest text-purple-300 block">
                          {t('solver.revealedPuzzleTag')}
                        </span>
                        <h4 className="font-display font-bold text-white text-base">
                          {rp.title}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          navigate(`/puzzles?protocol=${rp.id}`);
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-purple-400 px-4 py-2 font-mono-classified text-xs font-bold uppercase text-black hover:bg-purple-300 transition cursor-pointer shrink-0"
                      >
                        <span>{t('solver.openDiscoveredPuzzle')}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
