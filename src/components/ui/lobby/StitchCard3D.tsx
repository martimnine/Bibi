import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CardRarity } from '../../../game/online/onlineArenaConfig';
import {
  getStitchCardBackUrl,
  type StitchCardDef,
} from '../../../game/online/stitchCardsData';

export interface StitchCard3DProps {
  card: StitchCardDef;
  rarity?: CardRarity;
  flipNonce?: number;
  exploded?: boolean;
  emissiveEnabled?: boolean;
  maxTilt?: number;
  size?: 'sm' | 'md' | 'lg';
  allowFreeRotate?: boolean;
  onSideChange?: (side: 'Frente' | 'Verso') => void;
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

const TARGET_HEIGHT: Record<'sm' | 'md' | 'lg', number> = {
  sm: 230,
  md: 320,
  lg: 410,
};

export const StitchCard3D: React.FC<StitchCard3DProps> = ({
  card,
  rarity = 'super_rara',
  flipNonce = 0,
  exploded = false,
  emissiveEnabled = true,
  maxTilt = 18,
  size = 'lg',
  allowFreeRotate = true,
  onSideChange,
  onToggleFlip,
  className = '',
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const lastSideRef = useRef<'Frente' | 'Verso'>('Frente');
  const prevFlipNonceRef = useRef(flipNonce);
  const prevCardIdRef = useRef(card.id);

  const physicsRef = useRef({
    targetRotY: 0,
    targetRotX: 0,
    curRotY: 0,
    curRotX: 0,
    velY: 0,
    velX: 0,
    hoverTiltY: 0,
    hoverTiltX: 0,
    isDragging: false,
    movedDuringDrag: false,
    startX: 0,
    startY: 0,
    lastClientX: 0,
    lastClientY: 0,
    cursorPx: 50,
    cursorPy: 50,
  });

  const [aspectRatio, setAspectRatio] = useState(0.74);
  const rarityIntensity = RARITY_HOLO_INTENSITY[rarity] ?? RARITY_HOLO_INTENSITY.super_rara;
  const backUrl = getStitchCardBackUrl(card.badge);

  // Reset rotation when switching card
  useEffect(() => {
    if (prevCardIdRef.current !== card.id) {
      prevCardIdRef.current = card.id;
      const p = physicsRef.current;
      p.targetRotY = 0;
      p.targetRotX = 0;
      p.velX = 0;
      p.velY = 0;
      p.hoverTiltX = 0;
      p.hoverTiltY = 0;
    }
  }, [card.id]);

  // Smooth 180deg flip when external flip button is clicked
  useEffect(() => {
    if (prevFlipNonceRef.current !== flipNonce) {
      prevFlipNonceRef.current = flipNonce;
      const p = physicsRef.current;
      p.velX = 0;
      p.velY = 0;
      const normY = ((p.targetRotY % 360) + 360) % 360;
      const isBack = normY > 90 && normY < 270;
      p.targetRotY = isBack
        ? Math.round(p.targetRotY / 360) * 360
        : Math.round(p.targetRotY / 360) * 360 + 180;
      p.targetRotX = 0;
    }
  }, [flipNonce]);

  // 60fps smooth lerp & inertia loop
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const p = physicsRef.current;
      const wrapper = wrapperRef.current;
      if (wrapper) {
        if (!p.isDragging) {
          p.targetRotY += p.velY;
          p.targetRotX = Math.max(-40, Math.min(40, p.targetRotX + p.velX));
          p.velY *= 0.92;
          p.velX *= 0.92;
          if (Math.abs(p.velY) < 0.01) p.velY = 0;
          if (Math.abs(p.velX) < 0.01) p.velX = 0;
        }

        const explodeOffset = exploded ? -18 : 0;
        const goalY = p.targetRotY + explodeOffset + (p.isDragging ? 0 : p.hoverTiltY);
        const goalX = Math.max(
          -40,
          Math.min(40, p.targetRotX + (p.isDragging ? 0 : p.hoverTiltX)),
        );

        p.curRotY += (goalY - p.curRotY) * 0.16;
        p.curRotX += (goalX - p.curRotX) * 0.16;

        wrapper.style.transform = `rotateY(${p.curRotY.toFixed(2)}deg) rotateX(${p.curRotX.toFixed(2)}deg)`;

        // Sync holo & specular lighting with both cursor and 3D rotation angle
        const angleHx = 50 + Math.sin((p.curRotY * Math.PI) / 180) * 38;
        const angleHy = 50 - (p.curRotX / 40) * 32;
        const hx = (p.cursorPx * 0.65 + angleHx * 0.35).toFixed(1);
        const hy = (p.cursorPy * 0.65 + angleHy * 0.35).toFixed(1);
        wrapper.style.setProperty('--mx', `${p.cursorPx.toFixed(1)}%`);
        wrapper.style.setProperty('--my', `${p.cursorPy.toFixed(1)}%`);
        wrapper.style.setProperty('--hx', `${hx}%`);
        wrapper.style.setProperty('--hy', `${hy}%`);

        const normY = ((p.curRotY % 360) + 360) % 360;
        const side: 'Frente' | 'Verso' = normY > 90 && normY < 270 ? 'Verso' : 'Frente';
        if (side !== lastSideRef.current) {
          lastSideRef.current = side;
          onSideChange?.(side);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [exploded, onSideChange]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const p = physicsRef.current;
      p.isDragging = allowFreeRotate;
      p.movedDuringDrag = false;
      p.startX = e.clientX;
      p.startY = e.clientY;
      p.lastClientX = e.clientX;
      p.lastClientY = e.clientY;
      p.velX = 0;
      p.velY = 0;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    },
    [allowFreeRotate],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const stageEl = stageRef.current;
      if (!stageEl) return;
      const rect = stageEl.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const p = physicsRef.current;

      p.cursorPx = nx * 100;
      p.cursorPy = ny * 100;

      if (p.isDragging) {
        const dx = e.clientX - p.lastClientX;
        const dy = e.clientY - p.lastClientY;
        if (
          Math.abs(e.clientX - p.startX) > 6 ||
          Math.abs(e.clientY - p.startY) > 6
        ) {
          p.movedDuringDrag = true;
        }
        p.lastClientX = e.clientX;
        p.lastClientY = e.clientY;
        p.targetRotY += dx * 0.68;
        p.targetRotX = Math.max(-40, Math.min(40, p.targetRotX - dy * 0.42));
        p.velY = dx * 0.28;
        p.velX = -dy * 0.14;
      } else {
        p.hoverTiltY = (nx - 0.5) * (maxTilt * 1.4);
        p.hoverTiltX = (0.5 - ny) * (maxTilt * 1.2);
      }
    },
    [maxTilt],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const p = physicsRef.current;
      const wasTap = !p.movedDuringDrag;
      p.isDragging = false;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      if (wasTap && !exploded) {
        if (onToggleFlip) {
          onToggleFlip();
        } else {
          const normY = ((p.targetRotY % 360) + 360) % 360;
          const isBack = normY > 90 && normY < 270;
          p.targetRotY = isBack
            ? Math.round(p.targetRotY / 360) * 360
            : Math.round(p.targetRotY / 360) * 360 + 180;
          p.targetRotX = 0;
        }
      }
    },
    [exploded, onToggleFlip],
  );

