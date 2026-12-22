import type { CollectibleGuardianCard } from './onlineArenaConfig';
import {
  getStitchCardBackUrl,
  getStitchCardByIdOrName,
  type StitchCardDef,
} from './stitchCardsData';

export interface StitchPackRevealCard {
  id: string;
  name: string;
  role: string;
  badge: string;
  img: string;
  backImg: string;
  accent: string;
  hit?: boolean;
}

export interface StitchPackDef {
  id:
    | 'bosque'
    | 'farol'
    | 'horda'
    | 'dourado'
    | 'novos_guardioes'
    | 'defensores_farol'
    | 'elite_raras'
    | 'dourado_expansao';
  collection: 'classic' | 'expansion';
  name: string;
  sub: string;
  costCentelhas: number;
  oddsSummary: string;
  accent: string;
  img: string;
  pool: readonly StitchPackRevealCard[];
}

function makeReveal(
  id: string,
  roleOverride?: string,
  hit = false,
): StitchPackRevealCard {
  const card: StitchCardDef =
    getStitchCardByIdOrName(id) ?? {
      id,
      name: id,
      sub: 'Guardião',
      badge: 'BASE',
      accent: '#2de2e6',
      group: 'ally',
      collection: 'classic',
      rarityTier: 'base',
      img: `/assets/cards/stitch/${id}.png`,
    };
  return {
    id: card.id,
    name: card.name,
    role: roleOverride ?? card.sub,
    badge: card.badge,
    img: card.img,
    backImg: getStitchCardBackUrl(card.badge),
    accent: card.accent,
    hit,
  };
}

