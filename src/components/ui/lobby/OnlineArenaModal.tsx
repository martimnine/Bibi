import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  CloudRain,
  Copy,
  Flame,
  Layers,
  Play,
  Shield,
  Sparkles,
  Star,
  Swords,
  Trash2,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { CreatureImage } from '../../../game/creatureArt';
import { STARTER_CHARACTER_IDS } from '../../../game/constants';
import { getStitchCardByIdOrName } from '../../../game/online/stitchCardsData';
import {
  STITCH_PACKS,
  buildPulledRevealCards,
  type StitchPackDef,
  type StitchPackRevealCard,
} from '../../../game/online/stitchPacksData';
import { PackOpening3DModal } from './PackOpening3DModal';
import { StitchCard3D } from './StitchCard3D';
import {
  ARENA_WEATHER_OPTIONS,
  CARD_RARITY_ORDER,
  CARD_RARITY_RATES,
  TFT_MAX_BOARD_UNITS,
  buildAllAlbumCards,
  computeTftBoardSynergies,
  getCardArchetype,
  getCardCharacterPullPercent,
  getRecommendedRowForClass,
  getTftStarUpgradeCost,
  getWeatherFlipCost,
  loadCollectedCards,
  makeTftSlotId,
  openCardPack,
  saveCollectedCards,
  type ArenaWeatherId,
  type CardRarity,
  type CollectibleGuardianCard,
  type TftBoardUnit,
  type TftRow,
} from '../../../game/online/onlineArenaConfig';
import { useOnlineArena } from '../../../game/online/useOnlineArena';
import { getCharacterDef } from '../../../game/rules/progressionRules';
import { getWeatherInfo } from '../../../game/rules/weatherRules';
import type { OwnedUnit } from '../../../types/game';
import { Badge, BarFill, GameButton, Panel, StrokeText } from '../kit';
import { Card3DShowcaseModal } from './Card3DShowcaseModal';

export interface OnlineArenaModalProps {
  open: boolean;
  captureCharges: number;
  ownedUnits: readonly OwnedUnit[];
  teamUnitIds?: readonly string[];
  centelhas?: number;
  onSpendCentelhas?: (amount: number) => boolean;
  onClose: () => void;
}

const WEATHER_TONE: Record<
  ArenaWeatherId,
  'primary' | 'secondary' | 'success' | 'danger' | 'dark'
> = {
  clear: 'dark',
  rain: 'secondary',
  snow: 'primary',
  sandstorm: 'danger',
  mist: 'success',
};

const SLOT_INDICES: readonly (0 | 1 | 2)[] = [0, 1, 2];

function formatStars(starLevel: 1 | 2 | 3): string {
  return '★'.repeat(starLevel);
}

