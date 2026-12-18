import type { StageId } from '../types/game';

export const TRAILER_DURATION_SEC = 60;

export interface TrailerCameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export interface TrailerAct {
  index: number;
  stageId: StageId;
  startSec: number;
  endSec: number;
  title: string;
  subtitle: string;
  speedMultiplier: 1 | 2;
  orbitStartAngle: number;
  orbitEndAngle: number;
  radiusStart: number;
  radiusEnd: number;
  heightStart: number;
  heightEnd: number;
  targetOffset: [number, number, number];
}

export const TRAILER_ACTS: TrailerAct[] = [
  {
    index: 0,
    stageId: 'kenney-valley',
    startSec: 0,
    endSec: 15,
    title: 'Cap. 1 · Vale Clássico',
    subtitle: 'Posicione seus Guardiões e domine o campo 3D',
    speedMultiplier: 1,
    orbitStartAngle: -0.65,
    orbitEndAngle: 0.45,
    radiusStart: 15.5,
    radiusEnd: 11.2,
    heightStart: 11.5,
    heightEnd: 7.4,
    targetOffset: [0, 0.4, 0.3],
  },
  {
    index: 1,
    stageId: 'v1-frost-gate',
    startSec: 15,
    endSec: 30,
    title: 'Cap. 2 · Cumes Nevados',
    subtitle: 'Sinergias elementais e habilidades táticas',
    speedMultiplier: 2,
    orbitStartAngle: 0.55,
    orbitEndAngle: 1.75,
    radiusStart: 13.8,
    radiusEnd: 10.4,
    heightStart: 9.2,
    heightEnd: 6.2,
    targetOffset: [0.2, 0.45, 0.2],
  },
  {
    index: 2,
    stageId: 'v2-oak-clearing',
    startSec: 30,
    endSec: 45,
    title: 'Cap. 3 · Bosques Ancestrais',
    subtitle: 'Capture criaturas e evolua sua equipe',
    speedMultiplier: 2,
    orbitStartAngle: -1.35,
    orbitEndAngle: -0.15,
    radiusStart: 12.6,
    radiusEnd: 9.8,
    heightStart: 8.6,
    heightEnd: 5.8,
    targetOffset: [-0.2, 0.45, 0.4],
  },
  {
    index: 3,
    stageId: 'k-moonlit-cemetery',
    startSec: 45,
    endSec: 60,
    title: 'Cap. 5 · Cripta Lunar',
    subtitle: 'Defenda Altaluz contra ondas implacáveis',
    speedMultiplier: 2,
    orbitStartAngle: 0.2,
    orbitEndAngle: 1.55,
    radiusStart: 11.0,
    radiusEnd: 16.5,
    heightStart: 6.6,
    heightEnd: 12.0,
    targetOffset: [0, 0.5, 0.2],
  },
];

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function getTrailerActAt(elapsedSec: number): TrailerAct {
  const clamped = Math.max(0, Math.min(TRAILER_DURATION_SEC - 0.001, elapsedSec));
  for (const act of TRAILER_ACTS) {
    if (clamped >= act.startSec && clamped < act.endSec) {
      return act;
    }
  }
  return TRAILER_ACTS[TRAILER_ACTS.length - 1];
}

export function sampleTrailerCameraPose(elapsedSec: number): TrailerCameraPose {
  const act = getTrailerActAt(elapsedSec);
  const span = Math.max(0.001, act.endSec - act.startSec);
  const localT = smoothstep((elapsedSec - act.startSec) / span);

  const angle =
    act.orbitStartAngle + (act.orbitEndAngle - act.orbitStartAngle) * localT;
  const radius =
    act.radiusStart + (act.radiusEnd - act.radiusStart) * localT;
  const height =
    act.heightStart + (act.heightEnd - act.heightStart) * localT;

  const [tx, ty, tz] = act.targetOffset;
  const x = tx + Math.sin(angle) * radius;
  const z = tz + Math.cos(angle) * radius;

  return {
    position: [x, height, z],
    target: [tx, ty, tz],
  };
}
