import React from 'react';
import { useAuth } from '../context/AuthContext';

interface FrogMascotBadgeProps {
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const FrogMascotBadge: React.FC<FrogMascotBadgeProps> = ({
  size = 'md',
  showLabel = false,
}) => {
  const { agencyName, t } = useAuth();
  const dimensions =
    size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-24 h-24' : 'w-14 h-14';

  return (
    <div className="inline-flex items-center gap-3">
      <div
        className={`relative ${dimensions} rounded-full border-2 border-amber-500/70 bg-[#101710] p-0.5 shadow-[0_0_20px_rgba(234,179,8,0.25)] overflow-hidden shrink-0 group`}
      >
        <img
          src="/assets/frog-seal.jpg"
          alt={agencyName}
          className="w-full h-full object-cover rounded-full transition-transform duration-500 group-hover:scale-110"
        />
        <span
          title="Actief"
          className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full bg-orange-500 border border-amber-200 ember-glow"
        />
      </div>
      {showLabel && (
        <div className="flex flex-col">
          <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400/90 font-semibold">
            {agencyName}
          </span>
          <span className="text-[11px] text-[#9ca38f] font-mono-classified">
            {t('login.overseerSubtitle')}
          </span>
        </div>
      )}
    </div>
  );
};