  const handlePointerLeave = useCallback(() => {
    const p = physicsRef.current;
    p.isDragging = false;
    p.hoverTiltX = 0;
    p.hoverTiltY = 0;
  }, []);

  const targetH = TARGET_HEIGHT[size];
  const targetW = Math.round(targetH * aspectRatio);
  const layerTransition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';

  return (
    <div
      ref={stageRef}
      className={`relative flex items-center justify-center select-none touch-none cursor-grab active:cursor-grabbing ${className}`}
      style={{ perspective: '1200px' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerLeave}
      onPointerLeave={handlePointerLeave}
    >
      <div
        ref={wrapperRef}
        style={
          {
            position: 'relative',
            width: `${targetW}px`,
            height: `${targetH}px`,
            maxWidth: '76vw',
            transformStyle: 'preserve-3d',
            willChange: 'transform',
            '--accent': card.accent,
            '--mx': '50%',
            '--my': '50%',
            '--hx': '50%',
            '--hy': '50%',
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
          {/* Z1 (layer-base): Imagem da carta com proporção natural (3:4 ou 2:3) */}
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
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                  const ratio = img.naturalWidth / img.naturalHeight;
                  setAspectRatio(Math.max(0.6, Math.min(0.82, ratio)));
                }
              }}
              className="w-full h-full object-contain block pointer-events-none"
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
              right: '14px',
              transform: exploded ? 'translateZ(120px)' : 'translateZ(42px)',
              transition: layerTransition,
              background: 'linear-gradient(135deg, #1b2740, #0e1628)',
              border: '1.5px solid #f4c95d',
              color: '#f4c95d',
              fontSize: '10.5px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              padding: '4px 11px',
              borderRadius: '999px',
              boxShadow: '0 10px 20px rgba(0, 0, 0, 0.55)',
            }}
          >
            {card.badge}
          </div>
        </div>

        {/* Verso Oficial / Supremo Dinâmico */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '18px',
            overflow: 'hidden',
            transformStyle: 'preserve-3d',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg) translateZ(2px)',
            boxShadow: '0 24px 48px rgba(0, 0, 0, 0.7)',
            background: '#090e1c',
          }}
        >
          <img
            src={backUrl}
            alt={`Verso ${card.name}`}
            draggable={false}
            className="w-full h-full object-cover block pointer-events-none"
          />
        </div>
      </div>
    </div>
  );
};
