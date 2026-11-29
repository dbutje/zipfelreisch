import React, { useEffect } from 'react';
import { Trophy, Activity, Sparkles, Shield, Flame, Award } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const ArchivePage: React.FC = () => {
  const { leaderboard, activityLogs, stats, refreshDashboard } = useAuth();

  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard]);

  return (
    <div className="space-y-10 pb-16">
      {/* Header */}
      <div className="rounded-3xl border border-[#2a3b28] bg-[#0f160f] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-mono-classified uppercase tracking-widest text-amber-400">
            <Trophy className="w-3.5 h-3.5" />
            <span>SYNDICATE ARCHIVE & FIRST BLOOD ROSTER</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
            Zipfelkrötenfrosch Hall of Fame
          </h1>
          <p className="text-xs sm:text-sm text-[#9ca38f] max-w-2xl">
            Every global breakthrough and first-solved protocol is permanently etched into the
            Syndicate ledger.
          </p>
        </div>
      </div>

      {/* Main Grid: Leaderboard & Mascot Blueprint */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 7 Cols: Operative Leaderboard */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-[#283826] bg-[#101710] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Award className="w-5 h-5 text-amber-400" />
                <h2 className="font-display text-xl font-bold text-white">
                  Operative Progress & First Blood Standings
                </h2>
              </div>
              <span className="text-xs font-mono-classified text-[#9ca38f]">
                {leaderboard.length} Operatives Registered
              </span>
            </div>

            <div className="space-y-3">
              {leaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 ${
                    idx === 0
                      ? 'border-amber-500/50 bg-gradient-to-r from-amber-500/15 to-[#121a12]'
                      : 'border-[#243222] bg-[#0c120c]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl font-mono-classified text-sm font-bold ${
                        idx === 0
                          ? 'bg-amber-400 text-black shadow-[0_0_15px_rgba(234,179,8,0.4)]'
                          : idx === 1
                          ? 'bg-[#2a3828] text-white'
                          : 'bg-[#172116] text-[#9ca38f]'
                      }`}
                    >
                      #{idx + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-base font-bold text-white">
                          {entry.username}
                        </span>
                        {entry.role === 'admin' && (
                          <span className="rounded bg-orange-500/20 border border-orange-500/30 px-1.5 py-0.5 text-[9px] font-mono-classified uppercase text-orange-300">
                            Director
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono-classified text-[#8e9682]">
                        Last active: {entry.lastActiveAt}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono-classified">
                    {entry.firstBloodCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-amber-300 font-bold">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        {entry.firstBloodCount} First Blood
                      </span>
                    )}
                    <span className="rounded-lg border border-[#2a3a28] bg-[#141d14] px-2.5 py-1 text-emerald-300">
                      {entry.solvedPuzzlesCount}/{stats.totalPuzzles} Puzzles
                    </span>
                    <span className="rounded-lg border border-[#2a3a28] bg-[#141d14] px-2.5 py-1 text-[#cbd2bf]">
                      {entry.unlockedSectionsCount}/{stats.totalSections} Dossiers
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Complete Breakthrough Timeline */}
          <div className="rounded-3xl border border-[#283826] bg-[#101710] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-amber-400" />
              <h2 className="font-display text-xl font-bold text-white">
                Chronological Breakthrough Log
              </h2>
            </div>

            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {activityLogs.map((log) => (
                <div
                  key={log.id}
                  className={`rounded-xl border p-3.5 font-mono-classified text-xs ${
                    log.is_first_blood
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                      : 'border-[#223020] bg-[#0b100b] text-[#b9c0ae]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      {log.is_first_blood === 1 && (
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      )}
                      {log.username}
                    </span>
                    <span className="text-[10px] text-[#7c8572]">{log.created_at}</span>
                  </div>
                  <p className="text-xs leading-relaxed">{log.details}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Der Zipfelkrötenfrosch Mascot Shrine & Blueprint */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl border border-amber-500/40 bg-[#101710] overflow-hidden shadow-xl">
            <img
              src="/assets/frog-reference.jpg"
              alt="Der Zipfelkrötenfrosch Official Blueprint"
              className="w-full object-cover border-b border-[#253323]"
            />
            <div className="p-6 space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-[10px] font-mono-classified uppercase tracking-widest text-amber-300">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                <span>OFFICIAL SYNDICATE TOTEM // ZIPFELKRÖTENFROSCH</span>
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Anatomy of the Supreme Horned Toad
              </h3>
              <p className="text-xs sm:text-sm text-[#a6ad9b] leading-relaxed">
                Every operative of the <strong>Zipfelkrötenfrosch</strong> circle is bound by the
                four sacred relics depicted in the classified specification sheet:
              </p>
              <ul className="space-y-2 text-xs font-mono-classified text-[#d5dbc8]">
                <li className="flex items-center gap-2 rounded-lg border border-[#253323] bg-[#0b100b] px-3 py-2">
                  <Shield className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    <strong>Zonnebril (Wayfarer):</strong> Pitch-black tactical shades for classified
                    field operations.
                  </span>
                </li>
                <li className="flex items-center gap-2 rounded-lg border border-[#253323] bg-[#0b100b] px-3 py-2">
                  <Shield className="w-4 h-4 text-orange-400 shrink-0" />
                  <span>
                    <strong>Sigaar (Dikke Cubaan):</strong> Smoldering crimson ember that lights the
                    encryption terminal.
                  </span>
                </li>
                <li className="flex items-center gap-2 rounded-lg border border-[#253323] bg-[#0b100b] px-3 py-2">
                  <Shield className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    <strong>Gouden Ketting & Voetbal Hanger:</strong> Heavy solid-gold chain with
                    football medallion.
                  </span>
                </li>
                <li className="flex items-center gap-2 rounded-lg border border-[#253323] bg-[#0b100b] px-3 py-2">
                  <Shield className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>
                    <strong>Duitse Bierpul:</strong> Dimpled glass stein filled with golden brew and
                    rich foam.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
