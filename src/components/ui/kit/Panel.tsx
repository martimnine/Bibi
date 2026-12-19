import React from 'react';

export interface PanelProps {
  title?: React.ReactNode;
  headerColor?: string;
  children: React.ReactNode;
  className?: string;
}

export const Panel: React.FC<PanelProps> = ({
  title,
  headerColor = 'var(--panel-dark)',
  children,
  className = '',
}) => (
  <section
    className={`rounded-[20px] border-[3px] border-[var(--ink)] bg-[var(--panel)] text-[var(--text)] overflow-hidden ${className}`}
    style={{
      boxShadow: '0 8px 0 var(--ink)',
    }}
  >
    {title && (
      <header
        className="px-5 py-3 border-b-[3px] border-[var(--ink)] font-kit-display text-xl tracking-wide"
        style={{
          backgroundColor: headerColor,
          textShadow: '0 2px 0 var(--ink)',
        }}
      >
        {title}
      </header>
    )}
    <div className="p-4 sm:p-5 font-kit-body">{children}</div>
  </section>
);
