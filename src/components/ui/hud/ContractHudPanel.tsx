import React, { useEffect, useState } from 'react';
import { Check, Landmark, Shield, X } from 'lucide-react';
import {
  FieldCaptureSealIcon,
  FieldCoinIcon,
  FieldContractIcon,
} from '../icons/FieldNotebookIcons';
import { Badge, GameButton, Panel, StrokeText } from '../kit';
import { computeContractBonus } from '../../../game/data/pactarioConfig';
import { CreatureImage } from '../../../game/creatureArt';
import type { ContractOffer, PactarioFieldStatus } from '../../../types/game';

interface ContractHudPanelProps {
  offer: ContractOffer | null;
  fieldStatus: PactarioFieldStatus;
  currentGold: number;
  onActivate: (chosenBet: number) => void;
  onClose: () => void;
}

export const ContractHudPanel: React.FC<ContractHudPanelProps> = ({
  offer,
  fieldStatus,
  currentGold,
  onActivate,
  onClose,
}) => {
  const [chosenBet, setChosenBet] = useState<number>(offer?.selectedBet ?? 10);

  useEffect(() => {
    if (offer) {
      setChosenBet(offer.selectedBet);
    }
  }, [offer]);

  const isPactarioReady = fieldStatus === 'active';
  const bonus = offer ? computeContractBonus(chosenBet) : 0;
  const totalPayout = offer ? chosenBet + bonus : 0;
  const canAfford = Boolean(
    isPactarioReady &&
      offer &&
      offer.availableBets.includes(chosenBet) &&
      currentGold >= chosenBet,
  );

  return (
    <div
      role="region"
      aria-label="Painel de contrato do Pactário"
      className="pointer-events-auto w-[min(92vw,324px)]"
    >
      <Panel
        title={
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="shrink-0 w-9 h-9 rounded-xl bg-[var(--panel)] border-2 border-[var(--ink)] flex items-center justify-center overflow-hidden">
                <CreatureImage
                  characterId="pactario"
                  name="Pactário"
                  tipo="icone"
                  size={32}
                  fallbackColor="var(--panel-dark)"
                />
              </div>
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 font-kit-body text-[10px] font-bold uppercase tracking-wider text-[var(--primary)]">
                  <FieldContractIcon className="w-3 h-3 shrink-0" />
                  <span>
                    {offer ? `Contrato · Onda ${offer.waveNumber}` : 'Pactário'}
                  </span>
                </div>
                <StrokeText as="h3" className="text-sm truncate" strokeWidth={1.5}>
                  {offer ? offer.title : 'Contrato Indisponível'}
                </StrokeText>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel de contrato"
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-[12px] bg-[var(--panel)] hover:bg-[var(--secondary)] text-[var(--text)] border-[3px] border-[var(--ink)] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              style={{ boxShadow: '0 3px 0 var(--ink)' }}
            >
              <X className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </div>
        }
      >
        <div className="space-y-2.5">
          {!isPactarioReady ? (
            <div className="rounded-[12px] bg-[var(--panel-dark)] border-[2px] border-[var(--danger)] px-3 py-2 text-xs font-kit-body text-[var(--text)] leading-snug">
              {fieldStatus === 'incapacitated'
                ? 'Pactário está incapacitado. Contratos reativam automaticamente quando ele voltar ao campo.'
                : 'Pactário precisa estar posicionado e ativo no mapa para firmar contratos.'}
            </div>
          ) : !offer ? (
            <div className="rounded-[12px] bg-[var(--panel-dark)] border-[2px] border-[var(--ink)] px-3 py-2 text-xs font-kit-body text-[var(--text-muted)] leading-snug">
              Nenhum contrato disponível no momento (ouro mínimo: 10 Ouro).
            </div>
          ) : (
            <>
              <div className="rounded-[12px] bg-[var(--panel-dark)] border-[2px] border-[var(--ink)] px-2.5 py-2 text-xs font-kit-body font-bold text-[var(--text)] leading-snug flex items-center gap-2">
                <span
                  className="shrink-0 w-7 h-7 rounded-lg bg-[var(--panel)] border-2 border-[var(--ink)] flex items-center justify-center text-[var(--primary)]"
                  aria-hidden="true"
                >
                  {offer.type === 'farol_sob_controle' ? (
                    <Landmark className="w-4 h-4 text-[var(--primary)]" strokeWidth={2.5} />
                  ) : offer.type === 'equipe_de_pe' ? (
                    <Shield className="w-4 h-4 text-[var(--secondary)]" strokeWidth={2.5} />
                  ) : (
                    <FieldCaptureSealIcon className="w-4 h-4 text-[var(--success)]" />
                  )}
                </span>
                <span>{offer.conditionDescription}</span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-kit-body">
                  <span className="font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Aposta
                  </span>
                  <Badge tone="success">
                    Prêmio {totalPayout} Ouro (+{bonus})
                  </Badge>
                </div>

                <div
                  className="grid grid-cols-3 gap-1.5"
                  role="radiogroup"
                  aria-label="Opções de aposta do contrato"
                >
                  {offer.availableBets.map((bet) => {
                    const selected = bet === chosenBet;
                    return (
                      <button
                        key={bet}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-bet={bet}
                        onClick={() => setChosenBet(bet)}
                        className={`min-h-[48px] px-2 rounded-[12px] font-kit-display text-sm border-[3px] border-[var(--ink)] transition-transform active:translate-y-[2px] cursor-pointer flex items-center justify-center gap-1 ${
                          selected
                            ? 'bg-[var(--primary)] text-[var(--ink)]'
                            : 'bg-[var(--panel-dark)] hover:bg-[var(--secondary)]/30 text-[var(--text)]'
                        }`}
                        style={{ boxShadow: '0 3px 0 var(--ink)' }}
                      >
                        <FieldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{bet}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <GameButton
                variant="primary"
                size="md"
                styleVariant="sleek"
                disabled={!canAfford}
                onClick={() => onActivate(chosenBet)}
                icon={<Check className="w-4 h-4" strokeWidth={2.5} />}
                className="w-full"
              >
                Ativar contrato ({chosenBet} Ouro)
              </GameButton>
            </>
          )}
        </div>
      </Panel>
    </div>
  );
};
