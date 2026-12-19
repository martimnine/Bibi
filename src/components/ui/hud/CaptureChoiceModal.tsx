import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  FieldCaptureSealIcon,
  FieldCoinIcon,
  FieldPromoteIcon,
  FieldStarIcon,
} from '../icons/FieldNotebookIcons';
import {
  DUPLICATE_CAPTURE_GOLD,
  DUPLICATE_CAPTURE_XP,
  MAX_SPECIES_COPIES_IN_COLLECTION,
  UNIT_CATEGORY_META,
} from '../../../game/constants';
import { CreatureImage, CreatureTypeBadge } from '../../../game/creatureArt';
import { getCharacterDef, getUnitCategory } from '../../../game/rules';
import type {
  OwnedUnit,
  PendingCaptureChoice,
  PlacedTower,
} from '../../../types/game';

interface CaptureChoiceModalProps {
  choice: PendingCaptureChoice;
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds?: string[];
  placedTowers: PlacedTower[];
  onChooseRecruit: () => void;
  onChooseStrengthen: (targetInstanceId: string) => void;
  onDismiss?: () => void;
}

const StarPipsBadge: React.FC<{ stars: number; max?: number }> = ({
  stars,
  max = 3,
}) => (
  <span
    aria-label={`${stars} de ${max} estrelas`}
    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#30204E] shrink-0"
  >
    {Array.from({ length: max }, (_, idx) => {
      const filled = idx < stars;
      return (
        <FieldStarIcon
          key={idx}
          className={`w-3 h-3 ${filled ? 'text-[#E8A317]' : 'text-[#B9A5E8]/30'}`}
        />
      );
    })}
  </span>
);

