import React from 'react';
import { Check } from 'lucide-react';
import { FieldCoinIcon, FieldStarIcon } from '../icons/FieldNotebookIcons';
import { StrokeText } from '../kit';
import {
  LOW_HP_ALERT_RATIO,
  MAX_PET_TEAM_SLOTS,
  MAX_SPECIAL_TEAM_SLOTS,
  MAX_TEAM_SLOTS,
} from '../../../game/constants';
import { getCharacterDef, isUnitXpUpgradeReady } from '../../../game/rules';
import { CreatureImage } from '../../../game/creatureArt';
import { soundEngine } from '../../../audio/soundEngine';
import type { GuardianHealthRecord } from '../../../game/simulation/types';
import type { OwnedUnit, PlacedTower } from '../../../types/game';

interface TeamDockProps {
  teamUnitIds: string[];
  specialTeamUnitIds?: string[];
  petTeamUnitIds?: string[];
  ownedUnits: OwnedUnit[];
  placedTowers: PlacedTower[];
  unitHealthByInstanceId?: Record<string, GuardianHealthRecord>;
  selectedTeamUnitId: string | null;
  upgradeReadyUnitIds?: string[];
  layout?: 'horizontal' | 'vertical';
  onSelectTeamUnit: (instanceId: string) => void;
}

