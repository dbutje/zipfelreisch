import React, { useState } from 'react';
import { ShieldAlert, LogIn, Sparkles, Lock, Terminal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TypewriterText } from '../components/TypewriterText';

export const LoginPage: React.FC = () => {
  const { settings, login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(username, password);
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoUser: string, demoPass: string) => {
    setError(null);
    setLoading(true);
    try {
      await login(demoUser, demoPass);
    } catch (err: any) {
      setError(err.message || 'Quick login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080c08] bg-tactical-grid text-[#ecead8] flex flex-col justify-between relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-amber-500/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-0 right-10 w-[450px] h-[300px] bg-emerald-600/10 blur-[120px] pointer-events-none" />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-14 my-auto z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: Syndicate Frog Visual & Mission Intro */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-1.5 text-xs font-mono-classified uppercase tracking-widest text-amber-300">
              <span className="h-2 w-2 rounded-full bg-orange-500 ember-glow" />
              <span>{settings.site_codename} // SECURITY GATE</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
              {settings.site_title}
            </h1>

            <div className="rounded-2xl border border-[#273625] bg-[#101710]/90 p-5 shadow-xl">
              <div className="text-[11px] font-mono-classified uppercase tracking-widest text-amber-400/80 mb-2">
                // CLASSIFIED DIRECTIVE
              </div>
              <p className="font-mono-classified text-sm sm:text-base text-[#d5dbc8] leading-relaxed">
                <TypewriterText text={settings.intro_message} speedMs={16} />
              </p>
            </div>

            {/* Framed Hero Image of Der Zipfelkrötenfrosch */}
            <div className="relative rounded-2xl border-2 border-amber-500/40 bg-[#0c120c] overflow-hidden shadow-[0_0_45px_rgba(234,179,8,0.15)] group">
              <img
                src="/assets/frog-hero.jpg"
                alt="Der Zipfelkrötenfrosch Command Room"
                className="w-full h-64 sm:h-80 object-cover object-center group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080c08] via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
                <div>
                  <span className="inline-block rounded bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-mono-classified uppercase tracking-widest text-amber-300 mb-1">
                    SUPREME OVERSEER // DER ZIPFELKRÖTENFROSCH
                  </span>
                  <p className="text-xs font-mono-classified text-[#cbd2bf]">
                    Wayfarer Shades • Cuban Cigar • Golden Football Chain • Frothy German Bierpul
                  </p>
                </div>
                <img
                  src="/assets/frog-seal.jpg"
                  alt="Syndicate Seal"
                  className="w-14 h-14 rounded-full border-2 border-amber-400 shadow-lg hidden sm:block"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Login Terminal (Accounts Provisioned by Admin) */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-amber-500/40 bg-[#101710]/95 p-6 sm:p-8 shadow-[0_0_50px_rgba(0,0,0,0.7)]">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-400">
                  <Terminal className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                    IDENTITY VERIFICATION
                  </span>
                  <h2 className="font-display text-xl font-bold text-white">
                    Syndicate Operative Login
                  </h2>
                </div>
              </div>

              <p className="text-xs font-mono-classified text-[#9ca38f] mb-6 rounded-xl border border-[#233121] bg-[#0a0f0a] p-3">
                🔒 Accounts are issued exclusively by the Syndicate Director. Log in with your
                assigned Name and Password. You can change your password at any time after signing
                in.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono-classified uppercase tracking-wider text-[#b9c0ae] mb-1.5">
                    Operative Name / Nickname
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your assigned name..."
                    className="w-full rounded-xl border border-[#2c3d29] bg-[#080c08] px-4 py-3 font-mono-classified text-sm text-white placeholder-[#525e4e] focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono-classified uppercase tracking-wider text-[#b9c0ae] mb-1.5">
                    Personal Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password..."
                    className="w-full rounded-xl border border-[#2c3d29] bg-[#080c08] px-4 py-3 font-mono-classified text-sm text-white placeholder-[#525e4e] focus:border-amber-400 focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-500/50 bg-red-950/40 p-3.5 text-xs font-mono-classified text-red-200">
                    <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3.5 font-mono-classified text-xs font-bold uppercase tracking-wider text-black hover:from-amber-400 hover:to-orange-400 disabled:opacity-50 transition cursor-pointer shadow-[0_0_25px_rgba(234,179,8,0.25)] mt-2"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{loading ? 'AUTHENTICATING...' : 'ENTER SYNDICATE TERMINAL'}</span>
                </button>
              </form>

              {/* Organizer / Local Testing Helper (Can be toggled off in Admin Panel Settings!) */}
              {settings.show_demo_credentials && settings.demo_hint && (
                <div className="mt-6 pt-5 border-t border-[#233121]">
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono-classified text-amber-300 font-bold">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        INITIAL TESTING QUICK-LOGIN
                      </span>
                      <span className="text-[10px] text-[#8e9682]">(Hideable in Admin)</span>
                    </div>
                    <p className="text-[11px] font-mono-classified text-[#b5bca9]">
                      Test switching between two friends to experience Personalized Puzzles &
                      Multi-Operative Consensus unlocking:
                    </p>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickDemoLogin(
                            settings.demo_hint!.friendUsername,
                            settings.demo_hint!.friendPassword
                          )
                        }
                        className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-2 text-[11px] font-mono-classified text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
                      >
                        🐸 Friend 1: {settings.demo_hint.friendUsername}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickDemoLogin(
                            settings.demo_hint!.secondFriendUsername || 'AgentLukas',
                            settings.demo_hint!.secondFriendPassword || 'zipfel123'
                          )
                        }
                        className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-2 text-[11px] font-mono-classified text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
                      >
                        🍺 Friend 2: {settings.demo_hint.secondFriendUsername || 'AgentLukas'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickDemoLogin(
                          settings.demo_hint!.adminUsername,
                          settings.demo_hint!.adminPassword
                        )
                      }
                      className="w-full rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-[11px] font-mono-classified text-amber-300 hover:bg-amber-500/20 transition cursor-pointer"
                    >
                      👑 Login as Director (Admin CMS)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#1c261b] bg-[#070a07] py-4 text-center text-[11px] font-mono-classified text-[#6f7866]">
        {settings.footer_text}
      </footer>
    </div>
  );
};
