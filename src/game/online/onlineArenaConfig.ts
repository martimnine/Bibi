import {
  CHARACTER_ROSTER,
  FACTION_META,
  STARTER_CHARACTER_IDS,
} from '../constants';
import { getCharacterDef } from '../rules/progressionRules';
import { getWeatherElementMultiplier, getWeatherInfo } from '../rules/weatherRules';
import type {
  CharacterDef,
  FactionGroup,
  OwnedUnit,
  StageWeatherKind,
  UnitClass,
} from '../../types/game';

export type ArenaWeatherId = StageWeatherKind;

export type DuelModeKind = 'ai' | 'p2p_host' | 'p2p_join';

export type DuelStatus =
  | 'lobby'
  | 'waiting_peer'
  | 'active'
  | 'victory'
  | 'defeat'
  | 'draw';

export type TftPhase = 'prep' | 'combat';

export type TftRow = 'front' | 'back';

export type DuelActor = 'self' | 'rival';

export interface TftBoardUnit {
  slotId: string;
  row: TftRow;
  slotIndex: 0 | 1 | 2;
  instanceId: string;
  characterId: string;
  name: string;
  faction: FactionGroup;
  elementLabel: string;
  unitClass: UnitClass;
  starLevel: 1 | 2 | 3;
  maxHp: number;
  hp: number;
  atk: number;
  attackSpeed: number;
  cooldownSec: number;
  isArea: boolean;
  damageDealt: number;
}

export interface TftSynergyBonus {
  faction: FactionGroup;
  count: number;
  tier: 0 | 2 | 3;
  atkMult: number;
  hpMult: number;
  cadenceMult: number;
  bonusLabel: string;
  color: string;
}

export interface ArenaPlayerState {
  id: DuelActor;
  name: string;
  beaconHp: number;
  maxBeaconHp: number;
  gold: number;
  interest: number;
  winStreak: number;
  lossStreak: number;
  roundWins: number;
  board: TftBoardUnit[];
  rosterIds: string[];
  preferredWeather: ArenaWeatherId;
  capturedCount: number;
}

export interface ArenaFeedEntry {
  id: string;
  tick: number;
  actor: DuelActor | 'arena';
  text: string;
  tone: 'primary' | 'secondary' | 'success' | 'danger';
}

export interface DuelRoomState {
  roomCode: string;
  mode: DuelModeKind;
  status: DuelStatus;
  phase: TftPhase;
  round: number;
  phaseTimerSec: number;
  combatTick: number;
  tick: number;
  elapsedSec: number;
  weather: ArenaWeatherId;
  weatherOwner: DuelActor | 'neutral';
  weatherCooldownSec: number;
  weatherFlipCount: number;
  self: ArenaPlayerState;
  rival: ArenaPlayerState;
  feed: ArenaFeedEntry[];
  winner: DuelActor | 'draw' | null;
}

export const ARENA_MAX_BEACON_HP = 100;
export const TFT_MAX_BOARD_UNITS = 6;
export const TFT_SLOTS_PER_ROW = 3;
export const TFT_PREP_DURATION_SEC = 18;
export const TFT_MAX_COMBAT_SEC = 28;
export const TFT_BASE_ROUND_GOLD = 5;
export const TFT_STARTING_GOLD = 10;
export const TFT_STAR_2_COST = 4;
export const TFT_STAR_3_COST = 8;
export const ARENA_BASE_WEATHER_FLIP_COST = 3;
export const ARENA_WEATHER_FLIP_STEP_COST = 1;
export const ARENA_WEATHER_COOLDOWN_SEC = 6;

export const ARENA_WEATHER_OPTIONS: ReadonlyArray<{
  id: ArenaWeatherId;
  label: string;
  shortLabel: string;
  favorLabel: string;
}> = [
  {
    id: 'rain',
    label: 'Chuva Torrencial',
    shortLabel: 'Chuva',
    favorLabel: '+Água / +Elétrico / +Planta',
  },
  {
    id: 'snow',
    label: 'Geada Alpina',
    shortLabel: 'Neve',
    favorLabel: '+Água / +Místico / +Aço',
  },
  {
    id: 'sandstorm',
    label: 'Tempestade de Areia',
    shortLabel: 'Areia',
    favorLabel: '+Fogo / +Aço / +Fera',
  },
  {
    id: 'mist',
    label: 'Névoa Mística',
    shortLabel: 'Névoa',
    favorLabel: '+Místico / +Fera / +Elétrico',
  },
];

export function makeTftSlotId(row: TftRow, slotIndex: 0 | 1 | 2): string {
  return `${row}-${slotIndex}`;
}

export function generateRoomCode(randomFn: () => number = Math.random): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    const idx = Math.floor(randomFn() * alphabet.length) % alphabet.length;
    suffix += alphabet[idx];
  }
  return `ALT-${suffix}`;
}

export function getWeatherFlipCost(weatherFlipCount: number): number {
  return (
    ARENA_BASE_WEATHER_FLIP_COST +
    Math.max(0, weatherFlipCount) * ARENA_WEATHER_FLIP_STEP_COST
  );
}

export function getTftStarUpgradeCost(starLevel: 1 | 2 | 3): number | null {
  if (starLevel === 1) return TFT_STAR_2_COST;
  if (starLevel === 2) return TFT_STAR_3_COST;
  return null;
}

export function countCapturedUnits(ownedUnits: readonly OwnedUnit[] = []): number {
  return ownedUnits.filter(
    (u) => typeof u.capturedFromWave === 'number' || u.characterId.endsWith('-cap'),
  ).length;
}

export function getRecommendedRowForClass(unitClass: UnitClass): TftRow {
  return unitClass === 'Caçador de Pesados' || unitClass === 'Suporte de Campo'
    ? 'front'
    : 'back';
}

