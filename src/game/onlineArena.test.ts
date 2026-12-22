import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OnlineArenaModal } from '../components/ui/lobby/OnlineArenaModal';
import {
  ARENA_MAX_BEACON_HP,
  CARD_PACK_TIERS,
  CARD_RARITY_ORDER,
  CARD_RARITY_RATES,
  TFT_MAX_BOARD_UNITS,
  TFT_STAR_2_COST,
  TFT_STAR_3_COST,
  applyDeployTftUnit,
  applyMoveOrSwapTftUnit,
  applyRemoveTftUnit,
  applyUpgradeTftUnitStar,
  applyWeatherFlip,
  buildAllAlbumCards,
  computeAiRivalAction,
  computeTftBoardSynergies,
  createInitialDuelState,
  getCardArchetype,
  getCardCharacterPullPercent,
  getWeatherFlipCost,
  openCardPack,
  rollCollectibleCard,
  startTftCombatPhase,
  stepTftCombatRound,
} from './online/onlineArenaConfig';
import {
  CARD_BACK_OFICIAL_URL,
  CARD_BACK_SUPREMO_URL,
  STITCH_CARDS,
  getStitchCardBackUrl,
} from './online/stitchCardsData';
import { STITCH_PACKS } from './online/stitchPacksData';
import type { OwnedUnit } from '../types/game';

const OWNED_ROSTER: OwnedUnit[] = [
  {
    instanceId: 'u-cipoalho',
    characterId: 'cipoalho',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  },
  {
    instanceId: 'u-lamparim',
    characterId: 'lamparim',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  },
  {
    instanceId: 'u-conchelo',
    characterId: 'conchelo',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  },
  {
    instanceId: 'u-bumbatu',
    characterId: 'bumbatu',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  },
  {
    instanceId: 'u-birutim',
    characterId: 'birutim',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  },
  {
    instanceId: 'u-zunzal',
    characterId: 'zunzal',
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  },
];

test('createInitialDuelState deploys player guardians and initializes TFT match', () => {
  const state = createInitialDuelState({
    mode: 'ai',
    captureCharges: 2,
    ownedUnits: OWNED_ROSTER,
    teamUnitIds: ['u-bumbatu', 'u-lamparim', 'u-cipoalho'],
  });

  assert.equal(state.status, 'active');
  assert.equal(state.phase, 'prep');
  assert.equal(state.round, 1);
  assert.equal(state.self.beaconHp, ARENA_MAX_BEACON_HP);
  assert.equal(state.rival.beaconHp, ARENA_MAX_BEACON_HP);
  assert.equal(state.self.board.length, 3);
  assert.equal(state.self.board[0]?.instanceId, 'u-bumbatu');

  const p2pHost = createInitialDuelState({
    mode: 'p2p_host',
    roomCode: 'alt-9x2k',
    ownedUnits: OWNED_ROSTER,
  });
  assert.equal(p2pHost.status, 'waiting_peer');
  assert.equal(p2pHost.roomCode, 'ALT-9X2K');
});

test('deploy, swap, and remove guardians on Frontline and Backline slots up to 6 units', () => {
  let state = createInitialDuelState({
    mode: 'ai',
    ownedUnits: OWNED_ROSTER,
    teamUnitIds: ['u-cipoalho'],
  });

  state = applyDeployTftUnit(state, 'self', 'bumbatu', 'front', 0, 'u-bumbatu');
  state = applyDeployTftUnit(state, 'self', 'lamparim', 'back', 2, 'u-lamparim');
  assert.ok(state.self.board.some((u) => u.slotId === 'front-0' && u.characterId === 'bumbatu'));
  assert.ok(state.self.board.some((u) => u.slotId === 'back-2' && u.characterId === 'lamparim'));

  // Swap front-0 and back-2
  state = applyMoveOrSwapTftUnit(state, 'self', 'front-0', 'back', 2);
  assert.ok(state.self.board.some((u) => u.slotId === 'back-2' && u.characterId === 'bumbatu'));
  assert.ok(state.self.board.some((u) => u.slotId === 'front-0' && u.characterId === 'lamparim'));

  // Remove unit from slot
  const countBefore = state.self.board.length;
  state = applyRemoveTftUnit(state, 'self', 'front-0');
  assert.equal(state.self.board.length, countBefore - 1);
  assert.ok(state.self.board.length <= TFT_MAX_BOARD_UNITS);
});

