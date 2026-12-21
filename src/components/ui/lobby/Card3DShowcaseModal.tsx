import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Layers, RotateCw, Sparkles, X } from 'lucide-react';
import {
  CARD_RARITY_RATES,
  getCardArchetype,
  getCardCharacterPullPercent,
  type CollectibleGuardianCard,
} from '../../../game/online/onlineArenaConfig';
import {
  STITCH_CARDS,
  getStitchCardByIdOrName,
} from '../../../game/online/stitchCardsData';
import { Badge, GameButton } from '../kit';
import { StitchCard3D } from './StitchCard3D';

export interface Card3DShowcaseModalProps {
  card: CollectibleGuardianCard | null;
  onClose: () => void;
}

export const Card3DShowcaseModal: React.FC<Card3DShowcaseModalProps> = ({
  card,
  onClose,
}) => {
  const [flipped, setFlipped] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!card) return;
    setFlipped(false);
    setExploded(false);
    const match =
      getStitchCardByIdOrName(card.characterId) ??
      getStitchCardByIdOrName(card.name);
    const idx = match ? STITCH_CARDS.findIndex((c) => c.id === match.id) : 0;
    setActiveIndex(idx >= 0 ? idx : 0);
  }, [card]);

  if (!card) return null;

  const meta = CARD_RARITY_RATES[card.rarity];
  const archetype = card.cardArchetype ?? getCardArchetype(card.characterId);
  const isHorda = archetype === 'horda';
  const isVigia = archetype === 'vigia_farol';
  const pullPct = getCardCharacterPullPercent(card.rarity);
  const activeStitchCard = STITCH_CARDS[activeIndex] ?? STITCH_CARDS[0];

  const stepCard = (delta: number) => {
    setFlipped(false);
    setActiveIndex((prev) => (prev + delta + STITCH_CARDS.length) % STITCH_CARDS.length);
  };

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-[70] flex flex-col items-center justify-center p-4 bg-black/85 backdrop-blur-sm select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Visualizador 3D da Cartinha ${activeStitchCard.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg flex items-center justify-between mb-3 gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge tone={isHorda ? 'danger' : isVigia ? 'primary' : 'success'}>
            <Sparkles className="w-3.5 h-3.5" />
            {activeStitchCard.name} · {activeStitchCard.sub} · {meta.label}
          </Badge>
          <span className="text-xs font-bold text-white/80">
            {activeIndex + 1}/{STITCH_CARDS.length} · Drop {meta.dropPercent}% ({pullPct}%)
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar Carta 3D"
          className="inline-flex items-center justify-center w-9 h-9 rounded-[10px] bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Palco 3D exato do protótipo Stitch com troca entre os 27 personagens */}
      <div className="relative flex items-center justify-center gap-3 sm:gap-5 py-3">
        <button
          type="button"
          onClick={() => stepCard(-1)}
          aria-label="Carta anterior"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer shrink-0 hover:scale-105 transition-transform"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <StitchCard3D
          card={activeStitchCard}
          rarity={card.rarity}
          size="lg"
          flipped={flipped}
          exploded={exploded}
          onToggleFlip={() => setFlipped((f) => !f)}
        />

        <button
          type="button"
          onClick={() => stepCard(1)}
          aria-label="Próxima carta"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer shrink-0 hover:scale-105 transition-transform"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Controles inferiores */}
      <div className="mt-4 flex items-center flex-wrap justify-center gap-2.5">
        <GameButton
          variant={exploded ? 'primary' : 'secondary'}
          size="md"
          icon={<Layers className="w-4 h-4" />}
          onClick={() => {
            setFlipped(false);
            setExploded((v) => !v);
          }}
        >
          {exploded ? 'Unir Carta' : 'Pilha 3D (Camadas)'}
        </GameButton>
        <GameButton
          variant="primary"
          size="md"
          icon={<RotateCw className="w-4 h-4" />}
          onClick={() => {
            setExploded(false);
            setFlipped((f) => !f);
          }}
        >
          {flipped ? 'Ver Frente' : 'Virar Carta (Verso)'}
        </GameButton>
        <GameButton variant="secondary" size="md" onClick={onClose}>
          Fechar
        </GameButton>
      </div>
      <p className="mt-1.5 text-[11px] text-white/65 text-center">
        Passe o mouse ou arraste o dedo para inclinar em 3D · Toque na carta para virar frente/verso.
      </p>
    </div>
  );
};
