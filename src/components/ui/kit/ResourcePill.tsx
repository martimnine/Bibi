import React from 'react';

export interface ResourcePillProps {
  icon: React.ReactNode;
  value: string | number;
  label?: string;
  accentColor?: string;
  className?: string;
}

export const ResourcePill: React.FC<ResourcePillProps> = ({
  icon,
  value,
  label,
  accentColor = 'var(--primary)',
  className = '',
}) => (
  <div
    className={`inline-flex items-center gap-2.5 min-h-[48px] pl-2 pr-4 py-1.5 rounded-full border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] text-[var(--text)] select-none ${className}`}
    style={{ boxShadow: '0 4px 0 var(--ink)' }}
  >
    <span
      className="inline-flex items-center justify-center w-8 h-8 rounded-full border-2 border-[var(--ink)] shrink-0"
      style={{ backgroundColor: accentColor }}
    >
      {icon}
    </span>
    <div className="flex flex-col leading-none">
      <span
        className="font-kit-display text-lg tabular-nums"
        style={{ textShadow: '0 2px 0 var(--ink)' }}
      >
        {value}
      </span>
      {label && (
        <span className="font-kit-body text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </span>
      )}
    </div>
  </div>
);
