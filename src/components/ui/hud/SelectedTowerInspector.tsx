import React, { useEffect, useRef, useState } from 'react';
import { LocateFixed, X } from 'lucide-react';
import {
  FieldGravityPulseIcon,
  FieldPromoteIcon,
  FieldRecallIcon,
  FieldRescueLassoIcon,
  FieldShieldIcon,
  FieldStarIcon,
} from '../icons/FieldNotebookIcons';
import { Badge, BarFill, GameButton, StrokeText } from '../kit';
import {
  COFRELO_ECONOMY_CONFIG,
  PROMOTE_TIER2_COST,
  PROMOTE_TIER3_COST,
  TARGETING_LABELS,
  UNIT_CATEGORY_META,
  computeCofreloDividend,
  isSpecialUnitCategory,
} from '../../../game/constants';
import { EVOLVED_DOBRIM_CONFIG } from '../../../game/data/powerEvolutionsConfig';
import {
  computeEffectiveUnitStats,
  computeSupportAuraForSlot,
  getCharacterDef,
  getEffectiveActivatableKind,
  getEffectiveMaxEnergy,
  getEffectivePowerEvolution,
  getEffectiveSpecialPowerInfo,
  getUnitCategory,
  isCipoalhoV2Active,
  isPactarioContractEnabled,
  isUnitXpUpgradeReady,
} from '../../../game/rules';
import { getWeatherTowerModifierInfo } from '../../../game/rules/weatherRules';
import { CreatureImage } from '../../../game/creatureArt';
import type { RescueSelectionState } from '../../../game/useGameController';
import type {
  ActiveSynergy,
  OwnedUnit,
  PlacedTower,
  StageId,
  TargetingMode,
} from '../../../types/game';

interface SelectedTowerInspectorProps {
  selectedSlotId: string | null;
  stageId?: StageId;
  placedTowers: PlacedTower[];
  ownedUnits: OwnedUnit[];
  synergies: ActiveSynergy[];
  gold: number;
  activeForms?: Record<string, number>;
  rescueSelection?: RescueSelectionState | null;
  eligibleRescueTargetIds?: string[];
  deferredPowerEvoIds?: string[];
  onPromoteTower: (slotId: string) => void;
  onEvolveUnitByXp?: (instanceId: string) => void;
  onChoosePowerEvolution?: (instanceId: string, evolutionId: string) => void;
  onDeferPowerEvolution?: (instanceId: string) => void;
  onReviewPowerEvolution?: (instanceId: string) => void;
  onActivateGravityCall: (slotId: string) => void;
  onStartRescueFlow?: (slotId: string) => void;
  onSelectRescueTarget?: (targetSlotId: string) => void;
  onCancelRescueFlow?: () => void;
  onSetTargeting: (slotId: string, mode: TargetingMode) => void;
  onRemoveTower: (slotId: string) => void;
  onFocusTower?: (slotId: string) => void;
  onClearSlotSelection: () => void;
}

const ALL_TARGETING: TargetingMode[] = ['first', 'strong', 'last', 'close'];

