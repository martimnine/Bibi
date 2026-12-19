import type { BiomeType, EnemyInstance, PlacedTower } from '../../types/game';
import { STAGES } from '../constants';
import { pushParticleBurst } from '../simulation/particles';
import type { SimState } from '../simulation/types';
import { isEnemyInRange } from './combatRules';

export interface BiomeBossSlamProfile {
  biome: BiomeType;
  mechanicName: string;
  aoeRadiusBonus: number;
  damageMultiplier: number;
  slamColor: string;
  allyHealRatio: number;
  allyHealRadius: number;
  selfDrainRatio: number;
  cadenceDebuffSeconds: number;
  cadenceDebuffAmount: number;
  auraInterferenceSeconds: number;
  auraInterferenceAmount: number;
}

const BIOME_BOSS_SLAM_PROFILES: Record<BiomeType, BiomeBossSlamProfile> = {
  grassland: {
    biome: 'grassland',
    mechanicName: 'Pulso de Seiva',
    aoeRadiusBonus: 0,
    damageMultiplier: 1,
    slamColor: '#22c55e',
    allyHealRatio: 0.06,
    allyHealRadius: 2.4,
    selfDrainRatio: 0,
    cadenceDebuffSeconds: 0,
    cadenceDebuffAmount: 0,
    auraInterferenceSeconds: 0,
    auraInterferenceAmount: 0,
  },
  forest: {
    biome: 'forest',
    mechanicName: 'Raiz Regeneradora',
    aoeRadiusBonus: 0,
    damageMultiplier: 1,
    slamColor: '#16a34a',
    allyHealRatio: 0.07,
    allyHealRadius: 2.6,
    selfDrainRatio: 0.025,
    cadenceDebuffSeconds: 0,
    cadenceDebuffAmount: 0,
    auraInterferenceSeconds: 0,
    auraInterferenceAmount: 0,
  },
  snow: {
    biome: 'snow',
    mechanicName: 'Geada Cortante',
    aoeRadiusBonus: 0,
    damageMultiplier: 1,
    slamColor: '#38bdf8',
    allyHealRatio: 0,
    allyHealRadius: 0,
    selfDrainRatio: 0,
    cadenceDebuffSeconds: 2.4,
    cadenceDebuffAmount: 0.22,
    auraInterferenceSeconds: 0,
    auraInterferenceAmount: 0,
  },
  arid: {
    biome: 'arid',
    mechanicName: 'Vórtice de Areia',
    aoeRadiusBonus: 0,
    damageMultiplier: 1,
    slamColor: '#f59e0b',
    allyHealRatio: 0,
    allyHealRadius: 0,
    selfDrainRatio: 0,
    cadenceDebuffSeconds: 0,
    cadenceDebuffAmount: 0,
    auraInterferenceSeconds: 2.5,
    auraInterferenceAmount: 0.25,
  },
  graveyard: {
    biome: 'graveyard',
    mechanicName: 'Dreno Espectral',
    aoeRadiusBonus: 0,
    damageMultiplier: 1,
    slamColor: '#a855f7',
    allyHealRatio: 0,
    allyHealRadius: 0,
    selfDrainRatio: 0.04,
    cadenceDebuffSeconds: 0,
    cadenceDebuffAmount: 0,
    auraInterferenceSeconds: 0,
    auraInterferenceAmount: 0,
  },
  coast: {
    biome: 'coast',
    mechanicName: 'Onda de Ressaca',
    aoeRadiusBonus: 0.35,
    damageMultiplier: 1,
    slamColor: '#22d3ee',
    allyHealRatio: 0,
    allyHealRadius: 0,
    selfDrainRatio: 0,
    cadenceDebuffSeconds: 0,
    cadenceDebuffAmount: 0,
    auraInterferenceSeconds: 0,
    auraInterferenceAmount: 0,
  },
  town: {
    biome: 'town',
    mechanicName: 'Impacto de Aríete',
    aoeRadiusBonus: 0,
    damageMultiplier: 1.18,
    slamColor: '#fb923c',
    allyHealRatio: 0,
    allyHealRadius: 0,
    selfDrainRatio: 0,
    cadenceDebuffSeconds: 0,
    cadenceDebuffAmount: 0,
    auraInterferenceSeconds: 0,
    auraInterferenceAmount: 0,
  },
  castle: {
    biome: 'castle',
    mechanicName: 'Martelo de Bastião',
    aoeRadiusBonus: 0.25,
    damageMultiplier: 1.22,
    slamColor: '#facc15',
    allyHealRatio: 0,
    allyHealRadius: 0,
    selfDrainRatio: 0,
    cadenceDebuffSeconds: 0,
    cadenceDebuffAmount: 0,
    auraInterferenceSeconds: 0,
    auraInterferenceAmount: 0,
  },
};

