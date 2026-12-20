import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  MAX_PET_TEAM_SLOTS,
  MAX_SPECIAL_TEAM_SLOTS,
  MAX_TEAM_SLOTS,
  isPetUnitCategory,
  isSpecialUnitCategory,
} from '../../game/constants';
import { CreatureImage } from '../../game/creatureArt';
import {
  canAddUnitToPetTeam,
  canAddUnitToSpecialTeam,
  canAddUnitToTeam,
  getCharacterDef,
  getUnitCategory,
} from '../../game/rules';
import type { OwnedUnit, PlacedTower, UnitCategory } from '../../types/game';
import { FieldCoinIcon, FieldStarIcon } from './icons/FieldNotebookIcons';

interface RosterTeamSidebarProps {
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  petTeamUnitIds?: string[];
  placedTowers: PlacedTower[];
  draggingUnit?: { instanceId: string; category: UnitCategory } | null;
  selectedUnitId?: string | null;
  onSelectUnit?: (instanceId: string) => void;
  onDragEndUnit?: () => void;
  onToggleTeamMember: (instanceId: string) => void;
  onToggleSpecialTeamMember: (instanceId: string) => void;
  onTogglePetTeamMember?: (instanceId: string) => void;
}

export const RosterTeamSidebar: React.FC<RosterTeamSidebarProps> = ({
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds,
  petTeamUnitIds = [],
  placedTowers,
  draggingUnit = null,
  selectedUnitId = null,
  onSelectUnit,
  onDragEndUnit,
  onToggleTeamMember,
  onToggleSpecialTeamMember,
  onTogglePetTeamMember,
}) => {
  const [dragOverZone, setDragOverZone] = useState<
    'normal' | 'special' | 'pet' | null
  >(null);
  const combinedActiveIds = [
    ...teamUnitIds,
    ...specialTeamUnitIds,
    ...petTeamUnitIds,
  ];

  const selectedUnit = selectedUnitId
    ? ownedUnits.find((u) => u.instanceId === selectedUnitId) ?? null
    : null;
  const selectedDef = selectedUnit
    ? getCharacterDef(selectedUnit.characterId)
    : null;
  const selectedCategory = selectedDef
    ? getUnitCategory(selectedDef)
    : null;
  const selectedInTeam = Boolean(
    selectedUnit && combinedActiveIds.includes(selectedUnit.instanceId),
  );
  const selectedIsSpecial = Boolean(
    selectedCategory && isSpecialUnitCategory(selectedCategory),
  );
  const selectedIsPet = Boolean(
    selectedCategory && isPetUnitCategory(selectedCategory),
  );

  const normalAcceptsTap = Boolean(
    selectedUnit &&
      !selectedInTeam &&
      !selectedIsSpecial &&
      !selectedIsPet &&
      canAddUnitToTeam(
        ownedUnits,
        teamUnitIds,
        selectedUnit.instanceId,
        specialTeamUnitIds,
        petTeamUnitIds,
      ).allowed,
  );
  const specialAcceptsTap = Boolean(
    selectedUnit &&
      !selectedInTeam &&
      selectedIsSpecial &&
      canAddUnitToSpecialTeam(
        ownedUnits,
        specialTeamUnitIds,
        teamUnitIds,
        selectedUnit.instanceId,
        petTeamUnitIds,
      ).allowed,
  );
  const petAcceptsTap = Boolean(
    selectedUnit &&
      !selectedInTeam &&
      selectedIsPet &&
      (petTeamUnitIds.length >= 1 ||
        canAddUnitToPetTeam(
          ownedUnits,
          petTeamUnitIds,
          teamUnitIds,
          specialTeamUnitIds,
          selectedUnit.instanceId,
        ).allowed),
  );
  const anyAcceptsTap = normalAcceptsTap || specialAcceptsTap || petAcceptsTap;

  const handleTapEquipZone = (zone: 'normal' | 'special' | 'pet') => {
    if (!selectedUnit || selectedInTeam) return;
    if (zone === 'normal' && normalAcceptsTap) {
      onToggleTeamMember(selectedUnit.instanceId);
    } else if (zone === 'special' && specialAcceptsTap) {
      onToggleSpecialTeamMember(selectedUnit.instanceId);
    } else if (zone === 'pet' && petAcceptsTap) {
      onTogglePetTeamMember?.(selectedUnit.instanceId);
    }
  };

  const canDropInZone = (zone: 'normal' | 'special' | 'pet'): boolean => {
    if (!draggingUnit) return true;
    const isSpecial = isSpecialUnitCategory(draggingUnit.category);
    const isPet = isPetUnitCategory(draggingUnit.category);
    if (zone === 'normal') {
      return (
        !isSpecial &&
        !isPet &&
        canAddUnitToTeam(
          ownedUnits,
          teamUnitIds,
          draggingUnit.instanceId,
          specialTeamUnitIds,
          petTeamUnitIds,
        ).allowed
      );
    }
    if (zone === 'special') {
      return (
        isSpecial &&
        canAddUnitToSpecialTeam(
          ownedUnits,
          specialTeamUnitIds,
          teamUnitIds,
          draggingUnit.instanceId,
          petTeamUnitIds,
        ).allowed
      );
    }
    return (
      isPet &&
      !petTeamUnitIds.includes(draggingUnit.instanceId)
    );
  };

  const normalAcceptsDrag = Boolean(draggingUnit) && canDropInZone('normal');
  const specialAcceptsDrag = Boolean(draggingUnit) && canDropInZone('special');
  const petAcceptsDrag = Boolean(draggingUnit) && canDropInZone('pet');

  const handleDragOverZone = (
    e: React.DragEvent<HTMLDivElement>,
    zone: 'normal' | 'special' | 'pet',
  ) => {
    if (!canDropInZone(zone)) {
      e.dataTransfer.dropEffect = 'none';
      return;
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverZone !== zone) {
      setDragOverZone(zone);
    }
  };

  const handleDragLeaveZone = (
    e: React.DragEvent<HTMLDivElement>,
    zone: 'normal' | 'special' | 'pet',
  ) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDragOverZone((prev) => (prev === zone ? null : prev));
    }
  };

  const handleDropZone = (
    e: React.DragEvent<HTMLDivElement>,
    zone: 'normal' | 'special' | 'pet',
  ) => {
    e.preventDefault();
    setDragOverZone(null);
    const rawId =
      e.dataTransfer.getData('text/plain') || draggingUnit?.instanceId;
    onDragEndUnit?.();
    if (!rawId) return;

    const unit = ownedUnits.find((u) => u.instanceId === rawId);
    if (!unit) return;

    const def = getCharacterDef(unit.characterId);
    const category = getUnitCategory(def);
    const isSpecial = isSpecialUnitCategory(category);
    const isPet = isPetUnitCategory(category);

    if (zone === 'normal') {
      if (isSpecial || isPet || teamUnitIds.includes(unit.instanceId)) return;
      if (
        !canAddUnitToTeam(
          ownedUnits,
          teamUnitIds,
          unit.instanceId,
          specialTeamUnitIds,
          petTeamUnitIds,
        ).allowed
      ) {
        return;
      }
      onToggleTeamMember(unit.instanceId);
      return;
    }

    if (zone === 'special') {
      if (!isSpecial || specialTeamUnitIds.includes(unit.instanceId)) return;
      if (
        !canAddUnitToSpecialTeam(
          ownedUnits,
          specialTeamUnitIds,
          teamUnitIds,
          unit.instanceId,
          petTeamUnitIds,
        ).allowed
      ) {
        return;
      }
      onToggleSpecialTeamMember(unit.instanceId);
      return;
    }

    if (!isPet || petTeamUnitIds.includes(unit.instanceId)) return;
    onTogglePetTeamMember?.(unit.instanceId);
  };

  const renderPartySlot = (
    unit: OwnedUnit,
    slotKind: 'normal' | 'special' | 'pet',
    slotIdx: number,
  ) => {
    const def = getCharacterDef(unit.characterId);
    const isPlaced = placedTowers.some(
      (t) => t.unitInstanceId === unit.instanceId,
    );
    const isSelected = selectedUnitId === unit.instanceId;
    const speciesActiveIds = combinedActiveIds.filter(
      (tid) =>
        ownedUnits.find((ou) => ou.instanceId === tid)?.characterId ===
        unit.characterId,
    );
    const copyTag =
      speciesActiveIds.length > 1
        ? `#${speciesActiveIds.indexOf(unit.instanceId) + 1}`
        : '';

    return (
      <button
        key={unit.instanceId}
        type="button"
        onClick={() => {
          onSelectUnit?.(unit.instanceId);
          if (slotKind === 'pet') {
            onTogglePetTeamMember?.(unit.instanceId);
          } else if (slotKind === 'special') {
            onToggleSpecialTeamMember(unit.instanceId);
          } else {
            onToggleTeamMember(unit.instanceId);
          }
        }}
        title={`Toque para remover ${def.name} da equipe`}
        aria-label={`Remover ${def.name} da equipe`}
        className={`relative group min-w-[74px] sm:min-w-0 shrink-0 snap-start min-h-[54px] sm:min-h-[58px] rounded-xl px-1.5 py-1 flex flex-col items-center justify-center transition-all cursor-pointer ${
          slotKind === 'pet'
            ? 'bg-[#D97706]/25 border border-[#FCD34D]/65 hover:bg-[#D97706]/40'
            : slotKind === 'special'
              ? 'bg-[#0F766E]/25 border border-[#5EEAD4]/55 hover:bg-[#0F766E]/40'
              : 'bg-[#30204E] border border-[#B9A5E8]/45 hover:bg-[#5B3A92]/70'
        } ${isSelected ? 'ring-2 ring-[#E8A317]' : ''}`}
      >
        {/* Star or Remove indicator */}
        <span className="absolute top-0.5 left-1 font-mono-num text-[9px] font-bold text-[#E8A317] flex items-center gap-0.5">
          {unit.starLevel}
          <FieldStarIcon className="w-2.5 h-2.5" />
        </span>

        <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#1A0F2E]/80 text-[#F3E9D2]/80 group-hover:text-[#E8A317] flex items-center justify-center">
          <X className="w-2.5 h-2.5" />
        </span>

        <div
          className={
            isPlaced
              ? 'flex items-center justify-center mt-1'
              : 'flex items-center justify-center mt-1'
          }
          style={
            isPlaced
              ? undefined
              : { animationDelay: `${(slotIdx % 6) * 140}ms` }
          }
        >
          <CreatureImage
            characterId={def.id}
            name={def.name}
            tipo="icone"
            size={30}
            fallbackColor={def.primaryColor}
            grayscale={isPlaced}
          />
        </div>

        <span className="text-[10px] font-display font-bold text-[#F3E9D2] truncate max-w-full leading-tight mt-0.5">
          {def.name}
          {copyTag}
        </span>

        <span className="font-mono-num text-[9px] text-[#E8A317] inline-flex items-center gap-0.5 leading-none">
          <FieldCoinIcon className="w-2.5 h-2.5 shrink-0" />
          {def.cost}
        </span>
      </button>
    );
  };

  return (
    <aside
      aria-label="Time ativo"
      data-testid="roster-team-sidebar"
      className="sticky top-0 z-20 rounded-2xl border-2 border-[#5B3A92] bg-[#24163D]/95 backdrop-blur-sm px-2.5 sm:px-3 py-2 sm:py-2.5 shadow-[0_6px_18px_rgba(16,8,30,0.7)]"
    >
      {anyAcceptsTap && selectedDef && (
        <div
          role="status"
          className="mb-2 px-2.5 py-1 rounded-xl bg-[#30204E] border border-[#E8A317]/70 flex items-center justify-between gap-2 text-[11px] font-display font-bold text-[#F3E9D2]"
        >
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E8A317] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E8A317]" />
            </span>
            <span className="truncate">
              Toque em um slot destacado para equipar{' '}
              <strong className="text-[#E8A317]">{selectedDef.name}</strong>
            </span>
          </span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-2.5">
        {/* Equipe Ativa (6) */}
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[11px] sm:text-xs font-extrabold text-[#F3E9D2] uppercase tracking-wide">
              Equipe Ativa
            </span>
            <span className="font-mono-num text-[11px] font-bold text-[#E8A317]">
              {teamUnitIds.length}/{MAX_TEAM_SLOTS}
            </span>
          </div>

          <div
            onDragOver={(e) => handleDragOverZone(e, 'normal')}
            onDragEnter={(e) => handleDragOverZone(e, 'normal')}
            onDragLeave={(e) => handleDragLeaveZone(e, 'normal')}
            onDrop={(e) => handleDropZone(e, 'normal')}
            className={`flex overflow-x-auto snap-x snap-mandatory custom-scroll gap-1.5 sm:grid sm:grid-cols-6 rounded-xl transition-all ${
              dragOverZone === 'normal'
                ? 'ring-2 ring-[#E8A317] bg-[#5B3A92]/40 p-1 -m-1'
                : normalAcceptsDrag || normalAcceptsTap
                  ? 'ring-2 ring-dashed ring-[#E8A317]/75 p-1 -m-1'
                  : ''
            }`}
          >
            {Array.from({ length: MAX_TEAM_SLOTS }).map((_, idx) => {
              const id = teamUnitIds[idx];
              const unit = ownedUnits.find((u) => u.instanceId === id);
              if (!unit) {
                if (normalAcceptsTap && selectedDef) {
                  return (
                    <button
                      key={`normal-empty-${idx}`}
                      type="button"
                      onClick={() => handleTapEquipZone('normal')}
                      aria-label={`Equipar ${selectedDef.name} no slot ${idx + 1}`}
                      title={`Toque para equipar ${selectedDef.name}`}
                      className="min-w-[74px] sm:min-w-0 shrink-0 snap-start min-h-[54px] sm:min-h-[58px] rounded-xl border-2 border-dashed border-[#E8A317] bg-[#E8A317]/20 hover:bg-[#E8A317]/35 text-[#F3E9D2] font-mono text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer animate-pulse transition-colors"
                    >
                      <span className="text-xs leading-none text-[#E8A317]">+</span>
                      <span>{idx + 1}</span>
                    </button>
                  );
                }
                return (
                  <div
                    key={`normal-empty-${idx}`}
                    className={`min-w-[74px] sm:min-w-0 shrink-0 snap-start min-h-[54px] sm:min-h-[58px] rounded-xl border border-dashed flex items-center justify-center font-mono text-[10px] transition-colors ${
                      dragOverZone === 'normal'
                        ? 'border-[#E8A317] bg-[#E8A317]/20 text-[#F3E9D2] font-bold'
                        : normalAcceptsDrag
                          ? 'border-[#E8A317]/60 bg-[#30204E]/80 text-[#F3E9D2]'
                          : 'border-[#5B3A92]/70 bg-[#1A0F2E]/50 text-[#B9A5E8]/55'
                    }`}
                  >
                    {idx + 1}
                  </div>
                );
              }
              return renderPartySlot(unit, 'normal', idx);
            })}
          </div>
        </div>

        {/* Divider on desktop */}
        <div className="hidden lg:block w-px h-14 bg-[#5B3A92]/60 shrink-0" />

        {/* Especiais (3) + Pet (1) side-by-side on mobile */}
        <div className="grid grid-cols-[3fr_1fr] lg:flex lg:items-center gap-2 lg:gap-2.5 shrink-0">
          {/* Especiais (3) */}
          <div className="lg:w-[240px] shrink-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[11px] sm:text-xs font-extrabold text-[#5EEAD4] uppercase tracking-wide">
                Especiais
              </span>
              <span className="font-mono-num text-[11px] font-bold text-[#5EEAD4]">
                {specialTeamUnitIds.length}/{MAX_SPECIAL_TEAM_SLOTS}
              </span>
            </div>

            <div
              onDragOver={(e) => handleDragOverZone(e, 'special')}
              onDragEnter={(e) => handleDragOverZone(e, 'special')}
              onDragLeave={(e) => handleDragLeaveZone(e, 'special')}
              onDrop={(e) => handleDropZone(e, 'special')}
              className={`grid grid-cols-3 gap-1 sm:gap-1.5 rounded-xl transition-all ${
                dragOverZone === 'special'
                  ? 'ring-2 ring-[#5EEAD4] bg-[#0F766E]/35 p-1 -m-1'
                  : specialAcceptsDrag || specialAcceptsTap
                    ? 'ring-2 ring-dashed ring-[#5EEAD4]/75 p-1 -m-1'
                    : ''
              }`}
            >
              {Array.from({ length: MAX_SPECIAL_TEAM_SLOTS }).map((_, idx) => {
                const id = specialTeamUnitIds[idx];
                const unit = ownedUnits.find((u) => u.instanceId === id);
                if (!unit) {
                  if (specialAcceptsTap && selectedDef) {
                    return (
                      <button
                        key={`special-empty-${idx}`}
                        type="button"
                        onClick={() => handleTapEquipZone('special')}
                        aria-label={`Equipar ${selectedDef.name} no slot especial ${idx + 1}`}
                        title={`Toque para equipar ${selectedDef.name}`}
                        className="min-h-[48px] sm:min-h-[58px] rounded-xl border-2 border-dashed border-[#5EEAD4] bg-[#0F766E]/30 hover:bg-[#0F766E]/45 text-[#FFFFFF] font-mono text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer animate-pulse transition-colors"
                      >
                        <span className="text-xs leading-none text-[#5EEAD4]">+</span>
                        <span>E{idx + 1}</span>
                      </button>
                    );
                  }
                  return (
                    <div
                      key={`special-empty-${idx}`}
                      className={`min-w-[74px] sm:min-w-0 shrink-0 snap-start min-h-[54px] sm:min-h-[58px] rounded-xl border border-dashed flex items-center justify-center font-mono text-[10px] transition-colors ${
                        dragOverZone === 'special'
                          ? 'border-[#5EEAD4] bg-[#0F766E]/30 text-[#FFFFFF] font-bold'
                          : specialAcceptsDrag
                            ? 'border-[#5EEAD4]/70 bg-[#0F766E]/20 text-[#5EEAD4]'
                            : 'border-[#0F766E]/55 bg-[#0F766E]/10 text-[#5EEAD4]/60'
                      }`}
                    >
                      E{idx + 1}
                    </div>
                  );
                }
                return renderPartySlot(unit, 'special', idx);
              })}
            </div>
          </div>

          {/* Divider on desktop */}
          <div className="hidden lg:block w-px h-14 bg-[#5B3A92]/60 shrink-0" />

          {/* Pet (1) */}
          <div className="lg:w-[86px] shrink-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[11px] sm:text-xs font-extrabold text-[#FCD34D] uppercase tracking-wide">
                Pet
              </span>
              <span className="font-mono-num text-[11px] font-bold text-[#FCD34D]">
                {petTeamUnitIds.length}/{MAX_PET_TEAM_SLOTS}
              </span>
            </div>

            <div
              onDragOver={(e) => handleDragOverZone(e, 'pet')}
              onDragEnter={(e) => handleDragOverZone(e, 'pet')}
              onDragLeave={(e) => handleDragLeaveZone(e, 'pet')}
              onDrop={(e) => handleDropZone(e, 'pet')}
              className={`grid grid-cols-1 gap-1 sm:gap-1.5 rounded-xl transition-all ${
                dragOverZone === 'pet'
                  ? 'ring-2 ring-[#FCD34D] bg-[#D97706]/35 p-1 -m-1'
                  : petAcceptsDrag || petAcceptsTap
                    ? 'ring-2 ring-dashed ring-[#FCD34D]/75 p-1 -m-1'
                    : ''
              }`}
            >
              {Array.from({ length: MAX_PET_TEAM_SLOTS }).map((_, idx) => {
                const id = petTeamUnitIds[idx];
                const unit = ownedUnits.find((u) => u.instanceId === id);
                if (!unit) {
                  if (petAcceptsTap && selectedDef) {
                    return (
                      <button
                        key={`pet-empty-${idx}`}
                        type="button"
                        onClick={() => handleTapEquipZone('pet')}
                        aria-label={`Equipar ${selectedDef.name} no slot de Pet`}
                        title={`Toque para equipar ${selectedDef.name}`}
                        className="min-h-[48px] sm:min-h-[58px] rounded-xl border-2 border-dashed border-[#FCD34D] bg-[#D97706]/30 hover:bg-[#D97706]/45 text-[#FFFFFF] font-mono text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer animate-pulse transition-colors"
                      >
                        <span className="text-xs leading-none text-[#FCD34D]">+</span>
                        <span>P{idx + 1}</span>
                      </button>
                    );
                  }
                  return (
                    <div
                      key={`pet-empty-${idx}`}
                      className={`min-w-[74px] sm:min-w-0 shrink-0 snap-start min-h-[54px] sm:min-h-[58px] rounded-xl border border-dashed flex items-center justify-center font-mono text-[10px] transition-colors ${
                        dragOverZone === 'pet'
                          ? 'border-[#FCD34D] bg-[#D97706]/30 text-[#FFFFFF] font-bold'
                          : petAcceptsDrag
                            ? 'border-[#FCD34D]/70 bg-[#D97706]/20 text-[#FCD34D]'
                            : 'border-[#D97706]/55 bg-[#D97706]/10 text-[#FCD34D]/60'
                      }`}
                    >
                      P{idx + 1}
                    </div>
                  );
                }
                return renderPartySlot(unit, 'pet', idx);
              })}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
