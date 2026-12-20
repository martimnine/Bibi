import React, { Suspense, lazy } from 'react';
import { Check, CopyPlus, Plus, Trash2 } from 'lucide-react';
import {
  FieldCoinIcon,
  FieldPromoteIcon,
  FieldStarIcon,
  FieldStudioModelIcon,
} from './icons/FieldNotebookIcons';
import {
  CLASS_META,
  FACTION_META,
  MAX_SPECIES_COPIES_IN_COLLECTION,
  PROMOTE_TIER2_COST,
  PROMOTE_TIER3_COST,
  UNIT_CATEGORY_META,
  isPetUnitCategory,
  isSpecialUnitCategory,
} from '../../game/constants';
import { CreatureImage, CreatureTypeBadge } from '../../game/creatureArt';
import {
  canAddUnitToPetTeam,
  canAddUnitToSpecialTeam,
  canAddUnitToTeam,
  canRecruitSpeciesCopy,
  computeEffectiveUnitStats,
  getCharacterDef,
  getEffectivePowerEvolution,
  getEffectiveSpecialPowerInfo,
  getUnitCategory,
  isUnitXpUpgradeReady,
} from '../../game/rules';
import type {
  GlbCustomAsset,
  OwnedUnit,
  PlacedTower,
  UnitCategory,
} from '../../types/game';

const RosterPreview3D = lazy(() =>
  import('../three/RosterPreview3D').then((m) => ({
    default: m.RosterPreview3D,
  })),
);

interface RosterUnitCardProps {
  unit: OwnedUnit;
  copyNumber: number;
  speciesTotalCount: number;
  isFirstCardForSpecies: boolean;
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  petTeamUnitIds?: string[];
  placedTowers: PlacedTower[];
  gold: number;
  hasCustomGlb: boolean;
  customGlb?: GlbCustomAsset;
  showStudio: boolean;
  activeForms?: Record<string, number>;
  cardIndex?: number;
  isDragging?: boolean;
  onDragStartUnit?: (instanceId: string, category: UnitCategory) => void;
  onDragEndUnit?: () => void;
  onToggleTeamMember: (instanceId: string) => void;
  onToggleSpecialTeamMember: (instanceId: string) => void;
  onTogglePetTeamMember?: (instanceId: string) => void;
  onReleaseUnit?: (instanceId: string) => void;
  onRecruitAllyCopy: (characterId: string) => void;
  onPromoteUnit: (instanceId: string) => void;
  onEvolveUnitByXp?: (instanceId: string) => void;
  onChoosePowerEvolution?: (instanceId: string, evolutionId: string) => void;
  onOpenUnitInStudio: (characterId: string) => void;
}