export function getStageBiome(stageId: string): BiomeType {
  return STAGES[stageId]?.biome ?? 'grassland';
}

export function getBiomeBossSlamProfile(biome: BiomeType): BiomeBossSlamProfile {
  return BIOME_BOSS_SLAM_PROFILES[biome] ?? BIOME_BOSS_SLAM_PROFILES.grassland;
}

export function getBiomeBossAoeRadius(stageId: string, baseRadius: number): number {
  const profile = getBiomeBossSlamProfile(getStageBiome(stageId));
  return Number((baseRadius + profile.aoeRadiusBonus).toFixed(2));
}

export function applyBiomeBossSlamEffect(
  s: SimState,
  boss: EnemyInstance,
  aoeX: number,
  aoeZ: number,
  hitTowers: PlacedTower[],
): void {
  const profile = getBiomeBossSlamProfile(getStageBiome(s.stageId));

  if (profile.allyHealRatio > 0 && profile.allyHealRadius > 0) {
    let healedAny = false;
    for (const ally of s.enemies) {
      if (
        ally.id === boss.id ||
        ally.kind === 'boss' ||
        ally.fainting ||
        ally.captured ||
        ally.hp <= 0 ||
        ally.hp >= ally.maxHp
      ) {
        continue;
      }
      if (!isEnemyInRange(boss.x, boss.z, ally.x, ally.z, profile.allyHealRadius)) {
        continue;
      }
      const healAmount = Math.max(1, Math.round(ally.maxHp * profile.allyHealRatio));
      ally.hp = Math.min(ally.maxHp, ally.hp + healAmount);
      healedAny = true;
    }
    if (healedAny) {
      pushParticleBurst(s, {
        idPrefix: 'pt-boss-ally-heal',
        x: boss.x,
        y: boss.y + 0.45,
        z: boss.z,
        color: profile.slamColor,
        duration: 0.5,
        scale: 1.45,
        kind: profile.biome === 'forest' ? 'vine' : 'heal',
      });
    }
  }

  if (hitTowers.length > 0) {
    if (profile.selfDrainRatio > 0 && !boss.fainting && boss.hp > 0) {
      const drainHeal = Math.max(1, Math.round(boss.maxHp * profile.selfDrainRatio));
      boss.hp = Math.min(boss.maxHp, boss.hp + drainHeal);
    }

    if (profile.cadenceDebuffSeconds > 0 && profile.cadenceDebuffAmount > 0) {
      for (const tower of hitTowers) {
        if ((tower.cadenceDebuffTimer ?? 0) > 0) continue;
        tower.cadenceDebuffTimer = profile.cadenceDebuffSeconds;
        tower.cadenceDebuffAmount = profile.cadenceDebuffAmount;
      }
    }

    if (profile.auraInterferenceSeconds > 0 && profile.auraInterferenceAmount > 0) {
      for (const tower of hitTowers) {
        tower.auraInterferenceAmount = profile.auraInterferenceAmount;
        tower.auraInterferenceTimer = Math.max(
          tower.auraInterferenceTimer ?? 0,
          profile.auraInterferenceSeconds,
        );
      }
    }
  }

  pushParticleBurst(s, {
    idPrefix: 'pt-boss-biome',
    x: aoeX,
    y: boss.y + 0.3,
    z: aoeZ,
    color: profile.slamColor,
    duration: 0.48,
    scale: 1.5,
    kind: 'special',
  });
}
