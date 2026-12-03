import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  FolderLock,
  Lock,
  Unlock,
  KeyRound,
  Terminal,
  Trophy,
  Globe,
  UserCheck,
  Users,
  Download,
  Video,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  FileText,
  Target,
} from 'lucide-react';
import { apiFetch } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Section } from '../types';
import { SectionUnlockModal } from '../components/SectionUnlockModal';

export const SectionsPage: React.FC = () => {
  const { user, t, formatText, refreshDashboard } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [unlockModalSection, setUnlockModalSection] = useState<Section | null>(null);
  const [unlockToast, setUnlockToast] = useState<string | null>(null);

  const loadSections = useCallback(async () => {
    try {
      const res = await apiFetch<{ sections: Section[] }>('/api/sections');
      setSections(res.sections);

      const paramId = Number(searchParams.get('dossier'));
      if (paramId && res.sections.some((s) => s.id === paramId)) {
        setActiveId(paramId);
      } else if (res.sections.length > 0 && activeId === null) {
        setActiveId(res.sections[0].id);
      }
    } catch {
      // Ignore error
    } finally {
      setLoading(false);
    }
  }, [searchParams, activeId]);

  useEffect(() => {
    loadSections();
  }, [loadSections]);

  const activeSection = sections.find((s) => s.id === activeId) || sections[0] || null;

  const handleSelectSection = (id: number) => {
    setActiveId(id);
    setSearchParams({ dossier: String(id) });
  };

  const handleSectionUnlocked = async (unlocked: Section, message: string) => {
    setUnlockModalSection(null);
    setSections((prev) => prev.map((s) => (s.id === unlocked.id ? unlocked : s)));
    setActiveId(unlocked.id);
    setUnlockToast(message);
    setTimeout(() => setUnlockToast(null), 6000);
    await Promise.all([refreshDashboard(), loadSections()]);
  };

  const renderFormattedContent = (rawText: string) => {
    const text = formatText(rawText);
    const paragraphs = text.split(/\n\n+/);
    return paragraphs.map((block, i) => {
      const trimmed = block.trim();
      if (!trimmed) return null;

      // Full-block Markdown image: ![caption](url)
      const mdImageMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (mdImageMatch) {
        const [, altText, imgUrl] = mdImageMatch;
        return (
          <figure
            key={i}
            className="my-3 overflow-hidden rounded-2xl border border-[#293a27] bg-black/50"
          >
            <img
              src={imgUrl.trim()}
              alt={altText || 'Dossier attachment'}
              className="max-h-96 w-full object-contain bg-[#060906]"
            />
            {altText && (
              <figcaption className="border-t border-[#1f2c1e] bg-[#0a0f0a] px-4 py-2 text-center font-mono-classified text-xs text-amber-300/90">
                {altText}
              </figcaption>
            )}
          </figure>
        );
      }

      // Full-block bare image path or URL (e.g. /uploads/file.png or https://.../img.jpg)
      if (/^(\/uploads\/|\/assets\/|https?:\/\/)\S+\.(png|jpe?g|gif|webp|svg)(\?\S+)?$/i.test(trimmed)) {
        return (
          <figure
            key={i}
            className="my-3 overflow-hidden rounded-2xl border border-[#293a27] bg-black/50"
          >
            <img
              src={trimmed}
              alt="Dossier illustration"
              className="max-h-96 w-full object-contain bg-[#060906]"
            />
          </figure>
        );
      }

      if (trimmed.startsWith('### ')) {
        return (
          <h3
            key={i}
            className="font-display text-lg sm:text-xl font-bold text-amber-400 pt-3 pb-1 border-b border-[#253323]"
          >
            {trimmed.replace('### ', '')}
          </h3>
        );
      }
      if (trimmed.startsWith('## ')) {
        return (
          <h2 key={i} className="font-display text-xl sm:text-2xl font-bold text-white pt-4">
            {trimmed.replace('## ', '')}
          </h2>
        );
      }
      if (trimmed.startsWith('> ')) {
        return (
          <blockquote
            key={i}
            className="rounded-xl border-l-4 border-amber-400 bg-amber-500/5 p-4 font-mono-classified text-sm italic text-amber-200"
          >
            {trimmed.replace(/^>\s*/gm, '')}
          </blockquote>
        );
      }
      if (trimmed.includes('\n- ') || trimmed.startsWith('- ') || /^\d+\.\s/.test(trimmed)) {
        const lines = trimmed.split('\n');
        return (
          <ul key={i} className="space-y-2 pl-4 list-disc text-sm sm:text-base text-[#d5dbc8]">
            {lines.map((line, j) => (
              <li key={j} className="leading-relaxed">
                {formatInlineBold(line.replace(/^(-|\d+\.)\s+/, ''))}
              </li>
            ))}
          </ul>
        );
      }
      return (
        <div key={i} className="text-sm sm:text-base text-[#d5dbc8] leading-relaxed whitespace-pre-line">
          {formatInlineBold(trimmed)}
        </div>
      );
    });
  };

  const formatInlineBold = (line: string) => {
    // Support both inline markdown images ![alt](url) and **bold** text
    const parts = line.split(/(!\[[^\]]*\]\([^)]+\)|\*\*.*?\*\*)/g);
    return parts.map((part, idx) => {
      const imgMatch = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (imgMatch) {
        const [, altText, imgUrl] = imgMatch;
        return (
          <span
            key={idx}
            className="my-2 block overflow-hidden rounded-2xl border border-[#293a27] bg-black/50"
          >
            <img
              src={imgUrl.trim()}
              alt={altText || 'Dossier image'}
              className="max-h-96 w-full object-contain bg-[#060906]"
            />
            {altText && (
              <span className="block border-t border-[#1f2c1e] bg-[#0a0f0a] px-3 py-1.5 text-center font-mono-classified text-xs text-amber-300/90">
                {altText}
              </span>
            )}
          </span>
        );
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="text-white font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  return (
    <div className="space-y-8 pb-16">
      {unlockToast && (
        <div className="rounded-2xl border border-emerald-400 bg-emerald-950/80 px-5 py-4 font-mono-classified text-sm text-emerald-200 shadow-2xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{unlockToast}</span>
        </div>
      )}

      {/* Header */}
      <div className="rounded-3xl border border-[#2a3b28] bg-[#0f160f] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-mono-classified uppercase tracking-widest text-amber-400">
            <FolderLock className="w-3.5 h-3.5" />
            <span>{t('sections.badge')}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
            {t('sections.title')}
          </h1>
          <p className="text-xs sm:text-sm text-[#9ca38f]">{t('sections.subtitle')}</p>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center font-mono-classified text-sm text-amber-400 animate-pulse">
          {t('sections.loading')}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Navigation Sidebar (4 Cols) */}
          <aside className="lg:col-span-4 space-y-2.5">
            <div className="px-2 pb-1 text-xs font-mono-classified uppercase tracking-widest text-[#9ca38f]">
              {t('sections.directoryHeader')} ({sections.filter((s) => s.isUnlocked).length}/
              {sections.length} {t('sections.unlockedWord')})
            </div>
            {sections.map((sec, idx) => {
              const isSelected = activeSection?.id === sec.id;
              return (
                <button
                  key={sec.id}
                  onClick={() => handleSelectSection(sec.id)}
                  className={`w-full text-left rounded-2xl border p-4 transition cursor-pointer ${
                    isSelected
                      ? sec.isUnlocked
                        ? 'border-emerald-400 bg-[#142015] shadow-[0_0_25px_rgba(16,185,129,0.12)]'
                        : 'border-amber-400 bg-[#171d14] shadow-[0_0_25px_rgba(234,179,8,0.12)]'
                      : sec.isUnlocked
                      ? 'border-[#263624] bg-[#0f160f] hover:border-emerald-500/40'
                      : 'border-[#212c20] bg-[#0b0f0b] opacity-85 hover:opacity-100 hover:border-amber-500/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-mono-classified uppercase text-[#828c77]">
                          {t('sections.filePrefix')} #{String(idx + 1).padStart(2, '0')}
                        </span>
                        {sec.unlockScope === 'consensus' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-orange-500/20 border border-orange-500/40 px-1.5 py-0.5 text-[9px] font-mono-classified font-bold text-orange-300">
                            <Users className="w-2.5 h-2.5" />
                            CONSENSUS (
                            {sec.consensusStatus
                              ? `${sec.consensusStatus.verifiedCount}/${sec.consensusStatus.requiredCount}`
                              : 'ALLE'}
                            )
                          </span>
                        ) : sec.unlockScope === 'global' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-mono-classified text-amber-300">
                            <Globe className="w-2.5 h-2.5" />
                            {t('home.badgeGlobal')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-[#1b251a] px-1.5 py-0.5 text-[9px] font-mono-classified text-[#a3ab98]">
                            <UserCheck className="w-2.5 h-2.5" />
                            {t('home.badgeIndividual')}
                          </span>
                        )}

                        {sec.isPersonalized && (
                          <span className="inline-flex items-center gap-1 rounded bg-purple-500/20 border border-purple-400/40 px-1.5 py-0.5 text-[9px] font-mono-classified font-bold text-purple-300">
                            <Target className="w-2.5 h-2.5" />
                            {t('home.badgePersonalized')}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-white">
                        {formatText(sec.title)}
                      </h3>
                      {sec.firstUnlockedByName && (
                        <div className="flex items-center gap-1 text-[10px] font-mono-classified text-amber-300/90">
                          <Trophy className="w-3 h-3 text-amber-400 shrink-0" />
                          <span>
                            {t('home.firstShort')} {sec.firstUnlockedByName}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 mt-1">
                      {sec.isUnlocked ? (
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300">
                          <Unlock className="w-4 h-4" />
                        </div>
                      ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/15 border border-red-500/30 text-red-300">
                          <Lock className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Right Main Dossier Viewer (8 Cols) */}
          <div className="lg:col-span-8">
            {!activeSection ? (
              <div className="rounded-2xl border border-[#253323] bg-[#0e140e] p-12 text-center font-mono-classified text-sm text-[#9ca38f]">
                {t('sections.selectPrompt')}
              </div>
            ) : !activeSection.isUnlocked ? (
              /* LOCKED SECTION GATE */
              <div className="rounded-3xl border border-red-500/30 bg-[#101410] p-8 sm:p-10 text-center space-y-6 shadow-2xl relative overflow-hidden">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-amber-500/40 bg-amber-500/10 text-amber-400 shadow-[0_0_35px_rgba(234,179,8,0.2)]">
                  <Lock className="w-10 h-10" />
                </div>

                <div className="space-y-2 max-w-xl mx-auto">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-1 text-xs font-mono-classified uppercase tracking-widest text-red-300">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>{t('sections.restrictedTag')}</span>
                    </span>
                    {activeSection.isPersonalized && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/20 border border-purple-400/40 px-3 py-1 text-xs font-mono-classified font-bold text-purple-300">
                        <Target className="w-3.5 h-3.5" />
                        {t('sections.assignedTo')} {user?.username.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                    {formatText(activeSection.title)}
                  </h2>
                  {activeSection.subtitle && (
                    <p className="text-xs font-mono-classified uppercase tracking-widest text-amber-400">
                      {formatText(activeSection.subtitle)}
                    </p>
                  )}

                  {activeSection.teaserImageUrl && (
                    <div className="mt-4 overflow-hidden rounded-2xl border border-amber-500/35 bg-black/60 shadow-lg">
                      <img
                        src={activeSection.teaserImageUrl}
                        alt={`${activeSection.title} Teaser`}
                        className="max-h-80 w-full object-contain bg-[#060906]"
                      />
                    </div>
                  )}

                  {activeSection.description && (
                    <div className="text-sm text-[#a6ad9b] pt-2 leading-relaxed space-y-2 text-left">
                      {renderFormattedContent(activeSection.description)}
                    </div>
                  )}
                </div>

                {/* Unlock Scope Explanation & Consensus Checklist */}
                <div className="max-w-xl mx-auto rounded-2xl border border-[#273625] bg-[#0a0e0a] p-5 text-xs font-mono-classified text-left space-y-4">
                  {activeSection.unlockScope === 'consensus' ? (
                    <div className="space-y-4">
                      <div className="flex items-start gap-2.5 text-orange-200">
                        <Users className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-orange-400 block text-sm">
                            {t('sections.consensusTitle')}
                          </strong>
                          {t('sections.consensusDesc')}
                        </div>
                      </div>

                      {activeSection.consensusStatus && (
                        <div className="space-y-2.5 pt-2 border-t border-[#223020]">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] uppercase tracking-wider text-amber-400 font-bold">
                              {t('sections.consensusChecklist')}
                            </span>
                            <span className="rounded bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                              {activeSection.consensusStatus.verifiedCount} /{' '}
                              {activeSection.consensusStatus.requiredCount}{' '}
                              {t('sections.verifiedWord')}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {activeSection.consensusStatus.operatives.map((op) => (
                              <div
                                key={op.userId}
                                className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                                  op.hasVerified
                                    ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                                    : 'border-[#253323] bg-[#111711] text-[#9ca38f]'
                                }`}
                              >
                                <span className="font-bold">{op.username}</span>
                                <span className="text-[10px] font-bold">
                                  {op.hasVerified
                                    ? t('sections.keyEntered')
                                    : t('sections.awaitingKey')}
                                </span>
                              </div>
                            ))}
                          </div>

                          {activeSection.consensusStatus.currentUserVerified && (
                            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3 text-emerald-300 text-center">
                              {t('sections.consensusSelfDone')}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : activeSection.unlockScope === 'global' ? (
                    <div className="flex items-start gap-2.5 text-amber-200">
                      <Globe className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-amber-400 block">
                          {t('sections.globalTitle')}
                        </strong>
                        {t('sections.globalDesc')}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5 text-[#c8d0bc]">
                      <UserCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-emerald-400 block">
                          {t('sections.individualTitle')}
                        </strong>
                        {t('sections.individualDesc')}
                        {activeSection.firstUnlockedByName && (
                          <span className="block mt-1 text-amber-300">
                            {t('sections.firstInfiltrated')}{' '}
                            <strong>{activeSection.firstUnlockedByName}</strong>!
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Unlock Actions */}
                <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                  {activeSection.canUsePassword && (
                    <button
                      type="button"
                      onClick={() => setUnlockModalSection(activeSection)}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3.5 font-mono-classified text-xs font-bold uppercase tracking-wider text-black hover:from-amber-400 hover:to-orange-400 transition cursor-pointer shadow-[0_0_25px_rgba(234,179,8,0.25)]"
                    >
                      <KeyRound className="w-4 h-4" />
                      <span>
                        {activeSection.unlockScope === 'consensus'
                          ? t('sections.enterConsensusBtn')
                          : t('sections.enterPasswordBtn')}
                      </span>
                    </button>
                  )}

                  {activeSection.linkedPuzzles.map((lp) => (
                    <button
                      key={lp.id}
                      type="button"
                      onClick={() => navigate(`/puzzles?protocol=${lp.id}`)}
                      className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-[#162015] px-5 py-3.5 font-mono-classified text-xs font-bold uppercase tracking-wider text-amber-300 hover:bg-amber-500/15 transition cursor-pointer"
                    >
                      <Terminal className="w-4 h-4" />
                      <span>
                        {t('sections.solveRequiredPuzzle')} {lp.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* UNLOCKED DOSSIER VIEW */
              <article className="rounded-3xl border border-emerald-500/40 bg-[#101710] overflow-hidden shadow-2xl">
                <div className="border-b border-[#253423] bg-[#0b100b] p-6 sm:p-8 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 px-3 py-1 text-xs font-mono-classified font-bold text-emerald-300">
                        <Unlock className="w-3.5 h-3.5" />
                        {t('sections.declassifiedTag')}
                      </span>

                      {activeSection.unlockScope === 'consensus' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/20 border border-orange-500/40 px-3 py-1 text-xs font-mono-classified font-bold text-orange-300">
                          <Users className="w-3.5 h-3.5" />
                          {t('sections.consensusVaultBadge')}
                        </span>
                      ) : activeSection.unlockScope === 'global' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-xs font-mono-classified text-amber-300">
                          <Globe className="w-3.5 h-3.5" />
                          {t('sections.globalVaultBadge')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1a2419] border border-[#2e3f2c] px-3 py-1 text-xs font-mono-classified text-[#b9c0ae]">
                          <UserCheck className="w-3.5 h-3.5" />
                          {t('sections.individualBadge')}
                        </span>
                      )}

                      {activeSection.isPersonalized && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/20 border border-purple-400/40 px-3 py-1 text-xs font-mono-classified font-bold text-purple-300">
                          <Target className="w-3.5 h-3.5" />
                          {t('sections.personalForYouBadge')}
                        </span>
                      )}
                    </div>

                    {activeSection.subtitle && (
                      <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400">
                        {formatText(activeSection.subtitle)}
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                    {formatText(activeSection.title)}
                  </h2>

                  {activeSection.firstUnlockedByName && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent px-4 py-3 text-xs font-mono-classified">
                      <div className="flex items-center gap-2 text-amber-200">
                        <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>
                          {t('sections.unlockedByLabel')}{' '}
                          <strong className="text-amber-400 uppercase">
                            {activeSection.firstUnlockedByName}
                          </strong>
                          {activeSection.firstUnlockMethod
                            ? ` (${activeSection.firstUnlockMethod})`
                            : ''}
                        </span>
                      </div>
                      {activeSection.firstUnlockedAt && (
                        <span className="text-[11px] text-[#9ca38f]">
                          {activeSection.firstUnlockedAt}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Dossier Body Content */}
                <div className="p-6 sm:p-8 space-y-8">
                  {activeSection.imageUrl && (
                    <div className="overflow-hidden rounded-2xl border border-[#293a27] bg-black/50">
                      <img
                        src={activeSection.imageUrl}
                        alt={activeSection.title}
                        className="max-h-96 w-full object-cover"
                      />
                    </div>
                  )}

                  {activeSection.content && (
                    <div className="space-y-4">
                      {renderFormattedContent(activeSection.content)}
                    </div>
                  )}

                  {activeSection.images && activeSection.images.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-mono-classified uppercase tracking-widest text-amber-400">
                        <FileText className="w-4 h-4" />
                        <span>
                          {t('sections.photoEvidenceHeader')} ({activeSection.images.length})
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {activeSection.images.map((imgUrl, idx) => (
                          <div
                            key={idx}
                            className="overflow-hidden rounded-2xl border border-[#293a27] bg-black/50"
                          >
                            <img
                              src={imgUrl}
                              alt={`${activeSection.title} #${idx + 1}`}
                              className="max-h-80 w-full object-contain bg-[#060906]"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeSection.additionalClues && activeSection.additionalClues.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-mono-classified uppercase tracking-widest text-amber-400">
                        <Sparkles className="w-4 h-4" />
                        <span>{t('sections.cluesHeader')}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {activeSection.additionalClues.map((clue, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-[#2c3d29] bg-[#0b100b] p-4 space-y-1"
                          >
                            <span className="block text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                              {formatText(clue.label)}
                            </span>
                            <p className="font-mono-classified text-xs sm:text-sm text-white font-semibold">
                              {formatText(clue.value)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeSection.videoUrl && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-mono-classified uppercase text-amber-400">
                        <Video className="w-4 h-4" />
                        <span>{t('sections.videoHeader')}</span>
                      </div>
                      {activeSection.videoUrl.includes('youtube.com') ||
                      activeSection.videoUrl.includes('youtu.be') ? (
                        <iframe
                          src={activeSection.videoUrl.replace('watch?v=', 'embed/')}
                          title={activeSection.title}
                          className="w-full aspect-video rounded-xl border border-[#283826]"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          controls
                          src={activeSection.videoUrl}
                          className="w-full rounded-xl border border-[#283826] max-h-96"
                        />
                      )}
                    </div>
                  )}

                  {activeSection.attachments && activeSection.attachments.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-mono-classified uppercase text-amber-400">
                        <FileText className="w-4 h-4" />
                        <span>{t('sections.docsHeader')}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {activeSection.attachments.map((file, idx) => (
                          <a
                            key={idx}
                            href={file.url}
                            download={file.name}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between rounded-xl border border-[#2c3d29] bg-[#0c120c] px-4 py-3 text-xs font-mono-classified text-white hover:border-amber-400 transition"
                          >
                            <span className="truncate">{file.name}</span>
                            <Download className="w-4 h-4 text-amber-400 shrink-0 ml-2" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeSection.embeddedPuzzles && activeSection.embeddedPuzzles.length > 0 && (
                    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-mono-classified uppercase tracking-widest text-amber-400 font-bold">
                        <Terminal className="w-4 h-4" />
                        <span>{t('sections.embeddedPuzzlesHeader')}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {activeSection.embeddedPuzzles.map((ep) => (
                          <button
                            key={ep.id}
                            type="button"
                            onClick={() => navigate(`/puzzles?protocol=${ep.id}`)}
                            className="flex items-center justify-between rounded-xl border border-[#2f422c] bg-[#0d140d] px-4 py-3 text-left text-xs font-mono-classified hover:border-amber-400 transition cursor-pointer"
                          >
                            <span className="font-bold text-white">{ep.title}</span>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                ep.isSolved
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-amber-500/20 text-amber-300'
                              }`}
                            >
                              {ep.isSolved ? t('home.badgeSolved') : t('sections.solveArrow')}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            )}
          </div>
        </div>
      )}

      {unlockModalSection && (
        <SectionUnlockModal
          section={unlockModalSection}
          onClose={() => setUnlockModalSection(null)}
          onUnlocked={handleSectionUnlocked}
        />
      )}
    </div>
  );
};
