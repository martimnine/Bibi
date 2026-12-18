import React, { useEffect, useMemo, useRef, useState } from 'react';
import { STAGES, gridCellToWorld } from '../game/constants';
import { isValidTowerPlacement } from '../game/rules';
import type { PlacedTower, StageId } from '../types/game';
import {
  TRAILER_ACTS,
  TRAILER_DURATION_SEC,
  getTrailerActAt,
  sampleTrailerCameraPose,
  type TrailerCameraPose,
} from './trailerTimeline';
import { useCanvasRecorder } from './useCanvasRecorder';

export interface TrailerDirectorProps {
  stageId: StageId;
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  petTeamUnitIds: string[];
  placedTowers: PlacedTower[];
  trailerCameraPoseRef: React.MutableRefObject<TrailerCameraPose | null>;
  onSelectStage: (stageId: StageId, startPlaying?: boolean) => void;
  onSelectTeamUnit: (instanceId: string | null) => void;
  onPlaceTowerAt: (x: number, z: number) => void;
  onClearSlotSelection: () => void;
  onStartWave: () => void;
  onSetSpeedMultiplier: (speed: 1 | 2) => void;
  onSetAutoWave: (auto: boolean) => void;
  onSetMuted: (muted: boolean) => void;
}

function pickSpreadBuildSpots(stageId: StageId, count: number): [number, number][] {
  const stage = STAGES[stageId];
  if (!stage) return [];
  const layout = stage.gridLayout;
  const candidates: [number, number][] = [];

  for (const cell of layout.cells) {
    if (cell.kind !== 'build') continue;
    const [x, z] = gridCellToWorld(cell.col, cell.row, layout);
    if (isValidTowerPlacement(x, z, [], stageId).valid) {
      candidates.push([x, z]);
    }
  }

  if (candidates.length <= count) return candidates;
  const picked: [number, number][] = [];
  const step = candidates.length / count;
  for (let i = 0; i < count; i += 1) {
    const idx = Math.min(candidates.length - 1, Math.floor(i * step));
    picked.push(candidates[idx]);
  }
  return picked;
}

