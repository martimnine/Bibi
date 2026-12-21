export type StitchCardGroup = 'ally' | 'enemy';

export interface StitchCardDef {
  id: string;
  name: string;
  sub: string;
  badge: string;
  accent: string;
  group: StitchCardGroup;
  img: string;
}

export const STITCH_CARDS: readonly StitchCardDef[] = [
  // 18 Guardiões & Heróis (Aliados)
  {
    id: 'penumbrim',
    name: 'Penumbrim',
    sub: 'Vigia • Sombrio',
    badge: 'VIGIA • PV 280',
    accent: '#2de2e6',
    group: 'ally',
    img: '/assets/cards/stitch/penumbrim.png',
  },
  {
    id: 'lamparim',
    name: 'Lamparim',
    sub: 'Farol • Fogo',
    badge: 'FAROL • PV 320',
    accent: '#f4a236',
    group: 'ally',
    img: '/assets/cards/stitch/lamparim.png',
  },
  {
    id: 'cipoalho',
    name: 'Cipoalho',
    sub: 'Base • Planta',
    badge: 'BASE • PV 110',
    accent: '#49d17c',
    group: 'ally',
    img: '/assets/cards/stitch/cipoalho.png',
  },
  {
    id: 'conchelo',
    name: 'Conchelo',
    sub: 'Base • Água',
    badge: 'BASE • PV 120',
    accent: '#38bdf8',
    group: 'ally',
    img: '/assets/cards/stitch/conchelo.png',
  },
  {
    id: 'zunzal',
    name: 'Zunzal',
    sub: 'Base • Elétrico',
    badge: 'BASE • PV 90',
    accent: '#facc15',
    group: 'ally',
    img: '/assets/cards/stitch/zunzal.png',
  },
  {
    id: 'bumbatu',
    name: 'Bumbatu',
    sub: 'Vigia • Terra',
    badge: 'VIGIA • PV 250',
    accent: '#34d399',
    group: 'ally',
    img: '/assets/cards/stitch/bumbatu.png',
  },
  {
    id: 'birutim',
    name: 'Birutim',
    sub: 'Base • Vento',
    badge: 'BASE • PV 100',
    accent: '#5eead4',
    group: 'ally',
    img: '/assets/cards/stitch/birutim.png',
  },
  {
    id: 'nevoar',
    name: 'Nevoar',
    sub: 'Base • Névoa',
    badge: 'BASE • PV 130',
    accent: '#93c5fd',
    group: 'ally',
    img: '/assets/cards/stitch/nevoar.png',
  },
  {
    id: 'cofrelo',
    name: 'Cofrelo',
    sub: 'Base • Metal',
    badge: 'BASE • PV 140',
    accent: '#fbbf24',
    group: 'ally',
    img: '/assets/cards/stitch/cofrelo.png',
  },
  {
    id: 'dobrim',
    name: 'Dobrim',
    sub: 'Base • Papel',
    badge: 'BASE • PV 100',
    accent: '#fb923c',
    group: 'ally',
    img: '/assets/cards/stitch/dobrim.png',
  },
  {
    id: 'lunalito',
    name: 'Lunalito',
    sub: 'Vigia • Lunar',
    badge: 'VIGIA • PV 260',
    accent: '#a78bfa',
    group: 'ally',
    img: '/assets/cards/stitch/lunalito.png',
  },
  {
    id: 'pactario',
    name: 'Pactário',
    sub: 'Vigia • Arcano',
    badge: 'VIGIA • PV 240',
    accent: '#c084fc',
    group: 'ally',
    img: '/assets/cards/stitch/pactario.png',
  },
  {
    id: 'quartzico',
    name: 'Quártzico',
    sub: 'Base • Cristal',
    badge: 'BASE • PV 150',
    accent: '#67e8f9',
    group: 'ally',
    img: '/assets/cards/stitch/quartzico.png',
  },
  {
    id: 'marulhinho',
    name: 'Marulhinho',
    sub: 'Base • Maré',
    badge: 'BASE • PV 110',
    accent: '#22d3ee',
    group: 'ally',
    img: '/assets/cards/stitch/marulhinho.png',
  },
  {
    id: 'melirio',
    name: 'Melírio',
    sub: 'Base • Pólen',
    badge: 'BASE • PV 100',
    accent: '#f472b6',
    group: 'ally',
    img: '/assets/cards/stitch/melirio.png',
  },
  {
    id: 'alquimista',
    name: 'Alquimista',
    sub: 'Base • Poção',
    badge: 'BASE • PV 120',
    accent: '#a855f7',
    group: 'ally',
    img: '/assets/cards/stitch/alquimista.png',
  },
  {
    id: 'prismara',
    name: 'Prismara',
    sub: 'Farol • Prisma',
    badge: 'FAROL • PV 290',
    accent: '#38bdf8',
    group: 'ally',
    img: '/assets/cards/stitch/prismara.png',
  },
  {
    id: 'potira',
    name: 'Potira',
    sub: 'Farol • Flora',
    badge: 'FAROL • PV 270',
    accent: '#4ade80',
    group: 'ally',
    img: '/assets/cards/stitch/potira.png',
  },

  // 9 Inimigos & Chefe
  {
    id: 'tiquim',
    name: 'Tiquim',
    sub: 'Invasor • Enxame',
    badge: 'INVASOR • PV 70',
    accent: '#a855f7',
    group: 'enemy',
    img: '/assets/cards/stitch/tiquim.png',
  },
  {
    id: 'assovio',
    name: 'Assovio',
    sub: 'Invasor • Sombra',
    badge: 'INVASOR • PV 90',
    accent: '#818cf8',
    group: 'enemy',
    img: '/assets/cards/stitch/assovio.png',
  },
  {
    id: 'lajota',
    name: 'Lajota',
    sub: 'Invasor • Rocha',
    badge: 'INVASOR • PV 170',
    accent: '#94a3b8',
    group: 'enemy',
    img: '/assets/cards/stitch/lajota.png',
  },
  {
    id: 'bordao',
    name: 'Bordão',
    sub: 'Chefe da Horda',
    badge: 'CHEFE • PV 340',
    accent: '#ef476f',
    group: 'enemy',
    img: '/assets/cards/stitch/bordao.png',
  },
  {
    id: 'berranteiro',
    name: 'Berranteiro',
    sub: 'Invasor • Arauto',
    badge: 'INVASOR • PV 110',
    accent: '#f97316',
    group: 'enemy',
    img: '/assets/cards/stitch/berranteiro.png',
  },
  {
    id: 'desatador',
    name: 'Desatador',
    sub: 'Invasor • Caos',
    badge: 'INVASOR • PV 100',
    accent: '#64748b',
    group: 'enemy',
    img: '/assets/cards/stitch/desatador.png',
  },
  {
    id: 'escudeco',
    name: 'Escudeco',
    sub: 'Invasor • Blindado',
    badge: 'INVASOR • PV 160',
    accent: '#ef4444',
    group: 'enemy',
    img: '/assets/cards/stitch/escudeco.png',
  },
  {
    id: 'quebra_selo',
    name: 'Quebra-Selo',
    sub: 'Elite • Ruptura',
    badge: 'ELITE • PV 280',
    accent: '#fb7185',
    group: 'enemy',
    img: '/assets/cards/stitch/quebra_selo.png',
  },
  {
    id: 'rastreiro',
    name: 'Rastreiro',
    sub: 'Invasor • Batedor',
    badge: 'INVASOR • PV 90',
    accent: '#84cc16',
    group: 'enemy',
    img: '/assets/cards/stitch/rastreiro.png',
  },
] as const;

function normalizeStitchKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-\s]+/g, '_');
}

export function getStitchCardByIdOrName(idOrName: string): StitchCardDef | undefined {
  const key = normalizeStitchKey(idOrName);
  return STITCH_CARDS.find(
    (c) => normalizeStitchKey(c.id) === key || normalizeStitchKey(c.name) === key,
  );
}
