import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, gridCellToWorld } from './constants';
import { placeTowerAtAction } from './actions/matchActions';
import {
  applyBiomeBossSlamEffect,
  createEnemyForWave,
  getBiomeBossAoeRadius,
  getBiomeBossSlamProfile,
  getStageBiome,
  samplePathPosition,
} from './rules';
import { createInitialSimState } from './simulation/initState';
import { stepEnemyAttacksAndProjectiles } from './simulation/stepEnemyAttacks';
import type { BiomeType, PlacedTower } from '../types/game';

function findStageByBiome(biome: BiomeType): string {
  const entry = Object.values(STAGES).find((st) => st.biome === biome);
  assert.ok(entry, `Expected at least one stage for biome ${biome}`);
  return entry.id;
}

function placeFirstUnit(s: ReturnType<typeof createInitialSimState>): PlacedTower {
  s.gold = 500;
  const unit = s.ownedUnits[0];
  assert.ok(unit, 'Expected initial owned unit');
  const layout = STAGES[s.stageId].gridLayout;
  const cells = layout.cells.filter((c) => c.kind === 'build');
  for (const c of cells) {
    const [wx, wz] = gridCellToWorld(c.col, c.row, layout);
    const res = placeTowerAtAction(s, unit.instanceId, [unit.instanceId], wx, wz, true);
    if (res.placed && res.towerId) {
      const tower = s.placedTowers.find((t) => t.slotId === res.towerId);
      assert.ok(tower);
      return tower;
    }
  }
  throw new Error(`Could not find valid build tile for ${s.stageId}`);
}

test('every BiomeType has a distinct boss slam profile', () => {
  const biomes: BiomeType[] = [
    'grassland',
    'snow',
    'forest',
    'arid',
    'graveyard',
    'coast',
    'town',
    'castle',
  ];
  const names = new Set<string>();
  for (const biome of biomes) {
    const profile = getBiomeBossSlamProfile(biome);
    assert.equal(profile.biome, biome);
    assert.ok(profile.mechanicName.length > 0);
    names.add(profile.mechanicName);
  }
  assert.equal(names.size, biomes.length);
});

test('coast and castle bosses expand AoE slam radius while grassland preserves base radius', () => {
  const grassStage = findStageByBiome('grassland');
  const coastStage = findStageByBiome('coast');
  const castleStage = findStageByBiome('castle');

  assert.equal(getBiomeBossAoeRadius(grassStage, 1.75), 1.75);
  assert.equal(getBiomeBossAoeRadius(coastStage, 1.75), 2.1);
  assert.equal(getBiomeBossAoeRadius(castleStage, 1.75), 2.0);
});

test('snow boss slam chills hit guardians and graveyard boss drains HP on hit', () => {
  const snowStage = findStageByBiome('snow');
  const s = createInitialSimState(snowStage);
  const tower = placeFirstUnit(s);

  const boss = createEnemyForWave('boss', 8, 'boss-snow', snowStage);
  boss.x = tower.x;
  boss.y = tower.y;
  boss.z = tower.z;
  s.enemies = [boss];

  applyBiomeBossSlamEffect(s, boss, tower.x, tower.z, [tower]);
  assert.ok((tower.cadenceDebuffTimer ?? 0) > 0, 'Snow boss slam should chill hit guardian');
  assert.ok((tower.cadenceDebuffAmount ?? 0) > 0);

  const graveStage = findStageByBiome('graveyard');
  const sg = createInitialSimState(graveStage);
  const graveBoss = createEnemyForWave('boss', 8, 'boss-grave', graveStage);
  graveBoss.hp = Math.floor(graveBoss.maxHp * 0.5);
  const hpBefore = graveBoss.hp;
  applyBiomeBossSlamEffect(sg, graveBoss, graveBoss.x, graveBoss.z, [tower]);
  assert.ok(graveBoss.hp > hpBefore, 'Graveyard boss slam should drain HP when hitting guardians');
});

test('forest boss slam heals nearby non-boss allies without healing itself', () => {
  const forestStage = findStageByBiome('forest');
  const s = createInitialSimState(forestStage);
  const boss = createEnemyForWave('boss', 8, 'boss-forest', forestStage);
  const ally = createEnemyForWave('scout', 8, 'ally-forest', forestStage);
  const pos = samplePathPosition(0.2, forestStage);
  boss.x = pos.x;
  boss.y = pos.y;
  boss.z = pos.z;
  ally.x = pos.x + 0.5;
  ally.y = pos.y;
  ally.z = pos.z;
  ally.hp = Math.floor(ally.maxHp * 0.5);
  const allyHpBefore = ally.hp;
  s.enemies = [boss, ally];

  applyBiomeBossSlamEffect(s, boss, boss.x, boss.z, []);
  assert.ok(ally.hp > allyHpBefore, 'Forest boss slam should heal nearby non-boss allies');
});

test('castle boss slam deals bonus siege damage during full attack step', () => {
  const grassStage = findStageByBiome('grassland');
  const castleStage = findStageByBiome('castle');
  assert.equal(getStageBiome(castleStage), 'castle');

  const runSlam = (stageId: string): number => {
    const sim = createInitialSimState(stageId);
    const tower = placeFirstUnit(sim);
    const boss = createEnemyForWave('boss', 8, 'boss-siege', stageId);
    boss.x = tower.x;
    boss.y = tower.y;
    boss.z = tower.z;
    sim.enemies = [boss];
    const hpBefore = tower.hp;
    for (let i = 0; i < 85; i++) {
      stepEnemyAttacksAndProjectiles(sim, 0.02, {});
    }
    return hpBefore - tower.hp;
  };

  const grassDmg = runSlam(grassStage);
  const castleDmg = runSlam(castleStage);
  assert.ok(castleDmg > grassDmg, `Castle boss (${castleDmg}) should hit harder than grassland (${grassDmg})`);
});
