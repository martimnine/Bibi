import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { STAGES, gridCellToWorld, worldToGridCell } from '../game/constants';
import { getCharacterDef, getEffectiveActivatableKind } from '../game/rules';
import type { RescueSelectionState } from '../game/useGameController';
import type {
  GameStatus,
  OwnedUnit,
  PendingCaptureChoice,
  PlacedTower,
  ScreenTab,
  StageId,
} from '../types/game';

export interface GridCursorCoord {
  col: number;
  row: number;
}

export interface GamepadCameraInput {
  orbitX: number;
  zoomY: number;
}

export interface UseGamepadControllerParams {
  enabled: boolean;
  status: GameStatus;
  activeTab: ScreenTab;
  stageId: StageId;
  stageSelectorOpen: boolean;
  campOpen: boolean;
  pendingCaptureChoice: PendingCaptureChoice | null;
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  petTeamUnitIds: string[];
  ownedUnits: OwnedUnit[];
  placedTowers: PlacedTower[];
  selectedTeamUnitId: string | null;
  selectedSlotId: string | null;
  rescueSelection: RescueSelectionState | null;
  eligibleRescueTargetIds: string[];
  onSelectTeamUnit: (instanceId: string | null) => void;
  onSelectTower: (slotId: string) => void;
  onPlaceTowerAt: (x: number, z: number) => void;
  onPromoteTowerSlot: (slotId: string) => void;
  onClearSlotSelection: () => void;
  onActivateGravityCall: (slotId: string) => void;
  onStartRescueFlow: (slotId: string) => void;
  onSelectRescueTarget: (slotId: string) => void;
  onExecuteRescueTo: (x: number, z: number) => void;
  onCancelRescueFlow: () => void;
  onToggleSpeed: () => void;
  onStartWave: () => void;
  onCloseStageSelector: () => void;
  onCloseCamp: () => void;
  onResume: () => void;
}

export interface UseGamepadControllerResult {
  gamepadConnected: boolean;
  cursorCell: GridCursorCoord | null;
  cameraInputRef: MutableRefObject<GamepadCameraInput>;
}

const STICK_MOVE_DEADZONE = 0.35;
const CAMERA_STICK_DEADZONE = 0.18;
const INITIAL_REPEAT_DELAY_MS = 220;
const REPEAT_INTERVAL_MS = 110;

export function applyGamepadDeadzone(
  value: number,
  deadzone = CAMERA_STICK_DEADZONE,
): number {
  if (!Number.isFinite(value)) return 0;
  const abs = Math.abs(value);
  if (abs <= deadzone) return 0;
  const scaled = (abs - deadzone) / Math.max(1e-4, 1 - deadzone);
  return Math.sign(value) * Math.min(1, scaled);
}

export function stepGridCursor(
  cursor: GridCursorCoord,
  dx: number,
  dy: number,
  cols: number,
  rows: number,
): GridCursorCoord {
  const maxCol = Math.max(0, cols - 1);
  const maxRow = Math.max(0, rows - 1);
  return {
    col: Math.max(0, Math.min(maxCol, cursor.col + dx)),
    row: Math.max(0, Math.min(maxRow, cursor.row + dy)),
  };
}

export function cycleTeamUnitId(
  teamPoolIds: string[],
  currentId: string | null,
  direction: -1 | 1,
): string | null {
  if (teamPoolIds.length === 0) return null;
  if (!currentId) {
    return direction > 0 ? teamPoolIds[0] : teamPoolIds[teamPoolIds.length - 1];
  }
  const idx = teamPoolIds.indexOf(currentId);
  if (idx === -1) {
    return direction > 0 ? teamPoolIds[0] : teamPoolIds[teamPoolIds.length - 1];
  }
  const nextIdx = (idx + direction + teamPoolIds.length) % teamPoolIds.length;
  return teamPoolIds[nextIdx] ?? null;
}

function getDefaultCursorForStage(stageId: StageId): GridCursorCoord {
  const layout = STAGES[stageId].gridLayout;
  const centerCol = Math.floor(layout.cols / 2);
  const centerRow = Math.floor(layout.rows / 2);
  const buildCells = layout.cells.filter((c) => c.kind === 'build');
  if (buildCells.length === 0) {
    return { col: centerCol, row: centerRow };
  }
  let best = buildCells[0];
  let bestDist = Infinity;
  for (const cell of buildCells) {
    const d = Math.hypot(cell.col - centerCol, cell.row - centerRow);
    if (d < bestDist) {
      bestDist = d;
      best = cell;
    }
  }
  return { col: best.col, row: best.row };
}

function hasAnyConnectedGamepad(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return false;
  }
  try {
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i += 1) {
      if (pads[i]?.connected) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function getPrimaryGamepad(): Gamepad | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return null;
  }
  try {
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i += 1) {
      const pad = pads[i];
      if (pad && pad.connected) return pad;
    }
    return null;
  } catch {
    return null;
  }
}