export const TeamDock: React.FC<TeamDockProps> = ({
  teamUnitIds,
  specialTeamUnitIds = [],
  petTeamUnitIds = [],
  ownedUnits,
  placedTowers,
  unitHealthByInstanceId,
  selectedTeamUnitId,
  upgradeReadyUnitIds = [],
  layout = 'horizontal',
  onSelectTeamUnit,
}) => {
  const isVertical = layout === 'vertical';
  const combinedActiveIds = [
    ...teamUnitIds,
    ...specialTeamUnitIds,
    ...petTeamUnitIds,
  ];

  const [newlyReadyUnitIds, setNewlyReadyUnitIds] = React.useState<Record<string, boolean>>({});
  const [mobilePortraitTab, setMobilePortraitTab] = React.useState<'team' | 'special' | 'pet'>('team');
  const prevReadyUnitIdsRef = React.useRef<Set<string>>(new Set());

  const triggerHaptic = (ms = 15) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore
    }
  };

  React.useEffect(() => {
    const currentReady = new Set<string>();
    ownedUnits.forEach((u) => {
      if (isUnitXpUpgradeReady(u)) {
        currentReady.add(u.instanceId);
      }
    });

    const justBecameReady: Record<string, boolean> = {};
    let hasNew = false;
    currentReady.forEach((id) => {
      if (!prevReadyUnitIdsRef.current.has(id)) {
        justBecameReady[id] = true;
        hasNew = true;
      }
    });

    prevReadyUnitIdsRef.current = currentReady;

    if (hasNew) {
      setNewlyReadyUnitIds((prev) => ({ ...prev, ...justBecameReady }));
      const timer = setTimeout(() => {
        setNewlyReadyUnitIds((prev) => {
          const next = { ...prev };
          Object.keys(justBecameReady).forEach((id) => delete next[id]);
          return next;
        });
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [ownedUnits]);

  const renderUnitSlot = (
    unitId: string | undefined,
    idx: number,
    isSpecialSlot: boolean,
    isPetSlot = false,
  ) => {
    const unit = unitId
      ? ownedUnits.find((u) => u.instanceId === unitId)
      : undefined;
    const def = unit ? getCharacterDef(unit.characterId) : undefined;
    const placedTower = unit
      ? placedTowers.find((t) => t.unitInstanceId === unit.instanceId)
      : undefined;
    const isPlaced = Boolean(placedTower);
    const healthRec = unit ? unitHealthByInstanceId?.[unit.instanceId] : undefined;
    const isIncapacitated = Boolean(
      placedTower?.incapacitated ?? healthRec?.incapacitated,
    );
    const hpCurrent = placedTower?.hp ?? healthRec?.hp;
    const hpMax = placedTower?.maxHp ?? healthRec?.maxHp;
    const showHpBar =
      hpCurrent !== undefined &&
      hpMax !== undefined &&
      hpMax > 0 &&
      hpCurrent < hpMax;
    const hpRatio = showHpBar ? Math.max(0, Math.min(1, hpCurrent / hpMax)) : 1;
    const isSelected = Boolean(
      unit && selectedTeamUnitId === unit.instanceId,
    );

    const speciesTeamMatches = unit
      ? combinedActiveIds.filter((tid) => {
          const u = ownedUnits.find((ou) => ou.instanceId === tid);
          return u?.characterId === unit.characterId;
        })
      : [];
    const copyIndexInTeam =
      unit && speciesTeamMatches.length > 1
        ? speciesTeamMatches.indexOf(unit.instanceId) + 1
        : 0;
    const shieldCurrent = placedTower?.shield ?? healthRec?.shield ?? 0;
    const shieldMax = placedTower?.maxShield ?? healthRec?.maxShield ?? 0;
    const showShieldBar = shieldMax > 0 && shieldCurrent > 0;
    const shieldRatio = showShieldBar
      ? Math.max(0, Math.min(1, shieldCurrent / shieldMax))
      : 0;
    const xpUpgradeReady = Boolean(
      unit && upgradeReadyUnitIds.includes(unit.instanceId),
    );

    const portraitSize = isVertical
      ? isSpecialSlot && !isPetSlot
        ? 40
        : 48
      : isSpecialSlot && !isPetSlot
        ? 38
        : 44;

    if (!unit || !def) {
      return (
        <div
          key={`${isPetSlot ? 'pt' : isSpecialSlot ? 'sp' : 'nm'}-empty-${idx}`}
          className={`${
            isSpecialSlot
              ? isVertical
                ? 'btd-landscape-dock-special-slot min-h-[56px]'
                : 'min-h-[60px]'
              : isVertical
                ? 'btd-landscape-dock-slot min-h-[68px]'
                : 'min-h-[68px] min-w-[66px] shrink-0 snap-start'
          } flex flex-col items-center justify-center gap-1 select-none`}
        >
          <div
            className={`rounded-full border-2 border-dashed flex items-center justify-center text-[10px] font-kit-display ${
              isSpecialSlot
                ? 'w-10 h-10 border-[var(--secondary)]/40 bg-[var(--panel-dark)]/40 text-[var(--secondary)]/60'
                : 'w-12 h-12 border-[var(--text-muted)]/30 bg-[var(--panel-dark)]/40 text-[var(--text-muted)]/45'
            }`}
          >
            {isPetSlot ? 'Pet' : isSpecialSlot ? `E${idx + 1}` : '—'}
          </div>
        </div>
      );
    }

    const isPetRow = isVertical && isPetSlot;
    const ringClass = isIncapacitated
      ? 'border-[var(--danger)]/85'
      : isSelected
        ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/50 shadow-[0_0_14px_rgba(232,163,23,0.35)]'
        : isPlaced
          ? xpUpgradeReady
            ? 'border-[var(--primary)]/90'
            : 'border-[var(--success)]/85'
          : xpUpgradeReady
            ? 'border-[var(--primary)]/85'
            : isSpecialSlot
              ? 'border-[var(--secondary)]/70 group-hover:border-[var(--secondary)]'
              : 'border-white/25 group-hover:border-[var(--primary)]';

    return (
      <button
        key={unit.instanceId}
        type="button"
        onClick={() => {
          triggerHaptic(15);
          soundEngine.playTap();
          onSelectTeamUnit(unit.instanceId);
        }}
        aria-pressed={isSelected}
        aria-label={`${def.name}${
          copyIndexInTeam > 0 ? ` cópia ${copyIndexInTeam}` : ''
        }${isSpecialSlot ? ' (espaço especial)' : ''}, ${
          isIncapacitated
            ? 'incapacitado'
            : isPlaced
              ? 'em campo'
              : `${def.cost} Ouro`
        }${xpUpgradeReady ? ', evolução por XP disponível' : ''}`}
        className={`group relative bg-transparent border-0 flex ${
          isPetRow
            ? 'flex-row items-center text-left gap-2.5 w-full px-1 py-0.5'
            : 'flex-col items-center justify-start text-center gap-1'
        } transition-transform cursor-pointer active:scale-95 ${
          newlyReadyUnitIds[unit.instanceId] ? 'btd-flash-gold' : ''
        } ${
          isVertical
            ? isSpecialSlot
              ? 'btd-landscape-dock-special-slot p-0.5'
              : 'btd-landscape-dock-slot p-0.5'
            : isSpecialSlot
              ? 'min-w-[58px] px-1 py-0.5'
              : 'min-w-[68px] shrink-0 snap-start px-1 py-0.5'
        } ${isIncapacitated ? 'opacity-80' : ''}`}
      >
        <div
          className={`relative rounded-full border-2 bg-[var(--panel-dark)] p-0.5 flex items-center justify-center shrink-0 transition-all duration-150 group-hover:-translate-y-0.5 shadow-[0_4px_10px_rgba(0,0,0,0.35)] ${ringClass}`}
        >
          <div
            className={`rounded-full overflow-hidden flex items-center justify-center ${
              isPlaced && !isIncapacitated ? 'opacity-80' : ''
            }`}
          >
            <CreatureImage
              characterId={def.id}
              name={def.name}
              tipo="icone"
              size={portraitSize}
              fallbackColor={def.primaryColor}
              grayscale={isPlaced || isIncapacitated}
            />
          </div>
          {copyIndexInTeam > 0 && (
            <span className="absolute -top-0.5 -left-1 w-4 h-4 rounded-full bg-[var(--panel-dark)] border border-white/25 text-[var(--text)] text-[8px] font-kit-display flex items-center justify-center">
              #{copyIndexInTeam}
            </span>
          )}
          {xpUpgradeReady && !isIncapacitated && (
            <span
              className={`absolute -top-0.5 -right-1 w-4 h-4 rounded-full bg-[var(--primary)] text-[var(--ink)] text-[9px] font-kit-display font-black flex items-center justify-center shadow-sm transition-transform ${
                newlyReadyUnitIds[unit.instanceId] ? 'scale-110' : ''
              }`}
              title="Melhoria disponível — clique no personagem"
            >
              ↑
            </span>
          )}
          {isPlaced && !isIncapacitated && (
            <span
              className="absolute -bottom-0.5 -right-1 w-4 h-4 rounded-full bg-[var(--success)] text-[var(--ink)] border border-[var(--panel-dark)] flex items-center justify-center shadow-sm"
              title="Em campo"
            >
              <Check className="w-2.5 h-2.5 stroke-[3]" />
            </span>
          )}
          {isIncapacitated && (
            <span
              className="absolute -bottom-0.5 -right-1 px-1 rounded-full bg-[var(--danger)] text-white text-[8px] font-kit-display leading-tight shadow-sm"
              title="Incapacitado até a próxima onda"
            >
              KO
            </span>
          )}
        </div>

        <div className={isPetRow ? 'flex-1 min-w-0 flex flex-col items-start gap-0.5' : 'w-full flex flex-col items-center gap-0.5 min-w-0'}>
          {(showHpBar || showShieldBar) && (
            <div className={`w-full ${isPetRow ? 'max-w-[110px]' : 'max-w-[56px]'} space-y-0.5`}>
              {showShieldBar && (
                <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full bg-[var(--secondary)]"
                    style={{ width: `${Math.round(shieldRatio * 100)}%` }}
                  />
                </div>
              )}
              {showHpBar && (
                <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.round(hpRatio * 100)}%`,
                      backgroundColor: isIncapacitated
                        ? 'var(--danger)'
                        : hpRatio <= LOW_HP_ALERT_RATIO
                          ? 'var(--enemy)'
                          : 'var(--success)',
                    }}
                  />
                </div>
              )}
            </div>
          )}

          <div className={`flex items-center ${isPetRow ? 'justify-start' : 'justify-center'} gap-0.5 text-[var(--primary)]`}>
            {Array.from({ length: unit.starLevel }).map((_, i) => (
              <FieldStarIcon key={i} className="w-2 h-2" />
            ))}
          </div>

          <div className={`w-full leading-none space-y-0.5 min-w-0 ${isPetRow ? 'text-left' : 'text-center'}`}>
            <div className="text-[10px] sm:text-[11px] font-kit-body font-bold text-[var(--text)] tracking-tight whitespace-nowrap overflow-hidden text-ellipsis w-full">
              {def.name.split(' ')[0]}
            </div>
            <div
              className={`text-[9.5px] sm:text-[10px] font-kit-display flex items-center ${
                isPetRow ? 'justify-start' : 'justify-center'
              } gap-0.5 tabular-nums ${
                isIncapacitated
                  ? 'text-[var(--danger)]'
                  : isPlaced
                    ? 'text-[var(--success)]'
                    : 'text-[var(--primary)]'
              }`}
            >
              {isIncapacitated ? (
                'Caído'
              ) : isPlaced ? (
                'Em jogo'
              ) : (
                <>
                  <FieldCoinIcon className="w-2.5 h-2.5 shrink-0" />
                  <span>{def.cost}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </button>
    );
  };

  const hasReadyInIds = (ids: string[]) =>
    ids.some((id) => {
      if (upgradeReadyUnitIds.includes(id)) return true;
      const u = ownedUnits.find((ou) => ou.instanceId === id);
      return Boolean(u && isUnitXpUpgradeReady(u));
    });

  const fullDockSections = (
    <>
      <div className={isVertical ? 'space-y-1.5' : 'pointer-events-auto rounded-[16px] border border-white/15 bg-[var(--panel)]/95 backdrop-blur-md p-2 space-y-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.4)]'}>
        <div className="flex items-center justify-between px-0.5 text-[10px] font-kit-body font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
          <span>Time Ativo</span>
          <span className="font-kit-display text-[11px] tabular-nums">
            {teamUnitIds.length}/{MAX_TEAM_SLOTS}
          </span>
        </div>
        <div
          className={
            isVertical
              ? 'btd-landscape-dock-vertical-grid grid grid-cols-2 gap-x-2 gap-y-2.5'
              : 'grid grid-cols-6 gap-1.5'
          }
          aria-label="Time ativo de 6 personagens"
        >
          {Array.from({ length: MAX_TEAM_SLOTS }).map((_, idx) =>
            renderUnitSlot(teamUnitIds[idx], idx, false),
          )}
        </div>
      </div>

      {/* 3 Optional Special Team Slots (Elementares & Heróis) */}
      <div
        className={
          isVertical
            ? 'pt-2 border-t border-white/10 space-y-1.5'
            : 'pointer-events-auto rounded-[14px] border border-white/15 bg-[var(--panel-dark)]/90 backdrop-blur-md px-2 py-1.5 space-y-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.35)]'
        }
        aria-label="Espaços especiais do time ativo"
      >
        <div className="flex items-center justify-between px-0.5 text-[10px] font-kit-body text-[var(--secondary)]">
          <span className="flex items-center gap-1 font-extrabold uppercase tracking-wider">
            <FieldStarIcon className="w-2.5 h-2.5" />
            <StrokeText className="text-[10px] text-[var(--secondary)]" strokeWidth={1}>
              Especiais
            </StrokeText>
          </span>
          <span className="font-kit-display text-[11px] tabular-nums">
            {specialTeamUnitIds.length}/{MAX_SPECIAL_TEAM_SLOTS}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: MAX_SPECIAL_TEAM_SLOTS }).map((_, idx) =>
            renderUnitSlot(specialTeamUnitIds[idx], idx, true),
          )}
        </div>
      </div>

      {/* 1 Optional Pet Slot */}
      <div
        className={
          isVertical
            ? 'pt-2 border-t border-white/10 space-y-1.5'
            : 'pointer-events-auto rounded-[14px] border border-white/15 bg-[var(--panel-dark)]/90 backdrop-blur-md px-2 py-1.5 space-y-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.35)]'
        }
        aria-label="Espaço de Pet do time ativo"
      >
        <div className="flex items-center justify-between px-0.5 text-[10px] font-kit-body text-[var(--primary)]">
          <span className="flex items-center gap-1 font-extrabold uppercase tracking-wider">
            <FieldStarIcon className="w-2.5 h-2.5" />
            <StrokeText className="text-[10px] text-[var(--primary)]" strokeWidth={1}>
              PET
            </StrokeText>
          </span>
          <span className="font-kit-display text-[11px] tabular-nums">
            {petTeamUnitIds.length}/{MAX_PET_TEAM_SLOTS}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1">
          {Array.from({ length: MAX_PET_TEAM_SLOTS }).map((_, idx) =>
            renderUnitSlot(petTeamUnitIds[idx], idx, true, true),
          )}
        </div>
      </div>
    </>
  );

  if (isVertical) {
    return <div className="flex flex-col gap-2">{fullDockSections}</div>;
  }

  const tabs: {
    id: 'team' | 'special' | 'pet';
    label: string;
    hasReady: boolean;
  }[] = [
    {
      id: 'team',
      label: `Time (${MAX_TEAM_SLOTS})`,
      hasReady: hasReadyInIds(teamUnitIds),
    },
    {
      id: 'special',
      label: `Especiais (${MAX_SPECIAL_TEAM_SLOTS})`,
      hasReady: hasReadyInIds(specialTeamUnitIds),
    },
    {
      id: 'pet',
      label: 'Pet',
      hasReady: hasReadyInIds(petTeamUnitIds),
    },
  ];

  return (
    <>
      {/* Mobile Portrait (<768px): Compact tab pills + single active strip */}
      <div className="flex flex-col gap-1.5 md:hidden">
        <div
          role="tablist"
          aria-label="Categorias do time"
          className="pointer-events-auto grid grid-cols-3 gap-1.5"
        >
          {tabs.map((tab) => {
            const active = mobilePortraitTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  triggerHaptic(12);
                  soundEngine.playTap();
                  setMobilePortraitTab(tab.id);
                }}
                className={`relative min-h-[40px] px-2 rounded-[10px] border font-kit-display text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? tab.id === 'special'
                      ? 'bg-[var(--secondary)]/25 border-[var(--secondary)] text-[var(--text)]'
                      : 'bg-[var(--primary)]/20 border-[var(--primary)] text-[var(--primary)]'
                    : 'bg-[var(--panel-dark)]/90 border-white/15 text-[var(--text-muted)] hover:bg-[var(--panel)]'
                }`}
              >
                <span className="truncate">{tab.label}</span>
                {tab.hasReady && (
                  <span
                    className="w-2 h-2 rounded-full bg-[var(--success)] shrink-0"
                    aria-label="Melhoria disponível"
                  />
                )}
              </button>
            );
          })}
        </div>

        {mobilePortraitTab === 'team' && (
          <div
            className="pointer-events-auto rounded-[16px] border border-white/15 bg-[var(--panel)]/95 backdrop-blur-md p-2 flex items-stretch gap-2 overflow-x-auto snap-x snap-mandatory custom-scroll shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
            aria-label="Time ativo de 6 personagens"
          >
            {Array.from({ length: MAX_TEAM_SLOTS }).map((_, idx) =>
              renderUnitSlot(teamUnitIds[idx], idx, false),
            )}
          </div>
        )}

        {mobilePortraitTab === 'special' && (
          <div
            className="pointer-events-auto rounded-[16px] border border-white/15 bg-[var(--panel-dark)]/95 backdrop-blur-md p-2 grid grid-cols-3 gap-2 shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
            aria-label="Espaços especiais do time ativo"
          >
            {Array.from({ length: MAX_SPECIAL_TEAM_SLOTS }).map((_, idx) =>
              renderUnitSlot(specialTeamUnitIds[idx], idx, true),
            )}
          </div>
        )}

        {mobilePortraitTab === 'pet' && (
          <div
            className="pointer-events-auto rounded-[16px] border border-white/15 bg-[var(--panel-dark)]/95 backdrop-blur-md p-2 grid grid-cols-1 gap-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
            aria-label="Espaço de Pet do time ativo"
          >
            {Array.from({ length: MAX_PET_TEAM_SLOTS }).map((_, idx) =>
              renderUnitSlot(petTeamUnitIds[idx], idx, true, true),
            )}
          </div>
        )}
      </div>

      {/* Desktop fallback if horizontal layout is rendered at >=768px */}
      <div className="hidden md:flex flex-col gap-2">{fullDockSections}</div>
    </>
  );
};
