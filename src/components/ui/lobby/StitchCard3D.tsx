import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CardRarity } from '../../../game/online/onlineArenaConfig';
import type { StitchCardDef } from '../../../game/online/stitchCardsData';

export interface StitchCard3DProps {
  card: StitchCardDef;
  rarity?: CardRarity;
  flipped?: boolean;
  exploded?: boolean;
  emissiveEnabled?: boolean;
  maxTilt?: number;
  size?: 'sm' | 'md' | 'lg';
  onToggleFlip?: () => void;
  className?: string;
}

const RARITY_HOLO_INTENSITY: Record<CardRarity, { aura: number; emissive: number; holo: number }> = {
  comum: { aura: 0.24, emissive: 0.55, holo: 0.42 },
  rara: { aura: 0.30, emissive: 0.72, holo: 0.62 },
  super_rara: { aura: 0.35, emissive: 0.85, holo: 0.75 },
  epica: { aura: 0.40, emissive: 0.92, holo: 0.84 },
  ultra_rara: { aura: 0.46, emissive: 1, holo: 0.92 },
  lendaria: { aura: 0.54, emissive: 1, holo: 1 },
};

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-[180px] h-[240px]',
  md: 'w-[240px] h-[320px] sm:w-[270px] sm:h-[360px]',
  lg: 'w-[260px] h-[346px] sm:w-[300px] sm:h-[400px]',
};

