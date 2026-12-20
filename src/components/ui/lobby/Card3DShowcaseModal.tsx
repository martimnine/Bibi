import React, { useEffect, useState } from 'react';
import { RotateCw, Sparkles, X } from 'lucide-react';
import { CreatureImage } from '../../../game/creatureArt';
import {
  CARD_RARITY_RATES,
  getCardCharacterPullPercent,
  type CardRarity,
  type CollectibleGuardianCard,
} from '../../../game/online/onlineArenaConfig';
import { Badge, GameButton, StrokeText } from '../kit';

export interface Card3DShowcaseModalProps {
  card: CollectibleGuardianCard | null;
  onClose: () => void;
}

const FarolEmblemSvg: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 22,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M16 3L21 8H11L16 3Z"
      fill={color}
      stroke="#140d08"
      strokeWidth="1.5"
    />
    <rect
      x="12"
      y="8"
      width="8"
      height="5"
      fill="#fef08a"
      stroke="#140d08"
      strokeWidth="1.4"
    />
    <path
      d="M11 13H21L23 27H9L11 13Z"
      fill={color}
      stroke="#140d08"
      strokeWidth="1.5"
    />
    <rect x="14" y="20" width="4" height="7" rx="2" fill="#140d08" />
  </svg>
);

const RaritySealBadge: React.FC<{ rarity: CardRarity }> = ({ rarity }) => {
  const meta = CARD_RARITY_RATES[rarity];
  if (rarity === 'comum') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#3a291a] bg-[#c8bfa8] text-[#2b1e12] text-[11px] font-black">
        ◆ Comum
      </span>
    );
  }
  if (rarity === 'rara') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#d99573] bg-[#394759] text-[#f0ebd8] text-[11px] font-black">
        ◆◆ Rara
      </span>
    );
  }
  if (rarity === 'super_rara') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#2dd4bf] bg-[#134e4a] text-[#99f6e4] text-[11px] font-black">
        ❖❖❖ Super Rara
      </span>
    );
  }
  if (rarity === 'epica') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#fbbf24] bg-[#161b36] text-[#fde68a] text-[11px] font-black">
        ⬡ Épica
      </span>
    );
  }
  if (rarity === 'ultra_rara') {
    return (
      <span
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#f0abfc] text-white text-[11px] font-black"
        style={{
          background: 'linear-gradient(90deg, #0d9488, #7e22ce, #db2777)',
        }}
      >
        ✦ Ultra Rara
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full border-2 border-[#fde047] text-[#fef9c3] text-[11px] font-black shadow"
      style={{
        background: 'linear-gradient(90deg, #92400e, #d97706, #b45309)',
        boxShadow: `0 0 12px ${meta.glowColor}`,
      }}
    >
      ☀ Lendária
    </span>
  );
};

export const Card3DShowcaseModal: React.FC<Card3DShowcaseModalProps> = ({
  card,
  onClose,
}) => {
  const [tilt, setTilt] = useState({ rx: -4, ry: 8 });
  const [sheen, setSheen] = useState({ x: 50, y: 35 });
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setFlipped(false);
    setTilt({ rx: -4, ry: 8 });
  }, [card?.cardId]);

  useEffect(() => {
    if (!card) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [card, onClose]);

  if (!card) return null;

  const meta = CARD_RARITY_RATES[card.rarity];
  const isLightParchment = card.rarity === 'comum';
  const pullPct = getCardCharacterPullPercent(card.rarity);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    const ry = (px - 0.5) * 34;
    const rx = -(py - 0.5) * 28;
    setTilt({ rx, ry });
    setSheen({ x: Math.round(px * 100), y: Math.round(py * 100) });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: -4, ry: 8 });
    setSheen({ x: 50, y: 35 });
  };

  const frontBackground =
    card.rarity === 'comum'
      ? 'linear-gradient(160deg, #6b4f32 0%, #523b24 100%)'
      : card.rarity === 'rara'
        ? 'linear-gradient(155deg, #b87352 0%, #7d4a34 50%, #48576b 100%)'
        : card.rarity === 'super_rara'
          ? 'linear-gradient(150deg, #c9a653 0%, #0f766e 55%, #134e4a 100%)'
          : card.rarity === 'epica'
            ? 'linear-gradient(155deg, #2b2f5a 0%, #161b36 65%, #3a2e16 100%)'
            : card.rarity === 'ultra_rara'
              ? 'linear-gradient(135deg, #2dd4bf 0%, #818cf8 34%, #e879f9 68%, #f472b6 100%)'
              : 'linear-gradient(160deg, #211811 0%, #3b2612 45%, #0f172a 100%)';

  const innerArtPanelBg =
    card.rarity === 'comum'
      ? 'radial-gradient(circle at 50% 35%, #f5ebd6 0%, #d8c39e 100%)'
      : card.rarity === 'rara'
        ? 'radial-gradient(circle at 50% 35%, #64748b 0%, #334155 100%)'
        : card.rarity === 'super_rara'
          ? 'radial-gradient(circle at 50% 35%, #2dd4bf44 0%, #115e59 100%)'
          : card.rarity === 'epica'
            ? 'radial-gradient(circle at 50% 35%, #6366f144 0%, #1e2547 100%)'
            : card.rarity === 'ultra_rara'
              ? 'radial-gradient(circle at 50% 30%, #67e8f966 0%, #4c1d95 55%, #1e1b4b 100%)'
              : 'radial-gradient(circle at 50% 30%, #fbbf2444 0%, #0f172a 75%)';

  const effectBoxBg =
    card.rarity === 'comum'
      ? '#efe2c7'
      : card.rarity === 'rara'
        ? '#334155'
        : card.rarity === 'super_rara'
          ? '#0f3d39'
          : card.rarity === 'epica'
            ? '#161b36'
            : card.rarity === 'ultra_rara'
              ? '#17153b'
              : '#0b132b';

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-[70] flex flex-col items-center justify-center p-4 bg-black/80 backdrop-blur-sm select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Visualizador 3D da Cartinha ${card.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Badge tone="primary">
            <Sparkles className="w-3.5 h-3.5" />
            Carta 3D · {meta.label}
          </Badge>
          <span className="text-xs font-bold text-white/80">
            Drop: {meta.dropPercent}% ({pullPct}% / guardião)
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar Carta 3D"
          className="inline-flex items-center justify-center w-9 h-9 rounded-[10px] bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* 3D Interactive Stage */}
      <div
        className="relative w-full max-w-[330px] aspect-[5/7] cursor-grab active:cursor-grabbing"
        style={{ perspective: '1200px' }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={() => setFlipped((f) => !f)}
      >
        <div
          className="relative w-full h-full transition-transform duration-300 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry + (flipped ? 180 : 0)}deg)`,
          }}
        >
          {/* FRONT FACE */}
          <div
            className="absolute inset-0 rounded-[22px] p-3 flex flex-col justify-between border-[5px] overflow-hidden"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              borderColor: meta.borderColor,
              background: frontBackground,
              boxShadow: `0 22px 45px rgba(0,0,0,0.65), 0 0 28px ${meta.glowColor}`,
              color: isLightParchment ? '#2b1e12' : '#f8fafc',
            }}
          >
            {/* Dynamic 3D Specular / Holo Sheen */}
            <div
              className="pointer-events-none absolute inset-0 opacity-45 mix-blend-screen"
              style={{
                background:
                  card.rarity === 'ultra_rara' || card.rarity === 'epica'
                    ? `radial-gradient(circle at ${sheen.x}% ${sheen.y}%, rgba(255,255,255,0.65) 0%, rgba(192,132,252,0.3) 28%, rgba(45,212,191,0.22) 52%, transparent 75%)`
                    : `radial-gradient(circle at ${sheen.x}% ${sheen.y}%, rgba(255,255,255,0.42) 0%, transparent 62%)`,
              }}
            />

            {/* Legendary Crown Arch */}
            {card.rarity === 'lendaria' && (
              <div className="relative z-10 -mt-1 mb-1 flex items-center justify-center">
                <div className="px-4 py-0.5 rounded-t-full border-2 border-[#fbbf24] bg-gradient-to-r from-[#78350f] via-[#f59e0b] to-[#78350f] text-[#fef9c3] text-[10px] font-black tracking-widest uppercase shadow">
                  ☀ Coroa do Farol ☀
                </div>
              </div>
            )}

            {/* Header Strip: Farol Emblem + Card Name */}
            <div
              className="relative z-10 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[12px] border-2"
              style={{
                borderColor: meta.borderColor,
                backgroundColor: isLightParchment ? '#efe2c7' : '#0f172a',
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-7 h-7 shrink-0 rounded-full border-2 flex items-center justify-center"
                  style={{
                    borderColor: meta.borderColor,
                    backgroundColor: isLightParchment ? '#dfd0b4' : '#1e293b',
                  }}
                >
                  <FarolEmblemSvg color={meta.accentColor} size={18} />
                </span>
                <StrokeText
                  as="h3"
                  strokeWidth={isLightParchment ? 0 : 1.5}
                  className="text-base font-black tracking-wide truncate"
                >
                  {card.name.toUpperCase()}
                </StrokeText>
              </div>
              <span className="text-[10px] font-black opacity-80 shrink-0">
                #{meta.tierNumber}
              </span>
            </div>

            {/* Art Panel */}
            <div
              className="relative z-10 my-2 flex-1 rounded-[14px] border-[3px] flex flex-col items-center justify-center overflow-hidden"
              style={{
                borderColor: meta.borderColor,
                background: innerArtPanelBg,
              }}
            >
              {/* Starry Night sparkles for Lendária / Super Rara */}
              {(card.rarity === 'lendaria' ||
                card.rarity === 'super_rara' ||
                card.rarity === 'ultra_rara') && (
                <div
                  className="pointer-events-none absolute inset-0 opacity-50"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, #fef08a 1.2px, transparent 1.2px)',
                    backgroundSize: '22px 22px',
                  }}
                />
              )}
              <div
                className="relative z-10 transition-transform duration-300"
                style={{
                  transform: `translateZ(26px) translate(${tilt.ry * 0.35}px, ${-tilt.rx * 0.35}px)`,
                }}
              >
                <CreatureImage
                  characterId={card.characterId}
                  name={card.name}
                  tipo="icone"
                  size={136}
                  className="w-32 h-32 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)]"
                />
              </div>
            </div>

            {/* ALC | RECARGA Bar */}
            <div
              className="relative z-10 -mt-3 mb-1.5 mx-2 px-3 py-1 rounded-[10px] border-2 flex items-center justify-between text-[11px] font-black tracking-wide"
              style={{
                borderColor: meta.borderColor,
                backgroundColor: isLightParchment ? '#c8bfa8' : '#1e293b',
              }}
            >
              <span>ALC: {card.range}</span>
              <span
                className="w-3.5 h-3.5 rotate-45 border"
                style={{
                  borderColor: meta.borderColor,
                  backgroundColor: meta.accentColor,
                }}
              />
              <span>RECARGA: {card.rechargeSec}s</span>
            </div>

            {/* Effect & Stats Box */}
            <div
              className="relative z-10 rounded-[12px] border-2 p-2.5 space-y-1.5 text-center"
              style={{
                borderColor: meta.borderColor,
                backgroundColor: effectBoxBg,
              }}
            >
              <p className="text-[11px] font-extrabold uppercase tracking-wider opacity-90">
                {card.roleLabel} · {card.faction}
              </p>
              <p className="text-xs leading-snug line-clamp-2 opacity-90">
                {card.effectText}
              </p>
              <div className="pt-1 border-t border-current/20 flex items-center justify-between text-xs font-black">
                <span>ATK {card.atk}</span>
                <RaritySealBadge rarity={card.rarity} />
                <span>DEF {card.def}</span>
              </div>
            </div>
          </div>

          {/* BACK FACE (Verso Completo do Farol) */}
          <div
            className="absolute inset-0 rounded-[22px] p-4 flex flex-col items-center justify-between border-[5px] overflow-hidden"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              borderColor: meta.borderColor,
              background:
                'radial-gradient(circle at 50% 45%, #1e2d5a 0%, #0f172a 100%)',
              boxShadow: `0 22px 45px rgba(0,0,0,0.65), 0 0 28px ${meta.glowColor}`,
            }}
          >
            <div className="w-full h-full rounded-[16px] border-[3px] border-[#c9a653] p-4 flex flex-col items-center justify-between relative">
              <span className="text-[10px] font-black tracking-[0.25em] uppercase text-[#e5c158]">
                Bibitopia · Duelo
              </span>
              <div className="w-32 h-32 rounded-full border-[4px] border-[#c9a653] bg-[#0f172a]/80 flex items-center justify-center shadow-inner">
                <FarolEmblemSvg color="#e5c158" size={76} />
              </div>
              <RaritySealBadge rarity={card.rarity} />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="mt-4 flex items-center gap-3">
        <GameButton
          variant="primary"
          size="md"
          icon={<RotateCw className="w-4 h-4" />}
          onClick={() => setFlipped((f) => !f)}
        >
          {flipped ? 'Ver Frente da Carta' : 'Virar Carta (Verso)'}
        </GameButton>
        <GameButton variant="secondary" size="md" onClick={onClose}>
          Fechar
        </GameButton>
      </div>
      <p className="mt-1.5 text-[11px] text-white/65">
        Mova o mouse/dedo sobre a carta para inclinar em 3D ou clique nela para virar.
      </p>
    </div>
  );
};