export const OnlineArenaModal: React.FC<OnlineArenaModalProps> = ({
  open,
  captureCharges,
  ownedUnits,
  teamUnitIds = [],
  centelhas = 0,
  onSpendCentelhas,
  onClose,
}) => {
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedRosterUnit, setSelectedRosterUnit] = useState<{
    characterId: string;
    instanceId: string;
  } | null>(null);
  const [selectedBoardSlotId, setSelectedBoardSlotId] = useState<string | null>(null);
  const [collectedCards, setCollectedCards] = useState<CollectibleGuardianCard[]>(
    () => loadCollectedCards(),
  );
  const [lastPulledCard, setLastPulledCard] =
    useState<CollectibleGuardianCard | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [cardFlipNonce, setCardFlipNonce] = useState(0);
  const [packFeedback, setPackFeedback] = useState<string | null>(null);
  const [showcase3DCard, setShowcase3DCard] =
    useState<CollectibleGuardianCard | null>(null);
  const [packOpeningSession, setPackOpeningSession] = useState<{
    pack: StitchPackDef;
    revealCards: StitchPackRevealCard[];
  } | null>(null);
  const [cardShelfMode, setCardShelfMode] = useState<'album' | 'collection'>(
    'album',
  );
  const albumCards = useMemo(() => buildAllAlbumCards(), []);

  const arena = useOnlineArena({
    captureCharges,
    ownedUnits,
    teamUnitIds,
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!copiedCode) return;
    const timer = window.setTimeout(() => setCopiedCode(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copiedCode]);

  const orderedRoster = useMemo<OwnedUnit[]>(() => {
    if (ownedUnits.length > 0) {
      const byId = new Map(ownedUnits.map((u) => [u.instanceId, u]));
      const list: OwnedUnit[] = [];
      for (const id of teamUnitIds) {
        const found = byId.get(id);
        if (found) list.push(found);
      }
      for (const u of ownedUnits) {
        if (!list.some((item) => item.instanceId === u.instanceId)) {
          list.push(u);
        }
      }
      return list;
    }
    return STARTER_CHARACTER_IDS.slice(0, 4).map((charId, idx) => ({
      instanceId: `starter-${charId}-${idx}`,
      characterId: charId,
      starLevel: 1,
      xp: 0,
      xpToNext: 100,
    }));
  }, [ownedUnits, teamUnitIds]);

  const selfSynergies = useMemo(
    () => computeTftBoardSynergies(arena.state.self.board),
    [arena.state.self.board],
  );

  const selectedPreviewCard = useMemo(
    () =>
      collectedCards.find((c) => c.cardId === selectedCardId) ??
      lastPulledCard ??
      collectedCards[0] ??
      null,
    [collectedCards, lastPulledCard, selectedCardId],
  );

  if (!open) return null;

  const handleBuyStitchPack = (pack: StitchPackDef) => {
    if (onSpendCentelhas) {
      const paid = onSpendCentelhas(pack.costCentelhas);
      if (!paid) {
        setPackFeedback(
          `Centelhas insuficientes (${centelhas}/${pack.costCentelhas}). Vença fases da campanha para ganhar mais!`,
        );
        return;
      }
    }
    const pulledList = openCardPack('farol');
    const nextCards = [...pulledList, ...collectedCards].slice(0, 90);
    setCollectedCards(nextCards);
    saveCollectedCards(nextCards);
    const best = [...pulledList].sort(
      (a, b) =>
        CARD_RARITY_RATES[b.rarity].tierNumber -
        CARD_RARITY_RATES[a.rarity].tierNumber,
    )[0];
    if (best) {
      setLastPulledCard(best);
      setSelectedCardId(best.cardId);
    }
    setCardFlipped(false);
    setPackFeedback(
      `${pack.name} aberto! +${pulledList.length} cartinha(s) adicionada(s) à coleção.`,
    );
    setPackOpeningSession({
      pack,
      revealCards: buildPulledRevealCards(pack, pulledList),
    });
  };

  const renderRaritySeals = (rarity: CardRarity) => {
    const meta = CARD_RARITY_RATES[rarity];
    if (rarity === 'comum') {
      return <span style={{ color: meta.accentColor }}>◆</span>;
    }
    if (rarity === 'rara') {
      return <span style={{ color: meta.accentColor }}>◆◆</span>;
    }
    if (rarity === 'super_rara') {
      return <span style={{ color: meta.accentColor }}>❖❖❖</span>;
    }
    if (rarity === 'epica') {
      return <span style={{ color: meta.accentColor }}>⬡ ÉPICA</span>;
    }
    if (rarity === 'ultra_rara') {
      return <span style={{ color: meta.accentColor }}>✦ PRISMÁTICA</span>;
    }
    return <span style={{ color: meta.accentColor }}>☀ LENDÁRIA</span>;
  };

  const { state } = arena;
  const weatherInfo = getWeatherInfo(state.weather);
  const weatherFlipCost = getWeatherFlipCost(state.weatherFlipCount);
  const isPrep = state.status === 'active' && state.phase === 'prep';

  const isInMatch =
    state.status === 'active' ||
    state.status === 'victory' ||
    state.status === 'defeat' ||
    state.status === 'draw';

  const handleCopyCode = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(state.roomCode).catch(() => {});
    }
    setCopiedCode(true);
  };

  const handleSelfSlotClick = (row: TftRow, slotIndex: 0 | 1 | 2) => {
    if (!isPrep) return;
    const slotId = makeTftSlotId(row, slotIndex);
    const occupant = state.self.board.find((u) => u.slotId === slotId);

    if (selectedRosterUnit) {
      arena.deployUnit(
        selectedRosterUnit.characterId,
        row,
        slotIndex,
        selectedRosterUnit.instanceId,
      );
      setSelectedRosterUnit(null);
      setSelectedBoardSlotId(null);
      return;
    }

    if (selectedBoardSlotId) {
      if (selectedBoardSlotId === slotId) {
        setSelectedBoardSlotId(null);
        return;
      }
      arena.moveOrSwapUnit(selectedBoardSlotId, row, slotIndex);
      setSelectedBoardSlotId(null);
      return;
    }

    if (occupant) {
      setSelectedBoardSlotId(slotId);
    }
  };

  const handleQuickDeployRosterUnit = (unit: OwnedUnit) => {
    if (!isPrep) return;
    const alreadyOnBoard = state.self.board.some(
      (b) => b.instanceId === unit.instanceId,
    );
    if (alreadyOnBoard) return;

    const def = getCharacterDef(unit.characterId);
    const preferredRow = getRecommendedRowForClass(def.unitClass);
    const rowsToTry: TftRow[] =
      preferredRow === 'front' ? ['front', 'back'] : ['back', 'front'];

    for (const r of rowsToTry) {
      for (const idx of SLOT_INDICES) {
        const sid = makeTftSlotId(r, idx);
        if (!state.self.board.some((b) => b.slotId === sid)) {
          arena.deployUnit(unit.characterId, r, idx, unit.instanceId);
          setSelectedRosterUnit(null);
          return;
        }
      }
    }

    // Board full: select so player can click a slot to replace
    setSelectedRosterUnit({
      characterId: unit.characterId,
      instanceId: unit.instanceId,
    });
    setSelectedBoardSlotId(null);
  };

  const renderTftSlot = (
    board: readonly TftBoardUnit[],
    row: TftRow,
    slotIndex: 0 | 1 | 2,
    side: 'self' | 'rival',
  ) => {
    const slotId = makeTftSlotId(row, slotIndex);
    const unit = board.find((u) => u.slotId === slotId);
    const isSelected = side === 'self' && selectedBoardSlotId === slotId;
    const upgradeCost = unit ? getTftStarUpgradeCost(unit.starLevel) : null;
    const canUpgrade =
      side === 'self' &&
      isPrep &&
      upgradeCost !== null &&
      state.self.gold >= upgradeCost;
    const isFainted = unit ? unit.hp <= 0 : false;

    if (!unit) {
      return (
        <button
          key={`${side}-${slotId}`}
          type="button"
          disabled={side !== 'self' || !isPrep}
          onClick={() => handleSelfSlotClick(row, slotIndex)}
          className={`min-h-[84px] sm:min-h-[96px] rounded-[12px] border-2 border-dashed border-[var(--ink)]/60 bg-[var(--panel-dark)]/70 flex flex-col items-center justify-center p-2 text-center transition-colors ${
            side === 'self' && isPrep
              ? 'hover:border-[var(--primary)] hover:bg-[var(--panel-dark)] cursor-pointer'
              : 'opacity-65 cursor-default'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            {row === 'front' ? 'Frente' : 'Retaguarda'} {slotIndex + 1}
          </span>
          {side === 'self' && isPrep && (selectedRosterUnit || selectedBoardSlotId) && (
            <span className="text-[11px] font-bold text-[var(--primary)] mt-1">
              Posicionar aqui
            </span>
          )}
        </button>
      );
    }

    return (
      <div
        key={`${side}-${slotId}`}
        onClick={() => {
          if (side === 'self') handleSelfSlotClick(row, slotIndex);
        }}
        className={`relative min-h-[84px] sm:min-h-[96px] rounded-[12px] border-[3px] p-2 flex flex-col justify-between gap-1.5 transition-all ${
          isSelected
            ? 'border-[var(--primary)] bg-[var(--bg-mid)]'
            : 'border-[var(--ink)] bg-[var(--panel-dark)]'
        } ${side === 'self' && isPrep ? 'cursor-pointer' : ''} ${
          isFainted ? 'opacity-45 grayscale' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-[8px] border-2 border-[var(--ink)] bg-[var(--panel)] overflow-hidden flex items-center justify-center">
            <CreatureImage
              characterId={unit.characterId}
              name={unit.name}
              tipo="icone"
              size={32}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] sm:text-xs font-bold text-[var(--text)] truncate">
                {unit.name}
              </span>
              <span className="text-[10px] font-black text-[var(--primary)] shrink-0">
                {formatStars(unit.starLevel)}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <span className="truncate">{unit.faction}</span>
              <span>·</span>
              <span>ATQ {unit.atk}</span>
            </div>
          </div>
        </div>

        <BarFill
          value={unit.hp}
          max={unit.maxHp}
          tone={side === 'self' ? 'ally' : 'enemy'}
          label={`${unit.hp}/${unit.maxHp}`}
        />

        {side === 'self' && isPrep && (
          <div
            className="flex items-center justify-between gap-1 pt-0.5"
            onClick={(e) => e.stopPropagation()}
          >
            {upgradeCost !== null ? (
              <button
                type="button"
                disabled={!canUpgrade}
                onClick={() => arena.upgradeUnitStar(slotId)}
                className={`flex-1 inline-flex items-center justify-center gap-1 px-1.5 py-0.5 rounded-[7px] border-2 border-[var(--ink)] text-[10px] font-bold transition-transform active:translate-y-[1px] ${
                  canUpgrade
                    ? 'bg-[var(--primary)] text-[var(--ink)] cursor-pointer'
                    : 'bg-[var(--panel)] text-[var(--text-muted)] opacity-60 cursor-not-allowed'
                }`}
              >
                <ArrowUpCircle className="w-3 h-3" />
                {unit.starLevel + 1}★ ({upgradeCost})
              </button>
            ) : (
              <span className="flex-1 text-center text-[10px] font-bold text-[var(--success)]">
                Máx 3★
              </span>
            )}
            <button
              type="button"
              onClick={() => arena.removeUnit(slotId)}
              aria-label={`Remover ${unit.name}`}
              className="inline-flex items-center justify-center w-6 h-5 rounded-[7px] border-2 border-[var(--ink)] bg-[var(--danger)]/20 hover:bg-[var(--danger)]/40 text-[var(--text)] cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[var(--bg-deep)]/90 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Bibitopia · Arena Online"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="btd-modal-bounce w-full max-w-5xl max-h-[92dvh] flex flex-col bg-[var(--panel)] text-[var(--text)] font-kit-body rounded-[20px] border-[3px] border-[var(--ink)] overflow-hidden"
        style={{ boxShadow: '0 8px 0 var(--ink)' }}
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 border-b-[3px] border-[var(--ink)] bg-[var(--panel-dark)]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-[12px] bg-[var(--primary)] text-[var(--ink)] border-[3px] border-[var(--ink)]">
              <Swords className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <StrokeText as="h2" className="text-lg sm:text-2xl truncate">
                  Bibitopia · Arena Online
                </StrokeText>
                <Badge tone={isInMatch ? 'success' : 'secondary'}>
                  {isInMatch ? `Rodada ${state.round}` : 'Arena de Duelo'}
                </Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {arena.connectionLabel} · {orderedRoster.length} guardião(ões) disponíveis
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Arena Online"
            className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-[12px] bg-[var(--panel)] hover:bg-[var(--bg-mid)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer transition-transform active:translate-y-[2px]"
            style={{ boxShadow: '0 3px 0 var(--ink)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {state.status === 'lobby' && (
            <>
              <Panel
                title="Como funciona a Arena Online"
                headerColor="var(--panel-dark)"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="rounded-[14px] border-2 border-[var(--ink)] bg-[var(--panel-dark)] p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Badge tone="primary">1</Badge>
                      <StrokeText as="h3" strokeWidth={1.5} className="text-base">
                        Seus Guardiões em Campo
                      </StrokeText>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                      Escale até 6 guardiões do seu elenco na{' '}
                      <strong className="text-[var(--text)]">Linha de Frente</strong>{' '}
                      (absorve golpes) ou{' '}
                      <strong className="text-[var(--text)]">Retaguarda</strong>{' '}
                      (dano à distância e em área).
                    </p>
                  </div>

                  <div className="rounded-[14px] border-2 border-[var(--ink)] bg-[var(--panel-dark)] p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Badge tone="success">2</Badge>
                      <StrokeText as="h3" strokeWidth={1.5} className="text-base">
                        Sinergias & Clima
                      </StrokeText>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                      Combine facções (Fera, Místico, Combate, Aço) e vire o Clima da
                      Arena para amplificar seus elementos em combate automático.
                    </p>
                  </div>

                  <div className="rounded-[14px] border-2 border-[var(--ink)] bg-[var(--panel-dark)] p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Badge tone="secondary">3</Badge>
                      <StrokeText as="h3" strokeWidth={1.5} className="text-base">
                        Evolução ★ & Juros
                      </StrokeText>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                      Gaste Ouro da Arena para evoluir unidades (1★ → 2★ → 3★) ou
                      acumule Ouro para ganhar Juros e Sequência a cada rodada.
                    </p>
                  </div>
                </div>
              </Panel>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Panel title="Jogar vs Rival IA" headerColor="var(--panel-dark)">
                  <div className="space-y-3">
                    <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                      Entre em um duelo tático ao vivo contra o{' '}
                      <strong className="text-[var(--text)]">Rival IA</strong>{' '}
                      com rodadas de Preparação e Combate Automático.
                    </p>
                    <GameButton
                      variant="primary"
                      size="lg"
                      styleVariant="chunky"
                      icon={<Swords className="w-5 h-5" />}
                      onClick={arena.startAiDuel}
                      className="w-full"
                      data-testid="arena-start-ai-btn"
                    >
                      Jogar vs Rival IA (Duelo ao vivo)
                    </GameButton>
                  </div>
                </Panel>

                <Panel title="Criar Sala (Código)" headerColor="var(--panel-dark)">
                  <div className="space-y-3">
                    <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                      Gere um código de sala P2P (WebRTC / duas abas) e enfrente
                      outro guardião no tabuleiro de duelo.
                    </p>
                    <GameButton
                      variant="success"
                      size="lg"
                      icon={<Users className="w-5 h-5" />}
                      onClick={arena.createRoom}
                      className="w-full"
                      data-testid="arena-create-room-btn"
                    >
                      Criar Sala
                    </GameButton>
                  </div>
                </Panel>

                <Panel title="Entrar com Código" headerColor="var(--panel-dark)">
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      placeholder="Ex.: ALT-4K9P"
                      aria-label="Código da sala"
                      className="w-full px-3 py-2.5 rounded-[12px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] text-[var(--text)] font-kit-display tracking-wider uppercase focus:outline-none focus:border-[var(--primary)]"
                    />
                    {arena.error && (
                      <p className="text-xs font-bold text-[var(--danger)]">
                        {arena.error}
                      </p>
                    )}
                    <GameButton
                      variant="secondary"
                      size="md"
                      onClick={() => arena.joinRoom(joinCodeInput)}
                      className="w-full"
                      data-testid="arena-join-room-btn"
                    >
                      Entrar na Sala
                    </GameButton>
                  </div>
                </Panel>
              </div>

              {/* Cartinhas Colecionáveis · 6 Raridades & Pacotes com Centelhas */}
              <Panel
                title={`Cartinhas de Duelo (${collectedCards.length} na coleção · ${centelhas} Centelhas)`}
                headerColor="var(--panel-dark)"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Left: Centelhas Packs + 6 Rarity Drop Rates (%) */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="rounded-[14px] border-2 border-[var(--ink)] bg-[var(--panel-dark)] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Layers className="w-4 h-4 text-[var(--primary)]" />
                          <StrokeText as="h3" strokeWidth={1.5} className="text-sm sm:text-base">
                            Pacotes com Centelhas
                          </StrokeText>
                        </div>
                        <Badge tone="primary">
                          <Sparkles className="w-3 h-3" />
                          {centelhas} Centelhas
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {CARD_RARITY_ORDER.map((rarityKey) => {
                          const meta = CARD_RARITY_RATES[rarityKey];
                          const perChar = getCardCharacterPullPercent(rarityKey);
                          return (
                            <div
                              key={rarityKey}
                              className="rounded-[10px] border-2 px-2 py-1 bg-[var(--panel)] flex items-center justify-between gap-1"
                              style={{ borderColor: meta.borderColor }}
                            >
                              <div className="min-w-0">
                                <p
                                  className="text-[11px] font-extrabold truncate"
                                  style={{ color: meta.accentColor }}
                                >
                                  {meta.label}
                                </p>
                                <p className="text-[9px] text-[var(--text-muted)] truncate">
                                  {perChar}% / guardião
                                </p>
                              </div>
                              <span className="text-[11px] font-black text-[var(--text)] shrink-0">
                                {meta.dropPercent}%
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="space-y-2 pt-1 max-h-72 overflow-y-auto pr-1">
                        {STITCH_PACKS.map((pack) => {
                          const canAfford =
                            !onSpendCentelhas || centelhas >= pack.costCentelhas;
                          return (
                            <button
                              key={pack.id}
                              type="button"
                              disabled={!canAfford}
                              onClick={() => handleBuyStitchPack(pack)}
                              data-testid={`arena-open-pack-${pack.id}`}
                              className={`w-full rounded-[12px] border-[3px] border-[var(--ink)] p-2 flex items-center justify-between gap-2.5 text-left transition-transform ${
                                canAfford
                                  ? 'bg-[var(--panel)] hover:-translate-y-0.5 cursor-pointer'
                                  : 'bg-[var(--panel)] opacity-55 cursor-not-allowed'
                              }`}
                              style={{
                                boxShadow: canAfford ? `0 0 12px ${pack.accent}33` : undefined,
                              }}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={pack.img}
                                  alt={pack.name}
                                  className="w-9 h-14 rounded-[4px] object-cover shrink-0 border border-white/15"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-black text-[var(--text)] truncate">
                                    {pack.name}
                                  </p>
                                  <p className="text-[10px] font-semibold text-[var(--text-muted)] truncate">
                                    {pack.sub}
                                  </p>
                                </div>
                              </div>
                              <span
                                className="px-2.5 py-1 rounded-[8px] text-xs font-black shrink-0 border border-[var(--ink)]"
                                style={{
                                  background: pack.accent,
                                  color: '#0b101b',
                                }}
                              >
                                {pack.costCentelhas} ✦
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {packFeedback && (
                        <p className="text-[11px] font-bold text-[var(--primary)]">
                          {packFeedback}
                        </p>
                      )}
                    </div>

                    {/* Prévia 3D Interativa (Protótipo Stitch) */}
                    {selectedPreviewCard && (() => {
                      const stitchMatch =
                        getStitchCardByIdOrName(selectedPreviewCard.characterId) ??
                        getStitchCardByIdOrName(selectedPreviewCard.name);
                      if (stitchMatch) {
                        return (
                          <div className="rounded-[16px] border-2 border-[var(--ink)] bg-[var(--panel-dark)] p-3.5 flex flex-col items-center gap-3">
                            <StitchCard3D
                              card={stitchMatch}
                              size="sm"
                              flipNonce={cardFlipNonce}
                              onSideChange={(side) => setCardFlipped(side === 'Verso')}
                              onToggleFlip={() => {
                                setCardFlipped((f) => !f);
                                setCardFlipNonce((n) => n + 1);
                              }}
                            />
                            <div className="flex items-center justify-center gap-2 flex-wrap w-full">
                              <GameButton
                                variant="secondary"
                                size="md"
                                onClick={() => {
                                  setCardFlipped((f) => !f);
                                  setCardFlipNonce((n) => n + 1);
                                }}
                              >
                                {cardFlipped ? 'Ver Frente' : 'Virar Verso'}
                              </GameButton>
                              <GameButton
                                variant="primary"
                                size="md"
                                onClick={() => setShowcase3DCard(selectedPreviewCard)}
                              >
                                Ampliar 3D
                              </GameButton>
                            </div>
                          </div>
                        );
                      }
                      const meta = CARD_RARITY_RATES[selectedPreviewCard.rarity];
                      const isLightParchment = selectedPreviewCard.rarity === 'comum';
                      return (
                        <button
                          type="button"
                          onClick={() => setShowcase3DCard(selectedPreviewCard)}
                          title="Clique para abrir a carta em 3D"
                          className="w-full text-left rounded-[16px] border-[4px] p-3 transition-transform hover:-translate-y-0.5 cursor-pointer"
                          style={{
                            borderColor: meta.borderColor,
                            background: cardFlipped
                              ? 'linear-gradient(155deg, #101935 0%, #1c284d 100%)'
                              : selectedPreviewCard.rarity === 'ultra_rara'
                                ? 'linear-gradient(135deg, #1e1b4b 0%, #4c1d95 45%, #0f766e 100%)'
                                : selectedPreviewCard.rarity === 'lendaria'
                                  ? 'linear-gradient(160deg, #211811 0%, #0f172a 100%)'
                                  : meta.frameBg,
                            boxShadow: `0 0 18px ${meta.glowColor}`,
                            color: isLightParchment && !cardFlipped ? '#2b1e12' : '#f8fafc',
                          }}
                        >
                          {cardFlipped ? (
                            <div className="py-6 flex flex-col items-center justify-center text-center gap-2 border-2 rounded-[12px] border-[#c9a653]">
                              <div className="w-12 h-12 rounded-full border-2 border-[#c9a653] bg-[#1e293b] flex items-center justify-center">
                                <Sparkles className="w-6 h-6 text-[#fbbf24]" />
                              </div>
                              <p className="text-sm font-black tracking-widest uppercase text-[#fbbf24]">
                                Verso do Farol · {meta.label}
                              </p>
                              <p className="text-[11px] text-[#cbd5e1]">
                                Selo: {meta.sealLabel} · Clique para ver a Frente
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {/* Top Crown / Farol Emblem + Name Strip */}
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className="w-7 h-7 shrink-0 rounded-full border-2 flex items-center justify-center text-xs font-black"
                                    style={{
                                      borderColor: meta.borderColor,
                                      backgroundColor: meta.textBoxBg,
                                      color: meta.accentColor,
                                    }}
                                  >
                                    {meta.tierNumber}
                                  </span>
                                  <span className="font-kit-display text-base font-black tracking-wide truncate">
                                    {selectedPreviewCard.name.toUpperCase()}
                                  </span>
                                </div>
                                <span
                                  className="text-[10px] font-black uppercase px-2 py-0.5 rounded-[8px] border"
                                  style={{
                                    borderColor: meta.borderColor,
                                    backgroundColor: meta.textBoxBg,
                                    color: meta.accentColor,
                                  }}
                                >
                                  {meta.label}
                                </span>
                              </div>

                              {/* Art Frame + ALC / RECARGA Bar */}
                              <div
                                className="rounded-[12px] border-2 p-2 flex items-center gap-3"
                                style={{
                                  borderColor: meta.borderColor,
                                  backgroundColor: meta.textBoxBg,
                                }}
                              >
                                <div className="w-16 h-16 shrink-0 rounded-[10px] border-2 border-[var(--ink)] bg-[var(--panel)] overflow-hidden flex items-center justify-center">
                                  <CreatureImage
                                    characterId={selectedPreviewCard.characterId}
                                    name={selectedPreviewCard.name}
                                    tipo="icone"
                                    size={60}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center justify-between text-[10px] font-black uppercase opacity-90">
                                    <span>ALC: {selectedPreviewCard.range ?? 3}</span>
                                    <span>RECARGA: {selectedPreviewCard.rechargeSec ?? 1}s</span>
                                  </div>
                                  <p className="text-[11px] font-bold">
                                    {selectedPreviewCard.roleLabel ?? 'Guardião'} · {selectedPreviewCard.faction}
                                  </p>
                                  <p className="text-[10px] opacity-85 line-clamp-2">
                                    {selectedPreviewCard.effectText ?? selectedPreviewCard.elementLabel}
                                  </p>
                                </div>
                              </div>

                              {/* Footer ATK / DEF + Rarity Seal */}
                              <div className="flex items-center justify-between text-xs font-black">
                                <div className="flex items-center gap-3">
                                  <span>ATK {selectedPreviewCard.atk}</span>
                                  <span>DEF {selectedPreviewCard.def}</span>
                                </div>
                                <span>{renderRaritySeals(selectedPreviewCard.rarity)}</span>
                              </div>
                            </div>
                          )}
                        </button>
                      );
                    })()}
                  </div>

                  {/* Right: Álbum Completo (Base, Vigia/Farol & Horda) + Minha Coleção */}
                  <div className="lg:col-span-7 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="inline-flex rounded-[10px] border-2 border-[var(--ink)] bg-[var(--panel-dark)] p-0.5 gap-1">
                        <button
                          type="button"
                          onClick={() => setCardShelfMode('album')}
                          className={`px-2.5 py-1 rounded-[8px] text-xs font-black cursor-pointer transition-colors ${
                            cardShelfMode === 'album'
                              ? 'bg-[var(--primary)] text-[var(--ink)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                          }`}
                        >
                          Álbum Completo ({albumCards.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setCardShelfMode('collection')}
                          className={`px-2.5 py-1 rounded-[8px] text-xs font-black cursor-pointer transition-colors ${
                            cardShelfMode === 'collection'
                              ? 'bg-[var(--primary)] text-[var(--ink)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                          }`}
                        >
                          Minha Coleção ({collectedCards.length})
                        </button>
                      </div>
                      <span className="text-[10px] font-bold text-[var(--text-muted)]">
                        Clique em qualquer carta para abrir em 3D (Camadas Parallax)
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-80 overflow-y-auto pr-1">
                      {(cardShelfMode === 'album' ? albumCards : collectedCards).map((card) => {
                        const meta = CARD_RARITY_RATES[card.rarity];
                        const arch = card.cardArchetype ?? getCardArchetype(card.characterId);
                        const isPicked = selectedPreviewCard?.cardId === card.cardId;
                        const archTag =
                          arch === 'horda'
                            ? card.isBoss
                              ? 'BOSS'
                              : 'HORDA'
                            : arch === 'vigia_farol'
                              ? 'FAROL'
                              : 'BASE';
                        return (
                          <button
                            key={card.cardId}
                            type="button"
                            onClick={() => {
                              setSelectedCardId(card.cardId);
                              setCardFlipped(false);
                              setShowcase3DCard(card);
                            }}
                            className={`rounded-[12px] border-[3px] p-2 flex flex-col items-center text-center gap-1 transition-transform hover:-translate-y-0.5 cursor-pointer ${
                              isPicked ? 'ring-2 ring-[var(--primary)]' : ''
                            }`}
                            style={{
                              borderColor: meta.borderColor,
                              backgroundColor:
                                arch === 'horda'
                                  ? '#1f2937'
                                  : arch === 'vigia_farol'
                                    ? '#0f172a'
                                    : card.rarity === 'comum'
                                      ? '#3a291a'
                                      : meta.textBoxBg,
                              boxShadow: isPicked
                                ? `0 0 12px ${meta.glowColor}`
                                : undefined,
                            }}
                          >
                            <div className="w-full flex items-center justify-between text-[9px] font-black uppercase">
                              <span style={{ color: meta.accentColor }}>
                                {archTag}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[var(--primary)]">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                {meta.tierNumber}
                              </span>
                            </div>
                            <div className="w-11 h-11 rounded-[9px] border-2 border-[var(--ink)] bg-[var(--panel)] overflow-hidden flex items-center justify-center">
                              <CreatureImage
                                characterId={card.characterId}
                                name={card.name}
                                tipo="icone"
                                size={42}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <p className="text-[11px] font-extrabold text-white truncate w-full">
                              {card.name}
                            </p>
                            <p className="text-[10px] font-bold text-[#cbd5e1]">
                              PV {card.pv ?? Math.round(card.def * 0.25)} · {meta.label}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </Panel>
            </>
          )}

          {state.status === 'waiting_peer' && (
            <Panel title="Sala Aberta · Aguardando Rival" headerColor="var(--panel-dark)">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-2 text-center sm:text-left">
                  <p className="text-sm text-[var(--text-muted)]">
                    Compartilhe este código ou abra uma segunda aba no mesmo navegador para testar P2P ao vivo:
                  </p>
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-[14px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)]">
                    <StrokeText as="span" className="text-2xl tracking-widest">
                      {state.roomCode}
                    </StrokeText>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] border-2 border-[var(--ink)] bg-[var(--panel)] text-xs font-bold cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copiedCode ? 'Copiado!' : 'Copiar'}
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <GameButton variant="primary" size="md" onClick={arena.startAiDuel}>
                    Testar vs IA
                  </GameButton>
                  <GameButton variant="danger" size="md" onClick={arena.leaveDuel}>
                    Cancelar
                  </GameButton>
                </div>
              </div>
            </Panel>
          )}

          {isInMatch && (
            <>
              {/* Victory / Defeat / Draw Banner */}
              {state.status !== 'active' && (
                <Panel
                  title={
                    state.status === 'victory'
                      ? 'Vitória na Arena!'
                      : state.status === 'defeat'
                        ? 'Farol Derrotado'
                        : 'Empate na Arena'
                  }
                  headerColor={
                    state.status === 'victory'
                      ? 'var(--success)'
                      : state.status === 'defeat'
                        ? 'var(--danger)'
                        : 'var(--secondary)'
                  }
                >
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    <p className="text-sm">
                      {state.status === 'victory'
                        ? 'Sua formação tática derrubou o Farol do adversário!'
                        : state.status === 'defeat'
                          ? 'O Rival superou seu Farol desta vez. Ajuste suas sinergias na revanche!'
                          : 'Os dois Faróis caíram na mesma rodada.'}
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <GameButton variant="primary" size="md" onClick={arena.startAiDuel}>
                        Revanche vs IA
                      </GameButton>
                      <GameButton variant="secondary" size="md" onClick={arena.leaveDuel}>
                        Voltar ao Lobby
                      </GameButton>
                    </div>
                  </div>
                </Panel>
              )}

              {/* Top Status Bar: Rival vs Self Beacons & Phase */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Panel title={state.self.name} headerColor="var(--panel-dark)">
                  <div className="space-y-2">
                    <BarFill
                      value={state.self.beaconHp}
                      max={state.self.maxBeaconHp}
                      tone="ally"
                      label={`Seu Farol ${state.self.beaconHp}/${state.self.maxBeaconHp} PV`}
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="primary">{state.self.gold} Ouro</Badge>
                      <Badge tone="success">
                        +{Math.min(5, Math.floor(state.self.gold / 10))} Juros
                      </Badge>
                      {state.self.winStreak >= 2 && (
                        <Badge tone="secondary">{state.self.winStreak}V Seq.</Badge>
                      )}
                      <Badge tone="dark">
                        Tabuleiro {state.self.board.length}/{TFT_MAX_BOARD_UNITS}
                      </Badge>
                    </div>
                  </div>
                </Panel>

                <Panel title={state.rival.name} headerColor="var(--panel-dark)">
                  <div className="space-y-2">
                    <BarFill
                      value={state.rival.beaconHp}
                      max={state.rival.maxBeaconHp}
                      tone="enemy"
                      label={`Farol Rival ${state.rival.beaconHp}/${state.rival.maxBeaconHp} PV`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="primary">{state.rival.gold} Ouro</Badge>
                        <Badge tone="dark">
                          {state.rival.board.length}/{TFT_MAX_BOARD_UNITS} Unidades
                        </Badge>
                        <Badge tone="secondary">Sala {state.roomCode}</Badge>
                      </div>
                      <GameButton variant="danger" size="md" onClick={arena.leaveDuel}>
                        Sair
                      </GameButton>
                    </div>
                  </div>
                </Panel>
              </div>

              {/* Phase + Weather Control Bar */}
              <div className="rounded-[16px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={isPrep ? 'primary' : 'danger'}>
                    {isPrep
                      ? `Preparação · ${state.phaseTimerSec}s`
                      : `Combate ao Vivo · ${state.phaseTimerSec}s`}
                  </Badge>
                  <Badge tone={WEATHER_TONE[state.weather]}>
                    <CloudRain className="w-3.5 h-3.5" />
                    Clima: {weatherInfo.name}
                  </Badge>
                  {state.weatherCooldownSec > 0 && (
                    <Badge tone="dark">Recarga {state.weatherCooldownSec}s</Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {ARENA_WEATHER_OPTIONS.map((opt) => {
                    const isCurrent = state.weather === opt.id;
                    const canFlip =
                      state.status === 'active' &&
                      state.weatherCooldownSec <= 0 &&
                      state.self.gold >= weatherFlipCost &&
                      !(isCurrent && state.weatherOwner === 'self');
                    return (
                      <GameButton
                        key={opt.id}
                        variant={isCurrent ? 'success' : 'secondary'}
                        size="md"
                        disabled={!canFlip}
                        onClick={() => arena.flipWeather(opt.id)}
                        title={opt.favorLabel}
                        icon={<Wind className="w-3.5 h-3.5" />}
                      >
                        {opt.shortLabel} ({weatherFlipCost})
                      </GameButton>
                    );
                  })}

                  {isPrep && (
                    <GameButton
                      variant="primary"
                      size="md"
                      icon={<Play className="w-4 h-4" />}
                      onClick={arena.startCombatNow}
                      data-testid="arena-start-combat-btn"
                    >
                      Iniciar Combate!
                    </GameButton>
                  )}
                </div>
              </div>

              {/* 2-Sided Arena Board */}
              <Panel
                title="Tabuleiro Tático (Rival vs Seu Time)"
                headerColor="var(--panel-dark)"
              >
                <div className="space-y-3">
                  {/* Rival Top Board */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--danger)]">
                      <span>Retaguarda Rival</span>
                      <span>{state.rival.name}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {SLOT_INDICES.map((idx) =>
                        renderTftSlot(state.rival.board, 'back', idx, 'rival'),
                      )}
                    </div>

                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--danger)] pt-1">
                      Linha de Frente Rival
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {SLOT_INDICES.map((idx) =>
                        renderTftSlot(state.rival.board, 'front', idx, 'rival'),
                      )}
                    </div>
                  </div>

                  {/* Center Battle Divider */}
                  <div className="flex items-center gap-2 py-1">
                    <div className="h-[2px] flex-1 bg-[var(--ink)]/50" />
                    <Badge tone={isPrep ? 'secondary' : 'danger'}>
                      <Flame className="w-3.5 h-3.5" />
                      {isPrep ? 'Posicione suas peças' : 'Em Combate'}
                    </Badge>
                    <div className="h-[2px] flex-1 bg-[var(--ink)]/50" />
                  </div>

                  {/* Self Bottom Board */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--success)]">
                      <span>Sua Linha de Frente (Absorve Golpes)</span>
                      <span className="text-[var(--text-muted)] font-normal normal-case">
                        {selectedRosterUnit
                          ? 'Clique em um espaço para posicionar'
                          : selectedBoardSlotId
                            ? 'Clique em outro espaço para mover/trocar'
                            : 'Clique em uma peça para mover'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {SLOT_INDICES.map((idx) =>
                        renderTftSlot(state.self.board, 'front', idx, 'self'),
                      )}
                    </div>

                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--success)] pt-1">
                      Sua Retaguarda (Dano à Distância / Área)
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {SLOT_INDICES.map((idx) =>
                        renderTftSlot(state.self.board, 'back', idx, 'self'),
                      )}
                    </div>
                  </div>
                </div>
              </Panel>

              {/* Active Faction Synergies Bar */}
              <Panel title="Sinergias de Facção Ativas" headerColor="var(--panel-dark)">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {selfSynergies.map((syn) => (
                    <div
                      key={syn.faction}
                      className={`rounded-[12px] border-2 p-2.5 flex flex-col gap-1 ${
                        syn.tier > 0
                          ? 'border-[var(--primary)] bg-[var(--bg-mid)]'
                          : 'border-[var(--ink)] bg-[var(--panel-dark)] opacity-80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="text-xs font-extrabold uppercase tracking-wide"
                          style={{ color: syn.color }}
                        >
                          {syn.faction}
                        </span>
                        <Badge tone={syn.tier === 3 ? 'primary' : syn.tier === 2 ? 'success' : 'dark'}>
                          {syn.count} {syn.tier > 0 ? `· Nv.${syn.tier}` : ''}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                        {syn.bonusLabel}
                      </p>
                    </div>
                  ))}
                </div>
              </Panel>

              {/* Prep Roster Strip */}
              <Panel
                title="Seus Guardiões (Clique para Escalar na Preparação)"
                headerColor="var(--panel-dark)"
              >
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                  {orderedRoster.map((unit) => {
                    const def = getCharacterDef(unit.characterId);
                    const isDeployed = state.self.board.some(
                      (b) => b.instanceId === unit.instanceId,
                    );
                    const isSelected =
                      selectedRosterUnit?.instanceId === unit.instanceId;
                    return (
                      <button
                        key={unit.instanceId}
                        type="button"
                        disabled={!isPrep || isDeployed}
                        onClick={() => handleQuickDeployRosterUnit(unit)}
                        className={`rounded-[12px] border-[3px] p-2 flex flex-col items-center text-center gap-1.5 transition-transform ${
                          isSelected
                            ? 'border-[var(--primary)] bg-[var(--bg-mid)]'
                            : 'border-[var(--ink)] bg-[var(--panel-dark)]'
                        } ${
                          isDeployed
                            ? 'opacity-50 cursor-not-allowed'
                            : isPrep
                              ? 'hover:-translate-y-0.5 cursor-pointer'
                              : 'opacity-70 cursor-not-allowed'
                        }`}
                      >
                        <div className="w-11 h-11 rounded-[10px] border-2 border-[var(--ink)] bg-[var(--panel)] overflow-hidden flex items-center justify-center">
                          <CreatureImage
                            characterId={def.id}
                            name={def.name}
                            tipo="icone"
                            size={40}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="w-full min-w-0">
                          <p className="text-xs font-bold text-[var(--text)] truncate">
                            {def.name}
                          </p>
                          <p className="text-[10px] text-[var(--text-muted)] truncate">
                            {def.faction} · {def.elementLabel ?? def.unitClass}
                          </p>
                        </div>
                        <Badge tone={isDeployed ? 'success' : 'secondary'}>
                          {isDeployed
                            ? 'Em Campo'
                            : getRecommendedRowForClass(def.unitClass) === 'front'
                              ? 'Frente'
                              : 'Retaguarda'}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              </Panel>

              {/* Feed da Arena */}
              <Panel title="Registro Tático da Arena" headerColor="var(--panel-dark)">
                <ul className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
                  {state.feed.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-[10px] bg-[var(--panel-dark)] border border-[var(--ink)]"
                    >
                      <Badge tone={entry.tone}>
                        <Shield className="w-3 h-3" />
                        T{entry.tick}
                      </Badge>
                      <span className="text-[var(--text)]">{entry.text}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            </>
          )}
        </div>
      </div>

      <Card3DShowcaseModal
        card={showcase3DCard}
        onClose={() => setShowcase3DCard(null)}
      />

      <PackOpening3DModal
        pack={packOpeningSession?.pack ?? null}
        revealCards={packOpeningSession?.revealCards ?? []}
        onClose={() => setPackOpeningSession(null)}
      />
    </div>
  );
};