export function useGamepadController(
  params: UseGamepadControllerParams,
): UseGamepadControllerResult {
  const [gamepadConnected, setGamepadConnected] = useState<boolean>(() =>
    hasAnyConnectedGamepad(),
  );
  const [cursorCell, setCursorCell] = useState<GridCursorCoord>(() =>
    getDefaultCursorForStage(params.stageId),
  );

  const cursorRef = useRef<GridCursorCoord>(cursorCell);
  cursorRef.current = cursorCell;

  const cameraInputRef = useRef<GamepadCameraInput>({ orbitX: 0, zoomY: 0 });
  const prevButtonsRef = useRef<boolean[]>([]);
  const navHoldDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const navNextStepAtRef = useRef<number>(0);

  const paramsRef = useRef(params);
  paramsRef.current = params;

  // Reset cursor to a sensible cell when stage changes
  useEffect(() => {
    const next = getDefaultCursorForStage(params.stageId);
    cursorRef.current = next;
    setCursorCell(next);
  }, [params.stageId]);

  // Listen to browser gamepad connection events
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncConnected = () => {
      setGamepadConnected(hasAnyConnectedGamepad());
    };
    window.addEventListener('gamepadconnected', syncConnected);
    window.addEventListener('gamepaddisconnected', syncConnected);
    syncConnected();
    return () => {
      window.removeEventListener('gamepadconnected', syncConnected);
      window.removeEventListener('gamepaddisconnected', syncConnected);
    };
  }, []);

  // Poll Gamepad API via requestAnimationFrame when enabled
  useEffect(() => {
    if (!params.enabled || typeof window === 'undefined') {
      cameraInputRef.current.orbitX = 0;
      cameraInputRef.current.zoomY = 0;
      prevButtonsRef.current = [];
      return;
    }

    let rafId = 0;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const pad = getPrimaryGamepad();

      if (!pad) {
        if (gamepadConnected) setGamepadConnected(false);
        cameraInputRef.current.orbitX = 0;
        cameraInputRef.current.zoomY = 0;
        prevButtonsRef.current = [];
        navHoldDirRef.current = { dx: 0, dy: 0 };
        return;
      }

      if (!gamepadConnected) setGamepadConnected(true);

      const p = paramsRef.current;
      const isBoardInteractive =
        p.status === 'playing' &&
        p.activeTab === 'play' &&
        !p.stageSelectorOpen &&
        !p.campOpen &&
        !p.pendingCaptureChoice;

      // Right stick (axes 2, 3): smooth 3D camera orbit & zoom
      if (isBoardInteractive) {
        const rawOrbitX = pad.axes[2] ?? 0;
        const rawZoomY = pad.axes[3] ?? 0;
        cameraInputRef.current.orbitX = applyGamepadDeadzone(
          rawOrbitX,
          CAMERA_STICK_DEADZONE,
        );
        cameraInputRef.current.zoomY = applyGamepadDeadzone(
          rawZoomY,
          CAMERA_STICK_DEADZONE,
        );
      } else {
        cameraInputRef.current.orbitX = 0;
        cameraInputRef.current.zoomY = 0;
      }

      const buttons = pad.buttons;
      const wasPressed = (idx: number) => Boolean(prevButtonsRef.current[idx]);
      const isPressed = (idx: number) => Boolean(buttons[idx]?.pressed);
      const justPressed = (idx: number) => isPressed(idx) && !wasPressed(idx);

      // Left stick + D-pad cursor movement with repeat-delay smoothing
      if (isBoardInteractive) {
        const axisX = pad.axes[0] ?? 0;
        const axisY = pad.axes[1] ?? 0;
        const dpadUp = isPressed(12);
        const dpadDown = isPressed(13);
        const dpadLeft = isPressed(14);
        const dpadRight = isPressed(15);

        let dx = 0;
        let dy = 0;
        if (dpadLeft || axisX < -STICK_MOVE_DEADZONE) dx -= 1;
        if (dpadRight || axisX > STICK_MOVE_DEADZONE) dx += 1;
        if (dpadUp || axisY < -STICK_MOVE_DEADZONE) dy -= 1;
        if (dpadDown || axisY > STICK_MOVE_DEADZONE) dy += 1;

        if (dx !== 0 || dy !== 0) {
          const prevDir = navHoldDirRef.current;
          const dirChanged = prevDir.dx !== dx || prevDir.dy !== dy;
          if (dirChanged || now >= navNextStepAtRef.current) {
            const layout = STAGES[p.stageId].gridLayout;
            const nextCell = stepGridCursor(
              cursorRef.current,
              dx,
              dy,
              layout.cols,
              layout.rows,
            );
            if (
              nextCell.col !== cursorRef.current.col ||
              nextCell.row !== cursorRef.current.row
            ) {
              cursorRef.current = nextCell;
              setCursorCell(nextCell);
              soundEngine.playTap();
            }
            navHoldDirRef.current = { dx, dy };
            navNextStepAtRef.current =
              now + (dirChanged ? INITIAL_REPEAT_DELAY_MS : REPEAT_INTERVAL_MS);
          }
        } else {
          navHoldDirRef.current = { dx: 0, dy: 0 };
          navNextStepAtRef.current = 0;
        }
      }

      // L1 / R1 (buttons 4 / 5): cycle active guardian in team bar
      if (isBoardInteractive) {
        const poolIds = [
          ...p.teamUnitIds,
          ...p.specialTeamUnitIds,
          ...p.petTeamUnitIds,
        ];
        if (justPressed(4)) {
          const nextId = cycleTeamUnitId(poolIds, p.selectedTeamUnitId, -1);
          if (nextId) {
            soundEngine.playTap();
            p.onSelectTeamUnit(nextId);
          }
        } else if (justPressed(5)) {
          const nextId = cycleTeamUnitId(poolIds, p.selectedTeamUnitId, 1);
          if (nextId) {
            soundEngine.playTap();
            p.onSelectTeamUnit(nextId);
          }
        }
      }

      // Cross / A (button 0): place selected guardian or select/upgrade tower
      if (isBoardInteractive && justPressed(0)) {
        const layout = STAGES[p.stageId].gridLayout;
        const cur = cursorRef.current;
        const [wx, wz] = gridCellToWorld(cur.col, cur.row, layout);
        const towerAtCursor = p.placedTowers.find((t) => {
          const cell = worldToGridCell(t.x, t.z, layout);
          return cell !== null && cell.col === cur.col && cell.row === cur.row;
        });

        if (p.rescueSelection) {
          if (
            towerAtCursor &&
            p.eligibleRescueTargetIds.includes(towerAtCursor.slotId)
          ) {
            p.onSelectRescueTarget(towerAtCursor.slotId);
          } else if (p.rescueSelection.targetSlotId) {
            p.onExecuteRescueTo(wx, wz);
          }
        } else if (towerAtCursor) {
          if (p.selectedSlotId === towerAtCursor.slotId) {
            p.onPromoteTowerSlot(towerAtCursor.slotId);
          } else {
            p.onSelectTower(towerAtCursor.slotId);
          }
        } else if (p.selectedTeamUnitId) {
          p.onPlaceTowerAt(wx, wz);
        }
      }

      // Circle / B (button 1): cancel selection / close modal
      if (justPressed(1)) {
        if (p.rescueSelection) {
          p.onCancelRescueFlow();
        } else if (p.stageSelectorOpen) {
          p.onCloseStageSelector();
        } else if (p.campOpen) {
          p.onCloseCamp();
        } else if (p.status === 'paused') {
          p.onResume();
        } else if (p.status === 'playing' && p.activeTab === 'play') {
          if (p.selectedSlotId) {
            p.onClearSlotSelection();
          } else if (p.selectedTeamUnitId) {
            p.onSelectTeamUnit(null);
          }
        }
      }

      // Square / X (button 2): trigger active guardian special or toggle game speed (1x/2x)
      if (isBoardInteractive && justPressed(2)) {
        let triggeredSpecial = false;
        if (p.selectedSlotId) {
          const tower = p.placedTowers.find((t) => t.slotId === p.selectedSlotId);
          if (tower && !tower.incapacitated && (tower.specialCooldown ?? 0) <= 0) {
            const unit = p.ownedUnits.find(
              (u) => u.instanceId === tower.unitInstanceId,
            );
            const def = getCharacterDef(tower.characterId);
            const kind = getEffectiveActivatableKind(unit, def);
            if (kind === 'gravity_call') {
              p.onActivateGravityCall(tower.slotId);
              triggeredSpecial = true;
            } else if (kind === 'rescue_lasso' || kind === 'impulse_ribbon') {
              p.onStartRescueFlow(tower.slotId);
              triggeredSpecial = true;
            }
          }
        }
        if (!triggeredSpecial) {
          soundEngine.playTap();
          p.onToggleSpeed();
        }
      }

      // Triangle / Y (button 3): start next wave
      if (isBoardInteractive && justPressed(3)) {
        p.onStartWave();
      }

      prevButtonsRef.current = buttons.map((b) => Boolean(b?.pressed));
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      cameraInputRef.current.orbitX = 0;
      cameraInputRef.current.zoomY = 0;
    };
  }, [params.enabled, gamepadConnected]);

  return {
    gamepadConnected,
    cursorCell: params.enabled && gamepadConnected ? cursorCell : null,
    cameraInputRef,
  };
}
