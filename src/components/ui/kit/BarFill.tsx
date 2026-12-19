import React from 'react';

export interface BarFillProps {
  value: number;
  max: number;
  tone?: 'ally' | 'enemy' | 'primary' | 'success';
  label?: string;
  className?: string;
}

const TONE_MAP: Record<NonNullable<BarFillProps['tone']>, string> = {
  ally: 'var(--ally)',
  enemy: 'var(--enemy)',
  primary: 'var(--primary)',
  success: 'var(--success)',
};

export const BarFill: React.FC<BarFillProps> = ({
  value,
  max,
  tone = 'ally',
  label,
  className = '',
}) => {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;

  return (
    <div
      className={`relative w-full h-6 rounded-full border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] overflow-hidden ${className}`}
      style={{ boxShadow: '0 3px 0 var(--ink)' }}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <div
        className="h-full transition-all duration-200 relative"
        style={{ width: `${pct}%`, backgroundColor: TONE_MAP[tone] }}
      >
        <span className="absolute inset-x-0 top-0 h-[40%] bg-white/30" />
      </div>
      {label && (
        <span
          className="absolute inset-0 flex items-center justify-center font-kit-display text-xs text-[var(--text)]"
          style={{ textShadow: '0 1.5px 0 var(--ink)' }}
        >
          {label}
        </span>
      )}
    </div>
  );
};
