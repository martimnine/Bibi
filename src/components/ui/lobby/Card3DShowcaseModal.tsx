import React, { useEffect, useMemo, useState } from 'react';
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
  type StitchCardRarityTier,
} from '../../../game/online/stitchCardsData';
import { Badge, GameButton } from '../kit';
import { StitchCard3D } from './StitchCard3D';

export interface Card3DShowcaseModalProps {
  card: CollectibleGuardianCard | null;
  onClose: () => void;
}

type CategoryFilter = 'all' | 'ally' | 'enemy' | 'expansion';
type RarityFilter = 'all' | StitchCardRarityTier;

const EXPANSION_CHARS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'bruce', label: 'Bruce' },
  { id: 'kiba', label: 'Kiba' },
  { id: 'ferro_duro', label: 'Ferro Duro' },
  { id: 'arqueiro', label: 'Arqueiro' },
  { id: 'lastril', label: 'Lastril' },
  { id: 'vigor', label: 'Vígor' },
  { id: 'lamparim', label: 'Lamparim' },
];

const RARITY_TABS: Array<{ id: RarityFilter; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'base', label: '◆ Base' },
  { id: 'ex', label: '◆◆◆◆ EX' },
  { id: 'full_art', label: '★ Full Art' },
  { id: 'crown', label: '♛ Dourada' },
];

