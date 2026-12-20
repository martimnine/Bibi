import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  FieldCoinIcon,
  FieldStarIcon,
  FieldStudioModelIcon,
} from './icons/FieldNotebookIcons';
import {
  MAX_SPECIAL_TEAM_SLOTS,
  MAX_TEAM_SLOTS,
  UNIT_CATEGORY_META,
  isPetUnitCategory,
  isSpecialUnitCategory,
} from '../../game/constants';
import { CreatureImage } from '../../game/creatureArt';
import {
  canAddUnitToPetTeam,
  canAddUnitToSpecialTeam,
  canAddUnitToTeam,
  countSpeciesOwned,
  getCharacterDef,
  getUnitCategory,
} from '../../game/rules';
import type {
  FactionGroup,
  GlbCustomAsset,
  OwnedUnit,
  PlacedTower,
  UnitCategory,
  UnitClass,
} from '../../types/game';
import { RosterTeamSidebar } from './RosterTeamSidebar';
import { RosterUnitCard } from './RosterUnitCard';

interface RosterViewProps {
  gold: number;
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  petTeamUnitIds?: string[];
  placedTowers: PlacedTower[];
  customGlbs: Record<string, GlbCustomAsset>;
  activeForms?: Record<string, number>;
  rosterNotice?: string | null;
  showStudio?: boolean;
  onDismissNotice?: () => void;
  onToggleTeamMember: (instanceId: string) => void;
  onToggleSpecialTeamMember: (instanceId: string) => void;
  onTogglePetTeamMember?: (instanceId: string) => void;
  onReleaseUnit?: (instanceId: string) => void;
  onRecruitAllyCopy: (characterId: string) => void;
  onPromoteUnit: (instanceId: string) => void;
  onEvolveUnitByXp?: (instanceId: string) => void;
  onChoosePowerEvolution?: (instanceId: string, evolutionId: string) => void;
  onOpenUnitInStudio: (characterId: string) => void;
  onOpenStudio: () => void;
  onGoToPlay: () => void;
}

