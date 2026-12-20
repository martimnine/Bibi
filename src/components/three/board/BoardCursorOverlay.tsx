import React, { useEffect, useRef, useState } from 'react';
import type { BoardCursorMode } from '../../../game/rules';

export interface BoardTapPulse {
  id: number;
  x: number;
  y: number;
}

interface BoardCursorOverlayProps {
  viewportRef?: React.RefObject<HTMLDivElement | null>;
  enabled: boolean;
  mode: BoardCursorMode;
  onVisibilityChange?: (visible: boolean) => void;
}

const HOTSPOT_OFFSET_X = 5.6;
const HOTSPOT_OFFSET_Y = 4;
const CLICK_COMPRESS_MS = 120;
const TAP_PULSE_MS = 360;

export const BoardCursorOverlay: React.FC<BoardCursorOverlayProps> = ({
  viewportRef,
  enabled,
  mode,
  onVisibilityChange,
}) => {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [tapPulse, setTapPulse] = useState<BoardTapPulse | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const pulseSeqRef = useRef(0);
  const visibleRef = useRef(false);

  const setCursorVisibility = (next: boolean) => {
    if (visibleRef.current === next) return;
    visibleRef.current = next;
    setVisible(next);
    onVisibilityChange?.(next);
  };

  useEffect(() => {
    const isGlobal = !viewportRef;
    if (!enabled) {
      setCursorVisibility(false);
      setPressed(false);
      if (isGlobal && typeof document !== 'undefined') {
        document.documentElement.classList.remove('btd-global-custom-cursor');
      }
      return;
    }

    const container = viewportRef?.current ?? null;
    if (!isGlobal && !container) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        setCursorVisibility(false);
        if (isGlobal && typeof document !== 'undefined') {
          document.documentElement.classList.remove('btd-global-custom-cursor');
        }
        return;
      }
      let localX = e.clientX;
      let localY = e.clientY;
      if (container) {
        const target = e.target as HTMLElement | null;
        if (target && target.closest('button, a, [role="button"], input, select')) {
          setCursorVisibility(false);
          return;
        }
        const rect = container.getBoundingClientRect();
        localX = e.clientX - rect.left;
        localY = e.clientY - rect.top;
        if (localX < 0 || localY < 0 || localX > rect.width || localY > rect.height) {
          setCursorVisibility(false);
          return;
        }
      }
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${(localX - HOTSPOT_OFFSET_X).toFixed(1)}px, ${(localY - HOTSPOT_OFFSET_Y).toFixed(1)}px, 0)`;
      }
      if (isGlobal && typeof document !== 'undefined') {
        document.documentElement.classList.add('btd-global-custom-cursor');
      }
      setCursorVisibility(true);
    };

    const handlePointerLeave = () => {
      setCursorVisibility(false);
      setPressed(false);
      if (isGlobal && typeof document !== 'undefined') {
        document.documentElement.classList.remove('btd-global-custom-cursor');
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      let localX = e.clientX;
      let localY = e.clientY;
      if (container) {
        const target = e.target as HTMLElement | null;
        if (target && target.closest('button, a, [role="button"], input, select')) {
          return;
        }
        const rect = container.getBoundingClientRect();
        localX = e.clientX - rect.left;
        localY = e.clientY - rect.top;
      }

      setPressed(true);
      if (pressTimerRef.current !== null) {
        window.clearTimeout(pressTimerRef.current);
      }
      pressTimerRef.current = window.setTimeout(() => {
        setPressed(false);
        pressTimerRef.current = null;
      }, CLICK_COMPRESS_MS);

      pulseSeqRef.current += 1;
      setTapPulse({ id: pulseSeqRef.current, x: localX, y: localY });
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
      pulseTimerRef.current = window.setTimeout(() => {
        setTapPulse(null);
        pulseTimerRef.current = null;
      }, TAP_PULSE_MS);
    };

    const handlePointerUp = () => {
      setPressed(false);
    };

    const listenTarget: Window | HTMLDivElement = container ?? window;
    listenTarget.addEventListener('pointermove', handlePointerMove as EventListener, { passive: true });
    if (container) {
      container.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    } else {
      document.addEventListener('mouseleave', handlePointerLeave, { passive: true });
    }
    listenTarget.addEventListener('pointerdown', handlePointerDown as EventListener, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });

    return () => {
      listenTarget.removeEventListener('pointermove', handlePointerMove as EventListener);
      if (container) {
        container.removeEventListener('pointerleave', handlePointerLeave);
      } else {
        document.removeEventListener('mouseleave', handlePointerLeave);
      }
      listenTarget.removeEventListener('pointerdown', handlePointerDown as EventListener);
      window.removeEventListener('pointerup', handlePointerUp);
      if (isGlobal && typeof document !== 'undefined') {
        document.documentElement.classList.remove('btd-global-custom-cursor');
      }
      if (pressTimerRef.current !== null) window.clearTimeout(pressTimerRef.current);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    };
  }, [enabled, viewportRef]);

  if (!enabled) return null;

  const isValid = mode === 'valid';
  const isBlocked = mode === 'blocked';
  const bodyFill = isValid ? '#5B3A92' : isBlocked ? '#7A728A' : '#30204E';
  const pinFill = isValid ? '#E8A317' : isBlocked ? '#C4BECE' : '#F3E9D2';
  const strokeWidth = isBlocked ? 3.4 : 3.6;

  return (
    <>
      {tapPulse && (
        <div
          key={tapPulse.id}
          aria-hidden="true"
          className={`board-tap-pulse pointer-events-none ${viewportRef ? 'absolute z-30' : 'fixed z-[9998]'}`}
          style={{ left: tapPulse.x, top: tapPulse.y }}
        />
      )}

      <div
        ref={cursorRef}
        aria-hidden="true"
        data-cursor-state={mode}
        data-cursor-pressed={pressed ? 'true' : 'false'}
        className={`pointer-events-none ${viewportRef ? 'absolute z-40' : 'fixed z-[9999]'} top-0 left-0 will-change-transform`}
        style={{
          width: 32,
          height: 32,
          display: visible ? 'block' : 'none',
          opacity: isBlocked ? 0.88 : 1,
        }}
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 40 40"
          fill="none"
          style={{
            transformOrigin: '7px 5px',
            transform: pressed ? 'scale(0.84) rotate(-5deg)' : 'scale(1) rotate(0deg)',
            transition: 'transform 80ms ease-out',
          }}
        >
          <path
            d="M7 5L29 17.5L18.5 20.5L14.5 31L7 5Z"
            fill={bodyFill}
            stroke="#F3E9D2"
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <circle cx="14.2" cy="17.2" r={isValid ? 2.3 : isBlocked ? 2 : 2.2} fill={pinFill} />
          {mode === 'normal' && <circle cx="14.2" cy="17.2" r="0.9" fill="#E8A317" />}

          {isValid && (
            <g>
              <circle cx="28" cy="28" r="6.8" fill="#F3E9D2" stroke="#30204E" strokeWidth="2" />
              <path
                d="M28 24V32M24 28H32"
                stroke="#E8A317"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
            </g>
          )}

          {isBlocked && (
            <g>
              <circle cx="28" cy="28" r="6.5" fill="#EAE6DF" stroke="#7A728A" strokeWidth="2" />
              <path
                d="M24.8 31.2L31.2 24.8"
                stroke="#5E5370"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>
          )}
        </svg>
      </div>
    </>
  );
};