export function computeTftBoardSynergies(
  board: readonly TftBoardUnit[],
): TftSynergyBonus[] {
  const uniqueByFaction = new Map<FactionGroup, Set<string>>();
  for (const unit of board) {
    const set = uniqueByFaction.get(unit.faction) ?? new Set<string>();
    set.add(unit.characterId);
    uniqueByFaction.set(unit.faction, set);
  }

  const factions: FactionGroup[] = ['Combate', 'Místico', 'Fera', 'Aço'];
  return factions
    .map((faction): TftSynergyBonus => {
      const count = uniqueByFaction.get(faction)?.size ?? 0;
      const tier: 0 | 2 | 3 = count >= 3 ? 3 : count >= 2 ? 2 : 0;

      let atkMult = 1;
      let hpMult = 1;
      let cadenceMult = 1;

      if (faction === 'Combate') {
        if (tier === 2) atkMult = 1.18;
        if (tier === 3) {
          atkMult = 1.35;
          cadenceMult = 1.15;
        }
      } else if (faction === 'Místico') {
        if (tier === 2) hpMult = 1.2;
        if (tier === 3) {
          hpMult = 1.4;
          atkMult = 1.18;
        }
      } else if (faction === 'Fera') {
        if (tier === 2) cadenceMult = 1.15;
        if (tier === 3) {
          cadenceMult = 1.3;
          atkMult = 1.12;
        }
      } else if (faction === 'Aço') {
        if (tier === 2) {
          hpMult = 1.2;
          atkMult = 1.12;
        }
        if (tier === 3) {
          hpMult = 1.4;
          atkMult = 1.25;
        }
      }

      const meta = FACTION_META[faction];
      const bonusLabel =
        tier === 3
          ? meta.tier3Desc
          : tier === 2
            ? meta.tier2Desc
            : `${count}/2 para ativar`;

      return {
        faction,
        count,
        tier,
        atkMult,
        hpMult,
        cadenceMult,
        bonusLabel,
        color: meta.color,
      };
    })
    .sort((a, b) => b.tier - a.tier || b.count - a.count);
}

export function computeTftUnitStats(
  def: CharacterDef,
  starLevel: 1 | 2 | 3,
  row: TftRow,
  synergies: readonly TftSynergyBonus[],
  weather: ArenaWeatherId,
): { maxHp: number; atk: number; attackSpeed: number } {
  const starHpMult = starLevel === 1 ? 1 : starLevel === 2 ? 1.75 : 2.8;
  const starAtkMult = starLevel === 1 ? 1 : starLevel === 2 ? 1.6 : 2.45;
  const starSpdMult = starLevel === 1 ? 1 : starLevel === 2 ? 1.12 : 1.25;

  const syn = synergies.find((s) => s.faction === def.faction);
  const synHp = syn?.hpMult ?? 1;
  const synAtk = syn?.atkMult ?? 1;
  const synSpd = syn?.cadenceMult ?? 1;

  const rowHpMult = row === 'front' ? 1.18 : 0.95;
  const rowAtkMult = row === 'back' ? 1.08 : 1;

  const elementMult = getWeatherElementMultiplier(weather, def.elementLabel);

  const baseHp = 220 + (def.bonusHp ?? 0) * 1.4 + def.cost * 0.9;
  const maxHp = Math.round(baseHp * starHpMult * synHp * rowHpMult);
  const atk = Math.max(
    8,
    Math.round(def.baseDamage * 1.15 * starAtkMult * synAtk * rowAtkMult * elementMult),
  );
  const attackSpeed = Number(
    (def.attackSpeed * starSpdMult * synSpd * (elementMult > 1 ? 1.06 : 1)).toFixed(2),
  );

  return { maxHp, atk, attackSpeed };
}

function buildBoardUnit(params: {
  characterId: string;
  instanceId: string;
  row: TftRow;
  slotIndex: 0 | 1 | 2;
  starLevel: 1 | 2 | 3;
  synergies: readonly TftSynergyBonus[];
  weather: ArenaWeatherId;
}): TftBoardUnit {
  const def = getCharacterDef(params.characterId);
  const stats = computeTftUnitStats(
    def,
    params.starLevel,
    params.row,
    params.synergies,
    params.weather,
  );
  return {
    slotId: makeTftSlotId(params.row, params.slotIndex),
    row: params.row,
    slotIndex: params.slotIndex,
    instanceId: params.instanceId,
    characterId: def.id,
    name: def.name,
    faction: def.faction,
    elementLabel: def.elementLabel ?? def.faction,
    unitClass: def.unitClass,
    starLevel: params.starLevel,
    maxHp: stats.maxHp,
    hp: stats.maxHp,
    atk: stats.atk,
    attackSpeed: stats.attackSpeed,
    cooldownSec: 0,
    isArea: def.unitClass === 'Ataque em Área' || (def.splashRadius ?? 0) > 0,
    damageDealt: 0,
  };
}

function recalculateBoardStats(
  board: readonly TftBoardUnit[],
  weather: ArenaWeatherId,
  resetHp = false,
): TftBoardUnit[] {
  const synergies = computeTftBoardSynergies(board);
  return board.map((unit) => {
    const def = getCharacterDef(unit.characterId);
    const stats = computeTftUnitStats(
      def,
      unit.starLevel,
      unit.row,
      synergies,
      weather,
    );
    const hpRatio = unit.maxHp > 0 ? unit.hp / unit.maxHp : 1;
    const nextHp = resetHp
      ? stats.maxHp
      : Math.min(stats.maxHp, Math.max(0, Math.round(stats.maxHp * hpRatio)));
    return {
      ...unit,
      maxHp: stats.maxHp,
      hp: nextHp,
      atk: stats.atk,
      attackSpeed: stats.attackSpeed,
      cooldownSec: resetHp ? 0 : unit.cooldownSec,
      damageDealt: resetHp ? 0 : unit.damageDealt,
    };
  });
}

function resolveAvailableRoster(
  ownedUnits: readonly OwnedUnit[] = [],
  teamUnitIds: readonly string[] = [],
): OwnedUnit[] {
  if (ownedUnits.length > 0) {
    const byId = new Map(ownedUnits.map((u) => [u.instanceId, u]));
    const prioritized: OwnedUnit[] = [];
    for (const id of teamUnitIds) {
      const found = byId.get(id);
      if (found) prioritized.push(found);
    }
    for (const u of ownedUnits) {
      if (!prioritized.some((p) => p.instanceId === u.instanceId)) {
        prioritized.push(u);
      }
    }
    return prioritized;
  }

  return STARTER_CHARACTER_IDS.slice(0, 4).map((charId, idx) => ({
    instanceId: `starter-${charId}-${idx}`,
    characterId: charId,
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  }));
}

