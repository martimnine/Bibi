import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { detectSoftwareGl } from '../three/softwareGl';
import {
  activateGravityCallAction,
  activateImpulseRibbonAction,
  captureEnemyAction,
  chooseUnitPowerEvolutionAction,
  cycleTargetingAction,
  evolveUnitByXpAction,
  getEligibleImpulseTargets,
  getEligibleRescueTargets,
  placeTowerAtAction,
  promoteUnitAction,
  recruitAllyCopyAction,
  removeTowerAction,
  rescueAllyAction,
  resolveCaptureChoiceAction,
  sendToTeamFromStudioAction,
  setTargetingAction,
  startWaveAction,
} from './actions/matchActions';
import {
  activateContractAction,
  getPactarioFieldStatus,
  syncContractState,
} from './actions/contractActions';
import {
  buildStepSimulationCallbacks,
  clearRunTemporaryUpgrades,
  createMentorTriggerState,
} from './actions/matchLifecycle';
import { STAGE_ORDER, STAGES, isPetUnitCategory } from './constants';
import { loadProgressSave, persistProgressSave } from './persistence';
import {
  INITIAL_CENTELHAS,
  canAddUnitToPetTeam,
  canAddUnitToSpecialTeam,
  canAddUnitToTeam,
  canCaptureEnemy,
  computeActiveSynergies,
  deriveAlliedCrowdCount,
  getCharacterDef,
  getEffectiveActivatableKind,
  getEffectiveMaxEnergy,
  getEffectivePowerEvolution,
  getStageUnlockReward,
  getUnitCategory,
  isPowerEvolutionActive,
  isUnitXpUpgradeReady,
  recordRunGameOverLoss,
  resolveStageVictoryRewards,
} from './rules';
import { createInitialSimState, stepSimulation } from './simulation';
import { useMatchEffects } from './useMatchEffects';
import { useSimSnapshotState } from './useSimSnapshotState';
import { useUiSettingsState } from './useUiSettingsState';
import {
  CAMERA_SHAKE_BOSS_SLAM_AMP,
  CAMERA_SHAKE_EXPLOSION_AMP,
  CAMERA_SHAKE_LIFE_LOST_AMP,
  HIT_STOP_HEAVY_DAMAGE_THRESHOLD,
  createFeelRuntimeState,
  spawnDamageNumber,
  triggerCameraShake,
  triggerHitStop,
  type FeelRuntimeState,
} from './feel';
import type { CameraFocusRequest } from '../components/three/board/cameraMath';
import type {
  GameStatus,
  OwnedUnit,
  StageId,
  StageProgressRecord,
  StageVictoryRewardBreakdown,
  TargetingMode,
} from '../types/game';

const DEFAULT_STAGE_ID: StageId = 'kenney-valley';

export interface RescueSelectionState {
  casterSlotId: string;
  targetSlotId: string | null;
}

function resolveInitialStageId(savedStageId?: string): StageId {
  if (typeof window !== 'undefined') {
    const queryStage = new URLSearchParams(window.location.search).get('stage');
    if (queryStage && STAGES[queryStage]) {
      return queryStage;
    }
  }
  if (savedStageId && STAGES[savedStageId]) {
    return savedStageId;
  }
  return DEFAULT_STAGE_ID;
}

