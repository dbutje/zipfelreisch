import React, { useState, useEffect } from 'react';
import { Clock, Flame } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface CountdownTimerProps {
  enabled: boolean;
  targetDate: string;
  heading: string;
  completedMessage: string;
}

interface TimeRemaining {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calculateRemaining(targetIso: string): TimeRemaining | null {
  if (!targetIso || !targetIso.trim()) return null;
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) return null;

  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { totalMs: diff, days, hours, minutes, seconds };
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  enabled,
  targetDate,
  heading,
  completedMessage,
}) => {
  const { t } = useAuth();
  const [remaining, setRemaining] = useState<TimeRemaining | null>(() =>
    enabled && targetDate ? calculateRemaining(targetDate) : null
  );

  useEffect(() => {
    if (!enabled || !targetDate || !targetDate.trim()) {
      setRemaining(null);
      return;
    }

    const update = () => {
      setRemaining(calculateRemaining(targetDate));
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [enabled, targetDate]);

  // CRITICAL REQUIREMENT: Do not render ANY countdown element when no date is configured or disabled
  if (!enabled || !targetDate || !targetDate.trim() || !remaining) {
    return null;
  }

  const isCompleted = remaining.totalMs <= 0;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-500/40 bg-[#121912]/90 p-6 md:p-8 shadow-[0_0_45px_rgba(234,179,8,0.12)]">
      <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
      <div className="flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-mono-classified uppercase tracking-widest text-amber-400 mb-4">
          <Clock className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '12s' }} />
          <span>{heading || 'TIJD TOT VERTREK'}</span>
        </div>

        {isCompleted ? (
          <div className="py-4 px-6 rounded-xl border border-orange-500/40 bg-orange-950/30 max-w-2xl">
            <div className="flex items-center justify-center gap-2 text-orange-400 font-mono-classified font-bold text-lg md:text-xl">
              <Flame className="w-5 h-5 text-orange-400 animate-bounce" />
              <span>{completedMessage || 'DE OPERATIE IS BEGONNEN.'}</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-3 sm:gap-5 w-full max-w-2xl">
            {[
              { label: t('countdown.days'), value: remaining.days },
              { label: t('countdown.hours'), value: remaining.hours },
              { label: t('countdown.minutes'), value: remaining.minutes },
              { label: t('countdown.seconds'), value: remaining.seconds },
            ].map((unit) => (
              <div
                key={unit.label}
                className="flex flex-col items-center justify-center rounded-xl border border-[#2c3d29] bg-[#0a0f0a]/90 py-4 px-2 sm:px-5 shadow-inner"
              >
                <span className="font-mono-classified text-3xl sm:text-5xl font-bold tracking-tight text-amber-400 drop-shadow-[0_0_12px_rgba(234,179,8,0.3)]">
                  {String(unit.value).padStart(2, '0')}
                </span>
                <span className="mt-1.5 text-[10px] sm:text-xs font-mono-classified uppercase tracking-widest text-[#9ca38f]">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
