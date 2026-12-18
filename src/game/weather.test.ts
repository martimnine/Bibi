import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, STAGE_ORDER } from './constants';
import {
  computeDamageAgainstEnemy,
  getCharacterDef,
  getStageWeather,
  getWeatherElementMultiplier,
  getWeatherInfo,
} from './rules';
import { getWeatherTowerModifierInfo } from './rules/weatherRules';
import type { BiomeType, StageWeatherKind } from '../types/game';

test('getStageWeather maps every BiomeType to the expected StageWeatherKind', () => {
  const expected: Record<BiomeType, StageWeatherKind> = {
    coast: 'rain',
    forest: 'rain',
    snow: 'snow',
    arid: 'sandstorm',
    graveyard: 'mist',
    castle: 'mist',
    grassland: 'clear',
    town: 'clear',
  };

  for (const [biome, weather] of Object.entries(expected) as [
    BiomeType,
    StageWeatherKind,
  ][]) {
    assert.equal(getStageWeather(biome), weather, `biome=${biome}`);
    assert.equal(getStageWeather({ biome }), weather, `stage.biome=${biome}`);
  }

  assert.equal(getStageWeather(null), 'clear');
  assert.equal(getStageWeather(undefined), 'clear');
});

test('getStageWeather resolves every configured stage in STAGE_ORDER', () => {
  const validWeathers = new Set<StageWeatherKind>([
    'clear',
    'rain',
    'snow',
    'sandstorm',
    'mist',
  ]);
  for (const stageId of STAGE_ORDER) {
    const stage = STAGES[stageId];
    assert.ok(stage, `Missing stage ${stageId}`);
    const weather = getStageWeather(stage);
    assert.ok(validWeathers.has(weather), `Invalid weather ${weather} for ${stageId}`);
  }
});

test('getWeatherElementMultiplier returns exact Pokémon-inspired multipliers', () => {
  // rain: Água +18%, Elétrico +15%, Planta +10%, Fogo -18%, Aço -8%
  assert.equal(getWeatherElementMultiplier('rain', 'Água'), 1.18);
  assert.equal(getWeatherElementMultiplier('rain', 'Elétrico'), 1.15);
  assert.equal(getWeatherElementMultiplier('rain', 'Planta'), 1.1);
  assert.equal(getWeatherElementMultiplier('rain', 'Fogo'), 0.82);
  assert.equal(getWeatherElementMultiplier('rain', 'Aço'), 0.92);
  assert.equal(getWeatherElementMultiplier('rain', 'Místico'), 1.0);

  // snow: Água +15%, Místico +12%, Aço +8%, Fogo -15%, Planta -12%
  assert.equal(getWeatherElementMultiplier('snow', 'Água'), 1.15);
  assert.equal(getWeatherElementMultiplier('snow', 'Místico'), 1.12);
  assert.equal(getWeatherElementMultiplier('snow', 'Aço'), 1.08);
  assert.equal(getWeatherElementMultiplier('snow', 'Fogo'), 0.85);
  assert.equal(getWeatherElementMultiplier('snow', 'Planta'), 0.88);
  assert.equal(getWeatherElementMultiplier('snow', 'Elétrico'), 1.0);

  // sandstorm: Fogo +18%, Aço +15%, Fera +8%, Água -15%, Planta -10%
  assert.equal(getWeatherElementMultiplier('sandstorm', 'Fogo'), 1.18);
  assert.equal(getWeatherElementMultiplier('sandstorm', 'Aço'), 1.15);
  assert.equal(getWeatherElementMultiplier('sandstorm', 'Fera'), 1.08);
  assert.equal(getWeatherElementMultiplier('sandstorm', 'Água'), 0.85);
  assert.equal(getWeatherElementMultiplier('sandstorm', 'Planta'), 0.9);
  assert.equal(getWeatherElementMultiplier('sandstorm', 'Místico'), 1.0);

  // mist: Místico +15%, Fera +12%, Elétrico +8%, Planta -8%, Fogo -8%
  assert.equal(getWeatherElementMultiplier('mist', 'Místico'), 1.15);
  assert.equal(getWeatherElementMultiplier('mist', 'Fera'), 1.12);
  assert.equal(getWeatherElementMultiplier('mist', 'Elétrico'), 1.08);
  assert.equal(getWeatherElementMultiplier('mist', 'Planta'), 0.92);
  assert.equal(getWeatherElementMultiplier('mist', 'Fogo'), 0.92);
  assert.equal(getWeatherElementMultiplier('mist', 'Água'), 1.0);

  // clear: 1.0 for all
  for (const el of ['Água', 'Elétrico', 'Fogo', 'Planta', 'Místico', 'Aço', 'Fera']) {
    assert.equal(getWeatherElementMultiplier('clear', el), 1.0);
  }
  assert.equal(getWeatherElementMultiplier('rain', undefined), 1.0);
});

