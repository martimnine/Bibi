export const HIT_FLASH_MS = 90;
export const HIT_STOP_MS = 55;
export const HIT_STOP_COOLDOWN_MS = 150;
export const HIT_STOP_HEAVY_DAMAGE_THRESHOLD = 45;

export const CAMERA_SHAKE_DECAY_MS = 220;
export const CAMERA_SHAKE_BOSS_SLAM_AMP = 0;
export const CAMERA_SHAKE_EXPLOSION_AMP = 0;
export const CAMERA_SHAKE_LIFE_LOST_AMP = 0;
export const CAMERA_SHAKE_MAX_AMP = 0;

export const DAMAGE_NUMBER_MS = 600;
export const DAMAGE_NUMBER_POOL_SIZE = 32;
export const DAMAGE_NUMBER_RISE_PX = 42;
export const DAMAGE_NUMBER_CRIT_COLOR = '#FFC93C';
export const DAMAGE_NUMBER_NORMAL_COLOR = '#FFFFFF';

export interface DamageNumberSlot {
  active: boolean;
  startTime: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  amount: number;
  isCrit: boolean;
}

export interface FeelRuntimeState {
  shakeAmplitude: number;
  shakeSeed: number;
  hitStopUntilMs: number;
  lastHitStopMs: number;
  damageCursor: number;
  damagePool: DamageNumberSlot[];
}

export function createFeelRuntimeState(): FeelRuntimeState {
  const damagePool: DamageNumberSlot[] = [];
  for (let i = 0; i < DAMAGE_NUMBER_POOL_SIZE; i += 1) {
    damagePool.push({
      active: false,
      startTime: 0,
      worldX: 0,
      worldY: 0,
      worldZ: 0,
      amount: 0,
      isCrit: false,
    });
  }
  return {
    shakeAmplitude: 0,
    shakeSeed: 0,
    hitStopUntilMs: 0,
    lastHitStopMs: 0,
    damageCursor: 0,
    damagePool,
  };
}

export function triggerCameraShake(
  feel: FeelRuntimeState,
  amplitude: number,
  reducedShakeAndFlash: boolean,
): void {
  if (reducedShakeAndFlash || amplitude <= 0) return;
  feel.shakeAmplitude = Math.min(
    CAMERA_SHAKE_MAX_AMP,
    Math.max(feel.shakeAmplitude, amplitude) + amplitude * 0.25,
  );
  feel.shakeSeed = (feel.shakeSeed + 1) % 10000;
}

export function triggerHitStop(
  feel: FeelRuntimeState,
  nowMs: number,
  durationMs = HIT_STOP_MS,
): void {
  if (nowMs - feel.lastHitStopMs < HIT_STOP_COOLDOWN_MS) return;
  feel.lastHitStopMs = nowMs;
  feel.hitStopUntilMs = Math.max(feel.hitStopUntilMs, nowMs + durationMs);
}

export function spawnDamageNumber(
  feel: FeelRuntimeState,
  nowMs: number,
  params: {
    x: number;
    y: number;
    z: number;
    amount: number;
    isCrit: boolean;
  },
): void {
  if (params.amount <= 0) return;
  const idx = feel.damageCursor;
  feel.damageCursor = (idx + 1) % feel.damagePool.length;
  const slot = feel.damagePool[idx];
  slot.active = true;
  slot.startTime = nowMs;
  slot.worldX = params.x;
  slot.worldY = params.y;
  slot.worldZ = params.z;
  slot.amount = Math.round(params.amount);
  slot.isCrit = params.isCrit;
}
