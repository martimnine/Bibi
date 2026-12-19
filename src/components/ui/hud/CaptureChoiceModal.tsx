import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  FieldCaptureSealIcon,
  FieldCoinIcon,
  FieldPromoteIcon,
  FieldStarIcon,
} from '../icons/FieldNotebookIcons';
import { Badge, GameButton, Panel, StrokeText } from '../kit';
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
    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[var(--panel-dark)] border-2 border-[var(--ink)] shrink-0"
  >
    {Array.from({ length: max }, (_, idx) => {
      const filled = idx < stars;
      return (
        <FieldStarIcon
          key={idx}
          className={`w-3 h-3 ${filled ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]/30'}`}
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
      className="btd-backdrop-fade fixed inset-0 z-40 flex items-center justify-center bg-[var(--ink)]/80 btd-safe-modal select-none"
    >
      <div className="btd-modal-bounce w-full max-w-md">
        <Panel
          title={
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 shrink-0 rounded-2xl bg-[var(--panel)] border-[3px] border-[var(--primary)] flex items-center justify-center overflow-hidden">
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
                    className="px-2 py-0.5 rounded-full text-[10px] font-kit-display uppercase text-[var(--text)] border-2 border-[var(--ink)]"
                    style={{ backgroundColor: categoryMeta.color }}
                  >
                    {categoryMeta.label}
                  </span>
                  <CreatureTypeBadge typeLabel={def.elementLabel} />
                  <Badge tone="dark" className="ml-auto tabular-nums">
                    {currentCount}/{MAX_SPECIES_COPIES_IN_COLLECTION}
                  </Badge>
                  {onDismiss && (
                    <button
                      type="button"
                      onClick={onDismiss}
                      aria-label="Cancelar captura"
                      className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-[12px] bg-[var(--panel)] hover:bg-[var(--danger)] text-[var(--text)] border-[3px] border-[var(--ink)] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                      style={{ boxShadow: '0 3px 0 var(--ink)' }}
                    >
                      <X className="w-4 h-4" strokeWidth={2.5} />
                    </button>
                  )}
                </div>
                <StrokeText as="h2" className="text-lg sm:text-xl truncate" strokeWidth={2}>
                  {def.name} capturado!
                </StrokeText>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge tone="dark" className="tabular-nums">ATK {def.baseDamage}</Badge>
                  <Badge tone="dark" className="tabular-nums">ALC {def.range}</Badge>
                  <Badge tone="dark" className="tabular-nums">CAD {def.attackSpeed.toFixed(1)}</Badge>
                </div>
              </div>
            </div>
          }
        >
          <div className="space-y-3">
            {/* Option 1: Recruit New Copy */}
            <div
              className="rounded-[16px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-3 space-y-2.5"
              style={{ boxShadow: '0 4px 0 var(--ink)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <StrokeText className="text-sm" strokeWidth={1.5}>
                    Nova Cópia
                  </StrokeText>
                  <StarPipsBadge stars={1} />
                </div>
                <Badge tone="dark" className="tabular-nums">
                  {currentCount} → {nextCount}/{MAX_SPECIES_COPIES_IN_COLLECTION}
                </Badge>
              </div>

              {!choice.canRecruitCopy && (
                <p className="font-kit-body text-xs font-bold text-[var(--text-muted)]">
                  {choice.recruitBlockReason ??
                    `Limite de ${MAX_SPECIES_COPIES_IN_COLLECTION} cópias atingido.`}
                </p>
              )}

              <GameButton
                variant="secondary"
                size="md"
                styleVariant="sleek"
                disabled={!choice.canRecruitCopy}
                onClick={handleRecruit}
                icon={<FieldCaptureSealIcon className="w-4 h-4" />}
                className="w-full"
              >
                {choice.canRecruitCopy ? 'Recrutar' : 'Banco Cheio'}
              </GameButton>
            </div>

            {/* Option 2: Strengthen Existing Copy */}
            <div
              className="rounded-[16px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-3 space-y-2.5"
              style={{ boxShadow: '0 4px 0 var(--ink)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <StrokeText className="text-sm" strokeWidth={1.5}>
                  Fortalecer Aliado
                </StrokeText>
                <div className="flex items-center gap-1.5">
                  <Badge tone="secondary" className="tabular-nums">
                    +{DUPLICATE_CAPTURE_XP} XP
                  </Badge>
                  <Badge tone="primary" className="tabular-nums">
                    <FieldCoinIcon className="w-3 h-3 shrink-0" />
                    +{DUPLICATE_CAPTURE_GOLD}
                  </Badge>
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
                      className={`w-full min-h-[48px] px-3 py-1.5 rounded-[12px] border-[3px] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--panel)] border-[var(--primary)]'
                          : 'bg-[var(--panel)]/60 border-[var(--ink)] hover:bg-[var(--panel)]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-kit-display text-xs text-[var(--primary)] tabular-nums">
                          #{idx + 1}
                        </span>
                        <StarPipsBadge stars={copy.starLevel} />
                        <Badge tone="dark">{locationLabel}</Badge>
                      </div>
                      <span className="font-kit-display text-xs text-[var(--text)] tabular-nums shrink-0">
                        {copy.starLevel >= 3
                          ? 'MÁX'
                          : `${copy.xp}/${copy.xpToNext} XP`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <GameButton
                variant="primary"
                size="md"
                styleVariant="sleek"
                onClick={handleStrengthen}
                icon={<FieldPromoteIcon className="w-4 h-4" />}
                className="w-full"
              >
                Promover
              </GameButton>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
};
