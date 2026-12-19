import React, { useEffect, useMemo } from 'react';
import { Users, X } from 'lucide-react';
import { CreatureImage } from '../../../game/creatureArt';
import { computeTeamSynergyPreview } from '../../../game/rules/lobbyRules';
import type { OwnedUnit } from '../../../types/game';
import { FieldSynergyIcon } from '../icons/FieldNotebookIcons';
import { Badge, GameButton, StrokeText } from '../kit';

interface SynergiesModalProps {
  open: boolean;
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  onOpenRoster: () => void;
  onClose: () => void;
}

export const SynergiesModal: React.FC<SynergiesModalProps> = ({
  open,
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds,
  onOpenRoster,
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

  const routes = useMemo(
    () =>
      computeTeamSynergyPreview(ownedUnits, teamUnitIds, specialTeamUnitIds),
    [ownedUnits, teamUnitIds, specialTeamUnitIds],
  );

  if (!open) return null;

  const activeRoutesCount = routes.filter((r) => r.activeSynergy.tier > 0).length;

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[var(--bg-deep)]/90 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Rotas de Sinergias"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="btd-modal-bounce w-full max-w-4xl max-h-[90dvh] flex flex-col bg-[var(--panel)] text-[var(--text)] font-kit-body rounded-[20px] border-[3px] border-[var(--ink)] overflow-hidden"
        style={{ boxShadow: '0 8px 0 var(--ink)' }}
      >
        <header className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b-[3px] border-[var(--ink)] bg-[var(--panel-dark)]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-[12px] bg-[var(--secondary)] text-[var(--ink)] border-[3px] border-[var(--ink)] shrink-0">
              <FieldSynergyIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                SINERGIAS DE FACÇÃO • {activeRoutesCount}/4 ATIVAS NA EQUIPE
              </span>
              <StrokeText as="h2" className="text-lg sm:text-xl leading-tight">
                Rotas & Bônus da Equipe Ativa
              </StrokeText>
            </div>
          </div>

          <GameButton
            variant="danger"
            size="md"
            styleVariant="sleek"
            onClick={onClose}
            aria-label="Fechar janela de sinergias"
            className="!px-3 !min-w-[48px] shrink-0"
          >
            <X className="w-5 h-5" />
          </GameButton>
        </header>

        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6 space-y-4">
          <p className="text-xs sm:text-sm text-[var(--text-muted)] bg-[var(--panel-dark)] rounded-[14px] border-[3px] border-[var(--ink)] px-3.5 py-2.5">
            Em combate, cada espécie distinta da mesma facção posicionada no tabuleiro ativa bônus automáticos com{' '}
            <strong className="text-[var(--text)]">2 unidades</strong> e fortalece com{' '}
            <strong className="text-[var(--text)]">3 ou mais unidades</strong>. Abaixo está a leitura em tempo real da sua equipe equipada.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {routes.map((route) => {
              const { activeSynergy } = route;
              const isTier3 = activeSynergy.tier >= 3;
              const isTier2 = activeSynergy.tier === 2;

              return (
                <article
                  key={route.faction}
                  className={`rounded-[16px] border-[3px] p-3.5 sm:p-4 flex flex-col gap-3 ${
                    activeSynergy.tier > 0
                      ? 'bg-[var(--bg-mid)] border-[var(--primary)]'
                      : 'bg-[var(--panel-dark)] border-[var(--ink)]'
                  }`}
                  style={{ boxShadow: '0 4px 0 var(--ink)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-4 h-4 rounded-full border-2 border-[var(--ink)] shrink-0"
                        style={{ backgroundColor: route.color }}
                      />
                      <h3
                        className="font-kit-display text-base sm:text-lg text-[var(--text)]"
                        style={{ textShadow: '0 1.5px 0 var(--ink)' }}
                      >
                        {route.faction}
                      </h3>
                    </div>

                    <Badge
                      tone={isTier3 ? 'primary' : isTier2 ? 'secondary' : 'dark'}
                    >
                      {activeSynergy.count} na equipe •{' '}
                      {activeSynergy.tier > 0 ? `Nível ${activeSynergy.tier}` : 'Inativa'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div
                      className={`rounded-[12px] px-2.5 py-2 border-2 ${
                        isTier2 || isTier3
                          ? 'bg-[var(--panel)] border-[var(--secondary)] text-[var(--text)] font-bold'
                          : 'bg-[var(--bg-deep)] border-[var(--ink)] text-[var(--text-muted)]'
                      }`}
                    >
                      <span className="text-[10px] font-bold block uppercase opacity-80">
                        2/3 na rota
                      </span>
                      <span>{route.tier2Desc}</span>
                    </div>
                    <div
                      className={`rounded-[12px] px-2.5 py-2 border-2 ${
                        isTier3
                          ? 'bg-[var(--panel)] border-[var(--primary)] text-[var(--text)] font-bold'
                          : 'bg-[var(--bg-deep)] border-[var(--ink)] text-[var(--text-muted)]'
                      }`}
                    >
                      <span className="text-[10px] font-bold block uppercase opacity-80">
                        3/3 na rota
                      </span>
                      <span>{route.tier3Desc}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {route.members.map(({ def, isOwned, isInActiveTeam }) => (
                      <div
                        key={def.id}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[12px] border-2 text-xs ${
                          isInActiveTeam
                            ? 'bg-[var(--panel)] text-[var(--text)] border-[var(--primary)]'
                            : isOwned
                              ? 'bg-[var(--bg-deep)] text-[var(--text)] border-[var(--ink)]'
                              : 'bg-[var(--bg-deep)] text-[var(--text-muted)] border-[var(--ink)] opacity-65'
                        }`}
                      >
                        <CreatureImage
                          characterId={def.id}
                          name={def.name}
                          size={28}
                          className="rounded-lg shrink-0"
                        />
                        <div className="min-w-0 leading-tight">
                          <span className="font-bold block">{def.name}</span>
                          <span
                            className={`text-[10px] font-bold block ${
                              isInActiveTeam ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {isInActiveTeam
                              ? 'Na equipe'
                              : isOwned
                                ? 'Reserva'
                                : def.isCapturableArchetype
                                  ? 'Capturável'
                                  : 'Bloqueado'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <footer className="flex flex-col sm:flex-row items-center justify-between gap-2.5 px-4 py-3 sm:px-6 border-t-[3px] border-[var(--ink)] bg-[var(--panel-dark)]">
          <span className="text-xs text-[var(--text-muted)]">
            Troque os 6 titulares no Elenco para testar combinações antes da batalha.
          </span>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <GameButton
              variant="primary"
              size="md"
              styleVariant="sleek"
              onClick={() => {
                onClose();
                onOpenRoster();
              }}
              icon={<Users className="w-4 h-4 shrink-0" />}
              className="w-full sm:w-auto"
            >
              Ajustar no Elenco
            </GameButton>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default SynergiesModal;
