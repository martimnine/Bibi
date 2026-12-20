import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  GUIDED_TUTORIAL_STORAGE_KEY,
  GuidedTutorialOverlay,
  readTutorialDoneFromStorage,
  resolveGuidedTutorialStep,
  writeTutorialDoneToStorage,
} from '../components/ui/hud/GuidedTutorialOverlay';
import type { PlacedTower } from '../types/game';

const MOCK_TOWER = { slotId: 'slot-1' } as PlacedTower;

test('guided tutorial resolves 1/3 -> 2/3 -> 3/3 -> done transitions on kenney-valley', () => {
  const step1 = resolveGuidedTutorialStep({
    stageId: 'kenney-valley',
    selectedTeamUnitId: null,
    placedTowersCount: 0,
    waveActive: false,
    waveIndex: 0,
    tutorialDone: false,
  });
  assert.equal(step1?.step, 1);
  assert.match(step1?.text ?? '', /1\/3/);

  const step2 = resolveGuidedTutorialStep({
    stageId: 'kenney-valley',
    selectedTeamUnitId: 'cipoalho-1',
    placedTowersCount: 0,
    waveActive: false,
    waveIndex: 0,
    tutorialDone: false,
  });
  assert.equal(step2?.step, 2);
  assert.match(step2?.text ?? '', /2\/3/);

  const step3 = resolveGuidedTutorialStep({
    stageId: 'kenney-valley',
    selectedTeamUnitId: null,
    placedTowersCount: 1,
    waveActive: false,
    waveIndex: 0,
    tutorialDone: false,
  });
  assert.equal(step3?.step, 3);
  assert.match(step3?.text ?? '', /3\/3/);

  const doneByWaveActive = resolveGuidedTutorialStep({
    stageId: 'kenney-valley',
    selectedTeamUnitId: null,
    placedTowersCount: 1,
    waveActive: true,
    waveIndex: 0,
    tutorialDone: false,
  });
  assert.equal(doneByWaveActive, null);

  const doneByWaveIndex = resolveGuidedTutorialStep({
    stageId: 'kenney-valley',
    selectedTeamUnitId: null,
    placedTowersCount: 1,
    waveActive: false,
    waveIndex: 1,
    tutorialDone: false,
  });
  assert.equal(doneByWaveIndex, null);

  const doneByFlag = resolveGuidedTutorialStep({
    stageId: 'kenney-valley',
    selectedTeamUnitId: null,
    placedTowersCount: 0,
    waveActive: false,
    waveIndex: 0,
    tutorialDone: true,
  });
  assert.equal(doneByFlag, null);

  const otherStage = resolveGuidedTutorialStep({
    stageId: 'kenney-desert',
    selectedTeamUnitId: null,
    placedTowersCount: 0,
    waveActive: false,
    waveIndex: 0,
    tutorialDone: false,
  });
  assert.equal(otherStage, null);
});

test('guided tutorial storage helpers are SSR-safe and persist completion flag', () => {
  assert.equal(readTutorialDoneFromStorage(null), false);
  assert.doesNotThrow(() => writeTutorialDoneToStorage(null));

  const store = new Map<string, string>();
  const mockStorage: Pick<Storage, 'getItem' | 'setItem'> = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };

  assert.equal(readTutorialDoneFromStorage(mockStorage), false);
  writeTutorialDoneToStorage(mockStorage);
  assert.equal(store.get(GUIDED_TUTORIAL_STORAGE_KEY), '1');
  assert.equal(readTutorialDoneFromStorage(mockStorage), true);
});

test('GuidedTutorialOverlay SSR renders each step cleanly and hides once wave starts', () => {
  const htmlStep1 = renderToStaticMarkup(
    React.createElement(GuidedTutorialOverlay, {
      stageId: 'kenney-valley',
      selectedTeamUnitId: null,
      placedTowers: [],
      waveActive: false,
      waveIndex: 0,
    }),
  );
  assert.match(htmlStep1, /1\/3 · Toque em um Guardião abaixo/);
  assert.match(htmlStep1, /Pular/);
  assert.match(htmlStep1, /pointer-events-none/);

  const htmlStep2 = renderToStaticMarkup(
    React.createElement(GuidedTutorialOverlay, {
      stageId: 'kenney-valley',
      selectedTeamUnitId: 'cipoalho-1',
      placedTowers: [],
      waveActive: false,
      waveIndex: 0,
    }),
  );
  assert.match(htmlStep2, /2\/3 · Toque em um espaço verde do mapa/);

  const htmlStep3 = renderToStaticMarkup(
    React.createElement(GuidedTutorialOverlay, {
      stageId: 'kenney-valley',
      selectedTeamUnitId: null,
      placedTowers: [MOCK_TOWER],
      waveActive: false,
      waveIndex: 0,
    }),
  );
  assert.match(htmlStep3, /3\/3 · Tudo pronto! Toque em Iniciar Onda 1/);

  const htmlDone = renderToStaticMarkup(
    React.createElement(GuidedTutorialOverlay, {
      stageId: 'kenney-valley',
      selectedTeamUnitId: null,
      placedTowers: [MOCK_TOWER],
      waveActive: true,
      waveIndex: 0,
    }),
  );
  assert.equal(htmlDone, '');
});
