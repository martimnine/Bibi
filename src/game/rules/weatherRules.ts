import { STAGES } from '../data/stages';
import type {
  BiomeType,
  StageDef,
  StageId,
  StageWeatherKind,
} from '../../types/game';

export interface WeatherElementModifier {
  element: string;
  multiplier: number;
  pctLabel: string;
}

export interface WeatherTowerModifierInfo {
  weatherLabel: string;
  multiplier: number;
  pctText: string;
}

export interface WeatherDisplayInfo {
  weather: StageWeatherKind;
  name: string;
  shortName: string;
  description: string;
  boosted: WeatherElementModifier[];
  dampened: WeatherElementModifier[];
}

export const WEATHER_ELEMENT_MULTIPLIERS: Record<
  StageWeatherKind,
  Record<string, number>
> = {
  clear: {},
  rain: {
    Água: 1.18,
    Elétrico: 1.15,
    Planta: 1.1,
    Fogo: 0.82,
    Aço: 0.92,
  },
  snow: {
    Água: 1.15,
    Místico: 1.12,
    Aço: 1.08,
    Fogo: 0.85,
    Planta: 0.88,
  },
  sandstorm: {
    Fogo: 1.18,
    Aço: 1.15,
    Fera: 1.08,
    Água: 0.85,
    Planta: 0.9,
  },
  mist: {
    Místico: 1.15,
    Fera: 1.12,
    Elétrico: 1.08,
    Planta: 0.92,
    Fogo: 0.92,
  },
};

const WEATHER_LABELS: Record<
  StageWeatherKind,
  { name: string; shortName: string; description: string }
> = {
  clear: {
    name: 'Céu Limpo',
    shortName: 'Limpo',
    description: 'Clima estável sem bônus ou penalidades elementais.',
  },
  rain: {
    name: 'Chuva',
    shortName: 'Chuva',
    description: 'Fortalece Água, Elétrico e Planta; reduz Fogo e Aço.',
  },
  snow: {
    name: 'Neve',
    shortName: 'Neve',
    description: 'Fortalece Água, Místico e Aço; reduz Fogo e Planta.',
  },
  sandstorm: {
    name: 'Tempestade de Areia',
    shortName: 'Areia',
    description: 'Fortalece Fogo, Aço e Fera; reduz Água e Planta.',
  },
  mist: {
    name: 'Névoa',
    shortName: 'Névoa',
    description: 'Fortalece Místico, Fera e Elétrico; reduz Planta e Fogo.',
  },
};

const BIOME_WEATHER_MAP: Record<BiomeType, StageWeatherKind> = {
  coast: 'rain',
  forest: 'rain',
  snow: 'snow',
  arid: 'sandstorm',
  graveyard: 'mist',
  castle: 'mist',
  grassland: 'clear',
  town: 'clear',
};

export function getStageWeather(
  stageOrBiome: Pick<StageDef, 'biome'> | BiomeType | null | undefined,
): StageWeatherKind {
  if (!stageOrBiome) return 'clear';
  const biome =
    typeof stageOrBiome === 'string' ? stageOrBiome : stageOrBiome.biome;
  return BIOME_WEATHER_MAP[biome] ?? 'clear';
}

export function getWeatherElementMultiplier(
  weather: StageWeatherKind,
  elementLabel?: string,
): number {
  if (!elementLabel) return 1.0;
  return WEATHER_ELEMENT_MULTIPLIERS[weather]?.[elementLabel] ?? 1.0;
}

export function getWeatherInfo(weather: StageWeatherKind): WeatherDisplayInfo {
  const labels = WEATHER_LABELS[weather] ?? WEATHER_LABELS.clear;
  const multipliers = WEATHER_ELEMENT_MULTIPLIERS[weather] ?? {};
  const boosted: WeatherElementModifier[] = [];
  const dampened: WeatherElementModifier[] = [];

  for (const [element, multiplier] of Object.entries(multipliers)) {
    const deltaPct = Math.round((multiplier - 1) * 100);
    if (deltaPct > 0) {
      boosted.push({ element, multiplier, pctLabel: `+${deltaPct}%` });
    } else if (deltaPct < 0) {
      dampened.push({ element, multiplier, pctLabel: `${deltaPct}%` });
    }
  }

  return {
    weather,
    name: labels.name,
    shortName: labels.shortName,
    description: labels.description,
    boosted,
    dampened,
  };
}

export function getWeatherTowerModifierInfo(
  stageId?: StageId,
  elementLabel?: string,
): WeatherTowerModifierInfo | null {
  if (!stageId || !elementLabel) return null;
  const stage = STAGES[stageId];
  if (!stage) return null;
  const weather = getStageWeather(stage);
  const multiplier = getWeatherElementMultiplier(weather, elementLabel);
  if (multiplier === 1) return null;
  const deltaPct = Math.round((multiplier - 1) * 100);
  const pctText = deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`;
  const weatherLabel = WEATHER_LABELS[weather]?.name ?? WEATHER_LABELS.clear.name;
  return { weatherLabel, multiplier, pctText };
}
