import React from 'react';

export interface StrokeTextProps {
  as?: 'h1' | 'h2' | 'h3' | 'span' | 'p' | 'div';
  children: React.ReactNode;
  className?: string;
  strokeWidth?: number;
}

export const StrokeText: React.FC<StrokeTextProps> = ({
  as: Tag = 'span',
  children,
  className = '',
  strokeWidth = 2,
}) => {
  const shadow = [
    `-${strokeWidth}px -${strokeWidth}px 0 var(--ink)`,
    `${strokeWidth}px -${strokeWidth}px 0 var(--ink)`,
    `-${strokeWidth}px ${strokeWidth}px 0 var(--ink)`,
    `${strokeWidth}px ${strokeWidth}px 0 var(--ink)`,
    `0 ${strokeWidth + 2}px 0 var(--ink)`,
  ].join(', ');

  return (
    <Tag
      className={`font-kit-display text-[var(--text)] leading-none select-none ${className}`}
      style={{ textShadow: shadow }}
    >
      {children}
    </Tag>
  );
};
