import type { StageProgressRecord } from '../../types/game';

export const ALLIED_CROWD_SPECIES = [
  'pingo_cera',
  'caramujo_caderno',
  'broto_sino',
  'seixo_lanterna',
  'corujinha_lente',
] as const;

export const ENEMY_CROWD_SPECIES = [
  'cogumelo_trombeta',
  'sapo_berrante',
  'fagulha_roxa',
  'besouro_tambor',
  'morceguinho_capa',
] as const;

export type AlliedCrowdSpecies = (typeof ALLIED_CROWD_SPECIES)[number];
export type EnemyCrowdSpecies = (typeof ENEMY_CROWD_SPECIES)[number];
export type CrowdSide = 'allied' | 'enemy';

export interface CrowdSeatAssignment {
  seatIndex: number;
  side: CrowdSide;
  speciesIndex: number;
  speciesId: AlliedCrowdSpecies | EnemyCrowdSpecies;
  poseVariant: 0 | 1 | 2;
  accessoryVariant: 0 | 1;
  phase: number;
}

export function stableCrowdHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Torcida a favor: +1 por fase vencida pela primeira vez (até 50),
 * derivada diretamente de stageProgress sem duplicar dados no save.
 */
export function deriveAlliedCrowdCount(
  stageProgress: Record<string, StageProgressRecord> | undefined,
): number {
  if (!stageProgress) return 0;
  let count = 0;
  for (const record of Object.values(stageProgress)) {
    if (record?.cleared) {
      count += 1;
    }
  }
  return count;
}

/**
 * Torcida contra: +1 por derrota real de uma run, idempotente por runId.
 */
export function recordRunGameOverLoss(params: {
  currentEnemyLosses: number;
  runId: string;
  countedLossRunIds: Set<string>;
}): { nextEnemyLosses: number; counted: boolean } {
  const { currentEnemyLosses, runId, countedLossRunIds } = params;
  const safeCurrent = Math.max(0, Math.floor(currentEnemyLosses || 0));
  if (!runId || countedLossRunIds.has(runId)) {
    return { nextEnemyLosses: safeCurrent, counted: false };
  }
  countedLossRunIds.add(runId);
  return { nextEnemyLosses: safeCurrent + 1, counted: true };
}

export function computeVisibleCrowdAssignments(
  side: CrowdSide,
  savedCount: number,
  seatCount: number,
): {
  visibleFans: number;
  overflowCount: number;
  assignments: CrowdSeatAssignment[];
} {
  const safeSaved = Math.max(0, Math.floor(savedCount || 0));
  const safeSeats = Math.max(0, Math.floor(seatCount || 0));
  const visibleFans = Math.min(safeSaved, safeSeats);
  const overflowCount = Math.max(0, safeSaved - visibleFans);
  const pool = side === 'allied' ? ALLIED_CROWD_SPECIES : ENEMY_CROWD_SPECIES;

  const assignments: CrowdSeatAssignment[] = [];
  for (let seat = 0; seat < visibleFans; seat++) {
    const h = stableCrowdHash(`${side}:${seat}`);
    const speciesIndex = h % pool.length;
    const poseVariant = ((h >>> 4) % 3) as 0 | 1 | 2;
    const accessoryVariant = ((h >>> 8) % 2) as 0 | 1;
    const phase = ((h >>> 12) % 628) / 100;
    assignments.push({
      seatIndex: seat,
      side,
      speciesIndex,
      speciesId: pool[speciesIndex],
      poseVariant,
      accessoryVariant,
      phase,
    });
  }

  return { visibleFans, overflowCount, assignments };
}
