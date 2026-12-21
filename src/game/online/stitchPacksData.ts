import type { CollectibleGuardianCard } from './onlineArenaConfig';
import { getStitchCardByIdOrName, type StitchCardDef } from './stitchCardsData';

export interface StitchPackRevealCard {
  id: string;
  name: string;
  role: string;
  img: string;
  accent: string;
  hit?: boolean;
}

export interface StitchPackDef {
  id: 'bosque' | 'farol' | 'horda' | 'dourado';
  name: string;
  sub: string;
  costCentelhas: number;
  guaranteedMinRarity: 'comum' | 'rara' | 'super_rara' | 'epica' | 'lendaria' | null;
  accent: string;
  img: string;
  pool: readonly StitchPackRevealCard[];
}

function cardAsset(id: string): StitchCardDef {
  return (
    getStitchCardByIdOrName(id) ?? {
      id,
      name: id,
      sub: 'Guardião',
      badge: 'BASE',
      accent: '#2de2e6',
      group: 'ally',
      img: `/assets/cards/stitch/${id}.png`,
    }
  );
}

export const STITCH_PACKS: readonly StitchPackDef[] = [
  {
    id: 'bosque',
    name: 'Pacote Base • Bosque',
    sub: 'Guardiões Naturais • 5 Cartas',
    costCentelhas: 20,
    guaranteedMinRarity: null,
    accent: '#49d17c',
    img: '/assets/packs/bosque.png',
    pool: [
      { id: 'conchelo', name: 'Conchelo', role: 'Base • Água', img: cardAsset('conchelo').img, accent: '#38bdf8' },
      { id: 'zunzal', name: 'Zunzal', role: 'Base • Elétrico', img: cardAsset('zunzal').img, accent: '#facc15' },
      { id: 'birutim', name: 'Birutim', role: 'Base • Vento', img: cardAsset('birutim').img, accent: '#5eead4' },
      { id: 'melirio', name: 'Melírio', role: 'Base • Pólen', img: cardAsset('melirio').img, accent: '#f472b6' },
      { id: 'cipoalho', name: 'Cipoalho', role: 'HIT! Guardião do Bosque', img: cardAsset('cipoalho').img, accent: '#49d17c', hit: true },
    ],
  },
  {
    id: 'farol',
    name: 'Edição Elite • Farol',
    sub: 'Chama & Luz • 5 Cartas',
    costCentelhas: 55,
    guaranteedMinRarity: 'rara',
    accent: '#f4c95d',
    img: '/assets/packs/farol.png',
    pool: [
      { id: 'nevoar', name: 'Nevoar', role: 'Base • Névoa', img: cardAsset('nevoar').img, accent: '#93c5fd' },
      { id: 'quartzico', name: 'Quártzico', role: 'Base • Cristal', img: cardAsset('quartzico').img, accent: '#67e8f9' },
      { id: 'prismara', name: 'Prismara', role: 'Farol • Prisma', img: cardAsset('prismara').img, accent: '#38bdf8' },
      { id: 'potira', name: 'Potira', role: 'Farol • Flora', img: cardAsset('potira').img, accent: '#4ade80' },
      { id: 'lamparim', name: 'Lamparim', role: 'HIT! Farol Supremo', img: cardAsset('lamparim').img, accent: '#f4a236', hit: true },
    ],
  },
  {
    id: 'horda',
    name: 'Horda • Invasores',
    sub: 'Ameaça Sombria • 5 Cartas',
    costCentelhas: 80,
    guaranteedMinRarity: 'super_rara',
    accent: '#ef476f',
    img: '/assets/packs/horda.png',
    pool: [
      { id: 'tiquim', name: 'Tiquim', role: 'Invasor • Enxame', img: cardAsset('tiquim').img, accent: '#a855f7' },
      { id: 'assovio', name: 'Assovio', role: 'Invasor • Sombra', img: cardAsset('assovio').img, accent: '#818cf8' },
      { id: 'escudeco', name: 'Escudeco', role: 'Invasor • Blindado', img: cardAsset('escudeco').img, accent: '#ef4444' },
      { id: 'quebra_selo', name: 'Quebra-Selo', role: 'Elite • Ruptura', img: cardAsset('quebra_selo').img, accent: '#fb7185' },
      { id: 'bordao', name: 'Bordão', role: 'HIT! Chefe da Horda', img: cardAsset('bordao').img, accent: '#ef476f', hit: true },
    ],
  },
  {
    id: 'dourado',
    name: 'Pacote Dourado • Lendário',
    sub: 'God Pack • 5 Cartas Raras',
    costCentelhas: 110,
    guaranteedMinRarity: 'epica',
    accent: '#2de2e6',
    img: '/assets/packs/dourado.png',
    pool: [
      { id: 'bumbatu', name: 'Bumbatu', role: 'Vigia • Terra', img: cardAsset('bumbatu').img, accent: '#34d399' },
      { id: 'lunalito', name: 'Lunalito', role: 'Vigia • Lunar', img: cardAsset('lunalito').img, accent: '#a78bfa' },
      { id: 'pactario', name: 'Pactário', role: 'Vigia • Arcano', img: cardAsset('pactario').img, accent: '#c084fc' },
      { id: 'lamparim', name: 'Lamparim', role: 'Farol • Fogo', img: cardAsset('lamparim').img, accent: '#f4a236' },
      { id: 'penumbrim', name: 'Penumbrim', role: 'GOD HIT! Vigia Sombrio', img: cardAsset('penumbrim').img, accent: '#2de2e6', hit: true },
    ],
  },
];

export function buildPulledRevealCards(
  pack: StitchPackDef,
  pulledFromInventory: CollectibleGuardianCard[],
): StitchPackRevealCard[] {
  if (pulledFromInventory.length === 0) {
    return [...pack.pool];
  }
  return pack.pool.map((slot, idx) => {
    const inv = pulledFromInventory[idx];
    if (!inv) return slot;
    const match = getStitchCardByIdOrName(inv.characterId) ?? getStitchCardByIdOrName(inv.name);
    if (!match) return slot;
    const isLast = idx === pack.pool.length - 1;
    return {
      id: match.id,
      name: match.name,
      role: isLast ? `HIT! ${match.sub}` : match.sub,
      img: match.img,
      accent: match.accent,
      hit: isLast,
    };
  });
}
