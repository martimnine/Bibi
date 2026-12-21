import type {
  CharacterDef,
  SpecialPowerConfig,
  UnitCategory,
} from '../../types/game';

export const PRISMARA_ID = 'prismara';
export const PRISMARA_NAME = 'Prismara';
export const PRISMARA_SUBTITLE = 'Cartógrafa de Sigilos';
export const PRISMARA_CATEGORY: UnitCategory = 'Padrão';
export const PRISMARA_ROLE = 'Controle Tático · Médio Alcance';
export const PRISMARA_ELEMENT = 'Sigilo';
export const PRISMARA_CLASS = 'Suporte de Campo' as const;
export const PRISMARA_FACTION = 'Místico' as const;
export const PRISMARA_ARCHETYPE = 'sigil_cartographer' as const;

export const PRISMARA_COST = 105;
export const PRISMARA_BASE_DAMAGE = 34;
export const PRISMARA_ATTACK_SPEED = 0.92;
export const PRISMARA_RANGE = 3.31; // Único no elenco
export const PRISMARA_RANGE_PER_STAR = 0.16;
export const PRISMARA_MAX_ENERGY = 3;

export const PRISMARA_BASIC_ATTACK_NAME = 'Dardo de Sigilo';
export const PRISMARA_SPECIAL_ATTACK_NAME = 'Selo de Refração';
export const PRISMARA_SPECIAL_DESCRIPTION =
  'Projeta sigilo prismático na trilha que desacelera e confunde grupos médios.';

export const PRISMARA_PRIMARY_COLOR = '#125E68';
export const PRISMARA_ACCENT_COLOR = '#2DD4BF';
export const PRISMARA_PROJECTILE_COLOR = '#2DD4BF';

export const PRISMARA_SPECIAL_POWER: SpecialPowerConfig = {
  kind: 'selo_refracao',
  hazardRadius: 1.45,
  hazardDuration: 4.2,
  slowFactor: 0.56,
};

export const PRISMARA_DEF: CharacterDef = {
  id: PRISMARA_ID,
  name: PRISMARA_NAME,
  subtitle: PRISMARA_SUBTITLE,
  unitCategory: PRISMARA_CATEGORY,
  roleLabel: PRISMARA_ROLE,
  elementLabel: PRISMARA_ELEMENT,
  unitClass: PRISMARA_CLASS,
  faction: PRISMARA_FACTION,
  archetype: PRISMARA_ARCHETYPE,
  cost: PRISMARA_COST,
  baseDamage: PRISMARA_BASE_DAMAGE,
  attackSpeed: PRISMARA_ATTACK_SPEED,
  range: PRISMARA_RANGE,
  rangePerStar: PRISMARA_RANGE_PER_STAR,
  maxEnergy: PRISMARA_MAX_ENERGY,
  basicAttackName: PRISMARA_BASIC_ATTACK_NAME,
  specialAttackName: PRISMARA_SPECIAL_ATTACK_NAME,
  specialDescription: PRISMARA_SPECIAL_DESCRIPTION,
  specialPower: PRISMARA_SPECIAL_POWER,
  primaryColor: PRISMARA_PRIMARY_COLOR,
  accentColor: PRISMARA_ACCENT_COLOR,
  projectileColor: PRISMARA_PROJECTILE_COLOR,
};
