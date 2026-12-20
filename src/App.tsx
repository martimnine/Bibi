import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_LIVES, STAGES } from './game/constants';
import type { BoardCursorMode } from './game/rules';
import { useGameController } from './game/useGameController';
import { useGamepadController } from './hooks/useGamepadController';
import { syncActiveFormsForThumbnails } from './three/creatureThumbnailRenderer';
import { useGlbLibrary } from './three/useGlbLibrary';
import { BoardCursorOverlay } from './components/three/board/BoardCursorOverlay';
import { TitleScreen } from './components/ui/TitleScreen';
import type { TrailerCameraPose } from './trailer/trailerTimeline';

const GameHud = lazy(() =>
  import('./components/ui/GameHud').then((m) => ({
    default: m.GameHud,
  })),
);

const TrailerDirector = lazy(() =>
  import('./trailer/TrailerDirector').then((m) => ({
    default: m.TrailerDirector,
  })),
);

const TacticalBoardScene = lazy(() =>
  import('./components/three/TacticalBoardScene').then((m) => ({
    default: m.TacticalBoardScene,
  })),
);

const RosterView = lazy(() =>
  import('./components/ui/RosterView').then((m) => ({
    default: m.RosterView,
  })),
);

const GlbStudioView = lazy(() =>
  import('./components/ui/GlbStudioView').then((m) => ({
    default: m.GlbStudioView,
  })),
);

const GameModals = lazy(() =>
  import('./components/ui/GameModals').then((m) => ({
    default: m.GameModals,
  })),
);

const StageSelectorModal = lazy(() =>
  import('./components/ui/StageSelectorModal').then((m) => ({
    default: m.StageSelectorModal,
  })),
);

const CaptureChoiceModal = lazy(() =>
  import('./components/ui/hud/CaptureChoiceModal').then((m) => ({
    default: m.CaptureChoiceModal,
  })),
);

const KitShowcasePage = lazy(() =>
  import('./components/ui/KitShowcasePage').then((m) => ({
    default: m.KitShowcasePage,
  })),
);

const CampModal = lazy(() =>
  import('./components/ui/lobby/CampModal').then((m) => ({
    default: m.CampModal,
  })),
);

const SceneLoadingFallback: React.FC = () => (
  <div className="fixed inset-0 z-10 flex items-center justify-center bg-[#2B1D47] text-[#F3E9D2]">
    <div className="rounded-2xl border-2 border-[#5B3A92] bg-[#3E2B63] px-5 py-3 shadow-[3px_4px_0_#201336] font-display text-sm font-bold">
      Carregando tabuleiro 3D...
    </div>
  </div>
);