test('computeDamageAgainstEnemy applies weather elemental multipliers cleanly', () => {
  const neutralEnemy = { armor: 0, kind: 'scout' as const };
  const waterUnit = { ...getCharacterDef('conchelo'), elementLabel: 'Água' };
  const fireUnit = { ...getCharacterDef('lamparim'), elementLabel: 'Fogo' };

  const baseWater = computeDamageAgainstEnemy(100, waterUnit, neutralEnemy, false);
  const clearWater = computeDamageAgainstEnemy(100, waterUnit, neutralEnemy, false, {
    weather: 'clear',
  });
  const rainWater = computeDamageAgainstEnemy(100, waterUnit, neutralEnemy, false, {
    weather: 'rain',
  });
  const snowWater = computeDamageAgainstEnemy(100, waterUnit, neutralEnemy, false, {
    weather: 'snow',
  });
  const sandWater = computeDamageAgainstEnemy(100, waterUnit, neutralEnemy, false, {
    weather: 'sandstorm',
  });

  assert.equal(baseWater, 100);
  assert.equal(clearWater, 100);
  assert.equal(rainWater, 118);
  assert.equal(snowWater, 115);
  assert.equal(sandWater, 85);

  const rainFire = computeDamageAgainstEnemy(100, fireUnit, neutralEnemy, false, {
    weather: 'rain',
  });
  const snowFire = computeDamageAgainstEnemy(100, fireUnit, neutralEnemy, false, {
    weather: 'snow',
  });
  const sandFire = computeDamageAgainstEnemy(100, fireUnit, neutralEnemy, false, {
    weather: 'sandstorm',
  });
  assert.equal(rainFire, 82);
  assert.equal(snowFire, 85);
  assert.equal(sandFire, 118);
});

test('getWeatherInfo exposes boosted and dampened elements for HUD display', () => {
  const rain = getWeatherInfo('rain');
  assert.equal(rain.name, 'Chuva');
  assert.deepEqual(
    rain.boosted.map((m) => `${m.element}:${m.pctLabel}`),
    ['Água:+18%', 'Elétrico:+15%', 'Planta:+10%'],
  );
  assert.deepEqual(
    rain.dampened.map((m) => `${m.element}:${m.pctLabel}`),
    ['Fogo:-18%', 'Aço:-8%'],
  );

  const snow = getWeatherInfo('snow');
  assert.equal(snow.name, 'Neve');
  assert.deepEqual(
    snow.boosted.map((m) => `${m.element}:${m.pctLabel}`),
    ['Água:+15%', 'Místico:+12%', 'Aço:+8%'],
  );
  assert.deepEqual(
    snow.dampened.map((m) => `${m.element}:${m.pctLabel}`),
    ['Fogo:-15%', 'Planta:-12%'],
  );

  const clear = getWeatherInfo('clear');
  assert.equal(clear.name, 'Céu Limpo');
  assert.equal(clear.boosted.length, 0);
  assert.equal(clear.dampened.length, 0);
});

test('getWeatherTowerModifierInfo returns formatted modifier when non-neutral and null otherwise', () => {
  const rainStageId = STAGE_ORDER.find((id) => getStageWeather(STAGES[id]) === 'rain');
  const snowStageId = STAGE_ORDER.find((id) => getStageWeather(STAGES[id]) === 'snow');
  const sandStageId = STAGE_ORDER.find((id) => getStageWeather(STAGES[id]) === 'sandstorm');
  const clearStageId = STAGE_ORDER.find((id) => getStageWeather(STAGES[id]) === 'clear');

  assert.ok(rainStageId);
  assert.ok(snowStageId);
  assert.ok(sandStageId);
  assert.ok(clearStageId);

  assert.deepEqual(getWeatherTowerModifierInfo(rainStageId, 'Água'), {
    weatherLabel: 'Chuva',
    multiplier: 1.18,
    pctText: '+18%',
  });
  assert.deepEqual(getWeatherTowerModifierInfo(snowStageId, 'Fogo'), {
    weatherLabel: 'Neve',
    multiplier: 0.85,
    pctText: '-15%',
  });
  assert.deepEqual(getWeatherTowerModifierInfo(sandStageId, 'Fogo'), {
    weatherLabel: 'Tempestade de Areia',
    multiplier: 1.18,
    pctText: '+18%',
  });

  assert.equal(getWeatherTowerModifierInfo(rainStageId, 'Místico'), null);
  assert.equal(getWeatherTowerModifierInfo(clearStageId, 'Fogo'), null);
  assert.equal(getWeatherTowerModifierInfo(undefined, 'Fogo'), null);
  assert.equal(getWeatherTowerModifierInfo(rainStageId, undefined), null);
});