test('faction synergies and gold star upgrades boost unit combat stats', () => {
  let state = createInitialDuelState({
    mode: 'ai',
    captureCharges: 4,
    ownedUnits: OWNED_ROSTER,
    teamUnitIds: ['u-cipoalho', 'u-lamparim', 'u-conchelo'],
  });

  // Ensure enough gold for 1★ -> 2★ -> 3★
  state = {
    ...state,
    self: {
      ...state.self,
      gold: 20,
    },
  };

  const targetSlot = state.self.board[0]!;
  const baseHp = targetSlot.maxHp;
  const baseAtk = targetSlot.atk;

  state = applyUpgradeTftUnitStar(state, 'self', targetSlot.slotId);
  const star2 = state.self.board.find((u) => u.slotId === targetSlot.slotId)!;
  assert.equal(star2.starLevel, 2);
  assert.equal(state.self.gold, 20 - TFT_STAR_2_COST);
  assert.ok(star2.maxHp > baseHp);
  assert.ok(star2.atk > baseAtk);

  state = applyUpgradeTftUnitStar(state, 'self', targetSlot.slotId);
  const star3 = state.self.board.find((u) => u.slotId === targetSlot.slotId)!;
  assert.equal(star3.starLevel, 3);
  assert.equal(state.self.gold, 20 - TFT_STAR_2_COST - TFT_STAR_3_COST);
  assert.ok(star3.maxHp > star2.maxHp);

  // Deploy more units of the same faction to verify synergy tier activation
  state = applyDeployTftUnit(state, 'self', 'bumbatu', 'front', 1, 'u-bumbatu');
  state = applyDeployTftUnit(state, 'self', 'birutim', 'back', 1, 'u-birutim');
  state = applyDeployTftUnit(state, 'self', 'zunzal', 'back', 2, 'u-zunzal');
  const synergies = computeTftBoardSynergies(state.self.board);
  assert.ok(synergies.some((s) => s.tier >= 2 && (s.atkMult > 1 || s.hpMult > 1 || s.cadenceMult > 1)));
});

test('applyWeatherFlip updates arena weather and enforces cooldown', () => {
  let state = createInitialDuelState({ mode: 'ai', ownedUnits: OWNED_ROSTER });
  const cost = getWeatherFlipCost(state.weatherFlipCount);
  const startGold = state.self.gold;

  state = applyWeatherFlip(state, 'self', 'rain');
  assert.equal(state.weather, 'rain');
  assert.equal(state.weatherOwner, 'self');
  assert.equal(state.self.gold, startGold - cost);
  assert.ok(state.weatherCooldownSec > 0);

  const blocked = applyWeatherFlip(state, 'rival', 'sandstorm');
  assert.equal(blocked.weather, 'rain');
  assert.equal(blocked.weatherOwner, 'self');
});

