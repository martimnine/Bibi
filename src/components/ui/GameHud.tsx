import React from 'react';
import { Play, Repeat, X } from 'lucide-react';
import {
  FieldCaptureSealIcon,
  FieldContractIcon,
} from './icons/FieldNotebookIcons';
import { Badge, GameButton, StrokeText } from './kit';
import { LOW_HP_ALERT_RATIO, STAGES } from '../../game/constants';
import { getCharacterDef, getEffectiveActivatableKind } from '../../game/rules';
import type { GuardianHealthRecord } from '../../game/simulation/types';
import type { RescueSelectionState } from '../../game/useGameController';
import type {
  ActiveContract,
  ActiveSynergy,
  ContractOffer,
  ContractResolutionResult,
  EnemyInstance,
  MentorMessage,
  OwnedUnit,
  PactarioFieldStatus,
  PlacedTower,
  StageId,
  TargetingMode,
} from '../../types/game';
import { MentorOverlay } from './MentorOverlay';
import { GuidedTutorialOverlay } from './hud/GuidedTutorialOverlay';
import { SelectedTowerInspector } from './hud/SelectedTowerInspector';
import { TeamDock } from './hud/TeamDock';
import { TopStatusBar } from './hud/TopStatusBar';

interface GameHudProps {
  stageId: StageId;
  waveIndex: number;
  waveActive: boolean;
  autoWave: boolean;
  gold: number;
  lives: number;
  captureCharges: number;
  capturableEnemyCount: number;
  recruitMode: boolean;
  speedMultiplier: 1 | 2;
  muted: boolean;
  mentorEnabled: boolean;
  mentorMessage: MentorMessage | null;
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  petTeamUnitIds?: string[];
  ownedUnits: OwnedUnit[];
  placedTowers: PlacedTower[];
  unitHealthByInstanceId?: Record<string, GuardianHealthRecord>;
  enemies?: EnemyInstance[];
  xpReadyUnits?: OwnedUnit[];
  powerEvoReadyUnits?: OwnedUnit[];
  deferredPowerEvoIds?: string[];
  synergies: ActiveSynergy[];
  availableContractOffer?: ContractOffer | null;
  pactarioFieldStatus?: PactarioFieldStatus;
  activeContract?: ActiveContract | null;
  lastContractResult?: ContractResolutionResult | null;
  showStudio?: boolean;
  activeForms?: Record<string, number>;
  selectedTeamUnitId: string | null;
  selectedSlotId: string | null;
  rescueSelection?: RescueSelectionState | null;
  eligibleRescueTargetIds?: string[];
  onToggleSpeed: () => void;
  onToggleAutoWave: () => void;
  onToggleMute: () => void;
  onDismissMentor: () => void;
  onActivateContract?: (chosenBet: number) => void;
  onDismissContractResult?: () => void;
  onPause: () => void;
  onOpenRoster: () => void;
  onOpenStudio: () => void;
  onStartWave: () => void;
  onToggleRecruitMode: () => void;
  onSelectTeamUnit: (instanceId: string) => void;
  onPromoteTower: (slotId: string) => void;
  onEvolveUnitByXp?: (instanceId: string) => void;
  onDeferXpUpgrade?: (instanceId: string, starLevel: 1 | 2 | 3) => void;
  onChoosePowerEvolution?: (instanceId: string, evolutionId: string) => void;
  onDeferPowerEvolution?: (instanceId: string) => void;
  onReviewPowerEvolution?: (instanceId: string) => void;
  onActivateGravityCall: (slotId: string) => void;
  onStartRescueFlow: (slotId: string) => void;
  onSelectRescueTarget: (targetSlotId: string) => void;
  onCancelRescueFlow: () => void;
  onSetTargeting: (slotId: string, mode: TargetingMode) => void;
  onRemoveTower: (slotId: string) => void;
  onFocusTower?: (slotId: string) => void;
  onClearSlotSelection: () => void;
  onResetCamera?: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  stageId,
  waveIndex,
  waveActive,
  autoWave,
  gold,
  lives,
  captureCharges,
  capturableEnemyCount,
  recruitMode,
  speedMultiplier,
  muted,
  mentorEnabled,
  mentorMessage,
  teamUnitIds,
  specialTeamUnitIds,
  petTeamUnitIds = [],
  ownedUnits,
  placedTowers,
  unitHealthByInstanceId,
  enemies,
  xpReadyUnits = [],
  powerEvoReadyUnits = [],
  deferredPowerEvoIds,
  synergies,
  availableContractOffer,
  pactarioFieldStatus,
  activeContract,
  lastContractResult,
  showStudio = false,
  activeForms,
  selectedTeamUnitId,
  selectedSlotId,
  rescueSelection,
  eligibleRescueTargetIds,
  onToggleSpeed,
  onToggleAutoWave,
  onToggleMute,
  onDismissMentor,
  onActivateContract,
  onDismissContractResult,
  onPause,
  onOpenRoster,
  onOpenStudio,
  onStartWave,
  onToggleRecruitMode,
  onSelectTeamUnit,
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
  onResetCamera,
}) => {
  const stageWaves = STAGES[stageId].waves;
  const allWavesStarted = waveIndex >= stageWaves.length && !waveActive;
  const currentWave =
    stageWaves[Math.min(waveIndex, stageWaves.length - 1)];
  const waveHasBoss = Boolean(
    currentWave?.groups.some((g) => g.kind === 'boss'),
  );
  const [waveBannerVisible, setWaveBannerVisible] = React.useState(false);
  const prevWaveActiveBannerRef = React.useRef(waveActive);

  React.useEffect(() => {
    if (waveActive && !prevWaveActiveBannerRef.current) {
      setWaveBannerVisible(true);
      const t = window.setTimeout(() => setWaveBannerVisible(false), 2400);
      prevWaveActiveBannerRef.current = waveActive;
      return () => window.clearTimeout(t);
    }
    prevWaveActiveBannerRef.current = waveActive;
  }, [waveActive, waveIndex]);

  const upgradeReadyUnitIds = Array.from(
    new Set([
      ...xpReadyUnits.map((u) => u.instanceId),
      ...powerEvoReadyUnits.map((u) => u.instanceId),
    ]),
  );
  const showRecruitAction = captureCharges > 0;
  const bossTelegraphing = Boolean(
    enemies?.some(
      (e) => !e.fainting && e.kind === 'boss' && e.attackPhase === 'windup',
    ),
  );
  const lowHpCount = placedTowers.filter(
    (t) =>
      !t.incapacitated &&
      t.maxHp > 0 &&
      t.hp / t.maxHp <= LOW_HP_ALERT_RATIO,
  ).length;
  const incapCount = placedTowers.filter((t) => t.incapacitated).length;
  const rescueCaster = rescueSelection
    ? placedTowers.find((t) => t.slotId === rescueSelection.casterSlotId)
    : undefined;
  const rescueCasterUnit = rescueCaster
    ? ownedUnits.find((u) => u.instanceId === rescueCaster.unitInstanceId)
    : undefined;
  const isImpulseMode = Boolean(
    rescueCaster &&
      getEffectiveActivatableKind(
        rescueCasterUnit,
        getCharacterDef(rescueCaster.characterId),
      ) === 'impulse_ribbon',
  );
  const tacticalAlert = rescueSelection
    ? isImpulseMode
      ? 'Fita de Impulso: escolha 1 aliado próximo'
      : rescueSelection.targetSlotId
        ? 'Laço de Resgate: toque em um tile livre'
        : 'Laço de Resgate: escolha o aliado próximo'
    : bossTelegraphing
      ? 'Bordão preparando Abalo!'
      : lowHpCount > 0
        ? `${lowHpCount} guardião em risco`
        : incapCount > 0
          ? `${incapCount} incapacitado`
          : null;

  const triggerHaptic = (ms = 15) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore
    }
  };

  const renderPrimaryWaveButton = (compact: boolean) => {
    if (waveActive) {
      return (
        <div
          className={`min-h-[48px] ${
            compact ? 'flex-1 px-3' : 'w-full px-3 btd-landscape-aside-wave-btn'
          } rounded-[12px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] text-[var(--text-muted)] font-kit-display text-sm flex items-center justify-center gap-1.5`}
          style={{ boxShadow: '0 4px 0 var(--ink)' }}
        >
          <span>Onda Ativa</span>
        </div>
      );
    }

    return (
      <GameButton
        variant="primary"
        size="md"
        styleVariant="sleek"
        disabled={allWavesStarted}
        onClick={() => {
          triggerHaptic(20);
          onStartWave();
        }}
        aria-label={`Iniciar Onda ${Math.min(waveIndex + 1, stageWaves.length)}`}
        icon={<Play className="w-4 h-4 fill-current" strokeWidth={2.5} />}
        className={`${
          compact ? 'flex-1 px-3' : 'w-full px-3 btd-landscape-aside-wave-btn'
        } text-sm whitespace-nowrap`}
      >
        Iniciar Onda {Math.min(waveIndex + 1, stageWaves.length)}
      </GameButton>
    );
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between btd-safe-hud overflow-hidden">
      {/* TOP ZONE: Corner Resources + Action Icons */}
      <div className="flex flex-col gap-1.5 w-full min-w-0">
        <TopStatusBar
          stageId={stageId}
          waveIndex={waveIndex}
          waveActive={waveActive}
          stageWavesLength={stageWaves.length}
          gold={gold}
          lives={lives}
          captureCharges={captureCharges}
          speedMultiplier={speedMultiplier}
          muted={muted}
          showStudio={showStudio}
          synergies={synergies}
          availableContractOffer={availableContractOffer}
          pactarioFieldStatus={pactarioFieldStatus}
          activeContract={activeContract}
          tacticalAlert={tacticalAlert}
          inspectorOpen={Boolean(selectedSlotId)}
          onActivateContract={onActivateContract}
          onDismissContractResult={onDismissContractResult}
          onToggleSpeed={onToggleSpeed}
          onToggleMute={onToggleMute}
          onPause={onPause}
          onOpenRoster={onOpenRoster}
          onOpenStudio={onOpenStudio}
          onResetCamera={onResetCamera}
        />

        <GuidedTutorialOverlay
          stageId={stageId}
          selectedTeamUnitId={selectedTeamUnitId}
          placedTowers={placedTowers}
          waveActive={waveActive}
          waveIndex={waveIndex}
        />

        {!(waveBannerVisible || bossTelegraphing) && (
          <MentorOverlay
            message={mentorMessage}
            enabled={mentorEnabled}
            onDismiss={onDismissMentor}
          />
        )}

        {/* Clearer Wave & Boss Banner (non-blocking) */}
        {(waveBannerVisible || bossTelegraphing) && (
          <div
            role="status"
            aria-live="polite"
            className="btd-banner-in pointer-events-none self-center flex flex-col items-center gap-1 mt-0.5"
          >
            <div
              className={`px-4 py-1.5 rounded-[16px] border-[3px] border-[var(--ink)] flex items-center gap-2 ${
                bossTelegraphing || (waveBannerVisible && waveHasBoss)
                  ? 'bg-[var(--danger)] text-[var(--text)]'
                  : 'bg-[var(--panel)] text-[var(--text)]'
              }`}
              style={{ boxShadow: '0 5px 0 var(--ink)' }}
            >
              <Badge tone="primary" className="tabular-nums">
                {bossTelegraphing
                  ? 'ALERTA CHEFE'
                  : `ONDA ${Math.min(waveIndex + 1, stageWaves.length)}/${stageWaves.length}`}
              </Badge>
              <StrokeText className="text-sm sm:text-base tracking-wide" strokeWidth={1.5}>
                {bossTelegraphing
                  ? 'Bordão preparando Abalo!'
                  : waveHasBoss
                    ? `Chefe na Trilha · ${currentWave?.title ?? 'Avanço Final'}`
                    : currentWave?.title ?? 'Onda Iniciada!'}
              </StrokeText>
            </div>
          </div>
        )}

        {lastContractResult && (
          <div
            role="status"
            aria-label="Resultado do contrato"
            className={`pointer-events-auto self-start max-w-md rounded-[16px] border-[3px] px-3 py-2 flex items-center gap-2.5 text-xs bg-[var(--panel-dark)] text-[var(--text)] font-kit-body ${
              lastContractResult.success
                ? 'border-[var(--success)]'
                : 'border-[var(--danger)]'
            }`}
            style={{ boxShadow: '0 5px 0 var(--ink)' }}
          >
            <FieldContractIcon
              className={`w-4 h-4 shrink-0 ${
                lastContractResult.success
                  ? 'text-[var(--success)]'
                  : 'text-[var(--danger)]'
              }`}
            />
            <div className="min-w-0 flex-1 leading-snug">
              <StrokeText className="text-xs" strokeWidth={1.5}>
                {lastContractResult.contract.title} · Onda{' '}
                {lastContractResult.contract.waveNumber}
              </StrokeText>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                {lastContractResult.summaryText}
              </div>
            </div>
            {onDismissContractResult && (
              <button
                type="button"
                onClick={onDismissContractResult}
                aria-label="Fechar resumo do contrato"
                className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-[12px] bg-[var(--panel)] hover:bg-[var(--danger)] text-[var(--text)] border-2 border-[var(--ink)] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={2.5} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* DESKTOP (>= md) & LANDSCAPE MOBILE: Right-Side Tower Shop Rail & Bottom-Left Tower Inspector */}
      <div className="btd-hud-desktop-layout hidden md:flex items-end justify-between gap-4 w-full flex-1 min-h-0 pt-2">
        <div className="pb-1">
          <SelectedTowerInspector
            stageId={stageId}
            selectedSlotId={selectedSlotId}
            placedTowers={placedTowers}
            ownedUnits={ownedUnits}
            synergies={synergies}
            gold={gold}
            activeForms={activeForms}
            rescueSelection={rescueSelection}
            eligibleRescueTargetIds={eligibleRescueTargetIds}
            deferredPowerEvoIds={deferredPowerEvoIds}
            onPromoteTower={onPromoteTower}
            onEvolveUnitByXp={onEvolveUnitByXp}
            onChoosePowerEvolution={onChoosePowerEvolution}
            onDeferPowerEvolution={onDeferPowerEvolution}
            onReviewPowerEvolution={onReviewPowerEvolution}
            onActivateGravityCall={onActivateGravityCall}
            onStartRescueFlow={onStartRescueFlow}
            onSelectRescueTarget={onSelectRescueTarget}
            onCancelRescueFlow={onCancelRescueFlow}
            onSetTargeting={onSetTargeting}
            onRemoveTower={onRemoveTower}
            onFocusTower={onFocusTower}
            onClearSlotSelection={onClearSlotSelection}
          />
        </div>

        <aside
          aria-label="Loja de criaturas e controles de onda"
          className="btd-landscape-aside pointer-events-auto w-52 p-2 flex flex-col gap-2 self-center my-auto max-h-[calc(100dvh-5.5rem)] rounded-[20px] border-[3px] border-[var(--ink)] bg-[var(--panel)] text-[var(--text)] overflow-hidden"
          style={{ boxShadow: '0 8px 0 var(--ink)' }}
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain custom-scroll pr-0.5">
            <TeamDock
              teamUnitIds={teamUnitIds}
              specialTeamUnitIds={specialTeamUnitIds}
              petTeamUnitIds={petTeamUnitIds}
              ownedUnits={ownedUnits}
              placedTowers={placedTowers}
              unitHealthByInstanceId={unitHealthByInstanceId}
              selectedTeamUnitId={selectedTeamUnitId}
              upgradeReadyUnitIds={upgradeReadyUnitIds}
              layout="vertical"
              onSelectTeamUnit={onSelectTeamUnit}
            />
          </div>

          <div className="shrink-0 flex flex-col gap-1.5 pt-1.5 border-t-[3px] border-[var(--ink)]">
            {renderPrimaryWaveButton(false)}

            <div
              className={
                showRecruitAction && capturableEnemyCount !== 1
                  ? 'grid grid-cols-2 gap-1.5'
                  : 'flex flex-col'
              }
            >
              <GameButton
                variant={autoWave ? 'primary' : 'secondary'}
                size="md"
                styleVariant="sleek"
                onClick={() => {
                  triggerHaptic(15);
                  onToggleAutoWave();
                }}
                aria-pressed={autoWave}
                aria-label="Alternar início automático de ondas"
                title="Auto-Onda"
                icon={<Repeat className="w-3.5 h-3.5" strokeWidth={2.5} />}
                className="btd-landscape-aside-sub-btn w-full px-2 text-xs"
              >
                Auto
              </GameButton>

              {showRecruitAction && capturableEnemyCount !== 1 && (
                <GameButton
                  variant={recruitMode || capturableEnemyCount > 0 ? 'primary' : 'secondary'}
                  size="md"
                  styleVariant="sleek"
                  onClick={() => {
                    triggerHaptic(15);
                    onToggleRecruitMode();
                  }}
                  aria-pressed={recruitMode}
                  aria-label={`Modo captura (${captureCharges} cargas)`}
                  title="Recrutar inimigo (<25% HP)"
                  icon={<FieldCaptureSealIcon className="w-3.5 h-3.5" />}
                  className={`btd-landscape-aside-sub-btn w-full px-1.5 text-xs ${
                    recruitMode ? 'ring-2 ring-[var(--text)]' : ''
                  }`}
                >
                  {capturableEnemyCount > 0
                    ? `Cap (${capturableEnemyCount})`
                    : `Cap (${captureCharges})`}
                </GameButton>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* MOBILE (< md, portrait): Slim Portrait Bottom Dock — swaps cleanly to Tower Inspector when a tower is selected */}
      <div className="btd-hud-mobile-layout md:hidden flex flex-col gap-1.5 w-full max-w-lg mx-auto min-w-0">
        {selectedSlotId ? (
          <SelectedTowerInspector
            stageId={stageId}
            selectedSlotId={selectedSlotId}
            placedTowers={placedTowers}
            ownedUnits={ownedUnits}
            synergies={synergies}
            gold={gold}
            activeForms={activeForms}
            rescueSelection={rescueSelection}
            eligibleRescueTargetIds={eligibleRescueTargetIds}
            deferredPowerEvoIds={deferredPowerEvoIds}
            onPromoteTower={onPromoteTower}
            onEvolveUnitByXp={onEvolveUnitByXp}
            onChoosePowerEvolution={onChoosePowerEvolution}
            onDeferPowerEvolution={onDeferPowerEvolution}
            onReviewPowerEvolution={onReviewPowerEvolution}
            onActivateGravityCall={onActivateGravityCall}
            onStartRescueFlow={onStartRescueFlow}
            onSelectRescueTarget={onSelectRescueTarget}
            onCancelRescueFlow={onCancelRescueFlow}
            onSetTargeting={onSetTargeting}
            onRemoveTower={onRemoveTower}
            onFocusTower={onFocusTower}
            onClearSlotSelection={onClearSlotSelection}
          />
        ) : (
          <>
            <div className="pointer-events-auto flex items-center gap-2 min-w-0">
              {renderPrimaryWaveButton(true)}

              <GameButton
                variant={autoWave ? 'primary' : 'secondary'}
                size="md"
                styleVariant="sleek"
                onClick={() => {
                  triggerHaptic(15);
                  onToggleAutoWave();
                }}
                aria-pressed={autoWave}
                aria-label="Alternar início automático de ondas"
                icon={<Repeat className="w-4 h-4" strokeWidth={2.5} />}
                className="px-3 text-xs shrink-0"
              >
                Auto
              </GameButton>

              {showRecruitAction && capturableEnemyCount !== 1 && (
                <GameButton
                  variant={recruitMode || capturableEnemyCount > 0 ? 'primary' : 'secondary'}
                  size="md"
                  styleVariant="sleek"
                  onClick={() => {
                    triggerHaptic(15);
                    onToggleRecruitMode();
                  }}
                  aria-pressed={recruitMode}
                  aria-label="Modo captura de inimigo"
                  icon={<FieldCaptureSealIcon className="w-4 h-4" />}
                  className={`px-3 text-xs shrink-0 tabular-nums ${
                    recruitMode ? 'ring-2 ring-[var(--text)]' : ''
                  }`}
                >
                  {capturableEnemyCount > 0 ? capturableEnemyCount : captureCharges}
                </GameButton>
              )}
            </div>

            <TeamDock
              teamUnitIds={teamUnitIds}
              specialTeamUnitIds={specialTeamUnitIds}
              petTeamUnitIds={petTeamUnitIds}
              ownedUnits={ownedUnits}
              placedTowers={placedTowers}
              unitHealthByInstanceId={unitHealthByInstanceId}
              selectedTeamUnitId={selectedTeamUnitId}
              upgradeReadyUnitIds={upgradeReadyUnitIds}
              layout="horizontal"
              onSelectTeamUnit={onSelectTeamUnit}
            />
          </>
        )}
      </div>
    </div>
  );
};
