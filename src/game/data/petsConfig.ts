import type { CharacterDef, UnitCategory } from '../../types/game';

export const MAX_PET_TEAM_SLOTS = 1;

export const PET_UNIT_CATEGORIES: readonly UnitCategory[] = ['Pets'];

export function isPetUnitCategory(category: UnitCategory): boolean {
  return category === 'Pets';
}

export const BRUCE_DEF: CharacterDef = {
  id: 'bruce',
  name: 'Bruce',
  subtitle: 'Sombra Ágil',
  unitCategory: 'Pets',
  roleLabel: 'Atirador',
  elementLabel: 'Místico',
  unitClass: 'Atirador',
  faction: 'Fera',
  archetype: 'frajola_shadow',
  cost: 90,
  baseDamage: 24,
  attackSpeed: 1.45,
  range: 3.08,
  rangePerStar: 0.16,
  maxEnergy: 3,
  basicAttackName: 'Golpe de Garra',
  specialAttackName: 'Salto Furtivo',
  specialDescription:
    'Salta das sombras sobre o alvo, atordoando-o por 1,8s com impacto em área.',
  specialPower: {
    kind: 'stun',
    stunDuration: 1.8,
    stunType: 'stun',
  },
  passiveTrait: {
    kind: 'olhar_noturno',
    name: 'Olhar Noturno',
    description:
      'Olhos atentos na escuridão amplificam a precisão e o impacto crítico a cada 3º golpe.',
    cooldownSeconds: 0,
  },
  primaryColor: '#23202A',
  accentColor: '#F3E9D2',
  projectileColor: '#C084FC',
  splashRadius: 1.15,
};

export const KIBA_DEF: CharacterDef = {
  id: 'kiba',
  name: 'Kiba',
  subtitle: 'Sentinela Leal',
  unitCategory: 'Pets',
  roleLabel: 'Suporte de Campo',
  elementLabel: 'Combate',
  unitClass: 'Suporte de Campo',
  faction: 'Fera',
  archetype: 'schnauzer_sentinel',
  cost: 95,
  baseDamage: 20,
  attackSpeed: 1.18,
  range: 2.62,
  rangePerStar: 0.13,
  maxEnergy: 3,
  basicAttackName: 'Mordida Rápida',
  specialAttackName: 'Latido Sísmico',
  specialDescription:
    'Onda sonora que empurra o alvo e inimigos próximos para trás na trilha.',
  specialPower: {
    kind: 'knockback',
    knockbackAmount: 0.065,
  },
  passiveTrait: {
    kind: 'faro_de_guarda',
    name: 'Faro de Guarda',
    description:
      'Mantém a guarda alerta e fortalece aliados no alcance com +18% de dano e cadência.',
    passiveRange: 2.62,
    cooldownSeconds: 0,
  },
  primaryColor: '#8B929A',
  accentColor: '#4B5563',
  projectileColor: '#F43F5E',
  supportAuraBuff: 0.18,
};
