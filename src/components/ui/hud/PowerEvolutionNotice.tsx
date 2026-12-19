import React from 'react';
import { FieldPromoteIcon } from '../icons/FieldNotebookIcons';
import { Badge, GameButton, StrokeText } from '../kit';
import { CreatureImage } from '../../../game/creatureArt';
import { getCharacterDef, getEffectivePowerEvolution } from '../../../game/rules';
import type { OwnedUnit } from '../../../types/game';

interface PowerEvolutionNoticeProps {
  readyUnits: OwnedUnit[];
  activeForms?: Record<string, number>;
  onChoosePowerEvolution: (instanceId: string, evolutionId: string) => void;
  onDeferPowerEvolution: (instanceId: string) => void;
}

export const PowerEvolutionNotice: React.FC<PowerEvolutionNoticeProps> = ({
  readyUnits,
  activeForms,
  onChoosePowerEvolution,
  onDeferPowerEvolution,
}) => {
  if (readyUnits.length === 0) return null;

  const primary = readyUnits[0];
  const def = getCharacterDef(primary.characterId);
  const evo = getEffectivePowerEvolution(def, activeForms);
  if (!evo) return null;

  const extraCount = readyUnits.length - 1;

  return (
    <div
      role="status"
      aria-label={`${def.name} pode evoluir o poder para ${evo.name}`}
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

      <div className="min-w-0 flex-1 leading-snug">
        <div className="flex items-center gap-1.5 flex-wrap">
          <StrokeText className="text-sm text-[var(--primary)]" strokeWidth={1.5}>
            {def.name}
          </StrokeText>
          <Badge tone="secondary">{evo.name}</Badge>
          {extraCount > 0 && (
            <Badge tone="dark">+{extraCount}</Badge>
          )}
        </div>
        <div className="text-[11px] font-kit-body text-[var(--text-muted)] mt-0.5">
          Substitui {evo.replacesPowerName} (opcional · adiar mantém o atual)
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
        <GameButton
          variant="primary"
          size="md"
          styleVariant="sleek"
          onClick={() => onChoosePowerEvolution(primary.instanceId, evo.id)}
          aria-label={`Evoluir poder de ${def.name} para ${evo.name}`}
          icon={<FieldPromoteIcon className="w-3.5 h-3.5" />}
          className="px-3 text-xs"
        >
          Evoluir
        </GameButton>

        <GameButton
          variant="secondary"
          size="md"
          styleVariant="sleek"
          onClick={() => onDeferPowerEvolution(primary.instanceId)}
          aria-label={`Adiar evolução de poder de ${def.name}`}
          className="px-3 text-xs"
        >
          Adiar
        </GameButton>
      </div>
    </div>
  );
};