export const StitchCard3D: React.FC<StitchCard3DProps> = ({
  card,
  rarity = 'super_rara',
  flipped = false,
  exploded = false,
  emissiveEnabled = true,
  maxTilt = 18,
  size = 'lg',
  onToggleFlip,
  className = '',
}) => {
  const rarityIntensity = RARITY_HOLO_INTENSITY[rarity] ?? RARITY_HOLO_INTENSITY.super_rara;
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const flipTimerRef = useRef<number | null>(null);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50 });
  const [isResetting, setIsResetting] = useState(true);
  const [isFlipping, setIsFlipping] = useState(false);

  useEffect(() => {
    setIsFlipping(true);
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
    }
    flipTimerRef.current = window.setTimeout(() => {
      setIsFlipping(false);
      flipTimerRef.current = null;
    }, 720);
  }, [flipped]);

  useEffect(
    () => () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
    },
    [],
  );

  const applyPointerTilt = useCallback(
    (clientX: number, clientY: number) => {
      const el = wrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const ry = (nx - 0.5) * (maxTilt * 2);
      const rx = (0.5 - ny) * (maxTilt * 2);
      setIsResetting(false);
      setTilt({
        rx,
        ry,
        mx: Number((nx * 100).toFixed(1)),
        my: Number((ny * 100).toFixed(1)),
      });
    },
    [maxTilt],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      dragStartRef.current = { x: e.clientX, y: e.clientY, moved: false };
      if (e.pointerType === 'touch') {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore if unsupported
        }
        applyPointerTilt(e.clientX, e.clientY);
      }
    },
    [applyPointerTilt],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStartRef.current) {
        const dx = Math.abs(e.clientX - dragStartRef.current.x);
        const dy = Math.abs(e.clientY - dragStartRef.current.y);
        if (dx > 6 || dy > 6) {
          dragStartRef.current.moved = true;
        }
      }
      if (e.pointerType === 'touch' && !dragStartRef.current) return;
      applyPointerTilt(e.clientX, e.clientY);
    },
    [applyPointerTilt],
  );

  const handlePointerEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const wasTap = dragStartRef.current && !dragStartRef.current.moved;
      dragStartRef.current = null;
      if (e.pointerType === 'touch') {
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
        setIsResetting(true);
        setTilt((prev) => ({ ...prev, rx: 0, ry: 0 }));
      }
      if (wasTap && onToggleFlip && !exploded) {
        onToggleFlip();
      }
    },
    [exploded, onToggleFlip],
  );

  const handlePointerLeave = useCallback(() => {
    dragStartRef.current = null;
    setIsResetting(true);
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0 }));
  }, []);

  const baseFlip = flipped ? 180 : 0;
  const explodeAngle = exploded ? -18 : 0;
  const wrapperTransform = `rotateY(${baseFlip + tilt.ry + explodeAngle}deg) rotateX(${tilt.rx}deg)`;

  const wrapperTransition = isFlipping
    ? 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)'
    : isResetting
      ? 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)'
      : 'transform 0.12s ease-out';

  const layerTransition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';

  return (
    <div
      className={`relative flex items-center justify-center select-none touch-none cursor-grab active:cursor-grabbing ${className}`}
      style={{ perspective: '1200px' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerLeave}
      onPointerLeave={handlePointerLeave}
    >
      <div
        ref={wrapperRef}
        className={`relative ${SIZE_CLASSES[size]}`}
        style={
          {
            transformStyle: 'preserve-3d',
            transform: wrapperTransform,
            transition: wrapperTransition,
            willChange: 'transform',
            '--accent': card.accent,
            '--mx': `${tilt.mx}%`,
            '--my': `${tilt.my}%`,
            '--hx': `${tilt.mx}%`,
            '--hy': `${tilt.my}%`,
          } as React.CSSProperties
        }
      >
        {/* Z0 (layer-aura): Sombra e aura colorida usando --accent */}
        <div
          className="pointer-events-none"
          style={{
            position: 'absolute',
            inset: '-14px',
            borderRadius: '26px',
            background: 'radial-gradient(circle at 50% 50%, var(--accent), transparent 70%)',
            opacity: exploded ? 0.58 : rarityIntensity.aura,
            filter: 'blur(22px)',
            transform: exploded ? 'translateZ(-55px)' : 'translateZ(-24px)',
            transition: `${layerTransition}, opacity 0.3s`,
          }}
        />

        {/* Frente da Carta */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '18px',
            transformStyle: 'preserve-3d',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'translateZ(0px)',
          }}
        >
          {/* Z1 (layer-base): Imagem da carta com borda arredondada e sombra projetada */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '18px',
              overflow: 'hidden',
              boxShadow:
                '0 24px 48px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.14)',
              transform: 'translateZ(0px)',
              transition: layerTransition,
              background: '#0e1422',
            }}
          >
            <img
              src={card.img}
              alt={`Carta ${card.name} — Bibitopia TD`}
              draggable={false}
              className="w-full h-full object-cover block pointer-events-none"
            />
          </div>

          {/* Z2 (layer-emissive): Brilho emissivo reativo à posição do cursor/toque */}
          <div
            className="pointer-events-none"
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '18px',
              transform: exploded ? 'translateZ(45px)' : 'translateZ(14px)',
              transition: `${layerTransition}, opacity 0.3s`,
              background:
                'radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgba(45, 226, 230, 0.36) 0%, rgba(244, 201, 93, 0.12) 35%, transparent 70%)',
              backgroundColor: exploded ? 'rgba(45, 226, 230, 0.08)' : undefined,
              mixBlendMode: 'screen',
              border: '1.5px solid rgba(45, 226, 230, 0.45)',
              boxShadow: 'inset 0 0 24px rgba(45, 226, 230, 0.25)',
              opacity: emissiveEnabled ? rarityIntensity.emissive : 0,
            }}
          />

          {/* Z3 (layer-holo): Reflexo holográfico especular (--hx, --hy com color-dodge) */}
          <div
            className="pointer-events-none"
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '18px',
              transform: exploded ? 'translateZ(85px)' : 'translateZ(26px)',
              transition: `${layerTransition}, opacity 0.25s`,
              background:
                'linear-gradient(115deg, transparent 20%, rgba(255, 255, 255, 0.22) 42%, rgba(45, 226, 230, 0.25) 48%, rgba(244, 201, 93, 0.22) 54%, transparent 75%)',
              backgroundSize: '220% 220%',
              backgroundPosition: 'var(--hx, 50%) var(--hy, 50%)',
              mixBlendMode: 'color-dodge',
              opacity: emissiveEnabled ? rarityIntensity.holo : 0,
              border: exploded ? '1px dashed rgba(255,255,255,0.35)' : undefined,
            }}
          />

          {/* Z4 (layer-badge): Selo flutuante de categoria/PV no topo da carta */}
          <div
            className="pointer-events-none"
            style={{
              position: 'absolute',
              top: '-12px',
              right: '16px',
              transform: exploded ? 'translateZ(120px)' : 'translateZ(42px)',
              transition: layerTransition,
              background: 'linear-gradient(135deg, #1b2740, #0e1628)',
              border: '1.5px solid #f4c95d',
              color: '#f4c95d',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              padding: '5px 12px',
              borderRadius: '999px',
              boxShadow: '0 10px 20px rgba(0, 0, 0, 0.55)',
            }}
          >
            {card.badge}
          </div>
        </div>

        {/* Verso Elite (card-back): rotação rotateY(180deg) com o verso dourado do Farol */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '18px',
            transformStyle: 'preserve-3d',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg) translateZ(2px)',
            background: 'linear-gradient(160deg, #111b33 0%, #090e1c 100%)',
            border: '4px solid #c99a3b',
            boxShadow:
              '0 24px 48px rgba(0, 0, 0, 0.7), inset 0 0 32px rgba(244, 201, 93, 0.2)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            overflow: 'hidden',
          }}
        >
          <div
            className="pointer-events-none"
            style={{
              position: 'absolute',
              width: '240px',
              height: '240px',
              borderRadius: '50%',
              border: '1.5px dashed rgba(244, 201, 93, 0.35)',
            }}
          />
          <svg
            width="96"
            height="140"
            viewBox="0 0 96 140"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="goldTowerStitch"
                x1="0"
                y1="0"
                x2="96"
                y2="140"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#FFE79A" />
                <stop offset="50%" stopColor="#E5A93B" />
                <stop offset="100%" stopColor="#9A6818" />
              </linearGradient>
            </defs>
            <circle cx="48" cy="34" r="28" fill="#F4C95D" fillOpacity="0.18" />
            <path d="M48 8L56 22H40L48 8Z" fill="url(#goldTowerStitch)" />
            <rect
              x="37"
              y="22"
              width="22"
              height="18"
              rx="3"
              fill="#2DE2E6"
              fillOpacity="0.85"
              stroke="url(#goldTowerStitch)"
              strokeWidth="2.5"
            />
            <path
              d="M34 40H62L68 118H28L34 40Z"
              fill="url(#goldTowerStitch)"
              stroke="#FFE79A"
              strokeWidth="1.5"
            />
            <path
              d="M32 64H64M30 88H66"
              stroke="#111B33"
              strokeWidth="3"
              strokeOpacity="0.45"
            />
            <rect
              x="20"
              y="118"
              width="56"
              height="12"
              rx="4"
              fill="url(#goldTowerStitch)"
            />
          </svg>
          <div
            style={{
              fontSize: '18px',
              fontWeight: 700,
              color: '#f4c95d',
              letterSpacing: '0.12em',
              marginTop: '12px',
              textShadow: '0 2px 10px rgba(244, 201, 93, 0.35)',
            }}
          >
            BIBITOPIA TD
          </div>
          <div
            style={{
              fontSize: '10px',
              textTransform: 'uppercase',
              letterSpacing: '0.2em',
              color: '#9aa7c2',
              marginTop: '4px',
            }}
          >
            Edição Elite • Farol
          </div>
        </div>
      </div>
    </div>
  );
};