export const Card3DShowcaseModal: React.FC<Card3DShowcaseModalProps> = ({
  card,
  onClose,
}) => {
  const [flipNonce, setFlipNonce] = useState(0);
  const [activeSide, setActiveSide] = useState<'Frente' | 'Verso'>('Frente');
  const [exploded, setExploded] = useState(false);
  const [emissiveEnabled, setEmissiveEnabled] = useState(true);
  const [maxTilt, setMaxTilt] = useState(18);
  const [catFilter, setCatFilter] = useState<CategoryFilter>('all');
  const [charFilter, setCharFilter] = useState<string>('all');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [activeCardId, setActiveCardId] = useState<string>(STITCH_CARDS[0].id);

  useEffect(() => {
    if (!card) return;
    setExploded(false);
    setActiveSide('Frente');
    setCatFilter('all');
    setCharFilter('all');
    setRarityFilter('all');
    const match =
      getStitchCardByIdOrName(card.characterId) ??
      getStitchCardByIdOrName(card.name);
    if (match) {
      setActiveCardId(match.id);
    }
  }, [card]);

  const filteredCards = useMemo(() => {
    return STITCH_CARDS.filter((c) => {
      if (catFilter === 'ally' && c.group !== 'ally') return false;
      if (catFilter === 'enemy' && c.group !== 'enemy') return false;
      if (catFilter === 'expansion' && c.collection !== 'expansion') return false;
      if (charFilter !== 'all' && c.char !== charFilter) return false;
      if (rarityFilter !== 'all' && c.rarityTier !== rarityFilter) return false;
      return true;
    });
  }, [catFilter, charFilter, rarityFilter]);

  useEffect(() => {
    if (filteredCards.length === 0) return;
    if (!filteredCards.some((c) => c.id === activeCardId)) {
      setActiveCardId(filteredCards[0].id);
    }
  }, [filteredCards, activeCardId]);

  if (!card) return null;

  const list = filteredCards.length > 0 ? filteredCards : STITCH_CARDS;
  const activeIndex = Math.max(
    0,
    list.findIndex((c) => c.id === activeCardId),
  );
  const activeStitchCard = list[activeIndex] ?? STITCH_CARDS[0];

  const meta = CARD_RARITY_RATES[card.rarity];
  const archetype = card.cardArchetype ?? getCardArchetype(card.characterId);
  const isHorda = archetype === 'horda';
  const isVigia = archetype === 'vigia_farol';
  const pullPct = getCardCharacterPullPercent(card.rarity);

  const stepCard = (delta: number) => {
    setActiveSide('Frente');
    const nextIdx = (activeIndex + delta + list.length) % list.length;
    setActiveCardId(list[nextIdx].id);
  };

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-[70] flex flex-col items-center justify-center p-3 sm:p-4 bg-black/88 backdrop-blur-sm select-none overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Visualizador 3D da Cartinha ${activeStitchCard.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top Bar */}
      <div className="w-full max-w-2xl flex items-center justify-between mb-2 gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge tone={isHorda ? 'danger' : isVigia ? 'primary' : 'success'}>
            <Sparkles className="w-3.5 h-3.5" />
            {activeStitchCard.name} · {activeStitchCard.sub}
          </Badge>
          <span className="text-xs font-bold text-white/80">
            {activeIndex + 1}/{list.length} · Lado: {activeSide} · Drop {meta.dropPercent}% ({pullPct}%)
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

      {/* Category & Expansion Filters */}
      <div className="w-full max-w-2xl flex flex-col gap-1.5 mb-2">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {(
            [
              { id: 'all', label: `Todos (${STITCH_CARDS.length})` },
              { id: 'ally', label: 'Aliados' },
              { id: 'enemy', label: 'Inimigos' },
              { id: 'expansion', label: 'Expansão (24)' },
            ] as Array<{ id: CategoryFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setCatFilter(tab.id);
                if (tab.id !== 'expansion') setCharFilter('all');
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-colors ${
                catFilter === tab.id
                  ? 'bg-[#2de2e6] text-[#0b101b] border-[#2de2e6]'
                  : 'bg-white/5 text-white/75 border-white/15 hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1">
          {EXPANSION_CHARS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setCharFilter(ch.id)}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer transition-colors ${
                charFilter === ch.id
                  ? 'bg-[#f4c95d] text-[#0b101b] border-[#f4c95d]'
                  : 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10'
              }`}
            >
              {ch.label}
            </button>
          ))}
          <span className="text-white/25 px-1">|</span>
          {RARITY_TABS.map((rt) => (
            <button
              key={rt.id}
              type="button"
              onClick={() => setRarityFilter(rt.id)}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer transition-colors ${
                rarityFilter === rt.id
                  ? 'bg-[#c084fc] text-[#0b101b] border-[#c084fc]'
                  : 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10'
              }`}
            >
              {rt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Palco 3D 60fps */}
      <div className="relative flex items-center justify-center gap-2 sm:gap-5 py-2">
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
          flipNonce={flipNonce}
          exploded={exploded}
          emissiveEnabled={emissiveEnabled}
          maxTilt={maxTilt}
          size="lg"
          onSideChange={setActiveSide}
          onToggleFlip={() => {
            setExploded(false);
            setFlipNonce((n) => n + 1);
          }}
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

      {/* Controles inferiores + Slider de Inclinação (8°-28°) + Toggle Brilho */}
      <div className="mt-3 flex flex-col items-center gap-2.5 w-full max-w-xl">
        <div className="flex items-center flex-wrap justify-center gap-2">
          <GameButton
            variant={exploded ? 'primary' : 'secondary'}
            size="md"
            icon={<Layers className="w-4 h-4" />}
            onClick={() => setExploded((v) => !v)}
          >
            {exploded ? 'Unir Carta' : 'Pilha 3D (Camadas)'}
          </GameButton>
          <GameButton
            variant="primary"
            size="md"
            icon={<RotateCw className="w-4 h-4" />}
            onClick={() => {
              setExploded(false);
              setFlipNonce((n) => n + 1);
            }}
          >
            Virar Carta ({activeSide})
          </GameButton>
          <GameButton
            variant={emissiveEnabled ? 'primary' : 'secondary'}
            size="md"
            onClick={() => setEmissiveEnabled((v) => !v)}
          >
            Brilho Holo: {emissiveEnabled ? 'On' : 'Off'}
          </GameButton>
          <GameButton variant="secondary" size="md" onClick={onClose}>
            Fechar
          </GameButton>
        </div>

        <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 text-xs text-white/85">
          <span className="font-bold">Inclinação:</span>
          <input
            type="range"
            min={8}
            max={28}
            value={maxTilt}
            onChange={(e) => setMaxTilt(Number(e.target.value))}
            aria-label="Intensidade da inclinação 3D"
            className="w-28 sm:w-36 accent-[#2de2e6] cursor-pointer"
          />
          <span className="font-mono font-bold text-[#2de2e6] w-7 text-right">
            {maxTilt}°
          </span>
        </div>

        <p className="text-[11px] text-white/60 text-center">
          Arraste livremente 360° com inércia · Passe o ponteiro para inclinar · Toque para virar frente/verso.
        </p>
      </div>
    </div>
  );
};