export const SelectedTowerInspector: React.FC<SelectedTowerInspectorProps> = ({
  selectedSlotId,
  stageId,
  placedTowers,
  ownedUnits,
  synergies,
  gold,
  activeForms,
  rescueSelection,
  eligibleRescueTargetIds = [],
  deferredPowerEvoIds,
  onPromoteTower,
  onEvolveUnitByXp,
  onChoosePowerEvolution,
  onDeferPowerEvolution,
  onReviewPowerEvolution,
  onActivateGravityCall,
  onStartRescueFlow,
  onSelectRescueTarget,
  onCancelRescueFlow,
  onSetTargeting,
  onRemoveTower,
  onFocusTower,
  onClearSlotSelection,
}) => {
  const [localDeferredPowerIds, setLocalDeferredPowerIds] = useState<string[]>([]);
  const [hpFlashing, setHpFlashing] = useState(false);
  const selectedTower = selectedSlotId
    ? placedTowers.find((t) => t.slotId === selectedSlotId)
    : undefined;
  const selectedTowerUnit = selectedTower
    ? ownedUnits.find((u) => u.instanceId === selectedTower.unitInstanceId)
    : undefined;
  const selectedTowerDef = selectedTower
    ? getCharacterDef(selectedTower.characterId)
    : undefined;
  const prevTowerHpRef = useRef<{ slotId: string; hp: number } | null>(null);

  useEffect(() => {
    if (!selectedTower) {
      prevTowerHpRef.current = null;
      setHpFlashing(false);
      return;
    }
    const prev = prevTowerHpRef.current;
    prevTowerHpRef.current = {
      slotId: selectedTower.slotId,
      hp: selectedTower.hp,
    };
    if (
      prev &&
      prev.slotId === selectedTower.slotId &&
      selectedTower.hp < prev.hp
    ) {
      setHpFlashing(true);
      const timer = setTimeout(() => setHpFlashing(false), 350);
      return () => clearTimeout(timer);
    }
    if (!prev || prev.slotId !== selectedTower.slotId) {
      setHpFlashing(false);
    }
  }, [selectedTower?.slotId, selectedTower?.hp]);

  if (!selectedTower || !selectedTowerDef || !selectedTowerUnit) {
    return null;
  }

  const category = getUnitCategory(selectedTowerDef);
  const categoryMeta = UNIT_CATEGORY_META[category];
  const weatherModifier = getWeatherTowerModifierInfo(
    stageId,
    selectedTowerDef.elementLabel,
  );
  const speciesCopies = ownedUnits.filter(
    (u) => u.characterId === selectedTowerDef.id,
  );
  const copyIndex = speciesCopies.findIndex(
    (u) => u.instanceId === selectedTowerUnit.instanceId,
  );

  const selectedTowerAura = computeSupportAuraForSlot(
    selectedTower.slotId,
    placedTowers,
    ownedUnits,
  );
  const speedBuff =
    ((selectedTower.speedBuffTimer ?? 0) > 0
      ? (selectedTower.speedBuffAmount ?? 0)
      : 0) +
    ((selectedTower.catalystBuffTimer ?? 0) > 0
      ? (selectedTower.catalystBuffAmount ?? 0)
      : 0) +
    ((selectedTower.impulseBuffTimer ?? 0) > 0
      ? (selectedTower.impulseBuffAmount ?? 0)
      : 0);
  const cadenceDebuff =
    (selectedTower.cadenceDebuffTimer ?? 0) > 0
      ? (selectedTower.cadenceDebuffAmount ?? 0)
      : 0;
  const auraInterferenceTimer = Math.max(
    0,
    selectedTower.auraInterferenceTimer ?? 0,
  );
  const selectedTowerStats = computeEffectiveUnitStats(
    selectedTowerDef,
    selectedTowerUnit.starLevel,
    synergies,
    selectedTowerAura,
    speedBuff,
    cadenceDebuff,
  );
  const promoteCost =
    selectedTowerUnit.starLevel === 1
      ? PROMOTE_TIER2_COST
      : selectedTowerUnit.starLevel === 2
        ? PROMOTE_TIER3_COST
        : 0;
  const xpUpgradeReady = isUnitXpUpgradeReady(selectedTowerUnit);
  const effectiveDeferredIds = deferredPowerEvoIds ?? localDeferredPowerIds;
  const powerEvoDeferred = effectiveDeferredIds.includes(
    selectedTowerUnit.instanceId,
  );

  const shieldValue = Math.max(0, selectedTower.shield ?? 0);
  const maxShieldValue = Math.max(0, selectedTower.maxShield ?? 0);
  const hasCouracaPassive =
    selectedTowerDef.passiveTrait?.kind === 'couraca_cratera';
  const hasWaxShield =
    !hasCouracaPassive &&
    !selectedTower.incapacitated &&
    (selectedTower.waxShieldTimer ?? 0) > 0 &&
    shieldValue > 0;
  const specialInfo = getEffectiveSpecialPowerInfo(
    selectedTowerUnit,
    selectedTowerDef,
    activeForms,
  );
  const effectiveMaxEnergy = getEffectiveMaxEnergy(
    selectedTowerUnit,
    selectedTowerDef,
    activeForms,
  );
  const effectivePowerEvolution = getEffectivePowerEvolution(
    selectedTowerDef,
    activeForms,
  );
  const isCipoalhoV2 =
    selectedTowerDef.id === 'cipoalho' && isCipoalhoV2Active(activeForms);
  const activatableKind = getEffectiveActivatableKind(selectedTowerUnit, selectedTowerDef);
  const pactarioContractEnabled =
    selectedTowerDef.id === 'pactario' &&
    isPactarioContractEnabled(selectedTowerUnit);
  const hasElasticPassive =
    selectedTowerDef.passiveTrait?.kind === 'reflexo_elastico';
  const hasCofreloPassive =
    selectedTowerDef.passiveTrait?.kind === 'fundo_reserva';
  const projectedDividend = hasCofreloPassive
    ? computeCofreloDividend(gold, selectedTowerUnit.starLevel)
    : 0;
  const maxDividendCap =
    COFRELO_ECONOMY_CONFIG.maxInterestByStar[selectedTowerUnit.starLevel] ?? 8;
  const couracaCooldown = Math.max(0, selectedTower.couracaCooldown ?? 0);
  const passiveCooldown = Math.max(0, selectedTower.passiveCooldown ?? 0);
  const hasGravityOrAnchor =
    activatableKind === 'gravity_call' || activatableKind === 'lunar_anchor';
  const isLunarAnchor = activatableKind === 'lunar_anchor';
  const hasRescueOrImpulse =
    activatableKind === 'rescue_lasso' || activatableKind === 'impulse_ribbon';
  const isImpulseRibbon = activatableKind === 'impulse_ribbon';
  const specialCooldown = Math.max(0, selectedTower.specialCooldown ?? 0);
  const tauntTimer = Math.max(0, selectedTower.tauntTimer ?? 0);
  const gravityReady =
    hasGravityOrAnchor &&
    !selectedTower.incapacitated &&
    selectedTower.energy >= effectiveMaxEnergy &&
    specialCooldown <= 0;

  const rescueRange = isImpulseRibbon
    ? EVOLVED_DOBRIM_CONFIG.castRange
    : (selectedTowerDef.specialPower?.rescueRange ?? 2.95);
  const eligibleRescueTargets = hasRescueOrImpulse
    ? placedTowers.filter(
        (t) =>
          t.slotId !== selectedTower.slotId &&
          !t.incapacitated &&
          t.hp > 0 &&
          Math.hypot(t.x - selectedTower.x, t.z - selectedTower.z) <= rescueRange,
      )
    : [];
  const rescueReady =
    hasRescueOrImpulse &&
    !selectedTower.incapacitated &&
    selectedTower.energy >= effectiveMaxEnergy &&
    specialCooldown <= 0 &&
    eligibleRescueTargets.length > 0;
  const isRescueFlowActive =
    rescueSelection?.casterSlotId === selectedTower.slotId;
  const rescueTargetTower = isRescueFlowActive && rescueSelection?.targetSlotId
    ? placedTowers.find((t) => t.slotId === rescueSelection.targetSlotId)
    : undefined;

  const hpRatio = selectedTower.hp / Math.max(1, selectedTower.maxHp);
  const hpBarTone: 'ally' | 'enemy' | 'primary' | 'success' =
    selectedTower.incapacitated || hpRatio <= 0.35
      ? 'enemy'
      : hpRatio <= 0.55
        ? 'primary'
        : 'ally';

  const triggerHaptic = (ms = 15) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="btd-popover-pop btd-landscape-inspector pointer-events-auto rounded-[20px] border-[3px] border-[var(--ink)] bg-[var(--panel)] text-[var(--text)] p-2.5 sm:p-4 flex flex-col gap-2 sm:gap-2.5 w-full md:w-80 max-h-[46dvh] md:max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain custom-scroll font-kit-body"
      style={{ boxShadow: '0 8px 0 var(--ink)' }}
      aria-label={`Inspetor de ${selectedTowerDef.name}`}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="shrink-0 w-12 h-12 rounded-xl bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] flex items-center justify-center overflow-hidden">
            <CreatureImage
              characterId={selectedTowerDef.id}
              name={selectedTowerDef.name}
              tipo="arte"
              size={44}
              fallbackColor={selectedTowerDef.primaryColor}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <StrokeText className="text-base truncate" strokeWidth={1.5}>
                {selectedTowerDef.name}
                {speciesCopies.length > 1 && copyIndex >= 0
                  ? ` #${copyIndex + 1}`
                  : ''}
              </StrokeText>
              {isSpecialUnitCategory(category) && (
                <span
                  className="px-2 py-0.5 rounded-full text-[9px] font-kit-display uppercase text-[var(--text)] border-2 border-[var(--ink)]"
                  style={{ backgroundColor: categoryMeta.color }}
                >
                  {category === 'Heróis'
                    ? 'Herói'
                    : (selectedTowerDef.elementLabel ?? 'Elementar')}
                </span>
              )}
              {weatherModifier && (
                <Badge
                  tone={weatherModifier.multiplier > 1 ? 'success' : 'danger'}
                  className="text-[9px]"
                >
                  {weatherModifier.weatherLabel} {weatherModifier.pctText}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[var(--primary)] font-semibold flex-wrap mt-0.5">
              <span
                className="inline-flex items-center gap-0.5"
                aria-label={`${selectedTowerUnit.starLevel} estrelas`}
              >
                {Array.from({ length: selectedTowerUnit.starLevel }).map((_, i) => (
                  <FieldStarIcon key={i} className="w-3 h-3" />
                ))}
              </span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--text-muted)] text-[11px] font-bold">
                {selectedTowerDef.roleLabel ?? selectedTowerDef.unitClass}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onFocusTower && (
            <button
              type="button"
              onClick={() => onFocusTower(selectedTower.slotId)}
              aria-label="Focar câmera no guardião (F)"
              title="Focar câmera no guardião (F)"
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-[12px] bg-[var(--panel-dark)] hover:bg-[var(--secondary)]/30 text-[var(--primary)] border-[3px] border-[var(--ink)] flex items-center justify-center cursor-pointer transition-colors"
              style={{ boxShadow: '0 3px 0 var(--ink)' }}
            >
              <LocateFixed className="w-4 h-4" strokeWidth={2.5} />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onCancelRescueFlow?.();
              onClearSlotSelection();
            }}
            aria-label="Fechar inspetor"
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-[12px] bg-[var(--panel-dark)] hover:bg-[var(--danger)] text-[var(--text)] border-[3px] border-[var(--ink)] flex items-center justify-center cursor-pointer transition-colors"
            style={{ boxShadow: '0 3px 0 var(--ink)' }}
          >
            <X className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Guardian HP, Shield (when applicable) — kept separate from Especial */}
      <div
        className={`rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] px-2.5 py-2 space-y-1.5 transition-all ${hpFlashing ? 'btd-flash-rose' : ''}`}
      >
        <div className="flex items-center justify-between text-xs">
          <span className="font-kit-display tracking-wide text-[var(--text)]">VIDA</span>
          <span
            className={`font-kit-display tabular-nums ${
              selectedTower.incapacitated
                ? 'text-[var(--danger)]'
                : hpRatio <= 0.35
                  ? 'text-[var(--primary)]'
                  : 'text-[var(--success)]'
            }`}
          >
            {selectedTower.hp}/{selectedTower.maxHp}
          </span>
        </div>
        <BarFill
          value={Math.max(0, selectedTower.hp)}
          max={Math.max(1, selectedTower.maxHp)}
          tone={hpBarTone}
          className="h-4"
        />

        {hasCouracaPassive && (maxShieldValue > 0 || shieldValue > 0) && (
          <div className="pt-1 space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-kit-display text-[var(--ally)] flex items-center gap-1">
                <FieldShieldIcon className="w-3 h-3" />
                <span>ESCUDO LUNAR</span>
              </span>
              <span className="font-kit-display tabular-nums text-[var(--ally)]">
                {shieldValue}/{maxShieldValue}
              </span>
            </div>
            <BarFill
              value={Math.min(shieldValue, Math.max(1, maxShieldValue))}
              max={Math.max(1, maxShieldValue)}
              tone="ally"
              className="h-3"
            />
            <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
              <span>{selectedTowerDef.passiveTrait?.name}</span>
              <span className="font-bold tabular-nums text-[var(--ally)]">
                {couracaCooldown > 0
                  ? `Recarga ${couracaCooldown.toFixed(1)}s`
                  : 'Pronta'}
              </span>
            </div>
          </div>
        )}

        {hasWaxShield && (
          <div className="pt-1 space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-kit-display text-[var(--primary)] flex items-center gap-1">
                <FieldShieldIcon className="w-3 h-3" />
                <span>ESCUDO DE CERA</span>
              </span>
              <span className="font-kit-display tabular-nums text-[var(--primary)]">
                {shieldValue}/{maxShieldValue} · {(selectedTower.waxShieldTimer ?? 0).toFixed(1)}s
              </span>
            </div>
            <BarFill
              value={Math.min(shieldValue, Math.max(1, maxShieldValue))}
              max={Math.max(1, maxShieldValue)}
              tone="primary"
              className="h-3"
            />
          </div>
        )}
      </div>

      {/* Special Power & Optional Evolution Selector */}
      <div className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] px-2.5 py-2 space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <StrokeText className="text-xs text-[var(--text)]" strokeWidth={1.5}>
            Especial: {specialInfo.specialAttackName}
          </StrokeText>
          {specialInfo.isEvolved && (
            <Badge tone="primary">Evoluído</Badge>
          )}
        </div>
        <p className="text-[11px] text-[var(--text-muted)] leading-snug">
          {specialInfo.specialDescription}
        </p>
        {specialInfo.isEvolved && specialInfo.replacesPowerName && (
          <p className="text-[10px] font-bold text-[var(--secondary)]">
            Substituiu: {specialInfo.replacesPowerName}
          </p>
        )}
        {effectivePowerEvolution && !specialInfo.isEvolved && onChoosePowerEvolution && (
          <div className="pt-1.5 border-t-2 border-[var(--ink)] space-y-1.5">
            {powerEvoDeferred ? (
              <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                <span>Evolução de poder adiada (atual mantido)</span>
                <GameButton
                  variant="secondary"
                  size="md"
                  styleVariant="sleek"
                  onClick={() => {
                    if (onReviewPowerEvolution) {
                      onReviewPowerEvolution(selectedTowerUnit.instanceId);
                    } else {
                      setLocalDeferredPowerIds((prev) =>
                        prev.filter((id) => id !== selectedTowerUnit.instanceId),
                      );
                    }
                  }}
                  className="px-3 text-xs"
                >
                  Rever
                </GameButton>
              </div>
            ) : (
              <>
                <div className="text-[10px] font-kit-display text-[var(--primary)] uppercase">
                  Evolução Opcional (substitui {effectivePowerEvolution.replacesPowerName})
                </div>
                <p className="text-[11px] text-[var(--text)] leading-snug">
                  {effectivePowerEvolution.description}
                </p>
                <div className="flex items-center gap-1.5">
                  <GameButton
                    variant="primary"
                    size="md"
                    styleVariant="sleek"
                    onClick={() => {
                      triggerHaptic(20);
                      onChoosePowerEvolution(
                        selectedTowerUnit.instanceId,
                        effectivePowerEvolution.id,
                      );
                    }}
                    className="flex-1 px-3 text-xs"
                  >
                    Evoluir para {effectivePowerEvolution.name}
                  </GameButton>
                  <GameButton
                    variant="secondary"
                    size="md"
                    styleVariant="sleek"
                    onClick={() => {
                      triggerHaptic(15);
                      if (onDeferPowerEvolution) {
                        onDeferPowerEvolution(selectedTowerUnit.instanceId);
                      } else {
                        setLocalDeferredPowerIds((prev) =>
                          prev.includes(selectedTowerUnit.instanceId)
                            ? prev
                            : [...prev, selectedTowerUnit.instanceId],
                        );
                      }
                    }}
                    className="min-h-[44px] min-w-[44px] px-3 text-xs"
                  >
                    Adiar
                  </GameButton>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Activatable Gravity Call / Âncora Lunar Button (Lunálito) */}
      {hasGravityOrAnchor && (
        <GameButton
          variant={isLunarAnchor ? 'secondary' : 'primary'}
          size="md"
          styleVariant="sleek"
          disabled={!gravityReady}
          onClick={() => {
            triggerHaptic(20);
            onActivateGravityCall(selectedTower.slotId);
          }}
          icon={<FieldGravityPulseIcon className="w-4 h-4" />}
          className="w-full text-xs"
        >
          {tauntTimer > 0 && !isLunarAnchor
            ? `Chamado ativo (${tauntTimer.toFixed(1)}s)`
            : specialCooldown > 0
              ? `${isLunarAnchor ? 'Âncora' : 'Chamado'} em recarga (${specialCooldown.toFixed(1)}s)`
              : gravityReady
                ? isLunarAnchor
                  ? 'Ativar Âncora Lunar'
                  : 'Ativar Chamado da Gravidade'
                : `${isLunarAnchor ? 'Âncora' : 'Chamado'} (${Math.floor(selectedTower.energy)}/${effectiveMaxEnergy})`}
        </GameButton>
      )}

      {/* Activatable Rescue Lasso / Fita de Impulso Flow (Dobrim) */}
      {hasRescueOrImpulse && !isRescueFlowActive && (
        <GameButton
          variant={isImpulseRibbon ? 'danger' : 'secondary'}
          size="md"
          styleVariant="sleek"
          disabled={!rescueReady}
          onClick={() => {
            triggerHaptic(15);
            onStartRescueFlow?.(selectedTower.slotId);
          }}
          icon={<FieldRescueLassoIcon className="w-4 h-4" />}
          className="w-full text-xs"
        >
          {specialCooldown > 0
            ? `${isImpulseRibbon ? 'Fita' : 'Laço'} em recarga (${specialCooldown.toFixed(1)}s)`
            : selectedTower.energy < effectiveMaxEnergy
              ? `${isImpulseRibbon ? 'Fita' : 'Laço'} (${Math.floor(selectedTower.energy)}/${effectiveMaxEnergy})`
              : eligibleRescueTargets.length === 0
                ? 'Sem aliado ao alcance'
                : isImpulseRibbon
                  ? 'Ativar Fita de Impulso'
                  : 'Ativar Laço de Resgate'}
        </GameButton>
      )}

      {hasRescueOrImpulse && isRescueFlowActive && (
        <div
          className={`rounded-[14px] border-[3px] p-2.5 space-y-2 bg-[var(--panel-dark)] ${
            isImpulseRibbon ? 'border-[var(--danger)]' : 'border-[var(--secondary)]'
          }`}
        >
          {isImpulseRibbon ? (
            <>
              <div className="text-xs font-kit-display text-[var(--text)]">
                Escolha 1 aliado próximo no tabuleiro ou abaixo para impulsionar:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {placedTowers
                  .filter((t) => eligibleRescueTargetIds.includes(t.slotId))
                  .map((ally) => {
                    const allyDef = getCharacterDef(ally.characterId);
                    return (
                      <GameButton
                        key={ally.slotId}
                        variant="danger"
                        size="md"
                        styleVariant="sleek"
                        onClick={() => {
                          triggerHaptic(15);
                          onSelectRescueTarget?.(ally.slotId);
                        }}
                        className="px-2.5 text-xs"
                      >
                        {allyDef.name} ({ally.hp}/{ally.maxHp})
                      </GameButton>
                    );
                  })}
              </div>
            </>
          ) : !rescueSelection?.targetSlotId ? (
            <>
              <div className="text-xs font-kit-display text-[var(--text)]">
                Passo 1/2: Escolha um aliado próximo no tabuleiro ou abaixo:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {placedTowers
                  .filter((t) => eligibleRescueTargetIds.includes(t.slotId))
                  .map((ally) => {
                    const allyDef = getCharacterDef(ally.characterId);
                    return (
                      <GameButton
                        key={ally.slotId}
                        variant="secondary"
                        size="md"
                        styleVariant="sleek"
                        onClick={() => {
                          triggerHaptic(15);
                          onSelectRescueTarget?.(ally.slotId);
                        }}
                        className="px-3 text-xs"
                      >
                        {allyDef.name} ({ally.hp}/{ally.maxHp})
                      </GameButton>
                    );
                  })}
              </div>
            </>
          ) : (
            <div className="text-xs font-kit-body font-bold text-[var(--secondary)] leading-snug">
              Passo 2/2: Toque em um tile verde livre no mapa para resgatar{' '}
              <span className="text-[var(--text)]">
                {rescueTargetTower
                  ? getCharacterDef(rescueTargetTower.characterId).name
                  : 'o aliado'}
              </span>
              .
            </div>
          )}
          <div className="flex items-center gap-1.5">
            {!isImpulseRibbon && rescueSelection?.targetSlotId && (
              <GameButton
                variant="secondary"
                size="md"
                styleVariant="sleek"
                onClick={() => {
                  triggerHaptic(15);
                  onStartRescueFlow?.(selectedTower.slotId);
                }}
                className="flex-1 px-2.5 text-xs"
              >
                Trocar alvo
              </GameButton>
            )}
            <GameButton
              variant="danger"
              size="md"
              styleVariant="sleek"
              onClick={() => {
                triggerHaptic(15);
                onCancelRescueFlow?.();
              }}
              className="flex-1 px-2.5 text-xs"
            >
              {isImpulseRibbon ? 'Cancelar impulso' : 'Cancelar resgate'}
            </GameButton>
          </div>
        </div>
      )}

      {/* Active Combat States, Buffs, Debuffs & Special Readiness */}
      {(((selectedTower.camouflageTimer ?? 0) > 0 && !selectedTower.incapacitated) ||
        ((selectedTower.catalystBuffTimer ?? 0) > 0 && !selectedTower.incapacitated) ||
        (hasElasticPassive && Boolean(selectedTowerDef.passiveTrait)) ||
        (hasCofreloPassive && Boolean(selectedTowerDef.passiveTrait)) ||
        (cadenceDebuff > 0 && !selectedTower.incapacitated) ||
        (auraInterferenceTimer > 0 && !selectedTower.incapacitated) ||
        ((selectedTower.hatchShieldTimer ?? 0) > 0 &&
          (selectedTower.hatchBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated) ||
        ((selectedTower.sonicShellTimer ?? 0) > 0 &&
          (selectedTower.sonicBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated) ||
        ((selectedTower.breezeDeflectTimer ?? 0) > 0 &&
          (selectedTower.breezeBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated) ||
        ((selectedTower.dewMistTimer ?? 0) > 0 &&
          (selectedTower.dewBlocksRemaining ?? 0) > 0 &&
          !selectedTower.incapacitated) ||
        ((selectedTower.impulseBuffTimer ?? 0) > 0 && !selectedTower.incapacitated) ||
        selectedTower.incapacitated ||
        effectiveMaxEnergy > 0 ||
        isCipoalhoV2 ||
        selectedTowerDef.id === 'pactario') && (
        <div className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] px-2.5 py-2 space-y-1 text-[11px]">
          {(selectedTower.camouflageTimer ?? 0) > 0 && !selectedTower.incapacitated && (
            <div className="flex items-center justify-between text-[var(--secondary)] pt-0.5">
              <span>Camuflagem Ativa</span>
              <span className="font-kit-display tabular-nums">
                {(selectedTower.camouflageTimer ?? 0).toFixed(1)}s
              </span>
            </div>
          )}

          {(selectedTower.catalystBuffTimer ?? 0) > 0 && !selectedTower.incapacitated && (
            <div className="flex items-center justify-between text-[var(--success)] pt-0.5">
              <span>Catalisador de Bancada</span>
              <span className="font-kit-display tabular-nums">
                +{Math.round((selectedTower.catalystBuffAmount ?? 0) * 100)}% vel. ({(selectedTower.catalystBuffTimer ?? 0).toFixed(1)}s)
              </span>
            </div>
          )}

          {hasElasticPassive && selectedTowerDef.passiveTrait && (
            <div className="flex items-center justify-between text-[var(--secondary)] pt-0.5">
              <span>Passiva · {selectedTowerDef.passiveTrait.name}</span>
              <span className="font-kit-display tabular-nums">
                {passiveCooldown > 0
                  ? `Recarga ${passiveCooldown.toFixed(1)}s`
                  : 'Pronta'}
              </span>
            </div>
          )}

          {hasCofreloPassive && selectedTowerDef.passiveTrait && (
            <div className="flex flex-wrap items-center justify-between text-[var(--primary)] pt-0.5 gap-x-2 gap-y-0.5">
              <span>Passiva · {selectedTowerDef.passiveTrait.name}</span>
              <span className="font-kit-display tabular-nums whitespace-nowrap">
                {selectedTower.incapacitated
                  ? 'Suspensa (incapacitado)'
                  : `+${projectedDividend} / máx ${maxDividendCap} Ouro · +${COFRELO_ECONOMY_CONFIG.captureBonusGold}/cap`}
              </span>
            </div>
          )}

          {cadenceDebuff > 0 && !selectedTower.incapacitated && (
            <div className="flex items-center justify-between text-[var(--primary)] pt-0.5">
              <span>Pulso de Ruído · Cadência</span>
              <span className="font-kit-display tabular-nums">
                -{Math.round(cadenceDebuff * 100)}% ({(selectedTower.cadenceDebuffTimer ?? 0).toFixed(1)}s)
              </span>
            </div>
          )}

          {auraInterferenceTimer > 0 && !selectedTower.incapacitated && (
            <div className="flex items-center justify-between text-[var(--text-muted)] pt-0.5">
              <span>Ruptura de Aura · Passivas locais</span>
              <span className="font-kit-display tabular-nums">
                -{Math.round((selectedTower.auraInterferenceAmount ?? 0.4) * 100)}% ({auraInterferenceTimer.toFixed(1)}s)
              </span>
            </div>
          )}

          {(selectedTower.hatchShieldTimer ?? 0) > 0 &&
            (selectedTower.hatchBlocksRemaining ?? 0) > 0 &&
            !selectedTower.incapacitated && (
              <div className="flex items-center justify-between text-[var(--primary)] pt-0.5">
                <span>Escotilha Blindada</span>
                <span className="font-kit-display tabular-nums">
                  {selectedTower.hatchBlocksRemaining} bloq. ({(selectedTower.hatchShieldTimer ?? 0).toFixed(1)}s)
                </span>
              </div>
            )}

          {(selectedTower.sonicShellTimer ?? 0) > 0 &&
            (selectedTower.sonicBlocksRemaining ?? 0) > 0 &&
            !selectedTower.incapacitated && (
              <div className="flex items-center justify-between text-[var(--secondary)] pt-0.5">
                <span>Casco Ressonante</span>
                <span className="font-kit-display tabular-nums">
                  {selectedTower.sonicBlocksRemaining} proj. ({(selectedTower.sonicShellTimer ?? 0).toFixed(1)}s)
                </span>
              </div>
            )}

          {(selectedTower.breezeDeflectTimer ?? 0) > 0 &&
            (selectedTower.breezeBlocksRemaining ?? 0) > 0 &&
            !selectedTower.incapacitated && (
              <div className="flex items-center justify-between text-[var(--success)] pt-0.5">
                <span>Brisa de Desvio</span>
                <span className="font-kit-display tabular-nums">
                  {selectedTower.breezeBlocksRemaining} desvio ({(selectedTower.breezeDeflectTimer ?? 0).toFixed(1)}s)
                </span>
              </div>
            )}

          {(selectedTower.dewMistTimer ?? 0) > 0 &&
            (selectedTower.dewBlocksRemaining ?? 0) > 0 &&
            !selectedTower.incapacitated && (
              <div className="flex items-center justify-between text-[var(--secondary)] pt-0.5">
                <span>Nuvem de Orvalho</span>
                <span className="font-kit-display tabular-nums">
                  {selectedTower.dewBlocksRemaining} bloq. ({(selectedTower.dewMistTimer ?? 0).toFixed(1)}s)
                </span>
              </div>
            )}

          {(selectedTower.impulseBuffTimer ?? 0) > 0 && !selectedTower.incapacitated && (
            <div className="flex items-center justify-between text-[var(--danger)] pt-0.5">
              <span>Fita de Impulso</span>
              <span className="font-kit-display tabular-nums">
                +{Math.round((selectedTower.impulseBuffAmount ?? 0) * 100)}% vel. ({(selectedTower.impulseBuffTimer ?? 0).toFixed(1)}s)
              </span>
            </div>
          )}

          {(selectedTower.incapacitated ||
            effectiveMaxEnergy > 0 ||
            isCipoalhoV2 ||
            selectedTowerDef.id === 'pactario') && (
            <div className="flex items-center justify-between text-[var(--text-muted)] pt-0.5">
              <span className="tabular-nums">
                {selectedTower.incapacitated
                  ? 'Incapacitado · volta na próxima onda'
                  : effectiveMaxEnergy > 0
                    ? `Energia Especial: ${Math.floor(selectedTower.energy)}/${effectiveMaxEnergy}`
                    : isCipoalhoV2
                      ? specialCooldown > 0
                        ? `${specialInfo.specialAttackName}: Recarga ${specialCooldown.toFixed(1)}s`
                        : `${specialInfo.specialAttackName}: Pronto (recarga 10s)`
                      : pactarioContractEnabled
                        ? 'Ataque Básico: Selo de Tinta · Contratos em campo'
                        : 'Ataque Básico: Selo de Tinta'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Target Priority Selector */}
      <div className="flex flex-col gap-1.5 pt-0.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">
            PRIORIDADE DE ALVO
          </span>
          <span className="font-kit-display text-xs text-[var(--text)] tabular-nums">
            Dano {selectedTowerStats.damage} · {selectedTowerStats.attackSpeed}/s · {selectedTowerStats.range}m
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-1.5">
          {ALL_TARGETING.map((tp) => {
            const isActive = selectedTower.targeting === tp;
            return (
              <button
                key={tp}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  triggerHaptic(15);
                  onSetTargeting(selectedTower.slotId, tp);
                }}
                className={`min-h-[48px] py-1.5 px-2 rounded-[12px] text-xs font-kit-display tracking-wide transition-colors cursor-pointer border-[3px] border-[var(--ink)] ${
                  isActive
                    ? 'bg-[var(--secondary)] text-[var(--text)]'
                    : 'bg-[var(--panel-dark)] text-[var(--text-muted)] hover:bg-[var(--secondary)]/25'
                }`}
                style={{ boxShadow: '0 3px 0 var(--ink)' }}
              >
                {TARGETING_LABELS[tp]}
              </button>
            );
          })}
        </div>

        {selectedTowerUnit.starLevel < 3 && (
          <div className="rounded-[12px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] flex items-center justify-between gap-2">
            <span className="uppercase tracking-wider font-bold">
              {xpUpgradeReady ? 'XP PRONTO' : `XP ${selectedTowerUnit.xp}/${selectedTowerUnit.xpToNext}`}
            </span>
            <span className="font-kit-display text-[var(--primary)] tabular-nums">
              {xpUpgradeReady
                ? `Evoluir ${selectedTowerUnit.starLevel + 1}★: 0 Ouro`
                : `Ouro: ${promoteCost}`}
            </span>
          </div>
        )}
      </div>

      {/* Promote & Recall Actions */}
      <div className="grid grid-cols-3 gap-2 pt-0.5">
        {selectedTowerUnit.starLevel < 3 ? (
          xpUpgradeReady && onEvolveUnitByXp ? (
            <GameButton
              variant="primary"
              size="md"
              styleVariant="sleek"
              onClick={() => {
                triggerHaptic(20);
                onEvolveUnitByXp(selectedTowerUnit.instanceId);
              }}
              icon={<FieldPromoteIcon className="w-4 h-4" />}
              className="col-span-2 px-3 text-xs sm:text-sm"
            >
              Evoluir {selectedTowerUnit.starLevel + 1}★ (XP · 0 Ouro)
            </GameButton>
          ) : (
            <GameButton
              variant="primary"
              size="md"
              styleVariant="sleek"
              disabled={gold < promoteCost}
              onClick={() => {
                triggerHaptic(20);
                onPromoteTower(selectedTower.slotId);
              }}
              icon={<FieldPromoteIcon className="w-4 h-4" />}
              className="col-span-2 px-3 text-xs sm:text-sm"
            >
              Promover {selectedTowerUnit.starLevel + 1}★ ({promoteCost} Ouro)
            </GameButton>
          )
        ) : (
          <div className="col-span-2 min-h-[48px] px-3 rounded-[12px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] text-[var(--primary)] font-kit-display text-xs flex items-center justify-center">
            Nível Máximo (3★)
          </div>
        )}

        <GameButton
          variant="danger"
          size="md"
          styleVariant="sleek"
          onClick={() => {
            triggerHaptic(15);
            onRemoveTower(selectedTower.slotId);
          }}
          icon={<FieldRecallIcon className="w-3.5 h-3.5" />}
          className="col-span-1 px-2 text-xs"
          title="Recolher unidade para o time"
        >
          Recolher
        </GameButton>
      </div>
    </div>
  );
};