export function useGameController() {
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
  const isDevMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('dev') === '1';
  }, []);
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);
  const initialSave = useMemo(() => loadProgressSave(), []);

  const [status, setStatus] = useState<GameStatus>(
    autostart ? 'playing' : 'title',
  );
  const statusRef = useRef<GameStatus>(status);
  statusRef.current = status;
  const [stageId, setStageId] = useState<StageId>(() =>
    resolveInitialStageId(initialSave.selectedStageId),
  );
  const [maxUnlockedIndex, setMaxUnlockedIndex] = useState<number>(
    () => initialSave.maxUnlockedIndex,
  );
  const maxUnlockedRef = useRef<number>(initialSave.maxUnlockedIndex);
  const [centelhas, setCentelhas] = useState<number>(
    () => initialSave.centelhas ?? INITIAL_CENTELHAS,
  );
  const centelhasRef = useRef<number>(initialSave.centelhas ?? INITIAL_CENTELHAS);
  const [stageProgress, setStageProgress] = useState<
    Record<string, StageProgressRecord>
  >(() => initialSave.stageProgress ?? {});
  const stageProgressRef = useRef<Record<string, StageProgressRecord>>(
    initialSave.stageProgress ?? {},
  );
  const [lastVictoryReward, setLastVictoryReward] =
    useState<StageVictoryRewardBreakdown | null>(null);
  const victoryAwardedThisRunRef = useRef(false);
  const runSeqRef = useRef(1);
  const runIdRef = useRef('run-1');
  const countedLossRunIdsRef = useRef<Set<string>>(new Set());
  const [enemyLosses, setEnemyLosses] = useState<number>(
    () => initialSave.crowd?.enemyLosses ?? 0,
  );
  const enemyLossesRef = useRef<number>(initialSave.crowd?.enemyLosses ?? 0);
  const [unlockedForms, setUnlockedForms] = useState<Record<string, number[]>>(
    () => initialSave.unlockedForms ?? { cipoalho: [1], lamparim: [1] },
  );
  const [activeForms, setActiveForms] = useState<Record<string, number>>(
    () => initialSave.activeForms ?? { cipoalho: 1, lamparim: 1 },
  );
  const [campOpen, setCampOpen] = useState<boolean>(false);
  const [stageSelectorOpen, setStageSelectorOpen] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [rosterNotice, setRosterNotice] = useState<string | null>(null);
  const [deferredXpUpgradeKeys, setDeferredXpUpgradeKeys] = useState<string[]>([]);
  const [deferredPowerEvoIds, setDeferredPowerEvoIds] = useState<string[]>([]);
  const [cameraFocusRequest, setCameraFocusRequest] =
    useState<CameraFocusRequest | null>(null);
  const focusNonceRef = useRef(0);
  const [rescueSelection, setRescueSelection] =
    useState<RescueSelectionState | null>(null);

  const ui = useUiSettingsState();
  const sim = useSimSnapshotState(
    isSoftwareGl,
    stageId,
    initialSave.savedCollection,
    initialSave.activeForms,
  );
  const {
    setActiveTab,
    mentorEnabled,
    recruitMode,
    setRecruitMode,
    autoWave,
    setAutoWave,
    pushMentor,
    setMentorMessage,
  } = ui;
  const {
    simRef,
    ownedUnits,
    setOwnedUnits,
    teamUnitIds,
    setTeamUnitIds,
    specialTeamUnitIds,
    setSpecialTeamUnitIds,
    petTeamUnitIds,
    setPetTeamUnitIds,
    placedTowers,
    enemies,
    captureCharges,
    selectedTeamUnitId,
    setSelectedTeamUnitId,
    syncUiFromSim,
  } = sim;

  const mentorTriggeredRef = useRef(createMentorTriggerState(false));
  const spawnPointsRef = useRef<Record<string, [number, number, number]>>({});
  const feelRef = useRef<FeelRuntimeState>(createFeelRuntimeState());
  const reducedShakeAndFlashRef = useRef(ui.reducedShakeAndFlash);
  reducedShakeAndFlashRef.current = ui.reducedShakeAndFlash;

  const saveSnapshot = useCallback(
    (params?: {
      maxUnlocked?: number;
      nextStageId?: StageId;
      nextOwnedUnits?: OwnedUnit[];
      nextTeamIds?: string[];
      nextSpecialIds?: string[];
      nextPetIds?: string[];
      nextCentelhas?: number;
      nextUnlockedForms?: Record<string, number[]>;
      nextActiveForms?: Record<string, number>;
      nextStageProgress?: Record<string, StageProgressRecord>;
      nextEnemyLosses?: number;
    }) => {
      persistProgressSave({
        maxUnlockedIndex: params?.maxUnlocked ?? maxUnlockedRef.current,
        selectedStageId: params?.nextStageId ?? stageId,
        savedCollection: {
          ownedUnits: params?.nextOwnedUnits ?? simRef.current.ownedUnits,
          teamUnitIds: params?.nextTeamIds ?? teamUnitIds,
          specialTeamUnitIds: params?.nextSpecialIds ?? specialTeamUnitIds,
          petTeamUnitIds: params?.nextPetIds ?? petTeamUnitIds,
        },
        centelhas: params?.nextCentelhas ?? centelhasRef.current,
        unlockedForms: params?.nextUnlockedForms ?? unlockedForms,
        activeForms: params?.nextActiveForms ?? activeForms,
        stageProgress: params?.nextStageProgress ?? stageProgressRef.current,
        crowd: {
          enemyLosses: params?.nextEnemyLosses ?? enemyLossesRef.current,
        },
      });
    },
    [
      stageId,
      simRef,
      teamUnitIds,
      specialTeamUnitIds,
      petTeamUnitIds,
      unlockedForms,
      activeForms,
    ],
  );

  const handleUnlockForm = useCallback(
    (characterId: string, starLevel: number, cost: number) => {
      if (centelhasRef.current < cost) return;
      const nextCentelhas = centelhasRef.current - cost;
      const currentUnlocked = unlockedForms[characterId] || [1];
      if (currentUnlocked.includes(starLevel)) {
        const nextActive = { ...activeForms, [characterId]: starLevel };
        simRef.current.activeForms = { ...nextActive };
        centelhasRef.current = nextCentelhas;
        setCentelhas(nextCentelhas);
        setActiveForms(nextActive);
        saveSnapshot({ nextCentelhas, nextActiveForms: nextActive });
        return;
      }
      const nextUnlocked = {
        ...unlockedForms,
        [characterId]: Array.from(new Set([...currentUnlocked, starLevel])),
      };
      const nextActive = { ...activeForms, [characterId]: starLevel };
      simRef.current.activeForms = { ...nextActive };
      centelhasRef.current = nextCentelhas;
      setCentelhas(nextCentelhas);
      setUnlockedForms(nextUnlocked);
      setActiveForms(nextActive);
      saveSnapshot({
        nextCentelhas,
        nextUnlockedForms: nextUnlocked,
        nextActiveForms: nextActive,
      });
      soundEngine.playVictory();
    },
    [unlockedForms, activeForms, simRef, saveSnapshot],
  );

  const handleSpendCentelhas = useCallback(
    (amount: number): boolean => {
      if (amount <= 0) return true;
      if (centelhasRef.current < amount) return false;
      const nextCentelhas = centelhasRef.current - amount;
      centelhasRef.current = nextCentelhas;
      setCentelhas(nextCentelhas);
      saveSnapshot({ nextCentelhas });
      return true;
    },
    [saveSnapshot],
  );

  const handleSelectForm = useCallback(
    (characterId: string, starLevel: number) => {
      const unlocked = unlockedForms[characterId] || [1];
      if (!unlocked.includes(starLevel)) return;
      const nextActive = { ...activeForms, [characterId]: starLevel };
      simRef.current.activeForms = { ...nextActive };
      setActiveForms(nextActive);
      saveSnapshot({ nextActiveForms: nextActive });
      soundEngine.playTap();
    },
    [unlockedForms, activeForms, simRef, saveSnapshot],
  );

  const handleSetStatus = useCallback(
    (nextStatus: GameStatus | ((prev: GameStatus) => GameStatus)) => {
      const prev = statusRef.current;
      const resolved =
        typeof nextStatus === 'function' ? nextStatus(prev) : nextStatus;
      statusRef.current = resolved;
      setStatus(resolved);
      if (resolved === 'title' && prev !== 'title') {
        const preservedUnits = clearRunTemporaryUpgrades(
          simRef.current.ownedUnits,
        );
        spawnPointsRef.current = {};
        simRef.current = createInitialSimState(stageId, preservedUnits, activeForms);
        victoryAwardedThisRunRef.current = false;
        setLastVictoryReward(null);
        setOwnedUnits(preservedUnits);
        setSelectedSlotId(null);
        setRescueSelection(null);
        setDeferredXpUpgradeKeys([]);
        setDeferredPowerEvoIds([]);
        setRecruitMode(false);
        setAutoWave(false);
        setMentorMessage(null);
        syncUiFromSim(true);
      }
    },
    [
      stageId,
      activeForms,
      simRef,
      setOwnedUnits,
      setRecruitMode,
      setAutoWave,
      setMentorMessage,
      syncUiFromSim,
    ],
  );

  const handleStartGame = useCallback(() => {
    soundEngine.playTap();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    handleSetStatus('playing');
    setActiveTab('play');
  }, [handleSetStatus, setActiveTab]);

  const handleRestartGame = useCallback(
    (targetStageId: StageId = stageId) => {
      soundEngine.playTap();
      const safeStageId = STAGES[targetStageId] ? targetStageId : DEFAULT_STAGE_ID;
      const preservedUnits = clearRunTemporaryUpgrades(simRef.current.ownedUnits);
      spawnPointsRef.current = {};
      simRef.current = createInitialSimState(safeStageId, preservedUnits, activeForms);
      mentorTriggeredRef.current = createMentorTriggerState(true);
      victoryAwardedThisRunRef.current = false;
      runIdRef.current = `run-${++runSeqRef.current}`;
      setLastVictoryReward(null);
      setStageId(safeStageId);
      setOwnedUnits(preservedUnits);
      setSelectedTeamUnitId(teamUnitIds[0] ?? specialTeamUnitIds[0] ?? null);
      setSelectedSlotId(null);
      setRescueSelection(null);
      setRosterNotice(null);
      setDeferredXpUpgradeKeys([]);
      setDeferredPowerEvoIds([]);
      setCameraFocusRequest(null);
      setRecruitMode(false);
      setAutoWave(false);
      setMentorMessage(null);
      if (status !== 'title') {
        handleSetStatus('playing');
        setActiveTab('play');
      }
      syncUiFromSim(true);
    },
    [
      stageId,
      status,
      handleSetStatus,
      activeForms,
      simRef,
      teamUnitIds,
      specialTeamUnitIds,
      setOwnedUnits,
      setSelectedTeamUnitId,
      setRecruitMode,
      setAutoWave,
      setMentorMessage,
      setActiveTab,
      syncUiFromSim,
    ],
  );

  const handleSelectStage = useCallback(
    (targetStageId: StageId, startPlaying = false) => {
      if (!STAGES[targetStageId]) return;
      soundEngine.playTap();
      const preservedUnits = clearRunTemporaryUpgrades(simRef.current.ownedUnits);
      spawnPointsRef.current = {};
      simRef.current = createInitialSimState(targetStageId, preservedUnits, activeForms);
      mentorTriggeredRef.current = createMentorTriggerState(false);
      victoryAwardedThisRunRef.current = false;
      runIdRef.current = `run-${++runSeqRef.current}`;
      setLastVictoryReward(null);
      setStageId(targetStageId);
      setOwnedUnits(preservedUnits);
      setSelectedTeamUnitId(teamUnitIds[0] ?? specialTeamUnitIds[0] ?? null);
      setSelectedSlotId(null);
      setRescueSelection(null);
      setRosterNotice(null);
      setDeferredXpUpgradeKeys([]);
      setDeferredPowerEvoIds([]);
      setCameraFocusRequest(null);
      setRecruitMode(false);
      setAutoWave(false);
      setMentorMessage(null);
      setStageSelectorOpen(false);
      saveSnapshot({
        nextStageId: targetStageId,
        nextOwnedUnits: preservedUnits,
      });
      if (startPlaying) {
        setStatus('playing');
        setActiveTab('play');
      }
      syncUiFromSim(true);
    },
    [
      simRef,
      activeForms,
      teamUnitIds,
      specialTeamUnitIds,
      setOwnedUnits,
      setSelectedTeamUnitId,
      setRecruitMode,
      setAutoWave,
      setMentorMessage,
      setActiveTab,
      saveSnapshot,
      syncUiFromSim,
    ],
  );

  const nextStageId = useMemo(() => {
    const idx = STAGE_ORDER.indexOf(stageId);
    if (idx < 0 || idx + 1 >= STAGE_ORDER.length) return null;
    return STAGE_ORDER[idx + 1] ?? null;
  }, [stageId]);

  const handleNextStage = useCallback(() => {
    if (!nextStageId) return;
    handleSelectStage(nextStageId, true);
  }, [nextStageId, handleSelectStage]);

  const synergies = useMemo(
    () => computeActiveSynergies(placedTowers),
    [placedTowers],
  );

  const pactarioFieldStatus = useMemo(
    () =>
      getPactarioFieldStatus(
        {
          ownedUnits,
          placedTowers,
          unitHealthByInstanceId: sim.unitHealthByInstanceId,
        },
        teamUnitIds,
        specialTeamUnitIds,
      ),
    [
      ownedUnits,
      placedTowers,
      sim.unitHealthByInstanceId,
      teamUnitIds,
      specialTeamUnitIds,
    ],
  );

  const capturableEnemyCount = useMemo(
    () => enemies.filter((e) => canCaptureEnemy(e, captureCharges)).length,
    [enemies, captureCharges],
  );

  const xpReadyUnits = useMemo(() => {
    const placedIds = new Set(placedTowers.map((t) => t.unitInstanceId));
    const teamSet = new Set([
      ...teamUnitIds,
      ...specialTeamUnitIds,
      ...petTeamUnitIds,
    ]);
    return ownedUnits
      .filter(
        (u) =>
          isUnitXpUpgradeReady(u) &&
          !deferredXpUpgradeKeys.includes(`${u.instanceId}:${u.starLevel}`),
      )
      .sort((a, b) => {
        const scoreA = placedIds.has(a.instanceId) ? 2 : teamSet.has(a.instanceId) ? 1 : 0;
        const scoreB = placedIds.has(b.instanceId) ? 2 : teamSet.has(b.instanceId) ? 1 : 0;
        return scoreB - scoreA;
      });
  }, [ownedUnits, placedTowers, teamUnitIds, specialTeamUnitIds, deferredXpUpgradeKeys]);

  const powerEvoReadyUnits = useMemo(() => {
    const placedIds = new Set(placedTowers.map((t) => t.unitInstanceId));
    const teamSet = new Set([
      ...teamUnitIds,
      ...specialTeamUnitIds,
      ...petTeamUnitIds,
    ]);
    return ownedUnits
      .filter((u) => {
        const def = getCharacterDef(u.characterId);
        const effectiveEvo = getEffectivePowerEvolution(def, activeForms);
        if (!effectiveEvo) return false;
        if (isPowerEvolutionActive(u, def, activeForms)) return false;
        if (!(u.starLevel >= 2 || isUnitXpUpgradeReady(u))) return false;
        return !deferredPowerEvoIds.includes(u.instanceId);
      })
      .sort((a, b) => {
        const scoreA = placedIds.has(a.instanceId) ? 2 : teamSet.has(a.instanceId) ? 1 : 0;
        const scoreB = placedIds.has(b.instanceId) ? 2 : teamSet.has(b.instanceId) ? 1 : 0;
        return scoreB - scoreA;
      });
  }, [
    ownedUnits,
    activeForms,
    placedTowers,
    teamUnitIds,
    specialTeamUnitIds,
    deferredPowerEvoIds,
  ]);

  const eligibleRescueTargetIds = useMemo(() => {
    if (!rescueSelection) return [];
    const caster = simRef.current.placedTowers.find(
      (t) => t.slotId === rescueSelection.casterSlotId,
    );
    if (!caster) return [];
    const casterUnit = simRef.current.ownedUnits.find(
      (u) => u.instanceId === caster.unitInstanceId,
    );
    const def = getCharacterDef(caster.characterId);
    const activatableKind = getEffectiveActivatableKind(casterUnit, def);
    const targets =
      activatableKind === 'impulse_ribbon'
        ? getEligibleImpulseTargets(simRef.current, rescueSelection.casterSlotId)
        : getEligibleRescueTargets(simRef.current, rescueSelection.casterSlotId);
    return targets.map((t) => t.slotId);
    // Recompute whenever towers or evolutions move/change state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rescueSelection, placedTowers, ownedUnits, simRef]);

  const handleSelectRescueTarget = useCallback(
    (targetSlotId: string) => {
      if (!rescueSelection) return;
      const caster = simRef.current.placedTowers.find(
        (t) => t.slotId === rescueSelection.casterSlotId,
      );
      const casterUnit = caster
        ? simRef.current.ownedUnits.find(
            (u) => u.instanceId === caster.unitInstanceId,
          )
        : undefined;
      const activatableKind = caster
        ? getEffectiveActivatableKind(casterUnit, getCharacterDef(caster.characterId))
        : null;

      if (activatableKind === 'impulse_ribbon') {
        const validIds = getEligibleImpulseTargets(
          simRef.current,
          rescueSelection.casterSlotId,
        ).map((t) => t.slotId);
        if (!validIds.includes(targetSlotId)) {
          soundEngine.playError();
          return;
        }
        const res = activateImpulseRibbonAction(
          simRef.current,
          rescueSelection.casterSlotId,
          targetSlotId,
          {
            onSpecial: (el, id) => soundEngine.playSpecial(el, id),
          },
        );
        if (!res.activated) {
          soundEngine.playError();
          if (res.reason) {
            pushMentor({
              title: 'Fita de Impulso bloqueada',
              text: res.reason,
              expression: 'alert',
            });
          }
          return;
        }
        setRescueSelection(null);
        syncUiFromSim(true);
        return;
      }

      const validIds = getEligibleRescueTargets(
        simRef.current,
        rescueSelection.casterSlotId,
      ).map((t) => t.slotId);
      if (!validIds.includes(targetSlotId)) {
        soundEngine.playError();
        return;
      }
      soundEngine.playTap();
      setRescueSelection({
        casterSlotId: rescueSelection.casterSlotId,
        targetSlotId,
      });
    },
    [rescueSelection, simRef, pushMentor, syncUiFromSim],
  );

  const handleStartRescueFlow = useCallback(
    (casterSlotId: string) => {
      const caster = simRef.current.placedTowers.find(
        (t) => t.slotId === casterSlotId,
      );
      if (!caster || caster.incapacitated || caster.hp <= 0) {
        soundEngine.playError();
        return;
      }
      const casterUnit = simRef.current.ownedUnits.find(
        (u) => u.instanceId === caster.unitInstanceId,
      );
      const def = getCharacterDef(caster.characterId);
      const activatableKind = getEffectiveActivatableKind(casterUnit, def);
      const maxEnergy = getEffectiveMaxEnergy(casterUnit, def);
      if (
        (activatableKind !== 'rescue_lasso' && activatableKind !== 'impulse_ribbon') ||
        caster.energy < maxEnergy ||
        (caster.specialCooldown ?? 0) > 0
      ) {
        soundEngine.playError();
        return;
      }
      const eligible =
        activatableKind === 'impulse_ribbon'
          ? getEligibleImpulseTargets(simRef.current, casterSlotId)
          : getEligibleRescueTargets(simRef.current, casterSlotId);
      if (eligible.length === 0) {
        soundEngine.playError();
        pushMentor({
          title: 'Nenhum aliado ao alcance',
          text:
            activatableKind === 'impulse_ribbon'
              ? 'A Fita de Impulso precisa de um aliado vivo próximo a Dobrim para ser ativada.'
              : 'O Laço de Resgate precisa de um aliado vivo próximo a Dobrim para ser ativado.',
          expression: 'alert',
        });
        return;
      }
      soundEngine.playTap();
      setSelectedTeamUnitId(null);
      setRescueSelection({ casterSlotId, targetSlotId: null });
    },
    [simRef, pushMentor, setSelectedTeamUnitId],
  );

  const handleCancelRescueFlow = useCallback(() => {
    setRescueSelection(null);
  }, []);

  const handleExecuteRescueTo = useCallback(
    (destX: number, destZ: number) => {
      if (!rescueSelection || !rescueSelection.targetSlotId) return;
      const res = rescueAllyAction(
        simRef.current,
        rescueSelection.casterSlotId,
        rescueSelection.targetSlotId,
        destX,
        destZ,
        spawnPointsRef.current,
        {
          onSpecial: (el, id) => soundEngine.playSpecial(el, id),
        },
      );
      if (!res.rescued) {
        soundEngine.playError();
        if (res.reason) {
          pushMentor({
            title: 'Resgate bloqueado',
            text: res.reason,
            expression: 'alert',
          });
        }
        return;
      }
      setRescueSelection(null);
      syncUiFromSim(true);
    },
    [rescueSelection, simRef, pushMentor, syncUiFromSim],
  );

  const handleSelectTower = useCallback(
    (slotId: string) => {
      if (rescueSelection) {
        if (slotId === rescueSelection.casterSlotId) {
          soundEngine.playTap();
          setRescueSelection(null);
          return;
        }
        if (eligibleRescueTargetIds.includes(slotId)) {
          handleSelectRescueTarget(slotId);
          return;
        }
      }

      setSelectedSlotId((prev) => {
        if (prev === slotId) {
          soundEngine.playRecall();
          return null;
        }
        soundEngine.playTap();
        return slotId;
      });
    },
    [rescueSelection, eligibleRescueTargetIds, handleSelectRescueTarget],
  );

  const handlePlaceTowerAt = useCallback(
    (x: number, z: number) => {
      const combinedPoolIds = [
        ...teamUnitIds,
        ...specialTeamUnitIds,
        ...petTeamUnitIds,
      ];
      const res = placeTowerAtAction(
        simRef.current,
        selectedTeamUnitId,
        combinedPoolIds,
        x,
        z,
        mentorTriggeredRef.current.firstSynergyOrEvolve,
        {
          normalTeamUnitIds: teamUnitIds,
          specialTeamUnitIds,
          petTeamUnitIds,
        },
      );
      if (res.sfx === 'error') soundEngine.playError();
      if (res.sfx === 'place') soundEngine.playPlace();
      if (res.synergyTriggered) {
        mentorTriggeredRef.current.firstSynergyOrEvolve = true;
      }
      if (res.mentor) pushMentor(res.mentor);
      if (!res.placed) return;
      syncContractState(simRef.current, teamUnitIds, specialTeamUnitIds);
      if (res.towerId) setSelectedSlotId(res.towerId);
      setSelectedTeamUnitId(null);
      syncUiFromSim(true);
    },
    [
      selectedTeamUnitId,
      teamUnitIds,
      specialTeamUnitIds,
      petTeamUnitIds,
      simRef,
      setSelectedTeamUnitId,
      pushMentor,
      syncUiFromSim,
    ],
  );

  const handleStartWave = useCallback(() => {
    if (simRef.current.waveActive) {
      return;
    }
    const res = startWaveAction(
      simRef.current,
      mentorTriggeredRef.current.waveThreatIds,
    );
    if (!res.started) return;
    syncContractState(simRef.current, teamUnitIds, specialTeamUnitIds);
    soundEngine.playWaveStart();
    if (res.mentor) pushMentor(res.mentor);
    syncUiFromSim(true);
  }, [simRef, teamUnitIds, specialTeamUnitIds, pushMentor, syncUiFromSim]);

  const handleActivateContract = useCallback(
    (chosenBet: number) => {
      const offer = simRef.current.availableContractOffer;
      if (!offer) {
        soundEngine.playError();
        syncUiFromSim(true);
        return;
      }
      const res = activateContractAction(
        simRef.current,
        offer,
        chosenBet,
        teamUnitIds,
        specialTeamUnitIds,
      );
      if (!res.activated) {
        soundEngine.playError();
        syncUiFromSim(true);
        return;
      }
      soundEngine.playTap();
      syncUiFromSim(true);
    },
    [simRef, teamUnitIds, specialTeamUnitIds, syncUiFromSim],
  );

  const handleDismissContractResult = useCallback(() => {
    simRef.current.lastContractResult = null;
    syncUiFromSim(true);
  }, [simRef, syncUiFromSim]);

  const handleFocusTower = useCallback(
    (slotId?: string) => {
      const targetSlotId = slotId ?? selectedSlotId;
      if (!targetSlotId) return;
      const tower = simRef.current.placedTowers.find(
        (t) => t.slotId === targetSlotId,
      );
      if (!tower) return;
      soundEngine.playTap();
      focusNonceRef.current += 1;
      setCameraFocusRequest({
        nonce: focusNonceRef.current,
        x: tower.x,
        y: tower.y + 0.35,
        z: tower.z,
      });
    },
    [selectedSlotId, simRef],
  );

  useMatchEffects({
    status,
    setStatus: handleSetStatus,
    stageId,
    mentorEnabled,
    mentorTriggeredRef,
    autoWave,
    waveActive: sim.waveActive,
    waveIndex: sim.waveIndex,
    placedTowerCount: placedTowers.length,
    suppressTitleHotkeys: stageSelectorOpen,
    suppressPauseHotkey:
      stageSelectorOpen || Boolean(sim.pendingCaptureChoice),
    suppressAutoWave: Boolean(sim.pendingCaptureChoice),
    hasSelectedTower: Boolean(selectedSlotId),
    pushMentor,
    handleStartGame,
    handleStartWave,
    onFocusSelectedTower: handleFocusTower,
  });

  const hasBossInWave = useMemo(() => {
    const wave = STAGES[stageId]?.waves[sim.waveIndex];
    const waveHasBoss = Boolean(
      wave?.isBossWave || wave?.groups.some((g) => g.kind === 'boss'),
    );
    const activeBossOnField = enemies.some((e) => e.kind === 'boss');
    return activeBossOnField || (sim.waveActive && waveHasBoss);
  }, [stageId, sim.waveIndex, sim.waveActive, enemies]);

  useEffect(() => {
    const stageBiome = STAGES[stageId]?.biome;
    if (status === 'victory' || status === 'gameover') {
      soundEngine.setMusicDucked(false);
      soundEngine.setMusicMode('none', stageBiome);
      return;
    }
    if (
      status === 'title' ||
      ui.activeTab !== 'play' ||
      campOpen ||
      stageSelectorOpen
    ) {
      soundEngine.setMusicDucked(false);
      soundEngine.setMusicMode('lobby', stageBiome);
      return;
    }
    soundEngine.setMusicDucked(status === 'paused');
    soundEngine.setMusicMode(hasBossInWave ? 'boss' : 'battle', stageBiome);
  }, [status, ui.activeTab, campOpen, stageSelectorOpen, hasBossInWave, stageId]);

  useEffect(() => {
    return () => {
      soundEngine.setMusicMode('none');
    };
  }, []);

  const handleCaptureEnemy = useCallback(
    (enemyId: string) => {
      const res = captureEnemyAction(simRef.current, enemyId, recruitMode);
      if (res.sfx === 'capture_fail') soundEngine.playCaptureAttempt(false);
      if (res.sfx === 'capture_success') soundEngine.playCaptureAttempt(true);
      if (res.clearRecruitMode) setRecruitMode(false);
      if (res.mentor) pushMentor(res.mentor);
      if (res.captured) {
        saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
        syncUiFromSim(true);
      }
    },
    [recruitMode, simRef, setRecruitMode, pushMentor, saveSnapshot, syncUiFromSim],
  );

  const handlePromoteUnit = useCallback(
    (instanceId: string) => {
      const isTemporaryMatchPromotion = statusRef.current !== 'title';
      const res = promoteUnitAction(
        simRef.current,
        instanceId,
        mentorTriggeredRef.current.firstSynergyOrEvolve,
        { temporary: isTemporaryMatchPromotion },
      );
      if (!res.promoted) return;
      soundEngine.playEvolve();
      if (res.markedFirstEvolve) {
        mentorTriggeredRef.current.firstSynergyOrEvolve = true;
      }
      if (res.mentor) pushMentor(res.mentor);
      if (!isTemporaryMatchPromotion) {
        saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      }
      syncUiFromSim(true);
    },
    [simRef, pushMentor, saveSnapshot, syncUiFromSim],
  );

  const handlePromoteTowerSlot = useCallback(
    (slotId: string) => {
      const tower = simRef.current.placedTowers.find(
        (t) => t.slotId === slotId,
      );
      if (tower) handlePromoteUnit(tower.unitInstanceId);
    },
    [simRef, handlePromoteUnit],
  );

  const handleEvolveUnitByXp = useCallback(
    (instanceId: string) => {
      const res = evolveUnitByXpAction(
        simRef.current,
        instanceId,
        mentorTriggeredRef.current.firstSynergyOrEvolve,
      );
      if (!res.evolved) return;
      soundEngine.playEvolve();
      setDeferredXpUpgradeKeys((prev) =>
        prev.filter((k) => !k.startsWith(`${instanceId}:`)),
      );
      if (res.markedFirstEvolve) {
        mentorTriggeredRef.current.firstSynergyOrEvolve = true;
      }
      if (res.mentor) pushMentor(res.mentor);
      saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      syncUiFromSim(true);
    },
    [simRef, pushMentor, saveSnapshot, syncUiFromSim],
  );

  const handleDeferXpUpgrade = useCallback(
    (instanceId: string, starLevel: 1 | 2 | 3) => {
      soundEngine.playTap();
      const key = `${instanceId}:${starLevel}`;
      setDeferredXpUpgradeKeys((prev) =>
        prev.includes(key) ? prev : [...prev, key],
      );
    },
    [],
  );

  const handleChoosePowerEvolution = useCallback(
    (instanceId: string, evolutionId: string) => {
      const res = chooseUnitPowerEvolutionAction(
        simRef.current,
        instanceId,
        evolutionId,
      );
      if (!res.evolved) return;
      soundEngine.playEvolve();
      setDeferredPowerEvoIds((prev) => prev.filter((id) => id !== instanceId));
      syncContractState(simRef.current, teamUnitIds, specialTeamUnitIds);
      if (res.mentor) pushMentor(res.mentor);
      saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      syncUiFromSim(true);
    },
    [simRef, teamUnitIds, specialTeamUnitIds, pushMentor, saveSnapshot, syncUiFromSim],
  );

  const handleDeferPowerEvolution = useCallback((instanceId: string) => {
    soundEngine.playTap();
    setDeferredPowerEvoIds((prev) =>
      prev.includes(instanceId) ? prev : [...prev, instanceId],
    );
  }, []);

  const handleReviewPowerEvolution = useCallback((instanceId: string) => {
    soundEngine.playTap();
    setDeferredPowerEvoIds((prev) => prev.filter((id) => id !== instanceId));
  }, []);

  const handleRemoveTower = useCallback(
    (slotId: string) => {
      if (!removeTowerAction(simRef.current, slotId, spawnPointsRef.current)) {
        return;
      }
      soundEngine.playRecall();
      if (
        rescueSelection &&
        (rescueSelection.casterSlotId === slotId ||
          rescueSelection.targetSlotId === slotId)
      ) {
        setRescueSelection(null);
      }
      setSelectedSlotId(null);
      syncContractState(simRef.current, teamUnitIds, specialTeamUnitIds);
      syncUiFromSim(true);
    },
    [simRef, teamUnitIds, specialTeamUnitIds, rescueSelection, syncUiFromSim],
  );

  const handleCycleTargeting = useCallback(
    (slotId: string) => {
      if (!cycleTargetingAction(simRef.current, slotId)) return;
      soundEngine.playTap();
      syncUiFromSim(true);
    },
    [simRef, syncUiFromSim],
  );

  const handleSetTargeting = useCallback(
    (slotId: string, mode: TargetingMode) => {
      if (!setTargetingAction(simRef.current, slotId, mode)) return;
      soundEngine.playTap();
      syncUiFromSim(true);
    },
    [simRef, syncUiFromSim],
  );

  const removePlacedTowerByUnit = useCallback(
    (unitId: string) => {
      const removed = simRef.current.placedTowers.filter(
        (t) => t.unitInstanceId === unitId,
      );
      if (removed.length === 0) return;
      simRef.current.placedTowers = simRef.current.placedTowers.filter(
        (t) => t.unitInstanceId !== unitId,
      );
      if (
        selectedSlotId &&
        removed.some((t) => t.slotId === selectedSlotId)
      ) {
        setSelectedSlotId(null);
      }
    },
    [simRef, selectedSlotId, setSelectedSlotId],
  );

  const handleToggleTeamMember = useCallback(
    (instanceId: string) => {
      if (teamUnitIds.includes(instanceId)) {
        removePlacedTowerByUnit(instanceId);
        const nextTeamIds = teamUnitIds.filter((id) => id !== instanceId);
        setTeamUnitIds(nextTeamIds);
        if (selectedTeamUnitId === instanceId) {
          setSelectedTeamUnitId(nextTeamIds[0] ?? specialTeamUnitIds[0] ?? null);
        }
        setRosterNotice(null);
        soundEngine.playTap();
        syncContractState(simRef.current, nextTeamIds, specialTeamUnitIds);
        syncUiFromSim(true);
        saveSnapshot({ nextTeamIds });
        return;
      }

      const check = canAddUnitToTeam(
        simRef.current.ownedUnits,
        teamUnitIds,
        instanceId,
        specialTeamUnitIds,
        petTeamUnitIds,
      );
      if (!check.allowed) {
        soundEngine.playError();
        setRosterNotice(check.reason ?? 'Limite do time ativo atingido.');
        return;
      }

      const nextTeamIds = [...teamUnitIds, instanceId];
      setTeamUnitIds(nextTeamIds);
      setRosterNotice(null);
      soundEngine.playTap();
      syncContractState(simRef.current, nextTeamIds, specialTeamUnitIds);
      syncUiFromSim(true);
      saveSnapshot({ nextTeamIds });
    },
    [
      simRef,
      teamUnitIds,
      specialTeamUnitIds,
      petTeamUnitIds,
      selectedTeamUnitId,
      removePlacedTowerByUnit,
      setTeamUnitIds,
      setSelectedTeamUnitId,
      syncUiFromSim,
      saveSnapshot,
    ],
  );

  const handleToggleSpecialTeamMember = useCallback(
    (instanceId: string) => {
      if (specialTeamUnitIds.includes(instanceId)) {
        removePlacedTowerByUnit(instanceId);
        const nextSpecialIds = specialTeamUnitIds.filter(
          (id) => id !== instanceId,
        );
        setSpecialTeamUnitIds(nextSpecialIds);
        if (selectedTeamUnitId === instanceId) {
          setSelectedTeamUnitId(teamUnitIds[0] ?? nextSpecialIds[0] ?? null);
        }
        setRosterNotice(null);
        soundEngine.playTap();
        syncContractState(simRef.current, teamUnitIds, nextSpecialIds);
        syncUiFromSim(true);
        saveSnapshot({ nextSpecialIds });
        return;
      }

      const check = canAddUnitToSpecialTeam(
        simRef.current.ownedUnits,
        specialTeamUnitIds,
        teamUnitIds,
        instanceId,
        petTeamUnitIds,
      );
      if (!check.allowed) {
        soundEngine.playError();
        setRosterNotice(
          check.reason ?? 'Não foi possível escalar no espaço especial.',
        );
        return;
      }

      const nextSpecialIds = [...specialTeamUnitIds, instanceId];
      setSpecialTeamUnitIds(nextSpecialIds);
      setRosterNotice(null);
      soundEngine.playTap();
      syncContractState(simRef.current, teamUnitIds, nextSpecialIds);
      syncUiFromSim(true);
      saveSnapshot({ nextSpecialIds });
    },
    [
      simRef,
      specialTeamUnitIds,
      teamUnitIds,
      petTeamUnitIds,
      selectedTeamUnitId,
      removePlacedTowerByUnit,
      setSpecialTeamUnitIds,
      setSelectedTeamUnitId,
      syncUiFromSim,
      saveSnapshot,
    ],
  );

  const handleTogglePetTeamMember = useCallback(
    (instanceId: string) => {
      if (petTeamUnitIds.includes(instanceId)) {
        removePlacedTowerByUnit(instanceId);
        const nextPetIds = petTeamUnitIds.filter((id) => id !== instanceId);
        setPetTeamUnitIds(nextPetIds);
        if (selectedTeamUnitId === instanceId) {
          setSelectedTeamUnitId(
            teamUnitIds[0] ?? specialTeamUnitIds[0] ?? nextPetIds[0] ?? null,
          );
        }
        setRosterNotice(null);
        soundEngine.playTap();
        syncContractState(simRef.current, teamUnitIds, specialTeamUnitIds);
        syncUiFromSim(true);
        saveSnapshot({ nextPetIds });
        return;
      }

      const unit = simRef.current.ownedUnits.find(
        (u) => u.instanceId === instanceId,
      );
      const isValidPet = unit
        ? isPetUnitCategory(getUnitCategory(getCharacterDef(unit.characterId)))
        : false;

      if (isValidPet && petTeamUnitIds.length >= 1) {
        for (const prevPetId of petTeamUnitIds) {
          removePlacedTowerByUnit(prevPetId);
        }
        const nextPetIds = [instanceId];
        setPetTeamUnitIds(nextPetIds);
        if (
          selectedTeamUnitId &&
          petTeamUnitIds.includes(selectedTeamUnitId)
        ) {
          setSelectedTeamUnitId(instanceId);
        }
        setRosterNotice(null);
        soundEngine.playTap();
        syncContractState(simRef.current, teamUnitIds, specialTeamUnitIds);
        syncUiFromSim(true);
        saveSnapshot({ nextPetIds });
        return;
      }

      const check = canAddUnitToPetTeam(
        simRef.current.ownedUnits,
        petTeamUnitIds,
        teamUnitIds,
        specialTeamUnitIds,
        instanceId,
      );
      if (!check.allowed) {
        soundEngine.playError();
        setRosterNotice(
          check.reason ?? 'Não foi possível escalar no espaço de Pet.',
        );
        return;
      }

      const nextPetIds = [...petTeamUnitIds, instanceId];
      setPetTeamUnitIds(nextPetIds);
      setRosterNotice(null);
      soundEngine.playTap();
      syncContractState(simRef.current, teamUnitIds, specialTeamUnitIds);
      syncUiFromSim(true);
      saveSnapshot({ nextPetIds });
    },
    [
      simRef,
      petTeamUnitIds,
      teamUnitIds,
      specialTeamUnitIds,
      selectedTeamUnitId,
      removePlacedTowerByUnit,
      setPetTeamUnitIds,
      setSelectedTeamUnitId,
      syncUiFromSim,
      saveSnapshot,
    ],
  );

  const handleReleaseUnit = useCallback(
    (instanceId: string) => {
      const nextOwnedUnits = simRef.current.ownedUnits.filter(
        (u) => u.instanceId !== instanceId,
      );
      if (nextOwnedUnits.length === simRef.current.ownedUnits.length) return;
      simRef.current.ownedUnits = nextOwnedUnits;

      removePlacedTowerByUnit(instanceId);

      const nextTeamIds = teamUnitIds.filter((id) => id !== instanceId);
      const nextSpecialIds = specialTeamUnitIds.filter(
        (id) => id !== instanceId,
      );
      const nextPetIds = petTeamUnitIds.filter((id) => id !== instanceId);

      if (nextTeamIds.length !== teamUnitIds.length) {
        setTeamUnitIds(nextTeamIds);
      }
      if (nextSpecialIds.length !== specialTeamUnitIds.length) {
        setSpecialTeamUnitIds(nextSpecialIds);
      }
      if (nextPetIds.length !== petTeamUnitIds.length) {
        setPetTeamUnitIds(nextPetIds);
      }
      if (selectedTeamUnitId === instanceId) {
        setSelectedTeamUnitId(null);
      }

      setRosterNotice(null);
      soundEngine.playRecall();
      syncContractState(simRef.current, nextTeamIds, nextSpecialIds);
      syncUiFromSim(true);
      saveSnapshot({
        nextOwnedUnits: [...nextOwnedUnits],
        nextTeamIds,
        nextSpecialIds,
        nextPetIds,
      });
    },
    [
      simRef,
      teamUnitIds,
      specialTeamUnitIds,
      petTeamUnitIds,
      selectedTeamUnitId,
      removePlacedTowerByUnit,
      setTeamUnitIds,
      setSpecialTeamUnitIds,
      setPetTeamUnitIds,
      setSelectedTeamUnitId,
      syncUiFromSim,
      saveSnapshot,
    ],
  );

  const handleRecruitAllyCopy = useCallback(
    (characterId: string) => {
      const res = recruitAllyCopyAction(simRef.current, characterId);
      if (!res.recruited) {
        soundEngine.playError();
        setRosterNotice(res.message);
        return;
      }
      soundEngine.playPlace();
      setRosterNotice(res.message);
      saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      syncUiFromSim(true);
    },
    [simRef, saveSnapshot, syncUiFromSim],
  );

  const handleActivateGravityCall = useCallback(
    (slotId: string) => {
      const res = activateGravityCallAction(simRef.current, slotId, {
        onSpecial: (el, id) => soundEngine.playSpecial(el, id),
      });
      if (!res.activated) {
        soundEngine.playError();
        return;
      }
      syncUiFromSim(true);
    },
    [simRef, syncUiFromSim],
  );

  const handleResolveCaptureChoice = useCallback(
    (mode: 'recruit' | 'strengthen', targetInstanceId?: string) => {
      const token = simRef.current.pendingCaptureChoice?.token;
      if (!token) return;
      const res = resolveCaptureChoiceAction(
        simRef.current,
        token,
        mode,
        targetInstanceId,
      );
      if (res.sfx === 'capture_success') soundEngine.playCaptureAttempt(true);
      if (res.sfx === 'error') soundEngine.playError();
      if (res.mentor) pushMentor(res.mentor);
      saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      syncUiFromSim(true);
    },
    [simRef, pushMentor, saveSnapshot, syncUiFromSim],
  );

  const handleDismissCaptureChoice = useCallback(() => {
    if (!simRef.current.pendingCaptureChoice) return;
    simRef.current.pendingCaptureChoice = null;
    syncUiFromSim(true);
  }, [simRef, syncUiFromSim]);

  const handleStepSimulation = useCallback(
    (dt: number) => {
      if (status !== 'playing') return;
      let xpUnlockedDuringStep = false;
      const unlockedKeys: string[] = [];
      const result = stepSimulation(
        simRef.current,
        dt,
        buildStepSimulationCallbacks({
          spawnPoints: spawnPointsRef.current,
          triggers: mentorTriggeredRef.current,
          pushMentor,
          onXpUpgradeReady: (unit) => {
            xpUnlockedDuringStep = true;
            unlockedKeys.push(`${unit.instanceId}:${unit.starLevel}`);
          },
          onEnemyDamagedVisual: (info) => {
            const now = performance.now();
            spawnDamageNumber(feelRef.current, now, {
              x: info.x,
              y: info.y + 1.05 * info.scale,
              z: info.z,
              amount: info.amount,
              isCrit: info.isCrit,
            });
            if (
              info.isEliteOrBoss ||
              info.isHeavy ||
              (info.isCrit && info.amount >= HIT_STOP_HEAVY_DAMAGE_THRESHOLD)
            ) {
              triggerHitStop(feelRef.current, now);
            }
          },
          onBossSlamVisual: () => {
            triggerCameraShake(
              feelRef.current,
              CAMERA_SHAKE_BOSS_SLAM_AMP,
              reducedShakeAndFlashRef.current,
            );
          },
          onHeavyExplosionVisual: () => {
            triggerCameraShake(
              feelRef.current,
              CAMERA_SHAKE_EXPLOSION_AMP,
              reducedShakeAndFlashRef.current,
            );
          },
          onDamageBaseVisual: () => {
            triggerCameraShake(
              feelRef.current,
              CAMERA_SHAKE_LIFE_LOST_AMP,
              reducedShakeAndFlashRef.current,
            );
          },
          onGameOver: () => {
            simRef.current.ownedUnits = clearRunTemporaryUpgrades(
              simRef.current.ownedUnits,
            );
            const lossRes = recordRunGameOverLoss({
              currentEnemyLosses: enemyLossesRef.current,
              runId: runIdRef.current,
              countedLossRunIds: countedLossRunIdsRef.current,
            });
            if (lossRes.counted) {
              enemyLossesRef.current = lossRes.nextEnemyLosses;
              setEnemyLosses(lossRes.nextEnemyLosses);
              saveSnapshot({
                nextEnemyLosses: lossRes.nextEnemyLosses,
                nextOwnedUnits: [...simRef.current.ownedUnits],
              });
            }
            handleSetStatus('gameover');
          },
          onVictory: (nextUnlockIndex) => {
            setStatus('victory');
            if (victoryAwardedThisRunRef.current) return;
            victoryAwardedThisRunRef.current = true;

            const currentStageDef = STAGES[simRef.current.stageId];
            if (currentStageDef) {
              const reward = getStageUnlockReward(currentStageDef.mapIndex);
              if (
                reward &&
                !simRef.current.ownedUnits.some(
                  (u) => u.characterId === reward.characterId,
                )
              ) {
                const nextInstanceId = `unit-${simRef.current.ownedUnits.length + 1}`;
                const newUnit: OwnedUnit = {
                  instanceId: nextInstanceId,
                  characterId: reward.characterId,
                  starLevel: 1,
                  xp: 0,
                  xpToNext: 100,
                };
                simRef.current.ownedUnits = [
                  ...simRef.current.ownedUnits,
                  newUnit,
                ];
                setOwnedUnits([...simRef.current.ownedUnits]);
                setRosterNotice(reward.message);
              }
            }

            const { breakdown, nextStageProgress, nextCentelhas } =
              resolveStageVictoryRewards({
                stageId: simRef.current.stageId,
                lives: simRef.current.lives,
                leakedCount: simRef.current.leakedCount,
                currentCentelhas: centelhasRef.current,
                stageProgress: stageProgressRef.current,
              });
            centelhasRef.current = nextCentelhas;
            stageProgressRef.current = nextStageProgress;
            setCentelhas(nextCentelhas);
            setStageProgress(nextStageProgress);
            setLastVictoryReward(breakdown);

            const nextMax =
              nextUnlockIndex !== null
                ? Math.max(maxUnlockedRef.current, nextUnlockIndex)
                : maxUnlockedRef.current;
            maxUnlockedRef.current = nextMax;
            setMaxUnlockedIndex(nextMax);

            saveSnapshot({
              maxUnlocked: nextMax,
              nextOwnedUnits: [...simRef.current.ownedUnits],
              nextCentelhas,
              nextStageProgress,
            });
          },
        }),
      );
      if (xpUnlockedDuringStep) {
        setDeferredXpUpgradeKeys((prev) =>
          prev.filter((k) => !unlockedKeys.includes(k)),
        );
        saveSnapshot({ nextOwnedUnits: [...simRef.current.ownedUnits] });
      }
      if (rescueSelection) {
        const casterTower = simRef.current.placedTowers.find(
          (t) => t.slotId === rescueSelection.casterSlotId,
        );
        const targetTower = rescueSelection.targetSlotId
          ? simRef.current.placedTowers.find(
              (t) => t.slotId === rescueSelection.targetSlotId,
            )
          : undefined;
        if (
          !casterTower ||
          casterTower.incapacitated ||
          casterTower.hp <= 0 ||
          (rescueSelection.targetSlotId &&
            (!targetTower || targetTower.incapacitated || targetTower.hp <= 0))
        ) {
          setRescueSelection(null);
        }
      }
      syncUiFromSim(
        result.waveCompleted || result.gameOver || xpUnlockedDuringStep,
      );
    },
    [
      status,
      simRef,
      pushMentor,
      saveSnapshot,
      rescueSelection,
      setOwnedUnits,
      syncUiFromSim,
    ],
  );

  const handleUpdateSpawnPoint = useCallback(
    (slotId: string, worldPos: [number, number, number]) => {
      spawnPointsRef.current[slotId] = worldPos;
    },
    [],
  );

  const handleSendToTeamFromStudio = useCallback(
    (characterId: string): { ok: boolean; message: string } => {
      const res = sendToTeamFromStudioAction(
        simRef.current,
        teamUnitIds,
        characterId,
        specialTeamUnitIds,
      );
      const nextOwned = [...simRef.current.ownedUnits];
      if (res.addedOwnedUnit) setOwnedUnits(nextOwned);
      if (res.sfx === 'tap') soundEngine.playTap();
      if (res.sfx === 'place') soundEngine.playPlace();
      if (res.sfx === 'error') soundEngine.playError();
      const nextTeam = res.nextTeamUnitIds ?? teamUnitIds;
      const nextSpecial = res.nextSpecialTeamUnitIds ?? specialTeamUnitIds;
      if (res.nextTeamUnitIds) setTeamUnitIds(res.nextTeamUnitIds);
      if (res.nextSpecialTeamUnitIds) {
        setSpecialTeamUnitIds(res.nextSpecialTeamUnitIds);
      }
      if (res.nextTeamUnitIds || res.nextSpecialTeamUnitIds) {
        syncContractState(simRef.current, nextTeam, nextSpecial);
        syncUiFromSim(true);
      }
      if (res.selectedUnitId) setSelectedTeamUnitId(res.selectedUnitId);
      if (res.addedOwnedUnit || res.nextTeamUnitIds || res.nextSpecialTeamUnitIds) {
        saveSnapshot({
          nextOwnedUnits: nextOwned,
          nextTeamIds: nextTeam,
          nextSpecialIds: nextSpecial,
        });
      }
      return { ok: res.ok, message: res.message };
    },
    [
      teamUnitIds,
      specialTeamUnitIds,
      petTeamUnitIds,
      simRef,
      setOwnedUnits,
      setTeamUnitIds,
      setSpecialTeamUnitIds,
      setSelectedTeamUnitId,
      saveSnapshot,
    ],
  );

  return {
    isSoftwareGl,
    isDevMode,
    status,
    setStatus: handleSetStatus,
    stageId,
    nextStageId,
    maxUnlockedIndex,
    stageSelectorOpen,
    setStageSelectorOpen,
    ...ui,
    ownedUnits,
    teamUnitIds,
    specialTeamUnitIds,
    petTeamUnitIds,
    placedTowers,
    simRef,
    feelRef,
    unitHealthByInstanceId: sim.unitHealthByInstanceId,
    synergies,
    enemies,
    projectiles: sim.projectiles,
    enemyProjectiles: sim.enemyProjectiles,
    particles: sim.particles,
    powerVfx: sim.powerVfx,
    hazardZones: sim.hazardZones,
    guardianLanterns: sim.guardianLanterns,
    waveIndex: sim.waveIndex,
    waveActive: sim.waveActive,
    gold: sim.gold,
    lives: sim.lives,
    leakedCount: sim.leakedCount,
    captureCharges,
    capturableEnemyCount,
    xpReadyUnits,
    powerEvoReadyUnits,
    deferredPowerEvoIds,
    capturedCount: sim.capturedCount,
    pendingCaptureChoice: sim.pendingCaptureChoice,
    availableContractOffer: sim.availableContractOffer,
    pactarioFieldStatus,
    activeContract: sim.activeContract,
    lastContractResult: sim.lastContractResult,
    rosterNotice,
    setRosterNotice,
    selectedTeamUnitId,
    setSelectedTeamUnitId,
    selectedSlotId,
    setSelectedSlotId,
    cameraFocusRequest,
    handleFocusTower,
    rescueSelection,
    eligibleRescueTargetIds,
    handleStartGame,
    handleRestartGame,
    handleSelectStage,
    handleNextStage,
    handleSelectTower,
    handlePlaceTowerAt,
    handleStartWave,
    handleActivateContract,
    handleDismissContractResult,
    handleCaptureEnemy,
    handleResolveCaptureChoice,
    handleDismissCaptureChoice,
    handleActivateGravityCall,
    handleStartRescueFlow,
    handleSelectRescueTarget,
    handleExecuteRescueTo,
    handleCancelRescueFlow,
    handleRecruitAllyCopy,
    handlePromoteUnit,
    handlePromoteTowerSlot,
    handleEvolveUnitByXp,
    handleDeferXpUpgrade,
    handleChoosePowerEvolution,
    handleDeferPowerEvolution,
    handleReviewPowerEvolution,
    handleRemoveTower,
    handleCycleTargeting,
    handleSetTargeting,
    handleToggleTeamMember,
    handleToggleSpecialTeamMember,
    handleTogglePetTeamMember,
    handleReleaseUnit,
    handleStepSimulation,
    handleUpdateSpawnPoint,
    centelhas,
    stageProgress,
    alliedCrowdCount: deriveAlliedCrowdCount(stageProgress),
    enemyCrowdCount: enemyLosses,
    lastVictoryReward,
    unlockedForms,
    activeForms,
    campOpen,
    setCampOpen,
    handleUnlockForm,
    handleSelectForm,
    handleSpendCentelhas,
    handleSendToTeamFromStudio,
  };
}
