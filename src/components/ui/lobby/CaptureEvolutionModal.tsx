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
    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#30204E] border border-[#30204E] shrink-0"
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
      className="btd-backdrop-fade fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[#201336]/85 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Captura e Promoção"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="btd-modal-bounce w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[#F3E9D2] text-[#30204E] rounded-2xl sm:rounded-3xl border-[2.5px] border-[#30204E] shadow-[5px_7px_0_#201336] overflow-hidden">
        {/* Brawl-style Header */}
        <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5 bg-[#30204E] text-[#F3E9D2] border-b-2 border-[#30204E] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#5B3A92] text-[#E8A317] border-2 border-[#B9A5E8]/50 shrink-0">
              <FieldCaptureSealIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display font-extrabold text-base sm:text-xl text-[#F3E9D2] leading-tight truncate">
                  Captura & Promoção
                </h2>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-[#5B3A92] text-[#B9A5E8] font-mono text-[10px] font-bold uppercase tracking-wider">
                  Evolução
                </span>
              </div>
              <p className="text-[11px] text-[#B9A5E8] truncate">
                Capture alvos enfraquecidos e promova aliados
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de captura e evoluções"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#5B3A92] hover:bg-[#B9A5E8] hover:text-[#30204E] text-[#F3E9D2] border-2 border-[#B9A5E8]/40 cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto custom-scroll p-3.5 sm:p-5 space-y-4">
          {/* Compact 3-pill HUD strip */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] px-2.5 py-2 shadow-[2px_3px_0_#30204E] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5">
              <span className="font-mono text-[10px] font-bold uppercase text-[#5B3A92]">
                Cargas
              </span>
              <span className="font-mono-num text-lg sm:text-xl font-extrabold text-[#30204E] inline-flex items-center gap-1">
                <FieldCaptureSealIcon className="w-4 h-4 text-[#5B3A92]" />
                {overview.captureCharges}
              </span>
            </div>

            <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] px-2.5 py-2 shadow-[2px_3px_0_#30204E] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5">
              <span className="font-mono text-[10px] font-bold uppercase text-[#5B3A92]">
                Espécies
              </span>
              <span className="font-mono-num text-lg sm:text-xl font-extrabold text-[#30204E]">
                {overview.capturedSpeciesCount}/{overview.totalCapturableSpecies}
              </span>
            </div>

            <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] px-2.5 py-2 shadow-[2px_3px_0_#30204E] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5">
              <span className="font-mono text-[10px] font-bold uppercase text-[#9E6B09]">
                Ouro
              </span>
              <span className="font-mono-num text-lg sm:text-xl font-extrabold text-[#30204E] inline-flex items-center gap-1">
                <FieldCoinIcon className="w-4 h-4 shrink-0" />
                {gold}
              </span>
            </div>
          </div>

          {/* Capturable species section */}
          <section className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-extrabold text-sm sm:text-base text-[#30204E] uppercase tracking-wide">
                Alvos Capturáveis
              </h3>
              <div className="flex items-center gap-1.5">
                <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#30204E] text-[#F3E9D2]">
                  HP ≤ {overview.hpThresholdPercent}%
                </span>
                <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5B3A92] text-[#F3E9D2]">
                  MÁX {overview.maxCopiesPerSpecies}/ESPÉCIE
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {overview.capturables.map(({ def, copiesOwned, maxCopies, highestStar }) => (
                <article
                  key={def.id}
                  className="rounded-2xl border-2 border-[#30204E] bg-[#FFFFFF] p-2.5 flex items-center gap-2.5 shadow-[2px_3px_0_#30204E]"
                >
                  <div className="w-14 h-14 rounded-xl bg-[#F3E9D2] border-2 border-[#30204E] flex items-center justify-center shrink-0 overflow-hidden">
                    <CreatureImage
                      characterId={def.id}
                      name={def.name}
                      size={48}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display font-extrabold text-sm text-[#30204E] truncate">
                        {def.name}
                      </span>
                      {highestStar > 0 && <StarPipsBadge stars={highestStar} />}
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F3E9D2] text-[#30204E]">
                        ATK {def.baseDamage}
                      </span>
                      <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F3E9D2] text-[#30204E]">
                        ALC {def.range}
                      </span>
                      <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#B9A5E8]/35 text-[#30204E] ml-auto">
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
              <h3 className="font-display font-extrabold text-sm sm:text-base text-[#30204E] uppercase tracking-wide">
                Promover Unidade
              </h3>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFFFFF] border border-[#30204E] font-mono-num text-[10px] font-bold text-[#30204E]">
                  <StarPipsBadge stars={2} max={2} />
                  <FieldCoinIcon className="w-3 h-3" />
                  {PROMOTE_TIER2_COST}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFFFFF] border border-[#30204E] font-mono-num text-[10px] font-bold text-[#30204E]">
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
                    className="rounded-2xl border-2 border-[#30204E] bg-[#FFFFFF] p-2.5 shadow-[2px_3px_0_#30204E] flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-[#F3E9D2] border-2 border-[#30204E] flex items-center justify-center shrink-0 overflow-hidden">
                        <CreatureImage
                          characterId={def.id}
                          name={def.name}
                          size={42}
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-display font-extrabold text-sm text-[#30204E] truncate">
                            {def.name}
                          </span>
                          <StarPipsBadge stars={unit.starLevel} />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F3E9D2] text-[#30204E]">
                            ATK {def.baseDamage}
                          </span>
                          <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F3E9D2] text-[#30204E]">
                            ALC {def.range}
                          </span>
                          <span className="font-mono-num text-[10px] font-bold text-[#5B3A92] ml-auto">
                            {isMaxStar ? 'MÁX' : `${unit.xp}/${unit.xpToNext} XP`}
                          </span>
                        </div>

                        <div className="h-1.5 w-full rounded-full bg-[#F3E9D2] overflow-hidden border border-[#30204E]/20">
                          <div
                            className="h-full rounded-full bg-[#5B3A92] transition-all"
                            style={{ width: `${xpPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {isMaxStar ? (
                      <div className="min-h-[48px] px-3 rounded-xl bg-[#F3E9D2] border-2 border-[#30204E]/40 flex items-center justify-center gap-2 font-display font-extrabold text-xs text-[#30204E]">
                        <StarPipsBadge stars={3} />
                        <span>Nível Máximo</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onPromoteUnit(unit.instanceId)}
                        className={`w-full min-h-[48px] px-3 rounded-xl border-2 font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-transform ${
                          canAfford
                            ? 'bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] border-[#30204E] cursor-pointer shadow-[2px_3px_0_#30204E] active:translate-x-[1px] active:translate-y-[1px]'
                            : 'bg-[#E5E0D5] text-[#5E5370] border-[#30204E]/30 cursor-not-allowed'
                        }`}
                      >
                        <FieldPromoteIcon className="w-4 h-4 shrink-0" />
                        <span>Promover</span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#30204E] text-[#F3E9D2] font-mono-num text-xs font-bold">
                          <FieldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                          {cost}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <footer className="grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2.5 px-3.5 py-3 sm:px-6 border-t-2 border-[#30204E] bg-[#FFFFFF] shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenRoster();
            }}
            className="min-h-[48px] px-4 py-2 rounded-xl bg-[#F3E9D2] hover:bg-[#B9A5E8]/35 text-[#30204E] border-2 border-[#30204E] font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-[2px_3px_0_#30204E] active:translate-x-[1px] active:translate-y-[1px] transition-transform"
          >
            <Users className="w-4 h-4 text-[#5B3A92] shrink-0" />
            <span>Elenco</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenStageSelector();
            }}
            className="min-h-[48px] px-4 py-2 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] border-2 border-[#30204E] font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-[2px_3px_0_#30204E] active:translate-x-[1px] active:translate-y-[1px] transition-transform"
          >
            <Map className="w-4 h-4 shrink-0" />
            <span>Capturar</span>
            <ArrowUpRight className="w-4 h-4 shrink-0" />
          </button>
        </footer>
      </div>
    </div>
  );
};

export default CaptureEvolutionModal;