function buildStarterBoardFromOwned(
  units: readonly OwnedUnit[],
  weather: ArenaWeatherId,
  maxInitial = 3,
): TftBoardUnit[] {
  const board: TftBoardUnit[] = [];
  const usedSlots = new Set<string>();
  const picked = units.slice(0, Math.min(maxInitial, TFT_MAX_BOARD_UNITS));

  for (const unit of picked) {
    const def = getCharacterDef(unit.characterId);
    const preferredRow = getRecommendedRowForClass(def.unitClass);
    const rowsToTry: TftRow[] =
      preferredRow === 'front' ? ['front', 'back'] : ['back', 'front'];
    let placed = false;
    for (const r of rowsToTry) {
      for (const idx of [0, 1, 2] as const) {
        const sid = makeTftSlotId(r, idx);
        if (!usedSlots.has(sid)) {
          usedSlots.add(sid);
          board.push(
            buildBoardUnit({
              characterId: def.id,
              instanceId: unit.instanceId,
              row: r,
              slotIndex: idx,
              starLevel: unit.starLevel,
              synergies: [],
              weather,
            }),
          );
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
  }

  return recalculateBoardStats(board, weather, true);
}

function buildAiInitialBoard(weather: ArenaWeatherId): TftBoardUnit[] {
  const aiCandidates = CHARACTER_ROSTER.slice(0, 6);
  const aiOwned: OwnedUnit[] = aiCandidates.slice(0, 3).map((c, idx) => ({
    instanceId: `ai-${c.id}-${idx}`,
    characterId: c.id,
    starLevel: 1,
    xp: 0,
    xpToNext: 100,
  }));
  return buildStarterBoardFromOwned(aiOwned, weather, 3);
}

function appendFeed(
  feed: ArenaFeedEntry[],
  entry: ArenaFeedEntry,
): ArenaFeedEntry[] {
  return [entry, ...feed].slice(0, 14);
}

export function createInitialDuelState(params: {
  roomCode?: string;
  mode: DuelModeKind;
  playerName?: string;
  rivalName?: string;
  captureCharges?: number;
  ownedUnits?: readonly OwnedUnit[];
  teamUnitIds?: readonly string[];
  preferredWeather?: ArenaWeatherId;
}): DuelRoomState {
  const capturedCount = countCapturedUnits(params.ownedUnits);
  const chargesBonus = Math.min(4, params.captureCharges ?? 0);
  const startStatus: DuelStatus = params.mode === 'ai' ? 'active' : 'waiting_peer';
  const roomCode = (params.roomCode ?? generateRoomCode()).trim().toUpperCase();
  const availableRoster = resolveAvailableRoster(
    params.ownedUnits,
    params.teamUnitIds,
  );
  const initialBoard = buildStarterBoardFromOwned(availableRoster, 'clear', 3);
  const aiBoard = buildAiInitialBoard('clear');

  return {
    roomCode,
    mode: params.mode,
    status: startStatus,
    phase: 'prep',
    round: 1,
    phaseTimerSec: TFT_PREP_DURATION_SEC,
    combatTick: 0,
    tick: 0,
    elapsedSec: 0,
    weather: 'clear',
    weatherOwner: 'neutral',
    weatherCooldownSec: 0,
    weatherFlipCount: 0,
    self: {
      id: 'self',
      name: params.playerName?.trim() || 'Seu Farol',
      beaconHp: ARENA_MAX_BEACON_HP,
      maxBeaconHp: ARENA_MAX_BEACON_HP,
      gold: TFT_STARTING_GOLD + chargesBonus,
      interest: 1,
      winStreak: 0,
      lossStreak: 0,
      roundWins: 0,
      board: initialBoard,
      rosterIds: availableRoster.map((u) => u.characterId),
      preferredWeather: params.preferredWeather ?? 'rain',
      capturedCount,
    },
    rival: {
      id: 'rival',
      name:
        params.rivalName?.trim() ||
        (params.mode === 'ai' ? 'Rival IA · Estrategista' : 'Guardião Rival'),
      beaconHp: ARENA_MAX_BEACON_HP,
      maxBeaconHp: ARENA_MAX_BEACON_HP,
      gold: TFT_STARTING_GOLD,
      interest: 1,
      winStreak: 0,
      lossStreak: 0,
      roundWins: 0,
      board: aiBoard,
      rosterIds: CHARACTER_ROSTER.slice(0, 8).map((c) => c.id),
      preferredWeather: 'sandstorm',
      capturedCount: 1,
    },
    feed: [
      {
        id: 'feed-init',
        tick: 0,
        actor: 'arena',
        text:
          params.mode === 'ai'
            ? 'Rodada 1 (Preparação): Posicione seus guardiões na Frente ou Retaguarda!'
            : `Sala ${roomCode} aberta. Aguardando conexão do adversário.`,
        tone: 'primary',
      },
    ],
    winner: null,
  };
}

export function applyDeployTftUnit(
  state: DuelRoomState,
  actor: DuelActor,
  characterId: string,
  row: TftRow,
  slotIndex: 0 | 1 | 2,
  instanceId?: string,
): DuelRoomState {
  if (state.status !== 'active' || state.phase !== 'prep') return state;
  const player = state[actor];
  const slotId = makeTftSlotId(row, slotIndex);
  const existingAtSlot = player.board.find((u) => u.slotId === slotId);
  const resolvedInstanceId =
    instanceId ?? `${actor}-${characterId}-${slotId}`;

  // Prevent deploying the exact same instance twice on the board
  const withoutSameInstance = player.board.filter(
    (u) => u.instanceId !== resolvedInstanceId,
  );
  if (!existingAtSlot && withoutSameInstance.length >= TFT_MAX_BOARD_UNITS) {
    return state;
  }

  const def = getCharacterDef(characterId);
  const nextUnit = buildBoardUnit({
    characterId: def.id,
    instanceId: resolvedInstanceId,
    row,
    slotIndex,
    starLevel: existingAtSlot?.instanceId === resolvedInstanceId ? existingAtSlot.starLevel : 1,
    synergies: [],
    weather: state.weather,
  });

  const filtered = withoutSameInstance.filter((u) => u.slotId !== slotId);
  const nextBoard = recalculateBoardStats([...filtered, nextUnit], state.weather, true);

  return {
    ...state,
    [actor]: {
      ...player,
      board: nextBoard,
    },
    feed: appendFeed(state.feed, {
      id: `deploy-${state.tick}-${actor}-${slotId}-${def.id}`,
      tick: state.tick,
      actor,
      text: `${player.name} posicionou ${def.name} na ${row === 'front' ? 'Linha de Frente' : 'Retaguarda'}.`,
      tone: actor === 'self' ? 'primary' : 'secondary',
    }),
  };
}

export function applyRemoveTftUnit(
  state: DuelRoomState,
  actor: DuelActor,
  slotId: string,
): DuelRoomState {
  if (state.status !== 'active' || state.phase !== 'prep') return state;
  const player = state[actor];
  const target = player.board.find((u) => u.slotId === slotId);
  if (!target) return state;

  const nextBoard = recalculateBoardStats(
    player.board.filter((u) => u.slotId !== slotId),
    state.weather,
    true,
  );

  return {
    ...state,
    [actor]: {
      ...player,
      board: nextBoard,
    },
  };
}

export function applyMoveOrSwapTftUnit(
  state: DuelRoomState,
  actor: DuelActor,
  fromSlotId: string,
  toRow: TftRow,
  toSlotIndex: 0 | 1 | 2,
): DuelRoomState {
  if (state.status !== 'active' || state.phase !== 'prep') return state;
  const player = state[actor];
  const toSlotId = makeTftSlotId(toRow, toSlotIndex);
  if (fromSlotId === toSlotId) return state;

  const sourceUnit = player.board.find((u) => u.slotId === fromSlotId);
  if (!sourceUnit) return state;

  const destUnit = player.board.find((u) => u.slotId === toSlotId);
  const updatedBoard = player.board.map((u) => {
    if (u.slotId === fromSlotId) {
      return {
        ...u,
        row: toRow,
        slotIndex: toSlotIndex,
        slotId: toSlotId,
      };
    }
    if (destUnit && u.slotId === toSlotId) {
      return {
        ...u,
        row: sourceUnit.row,
        slotIndex: sourceUnit.slotIndex,
        slotId: sourceUnit.slotId,
      };
    }
    return u;
  });

  return {
    ...state,
    [actor]: {
      ...player,
      board: recalculateBoardStats(updatedBoard, state.weather, true),
    },
  };
}

export function applyUpgradeTftUnitStar(
  state: DuelRoomState,
  actor: DuelActor,
  slotId: string,
): DuelRoomState {
  if (state.status !== 'active' || state.phase !== 'prep') return state;
  const player = state[actor];
  const unit = player.board.find((u) => u.slotId === slotId);
  if (!unit) return state;

  const cost = getTftStarUpgradeCost(unit.starLevel);
  if (cost === null || player.gold < cost) return state;

  const nextStar = (unit.starLevel + 1) as 2 | 3;
  const updatedBoard = player.board.map((u) =>
    u.slotId === slotId ? { ...u, starLevel: nextStar } : u,
  );

  return {
    ...state,
    [actor]: {
      ...player,
      gold: player.gold - cost,
      board: recalculateBoardStats(updatedBoard, state.weather, true),
    },
    feed: appendFeed(state.feed, {
      id: `star-${state.tick}-${actor}-${slotId}-${nextStar}`,
      tick: state.tick,
      actor,
      text: `${player.name} evoluiu ${unit.name} para ${nextStar}★ (${cost} Ouro)!`,
      tone: actor === 'self' ? 'success' : 'secondary',
    }),
  };
}

export function applyWeatherFlip(
  state: DuelRoomState,
  actor: DuelActor,
  targetWeather: ArenaWeatherId,
): DuelRoomState {
  if (state.status !== 'active') return state;
  if (state.weatherCooldownSec > 0) return state;
  if (state.weather === targetWeather && state.weatherOwner === actor) {
    return state;
  }

  const cost = getWeatherFlipCost(state.weatherFlipCount);
  const actorState = state[actor];
  if (actorState.gold < cost) return state;

  const weatherInfo = getWeatherInfo(targetWeather);
  const resetHp = state.phase === 'prep';

  return {
    ...state,
    weather: targetWeather,
    weatherOwner: actor,
    weatherCooldownSec: ARENA_WEATHER_COOLDOWN_SEC,
    weatherFlipCount: state.weatherFlipCount + 1,
    self: {
      ...state.self,
      gold: actor === 'self' ? state.self.gold - cost : state.self.gold,
      preferredWeather: actor === 'self' ? targetWeather : state.self.preferredWeather,
      board: recalculateBoardStats(state.self.board, targetWeather, resetHp),
    },
    rival: {
      ...state.rival,
      gold: actor === 'rival' ? state.rival.gold - cost : state.rival.gold,
      preferredWeather: actor === 'rival' ? targetWeather : state.rival.preferredWeather,
      board: recalculateBoardStats(state.rival.board, targetWeather, resetHp),
    },
    feed: appendFeed(state.feed, {
      id: `weather-${state.tick}-${actor}-${state.weatherFlipCount + 1}`,
      tick: state.tick,
      actor,
      text: `${actorState.name} virou o Clima da Arena para ${weatherInfo.name} (${cost} Ouro)!`,
      tone: 'secondary',
    }),
  };
}

export function startTftCombatPhase(state: DuelRoomState): DuelRoomState {
  if (state.status !== 'active' || state.phase === 'combat') return state;

  return {
    ...state,
    phase: 'combat',
    phaseTimerSec: TFT_MAX_COMBAT_SEC,
    combatTick: 0,
    self: {
      ...state.self,
      board: recalculateBoardStats(state.self.board, state.weather, true),
    },
    rival: {
      ...state.rival,
      board: recalculateBoardStats(state.rival.board, state.weather, true),
    },
    feed: appendFeed(state.feed, {
      id: `combat-start-${state.round}-${state.tick}`,
      tick: state.tick,
      actor: 'arena',
      text: `Rodada ${state.round}: Combate iniciado!`,
      tone: 'primary',
    }),
  };
}

function selectTargetUnit(enemies: TftBoardUnit[]): TftBoardUnit | undefined {
  const livingFront = enemies.filter((u) => u.hp > 0 && u.row === 'front');
  const pool = livingFront.length > 0 ? livingFront : enemies.filter((u) => u.hp > 0);
  if (pool.length === 0) return undefined;
  return [...pool].sort((a, b) => a.hp - b.hp || a.slotIndex - b.slotIndex)[0];
}

function applyTeamAttacks(
  attackers: TftBoardUnit[],
  defenders: TftBoardUnit[],
  dtSec: number,
): void {
  for (const attacker of attackers) {
    if (attacker.hp <= 0) continue;
    attacker.cooldownSec = Math.max(0, attacker.cooldownSec - dtSec);
    if (attacker.cooldownSec > 0) continue;

    const target = selectTargetUnit(defenders);
    if (!target) break;

    const interval = 1 / Math.max(0.4, attacker.attackSpeed);
    attacker.cooldownSec = interval;

    target.hp = Math.max(0, target.hp - attacker.atk);
    attacker.damageDealt += attacker.atk;

    if (attacker.isArea) {
      const splashDmg = Math.max(4, Math.round(attacker.atk * 0.35));
      const splashTargets = defenders
        .filter((d) => d.hp > 0 && d.slotId !== target.slotId)
        .slice(0, 2);
      for (const extra of splashTargets) {
        extra.hp = Math.max(0, extra.hp - splashDmg);
        attacker.damageDealt += splashDmg;
      }
    }
  }
}

function computeStreakBonus(streak: number): number {
  if (streak >= 5) return 3;
  if (streak >= 3) return 2;
  if (streak >= 2) return 1;
  return 0;
}

function awardRoundGold(player: ArenaPlayerState, wonRound: boolean, drewRound: boolean): ArenaPlayerState {
  const nextWinStreak = wonRound ? player.winStreak + 1 : 0;
  const nextLossStreak = !wonRound && !drewRound ? player.lossStreak + 1 : 0;
  const interest = Math.min(5, Math.floor(player.gold / 10));
  const streakBonus = computeStreakBonus(Math.max(nextWinStreak, nextLossStreak));
  const winGold = wonRound ? 1 : 0;
  const totalGain = TFT_BASE_ROUND_GOLD + interest + streakBonus + winGold;

  return {
    ...player,
    gold: player.gold + totalGain,
    interest,
    winStreak: nextWinStreak,
    lossStreak: nextLossStreak,
    roundWins: player.roundWins + (wonRound ? 1 : 0),
  };
}

export function stepTftCombatRound(
  state: DuelRoomState,
  dtSec = 1,
): DuelRoomState {
  if (state.status !== 'active' || dtSec <= 0) return state;

  const nextTick = state.tick + 1;
  const nextElapsed = state.elapsedSec + dtSec;
  const nextWeatherCooldown = Math.max(0, state.weatherCooldownSec - dtSec);

  if (state.phase === 'prep') {
    const nextTimer = Math.max(0, state.phaseTimerSec - dtSec);
    const updated: DuelRoomState = {
      ...state,
      tick: nextTick,
      elapsedSec: nextElapsed,
      weatherCooldownSec: nextWeatherCooldown,
      phaseTimerSec: nextTimer,
    };
    if (nextTimer <= 0) {
      return startTftCombatPhase(updated);
    }
    return updated;
  }

  // Combat phase
  const selfUnits = state.self.board.map((u) => ({ ...u }));
  const rivalUnits = state.rival.board.map((u) => ({ ...u }));

  applyTeamAttacks(selfUnits, rivalUnits, dtSec);
  applyTeamAttacks(rivalUnits, selfUnits, dtSec);

  const selfAlive = selfUnits.filter((u) => u.hp > 0);
  const rivalAlive = rivalUnits.filter((u) => u.hp > 0);
  const nextCombatTimer = Math.max(0, state.phaseTimerSec - dtSec);
  const nextCombatTick = state.combatTick + 1;

  const roundFinished =
    selfAlive.length === 0 || rivalAlive.length === 0 || nextCombatTimer <= 0;

  if (!roundFinished) {
    return {
      ...state,
      tick: nextTick,
      elapsedSec: nextElapsed,
      weatherCooldownSec: nextWeatherCooldown,
      phaseTimerSec: nextCombatTimer,
      combatTick: nextCombatTick,
      self: { ...state.self, board: selfUnits },
      rival: { ...state.rival, board: rivalUnits },
    };
  }

  // Round resolution -> Beacon damage
  let selfBeaconDamage = 0;
  let rivalBeaconDamage = 0;
  let roundSummary = '';
  let roundTone: ArenaFeedEntry['tone'] = 'secondary';
  let selfWonRound = false;
  let rivalWonRound = false;
  let drewRound = false;

  if (selfAlive.length > 0 && rivalAlive.length === 0) {
    selfWonRound = true;
    const starSum = selfAlive.reduce((acc, u) => acc + u.starLevel, 0);
    rivalBeaconDamage = 4 + state.round * 2 + selfAlive.length * 3 + starSum;
    roundSummary = `Rodada ${state.round}: Vitória! Você causou ${rivalBeaconDamage} de dano ao Farol Rival.`;
    roundTone = 'success';
  } else if (rivalAlive.length > 0 && selfAlive.length === 0) {
    rivalWonRound = true;
    const starSum = rivalAlive.reduce((acc, u) => acc + u.starLevel, 0);
    selfBeaconDamage = 4 + state.round * 2 + rivalAlive.length * 3 + starSum;
    roundSummary = `Rodada ${state.round}: Derrota na rodada. Seu Farol sofreu ${selfBeaconDamage} de dano.`;
    roundTone = 'danger';
  } else {
    drewRound = true;
    selfBeaconDamage = 4;
    rivalBeaconDamage = 4;
    roundSummary = `Rodada ${state.round}: Empate! Ambos os Faróis sofreram 4 de dano.`;
    roundTone = 'secondary';
  }

  const nextSelfBeacon = Math.max(0, state.self.beaconHp - selfBeaconDamage);
  const nextRivalBeacon = Math.max(0, state.rival.beaconHp - rivalBeaconDamage);

  let nextSelf = awardRoundGold(
    {
      ...state.self,
      beaconHp: nextSelfBeacon,
      board: recalculateBoardStats(state.self.board, state.weather, true),
    },
    selfWonRound,
    drewRound,
  );
  let nextRival = awardRoundGold(
    {
      ...state.rival,
      beaconHp: nextRivalBeacon,
      board: recalculateBoardStats(state.rival.board, state.weather, true),
    },
    rivalWonRound,
    drewRound,
  );

  let nextStatus: DuelStatus = state.status;
  let winner: DuelActor | 'draw' | null = state.winner;
  let nextFeed = appendFeed(state.feed, {
    id: `round-end-${state.round}-${nextTick}`,
    tick: nextTick,
    actor: selfWonRound ? 'self' : rivalWonRound ? 'rival' : 'arena',
    text: roundSummary,
    tone: roundTone,
  });

  if (nextSelf.beaconHp <= 0 && nextRival.beaconHp <= 0) {
    nextStatus = 'draw';
    winner = 'draw';
    nextFeed = appendFeed(nextFeed, {
      id: `match-end-${nextTick}`,
      tick: nextTick,
      actor: 'arena',
      text: 'Empate! Ambos os Faróis caíram na mesma rodada.',
      tone: 'secondary',
    });
  } else if (nextRival.beaconHp <= 0) {
    nextStatus = 'victory';
    winner = 'self';
    nextFeed = appendFeed(nextFeed, {
      id: `match-end-${nextTick}`,
      tick: nextTick,
      actor: 'self',
      text: 'Vitória na Arena! Seus guardiões derrubaram o Farol Rival!',
      tone: 'success',
    });
  } else if (nextSelf.beaconHp <= 0) {
    nextStatus = 'defeat';
    winner = 'rival';
    nextFeed = appendFeed(nextFeed, {
      id: `match-end-${nextTick}`,
      tick: nextTick,
      actor: 'rival',
      text: 'Farol derrotado! O Rival venceu o duelo tático.',
      tone: 'danger',
    });
  }

  return {
    ...state,
    status: nextStatus,
    winner,
    phase: 'prep',
    round: nextStatus === 'active' ? state.round + 1 : state.round,
    phaseTimerSec: TFT_PREP_DURATION_SEC,
    combatTick: 0,
    tick: nextTick,
    elapsedSec: nextElapsed,
    weatherCooldownSec: nextWeatherCooldown,
    self: nextSelf,
    rival: nextRival,
    feed: nextFeed,
  };
}

export function computeAiRivalAction(state: DuelRoomState): DuelRoomState {
  if (state.status !== 'active' || state.mode !== 'ai') return state;
  if (state.phase !== 'prep') return state;

  const rival = state.rival;
  const targetBoardSize = Math.min(TFT_MAX_BOARD_UNITS, 2 + state.round);

  // 1. Deploy up to targetBoardSize units on empty slots
  if (rival.board.length < targetBoardSize && state.tick % 2 === 0) {
    const usedIds = new Set(rival.board.map((u) => u.characterId));
    const nextCharId =
      rival.rosterIds.find((id) => !usedIds.has(id)) ??
      CHARACTER_ROSTER[rival.board.length % CHARACTER_ROSTER.length]?.id;

    if (nextCharId) {
      const def = getCharacterDef(nextCharId);
      const preferredRow = getRecommendedRowForClass(def.unitClass);
      const rowsToTry: TftRow[] =
        preferredRow === 'front' ? ['front', 'back'] : ['back', 'front'];
      for (const r of rowsToTry) {
        for (const idx of [0, 1, 2] as const) {
          const sid = makeTftSlotId(r, idx);
          if (!rival.board.some((u) => u.slotId === sid)) {
            return applyDeployTftUnit(
              state,
              'rival',
              nextCharId,
              r,
              idx,
              `ai-${nextCharId}-${sid}`,
            );
          }
        }
      }
    }
  }

  // 2. Upgrade a 1★ or 2★ unit if Rival has enough gold
  if (state.tick % 3 === 0) {
    const upgradable = [...rival.board]
      .sort((a, b) => a.starLevel - b.starLevel)
      .find((u) => {
        const cost = getTftStarUpgradeCost(u.starLevel);
        return cost !== null && rival.gold >= cost + 2;
      });
    if (upgradable) {
      return applyUpgradeTftUnitStar(state, 'rival', upgradable.slotId);
    }
  }

  // 3. Contest Arena Weather occasionally
  const weatherCost = getWeatherFlipCost(state.weatherFlipCount);
  if (
    state.weatherCooldownSec <= 0 &&
    state.weatherOwner !== 'rival' &&
    rival.gold >= weatherCost + 4 &&
    state.tick % 5 === 0
  ) {
    return applyWeatherFlip(state, 'rival', rival.preferredWeather);
  }

  return state;
}

// ---------------------------------------------------------------------------
// Collectible Guardian Cards (Cartinhas · 6 Raridades & Pacotes com Centelhas)
// ---------------------------------------------------------------------------

export type CardRarity =
  | 'comum'
  | 'rara'
  | 'super_rara'
  | 'epica'
  | 'ultra_rara'
  | 'lendaria';

export interface CardRarityMeta {
  id: CardRarity;
  tierNumber: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
  dropPercent: number;
  atkBonusPct: number;
  defBonusPct: number;
  borderColor: string;
  frameBg: string;
  textBoxBg: string;
  accentColor: string;
  glowColor: string;
  sealLabel: string;
}

export const CARD_RARITY_ORDER: readonly CardRarity[] = [
  'lendaria',
  'ultra_rara',
  'epica',
  'super_rara',
  'rara',
  'comum',
];

export const CARD_RARITY_RATES: Record<CardRarity, CardRarityMeta> = {
  comum: {
    id: 'comum',
    tierNumber: 1,
    label: 'Comum',
    dropPercent: 45,
    atkBonusPct: 0,
    defBonusPct: 0,
    borderColor: '#6b4f32',
    frameBg: '#e8d5b5',
    textBoxBg: '#dfd0b4',
    accentColor: '#9c8a6d',
    glowColor: 'rgba(107, 79, 50, 0.28)',
    sealLabel: '1 Losango',
  },
  rara: {
    id: 'rara',
    tierNumber: 2,
    label: 'Rara',
    dropPercent: 27,
    atkBonusPct: 10,
    defBonusPct: 10,
    borderColor: '#b87352',
    frameBg: '#48576b',
    textBoxBg: '#394759',
    accentColor: '#d99573',
    glowColor: 'rgba(184, 115, 82, 0.42)',
    sealLabel: '2 Losangos',
  },
  super_rara: {
    id: 'super_rara',
    tierNumber: 3,
    label: 'Super Rara',
    dropPercent: 14,
    atkBonusPct: 20,
    defBonusPct: 18,
    borderColor: '#c9a653',
    frameBg: '#115e59',
    textBoxBg: '#134e4a',
    accentColor: '#2dd4bf',
    glowColor: 'rgba(45, 212, 191, 0.45)',
    sealLabel: '3 Gemas',
  },
  epica: {
    id: 'epica',
    tierNumber: 4,
    label: 'Épica',
    dropPercent: 8,
    atkBonusPct: 30,
    defBonusPct: 28,
    borderColor: '#a3823e',
    frameBg: '#1e2547',
    textBoxBg: '#161b36',
    accentColor: '#fbbf24',
    glowColor: 'rgba(163, 130, 62, 0.48)',
    sealLabel: 'Selo Hexagonal',
  },
  ultra_rara: {
    id: 'ultra_rara',
    tierNumber: 5,
    label: 'Ultra Rara',
    dropPercent: 4,
    atkBonusPct: 42,
    defBonusPct: 38,
    borderColor: '#e879f9',
    frameBg: '#1e1b4b',
    textBoxBg: '#17153b',
    accentColor: '#2dd4bf',
    glowColor: 'rgba(192, 132, 252, 0.6)',
    sealLabel: 'Selo Prismático',
  },
  lendaria: {
    id: 'lendaria',
    tierNumber: 6,
    label: 'Lendária',
    dropPercent: 2,
    atkBonusPct: 58,
    defBonusPct: 52,
    borderColor: '#f59e0b',
    frameBg: '#211811',
    textBoxBg: '#0f172a',
    accentColor: '#fbbf24',
    glowColor: 'rgba(245, 158, 11, 0.68)',
    sealLabel: 'Selo Solar',
  },
};

export interface CardPackTier {
  id: 'basico' | 'brilhante' | 'farol';
  name: string;
  costCentelhas: number;
  cardCount: number;
  guaranteedMinRarity: CardRarity | null;
  subtitle: string;
}

export const CARD_PACK_TIERS: readonly CardPackTier[] = [
  {
    id: 'basico',
    name: 'Pacote Básico',
    costCentelhas: 20,
    cardCount: 1,
    guaranteedMinRarity: null,
    subtitle: '1 cartinha · chances padrão',
  },
  {
    id: 'brilhante',
    name: 'Pacote Brilhante',
    costCentelhas: 55,
    cardCount: 3,
    guaranteedMinRarity: 'rara',
    subtitle: '3 cartinhas · 1 Rara+ garantida',
  },
  {
    id: 'farol',
    name: 'Pacote do Farol',
    costCentelhas: 110,
    cardCount: 5,
    guaranteedMinRarity: 'super_rara',
    subtitle: '5 cartinhas · 1 Super Rara+ garantida',
  },
];

export type CardArchetype = 'base' | 'vigia_farol' | 'horda';

const VIGIA_FAROL_IDS = new Set([
  'prismara',
  'potira',
  'lamparim',
  'bumbatu',
  'lunatito',
  'pactario',
]);

const HORDA_IDS = new Set([
  'tiquim-cap',
  'assovio-cap',
  'lajota-cap',
  'bordao',
  'escudeco',
  'rastreiro',
  'desatador',
  'berranteiro',
  'quebra_selo',
  'sussurio',
  'cascalho',
]);

export function getCardArchetype(characterId: string): CardArchetype {
  if (HORDA_IDS.has(characterId)) return 'horda';
  if (VIGIA_FAROL_IDS.has(characterId)) return 'vigia_farol';
  return 'base';
}

export interface CollectibleGuardianCard {
  cardId: string;
  characterId: string;
  name: string;
  faction: FactionGroup;
  elementLabel: string;
  roleLabel: string;
  effectText: string;
  range: number;
  rechargeSec: number;
  rarity: CardRarity;
  atk: number;
  def: number;
  obtainedAt: number;
  cardArchetype?: CardArchetype;
  pv?: number;
  abilityName?: string;
  attackName?: string;
  attackDamage?: number;
  isBoss?: boolean;
}

export const ARENA_CARDS_STORAGE_KEY = 'bibitopia_arena_cards_v1';

export function getCardCharacterPullPercent(
  rarity: CardRarity,
  rosterSize: number = CHARACTER_ROSTER.length,
): number {
  const safeSize = Math.max(1, rosterSize);
  const raw = CARD_RARITY_RATES[rarity].dropPercent / safeSize;
  return Math.round(raw * 100) / 100;
}

export function buildCollectibleCardForCharacter(
  def: CharacterDef,
  rarity: CardRarity,
  obtainedAt: number = Date.now(),
): CollectibleGuardianCard {
  const meta = CARD_RARITY_RATES[rarity];
  const baseAtk = Math.round((def.baseDamage ?? 24) * 40);
  const baseDef = Math.round(
    (220 + (def.bonusHp ?? 0) * 1.4 + (def.cost ?? 40) * 0.9) * 3.2,
  );
  const atk = Math.round(baseAtk * (1 + meta.atkBonusPct / 100));
  const defStat = Math.round(baseDef * (1 + meta.defBonusPct / 100));
  const rechargeSec = Number(
    (1 / Math.max(0.25, def.attackSpeed ?? 1)).toFixed(1),
  );
  const cardArchetype = getCardArchetype(def.id);
  const pv = Math.round(110 + (def.bonusHp ?? 0) * 1.6 + (def.cost ?? 40) * 0.9);
  const attackDamage = Math.round((def.baseDamage ?? 24) * 2.5);
  return {
    cardId: `${def.id}-${rarity}-${obtainedAt}-${Math.floor(Math.random() * 1000)}`,
    characterId: def.id,
    name: def.name,
    faction: def.faction,
    elementLabel: def.elementLabel ?? def.unitClass,
    roleLabel:
      cardArchetype === 'vigia_farol'
        ? `Vigia · ${def.unitClass}`
        : cardArchetype === 'horda'
          ? `Horda · ${def.unitClass}`
          : `Guardião · ${def.unitClass}`,
    effectText:
      def.specialDescription ??
      `Defende o Farol com energia de ${def.elementLabel ?? def.faction}.`,
    range: Number((def.range ?? 3).toFixed(1)),
    rechargeSec,
    rarity,
    atk,
    def: defStat,
    obtainedAt,
    cardArchetype,
    pv,
    abilityName: def.specialAttackName ?? def.basicAttackName ?? 'Habilidade',
    attackName: def.basicAttackName ?? 'Ataque Básico',
    attackDamage,
    isBoss: def.id === 'bordao',
  };
}

interface HordaCardTemplate {
  id: string;
  name: string;
  rarity: CardRarity;
  pv: number;
  atk: number;
  def: number;
  abilityName: string;
  attackName: string;
  attackDamage: number;
  effectText: string;
  isBoss?: boolean;
}

const HORDA_EXTRA_TEMPLATES: readonly HordaCardTemplate[] = [
  {
    id: 'bordao',
    name: 'Bordão CHEFE',
    rarity: 'lendaria',
    pv: 360,
    atk: 1920,
    def: 1450,
    abilityName: 'A Forma Desperta do Chefe',
    attackName: 'Abalo Sísmico',
    attackDamage: 160,
    effectText: 'Regra de Guardião Chefe: esmaga a trilha e empurra defensores.',
    isBoss: true,
  },
  {
    id: 'escudeco',
    name: 'Escudeco',
    rarity: 'super_rara',
    pv: 220,
    atk: 1050,
    def: 1620,
    abilityName: 'Carapaça Blindada',
    attackName: 'Investida de Escudo',
    attackDamage: 80,
    effectText: 'Bloqueia projéteis leves enquanto mantém o escudo erguido.',
  },
  {
    id: 'quebra_selo',
    name: 'Quebra-Selo',
    rarity: 'epica',
    pv: 210,
    atk: 1420,
    def: 1180,
    abilityName: 'Ruptura de Vigia',
    attackName: 'Golpe Rúnico',
    attackDamage: 120,
    effectText: 'Drena energia dos guardiões próximos ao selo corrompido.',
  },
  {
    id: 'rastreiro',
    name: 'Rastreiro',
    rarity: 'rara',
    pv: 150,
    atk: 1180,
    def: 890,
    abilityName: 'Faro da Horda',
    attackName: 'Salto Furtivo',
    attackDamage: 85,
    effectText: 'Avança rapidamente pelas curvas da trilha buscando brechas.',
  },
  {
    id: 'desatador',
    name: 'Desatador',
    rarity: 'super_rara',
    pv: 185,
    atk: 1240,
    def: 1100,
    abilityName: 'Imunidade a Controle',
    attackName: 'Pulso Dissipador',
    attackDamage: 95,
    effectText: 'Resiste a desaceleração e quebra raízes na trilha.',
  },
  {
    id: 'berranteiro',
    name: 'Berranteiro',
    rarity: 'rara',
    pv: 175,
    atk: 1120,
    def: 1040,
    abilityName: 'Chamado da Horda',
    attackName: 'Berrante Sônico',
    attackDamage: 90,
    effectText: 'Acelera aliados da Horda ao redor ao soar o berrante.',
  },
];

export function buildAllAlbumCards(): CollectibleGuardianCard[] {
  const rosterCards = CHARACTER_ROSTER.map((def, idx) => {
    const arch = getCardArchetype(def.id);
    const rarity: CardRarity =
      arch === 'vigia_farol'
        ? def.id === 'prismara' || def.id === 'potira'
          ? 'ultra_rara'
          : 'super_rara'
        : arch === 'horda'
          ? 'rara'
          : def.unitCategory === 'Heróis' || def.unitCategory === 'Elementares'
            ? 'epica'
            : 'comum';
    return buildCollectibleCardForCharacter(def, rarity, 1000 + idx);
  });

  const hordaCards: CollectibleGuardianCard[] = HORDA_EXTRA_TEMPLATES.map(
    (tpl, idx) => ({
      cardId: `album-${tpl.id}`,
      characterId: tpl.id,
      name: tpl.name,
      faction: 'Combate',
      elementLabel: tpl.isBoss ? 'Chefe' : 'Horda',
      roleLabel: tpl.isBoss ? 'Chefe Supremo' : 'Inimigo da Horda',
      effectText: tpl.effectText,
      range: 2.0,
      rechargeSec: 2.0,
      rarity: tpl.rarity,
      atk: tpl.atk,
      def: tpl.def,
      obtainedAt: 2000 + idx,
      cardArchetype: 'horda',
      pv: tpl.pv,
      abilityName: tpl.abilityName,
      attackName: tpl.attackName,
      attackDamage: tpl.attackDamage,
      isBoss: tpl.isBoss,
    }),
  );

  return [...rosterCards, ...hordaCards];
}

export function rollCollectibleCard(
  rng: () => number = Math.random,
  roster: readonly CharacterDef[] = CHARACTER_ROSTER,
  minRarity: CardRarity | null = null,
): CollectibleGuardianCard {
  const pool = roster.length > 0 ? roster : CHARACTER_ROSTER;
  const roll = Math.max(0, Math.min(0.999999, rng())) * 100;
  let rarity: CardRarity = 'comum';
  let cumulative = 0;
  for (const key of CARD_RARITY_ORDER) {
    cumulative += CARD_RARITY_RATES[key].dropPercent;
    if (roll < cumulative) {
      rarity = key;
      break;
    }
  }
  if (
    minRarity &&
    CARD_RARITY_RATES[rarity].tierNumber < CARD_RARITY_RATES[minRarity].tierNumber
  ) {
    rarity = minRarity;
  }
  const idx = Math.min(
    pool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length),
  );
  const picked = pool[idx] ?? pool[0];
  return buildCollectibleCardForCharacter(picked, rarity, Date.now());
}

export function openCardPack(
  packId: CardPackTier['id'],
  rng: () => number = Math.random,
): CollectibleGuardianCard[] {
  const tier =
    CARD_PACK_TIERS.find((t) => t.id === packId) ?? CARD_PACK_TIERS[0];
  const cards: CollectibleGuardianCard[] = [];
  for (let i = 0; i < tier.cardCount; i++) {
    const minRarity =
      i === 0 ? tier.guaranteedMinRarity : null;
    cards.push(rollCollectibleCard(rng, CHARACTER_ROSTER, minRarity));
  }
  return cards;
}

export function createStarterCardPack(): CollectibleGuardianCard[] {
  const now = Date.now();
  const starters = STARTER_CHARACTER_IDS.map((id) => getCharacterDef(id)).filter(
    (d): d is CharacterDef => Boolean(d),
  );
  const c0 = starters[0] ?? CHARACTER_ROSTER[0];
  const c1 = starters[1] ?? CHARACTER_ROSTER[1] ?? c0;
  const c2 = starters[2] ?? CHARACTER_ROSTER[2] ?? c0;
  return [
    buildCollectibleCardForCharacter(c0, 'rara', now - 3000),
    buildCollectibleCardForCharacter(c1, 'comum', now - 2000),
    buildCollectibleCardForCharacter(c2, 'comum', now - 1000),
  ];
}

export function loadCollectedCards(): CollectibleGuardianCard[] {
  if (typeof window === 'undefined') return createStarterCardPack();
  try {
    const raw = window.localStorage.getItem(ARENA_CARDS_STORAGE_KEY);
    if (!raw) {
      const starter = createStarterCardPack();
      window.localStorage.setItem(
        ARENA_CARDS_STORAGE_KEY,
        JSON.stringify(starter),
      );
      return starter;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as CollectibleGuardianCard[];
    }
  } catch {
    // ignore storage errors
  }
  return createStarterCardPack();
}

export function saveCollectedCards(
  cards: readonly CollectibleGuardianCard[],
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ARENA_CARDS_STORAGE_KEY, JSON.stringify(cards));
  } catch {
    // ignore storage errors
  }
}