export const TrailerDirector: React.FC<TrailerDirectorProps> = ({
  stageId,
  teamUnitIds,
  specialTeamUnitIds,
  petTeamUnitIds,
  trailerCameraPoseRef,
  onSelectStage,
  onSelectTeamUnit,
  onPlaceTowerAt,
  onClearSlotSelection,
  onStartWave,
  onSetSpeedMultiplier,
  onSetAutoWave,
  onSetMuted,
}) => {
  const searchParams = useMemo(
    () => new URLSearchParams(window.location.search),
    [],
  );
  const autoRecord = searchParams.get('record') === '1';
  const showControls = searchParams.get('controls') !== '0' && !autoRecord;

  const recorder = useCanvasRecorder(autoRecord);
  const [elapsedSec, setElapsedSec] = useState(0);

  const startTimeRef = useRef<number | null>(null);
  const activeActIdxRef = useRef<number>(-1);
  const placementQueueRef = useRef<
    Array<{ unitId: string; x: number; z: number; step: 'select' | 'place' }>
  >([]);
  const waveStartedForActRef = useRef<number>(-1);
  const callbacksRef = useRef({
    onSelectStage,
    onSelectTeamUnit,
    onPlaceTowerAt,
    onClearSlotSelection,
    onStartWave,
    onSetSpeedMultiplier,
    onSetAutoWave,
    onSetMuted,
  });
  callbacksRef.current = {
    onSelectStage,
    onSelectTeamUnit,
    onPlaceTowerAt,
    onClearSlotSelection,
    onStartWave,
    onSetSpeedMultiplier,
    onSetAutoWave,
    onSetMuted,
  };

  const unitPool = useMemo(
    () => [...teamUnitIds, ...specialTeamUnitIds, ...petTeamUnitIds],
    [teamUnitIds, specialTeamUnitIds, petTeamUnitIds],
  );

  // Mute audio and enable autoWave in trailer mode
  useEffect(() => {
    callbacksRef.current.onSetMuted(true);
    callbacksRef.current.onSetAutoWave(true);
    return () => {
      trailerCameraPoseRef.current = null;
    };
  }, [trailerCameraPoseRef]);

  // Smooth 60Hz camera choreography loop
  useEffect(() => {
    let rafId = 0;
    const tick = (now: number) => {
      if (startTimeRef.current === null) {
        startTimeRef.current = now;
      }
      const rawSec = (now - startTimeRef.current) / 1000;
      const clampedSec = Math.min(TRAILER_DURATION_SEC, rawSec);

      trailerCameraPoseRef.current = sampleTrailerCameraPose(clampedSec);
      setElapsedSec(clampedSec);

      if (rawSec < TRAILER_DURATION_SEC) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [trailerCameraPoseRef]);

  // Act transitions + automated tower deployment & wave launch
  useEffect(() => {
    const act = getTrailerActAt(elapsedSec);
    if (activeActIdxRef.current !== act.index) {
      activeActIdxRef.current = act.index;
      waveStartedForActRef.current = -1;

      if (stageId !== act.stageId) {
        callbacksRef.current.onSelectStage(act.stageId, true);
      }
      callbacksRef.current.onSetSpeedMultiplier(act.speedMultiplier);
      callbacksRef.current.onClearSlotSelection();

      const spots = pickSpreadBuildSpots(act.stageId, Math.min(5, unitPool.length));
      const queue: Array<{
        unitId: string;
        x: number;
        z: number;
        step: 'select' | 'place';
      }> = [];
      for (let i = 0; i < spots.length; i += 1) {
        const [x, z] = spots[i];
        const unitId = unitPool[i];
        if (!unitId) continue;
        queue.push({ unitId, x, z, step: 'select' });
        queue.push({ unitId, x, z, step: 'place' });
      }
      placementQueueRef.current = queue;
    }
  }, [elapsedSec, stageId, unitPool]);

  // Drain placement queue every 160ms, then start wave
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const next = placementQueueRef.current.shift();
      if (next) {
        if (next.step === 'select') {
          callbacksRef.current.onSelectTeamUnit(next.unitId);
        } else {
          callbacksRef.current.onPlaceTowerAt(next.x, next.z);
          callbacksRef.current.onClearSlotSelection();
        }
        return;
      }

      const actIdx = activeActIdxRef.current;
      if (actIdx >= 0 && waveStartedForActRef.current !== actIdx) {
        waveStartedForActRef.current = actIdx;
        callbacksRef.current.onStartWave();
      }
    }, 160);

    return () => window.clearInterval(intervalId);
  }, []);

  const currentAct = getTrailerActAt(elapsedSec);
  const showFinaleCard = elapsedSec >= 54.5;
  const progressPct = Math.min(100, (elapsedSec / TRAILER_DURATION_SEC) * 100);

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between">
      {/* Top cinematic letterbox bar + optional recording status */}
      <div className="flex items-center justify-between bg-gradient-to-b from-black/75 via-black/35 to-transparent px-8 pt-5 pb-8">
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-amber-300/40 bg-[#2B1D47]/80 px-3 py-1 text-xs font-bold tracking-widest text-amber-200 uppercase">
            Bibitopia TD
          </span>
          <span className="text-xs font-medium tracking-wider text-amber-100/80">
            {currentAct.index + 1} / {TRAILER_ACTS.length}
          </span>
        </div>

        {showControls && (
          <div className="pointer-events-auto flex items-center gap-2">
            {!recorder.isRecording ? (
              <button
                type="button"
                onClick={recorder.startRecording}
                className="rounded-lg border border-rose-400/60 bg-rose-600/90 px-3 py-1.5 text-xs font-bold text-white shadow hover:bg-rose-500"
              >
                ● Gravar 60s WebM
              </button>
            ) : (
              <button
                type="button"
                onClick={recorder.stopRecording}
                className="rounded-lg border border-amber-300/60 bg-amber-600/90 px-3 py-1.5 text-xs font-bold text-white shadow"
              >
                ■ Parar ({Math.ceil(TRAILER_DURATION_SEC - elapsedSec)}s)
              </button>
            )}
          </div>
        )}

        {!showControls && recorder.isRecording && (
          <div className="flex items-center gap-2 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-rose-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
            REC {elapsedSec.toFixed(1)}s / {TRAILER_DURATION_SEC}s
          </div>
        )}
      </div>

      {/* Finale title card (54.5s - 60s) */}
      {showFinaleCard && (
        <div className="mx-auto my-auto flex flex-col items-center rounded-3xl border-2 border-amber-300/60 bg-[#201336]/85 px-12 py-8 text-center shadow-2xl backdrop-blur-md">
          <div className="text-xs font-bold tracking-[0.35em] text-amber-300 uppercase">
            Tower Defense 3D
          </div>
          <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-[#F3E9D2] sm:text-5xl">
            BIBITOPIA TD
          </h1>
          <p className="mt-2 text-sm font-medium tracking-wide text-amber-100/85">
            Guardiões de Altaluz
          </p>
        </div>
      )}

      {/* Bottom lower-third caption + subtle progress bar */}
      <div className="bg-gradient-to-t from-black/80 via-black/40 to-transparent px-8 pt-10 pb-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-lg font-extrabold tracking-tight text-[#F3E9D2] drop-shadow">
              {currentAct.title}
            </div>
            <div className="text-sm font-medium text-amber-200/90 drop-shadow">
              {currentAct.subtitle}
            </div>
          </div>
          <div className="text-xs font-mono text-amber-100/70">
            {elapsedSec.toFixed(1)}s / {TRAILER_DURATION_SEC}.0s
          </div>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full bg-amber-400 transition-[width] duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        {recorder.error && (
          <div className="mt-2 text-xs font-semibold text-rose-300">
            Recorder error: {recorder.error}
          </div>
        )}
      </div>
    </div>
  );
};