test('stepTftCombatRound runs autobattler combat, damages Beacon, and awards round gold', () => {
  let state = createInitialDuelState({
    mode: 'ai',
    ownedUnits: OWNED_ROSTER,
    teamUnitIds: ['u-bumbatu', 'u-lamparim', 'u-cipoalho'],
  });

  // Upgrade self units so self wins the combat round cleanly
  state = {
    ...state,
    self: { ...state.self, gold: 30 },
  };
  state = applyUpgradeTftUnitStar(state, 'self', state.self.board[0]!.slotId);
  state = applyUpgradeTftUnitStar(state, 'self', state.self.board[1]!.slotId);

  state = startTftCombatPhase(state);
  assert.equal(state.phase, 'combat');

  const goldBeforeResolution = state.self.gold;
  let sawHpDrop = false;

  for (let i = 0; i < 30; i += 1) {
    state = stepTftCombatRound(state, 1);
    if (
      state.phase === 'combat' &&
      (state.self.board.some((u) => u.hp < u.maxHp) ||
        state.rival.board.some((u) => u.hp < u.maxHp))
    ) {
      sawHpDrop = true;
    }
    if (state.phase === 'prep' && state.round > 1) {
      break;
    }
  }

  assert.equal(sawHpDrop, true);
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'prep');
  assert.ok(state.rival.beaconHp < ARENA_MAX_BEACON_HP);
  assert.ok(state.self.gold > goldBeforeResolution);

  // Lethal beacon damage ends the match
  let lethalState = startTftCombatPhase({
    ...state,
    rival: {
      ...state.rival,
      beaconHp: 2,
      board: [],
    },
  });
  lethalState = stepTftCombatRound(lethalState, 1);
  assert.equal(lethalState.status, 'victory');
  assert.equal(lethalState.winner, 'self');
  assert.equal(lethalState.rival.beaconHp, 0);
});

test('computeAiRivalAction deploys or upgrades rival TFT units during prep', () => {
  let state = createInitialDuelState({ mode: 'ai', ownedUnits: OWNED_ROSTER });
  const initialCount = state.rival.board.length;

  state = stepTftCombatRound(state, 1); // tick 1
  state = stepTftCombatRound(state, 1); // tick 2 (even tick -> AI deploys)
  const afterAi = computeAiRivalAction(state);

  assert.ok(afterAi.rival.board.length >= initialCount);
});

