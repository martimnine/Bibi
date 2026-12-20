import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES } from './constants';
import {
  createEnemyForWave,
  isProgressInUndergroundTunnel,
  samplePathPosition,
  selectTargetEnemy,
} from './rules';
import { createInitialSimState } from './simulation/initState';
import { stepEnemiesAndParticles } from './simulation/stepEnemies';

test('isProgressInUndergroundTunnel detects progress inside configured spans', () => {
  assert.equal(isProgressInUndergroundTunnel(0.5), false);
  assert.equal(isProgressInUndergroundTunnel(0.5, []), false);

  const spans = [
    { startRatio: 0.25, endRatio: 0.45 },
    { startRatio: 0.7, endRatio: 0.85 },
  ];

  assert.equal(isProgressInUndergroundTunnel(0.24, spans), false);
  assert.equal(isProgressInUndergroundTunnel(0.25, spans), true);
  assert.equal(isProgressInUndergroundTunnel(0.35, spans), true);
  assert.equal(isProgressInUndergroundTunnel(0.45, spans), true);
  assert.equal(isProgressInUndergroundTunnel(0.55, spans), false);
  assert.equal(isProgressInUndergroundTunnel(0.75, spans), true);
  assert.equal(isProgressInUndergroundTunnel(0.86, spans), false);
});

test('selectTargetEnemy skips burrowed enemies with isUnderground=true', () => {
  const burrowed = createEnemyForWave('scout', 1, 'en-burrowed', 'v1-spiral-glade');
  burrowed.x = 0;
  burrowed.z = 0;
  burrowed.pathProgress = 0.45;
  burrowed.isUnderground = true;

  const surface = createEnemyForWave('scout', 1, 'en-surface', 'v1-spiral-glade');
  surface.x = 0.5;
  surface.z = 0;
  surface.pathProgress = 0.2;
  surface.isUnderground = false;

  const onlyBurrowedTarget = selectTargetEnemy([burrowed], 0, 0, 5, 'first');
  assert.equal(onlyBurrowedTarget, null);

  const chosen = selectTargetEnemy([burrowed, surface], 0, 0, 5, 'first');
  assert.equal(chosen?.id, 'en-surface');
});

test('Stage 1-3 have no undergroundSpans and selected mid/late stages have valid spans', () => {
  assert.equal(STAGES['kenney-valley'].undergroundSpans, undefined);
  assert.equal(STAGES['v1-meadow-serpent'].undergroundSpans, undefined);
  assert.equal(STAGES['v1-river-crossings'].undergroundSpans, undefined);

  const expectedStageIds = [
    'v1-spiral-glade',
    'v1-highland-fork',
    'v1-frozen-ford',
    'v1-polar-outpost',
    'v2-elder-grove',
    'v2-canyon-zig',
    'v2-granite-bastion',
    'k-windmill-meadow',
  ];

  for (const stageId of expectedStageIds) {
    const stage = STAGES[stageId];
    assert.ok(stage, `Expected stage ${stageId} to exist`);
    assert.ok(
      stage.undergroundSpans && stage.undergroundSpans.length > 0,
      `Expected stage ${stageId} to configure undergroundSpans`,
    );
    for (const span of stage.undergroundSpans) {
      assert.ok(
        span.startRatio >= 0 && span.startRatio < span.endRatio && span.endRatio <= 1,
        `Invalid span on ${stageId}: ${JSON.stringify(span)}`,
      );
    }
  }
});

test('stepEnemiesAndParticles sets and clears enemy.isUnderground across tunnel spans', () => {
  const stageId = 'v1-spiral-glade';
  const span = STAGES[stageId].undergroundSpans![0];
  const sim = createInitialSimState(stageId);
  const enemy = createEnemyForWave('scout', 1, 'en-tunnel-test', stageId);

  enemy.pathProgress = span.startRatio + 0.02;
  const posInside = samplePathPosition(enemy.pathProgress, stageId);
  enemy.x = posInside.x;
  enemy.y = posInside.y;
  enemy.z = posInside.z;
  sim.enemies.push(enemy);

  stepEnemiesAndParticles(sim, 0.016, {});
  assert.equal(sim.enemies[0].isUnderground, true);

  sim.enemies[0].pathProgress = span.endRatio + 0.05;
  stepEnemiesAndParticles(sim, 0.016, {});
  assert.equal(sim.enemies[0].isUnderground, false);
});