export const STITCH_PACKS: readonly StitchPackDef[] = [
  // ================= COLEÇÃO CLÁSSICA + PILOTO LAMPARIM =================
  {
    id: 'bosque',
    collection: 'classic',
    name: 'Pacote Base • Bosque',
    sub: 'Guardiões Naturais • 5 Cartas',
    costCentelhas: 20,
    oddsSummary: '◆ Base 68% · ★ Rara 22% · ◆◆◆◆ EX 8% · ♛ Coroa 2%',
    accent: '#49d17c',
    img: '/assets/packs/bosque.png',
    pool: [
      makeReveal('conchelo', 'Base • Água'),
      makeReveal('zunzal', 'Base • Elétrico'),
      makeReveal('birutim', 'Base • Vento'),
      makeReveal('melirio', 'Base • Pólen'),
      makeReveal('cipoalho', 'HIT! Guardião do Bosque', true),
    ],
  },
  {
    id: 'farol',
    collection: 'classic',
    name: 'Edição Elite • Farol',
    sub: 'Chama & Luz (Lamparim ★/EX) • 5 Cartas',
    costCentelhas: 55,
    oddsSummary: '◆ Base 45% · ★ Full Art 30% · ◆◆◆◆ EX 20% · ♛ Coroa 5%',
    accent: '#f4c95d',
    img: '/assets/packs/farol.png',
    pool: [
      makeReveal('nevoar', 'Base • Névoa'),
      makeReveal('quartzico', 'Base • Cristal'),
      makeReveal('lamparim_r3', 'Ilustração Rara ★'),
      makeReveal('potira', 'Farol • Flora'),
      makeReveal('lamparim_r2', 'HIT! Lamparim EX ◆◆◆◆', true),
    ],
  },
  {
    id: 'horda',
    collection: 'classic',
    name: 'Horda • Invasores',
    sub: 'Ameaça Sombria • 5 Cartas',
    costCentelhas: 80,
    oddsSummary: 'Invasor 55% · Blindado 25% · Elite 15% · Chefe 5%',
    accent: '#ef476f',
    img: '/assets/packs/horda.png',
    pool: [
      makeReveal('tiquim', 'Invasor • Enxame'),
      makeReveal('assovio', 'Invasor • Sombra'),
      makeReveal('escudeco', 'Invasor • Blindado'),
      makeReveal('quebra_selo', 'Elite • Ruptura'),
      makeReveal('bordao', 'HIT! Chefe da Horda', true),
    ],
  },
  {
    id: 'dourado',
    collection: 'classic',
    name: 'Pacote Dourado • Lendário',
    sub: 'God Pack (Lamparim ♛) • 5 Cartas',
    costCentelhas: 110,
    oddsSummary: 'Vigia/EX 45% · Farol ★ 30% · ♛ Coroa Dourada 25%',
    accent: '#2de2e6',
    img: '/assets/packs/dourado.png',
    pool: [
      makeReveal('bumbatu', 'Vigia • Terra'),
      makeReveal('lunalito', 'Vigia • Lunar'),
      makeReveal('pactario', 'Vigia • Arcano'),
      makeReveal('lamparim_r4', 'Lamparim ♛ Dourado'),
      makeReveal('penumbrim', 'GOD HIT! Vigia Sombrio', true),
    ],
  },

  // ================= EXPANSÃO NOVOS GUARDIÕES (24 CARTAS) =================
  {
    id: 'novos_guardioes',
    collection: 'expansion',
    name: 'Novos Guardiões • Expansão',
    sub: 'Bruce, Kiba & Ferro Duro • 5 Cartas',
    costCentelhas: 35,
    oddsSummary: '◆ Base 55% · ★ Full Art 27% · ◆◆◆◆ EX 15% · ♛ Coroa 3%',
    accent: '#49d17c',
    img: '/assets/packs/novos_guardioes.png',
    pool: [
      makeReveal('bruce_r1', 'Base • Sombra Ágil ◆'),
      makeReveal('kiba_r1', 'Base • Sentinela Leal ◆'),
      makeReveal('ferro_duro_r1', 'Base • Blindagem ◆'),
      makeReveal('bruce_r3', 'Ilustração Rara ★'),
      makeReveal('ferro_duro_r2', 'HIT! Aperto Hidráulico ◆◆◆◆', true),
    ],
  },
  {
    id: 'defensores_farol',
    collection: 'expansion',
    name: 'Defensores do Farol',
    sub: 'Arqueiro, Lastril & Vígor • 5 Cartas',
    costCentelhas: 45,
    oddsSummary: '◆ Base 50% · ★ Full Art 28% · ◆◆◆◆ EX 18% · ♛ Coroa 4%',
    accent: '#f4c95d',
    img: '/assets/packs/defensores_farol.png',
    pool: [
      makeReveal('arqueiro_r1', 'Base • Mira Precisa ◆'),
      makeReveal('lastril_r1', 'Base • Barreira ◆'),
      makeReveal('vigor_r1', 'Base • Visor Prismático ◆'),
      makeReveal('lastril_r3', 'Ilustração Rara ★'),
      makeReveal('vigor_r2', 'HIT! Construto Vivo ◆◆◆◆', true),
    ],
  },
  {
    id: 'elite_raras',
    collection: 'expansion',
    name: 'Edição Especial • Full Art & EX',
    sub: 'Artes Alternativas • 5 Cartas',
    costCentelhas: 75,
    oddsSummary: '★ Full Art 55% · ◆◆◆◆ EX 38% · ♛ Coroa Dourada 7%',
    accent: '#c084fc',
    img: '/assets/packs/farol.png',
    pool: [
      makeReveal('kiba_r3', 'Ilustração Rara ★'),
      makeReveal('ferro_duro_r3', 'Ilustração Rara ★'),
      makeReveal('arqueiro_r3', 'Ilustração Rara ★'),
      makeReveal('lastril_r2', 'Ultra Rara ◆◆◆◆'),
      makeReveal('arqueiro_r2', 'HIT! Chuva de Flechas ◆◆◆◆', true),
    ],
  },
  {
    id: 'dourado_expansao',
    collection: 'expansion',
    name: 'God Pack • Coroa Dourada',
    sub: 'Coleção Suprema ♛ • 5 Cartas',
    costCentelhas: 120,
    oddsSummary: '100% ♛ Coroa Dourada (Bruce, Kiba, Arqueiro, Lastril, Ferro Duro)',
    accent: '#2de2e6',
    img: '/assets/packs/dourado.png',
    pool: [
      makeReveal('bruce_r4', 'Soberano da Noite ♛'),
      makeReveal('kiba_r4', 'Bastião Dourado ♛'),
      makeReveal('arqueiro_r4', 'Vento Soberano ♛'),
      makeReveal('lastril_r4', 'Domo Eterno ♛'),
      makeReveal('ferro_duro_r4', 'GOD HIT! Fortaleza Suprema ♛', true),
    ],
  },
];

export function buildPulledRevealCards(
  pack: StitchPackDef,
  pulledFromInventory: CollectibleGuardianCard[],
): StitchPackRevealCard[] {
  if (pack.collection === 'expansion' || pulledFromInventory.length === 0) {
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
      badge: match.badge,
      img: match.img,
      backImg: getStitchCardBackUrl(match.badge),
      accent: match.accent,
      hit: isLast,
    };
  });
}
