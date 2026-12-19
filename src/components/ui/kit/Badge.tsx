import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  tone?: 'primary' | 'secondary' | 'success' | 'danger' | 'dark';
  className?: string;
}

const BADGE_BG: Record<NonNullable<BadgeProps['tone']>, string> = {
  primary: 'var(--primary)',
  secondary: 'var(--secondary)',
  success: 'var(--success)',
  danger: 'var(--danger)',
  dark: 'var(--panel-dark)',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  tone = 'primary',
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border-2 border-[var(--ink)] font-kit-display text-xs text-[var(--text)] uppercase tracking-wide ${className}`}
    style={{
      backgroundColor: BADGE_BG[tone],
      boxShadow: '0 2px 0 var(--ink)',
      textShadow: '0 1.5px 0 var(--ink)',
    }}
  >
    {children}
  </span>
);
