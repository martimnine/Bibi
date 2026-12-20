import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLIED_CROWD_SPECIES,
  ENEMY_CROWD_SPECIES,
  computeVisibleCrowdAssignments,
  deriveAlliedCrowdCount,
  recordRunGameOverLoss,
  resolveStageVictoryRewards,
} from './rules';
import { migrateRawSaveData } from './persistence';

test('1. Old save migrates with enemyLosses = 0 and preserves all existing progress', () => {
  const legacyV4 = JSON.stringify({
    schemaVersion: 4,
    maxUnlockedIndex: 7,
    selectedStageId: 'v1-meadow-serpent',
    centelhas: 420,
    unlockedForms: { cipoalho: [1, 2], lamparim: [1] },
    activeForms: { cipoalho: 2, lamparim: 1 },
    updatedAt: 123456,
  });

  const migrated = migrateRawSaveData(legacyV4, null);
  assert.strictEqual(migrated.schemaVersion, 5);
  assert.strictEqual(migrated.maxUnlockedIndex, 7);
  assert.strictEqual(migrated.centelhas, 420);
  assert.deepEqual(migrated.unlockedForms, { cipoalho: [1, 2], lamparim: [1] });
  assert.strictEqual(migrated.crowd?.enemyLosses, 0);
});

test('2. First victory adds +1 allied crowd fan; replaying same stage does not add another', () => {
  const r1 = resolveStageVictoryRewards({
    stageId: 'kenney-valley',
    lives: 20,
    leakedCount: 0,
    currentCentelhas: 0,
    stageProgress: {},
  });
  assert.strictEqual(deriveAlliedCrowdCount(r1.nextStageProgress), 1);

  const rReplay = resolveStageVictoryRewards({
    stageId: 'kenney-valley',
    lives: 20,
    leakedCount: 0,
    currentCentelhas: r1.nextCentelhas,
    stageProgress: r1.nextStageProgress,
  });
  assert.strictEqual(deriveAlliedCrowdCount(rReplay.nextStageProgress), 1);

  const r2 = resolveStageVictoryRewards({
    stageId: 'v1-meadow-serpent',
    lives: 18,
    leakedCount: 1,
    currentCentelhas: rReplay.nextCentelhas,
    stageProgress: rReplay.nextStageProgress,
  });
  assert.strictEqual(deriveAlliedCrowdCount(r2.nextStageProgress), 2);
});

test('3 & 4. Each real defeat increments enemyLosses once per runId and ignores duplicates', () => {
  const counted = new Set<string>();
  const first = recordRunGameOverLoss({
    currentEnemyLosses: 0,
    runId: 'run-1',
    countedLossRunIds: counted,
  });
  assert.strictEqual(first.counted, true);
  assert.strictEqual(first.nextEnemyLosses, 1);

  const duplicate = recordRunGameOverLoss({
    currentEnemyLosses: first.nextEnemyLosses,
    runId: 'run-1',
    countedLossRunIds: counted,
  });
  assert.strictEqual(duplicate.counted, false);
  assert.strictEqual(duplicate.nextEnemyLosses, 1);

  const secondRun = recordRunGameOverLoss({
    currentEnemyLosses: duplicate.nextEnemyLosses,
    runId: 'run-2',
    countedLossRunIds: counted,
  });
  assert.strictEqual(secondRun.counted, true);
  assert.strictEqual(secondRun.nextEnemyLosses, 2);
});

test('5 & 6. Visible fans never exceed seats and seat assignments are deterministic', () => {
  const capped = computeVisibleCrowdAssignments('enemy', 40, 24);
  assert.strictEqual(capped.visibleFans, 24);
  assert.strictEqual(capped.overflowCount, 16);
  assert.strictEqual(capped.assignments.length, 24);

  const runA = computeVisibleCrowdAssignments('allied', 12, 24);
  const runB = computeVisibleCrowdAssignments('allied', 12, 24);
  assert.deepEqual(runA.assignments, runB.assignments);

  for (const a of runA.assignments) {
    assert.ok((ALLIED_CROWD_SPECIES as readonly string[]).includes(a.speciesId));
  }
  for (const e of capped.assignments) {
    assert.ok((ENEMY_CROWD_SPECIES as readonly string[]).includes(e.speciesId));
  }
});