export const RosterView: React.FC<RosterViewProps> = ({
  gold,
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds,
  petTeamUnitIds = [],
  placedTowers,
  customGlbs,
  activeForms,
  rosterNotice,
  showStudio = false,
  onDismissNotice,
  onToggleTeamMember,
  onToggleSpecialTeamMember,
  onTogglePetTeamMember,
  onReleaseUnit,
  onRecruitAllyCopy,
  onPromoteUnit,
  onEvolveUnitByXp,
  onChoosePowerEvolution,
  onOpenUnitInStudio,
  onOpenStudio,
  onGoToPlay,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | UnitCategory>(
    'Todas',
  );
  const [classFilter, setClassFilter] = useState<'Todas' | UnitClass>('Todas');
  const [factionFilter, setFactionFilter] = useState<'Todas' | FactionGroup>(
    'Todas',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(
    () => teamUnitIds[0] ?? ownedUnits[0]?.instanceId ?? null,
  );
  const [draggingUnit, setDraggingUnit] = useState<{
    instanceId: string;
    category: UnitCategory;
  } | null>(null);

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ownedUnits.filter((u) => {
      const def = getCharacterDef(u.characterId);
      const category = getUnitCategory(def);
      if (categoryFilter !== 'Todas' && category !== categoryFilter) return false;
      if (classFilter !== 'Todas' && def.unitClass !== classFilter) return false;
      if (factionFilter !== 'Todas' && def.faction !== factionFilter)
        return false;
      if (q) {
        const matches =
          def.name.toLowerCase().includes(q) ||
          (def.elementLabel ?? '').toLowerCase().includes(q) ||
          (def.roleLabel ?? '').toLowerCase().includes(q) ||
          category.toLowerCase().includes(q) ||
          def.unitClass.toLowerCase().includes(q) ||
          def.faction.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [ownedUnits, categoryFilter, classFilter, factionFilter, searchQuery]);

  const activeFilterCount =
    (categoryFilter !== 'Todas' ? 1 : 0) +
    (classFilter !== 'Todas' ? 1 : 0) +
    (factionFilter !== 'Todas' ? 1 : 0);

  const selectedUnit = useMemo(() => {
    if (selectedUnitId) {
      const exact = ownedUnits.find((u) => u.instanceId === selectedUnitId);
      if (exact) return exact;
    }
    return filteredUnits[0] ?? ownedUnits[0] ?? null;
  }, [selectedUnitId, ownedUnits, filteredUnits]);

  const selectedUnitMeta = useMemo(() => {
    if (!selectedUnit) return null;
    const allOfSpecies = ownedUnits.filter(
      (u) => u.characterId === selectedUnit.characterId,
    );
    const copyNumber =
      allOfSpecies.findIndex((u) => u.instanceId === selectedUnit.instanceId) +
      1;
    const speciesTotalCount = countSpeciesOwned(
      ownedUnits,
      selectedUnit.characterId,
    );
    const isFirstCardForSpecies =
      allOfSpecies[0]?.instanceId === selectedUnit.instanceId;
    const cardIndex = Math.max(
      0,
      ownedUnits.findIndex((u) => u.instanceId === selectedUnit.instanceId),
    );
    return { copyNumber, speciesTotalCount, isFirstCardForSpecies, cardIndex };
  }, [selectedUnit, ownedUnits]);

  const categories: ('Todas' | UnitCategory)[] = [
    'Todas',
    'Padrão',
    'Elementares',
    'Heróis',
    'Pets',
  ];

  const classes: ('Todas' | UnitClass)[] = [
    'Todas',
    'Atirador',
    'Ataque em Área',
    'Suporte de Campo',
    'Caçador de Pesados',
  ];

  const factions: ('Todas' | FactionGroup)[] = [
    'Todas',
    'Fera',
    'Místico',
    'Combate',
    'Aço',
  ];

  return (
    <div className="fixed inset-0 z-35 overflow-y-auto overflow-x-hidden overscroll-contain custom-scroll bg-[#30204E] text-[#F3E9D2] btd-safe-screen">
      <div className="max-w-[1440px] mx-auto space-y-3 min-w-0 pb-6">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#5B3A92] pb-2.5 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onGoToPlay}
              className="min-h-[44px] px-3 rounded-xl bg-[#24163D] hover:bg-[#5B3A92] text-[#F3E9D2] border-2 border-[#B9A5E8]/50 font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Voltar</span>
            </button>

            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-extrabold text-[#F3E9D2] leading-tight truncate">
                Elenco e Equipe
              </h2>
              <p className="font-mono-num text-[11px] sm:text-xs text-[#B9A5E8] flex flex-wrap items-center gap-x-1.5">
                <span>
                  {teamUnitIds.length}/{MAX_TEAM_SLOTS} Time ·{' '}
                  {specialTeamUnitIds.length}/{MAX_SPECIAL_TEAM_SLOTS} Especiais ·
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-[#E8A317]">
                  <FieldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{gold} Ouro</span>
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {showStudio && (
              <button
                type="button"
                onClick={onOpenStudio}
                className="min-h-[44px] px-3 rounded-xl bg-[#24163D] hover:bg-[#5B3A92] text-[#F3E9D2] border border-[#B9A5E8]/50 font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <FieldStudioModelIcon className="w-4 h-4 text-[#E8A317]" />
                <span className="hidden sm:inline">Estúdio .GLB</span>
                <span className="sm:hidden">.GLB</span>
              </button>
            )}

            <div className="relative flex-1 sm:w-56 min-w-[140px]">
              <Search className="w-4 h-4 text-[#B9A5E8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar..."
                aria-label="Buscar criatura"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-[#24163D] border border-[#5B3A92] text-sm text-[#F3E9D2] placeholder:text-[#B9A5E8]/70 focus:outline-none focus:ring-2 focus:ring-[#E8A317]"
              />
            </div>

            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
              className={`lg:hidden min-h-[44px] px-3 rounded-xl border font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 ${
                filtersOpen || activeFilterCount > 0
                  ? 'bg-[#E8A317] text-[#30204E] border-[#F3E9D2]/60'
                  : 'bg-[#24163D] text-[#F3E9D2] border-[#5B3A92]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>Filtros</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#30204E] text-[#F3E9D2] font-mono-num text-[10px]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {rosterNotice && (
          <div
            role="status"
            className="rounded-xl border-2 border-[#E8A317] bg-[#24163D] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#F3E9D2]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-[#E8A317] shrink-0" />
              <span>{rosterNotice}</span>
            </div>
            {onDismissNotice && (
              <button
                type="button"
                onClick={onDismissNotice}
                aria-label="Fechar aviso"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#30204E] border border-[#5B3A92] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Compact Mobile-First Party Bar */}
        <RosterTeamSidebar
          ownedUnits={ownedUnits}
          teamUnitIds={teamUnitIds}
          specialTeamUnitIds={specialTeamUnitIds}
          petTeamUnitIds={petTeamUnitIds}
          placedTowers={placedTowers}
          draggingUnit={draggingUnit}
          selectedUnitId={selectedUnit?.instanceId ?? null}
          onSelectUnit={(id) => setSelectedUnitId(id)}
          onDragEndUnit={() => setDraggingUnit(null)}
          onToggleTeamMember={onToggleTeamMember}
          onToggleSpecialTeamMember={onToggleSpecialTeamMember}
          onTogglePetTeamMember={onTogglePetTeamMember}
        />

        {/* Collapsible Filters on Mobile, Inline on Desktop */}
        <div
          className={`${
            filtersOpen ? 'flex' : 'hidden lg:flex'
          } flex-col gap-2 bg-[#24163D] border border-[#5B3A92] rounded-2xl p-2.5`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B9A5E8] px-1 shrink-0">
              Categoria:
            </span>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border shrink-0 ${
                  categoryFilter === cat
                    ? cat === 'Heróis'
                      ? 'bg-[#0F766E] text-[#FFFFFF] border-[#5EEAD4]/60'
                      : cat === 'Pets'
                        ? 'bg-[#D97706] text-[#FFFFFF] border-[#FCD34D]/60'
                        : 'bg-[#E8A317] text-[#30204E] border-[#F3E9D2]/60'
                    : 'bg-[#30204E] text-[#F3E9D2] border-[#5B3A92] hover:border-[#B9A5E8]'
                }`}
              >
                {cat === 'Todas' ? 'Todas' : UNIT_CATEGORY_META[cat].label}
              </button>
            ))}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto overscroll-contain custom-scroll pb-0.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B9A5E8] px-1 shrink-0">
                Classes:
              </span>
              {classes.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setClassFilter(cls)}
                  className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border shrink-0 ${
                    classFilter === cls
                      ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#E8A317]'
                      : 'bg-[#30204E] text-[#F3E9D2]/85 border-[#5B3A92] hover:border-[#B9A5E8]'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto overscroll-contain custom-scroll pb-0.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B9A5E8] px-1 shrink-0">
                Facções:
              </span>
              {factions.map((fac) => (
                <button
                  key={fac}
                  type="button"
                  onClick={() => setFactionFilter(fac)}
                  className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border shrink-0 ${
                    factionFilter === fac
                      ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#E8A317]'
                      : 'bg-[#30204E] text-[#F3E9D2]/85 border-[#5B3A92] hover:border-[#B9A5E8]'
                  }`}
                >
                  {fac}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Main Split: Left Selected Creature Inspector + Right Pokémon PC Box Grid */}
        <div className="flex flex-col lg:flex-row gap-3.5 items-start">
          {/* Selected Creature Inspector */}
          {selectedUnit && selectedUnitMeta && (
            <div className="w-full lg:w-80 shrink-0 lg:sticky lg:top-2 space-y-1.5">
              <button
                type="button"
                onClick={() => setMobileInspectorOpen((prev) => !prev)}
                className="lg:hidden w-full min-h-[44px] px-3 rounded-xl bg-[#24163D] border border-[#5B3A92] flex items-center justify-between text-xs font-display font-bold text-[#F3E9D2] cursor-pointer"
              >
                <span>
                  Criatura Selecionada:{' '}
                  <strong className="text-[#E8A317]">
                    {getCharacterDef(selectedUnit.characterId).name}
                  </strong>
                </span>
                {mobileInspectorOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#B9A5E8]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#B9A5E8]" />
                )}
              </button>

              <div
                className={mobileInspectorOpen ? 'block' : 'hidden lg:block'}
              >
                <RosterUnitCard
                  unit={selectedUnit}
                  copyNumber={selectedUnitMeta.copyNumber}
                  speciesTotalCount={selectedUnitMeta.speciesTotalCount}
                  isFirstCardForSpecies={selectedUnitMeta.isFirstCardForSpecies}
                  ownedUnits={ownedUnits}
                  teamUnitIds={teamUnitIds}
                  specialTeamUnitIds={specialTeamUnitIds}
                  petTeamUnitIds={petTeamUnitIds}
                  placedTowers={placedTowers}
                  gold={gold}
                  hasCustomGlb={Boolean(customGlbs[selectedUnit.characterId])}
                  customGlb={customGlbs[selectedUnit.characterId]}
                  showStudio={showStudio}
                  activeForms={activeForms}
                  cardIndex={selectedUnitMeta.cardIndex}
                  isDragging={
                    draggingUnit?.instanceId === selectedUnit.instanceId
                  }
                  onDragStartUnit={(instanceId, category) =>
                    setDraggingUnit({ instanceId, category })
                  }
                  onDragEndUnit={() => setDraggingUnit(null)}
                  onToggleTeamMember={onToggleTeamMember}
                  onToggleSpecialTeamMember={onToggleSpecialTeamMember}
                  onTogglePetTeamMember={onTogglePetTeamMember}
                  onReleaseUnit={onReleaseUnit}
                  onRecruitAllyCopy={onRecruitAllyCopy}
                  onPromoteUnit={onPromoteUnit}
                  onEvolveUnitByXp={onEvolveUnitByXp}
                  onChoosePowerEvolution={onChoosePowerEvolution}
                  onOpenUnitInStudio={onOpenUnitInStudio}
                />
              </div>
            </div>
          )}

          {/* Pokémon PC Box Grid */}
          <section
            aria-label="Caixa de Criaturas"
            className="flex-1 min-w-0 w-full rounded-2xl border-2 border-[#5B3A92] bg-[#24163D] p-2.5 sm:p-3.5 shadow-[0_6px_0_#1A0F2E]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-[#5B3A92]/70">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#5B3A92] text-[#F3E9D2] font-mono text-[10px] font-extrabold uppercase tracking-wider">
                  Box Bibitopia
                </span>
                <span className="font-mono-num text-xs text-[#B9A5E8] font-bold">
                  {filteredUnits.length} criaturas
                </span>
              </div>
              {selectedUnit &&
              !teamUnitIds.includes(selectedUnit.instanceId) &&
              !specialTeamUnitIds.includes(selectedUnit.instanceId) &&
              !petTeamUnitIds.includes(selectedUnit.instanceId) ? (
                <span className="font-mono text-[10px] font-bold text-[#E8A317] flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E8A317] animate-pulse" />
                  Toque em um slot acima para equipar
                </span>
              ) : (
                <span className="font-mono text-[10px] text-[#B9A5E8]/80 hidden sm:inline">
                  Toque para selecionar · Toque no slot ou em Equipar
                </span>
              )}
            </div>

            {filteredUnits.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#B9A5E8] font-display">
                Nenhuma criatura encontrada com os filtros atuais.
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-6 gap-1.5 sm:gap-2">
                {filteredUnits.map((unit) => {
                  const def = getCharacterDef(unit.characterId);
                  const category = getUnitCategory(def);
                  const isSpecialCategory = isSpecialUnitCategory(category);
                  const isPetCategory = isPetUnitCategory(category);
                  const inNormalTeam = teamUnitIds.includes(unit.instanceId);
                  const inSpecialTeam = specialTeamUnitIds.includes(
                    unit.instanceId,
                  );
                  const inPetTeam = petTeamUnitIds.includes(unit.instanceId);
                  const inActiveTeam =
                    inNormalTeam || inSpecialTeam || inPetTeam;
                  const isSelected = selectedUnit?.instanceId === unit.instanceId;
                  const allOfSpecies = ownedUnits.filter(
                    (u) => u.characterId === unit.characterId,
                  );
                  const copyNumber =
                    allOfSpecies.length > 1
                      ? allOfSpecies.findIndex(
                          (u) => u.instanceId === unit.instanceId,
                        ) + 1
                      : 0;

                  const canQuickEquip = inActiveTeam
                    ? true
                    : isPetCategory
                      ? petTeamUnitIds.length >= 1 ||
                        canAddUnitToPetTeam(
                          ownedUnits,
                          petTeamUnitIds,
                          teamUnitIds,
                          specialTeamUnitIds,
                          unit.instanceId,
                        ).allowed
                      : isSpecialCategory
                        ? canAddUnitToSpecialTeam(
                            ownedUnits,
                            specialTeamUnitIds,
                            teamUnitIds,
                            unit.instanceId,
                            petTeamUnitIds,
                          ).allowed
                        : canAddUnitToTeam(
                            ownedUnits,
                            teamUnitIds,
                            unit.instanceId,
                            specialTeamUnitIds,
                            petTeamUnitIds,
                          ).allowed;

                  const handleQuickEquip = () => {
                    if (inPetTeam || isPetCategory) {
                      onTogglePetTeamMember?.(unit.instanceId);
                    } else if (inSpecialTeam || isSpecialCategory) {
                      onToggleSpecialTeamMember(unit.instanceId);
                    } else {
                      onToggleTeamMember(unit.instanceId);
                    }
                  };

                  return (
                    <div
                      key={unit.instanceId}
                      draggable={!inActiveTeam}
                      onDragStart={(e) => {
                        if (inActiveTeam) {
                          e.preventDefault();
                          return;
                        }
                        e.dataTransfer.setData('text/plain', unit.instanceId);
                        e.dataTransfer.effectAllowed = 'move';
                        setDraggingUnit({
                          instanceId: unit.instanceId,
                          category,
                        });
                      }}
                      onDragEnd={() => setDraggingUnit(null)}
                      className={`relative rounded-xl flex flex-col select-none transition-all ${
                        isSelected
                          ? 'bg-[#5B3A92]/65 ring-2 ring-[#E8A317] shadow-[0_0_12px_rgba(232,163,23,0.3)]'
                          : 'bg-[#30204E]/55 hover:bg-[#5B3A92]/40'
                      } ${
                        draggingUnit?.instanceId === unit.instanceId
                          ? 'opacity-50 scale-95'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUnitId(unit.instanceId);
                          setMobileInspectorOpen(true);
                        }}
                        className="relative w-full p-1.5 flex flex-col items-center justify-center min-h-[82px] cursor-pointer rounded-xl"
                      >
                        {/* Top-left star indicator */}
                        <span className="absolute top-1 left-1 font-mono-num text-[9px] font-bold text-[#E8A317] leading-none flex items-center gap-0.5">
                          {unit.starLevel}★
                        </span>

                        {/* Top-right team badge */}
                        {inActiveTeam && (
                          <span
                            className={`absolute top-1 right-1 w-4 h-4 rounded-full flex items-center justify-center ${
                              inPetTeam
                                ? 'bg-[#D97706] text-white'
                                : inSpecialTeam
                                  ? 'bg-[#0F766E] text-white'
                                  : 'bg-[#E8A317] text-[#30204E]'
                            }`}
                            aria-label={
                              inPetTeam
                                ? 'No espaço de Pet'
                                : inSpecialTeam
                                  ? 'No time especial'
                                  : 'No time ativo'
                            }
                          >
                            {inSpecialTeam || inPetTeam ? (
                              <FieldStarIcon className="w-2.5 h-2.5" />
                            ) : (
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            )}
                          </span>
                        )}

                        {/* Mini creature directly in Box */}
                        <div className="flex items-center justify-center mt-2">
                          <CreatureImage
                            characterId={def.id}
                            name={def.name}
                            tipo="arte"
                            size={48}
                            fallbackColor={def.primaryColor}
                          />
                        </div>

                        <span className="text-[11px] font-display font-bold text-[#F3E9D2] truncate max-w-full leading-tight mt-0.5">
                          {def.name}
                          {copyNumber > 0 ? ` #${copyNumber}` : ''}
                        </span>

                        <span className="font-mono-num text-[10px] text-[#E8A317] inline-flex items-center gap-0.5 leading-none mt-0.5">
                          <FieldCoinIcon className="w-2.5 h-2.5 shrink-0" />
                          {def.cost}
                        </span>
                      </button>

                      {isSelected && (
                        <button
                          type="button"
                          disabled={!canQuickEquip}
                          onClick={handleQuickEquip}
                          className={`mx-1 mb-1 min-h-[44px] px-1.5 rounded-lg font-display font-extrabold text-[10px] uppercase tracking-wide flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                            inActiveTeam
                              ? 'bg-[#F3E9D2] hover:bg-white text-[#30204E]'
                              : !canQuickEquip
                                ? 'bg-[#1A0F2E]/80 text-[#B9A5E8]/55 cursor-not-allowed'
                                : isPetCategory
                                  ? 'bg-[#D97706] hover:bg-[#B45309] text-white'
                                  : isSpecialCategory
                                    ? 'bg-[#0F766E] hover:bg-[#115E59] text-white'
                                    : 'bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E]'
                          }`}
                        >
                          {inActiveTeam
                            ? 'Remover'
                            : !canQuickEquip
                              ? 'Cheio'
                              : isPetCategory && petTeamUnitIds.length >= 1
                                ? 'Trocar'
                                : 'Equipar'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
