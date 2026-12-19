import assert from 'node:assert/strict';
import test from 'node:test';
import { clearRunPowerEvolutions } from './actions/matchLifecycle';
import type { OwnedUnit } from '../types/game';

test('clearRunPowerEvolutions removes only run-temporary evolvedPowerId', () => {
  const evolvedUnit: OwnedUnit = {
    instanceId: 'unit-cipoalho-1',
    characterId: 'cipoalho',
    starLevel: 3,
    xp: 42,
    xpToNext: 0,
    capturedFromWave: 4,
    evolvedPowerId: 'casulo_de_raizes',
  };
  const baseUnit: OwnedUnit = {
    instanceId: 'unit-lamparim-1',
    characterId: 'lamparim',
    starLevel: 2,
    xp: 17,
    xpToNext: 220,
  };
  const source: OwnedUnit[] = [evolvedUnit, baseUnit];

  const cleaned = clearRunPowerEvolutions(source);

  assert.notStrictEqual(cleaned, source, 'returns a new collection');
  assert.notStrictEqual(cleaned[0], evolvedUnit, 'returns cloned unit records');
  assert.deepStrictEqual(cleaned, [
    {
      instanceId: 'unit-cipoalho-1',
      characterId: 'cipoalho',
      starLevel: 3,
      xp: 42,
      xpToNext: 0,
      capturedFromWave: 4,
    },
    baseUnit,
  ]);
  assert.equal('evolvedPowerId' in cleaned[0], false);
  assert.equal(evolvedUnit.evolvedPowerId, 'casulo_de_raizes', 'does not mutate source units');
});

test('clearRunPowerEvolutions accepts an empty collection', () => {
  assert.deepStrictEqual(clearRunPowerEvolutions([]), []);
});