export const CaptureChoiceModal: React.FC<CaptureChoiceModalProps> = ({
  choice,
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds = [],
  placedTowers,
  onChooseRecruit,
  onChooseStrengthen,
  onDismiss,
}) => {
  useEffect(() => {
    if (!onDismiss) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);
  const def = getCharacterDef(choice.characterId);
  const category = getUnitCategory(def);
  const categoryMeta = UNIT_CATEGORY_META[category];

  const existingCopies = useMemo(
    () =>
      choice.existingUnitIds
        .map((id) => ownedUnits.find((u) => u.instanceId === id))
        .filter((u): u is OwnedUnit => Boolean(u)),
    [choice.existingUnitIds, ownedUnits],
  );

  const [selectedCopyId, setSelectedCopyId] = useState<string>(
    () => existingCopies[0]?.instanceId ?? choice.existingUnitIds[0] ?? '',
  );
  const lockTokenRef = useRef<string | null>(null);

  const handleRecruit = () => {
    if (!choice.canRecruitCopy || lockTokenRef.current === choice.token) return;
    lockTokenRef.current = choice.token;
    onChooseRecruit();
  };

  const handleStrengthen = () => {
    const targetId = selectedCopyId || existingCopies[0]?.instanceId;
    if (!targetId || lockTokenRef.current === choice.token) return;
    lockTokenRef.current = choice.token;
    onChooseStrengthen(targetId);
  };

  const currentCount = existingCopies.length;
  const nextCount = Math.min(MAX_SPECIES_COPIES_IN_COLLECTION, currentCount + 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Captura repetida de ${def.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss?.();
      }}
      className="btd-backdrop-fade fixed inset-0 z-40 flex items-center justify-center bg-[#201336]/85 btd-safe-modal select-none"
    >
      <div className="btd-modal-bounce w-full max-w-md rounded-2xl sm:rounded-3xl border-[2.5px] border-[#30204E] bg-[#F3E9D2] text-[#30204E] shadow-[5px_7px_0_#201336] overflow-hidden">
        {/* Compact Brawl Header */}
        <header className="bg-[#30204E] text-[#F3E9D2] p-3.5 sm:p-4 flex items-center gap-3 border-b-2 border-[#30204E]">
          <div className="w-16 h-16 shrink-0 rounded-2xl bg-[#F3E9D2] border-2 border-[#E8A317] flex items-center justify-center overflow-hidden">
            <CreatureImage
              characterId={def.id}
              name={def.name}
              tipo="arte"
              size={58}
              fallbackColor={def.primaryColor}
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase text-white border border-[#F3E9D2]/30"
                style={{ backgroundColor: categoryMeta.color }}
              >
                {categoryMeta.label}
              </span>
              <CreatureTypeBadge typeLabel={def.elementLabel} />
              <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5B3A92] text-[#B9A5E8] ml-auto">
                {currentCount}/{MAX_SPECIES_COPIES_IN_COLLECTION}
              </span>
              {onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label="Cancelar captura"
                  className="w-7 h-7 rounded-lg bg-[#5B3A92] hover:bg-[#E8A317] hover:text-[#30204E] text-[#F3E9D2] border border-[#F3E9D2]/30 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#F3E9D2] leading-tight truncate">
              {def.name} capturado!
            </h2>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#5B3A92]/70 text-[#F3E9D2]">
                ATK {def.baseDamage}
              </span>
              <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#5B3A92]/70 text-[#F3E9D2]">
                ALC {def.range}
              </span>
              <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#5B3A92]/70 text-[#F3E9D2]">
                CAD {def.attackSpeed.toFixed(1)}
              </span>
            </div>
          </div>
        </header>

        <div className="p-3.5 sm:p-4 space-y-3">
          {/* Option 1: Recruit New Copy */}
          <div className="rounded-2xl border-2 border-[#30204E] bg-[#FFFFFF] p-3 shadow-[2px_3px_0_#30204E] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display font-extrabold text-sm text-[#30204E]">
                  Nova Cópia
                </span>
                <StarPipsBadge stars={1} />
              </div>
              <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F3E9D2] border border-[#30204E] text-[#30204E]">
                {currentCount} → {nextCount}/{MAX_SPECIES_COPIES_IN_COLLECTION}
              </span>
            </div>

            {!choice.canRecruitCopy && (
              <p className="font-mono text-[11px] font-semibold text-[#5E5370]">
                {choice.recruitBlockReason ??
                  `Limite de ${MAX_SPECIES_COPIES_IN_COLLECTION} cópias atingido.`}
              </p>
            )}

            <button
              type="button"
              disabled={!choice.canRecruitCopy}
              onClick={handleRecruit}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] disabled:bg-[#E5E0D5] disabled:text-[#5E5370] text-[#F3E9D2] border-2 border-[#30204E] font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-[2px_3px_0_#30204E] active:translate-x-[1px] active:translate-y-[1px] transition-transform"
            >
              <FieldCaptureSealIcon className="w-4 h-4 shrink-0" />
              <span>
                {choice.canRecruitCopy ? 'Recrutar' : 'Banco Cheio'}
              </span>
            </button>
          </div>

          {/* Option 2: Strengthen Existing Copy */}
          <div className="rounded-2xl border-2 border-[#30204E] bg-[#FFFFFF] p-3 shadow-[2px_3px_0_#30204E] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-extrabold text-sm text-[#30204E]">
                Fortalecer Aliado
              </span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#B9A5E8]/35 border border-[#30204E] text-[#30204E]">
                  +{DUPLICATE_CAPTURE_XP} XP
                </span>
                <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#E8A317]/30 border border-[#30204E] text-[#30204E] inline-flex items-center gap-1">
                  <FieldCoinIcon className="w-3 h-3 shrink-0" />+
                  {DUPLICATE_CAPTURE_GOLD}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              {existingCopies.map((copy, idx) => {
                const inTeam = teamUnitIds.includes(copy.instanceId);
                const inSpecialTeam = specialTeamUnitIds.includes(copy.instanceId);
                const inField = placedTowers.some(
                  (t) => t.unitInstanceId === copy.instanceId,
                );
                const locationLabel = inField
                  ? 'Campo'
                  : inSpecialTeam
                    ? 'Especial'
                    : inTeam
                      ? 'Time'
                      : 'Banco';
                const active = selectedCopyId === copy.instanceId;

                return (
                  <button
                    key={copy.instanceId}
                    type="button"
                    onClick={() => setSelectedCopyId(copy.instanceId)}
                    aria-pressed={active}
                    className={`w-full min-h-[48px] px-3 py-1.5 rounded-xl border-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#F3E9D2] border-[#30204E] ring-2 ring-[#5B3A92]/40'
                        : 'bg-[#FAF7F0] border-[#30204E]/20 hover:border-[#30204E]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-num text-xs font-extrabold text-[#5B3A92]">
                        #{idx + 1}
                      </span>
                      <StarPipsBadge stars={copy.starLevel} />
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFFFFF] border border-[#30204E]/25 text-[#30204E] truncate">
                        {locationLabel}
                      </span>
                    </div>
                    <span className="font-mono-num text-[11px] font-bold text-[#30204E] shrink-0">
                      {copy.starLevel >= 3
                        ? 'MÁX'
                        : `${copy.xp}/${copy.xpToNext} XP`}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleStrengthen}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] border-2 border-[#30204E] font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-[2px_3px_0_#30204E] active:translate-x-[1px] active:translate-y-[1px] transition-transform"
            >
              <FieldPromoteIcon className="w-4 h-4 shrink-0" />
              <span>Promover</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
