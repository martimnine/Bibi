import React from 'react';

export type GameButtonVariant = 'primary' | 'secondary' | 'success' | 'danger';
export type GameButtonSize = 'md' | 'lg' | 'xl';
export type GameButtonStyleVariant = 'chunky' | 'sleek';

export interface GameButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GameButtonVariant;
  size?: GameButtonSize;
  styleVariant?: GameButtonStyleVariant;
  icon?: React.ReactNode;
}

const VARIANT_COLORS: Record<
  GameButtonVariant,
  { bg: string; shadow: string; text: string }
> = {
  primary: {
    bg: 'var(--primary)',
    shadow: 'var(--primary-shadow)',
    text: 'var(--text)',
  },
  secondary: {
    bg: 'var(--secondary)',
    shadow: 'var(--secondary-shadow)',
    text: 'var(--text)',
  },
  success: {
    bg: 'var(--success)',
    shadow: 'var(--success-shadow)',
    text: 'var(--text)',
  },
  danger: {
    bg: 'var(--danger)',
    shadow: 'var(--danger-shadow)',
    text: 'var(--text)',
  },
};

const SIZE_CLASSES: Record<GameButtonSize, string> = {
  md: 'min-h-[48px] px-4 py-2 text-base gap-2',
  lg: 'min-h-[56px] px-6 py-2.5 text-xl gap-2.5',
  xl: 'min-h-[68px] px-8 py-3 text-2xl gap-3',
};

export const GameButton: React.FC<GameButtonProps> = ({
  variant = 'primary',
  size = 'md',
  styleVariant = 'sleek',
  icon,
  children,
  className = '',
  disabled,
  ...rest
}) => {
  const colors = VARIANT_COLORS[variant];
  const isChunky = styleVariant === 'chunky';
  const radiusClass = isChunky ? 'rounded-[18px]' : 'rounded-[12px]';
  const glossClass = isChunky
    ? 'bg-gradient-to-b from-white/40 via-white/10 to-transparent h-[46%]'
    : 'bg-white/18 h-[32%]';

  return (
    <button
      type="button"
      disabled={disabled}
      className={`group relative inline-flex items-center justify-center font-kit-display tracking-wide border-[3px] border-[var(--ink)] ${radiusClass} ${SIZE_CLASSES[size]} cursor-pointer select-none overflow-hidden transition-transform duration-100 active:translate-y-[4px] disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      style={{
        backgroundColor: colors.bg,
        color: colors.text,
        boxShadow: `0 6px 0 ${colors.shadow}, 0 9px 0 var(--ink)`,
        textShadow:
          '-1.5px -1.5px 0 var(--ink), 1.5px -1.5px 0 var(--ink), -1.5px 1.5px 0 var(--ink), 1.5px 1.5px 0 var(--ink), 0 3px 0 var(--ink)',
      }}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-1 top-0.5 rounded-t-[12px] ${glossClass}`}
      />
      {icon && <span className="relative z-10 shrink-0">{icon}</span>}
      <span className="relative z-10">{children}</span>
    </button>
  );
};