export function App() {
  const ctrl = useGameController();
  const glb = useGlbLibrary();
  const trailerCameraPoseRef = useRef<TrailerCameraPose | null>(null);

  const gamepad = useGamepadController({
    enabled: ctrl.gamepadEnabled,
    status: ctrl.status,
    activeTab: ctrl.activeTab,
    stageId: ctrl.stageId,
    stageSelectorOpen: ctrl.stageSelectorOpen,
    campOpen: ctrl.campOpen,
    pendingCaptureChoice: ctrl.pendingCaptureChoice,
    teamUnitIds: ctrl.teamUnitIds,
    specialTeamUnitIds: ctrl.specialTeamUnitIds,
    petTeamUnitIds: ctrl.petTeamUnitIds,
    ownedUnits: ctrl.ownedUnits,
    placedTowers: ctrl.placedTowers,
    selectedTeamUnitId: ctrl.selectedTeamUnitId,
    selectedSlotId: ctrl.selectedSlotId,
    rescueSelection: ctrl.rescueSelection,
    eligibleRescueTargetIds: ctrl.eligibleRescueTargetIds,
    onSelectTeamUnit: ctrl.setSelectedTeamUnitId,
    onSelectTower: ctrl.handleSelectTower,
    onPlaceTowerAt: ctrl.handlePlaceTowerAt,
    onPromoteTowerSlot: ctrl.handlePromoteTowerSlot,
    onClearSlotSelection: () => ctrl.setSelectedSlotId(null),
    onActivateGravityCall: ctrl.handleActivateGravityCall,
    onStartRescueFlow: ctrl.handleStartRescueFlow,
    onSelectRescueTarget: ctrl.handleSelectRescueTarget,
    onExecuteRescueTo: ctrl.handleExecuteRescueTo,
    onCancelRescueFlow: ctrl.handleCancelRescueFlow,
    onToggleSpeed: () =>
      ctrl.setSpeedMultiplier((prev) => (prev === 1 ? 2 : 1)),
    onStartWave: ctrl.handleStartWave,
    onCloseStageSelector: () => ctrl.setStageSelectorOpen(false),
    onCloseCamp: () => ctrl.setCampOpen(false),
    onResume: () => ctrl.setStatus('playing'),
  });

  const { isTrailerMode, showTrailerHud, isKitShowcase } = useMemo(() => {
    if (typeof window === 'undefined') {
      return { isTrailerMode: false, showTrailerHud: false, isKitShowcase: false };
    }
    const params = new URLSearchParams(window.location.search);
    return {
      isTrailerMode: params.get('trailer') === '1',
      showTrailerHud: params.get('hud') === '1',
      isKitShowcase:
        window.location.pathname === '/kit' || params.get('kit') === '1',
    };
  }, []);

  useEffect(() => {
    if (isTrailerMode && ctrl.status === 'title') {
      ctrl.handleStartGame();
    }
  }, [isTrailerMode, ctrl.status, ctrl.handleStartGame]);

  useEffect(() => {
    syncActiveFormsForThumbnails(ctrl.activeForms);
  }, [ctrl.activeForms]);

  const currentStage = STAGES[ctrl.stageId];
  const isTitle = ctrl.status === 'title';
  const [boardCursorMode, setBoardCursorMode] = useState<BoardCursorMode>('normal');
  const showStudio = true;
  const isBoardPaused =
    ctrl.status !== 'playing' ||
    ctrl.activeTab !== 'play' ||
    ctrl.stageSelectorOpen ||
    Boolean(ctrl.pendingCaptureChoice);

  if (isKitShowcase) {
    return (
      <Suspense fallback={null}>
        <KitShowcasePage />
      </Suspense>
    );
  }

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#2B1D47] text-[#F3E9D2] select-none">
      <BoardCursorOverlay
        enabled={true}
        mode={isTitle || isBoardPaused ? 'normal' : boardCursorMode}
      />
      {!isTitle && (
        <Suspense fallback={<SceneLoadingFallback />}>
          <TacticalBoardScene
            stageId={ctrl.stageId}
            maxUnlockedIndex={ctrl.maxUnlockedIndex}
            alliedCrowdCount={ctrl.alliedCrowdCount}
            enemyCrowdCount={ctrl.enemyCrowdCount}
            onCursorModeChange={setBoardCursorMode}
            isSoftwareGl={ctrl.isSoftwareGl}
            isTitleMode={isTitle}
            isPaused={isBoardPaused}
            speedMultiplier={ctrl.speedMultiplier}
            lives={ctrl.lives}
            maxLives={INITIAL_LIVES}
            captureCharges={ctrl.captureCharges}
            recruitMode={ctrl.recruitMode}
            selectedSlotId={ctrl.selectedSlotId}
            selectedTeamUnitId={ctrl.selectedTeamUnitId}
            placedTowers={ctrl.placedTowers}
            ownedUnits={ctrl.ownedUnits}
            teamUnitIds={ctrl.teamUnitIds}
            synergies={ctrl.synergies}
            enemies={ctrl.enemies}
            projectiles={ctrl.projectiles}
            enemyProjectiles={ctrl.enemyProjectiles}
            particles={ctrl.particles}
            powerVfx={ctrl.powerVfx}
            hazardZones={ctrl.hazardZones}
            guardianLanterns={ctrl.guardianLanterns}
            pactarioContractActive={Boolean(
              (ctrl.availableContractOffer && ctrl.pactarioFieldStatus === 'active') ||
                (ctrl.activeContract &&
                  !ctrl.activeContract.resolved &&
                  !ctrl.activeContract.suspended),
            )}
            customGlbs={glb.customGlbs}
            activeForms={ctrl.activeForms}
            cameraPresetNonce={ctrl.cameraPresetNonce}
            focusRequest={ctrl.cameraFocusRequest}
            gamepadCursorCell={gamepad.cursorCell}
            gamepadCameraInputRef={gamepad.cameraInputRef}
            trailerCameraPoseRef={isTrailerMode ? trailerCameraPoseRef : undefined}
            preserveDrawingBuffer={isTrailerMode}
            rescueSelection={ctrl.rescueSelection}
            eligibleRescueTargetIds={ctrl.eligibleRescueTargetIds}
            simRef={ctrl.simRef}
            feelRef={ctrl.feelRef}
            reducedShakeAndFlash={ctrl.reducedShakeAndFlash}
            onSelectTower={ctrl.handleSelectTower}
            onPlaceTowerAt={ctrl.handlePlaceTowerAt}
            onExecuteRescueTo={ctrl.handleExecuteRescueTo}
            onClearSelection={() => ctrl.setSelectedSlotId(null)}
            onCaptureEnemy={ctrl.handleCaptureEnemy}
            onStepSimulation={ctrl.handleStepSimulation}
            onUpdateSpawnPoint={ctrl.handleUpdateSpawnPoint}
          />
        </Suspense>
      )}

      {isTitle && ctrl.activeTab === 'play' && (
        <TitleScreen
          stageId={ctrl.stageId}
          maxUnlockedIndex={ctrl.maxUnlockedIndex}
          gold={ctrl.gold}
          centelhas={ctrl.centelhas}
          captureCharges={ctrl.captureCharges}
          ownedUnits={ctrl.ownedUnits}
          teamUnitIds={ctrl.teamUnitIds}
          specialTeamUnitIds={ctrl.specialTeamUnitIds}
          customGlbs={glb.customGlbs}
          activeForms={ctrl.activeForms}
          isSoftwareGl={ctrl.isSoftwareGl}
          muted={ctrl.muted}
          masterVolume={ctrl.masterVolume}
          musicVolume={ctrl.musicVolume}
          sfxVolume={ctrl.sfxVolume}
          mentorEnabled={ctrl.mentorEnabled}
          speedMultiplier={ctrl.speedMultiplier}
          autoWave={ctrl.autoWave}
          gamepadEnabled={ctrl.gamepadEnabled}
          gamepadConnected={gamepad.gamepadConnected}
          reducedShakeAndFlash={ctrl.reducedShakeAndFlash}
          showStudio={showStudio}
          onStart={ctrl.handleStartGame}
          onOpenStageSelector={() => ctrl.setStageSelectorOpen(true)}
          onOpenRoster={() => ctrl.setActiveTab('roster')}
          onOpenStudio={() => ctrl.setActiveTab('studio')}
          onOpenCamp={() => ctrl.setCampOpen(true)}
          onSpendCentelhas={ctrl.handleSpendCentelhas}
          onPromoteUnit={ctrl.handlePromoteUnit}
          onToggleMute={ctrl.handleToggleMute}
          onChangeMasterVolume={ctrl.setMasterVolume}
          onChangeMusicVolume={ctrl.setMusicVolume}
          onChangeSfxVolume={ctrl.setSfxVolume}
          onToggleMentor={() => ctrl.setMentorEnabled((prev) => !prev)}
          onToggleSpeed={() =>
            ctrl.setSpeedMultiplier((prev) => (prev === 1 ? 2 : 1))
          }
          onToggleAutoWave={() => ctrl.setAutoWave((prev) => !prev)}
          onToggleGamepad={() => ctrl.setGamepadEnabled((prev) => !prev)}
          onToggleReducedShakeAndFlash={() =>
            ctrl.setReducedShakeAndFlash((prev) => !prev)
          }
        />
      )}

      {!isTitle && ctrl.activeTab === 'play' && (!isTrailerMode || showTrailerHud) && (
        <Suspense fallback={null}>
          <GameHud
          stageId={ctrl.stageId}
          waveIndex={ctrl.waveIndex}
          waveActive={ctrl.waveActive}
          autoWave={ctrl.autoWave}
          gold={ctrl.gold}
          lives={ctrl.lives}
          captureCharges={ctrl.captureCharges}
          capturableEnemyCount={ctrl.capturableEnemyCount}
          recruitMode={ctrl.recruitMode}
          speedMultiplier={ctrl.speedMultiplier}
          muted={ctrl.muted}
          mentorEnabled={ctrl.mentorEnabled}
          mentorMessage={ctrl.mentorMessage}
          teamUnitIds={ctrl.teamUnitIds}
          specialTeamUnitIds={ctrl.specialTeamUnitIds}
          petTeamUnitIds={ctrl.petTeamUnitIds}
          ownedUnits={ctrl.ownedUnits}
          placedTowers={ctrl.placedTowers}
          unitHealthByInstanceId={ctrl.unitHealthByInstanceId}
          enemies={ctrl.enemies}
          xpReadyUnits={ctrl.xpReadyUnits}
          powerEvoReadyUnits={ctrl.powerEvoReadyUnits}
          deferredPowerEvoIds={ctrl.deferredPowerEvoIds}
          synergies={ctrl.synergies}
          availableContractOffer={ctrl.availableContractOffer}
          pactarioFieldStatus={ctrl.pactarioFieldStatus}
          activeContract={ctrl.activeContract}
          lastContractResult={ctrl.lastContractResult}
          showStudio={showStudio}
          activeForms={ctrl.activeForms}
          selectedTeamUnitId={ctrl.selectedTeamUnitId}
          selectedSlotId={ctrl.selectedSlotId}
          rescueSelection={ctrl.rescueSelection}
          eligibleRescueTargetIds={ctrl.eligibleRescueTargetIds}
          onToggleSpeed={() =>
            ctrl.setSpeedMultiplier((prev) => (prev === 1 ? 2 : 1))
          }
          onToggleAutoWave={() => ctrl.setAutoWave((prev) => !prev)}
          onToggleMute={ctrl.handleToggleMute}
          onDismissMentor={ctrl.handleDismissMentor}
          onActivateContract={ctrl.handleActivateContract}
          onDismissContractResult={ctrl.handleDismissContractResult}
          onPause={() => ctrl.setStatus('paused')}
          onOpenRoster={() => ctrl.setActiveTab('roster')}
          onOpenStudio={() => ctrl.setActiveTab('studio')}
          onStartWave={ctrl.handleStartWave}
          onToggleRecruitMode={() => ctrl.setRecruitMode((prev) => !prev)}
          onSelectTeamUnit={(instanceId) =>
            ctrl.setSelectedTeamUnitId((prev) =>
              prev === instanceId ? null : instanceId,
            )
          }
          onPromoteTower={ctrl.handlePromoteTowerSlot}
          onEvolveUnitByXp={ctrl.handleEvolveUnitByXp}
          onDeferXpUpgrade={ctrl.handleDeferXpUpgrade}
          onChoosePowerEvolution={ctrl.handleChoosePowerEvolution}
          onDeferPowerEvolution={ctrl.handleDeferPowerEvolution}
          onReviewPowerEvolution={ctrl.handleReviewPowerEvolution}
          onActivateGravityCall={ctrl.handleActivateGravityCall}
          onStartRescueFlow={ctrl.handleStartRescueFlow}
          onSelectRescueTarget={ctrl.handleSelectRescueTarget}
          onCancelRescueFlow={ctrl.handleCancelRescueFlow}
          onSetTargeting={ctrl.handleSetTargeting}
          onRemoveTower={ctrl.handleRemoveTower}
          onFocusTower={ctrl.handleFocusTower}
          onClearSlotSelection={() => ctrl.setSelectedSlotId(null)}
          onResetCamera={() => ctrl.setCameraPresetNonce((n) => n + 1)}
        />
        </Suspense>
      )}

      {ctrl.activeTab === 'roster' && (
        <Suspense fallback={<SceneLoadingFallback />}>
          <RosterView
            gold={ctrl.gold}
            ownedUnits={ctrl.ownedUnits}
            teamUnitIds={ctrl.teamUnitIds}
            specialTeamUnitIds={ctrl.specialTeamUnitIds}
            petTeamUnitIds={ctrl.petTeamUnitIds}
            placedTowers={ctrl.placedTowers}
            customGlbs={glb.customGlbs}
            activeForms={ctrl.activeForms}
            rosterNotice={ctrl.rosterNotice}
            showStudio={showStudio}
            onDismissNotice={() => ctrl.setRosterNotice(null)}
            onToggleTeamMember={ctrl.handleToggleTeamMember}
            onToggleSpecialTeamMember={ctrl.handleToggleSpecialTeamMember}
            onTogglePetTeamMember={ctrl.handleTogglePetTeamMember}
            onReleaseUnit={ctrl.handleReleaseUnit}
            onRecruitAllyCopy={ctrl.handleRecruitAllyCopy}
            onPromoteUnit={ctrl.handlePromoteUnit}
            onEvolveUnitByXp={ctrl.handleEvolveUnitByXp}
            onChoosePowerEvolution={ctrl.handleChoosePowerEvolution}
            onOpenUnitInStudio={(characterId) => {
              ctrl.setStudioCharacterId(characterId);
              ctrl.setActiveTab('studio');
            }}
            onOpenStudio={() => ctrl.setActiveTab('studio')}
            onGoToPlay={() => ctrl.setActiveTab('play')}
          />
        </Suspense>
      )}

      {ctrl.activeTab === 'studio' && (
        <Suspense fallback={<SceneLoadingFallback />}>
          <GlbStudioView
            isSoftwareGl={ctrl.isSoftwareGl}
            selectedCharacterId={ctrl.studioCharacterId}
            customGlbs={glb.customGlbs}
            activeForms={ctrl.activeForms}
            savedSkinIds={glb.savedSkinIds}
            teamUnitIds={ctrl.teamUnitIds}
            specialTeamUnitIds={ctrl.specialTeamUnitIds}
            ownedUnits={ctrl.ownedUnits}
            onSelectCharacter={ctrl.setStudioCharacterId}
            onAssignGlb={glb.handleAssignGlb}
            onSaveSkin={glb.handleSaveSkin}
            onSaveAllSkins={glb.handleSaveAllSkins}
            onResetGlb={glb.handleResetGlb}
            onSendToTeam={ctrl.handleSendToTeamFromStudio}
            onOpenRoster={() => ctrl.setActiveTab('roster')}
            onGoToPlay={() => ctrl.setActiveTab('play')}
            backLabel={isTitle ? 'Voltar ao Início' : 'Voltar ao Jogo'}
          />
        </Suspense>
      )}

      {(ctrl.status === 'paused' ||
        ctrl.status === 'victory' ||
        ctrl.status === 'gameover') && (
        <Suspense fallback={null}>
          <GameModals
            status={ctrl.status}
            stageName={currentStage.name}
            stageNumber={currentStage.mapIndex}
            hasNextStage={Boolean(ctrl.nextStageId)}
            waveReached={Math.min(
              ctrl.waveIndex + (ctrl.waveActive ? 1 : 0),
              currentStage.waves.length,
            )}
            totalWaves={currentStage.waves.length}
            gold={ctrl.gold}
            lives={ctrl.lives}
            leakedCount={ctrl.leakedCount}
            capturedCount={ctrl.capturedCount}
            lastContractResult={ctrl.lastContractResult}
            victoryReward={ctrl.lastVictoryReward}
            centelhasBalance={ctrl.centelhas}
            muted={ctrl.muted}
            masterVolume={ctrl.masterVolume}
            musicVolume={ctrl.musicVolume}
            sfxVolume={ctrl.sfxVolume}
            mentorEnabled={ctrl.mentorEnabled}
            gamepadEnabled={ctrl.gamepadEnabled}
            onToggleMute={ctrl.handleToggleMute}
            onChangeMasterVolume={ctrl.setMasterVolume}
            onChangeMusicVolume={ctrl.setMusicVolume}
            onChangeSfxVolume={ctrl.setSfxVolume}
            onToggleMentor={() => ctrl.setMentorEnabled((prev) => !prev)}
            onToggleGamepad={() => ctrl.setGamepadEnabled((prev) => !prev)}
            onResetCamera={() => ctrl.setCameraPresetNonce((n) => n + 1)}
            onResume={() => ctrl.setStatus('playing')}
            onRestart={() => ctrl.handleRestartGame(ctrl.stageId)}
            onNextStage={ctrl.handleNextStage}
            onOpenStageSelector={() => ctrl.setStageSelectorOpen(true)}
            onReturnToMenu={() => {
              ctrl.setActiveTab('play');
              ctrl.setStatus('title');
            }}
            onOpenCamp={() => {
              ctrl.setCampOpen(true);
              ctrl.setStatus('title');
            }}
          />
        </Suspense>
      )}

      {ctrl.stageSelectorOpen && (
        <Suspense fallback={null}>
          <StageSelectorModal
            open={ctrl.stageSelectorOpen}
            currentStageId={ctrl.stageId}
            maxUnlockedIndex={ctrl.maxUnlockedIndex}
            teamUnitIds={ctrl.teamUnitIds}
            ownedUnits={ctrl.ownedUnits}
            onSelectStage={(id) => ctrl.handleSelectStage(id, true)}
            onClose={() => ctrl.setStageSelectorOpen(false)}
          />
        </Suspense>
      )}

      {ctrl.campOpen && (
        <Suspense fallback={null}>
          <CampModal
            open={ctrl.campOpen}
            centelhas={ctrl.centelhas}
            unlockedForms={ctrl.unlockedForms}
            activeForms={ctrl.activeForms}
            ownedUnits={ctrl.ownedUnits}
            onUnlockForm={ctrl.handleUnlockForm}
            onSelectForm={ctrl.handleSelectForm}
            onClose={() => ctrl.setCampOpen(false)}
          />
        </Suspense>
      )}

      {ctrl.pendingCaptureChoice && (
        <Suspense fallback={null}>
          <CaptureChoiceModal
            choice={ctrl.pendingCaptureChoice}
            ownedUnits={ctrl.ownedUnits}
            teamUnitIds={ctrl.teamUnitIds}
            specialTeamUnitIds={ctrl.specialTeamUnitIds}
            placedTowers={ctrl.placedTowers}
            onChooseRecruit={() => ctrl.handleResolveCaptureChoice('recruit')}
            onChooseStrengthen={(targetInstanceId) =>
              ctrl.handleResolveCaptureChoice('strengthen', targetInstanceId)
            }
            onDismiss={ctrl.handleDismissCaptureChoice}
          />
        </Suspense>
      )}
      {isTrailerMode && !isTitle && (
        <Suspense fallback={null}>
          <TrailerDirector
            stageId={ctrl.stageId}
            teamUnitIds={ctrl.teamUnitIds}
            specialTeamUnitIds={ctrl.specialTeamUnitIds}
            petTeamUnitIds={ctrl.petTeamUnitIds}
            placedTowers={ctrl.placedTowers}
            trailerCameraPoseRef={trailerCameraPoseRef}
            onSelectStage={ctrl.handleSelectStage}
            onSelectTeamUnit={ctrl.setSelectedTeamUnitId}
            onPlaceTowerAt={ctrl.handlePlaceTowerAt}
            onClearSlotSelection={() => ctrl.setSelectedSlotId(null)}
            onStartWave={ctrl.handleStartWave}
            onSetSpeedMultiplier={ctrl.setSpeedMultiplier}
            onSetAutoWave={ctrl.setAutoWave}
            onSetMuted={(muted) => {
              if (ctrl.muted !== muted) ctrl.handleToggleMute();
            }}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