export const RosterUnitCard: React.FC<RosterUnitCardProps> = ({
  unit,
  copyNumber,
  speciesTotalCount,
  isFirstCardForSpecies,
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds,
  petTeamUnitIds = [],
  placedTowers,
  gold,
  hasCustomGlb,
  customGlb,
  showStudio,
  activeForms,
  cardIndex = 0,
  isDragging = false,
  onDragStartUnit,
  onDragEndUnit,
  onToggleTeamMember,
  onToggleSpecialTeamMember,
  onTogglePetTeamMember,
  onReleaseUnit,
  onRecruitAllyCopy,
  onPromoteUnit,
  onEvolveUnitByXp,
  onChoosePowerEvolution,
  onOpenUnitInStudio,
}) => {
  const def = getCharacterDef(unit.characterId);
  const category = getUnitCategory(def);
  const categoryMeta = UNIT_CATEGORY_META[category];
  const isSpecialCategory = isSpecialUnitCategory(category);
  const isPetCategory = isPetUnitCategory(category);
  const inNormalTeam = teamUnitIds.includes(unit.instanceId);
  const inSpecialTeam = specialTeamUnitIds.includes(unit.instanceId);
  const inPetTeam = petTeamUnitIds.includes(unit.instanceId);
  const inActiveTeam = inNormalTeam || inSpecialTeam || inPetTeam;
  const promoteCost =
    unit.starLevel === 1
      ? PROMOTE_TIER2_COST
      : unit.starLevel === 2
        ? PROMOTE_TIER3_COST
        : 0;
  const stats = computeEffectiveUnitStats(def, unit.starLevel, []);
  const teamEligibility = canAddUnitToTeam(
    ownedUnits,
    teamUnitIds,
    unit.instanceId,
    specialTeamUnitIds,
    petTeamUnitIds,
  );
  const specialEligibility = canAddUnitToSpecialTeam(
    ownedUnits,
    specialTeamUnitIds,
    teamUnitIds,
    unit.instanceId,
    petTeamUnitIds,
  );
  const petEligibility = canAddUnitToPetTeam(
    ownedUnits,
    petTeamUnitIds,
    teamUnitIds,
    specialTeamUnitIds,
    unit.instanceId,
  );
  const copyEligibility = canRecruitSpeciesCopy(ownedUnits, def.id);
  const isHero = category === 'Heróis';
  const specialInfo = getEffectiveSpecialPowerInfo(unit, def, activeForms);
  const effectivePowerEvolution = getEffectivePowerEvolution(def, activeForms);
  const xpUpgradeReady = isUnitXpUpgradeReady(unit);

  return (
    <article
      data-testid="roster-unit-inspector"
      draggable={!inActiveTeam}
      onDragStart={(e) => {
        if (inActiveTeam) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.setData('text/plain', unit.instanceId);
        e.dataTransfer.effectAllowed = 'move';
        onDragStartUnit?.(unit.instanceId, category);
      }}
      onDragEnd={() => {
        onDragEndUnit?.();
      }}
      className={`rounded-2xl border-2 border-[#B9A5E8]/50 bg-[#24163D] text-[#F3E9D2] p-3.5 flex flex-col gap-3 shadow-[0_6px_0_#1A0F2E] transition-transform ${
        !inActiveTeam ? 'lg:cursor-grab lg:active:cursor-grabbing' : ''
      } ${isDragging ? 'opacity-70 ring-2 ring-[#E8A317]' : ''}`}
    >
      {/* PKMN DATA style header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#5B3A92]/70 pb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-[#5B3A92] text-[#F3E9D2] font-mono text-[10px] font-extrabold uppercase tracking-wider shrink-0">
            Dados
          </span>
          <span
            className="inline-flex items-center gap-0.5 text-[#E8A317]"
            aria-label={`${unit.starLevel} estrelas`}
          >
            {Array.from({ length: 3 }).map((_, idx) => (
              <FieldStarIcon
                key={idx}
                className={`w-3.5 h-3.5 ${
                  idx < unit.starLevel ? 'opacity-100' : 'opacity-25'
                }`}
              />
            ))}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono-num text-[10px] text-[#B9A5E8] font-bold">
            {speciesTotalCount}/{MAX_SPECIES_COPIES_IN_COLLECTION} cópias
          </span>
          <span
            className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-md border ${
              inSpecialTeam
                ? 'bg-[#0F766E] text-[#FFFFFF] border-[#5EEAD4]/60'
                : inNormalTeam
                  ? 'bg-[#E8A317] text-[#30204E] border-[#F3E9D2]/60'
                  : 'bg-[#30204E] text-[#B9A5E8] border-[#5B3A92]'
            }`}
          >
            {inSpecialTeam ? 'ESPECIAL' : inNormalTeam ? 'ESCALADO' : 'BANCO'}
          </span>
        </div>
      </div>

      {/* Brawl-style Live 3D Stage + Identity */}
      <div className="flex flex-col gap-2.5">
        <div className="relative w-full h-44 sm:h-48 rounded-2xl bg-[radial-gradient(circle_at_50%_42%,rgba(185,165,232,0.34),rgba(48,32,78,0.96)_70%,#1A0F2E)] border-2 border-[#5B3A92] overflow-hidden">
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center">
                <CreatureImage
                  characterId={def.id}
                  name={def.name}
                  tipo="arte"
                  size={84}
                  fallbackColor={def.primaryColor}
                />
              </div>
            }
          >
            <RosterPreview3D
              archetype={def.archetype}
              primaryColor={def.primaryColor}
              accentColor={def.accentColor}
              starLevel={unit.starLevel}
              formLevel={activeForms?.[def.id] ?? 1}
              customGlb={customGlb}
              fallback={
                <div className="w-full h-full flex items-center justify-center">
                  <CreatureImage
                    characterId={def.id}
                    name={def.name}
                    tipo="arte"
                    size={84}
                    fallbackColor={def.primaryColor}
                  />
                </div>
              }
            />
          </Suspense>
          <span className="pointer-events-none absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#1A0F2E]/80 border border-[#5B3A92]/70 font-mono text-[9px] text-[#B9A5E8]">
            3D · Toque para animar
          </span>
          <span className="pointer-events-none absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-[#1A0F2E]/90 border border-[#5B3A92] font-mono-num text-xs font-bold text-[#E8A317] inline-flex items-center gap-1">
            <FieldCoinIcon className="w-3.5 h-3.5 shrink-0" />
            {def.cost}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="font-display text-lg font-extrabold text-[#F3E9D2] truncate leading-tight">
              {def.name}
              {speciesTotalCount > 1 ? ` #${copyNumber}` : ''}
            </h3>
            {isSpecialCategory && (
              <span
                className="px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold uppercase text-white"
                style={{ backgroundColor: categoryMeta.color }}
              >
                {categoryMeta.label}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <CreatureTypeBadge typeLabel={def.elementLabel} />
            {def.roleLabel && (
              <span
                className="text-[11px] font-bold truncate"
                style={{ color: isHero ? '#5EEAD4' : '#B9A5E8' }}
              >
                {def.roleLabel}
              </span>
            )}
          </div>

          <div className="text-[11px] font-bold flex items-center gap-1 flex-wrap text-[#F3E9D2]/90">
            <span style={{ color: CLASS_META[def.unitClass].color }}>
              {def.unitClass}
            </span>
            <span className="text-[#B9A5E8]">·</span>
            <span style={{ color: FACTION_META[def.faction].color }}>
              {def.faction}
            </span>
          </div>

          {unit.starLevel < 3 ? (
            <div className="font-mono-num text-[10px] text-[#B9A5E8] flex items-center gap-1.5 flex-wrap">
              <span>
                XP {unit.xp}/{unit.xpToNext}
              </span>
              {xpUpgradeReady && (
                <span className="px-1.5 py-0.5 rounded bg-[#E8A317] text-[#30204E] font-bold">
                  Evolução XP!
                </span>
              )}
            </div>
          ) : (
            <div className="font-mono text-[10px] text-[#E8A317] font-bold">
              Estrela Máxima (3★)
            </div>
          )}
        </div>
      </div>

      {/* ATK / CAD / ALC Chips */}
      <div className="grid grid-cols-3 gap-1.5 text-center">
        <div className="rounded-xl bg-[#30204E] border border-[#5B3A92] px-2 py-1.5">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#B9A5E8]">
            ATK
          </div>
          <div className="font-mono-num text-sm font-extrabold text-[#F3E9D2]">
            {stats.damage}
          </div>
        </div>
        <div className="rounded-xl bg-[#30204E] border border-[#5B3A92] px-2 py-1.5">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#B9A5E8]">
            CAD
          </div>
          <div className="font-mono-num text-sm font-extrabold text-[#F3E9D2]">
            {stats.attackSpeed}/s
          </div>
        </div>
        <div className="rounded-xl bg-[#30204E] border border-[#5B3A92] px-2 py-1.5">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#B9A5E8]">
            ALC
          </div>
          <div className="font-mono-num text-sm font-extrabold text-[#F3E9D2]">
            {stats.range}m
          </div>
        </div>
      </div>

      {/* Concise 1-line power summary */}
      <div className="rounded-xl bg-[#30204E]/80 border border-[#5B3A92]/70 px-2.5 py-2 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-1.5">
          <span className="font-bold text-[#E8A317] truncate">
            {specialInfo.specialAttackName}
          </span>
          {specialInfo.isEvolved && (
            <span className="px-1.5 py-0.5 rounded bg-[#E8A317] text-[#30204E] text-[9px] font-mono font-bold uppercase shrink-0">
              Evoluído
            </span>
          )}
        </div>
        <p className="text-[11px] text-[#F3E9D2]/85 leading-snug line-clamp-2">
          {specialInfo.specialDescription}
        </p>
        {def.passiveTrait && (
          <p className="text-[10.5px] text-[#B9A5E8] truncate">
            <strong className="text-[#F3E9D2]">Passiva:</strong>{' '}
            {def.passiveTrait.name} — {def.passiveTrait.description}
          </p>
        )}
      </div>

      {effectivePowerEvolution &&
        !specialInfo.isEvolved &&
        onChoosePowerEvolution && (
          <button
            type="button"
            onClick={() =>
              onChoosePowerEvolution(
                unit.instanceId,
                effectivePowerEvolution.id,
              )
            }
            className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] font-display font-bold text-xs flex items-center justify-center cursor-pointer border-2 border-[#F3E9D2]/60"
          >
            Evoluir Poder: {effectivePowerEvolution.name}
          </button>
        )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-1.5">
        {inActiveTeam ? (
          <button
            type="button"
            onClick={() =>
              inPetTeam
                ? onTogglePetTeamMember?.(unit.instanceId)
                : inSpecialTeam
                  ? onToggleSpecialTeamMember(unit.instanceId)
                  : onToggleTeamMember(unit.instanceId)
            }
            className="flex-1 min-h-[48px] px-3 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors border-2 border-[#F3E9D2]/60 bg-[#F3E9D2] text-[#30204E]"
          >
            <Check className="w-4 h-4 text-[#5B3A92]" />
            <span>
              {inPetTeam
                ? 'No Pet (Remover)'
                : inSpecialTeam
                  ? 'No Especial (Remover)'
                  : 'No Time (Remover)'}
            </span>
          </button>
        ) : isPetCategory ? (
          <button
            type="button"
            disabled={!(petTeamUnitIds.length >= 1 || petEligibility.allowed)}
            title={
              !(petTeamUnitIds.length >= 1 || petEligibility.allowed)
                ? petEligibility.reason
                : undefined
            }
            onClick={() => onTogglePetTeamMember?.(unit.instanceId)}
            className={`flex-1 min-h-[48px] px-3 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors border-2 ${
              petTeamUnitIds.length >= 1 || petEligibility.allowed
                ? 'bg-[#D97706] hover:bg-[#B45309] text-white border-[#FCD34D]/60'
                : 'bg-[#30204E] text-[#B9A5E8]/60 border-[#5B3A92] cursor-not-allowed'
            }`}
          >
            <FieldStarIcon className="w-3.5 h-3.5 shrink-0" />
            <span>
              {petTeamUnitIds.length >= 1
                ? 'Trocar Pet'
                : petEligibility.allowed
                  ? 'Equipar no Pet'
                  : 'Pet Cheio'}
            </span>
          </button>
        ) : isSpecialCategory ? (
          <button
            type="button"
            disabled={!specialEligibility.allowed}
            title={
              !specialEligibility.allowed
                ? specialEligibility.reason
                : undefined
            }
            onClick={() => onToggleSpecialTeamMember(unit.instanceId)}
            className={`flex-1 min-h-[48px] px-3 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors border-2 ${
              specialEligibility.allowed
                ? 'bg-[#0F766E] hover:bg-[#115E59] text-white border-[#5EEAD4]/60'
                : 'bg-[#30204E] text-[#B9A5E8]/60 border-[#5B3A92] cursor-not-allowed'
            }`}
          >
            <FieldStarIcon className="w-3.5 h-3.5 shrink-0" />
            <span>
              {specialEligibility.allowed
                ? 'Equipar no Especial'
                : 'Especial Cheio'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            disabled={!teamEligibility.allowed}
            title={
              !teamEligibility.allowed ? teamEligibility.reason : undefined
            }
            onClick={() => onToggleTeamMember(unit.instanceId)}
            className={`flex-1 min-h-[48px] px-3 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors border-2 ${
              !teamEligibility.allowed
                ? 'bg-[#30204E] text-[#B9A5E8]/60 border-[#5B3A92] cursor-not-allowed'
                : 'bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] border-[#F3E9D2]/60'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>
              {!teamEligibility.allowed ? 'Limite atingido' : 'Equipar'}
            </span>
          </button>
        )}

        {unit.starLevel < 3 &&
          (xpUpgradeReady && onEvolveUnitByXp ? (
            <button
              type="button"
              onClick={() => onEvolveUnitByXp(unit.instanceId)}
              className="min-h-[44px] px-3 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] text-xs font-display font-bold flex items-center gap-1 cursor-pointer border border-[#F3E9D2]/60"
            >
              <FieldPromoteIcon className="w-4 h-4" />
              <span>Evoluir {unit.starLevel + 1}★ (XP)</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={gold < promoteCost}
              onClick={() => onPromoteUnit(unit.instanceId)}
              className="min-h-[44px] px-3 rounded-xl bg-[#5B3A92] hover:bg-[#6D47AD] disabled:bg-[#30204E] disabled:text-[#B9A5E8]/40 text-[#F3E9D2] text-xs font-display font-bold flex items-center gap-1 cursor-pointer border border-[#B9A5E8]/50"
            >
              <FieldPromoteIcon className="w-4 h-4 text-[#E8A317]" />
              <span>Promover</span>
              <FieldCoinIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="font-mono-num">{promoteCost}</span>
            </button>
          ))}

        {isFirstCardForSpecies && !def.isCapturableArchetype && (
          <button
            type="button"
            disabled={!copyEligibility.allowed}
            onClick={() => onRecruitAllyCopy(def.id)}
            title={
              copyEligibility.allowed
                ? `Adicionar 2ª cópia de ${def.name} ao Banco (paga ${def.cost} Ouro ao posicionar)`
                : copyEligibility.reason
            }
            className="min-h-[44px] px-2.5 rounded-xl bg-[#30204E] hover:bg-[#5B3A92] disabled:opacity-45 text-[#F3E9D2] text-xs font-display font-bold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed border border-[#B9A5E8]/40"
          >
            <CopyPlus className="w-3.5 h-3.5 text-[#E8A317]" />
            <span>
              {copyEligibility.allowed
                ? `+ Cópia`
                : `${speciesTotalCount}/${MAX_SPECIES_COPIES_IN_COLLECTION}`}
            </span>
          </button>
        )}

        {(def.isCapturableArchetype || speciesTotalCount > 1) &&
          onReleaseUnit && (
            <button
              type="button"
              onClick={() => onReleaseUnit(unit.instanceId)}
              title={`Descartar ${def.name}`}
              className="min-h-[44px] px-2.5 rounded-xl bg-rose-950/70 hover:bg-rose-900/90 text-rose-200 text-xs font-display font-bold flex items-center gap-1 cursor-pointer border border-rose-500/50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>Descartar</span>
            </button>
          )}

        {showStudio && (
          <button
            type="button"
            onClick={() => onOpenUnitInStudio(def.id)}
            className="min-h-[44px] px-2.5 rounded-xl bg-[#30204E] hover:bg-[#5B3A92] border border-[#B9A5E8]/40 text-xs font-bold text-[#F3E9D2] flex items-center gap-1 cursor-pointer"
          >
            <FieldStudioModelIcon className="w-3.5 h-3.5 text-[#B9A5E8]" />
            <span>{hasCustomGlb ? '.GLB' : 'Estúdio .GLB'}</span>
          </button>
        )}
      </div>
    </article>
  );
};
