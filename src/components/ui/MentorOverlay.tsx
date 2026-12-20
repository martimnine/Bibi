import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { Badge, StrokeText } from './kit';
import { FieldNoteQuillIcon } from './icons/FieldNotebookIcons';
import { paginateMentorText } from '../../game/mentorPagination';
import type { MentorMessage } from '../../types/game';

interface MentorOverlayProps {
  message: MentorMessage | null;
  enabled: boolean;
  onDismiss: () => void;
}

export const MentorOverlay: React.FC<MentorOverlayProps> = ({
  message,
  enabled,
  onDismiss,
}) => {
  const [pageIndex, setPageIndex] = useState(0);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const messageId = message?.id ?? null;
  const fullText = message?.text ?? '';
  const pages = useMemo(() => paginateMentorText(fullText), [fullText]);

  useEffect(() => {
    setPageIndex(0);
  }, [messageId, fullText]);

  const currentPageText = pages[pageIndex] ?? '';
  const hasMorePages = pageIndex < pages.length - 1;

  useEffect(() => {
    if (!messageId || !enabled || !currentPageText) return;
    const autoTimer = window.setTimeout(() => {
      if (pageIndex < pages.length - 1) {
        setPageIndex((p) => p + 1);
      } else {
        onDismissRef.current();
      }
    }, 4500);

    return () => window.clearTimeout(autoTimer);
  }, [messageId, currentPageText, pageIndex, pages.length, enabled]);

  const handleAdvanceOrDismiss = () => {
    if (hasMorePages) {
      setPageIndex((p) => p + 1);
      return;
    }
    onDismissRef.current();
  };

  const badgeTone =
    message?.expression === 'alert'
      ? 'primary'
      : message?.expression === 'excited'
        ? 'success'
        : 'secondary';

  return (
    <AnimatePresence>
      {message && enabled && (
        <motion.div
          key={message.id}
          initial={{ opacity: 0, y: -8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.97 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="pointer-events-auto w-full max-w-md mx-auto px-1"
          role="status"
          aria-live="polite"
          data-testid="mentor-panel"
        >
          <div
            className="rounded-[16px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] text-[var(--text)] px-2.5 py-1.5 flex items-center gap-2 font-kit-body"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-[10px] bg-[var(--panel)] border-2 border-[var(--ink)] shrink-0">
              <FieldNoteQuillIcon className="w-3.5 h-3.5 text-[var(--primary)]" />
            </span>
            <button
              type="button"
              onClick={handleAdvanceOrDismiss}
              aria-label={hasMorePages ? 'Avançar dica' : 'Fechar dica'}
              className="flex-1 min-w-0 text-left text-[11px] sm:text-xs leading-snug cursor-pointer py-0.5"
            >
              <span className="inline-flex items-center gap-1.5 mr-1.5 align-middle">
                <Badge tone={badgeTone} className="text-[9px] px-1.5 py-0">
                  DICA
                </Badge>
                <StrokeText className="text-[11px] sm:text-xs text-[var(--primary)]" strokeWidth={1.2}>
                  {message.title}
                </StrokeText>
              </span>
              <span className="text-[var(--text)]/90 font-semibold">
                {currentPageText}
              </span>
              {pages.length > 1 && (
                <span className="ml-1.5 font-mono-num text-[10px] font-bold text-[var(--secondary)]">
                  ({pageIndex + 1}/{pages.length})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onDismissRef.current()}
              aria-label="Fechar dica"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[10px] bg-[var(--panel)] border-2 border-[var(--ink)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
