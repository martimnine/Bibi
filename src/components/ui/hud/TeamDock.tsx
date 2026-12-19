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
      unit &&
        (isUnitXpUpgradeReady(unit) ||
          upgradeReadyUnitIds.includes(unit.instanceId)),
    );

    if (!unit || !def) {
      return (
        <div
          key={`${isSpecialSlot ? 'sp' : 'nm'}-empty-${idx}`}
          className={`${
            isSpecialSlot
              ? isVertical
                ? 'btd-landscape-dock-special-slot min-h-[48px] border-[var(--secondary)]/50 bg-[var(--panel-dark)]/70 text-[var(--secondary)]/70'
                : 'min-h-[52px] border-[var(--secondary)]/50 bg-[var(--panel-dark)]/70 text-[var(--secondary)]/70'
              : isVertical
                ? 'btd-landscape-dock-slot min-h-[60px] border-[var(--text-muted)]/35 bg-[var(--panel-dark)]/60 text-[var(--text-muted)]/50'
                : 'min-h-[64px] border-[var(--text-muted)]/35 bg-[var(--panel-dark)]/60 text-[var(--text-muted)]/50'
          } rounded-[12px] border-2 border-dashed flex items-center justify-center text-[10px] font-kit-display select-none`}
        >
          {isSpecialSlot ? `E${idx + 1}` : '—'}
        </div>
      );
    }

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
        className={`relative rounded-[12px] border-[3px] flex flex-col items-center justify-between text-center transition-all cursor-pointer active:translate-y-[2px] ${
          newlyReadyUnitIds[unit.instanceId] ? 'btd-flash-gold' : ''
        } ${
          isVertical
            ? isSpecialSlot
              ? 'btd-landscape-dock-special-slot min-h-[54px] p-1'
              : 'btd-landscape-dock-slot min-h-[62px] p-1'
            : isSpecialSlot
              ? 'min-h-[52px] min-w-[48px] px-0.5 py-1'
              : 'min-h-[64px] min-w-[48px] px-0.5 py-1'
        } ${
          isIncapacitated
            ? 'bg-[var(--panel-dark)] border-[var(--danger)] opacity-75'
            : isSelected
              ? 'bg-[var(--primary)]/20 border-[var(--primary)] ring-2 ring-[var(--primary)]/70 scale-[1.02]'
              : isPlaced
                ? xpUpgradeReady
                  ? 'bg-[var(--panel-dark)] border-[var(--primary)]'
                  : 'bg-[var(--panel-dark)]/80 border-[var(--ink)] opacity-80 hover:opacity-100'
                : isSpecialSlot
                  ? xpUpgradeReady
                    ? 'bg-[var(--panel-dark)] border-[var(--primary)]'
                    : 'bg-[var(--panel-dark)] hover:bg-[var(--secondary)]/20 border-[var(--secondary)]'
                  : xpUpgradeReady
                    ? 'bg-[var(--panel-dark)] border-[var(--primary)]'
                    : 'bg-[var(--panel-dark)] hover:bg-[var(--secondary)]/20 border-[var(--ink)]'
        }`}
        style={{ boxShadow: '0 3px 0 var(--ink)' }}
      >
        <div className="relative flex items-center justify-center">
          <div className="rounded-full bg-[var(--panel)] border-2 border-[var(--ink)] p-0.5 flex items-center justify-center overflow-hidden">
            <CreatureImage
              characterId={def.id}
              name={def.name}
              tipo="icone"
              size={isVertical ? (isSpecialSlot ? 30 : 36) : isSpecialSlot ? 28 : 34}
              fallbackColor={def.primaryColor}
              grayscale={isPlaced || isIncapacitated}
            />
          </div>
          {copyIndexInTeam > 0 && (
            <span className="absolute -top-0.5 -left-1.5 px-1 rounded-full bg-[var(--secondary)] border border-[var(--ink)] text-[var(--text)] text-[8px] font-kit-display">
              #{copyIndexInTeam}
            </span>
          )}
          {xpUpgradeReady && !isIncapacitated && (
            <span
              className={`absolute -bottom-1 -right-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[var(--primary)] text-[var(--ink)] border-2 border-[var(--ink)] text-[8px] font-kit-display transition-transform ${
                newlyReadyUnitIds[unit.instanceId] ? 'scale-110' : ''
              }`}
              title="Melhoria disponível — clique no personagem"
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--ink)] opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[var(--ink)]" />
              </span>
              <span>↑</span>
            </span>
          )}
          {isPlaced && !isIncapacitated && (
            <span
              className="absolute -top-0.5 -right-1.5 w-4 h-4 rounded-full bg-[var(--success)] text-[var(--ink)] border border-[var(--ink)] flex items-center justify-center"
              title="Em campo"
            >
              <Check className="w-2.5 h-2.5 stroke-[3]" />
            </span>
          )}
          {isIncapacitated && (
            <span
              className="absolute -top-0.5 -right-1.5 px-1 rounded-full bg-[var(--danger)] border border-[var(--ink)] text-[var(--text)] text-[8px] font-kit-display"
              title="Incapacitado até a próxima onda"
            >
              KO
            </span>
          )}
        </div>

        {(showHpBar || showShieldBar) && (
          <div className="w-full px-1 mt-0.5 space-y-0.5">
            {showShieldBar && (
              <div className="w-full h-1.5 rounded-full bg-[var(--ink)] overflow-hidden border border-[var(--ink)]">
                <div
                  className="h-full bg-[var(--secondary)]"
                  style={{ width: `${Math.round(shieldRatio * 100)}%` }}
                />
              </div>
            )}
            {showHpBar && (
              <div className="w-full h-1.5 rounded-full bg-[var(--ink)] overflow-hidden border border-[var(--ink)]">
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

        <div className="flex items-center justify-center gap-0.5 text-[var(--primary)] my-0.5">
          {Array.from({ length: unit.starLevel }).map((_, i) => (
            <FieldStarIcon key={i} className="w-2 h-2" />
          ))}
        </div>

        <div className="w-full leading-none space-y-0.5 min-w-0">
          <div className="text-[9.5px] min-[390px]:text-[10px] sm:text-[11px] font-kit-body font-bold text-[var(--text)] tracking-tighter whitespace-nowrap overflow-hidden text-center w-full">
            {def.name.split(' ')[0]}
          </div>
          <div
            className={`text-[10px] sm:text-[11px] font-kit-display flex items-center justify-center gap-0.5 tabular-nums ${
              isIncapacitated
                ? 'text-[var(--danger)]'
                : isPlaced
                  ? 'text-[var(--text-muted)]'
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
      <div
        className={
          isVertical
            ? 'btd-landscape-dock-vertical-grid grid grid-cols-2 gap-1.5'
            : 'pointer-events-auto rounded-[18px] border-[3px] border-[var(--ink)] bg-[var(--panel)] p-1.5 grid grid-cols-6 gap-1 sm:gap-1.5'
        }
        style={!isVertical ? { boxShadow: '0 6px 0 var(--ink)' } : undefined}
        aria-label="Time ativo de 6 personagens"
      >
        {Array.from({ length: MAX_TEAM_SLOTS }).map((_, idx) =>
          renderUnitSlot(teamUnitIds[idx], idx, false),
        )}
      </div>

      {/* 3 Optional Special Team Slots (Elementares & Heróis) */}
      <div
        className={
          isVertical
            ? 'pt-1.5 border-t-2 border-[var(--ink)] space-y-1'
            : 'pointer-events-auto rounded-[14px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] px-1.5 py-1 space-y-1'
        }
        style={!isVertical ? { boxShadow: '0 4px 0 var(--ink)' } : undefined}
        aria-label="Espaços especiais do time ativo"
      >
        <div className="flex items-center justify-between px-0.5 text-[10px] font-kit-body text-[var(--secondary)]">
          <span className="flex items-center gap-1 font-bold uppercase tracking-wider">
            <FieldStarIcon className="w-2.5 h-2.5" />
            <StrokeText className="text-[10px] text-[var(--secondary)]" strokeWidth={1}>
              Especiais
            </StrokeText>
          </span>
          <span className="font-kit-display text-[11px] tabular-nums">
            {specialTeamUnitIds.length}/{MAX_SPECIAL_TEAM_SLOTS}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: MAX_SPECIAL_TEAM_SLOTS }).map((_, idx) =>
            renderUnitSlot(specialTeamUnitIds[idx], idx, true),
          )}
        </div>
      </div>

      {/* 1 Optional Pet Slot */}
      <div
        className={
          isVertical
            ? 'pt-1.5 border-t-2 border-[var(--ink)] space-y-1'
            : 'pointer-events-auto rounded-[14px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] px-1.5 py-1 space-y-1'
        }
        style={!isVertical ? { boxShadow: '0 4px 0 var(--ink)' } : undefined}
        aria-label="Espaço de Pet do time ativo"
      >
        <div className="flex items-center justify-between px-0.5 text-[10px] font-kit-body text-[var(--primary)]">
          <span className="flex items-center gap-1 font-bold uppercase tracking-wider">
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
            renderUnitSlot(petTeamUnitIds[idx], idx, true),
          )}
        </div>
      </div>
    </>
  );

  if (isVertical) {
    return <div className="flex flex-col gap-1.5">{fullDockSections}</div>;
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
                className={`relative min-h-[44px] px-2 rounded-[12px] border-[3px] border-[var(--ink)] font-kit-display text-xs flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  active
                    ? tab.id === 'special'
                      ? 'bg-[var(--secondary)] text-[var(--text)]'
                      : 'bg-[var(--primary)] text-[var(--ink)]'
                    : 'bg-[var(--panel-dark)] text-[var(--text-muted)] hover:bg-[var(--panel)]'
                }`}
                style={{ boxShadow: '0 3px 0 var(--ink)' }}
              >
                <span className="truncate">{tab.label}</span>
                {tab.hasReady && (
                  <span
                    className="w-2 h-2 rounded-full bg-[var(--success)] border border-[var(--ink)] shrink-0"
                    aria-label="Melhoria disponível"
                  />
                )}
              </button>
            );
          })}
        </div>

        {mobilePortraitTab === 'team' && (
          <div
            className="pointer-events-auto rounded-[18px] border-[3px] border-[var(--ink)] bg-[var(--panel)] p-1.5 grid grid-cols-6 gap-1"
            style={{ boxShadow: '0 6px 0 var(--ink)' }}
            aria-label="Time ativo de 6 personagens"
          >
            {Array.from({ length: MAX_TEAM_SLOTS }).map((_, idx) =>
              renderUnitSlot(teamUnitIds[idx], idx, false),
            )}
          </div>
        )}

        {mobilePortraitTab === 'special' && (
          <div
            className="pointer-events-auto rounded-[18px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-1.5 grid grid-cols-3 gap-1.5"
            style={{ boxShadow: '0 6px 0 var(--ink)' }}
            aria-label="Espaços especiais do time ativo"
          >
            {Array.from({ length: MAX_SPECIAL_TEAM_SLOTS }).map((_, idx) =>
              renderUnitSlot(specialTeamUnitIds[idx], idx, true),
            )}
          </div>
        )}

        {mobilePortraitTab === 'pet' && (
          <div
            className="pointer-events-auto rounded-[18px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-1.5 grid grid-cols-1 gap-1.5"
            style={{ boxShadow: '0 6px 0 var(--ink)' }}
            aria-label="Espaço de Pet do time ativo"
          >
            {Array.from({ length: MAX_PET_TEAM_SLOTS }).map((_, idx) =>
              renderUnitSlot(petTeamUnitIds[idx], idx, true),
            )}
          </div>
        )}
      </div>

      {/* Desktop fallback if horizontal layout is rendered at >=768px */}
      <div className="hidden md:flex flex-col gap-1.5">{fullDockSections}</div>
    </>
  );
};
