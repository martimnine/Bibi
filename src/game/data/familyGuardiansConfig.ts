import type { CharacterDef } from '../../types/game';

/**
 * 3 guardiões de linhagem/família em espaço normal (`Padrão`, time ativo de 6 espaços):
 * - Brotim (filho broto travesso de Cipoalho)
 * - Raizena (mãe matriarca de Cipoalho)
 * - Fagulha (irmã marcial ágil de Lamparim)
 */

export const BROTIM_DEF: CharacterDef = {
  id: 'brotim',
  name: 'Brotim',
  subtitle: 'Broto Estilingue',
  elementLabel: 'Planta',
  unitClass: 'Atirador',
  faction: 'Combate',
  archetype: 'sprout_slinger',
  cost: 85,
  baseDamage: 21,
  attackSpeed: 1.42,
  range: 2.92,
  rangePerStar: 0.14,
  maxEnergy: 4,
  basicAttackName: 'Semente Estilingue',
  specialAttackName: 'Semente Ricochete',
  specialDescription:
    'Lança uma semente viva que brota em mini-rede na trilha, retardando inimigos e enraizando cada alvo uma única vez.',
  specialPower: {
    kind: 'rede_viva',
    hazardRadius: 1.25,
    hazardDuration: 3.5,
    hazardDps: 14,
    hazardSlow: 0.4,
    hazardKind: 'spore',
    stunDuration: 1.0,
    stunType: 'root',
  },
  primaryColor: '#4ADE80',
  accentColor: '#166534',
  projectileColor: '#86EFAC',
  appliesSlow: 0.25,
  appliesPoisonDps: 6,
};

export const RAIZENA_DEF: CharacterDef = {
  id: 'raizena',
  name: 'Raizena',
  subtitle: 'Matriarca das Raízes',
  elementLabel: 'Planta',
  unitClass: 'Caçador de Pesados',
  faction: 'Fera',
  archetype: 'root_matriarch',
  cost: 115,
  baseDamage: 38,
  attackSpeed: 0.92,
  range: 2.28,
  rangePerStar: 0.08,
  maxEnergy: 4,
  basicAttackName: 'Raiz Esmagadora',
  specialAttackName: 'Abalo Matriarcal',
  specialDescription:
    'Golpe sísmico de raízes que atordoa o alvo por 1,8s e despedaça sua armadura por 4s.',
  specialPower: {
    kind: 'stun',
    stunDuration: 1.8,
    stunType: 'stun',
    armorStripDuration: 4.0,
  },
  primaryColor: '#15803D',
  accentColor: '#064E3B',
  projectileColor: '#4ADE80',
  appliesSlow: 0.3,
  armorShredBonus: 0.8,
};

export const FAGULHA_DEF: CharacterDef = {
  id: 'fagulha',
  name: 'Fagulha',
  subtitle: 'Alabarda Incandescente',
  elementLabel: 'Fogo',
  unitClass: 'Ataque em Área',
  faction: 'Combate',
  archetype: 'ember_polearm',
  cost: 105,
  baseDamage: 26,
  attackSpeed: 1.22,
  range: 2.48,
  rangePerStar: 0.12,
  maxEnergy: 4,
  basicAttackName: 'Golpe de Alabarda',
  specialAttackName: 'Arco Incandescente',
  specialDescription:
    'Varredura ígnea que marca o alvo por 5s; quando um inimigo marcado cai, espalha faíscas ardentes aos vizinhos.',
  specialPower: {
    kind: 'po_vagaluz',
    markDuration: 5.0,
    sparkRadius: 1.9,
    sparkDamageRatio: 0.7,
  },
  primaryColor: '#FB7185',
  accentColor: '#9F1239',
  projectileColor: '#FDA4AF',
  appliesPoisonDps: 12,
  splashRadius: 1.5,
};
