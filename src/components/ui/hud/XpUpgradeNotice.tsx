import React from 'react';
import { FieldPromoteIcon } from '../icons/FieldNotebookIcons';
import { Badge, GameButton, StrokeText } from '../kit';
import { CreatureImage } from '../../../game/creatureArt';
import { getCharacterDef } from '../../../game/rules';
import type { OwnedUnit } from '../../../types/game';

interface XpUpgradeNoticeProps {
  readyUnits: OwnedUnit[];
  onEvolveUnitByXp: (instanceId: string) => void;
  onDeferXpUpgrade: (instanceId: string, starLevel: 1 | 2 | 3) => void;
}

export const XpUpgradeNotice: React.FC<XpUpgradeNoticeProps> = ({
  readyUnits,
  onEvolveUnitByXp,
  onDeferXpUpgrade,
}) => {
  if (readyUnits.length === 0) return null;

  const primary = readyUnits[0];
  const def = getCharacterDef(primary.characterId);
  const nextStar = Math.min(3, primary.starLevel + 1);
  const extraCount = readyUnits.length - 1;

  return (
    <div
      role="status"
      aria-label={`${def.name} pronto para evoluir para ${nextStar} estrelas`}
      className="pointer-events-auto self-end max-w-xs sm:max-w-sm rounded-[18px] border-[3px] border-[var(--ink)] bg-[var(--panel)] text-[var(--text)] px-3 py-2.5 flex flex-wrap sm:flex-nowrap items-center gap-2.5"
      style={{ boxShadow: '0 6px 0 var(--ink)' }}
    >
      <div className="shrink-0 w-10 h-10 rounded-xl bg-[var(--panel-dark)] border-2 border-[var(--ink)] flex items-center justify-center overflow-hidden">
        <CreatureImage
          characterId={def.id}
          name={def.name}
          tipo="icone"
          size={34}
          fallbackColor={def.primaryColor}
        />
      </div>

      <div className="min-w-0 flex-1 leading-tight">
        <div className="flex items-center gap-1.5 flex-wrap">
          <StrokeText className="text-sm truncate" strokeWidth={1.5}>
            {def.name}
          </StrokeText>
          <Badge tone="primary">
            {primary.starLevel}★ → {nextStar}★
          </Badge>
          {extraCount > 0 && (
            <Badge tone="dark">+{extraCount}</Badge>
          )}
        </div>
        <div className="text-[11px] font-kit-body text-[var(--text-muted)] mt-0.5">
          XP completo · evolução opcional gratuita
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
        <GameButton
          variant="primary"
          size="md"
          styleVariant="sleek"
          onClick={() => onEvolveUnitByXp(primary.instanceId)}
          aria-label={`Evoluir ${def.name} para ${nextStar} estrelas com XP`}
          icon={<FieldPromoteIcon className="w-3.5 h-3.5" />}
          className="px-3 text-xs"
        >
          Evoluir
        </GameButton>

        <GameButton
          variant="secondary"
          size="md"
          styleVariant="sleek"
          onClick={() => onDeferXpUpgrade(primary.instanceId, primary.starLevel)}
          aria-label={`Adiar evolução de ${def.name}`}
          className="px-3 text-xs"
        >
          Adiar
        </GameButton>
      </div>
    </div>
  );
};
