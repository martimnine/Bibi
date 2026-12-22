import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw, Scissors, Sparkles, X } from 'lucide-react';
import type {
  StitchPackDef,
  StitchPackRevealCard,
} from '../../../game/online/stitchPacksData';
import { Badge, GameButton } from '../kit';

export interface PackOpening3DModalProps {
  pack: StitchPackDef | null;
  revealCards: StitchPackRevealCard[];
  onClose: () => void;
  onResetAnother?: () => void;
}

type PackOpenState = 'sealed' | 'opened' | 'summary';

interface SparkItem {
  id: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
}

export const PackOpening3DModal: React.FC<PackOpening3DModalProps> = ({
  pack,
  revealCards,
  onClose,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const packWrapperRef = useRef<HTMLDivElement | null>(null);
  const tearZoneRef = useRef<HTMLDivElement | null>(null);

  const physicsRef = useRef({
    targetRotY: 0,
    targetRotX: 0,
    curRotY: 0,
    curRotX: 0,
    velY: 0,
    velX: 0,
    hoverTiltY: 0,
    hoverTiltX: 0,
    isDraggingRotate: false,
    isDraggingTear: false,
    lastClientX: 0,
    lastClientY: 0,
    lastSparkTime: 0,
  });

  const [state, setState] = useState<PackOpenState>('sealed');
  const [packHidden, setPackHidden] = useState(false);
  const [isTorn, setIsTorn] = useState(false);
  const [isTearing, setIsTearing] = useState(false);
  const [tearPct, setTearPct] = useState(0);
  const [packSideLabel, setPackSideLabel] = useState<'Frente' | 'Verso'>('Frente');
  const [flashing, setFlashing] = useState(false);
  const [sparks, setSparks] = useState<SparkItem[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [dismissedCount, setDismissedCount] = useState(0);
  const [cardFlippedInReveal, setCardFlippedInReveal] = useState(false);
  const [activeCardTilt, setActiveCardTilt] = useState<{ rx: number; ry: number; hx: number; hy: number } | null>(null);

  const sparkIdRef = useRef(0);
  const cardDownXRef = useRef(0);

  const triggerFlash = useCallback(() => {
    setFlashing(false);
    window.requestAnimationFrame(() => setFlashing(true));
  }, []);

  const spawnSparks = useCallback((clientX: number, clientY: number, count = 3) => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const created: SparkItem[] = [];
    for (let i = 0; i < count; i++) {
      sparkIdRef.current += 1;
      const angle = (Math.random() - 0.5) * Math.PI * 1.4 - Math.PI * 0.5;
      const dist = 24 + Math.random() * 48;
      created.push({
        id: sparkIdRef.current,
        x,
        y,
        sx: Number((Math.cos(angle) * dist).toFixed(1)),
        sy: Number((Math.sin(angle) * dist).toFixed(1)),
      });
    }
    setSparks((prev) => [...prev.slice(-24), ...created]);
    const ids = new Set(created.map((s) => s.id));
    window.setTimeout(() => {
      setSparks((prev) => prev.filter((s) => !ids.has(s.id)));
    }, 560);
  }, []);

  // Reset when pack opens
  useEffect(() => {
    if (!pack) return;
    const p = physicsRef.current;
    p.targetRotX = 0;
    p.targetRotY = 0;
    p.curRotX = 0;
    p.curRotY = 0;
    p.velX = 0;
    p.velY = 0;
    p.hoverTiltX = 0;
    p.hoverTiltY = 0;
    p.isDraggingRotate = false;
    p.isDraggingTear = false;
    setState('sealed');
    setPackHidden(false);
    setIsTorn(false);
    setIsTearing(false);
    setTearPct(0);
    setPackSideLabel('Frente');
    setCurrentCardIndex(0);
    setDismissedCount(0);
    setCardFlippedInReveal(false);
    setActiveCardTilt(null);
  }, [pack]);

  // 60fps inertia & spring physics loop (exact prototype tickPhysics)
  useEffect(() => {
    if (!pack) return;
    let rafId = 0;
    const tick = () => {
      const p = physicsRef.current;
      const wrapper = packWrapperRef.current;
      if (state === 'sealed' && wrapper) {
        if (!p.isDraggingRotate) {
          p.targetRotY += p.velY;
          p.targetRotX = Math.max(-35, Math.min(35, p.targetRotX + p.velX));
          p.velY *= 0.92;
          p.velX *= 0.92;
          if (Math.abs(p.velY) < 0.01) p.velY = 0;
          if (Math.abs(p.velX) < 0.01) p.velX = 0;
        }
        const goalY = p.targetRotY + (p.isDraggingRotate ? 0 : p.hoverTiltY);
        const goalX = Math.max(
          -38,
          Math.min(38, p.targetRotX + (p.isDraggingRotate ? 0 : p.hoverTiltX)),
        );
        p.curRotY += (goalY - p.curRotY) * 0.16;
        p.curRotX += (goalX - p.curRotX) * 0.16;

        wrapper.style.transform = `rotateY(${p.curRotY.toFixed(2)}deg) rotateX(${p.curRotX.toFixed(2)}deg)`;

        const normY = ((p.curRotY % 360) + 360) % 360;
        const isBack = normY > 90 && normY < 270;
        setPackSideLabel(isBack ? 'Verso' : 'Frente');

        const hx = 50 + Math.sin((p.curRotY * Math.PI) / 180) * 42;
        const hy = 50 - (p.curRotX / 38) * 35;
        if (!p.isDraggingRotate && p.hoverTiltY === 0 && p.hoverTiltX === 0) {
          wrapper.style.setProperty('--hx', `${hx.toFixed(1)}%`);
          wrapper.style.setProperty('--hy', `${hy.toFixed(1)}%`);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [pack, state]);

  const openPackNow = useCallback(() => {
    if (state !== 'sealed') return;
    setState('opened');
    setIsTearing(false);
    const p = physicsRef.current;
    p.velX = 0;
    p.velY = 0;
    p.targetRotY = 0;
    p.targetRotX = 0;
    p.isDraggingTear = false;
    if (packWrapperRef.current) {
      packWrapperRef.current.style.transform = 'rotateY(0deg) rotateX(0deg)';
      const rect = packWrapperRef.current.getBoundingClientRect();
      spawnSparks(rect.left + rect.width * 0.5, rect.top + rect.height * 0.12, 14);
    }
    setTearPct(100);
    setIsTorn(true);
    triggerFlash();

    window.setTimeout(() => {
      setPackHidden(true);
    }, 460);
  }, [spawnSparks, state, triggerFlash]);

  const updateTearProgress = useCallback(
    (clientX: number) => {
      const zone = tearZoneRef.current;
      if (!zone) return;
      const rect = zone.getBoundingClientRect();
      const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      setTearPct(pct);

      const now = performance.now();
      if (now - physicsRef.current.lastSparkTime > 45 && pct > 5) {
        spawnSparks(rect.left + (rect.width * pct) / 100, rect.top + rect.height * 0.5, 2);
        physicsRef.current.lastSparkTime = now;
      }

      if (pct >= 75) {
        openPackNow();
      }
    },
    [openPackNow, spawnSparks],
  );

  const handleFlipPack = useCallback(() => {
    if (state !== 'sealed') return;
    const p = physicsRef.current;
    p.velX = 0;
    p.velY = 0;
    const normY = ((p.targetRotY % 360) + 360) % 360;
    p.targetRotY =
      normY > 90 && normY < 270
        ? Math.round(p.targetRotY / 360) * 360
        : Math.round(p.targetRotY / 360) * 360 + 180;
    p.targetRotX = 0;
  }, [state]);

  const advanceCard = useCallback(
    (clickedIdx: number) => {
      if (state !== 'opened' || clickedIdx !== currentCardIndex) return;
      const nextIdx = currentCardIndex + 1;
      setDismissedCount(nextIdx);
      setCardFlippedInReveal(false);
      setActiveCardTilt(null);
      if (nextIdx >= revealCards.length) {
        setState('summary');
      } else {
        setCurrentCardIndex(nextIdx);
        if (nextIdx === revealCards.length - 1) {
          triggerFlash();
        }
      }
    },
    [currentCardIndex, revealCards.length, state, triggerFlash],
  );

  if (!pack) return null;

  const activeCard = revealCards[currentCardIndex];
  const hitCard = revealCards[revealCards.length - 1] ?? pack.pool[pack.pool.length - 1];

  return (
    <div
      className="fixed inset-0 z-[75] flex flex-col items-center justify-center p-3 sm:p-5 bg-black/88 backdrop-blur-sm select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Abertura 3D ${pack.name}`}
      style={
        {
          '--accent': pack.accent,
          '--hit-accent': hitCard?.accent ?? '#f4c95d',
        } as React.CSSProperties
      }
      onClick={(e) => {
        if (e.target === e.currentTarget && state === 'summary') onClose();
      }}
    >
      <style>{`
        @keyframes btdFlashBurst {
          0% { opacity: 0.92; transform: scale(0.85); }
          100% { opacity: 0; transform: scale(1.38); }
        }
        @keyframes btdPulseHandle {
          0%, 100% { transform: translate(-50%, -50%) scale(1); }
          50% { transform: translate(-50%, -50%) scale(1.1); }
        }
        @keyframes btdSparkFly {
          0% { opacity: 1; transform: translate(0, 0) scale(1.2); }
          100% { opacity: 0; transform: translate(var(--sx), var(--sy)) scale(0.1); }
        }
      `}</style>

      {/* Top Header */}
      <div className="w-full max-w-3xl flex items-center justify-between mb-2.5 gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge tone="primary">
            <Sparkles className="w-3.5 h-3.5" />
            {pack.name}
          </Badge>
          <span className="text-xs font-bold text-white/80">
            {state === 'sealed'
              ? `Lado: ${packSideLabel} · Arraste 360° ou rasgue o topo`
              : state === 'opened'
                ? `Carta ${currentCardIndex + 1} / ${revealCards.length}`
                : 'Resumo do Pacote (5 Cartas)'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar Abertura de Pacote"
          className="inline-flex items-center justify-center w-9 h-9 rounded-[10px] bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* 3D Stage (exact prototype stage) */}
      <div
        ref={stageRef}
        className="relative w-full max-w-3xl h-[540px] sm:h-[600px] rounded-[20px] border border-white/10 flex items-center justify-center overflow-hidden touch-none cursor-grab active:cursor-grabbing"
        style={{
          perspective: '1200px',
          background: `radial-gradient(circle at 50% 45%, ${pack.accent}24 0%, rgba(10, 15, 28, 0.96) 72%)`,
        }}
        onPointerDown={(e) => {
          if (state !== 'sealed' || physicsRef.current.isDraggingTear) return;
          physicsRef.current.isDraggingRotate = true;
          physicsRef.current.lastClientX = e.clientX;
          physicsRef.current.lastClientY = e.clientY;
          physicsRef.current.velX = 0;
          physicsRef.current.velY = 0;
        }}
        onPointerUp={() => {
          physicsRef.current.isDraggingRotate = false;
        }}
        onPointerCancel={() => {
          physicsRef.current.isDraggingRotate = false;
        }}
        onPointerLeave={() => {
          physicsRef.current.isDraggingRotate = false;
          physicsRef.current.hoverTiltX = 0;
          physicsRef.current.hoverTiltY = 0;
          setActiveCardTilt(null);
        }}
        onPointerMove={(e) => {
          const stageEl = stageRef.current;
          if (!stageEl) return;
          const rect = stageEl.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width;
          const ny = (e.clientY - rect.top) / rect.height;
          const p = physicsRef.current;

          if (state === 'sealed' && !p.isDraggingTear) {
            if (p.isDraggingRotate) {
              const dx = e.clientX - p.lastClientX;
              const dy = e.clientY - p.lastClientY;
              p.lastClientX = e.clientX;
              p.lastClientY = e.clientY;
              p.targetRotY += dx * 0.72;
              p.targetRotX = Math.max(-35, Math.min(35, p.targetRotX - dy * 0.42));
              p.velY = dx * 0.32;
              p.velX = -dy * 0.16;
            } else {
              p.hoverTiltY = (nx - 0.5) * 20;
              p.hoverTiltX = (0.5 - ny) * 16;
            }
            if (packWrapperRef.current) {
              packWrapperRef.current.style.setProperty('--hx', `${(nx * 100).toFixed(1)}%`);
              packWrapperRef.current.style.setProperty('--hy', `${(ny * 100).toFixed(1)}%`);
            }
          }

          if (state === 'opened') {
            setActiveCardTilt({
              ry: (nx - 0.5) * 28,
              rx: (0.5 - ny) * 24,
              hx: Number((nx * 100).toFixed(1)),
              hy: Number((ny * 100).toFixed(1)),
            });
          }
        }}
      >
        {/* Subtle Grid */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        {/* Flash Impact */}
        <div
          className="absolute inset-0 pointer-events-none z-30"
          style={{
            background: `radial-gradient(circle at 50% 48%, rgba(255,255,255,0.85), ${pack.accent} 35%, transparent 70%)`,
            opacity: 0,
            animation: flashing ? 'btdFlashBurst 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards' : undefined,
          }}
        />

        {/* Sparks */}
        <div className="absolute inset-0 pointer-events-none z-28 overflow-hidden">
          {sparks.map((s) => (
            <div
              key={s.id}
              style={
                {
                  position: 'absolute',
                  left: `${s.x}px`,
                  top: `${s.y}px`,
                  width: '5px',
                  height: '5px',
                  borderRadius: '50%',
                  background: '#fff',
                  boxShadow: `0 0 10px #fff, 0 0 18px ${pack.accent}`,
                  animation: 'btdSparkFly 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                  '--sx': `${s.sx}px`,
                  '--sy': `${s.sy}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        {/* 3D DOUBLE-SIDED FOIL PACK (276x484 scaled cleanly on small viewports) */}
        {!packHidden && (
          <div
            ref={packWrapperRef}
            className="relative w-[240px] h-[420px] sm:w-[276px] sm:h-[484px] z-10"
            style={
              {
                transformStyle: 'preserve-3d',
                willChange: 'transform',
                opacity: isTorn ? 0 : 1,
                transition: 'opacity 0.4s ease',
                '--tear-progress': (tearPct / 100).toFixed(2),
              } as React.CSSProperties
            }
          >
            {/* Aura */}
            <div
              className="pointer-events-none"
              style={{
                position: 'absolute',
                inset: '-24px',
                borderRadius: '28px',
                background: `radial-gradient(circle at 50% 50%, ${pack.accent}, transparent 68%)`,
                opacity: isTearing ? 0.65 : 0.34,
                filter: 'blur(28px)',
                transform: isTearing ? 'translateZ(-30px) scale(1.08)' : 'translateZ(-30px)',
                transition: 'opacity 0.35s ease, transform 0.35s ease',
              }}
            />

            {/* Front Face */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'translateZ(4px)',
              }}
            >
              {/* Body below 11.2% */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '3px',
                  overflow: 'hidden',
                  clipPath: 'inset(11.2% 0 0 0 round 0 0 3px 3px)',
                  boxShadow: '0 26px 52px rgba(0, 0, 0, 0.72)',
                  transform: isTorn ? 'translateY(64px) scale(0.92)' : 'translateZ(0px)',
                  opacity: isTorn ? 0 : 1,
                  transition: 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease',
                }}
              >
                <img
                  src={pack.img}
                  alt={pack.name}
                  draggable={false}
                  className="w-full h-full object-cover block pointer-events-none"
                  style={{ transform: 'scaleX(1.17) scaleY(1.09)', transformOrigin: '50% 50%' }}
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.08) 16%, rgba(255,255,255,0.14) 48%, rgba(0,0,0,0.05) 82%, rgba(0,0,0,0.32) 100%)',
                    mixBlendMode: 'soft-light',
                  }}
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    transform: 'translateZ(10px)',
                    background: `linear-gradient(115deg, transparent 16%, rgba(255,255,255,0.24) 39%, ${pack.accent}66 48%, rgba(244,201,93,0.22) 56%, transparent 78%)`,
                    backgroundSize: '240% 240%',
                    backgroundPosition: 'var(--hx, 50%) var(--hy, 50%)',
                    mixBlendMode: 'screen',
                    opacity: 0.42,
                  }}
                />
              </div>

              {/* Top Crimp (0% -> 11.2%) */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '3px',
                  overflow: 'hidden',
                  clipPath: 'inset(0 0 88.8% 0 round 3px 3px 0 0)',
                  transformOrigin: 'right top',
                  transform: isTorn
                    ? 'translateZ(55px) translateY(-130px) translateX(48px) rotateZ(-26deg) rotateX(55deg)'
                    : `translateZ(5px) rotateZ(${(tearPct / 100) * -16}deg) rotateX(${(tearPct / 100) * 38}deg) translateY(${(tearPct / 100) * -20}px) translateX(${(tearPct / 100) * 6}px)`,
                  opacity: isTorn ? 0 : 1,
                  transition: isTorn ? 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease' : undefined,
                  pointerEvents: 'none',
                  zIndex: 8,
                }}
              >
                <img
                  src={pack.img}
                  alt=""
                  draggable={false}
                  className="w-full h-full object-cover block pointer-events-none"
                  style={{ transform: 'scaleX(1.17) scaleY(1.09)', transformOrigin: '50% 50%' }}
                />
              </div>

              {/* Tear Light Leak */}
              <div
                className="pointer-events-none"
                style={{
                  position: 'absolute',
                  top: '11.2%',
                  left: '-6%',
                  right: '-6%',
                  height: '16px',
                  transform: `translateY(-50%) translateZ(28px) scaleX(${(tearPct / 100).toFixed(2)})`,
                  transformOrigin: 'left center',
                  background: `radial-gradient(ellipse at center, #ffffff 10%, ${pack.accent} 55%, transparent 82%)`,
                  filter: 'blur(4px)',
                  opacity: 0.98,
                  zIndex: 15,
                }}
              />

              {/* Interactive Tear Zone */}
              {state === 'sealed' && (
                <div
                  ref={tearZoneRef}
                  className="cursor-ew-resize"
                  style={{
                    position: 'absolute',
                    top: '11.2%',
                    left: '8px',
                    right: '8px',
                    height: '38px',
                    transform: 'translateY(-50%) translateZ(44px)',
                    display: 'flex',
                    alignItems: 'center',
                    zIndex: 20,
                  }}
                  onPointerDown={(e) => {
                    if (state !== 'sealed') return;
                    e.stopPropagation();
                    physicsRef.current.isDraggingTear = true;
                    setIsTearing(true);
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // ignore
                    }
                    updateTearProgress(e.clientX);
                  }}
                  onPointerMove={(e) => {
                    if (!physicsRef.current.isDraggingTear || state !== 'sealed') return;
                    updateTearProgress(e.clientX);
                  }}
                  onPointerUp={() => {
                    if (!physicsRef.current.isDraggingTear) return;
                    physicsRef.current.isDraggingTear = false;
                    setIsTearing(false);
                    if (tearPct < 75 && state === 'sealed') {
                      setTearPct(0);
                    }
                  }}
                >
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '3px',
                      borderRadius: '999px',
                      background: 'linear-gradient(90deg, rgba(255,255,255,0.45), rgba(255,255,255,0.12))',
                      boxShadow: '0 0 8px rgba(255,255,255,0.22)',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: '-1px',
                        bottom: '-1px',
                        width: `${tearPct}%`,
                        borderRadius: '999px',
                        background: 'linear-gradient(90deg, #2de2e6, #ffffff, #f4c95d)',
                        boxShadow: `0 0 14px #ffffff, 0 0 22px ${pack.accent}`,
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        left: `${tearPct}%`,
                        top: '50%',
                        width: '28px',
                        height: '22px',
                        borderRadius: '999px',
                        background: 'linear-gradient(135deg, #ffffff, #f4c95d)',
                        color: '#0b101b',
                        fontSize: '11px',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: `0 4px 12px rgba(0,0,0,0.6), 0 0 14px ${pack.accent}`,
                        animation: 'btdPulseHandle 1.6s infinite ease-in-out',
                      }}
                    >
                      ✂
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Back Face (Verso realista do pacote foil) */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg) translateZ(4px)',
                borderRadius: '3px',
                overflow: 'hidden',
                background: 'linear-gradient(155deg, #161f33 0%, #0b101d 55%, #141c2e 100%)',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                boxShadow: '0 26px 52px rgba(0, 0, 0, 0.72)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '11.2%',
                  background:
                    'repeating-linear-gradient(90deg, rgba(255,255,255,0.24) 0px, rgba(255,255,255,0.24) 3px, rgba(0,0,0,0.32) 3px, rgba(0,0,0,0.32) 6px), linear-gradient(180deg, #64748b, #22293a)',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: '11.2%',
                  bottom: '11.2%',
                  left: '50%',
                  width: '24px',
                  transform: 'translateX(-50%)',
                  background: 'linear-gradient(90deg, rgba(0,0,0,0.48), rgba(255,255,255,0.16) 40%, rgba(0,0,0,0.52))',
                  borderLeft: '1px solid rgba(255,255,255,0.1)',
                  borderRight: '1px solid rgba(0,0,0,0.65)',
                }}
              />
              <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-5 text-center gap-3">
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center border-2 border-[#f4c95d]"
                  style={{
                    background: 'radial-gradient(circle, rgba(244,201,93,0.2), rgba(11,16,27,0.92))',
                    boxShadow: '0 10px 24px rgba(0,0,0,0.55)',
                  }}
                >
                  <Sparkles className="w-8 h-8 text-[#f4c95d]" />
                </div>
                <div className="text-base font-black tracking-wider text-[#f4c95d]">
                  BIBITOPIA TD
                </div>
                <div className="text-[10px] leading-relaxed text-[#9aa7c2] bg-black/45 border border-white/10 rounded-[10px] px-3 py-2 max-w-[215px]">
                  <p className="font-bold text-[#f4c95d] mb-1">Tabela de Probabilidades</p>
                  <p>{pack.oddsSummary}</p>
                </div>
                <div
                  className="w-28 h-6 rounded opacity-55"
                  style={{
                    background:
                      'repeating-linear-gradient(90deg, #e2e8f0 0px, #e2e8f0 2px, transparent 2px, transparent 4px, #e2e8f0 4px, #e2e8f0 5px, transparent 5px, transparent 8px)',
                  }}
                />
              </div>
              <div
                style={{
                  width: '100%',
                  height: '11.2%',
                  background:
                    'repeating-linear-gradient(90deg, rgba(255,255,255,0.24) 0px, rgba(255,255,255,0.24) 3px, rgba(0,0,0,0.32) 3px, rgba(0,0,0,0.32) 6px), linear-gradient(180deg, #64748b, #22293a)',
                  borderTop: '1px solid rgba(255, 255, 255, 0.2)',
                }}
              />
            </div>
          </div>
        )}

        {/* REVEAL STAGE: 5-CARD STACK */}
        {state === 'opened' && packHidden && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
            <div
              className="relative w-[240px] h-[320px] sm:w-[280px] sm:h-[374px] cursor-grab active:cursor-grabbing"
              style={{ perspective: '1200px' }}
            >
              <div
                className="pointer-events-none"
                style={{
                  position: 'absolute',
                  inset: '-16px',
                  borderRadius: '26px',
                  background: `radial-gradient(circle at 50% 50%, ${hitCard?.accent ?? '#f4c95d'}, transparent 70%)`,
                  opacity: currentCardIndex === revealCards.length - 1 ? 0.82 : 0.44,
                  filter: 'blur(24px)',
                  transition: 'opacity 0.35s ease',
                }}
              />
              {revealCards
                .map((c, i) => ({ c, i }))
                .reverse()
                .map(({ c, i }) => {
                  const isDismissed = i < dismissedCount;
                  const isCurrent = i === currentCardIndex;
                  const flipY = isCurrent && cardFlippedInReveal ? 180 : 0;
                  const tiltTransform =
                    isCurrent && activeCardTilt
                      ? `rotateY(${activeCardTilt.ry + flipY}deg) rotateX(${activeCardTilt.rx}deg)`
                      : isCurrent && cardFlippedInReveal
                        ? `rotateY(180deg)`
                        : `translateY(${i * 4}px) scale(${1 - i * 0.025})`;
                  return (
                    <div
                      key={`${c.id}-${i}`}
                      onPointerDown={(e) => {
                        cardDownXRef.current = e.clientX;
                      }}
                      onPointerUp={(e) => {
                        const dx = Math.abs(e.clientX - cardDownXRef.current);
                        if (dx > 18 || dx < 8) {
                          advanceCard(i);
                        }
                      }}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '16px',
                        transformStyle: 'preserve-3d',
                        transition: isDismissed
                          ? 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease'
                          : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.42s ease',
                        transform: isDismissed
                          ? 'translateX(300px) translateY(-55px) rotateZ(22deg) scale(0.84)'
                          : tiltTransform,
                        opacity: isDismissed ? 0 : 1,
                        pointerEvents: isDismissed ? 'none' : 'auto',
                        boxShadow: c.hit
                          ? `0 24px 52px rgba(0,0,0,0.72), 0 0 0 2px ${c.accent}`
                          : '0 22px 44px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.16)',
                        background: '#0e1422',
                      }}
                    >
                      {/* Frente */}
                      <div
                        className="absolute inset-0 rounded-[16px] overflow-hidden bg-[#0e1422]"
                        style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                      >
                        <img
                          src={c.img}
                          alt={c.name}
                          draggable={false}
                          className="w-full h-full object-contain block pointer-events-none"
                        />
                        {c.hit && (
                          <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background:
                                'linear-gradient(115deg, transparent 20%, rgba(255,255,255,0.28) 42%, rgba(45,226,230,0.28) 49%, rgba(244,201,93,0.26) 56%, transparent 78%)',
                              backgroundSize: '220% 220%',
                              backgroundPosition: `${activeCardTilt?.hx ?? 50}% ${activeCardTilt?.hy ?? 50}%`,
                              mixBlendMode: 'color-dodge',
                              opacity: 0.85,
                            }}
                          />
                        )}
                      </div>
                      {/* Verso Oficial/Supremo durante a revelação */}
                      <div
                        className="absolute inset-0 rounded-[16px] overflow-hidden bg-[#090e1c]"
                        style={{
                          transform: 'rotateY(180deg)',
                          backfaceVisibility: 'hidden',
                          WebkitBackfaceVisibility: 'hidden',
                        }}
                      >
                        <img
                          src={c.backImg}
                          alt={`Verso ${c.name}`}
                          draggable={false}
                          className="w-full h-full object-cover block pointer-events-none"
                        />
                      </div>
                      {c.hit && (
                        <div
                          className="pointer-events-none"
                          style={{
                            position: 'absolute',
                            top: '-12px',
                            right: '14px',
                            transform: 'translateZ(36px)',
                            background: 'linear-gradient(135deg, #1b2740, #0e1628)',
                            border: '1.5px solid #f4c95d',
                            color: '#f4c95d',
                            fontSize: '11px',
                            fontWeight: 700,
                            letterSpacing: '0.06em',
                            padding: '5px 12px',
                            borderRadius: '999px',
                            boxShadow: '0 8px 18px rgba(0,0,0,0.55)',
                          }}
                        >
                          {c.role}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>

            {activeCard && (
              <div className="mt-4 flex items-center gap-3 bg-[#0b101b]/85 border border-white/10 px-4 py-2 rounded-full text-xs font-semibold text-white">
                <span className="text-[#f4c95d] font-black">
                  {currentCardIndex + 1} / {revealCards.length}
                </span>
                <span>
                  {activeCard.hit
                    ? `${activeCard.name} — Incline em 3D e clique para finalizar`
                    : `${activeCard.name} (${activeCard.role}) — Clique para próxima`}
                </span>
              </div>
            )}
          </div>
        )}

        {/* SUMMARY STRIP (5 CARDS) */}
        {state === 'summary' && (
          <div className="relative z-20 flex flex-col items-center gap-4 w-full px-4 sm:px-6">
            <h3 className="text-lg font-black text-[#f4c95d] tracking-wide text-center">
              Cartas Obtidas no Pacote!
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3 w-full max-h-[380px] overflow-y-auto">
              {revealCards.map((c, idx) => {
                const isLast = idx === revealCards.length - 1;
                return (
                  <div
                    key={`${c.id}-${idx}`}
                    className={`rounded-[12px] p-1.5 text-center border ${
                      isLast
                        ? 'border-[#f4c95d] bg-[#f4c95d]/10 shadow-[0_0_20px_rgba(244,201,93,0.2)]'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <img
                      src={c.img}
                      alt={c.name}
                      className="w-full aspect-[2/3] object-contain bg-[#0e1422] rounded-[8px] block"
                    />
                    <span className="block text-[11px] font-bold text-white mt-1.5 truncate">
                      {c.name}
                    </span>
                    <small className="block text-[9.5px] text-[#9aa7c2] truncate">
                      {c.role}
                    </small>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="mt-3 flex items-center flex-wrap justify-center gap-2.5">
        {state === 'sealed' && (
          <>
            <GameButton
              variant="secondary"
              size="md"
              icon={<RotateCw className="w-4 h-4" />}
              onClick={handleFlipPack}
            >
              Virar Frente / Verso
            </GameButton>
            <GameButton
              variant="primary"
              size="md"
              icon={<Scissors className="w-4 h-4" />}
              onClick={openPackNow}
            >
              Rasgar Lacre Agora
            </GameButton>
          </>
        )}
        {state === 'opened' && (
          <GameButton
            variant="primary"
            size="md"
            icon={<RotateCw className="w-4 h-4" />}
            onClick={() => setCardFlippedInReveal((f) => !f)}
          >
            {cardFlippedInReveal ? 'Ver Frente' : 'Virar Carta (Verso)'}
          </GameButton>
        )}
        <GameButton variant="secondary" size="md" onClick={onClose}>
          {state === 'summary' ? 'Salvar & Fechar' : 'Fechar'}
        </GameButton>
      </div>
    </div>
  );
};
