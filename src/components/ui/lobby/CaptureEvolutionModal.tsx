import React, { useEffect, useMemo } from 'react';
import { ArrowUpRight, Map, Users, X } from 'lucide-react';
import {
  PROMOTE_TIER2_COST,
  PROMOTE_TIER3_COST,
} from '../../../game/constants';
import { CreatureImage } from '../../../game/creatureArt';
import { getCharacterDef } from '../../../game/rules';
import { computeCaptureOverview } from '../../../game/rules/lobbyRules';
import type { OwnedUnit } from '../../../types/game';
import {
  FieldCaptureSealIcon,
  FieldCoinIcon,
  FieldPromoteIcon,
  FieldStarIcon,
} from '../icons/FieldNotebookIcons';
import { Badge, BarFill, GameButton, StrokeText } from '../kit';

interface CaptureEvolutionModalProps {
  open: boolean;
  gold: number;
  captureCharges: number;
  ownedUnits: OwnedUnit[];
  onPromoteUnit: (instanceId: string) => void;
  onOpenRoster: () => void;
  onOpenStageSelector: () => void;
  onClose: () => void;
}

const StarPipsBadge: React.FC<{ stars: number; max?: number }> = ({
  stars,
  max = 3,
}) => (
  <span
    aria-label={`${stars} de ${max} estrelas`}
    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[var(--bg-deep)] border-2 border-[var(--ink)] shrink-0"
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

export const CaptureEvolutionModal: React.FC<CaptureEvolutionModalProps> = ({
  open,
  gold,
  captureCharges,
  ownedUnits,
  onPromoteUnit,
  onOpenRoster,
  onOpenStageSelector,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const overview = useMemo(
    () => computeCaptureOverview(ownedUnits, captureCharges),
    [ownedUnits, captureCharges],
  );

  const promotableUnits = useMemo(() => {
    return [...ownedUnits].sort(
      (a, b) => a.starLevel - b.starLevel || b.xp - a.xp,
    );
  }, [ownedUnits]);

  if (!open) return null;

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[var(--bg-deep)]/90 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Captura e Promoção"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="btd-modal-bounce w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[var(--panel)] text-[var(--text)] font-kit-body rounded-[20px] border-[3px] border-[var(--ink)] overflow-hidden"
        style={{ boxShadow: '0 8px 0 var(--ink)' }}
      >
        {/* Brawl-style Header */}
        <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5 bg-[var(--panel-dark)] text-[var(--text)] border-b-[3px] border-[var(--ink)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-[12px] bg-[var(--primary)] text-[var(--ink)] border-[3px] border-[var(--ink)] shrink-0">
              <FieldCaptureSealIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <StrokeText as="h2" className="text-base sm:text-xl leading-tight truncate">
                  Captura & Promoção
                </StrokeText>
                <Badge tone="secondary" className="hidden sm:inline-flex">
                  Evolução
                </Badge>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                Capture alvos enfraquecidos e promova aliados
              </p>
            </div>
          </div>

          <GameButton
            variant="danger"
            size="md"
            styleVariant="sleek"
            onClick={onClose}
            aria-label="Fechar janela de captura e evoluções"
            className="!px-3 !min-w-[48px] shrink-0"
          >
            <X className="w-5 h-5" />
          </GameButton>
        </header>

        <div className="flex-1 overflow-y-auto custom-scroll p-3.5 sm:p-5 space-y-4">
          {/* Compact 3-pill HUD strip */}
          <div className="grid grid-cols-3 gap-2">
            <div
              className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] px-3 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5"
              style={{ boxShadow: '0 4px 0 var(--ink)' }}
            >
              <span className="text-[10px] font-bold uppercase text-[var(--secondary)]">
                Cargas
              </span>
              <span className="font-kit-display text-lg sm:text-xl text-[var(--text)] inline-flex items-center gap-1 tabular-nums" style={{ textShadow: '0 2px 0 var(--ink)' }}>
                <FieldCaptureSealIcon className="w-4 h-4 text-[var(--secondary)]" />
                {overview.captureCharges}
              </span>
            </div>

            <div
              className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] px-3 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5"
              style={{ boxShadow: '0 4px 0 var(--ink)' }}
            >
              <span className="text-[10px] font-bold uppercase text-[var(--success)]">
                Espécies
              </span>
              <span className="font-kit-display text-lg sm:text-xl text-[var(--text)] tabular-nums" style={{ textShadow: '0 2px 0 var(--ink)' }}>
                {overview.capturedSpeciesCount}/{overview.totalCapturableSpecies}
              </span>
            </div>

            <div
              className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] px-3 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5"
              style={{ boxShadow: '0 4px 0 var(--ink)' }}
            >
              <span className="text-[10px] font-bold uppercase text-[var(--primary)]">
                Ouro
              </span>
              <span className="font-kit-display text-lg sm:text-xl text-[var(--primary)] inline-flex items-center gap-1 tabular-nums" style={{ textShadow: '0 2px 0 var(--ink)' }}>
                <FieldCoinIcon className="w-4 h-4 shrink-0" />
                {gold}
              </span>
            </div>
          </div>

          {/* Capturable species section */}
          <section className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StrokeText as="h3" strokeWidth={1.5} className="text-sm sm:text-base uppercase tracking-wide">
                Alvos Capturáveis
              </StrokeText>
              <div className="flex items-center gap-1.5">
                <Badge tone="danger">
                  HP ≤ {overview.hpThresholdPercent}%
                </Badge>
                <Badge tone="secondary">
                  MÁX {overview.maxCopiesPerSpecies}/ESPÉCIE
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {overview.capturables.map(({ def, copiesOwned, maxCopies, highestStar }) => (
                <article
                  key={def.id}
                  className="rounded-[16px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-2.5 flex items-center gap-2.5"
                  style={{ boxShadow: '0 4px 0 var(--ink)' }}
                >
                  <div className="w-14 h-14 rounded-[12px] bg-[var(--bg-deep)] border-2 border-[var(--ink)] flex items-center justify-center shrink-0 overflow-hidden">
                    <CreatureImage
                      characterId={def.id}
                      name={def.name}
                      size={48}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-kit-display text-sm text-[var(--text)] truncate" style={{ textShadow: '0 1.5px 0 var(--ink)' }}>
                        {def.name}
                      </span>
                      {highestStar > 0 && <StarPipsBadge stars={highestStar} />}
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-deep)] text-[var(--text-muted)] border border-[var(--ink)] tabular-nums">
                        ATK {def.baseDamage}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-deep)] text-[var(--text-muted)] border border-[var(--ink)] tabular-nums">
                        ALC {def.range}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--panel)] text-[var(--primary)] border border-[var(--ink)] ml-auto tabular-nums">
                        {copiesOwned}/{maxCopies}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Real Star Promotion Section */}
          <section className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StrokeText as="h3" strokeWidth={1.5} className="text-sm sm:text-base uppercase tracking-wide">
                Promover Unidade
              </StrokeText>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--panel-dark)] border-2 border-[var(--ink)] text-[10px] font-bold text-[var(--text)] tabular-nums">
                  <StarPipsBadge stars={2} max={2} />
                  <FieldCoinIcon className="w-3 h-3" />
                  {PROMOTE_TIER2_COST}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--panel-dark)] border-2 border-[var(--ink)] text-[10px] font-bold text-[var(--text)] tabular-nums">
                  <StarPipsBadge stars={3} max={3} />
                  <FieldCoinIcon className="w-3 h-3" />
                  {PROMOTE_TIER3_COST}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {promotableUnits.map((unit) => {
                const def = getCharacterDef(unit.characterId);
                const isMaxStar = unit.starLevel >= 3;
                const cost =
                  unit.starLevel === 1
                    ? PROMOTE_TIER2_COST
                    : unit.starLevel === 2
                      ? PROMOTE_TIER3_COST
                      : 0;
                const canAfford = !isMaxStar && gold >= cost;
                const xpPct = isMaxStar
                  ? 100
                  : Math.min(100, Math.round((unit.xp / Math.max(1, unit.xpToNext)) * 100));

                return (
                  <div
                    key={unit.instanceId}
                    className="rounded-[16px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-3 flex flex-col gap-2.5"
                    style={{ boxShadow: '0 4px 0 var(--ink)' }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-12 h-12 rounded-[12px] bg-[var(--bg-deep)] border-2 border-[var(--ink)] flex items-center justify-center shrink-0 overflow-hidden">
                        <CreatureImage
                          characterId={def.id}
                          name={def.name}
                          size={42}
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-kit-display text-sm text-[var(--text)] truncate" style={{ textShadow: '0 1.5px 0 var(--ink)' }}>
                            {def.name}
                          </span>
                          <StarPipsBadge stars={unit.starLevel} />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-deep)] text-[var(--text-muted)] border border-[var(--ink)] tabular-nums">
                            ATK {def.baseDamage}
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-deep)] text-[var(--text-muted)] border border-[var(--ink)] tabular-nums">
                            ALC {def.range}
                          </span>
                          <span className="text-[10px] font-bold text-[var(--secondary)] ml-auto tabular-nums">
                            {isMaxStar ? 'MÁX' : `${unit.xp}/${unit.xpToNext} XP`}
                          </span>
                        </div>

                        <BarFill
                          value={xpPct}
                          max={100}
                          tone={isMaxStar ? 'success' : 'ally'}
                          className="!h-3"
                        />
                      </div>
                    </div>

                    {isMaxStar ? (
                      <div className="min-h-[48px] px-3 rounded-[12px] bg-[var(--bg-deep)] border-[3px] border-[var(--ink)] flex items-center justify-center gap-2 font-kit-display text-xs text-[var(--success)]">
                        <StarPipsBadge stars={3} />
                        <span>Nível Máximo</span>
                      </div>
                    ) : (
                      <GameButton
                        variant="primary"
                        size="md"
                        styleVariant="sleek"
                        disabled={!canAfford}
                        onClick={() => onPromoteUnit(unit.instanceId)}
                        icon={<FieldPromoteIcon className="w-4 h-4 shrink-0" />}
                        className="w-full"
                      >
                        <span className="inline-flex items-center gap-2">
                          <span>Promover</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--panel-dark)] text-[var(--primary)] border border-[var(--ink)] text-xs tabular-nums">
                            <FieldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                            {cost}
                          </span>
                        </span>
                      </GameButton>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <footer className="grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2.5 px-3.5 py-3 sm:px-6 border-t-[3px] border-[var(--ink)] bg-[var(--panel-dark)] shrink-0">
          <GameButton
            variant="secondary"
            size="md"
            styleVariant="sleek"
            onClick={() => {
              onClose();
              onOpenRoster();
            }}
            icon={<Users className="w-4 h-4 shrink-0" />}
          >
            Elenco
          </GameButton>

          <GameButton
            variant="primary"
            size="md"
            styleVariant="sleek"
            onClick={() => {
              onClose();
              onOpenStageSelector();
            }}
            icon={<Map className="w-4 h-4 shrink-0" />}
          >
            <span className="inline-flex items-center gap-1.5">
              <span>Capturar</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </span>
          </GameButton>
        </footer>
      </div>
    </div>
  );
};

export default CaptureEvolutionModal;