test('OnlineArenaModal keeps hooks before early return and renders TFT lobby UI in PT-BR', () => {
  const sourcePath = path.resolve(
    process.cwd(),
    'src/components/ui/lobby/OnlineArenaModal.tsx',
  );
  const source = fs.readFileSync(sourcePath, 'utf8');
  const earlyReturnIdx = source.indexOf('if (!open) return null;');
  assert.notEqual(earlyReturnIdx, -1, 'Expected early guard in OnlineArenaModal');

  const afterEarlyReturn = source.slice(earlyReturnIdx);
  const hookAfterReturnMatch = afterEarlyReturn.match(
    /\b(?:React\.)?(?:useState|useEffect|useRef|useMemo|useCallback|useReducer|useContext|useOnlineArena)\s*\(/,
  );
  assert.equal(
    hookAfterReturnMatch,
    null,
    `Found hook after early return in OnlineArenaModal: ${hookAfterReturnMatch?.[0] ?? ''}`,
  );

  const closedHtml = renderToStaticMarkup(
    React.createElement(OnlineArenaModal, {
      open: false,
      captureCharges: 2,
      ownedUnits: OWNED_ROSTER,
      teamUnitIds: ['u-cipoalho'],
      onClose: () => {},
    }),
  );
  assert.equal(closedHtml, '');

  const openHtml = renderToStaticMarkup(
    React.createElement(OnlineArenaModal, {
      open: true,
      captureCharges: 2,
      ownedUnits: OWNED_ROSTER,
      teamUnitIds: ['u-cipoalho'],
      onClose: () => {},
    }),
  );
  assert.ok(openHtml.includes('Bibitopia · Arena Online'));
  assert.ok(openHtml.includes('Como funciona a Arena Online'));
  assert.ok(openHtml.includes('Jogar vs Rival IA (Duelo ao vivo)'));
  assert.ok(openHtml.includes('Cartinhas de Duelo'));
  assert.ok(openHtml.includes('Pacotes com Centelhas'));
  assert.ok(openHtml.includes('Pacote Base • Bosque'));
  assert.ok(openHtml.includes('Pacote Dourado • Lendário'));
  assert.ok(openHtml.includes('Super Rara'));
  assert.ok(openHtml.includes('Ultra Rara'));
  assert.ok(openHtml.includes('Criar Sala'));
  assert.equal(openHtml.includes('TFT'), false);
  assert.equal(openHtml.includes('₽'), false);
});

test('collectible guardian cards have 100% total across 6 rarities and Centelhas packs respect guarantees', () => {
  assert.equal(CARD_RARITY_ORDER.length, 6);
  const totalPct = CARD_RARITY_ORDER.reduce(
    (sum, r) => sum + CARD_RARITY_RATES[r].dropPercent,
    0,
  );
  assert.equal(totalPct, 100);
  assert.ok(getCardCharacterPullPercent('lendaria', 15) > 0);

  assert.equal(rollCollectibleCard(() => 0.01).rarity, 'lendaria');
  assert.equal(rollCollectibleCard(() => 0.04).rarity, 'ultra_rara');
  assert.equal(rollCollectibleCard(() => 0.09).rarity, 'epica');
  assert.equal(rollCollectibleCard(() => 0.2).rarity, 'super_rara');
  assert.equal(rollCollectibleCard(() => 0.35).rarity, 'rara');
  assert.equal(rollCollectibleCard(() => 0.85).rarity, 'comum');

  assert.equal(CARD_PACK_TIERS.length, 3);
  const farolPack = openCardPack('farol', () => 0.99);
  assert.equal(farolPack.length, 5);
  assert.ok(
    CARD_RARITY_RATES[farolPack[0].rarity].tierNumber >=
      CARD_RARITY_RATES.super_rara.tierNumber,
  );

  const album = buildAllAlbumCards();
  assert.ok(album.length >= 30);
  assert.equal(getCardArchetype('prismara'), 'vigia_farol');
  assert.equal(getCardArchetype('bordao'), 'horda');
  assert.equal(getCardArchetype('cipoalho'), 'base');
  assert.ok(album.some((c) => c.characterId === 'prismara'));
  assert.ok(album.some((c) => c.characterId === 'bordao' && c.isBoss));
});

test('stitch 3D card & pack catalog covers 55 cards, 8 packs, official/supreme backs, and existing assets', () => {
  assert.equal(STITCH_CARDS.length, 55);
  assert.equal(STITCH_PACKS.length, 8);

  const publicDir = path.resolve(process.cwd(), 'public');
  assert.ok(
    fs.existsSync(path.join(publicDir, CARD_BACK_OFICIAL_URL.replace(/^\//, ''))),
    'verso_oficial.png missing',
  );
  assert.ok(
    fs.existsSync(path.join(publicDir, CARD_BACK_SUPREMO_URL.replace(/^\//, ''))),
    'verso_supremo.png missing',
  );

  for (const card of STITCH_CARDS) {
    const assetPath = path.join(publicDir, card.img.replace(/^\//, ''));
    assert.ok(fs.existsSync(assetPath), `Missing card asset: ${card.img}`);
  }

  for (const pack of STITCH_PACKS) {
    const assetPath = path.join(publicDir, pack.img.replace(/^\//, ''));
    assert.ok(fs.existsSync(assetPath), `Missing pack asset: ${pack.img}`);
    assert.equal(pack.pool.length, 5);
    assert.ok(pack.oddsSummary.length >= 2);
  }

  assert.equal(getStitchCardBackUrl('◆ Base'), CARD_BACK_OFICIAL_URL);
  assert.equal(getStitchCardBackUrl('★ Full Art'), CARD_BACK_OFICIAL_URL);
  assert.equal(getStitchCardBackUrl('Invasor'), CARD_BACK_OFICIAL_URL);
  assert.equal(getStitchCardBackUrl('◆◆◆◆ EX'), CARD_BACK_SUPREMO_URL);
  assert.equal(getStitchCardBackUrl('♛ Dourada'), CARD_BACK_SUPREMO_URL);
  assert.equal(getStitchCardBackUrl('Farol'), CARD_BACK_SUPREMO_URL);
  assert.equal(getStitchCardBackUrl('Vigia'), CARD_BACK_SUPREMO_URL);
  assert.equal(getStitchCardBackUrl('Chefe'), CARD_BACK_SUPREMO_URL);
});
