import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGamepadDeadzone,
  cycleTeamUnitId,
  stepGridCursor,
} from '../hooks/useGamepadController';

test('applyGamepadDeadzone filters stick drift and rescales active range', () => {
  assert.equal(applyGamepadDeadzone(0, 0.2), 0);
  assert.equal(applyGamepadDeadzone(0.19, 0.2), 0);
  assert.equal(applyGamepadDeadzone(-0.2, 0.2), 0);
  assert.equal(applyGamepadDeadzone(1, 0.2), 1);
  assert.equal(applyGamepadDeadzone(-1, 0.2), -1);
  assert.equal(applyGamepadDeadzone(Number.NaN, 0.2), 0);

  const mid = applyGamepadDeadzone(0.6, 0.2);
  assert.ok(mid > 0.49 && mid < 0.51);
});

test('stepGridCursor clamps navigation inside board grid bounds', () => {
  assert.deepEqual(stepGridCursor({ col: 0, row: 0 }, -1, -1, 9, 9), {
    col: 0,
    row: 0,
  });
  assert.deepEqual(stepGridCursor({ col: 8, row: 8 }, 1, 1, 9, 9), {
    col: 8,
    row: 8,
  });
  assert.deepEqual(stepGridCursor({ col: 4, row: 4 }, 1, -1, 9, 9), {
    col: 5,
    row: 3,
  });
});

test('cycleTeamUnitId wraps forward and backward across the team bar', () => {
  const pool = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'];
  assert.equal(cycleTeamUnitId([], null, 1), null);
  assert.equal(cycleTeamUnitId(pool, null, 1), 'u1');
  assert.equal(cycleTeamUnitId(pool, null, -1), 'u6');
  assert.equal(cycleTeamUnitId(pool, 'u1', 1), 'u2');
  assert.equal(cycleTeamUnitId(pool, 'u6', 1), 'u1');
  assert.equal(cycleTeamUnitId(pool, 'u1', -1), 'u6');
  assert.equal(cycleTeamUnitId(pool, 'unknown', 1), 'u1');
});
