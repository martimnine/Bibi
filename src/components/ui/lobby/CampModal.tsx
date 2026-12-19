import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import {
  FieldCentelhaIcon,
  FieldCodexTomeIcon,
  FieldShieldIcon,
  FieldStarIcon,
} from '../icons/FieldNotebookIcons';
import {
  CAMP_FORMS_CONFIG,
  CAMP_GUARDIANS_LIST,
  type CampCharacterFormsConfig,
  type CampFormLevel,
  type CampFormTierConfig,
} from '../../../game/data/campFormsConfig';
import { getCharacterDef } from '../../../game/rules';
import { useCreatureFormPreview } from '../../../three/creatureThumbnailRenderer';
import type { OwnedUnit } from '../../../types/game';
import { LoreCodexContent } from './LoreCodexModal';
import { Badge, GameButton, ResourcePill, StrokeText } from '../kit';

interface CampModalProps {
  open: boolean;
  centelhas: number;
  unlockedForms: Record<string, number[]>;
  activeForms: Record<string, number>;
  ownedUnits: OwnedUnit[];
  onUnlockForm: (characterId: string, starLevel: number, cost: number) => void;
  onSelectForm: (characterId: string, starLevel: number) => void;
  onClose: () => void;
}

interface GuardianSelectorCardProps {
  guardian: CampCharacterFormsConfig;
  activeLevel: number;
  unlockedCount: number;
  isSelected: boolean;
  onSelect: (characterId: string) => void;
  onKeyDown: (
    e: React.KeyboardEvent<HTMLButtonElement>,
    characterId: string,
  ) => void;
}

const GuardianSelectorCard: React.FC<GuardianSelectorCardProps> = ({
  guardian,
  activeLevel,
  unlockedCount,
  isSelected,
  onSelect,
  onKeyDown,
}) => {
  const previewSrc = useCreatureFormPreview(guardian.characterId, activeLevel);

  return (
    <button
      type="button"
      role="button"
      tabIndex={0}
      aria-label={`Selecionar Guardião ${guardian.name}`}
      aria-pressed={isSelected}
      onClick={() => onSelect(guardian.characterId)}
      onKeyDown={(e) => onKeyDown(e, guardian.characterId)}
      className={`w-full min-h-[56px] appearance-none text-left text-[var(--text)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--primary)] p-3 rounded-[16px] border-[3px] cursor-pointer transition-transform active:translate-y-[2px] flex flex-col gap-2 ${
        isSelected
          ? 'bg-[var(--bg-mid)] border-[var(--primary)]'
          : 'bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[var(--ink)]'
      }`}
      style={{ boxShadow: '0 4px 0 var(--ink)' }}
    >
      <div className="flex items-center justify-between w-full gap-1.5">
        <span
          className={`text-[10px] font-bold uppercase truncate ${
            guardian.accentTone === 'secondary'
              ? 'text-[var(--secondary)]'
              : 'text-[var(--primary)]'
          }`}
        >
          GUARDIÃO · {guardian.name.toUpperCase()}
        </span>
        <Badge tone={unlockedCount > 1 ? 'primary' : 'secondary'}>
          {activeLevel}★ Ativa
        </Badge>
      </div>
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-11 h-11 rounded-[12px] bg-[var(--bg-deep)] border-2 border-[var(--ink)] overflow-hidden shrink-0 flex items-center justify-center">
          <img
            src={previewSrc ?? undefined}
            alt={guardian.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = 'none';
            }}
          />
        </div>
        <div className="min-w-0">
          <div
            className="font-kit-display text-sm text-[var(--text)] truncate"
            style={{ textShadow: '0 1.5px 0 var(--ink)' }}
          >
            {guardian.name} (V{activeLevel})
          </div>
          <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 leading-snug">
            {guardian.subtitle}
          </p>
        </div>
      </div>
    </button>
  );
};

interface FormTierCardProps {
  characterId: string;
  tier: CampFormTierConfig;
  isUnlocked: boolean;
  isActive: boolean;
  centelhas: number;
  onSelectForm: (characterId: string, starLevel: number) => void;
  onAttemptUnlock: (characterId: string, starLevel: number, cost: number) => void;
}

const TIER_BADGE_META: Record<
  CampFormLevel,
  { label: string; tone: 'secondary' | 'primary' | 'dark' }
> = {
  1: { label: '1★ INICIAL', tone: 'secondary' },
  2: { label: '2★ EVOLUÇÃO', tone: 'primary' },
  3: { label: '3★ ÁPICE', tone: 'dark' },
};

const FormTierCard: React.FC<FormTierCardProps> = ({
  characterId,
  tier,
  isUnlocked,
  isActive,
  centelhas,
  onSelectForm,
  onAttemptUnlock,
}) => {
  const formSrc = useCreatureFormPreview(characterId, tier.formLevel);
  const badgeMeta = TIER_BADGE_META[tier.formLevel];
  const formattedCost = tier.unlockCostCentelhas.toLocaleString('pt-BR');

  return (
    <div
      className={`p-4 rounded-[18px] border-[3px] flex flex-col justify-between ${
        isActive
          ? 'bg-[var(--bg-mid)] border-[var(--primary)]'
          : isUnlocked
          ? 'bg-[var(--panel-dark)] border-[var(--ink)]'
          : 'bg-[var(--bg-deep)] border-[var(--ink)] opacity-90'
      }`}
      style={{ boxShadow: '0 4px 0 var(--ink)' }}
    >
      <div className="space-y-3">
        <div className="w-full h-24 rounded-[12px] bg-[var(--bg-deep)] border-2 border-[var(--ink)] overflow-hidden flex items-center justify-center mb-2">
          <img
            src={formSrc ?? undefined}
            alt={`Forma ${tier.formLevel}★`}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = 'none';
            }}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <Badge tone={badgeMeta.tone}>{badgeMeta.label}</Badge>
          {isActive && (
            <Badge tone="success">
              <Check className="w-3 h-3" /> ATIVA
            </Badge>
          )}
        </div>
        <div>
          <div
            className="font-kit-display text-base text-[var(--text)]"
            style={{ textShadow: '0 1.5px 0 var(--ink)' }}
          >
            {tier.formTitle}
          </div>
          {tier.formLevel > 1 && (
            <div className="text-[11px] font-bold text-[var(--primary)] mt-0.5 flex items-center gap-1">
              <FieldStarIcon className="w-3 h-3 shrink-0" />
              <span>Poder: {tier.powerName}</span>
            </div>
          )}
        </div>
        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          {tier.description}
        </p>
      </div>

      <div className="pt-4 mt-4 border-t-2 border-[var(--ink)] flex items-center justify-between gap-2">
        {isUnlocked ? (
          <>
            <span className="text-xs text-[var(--success)] font-bold">
              DESBLOQUEADO
            </span>
            {!isActive && (
              <GameButton
                variant="secondary"
                size="md"
                styleVariant="sleek"
                onClick={() => onSelectForm(characterId, tier.formLevel)}
                className="!text-xs !px-3 min-h-[44px]"
              >
                Selecionar (Grátis)
              </GameButton>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-1 text-xs font-bold text-[var(--primary)] tabular-nums">
              <FieldCentelhaIcon className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>{formattedCost} Centelhas</span>
            </div>
            <GameButton
              variant="primary"
              size="md"
              styleVariant="sleek"
              disabled={centelhas < tier.unlockCostCentelhas}
              onClick={() =>
                onAttemptUnlock(
                  characterId,
                  tier.formLevel,
                  tier.unlockCostCentelhas,
                )
              }
              className="!text-xs !px-3 min-h-[44px]"
            >
              Desbloquear
            </GameButton>
          </>
        )}
      </div>
    </div>
  );
};

export const CampModal: React.FC<CampModalProps> = ({
  open,
  centelhas,
  unlockedForms,
  activeForms,
  ownedUnits,
  onUnlockForm,
  onSelectForm,
  onClose,
}) => {
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>('cipoalho');
  const [activeSection, setActiveSection] = useState<'camp' | 'lore'>('camp');
  const [confirmTarget, setConfirmTarget] = useState<{
    characterId: string;
    starLevel: number;
    cost: number;
  } | null>(null);

  if (!open) return null;

  const selectedGuardian =
    CAMP_FORMS_CONFIG[selectedCharacterId] ?? CAMP_GUARDIANS_LIST[0];
  const activeCharUnlocked = unlockedForms[selectedGuardian.characterId] || [1];
  const activeCharActive = activeForms[selectedGuardian.characterId] || 1;

  const capturedUnits = ownedUnits.filter((u) => u.capturedFromWave !== undefined);

  const handleAttemptUnlock = (characterId: string, starLevel: number, cost: number) => {
    const unlocked = unlockedForms[characterId] || [1];
    if (unlocked.includes(starLevel)) {
      onSelectForm(characterId, starLevel);
      return;
    }
    if (centelhas >= cost) {
      setConfirmTarget({ characterId, starLevel, cost });
    }
  };

  const handleConfirmPurchase = () => {
    if (!confirmTarget) return;
    onUnlockForm(confirmTarget.characterId, confirmTarget.starLevel, confirmTarget.cost);
    setConfirmTarget(null);
  };

  const handleGuardianCardKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    characterId: string,
  ) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedCharacterId(characterId);
    }
  };

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[var(--bg-deep)]/90 overflow-y-auto overscroll-contain custom-scroll"
      role="dialog"
      aria-modal="true"
      aria-label="Acampamento de Bibitopia"
    >
      <div
        className="btd-modal-bounce w-full max-w-5xl max-h-[92dvh] overflow-y-auto overscroll-contain custom-scroll rounded-[20px] border-[3px] border-[var(--ink)] bg-[var(--panel)] text-[var(--text)] font-kit-body flex flex-col relative"
        style={{ boxShadow: '0 8px 0 var(--ink)' }}
      >
        {/* Top Header Banner */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-8 py-4 sm:py-5 border-b-[3px] border-[var(--ink)] bg-[var(--panel-dark)]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-[12px] bg-[var(--primary)] text-[var(--ink)] border-[3px] border-[var(--ink)] shrink-0">
              <FieldCentelhaIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[var(--primary)] truncate">
                ACAMPAMENTO DE BIBITOPIA · FORMAS E PODERES
              </div>
              <StrokeText as="h2" className="text-xl sm:text-2xl truncate">
                Acampamento e Evolução de Poderes
              </StrokeText>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <ResourcePill
              icon={<FieldCentelhaIcon className="w-4 h-4 text-[var(--ink)]" />}
              value={centelhas}
              label="CENTELHAS"
              accentColor="var(--primary)"
            />

            <GameButton
              variant="danger"
              size="md"
              styleVariant="sleek"
              onClick={onClose}
              aria-label="Fechar acampamento"
              className="!px-3 !min-w-[48px] min-h-[44px]"
            >
              <X className="w-5 h-5" />
            </GameButton>
          </div>
        </div>

        {/* Section Tabs: Formas & Poderes | Crônicas de Altaluz */}
        <div
          className="flex items-center gap-2 px-5 sm:px-8 py-2.5 border-b-[3px] border-[var(--ink)] bg-[var(--bg-deep)] shrink-0"
          role="tablist"
          aria-label="Abas do Acampamento"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'camp'}
            onClick={() => setActiveSection('camp')}
            className={`min-h-[48px] px-4 py-1.5 rounded-[12px] font-kit-display text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer border-[3px] border-[var(--ink)] transition-transform active:translate-y-[3px] ${
              activeSection === 'camp'
                ? 'bg-[var(--primary)] text-[var(--text)]'
                : 'bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] text-[var(--text)]'
            }`}
            style={{
              boxShadow:
                activeSection === 'camp'
                  ? '0 4px 0 var(--primary-shadow), 0 6px 0 var(--ink)'
                  : '0 4px 0 var(--ink)',
              textShadow: '0 1.5px 0 var(--ink)',
            }}
          >
            <FieldCentelhaIcon className="w-4 h-4 shrink-0" />
            <span>Formas & Poderes</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'lore'}
            onClick={() => setActiveSection('lore')}
            className={`min-h-[48px] px-4 py-1.5 rounded-[12px] font-kit-display text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer border-[3px] border-[var(--ink)] transition-transform active:translate-y-[3px] ${
              activeSection === 'lore'
                ? 'bg-[var(--primary)] text-[var(--text)]'
                : 'bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] text-[var(--text)]'
            }`}
            style={{
              boxShadow:
                activeSection === 'lore'
                  ? '0 4px 0 var(--primary-shadow), 0 6px 0 var(--ink)'
                  : '0 4px 0 var(--ink)',
              textShadow: '0 1.5px 0 var(--ink)',
            }}
          >
            <FieldCodexTomeIcon className="w-4 h-4 shrink-0" />
            <span>Crônicas de Altaluz</span>
          </button>
        </div>

        {/* Modal Body Content */}
        <div className="p-5 sm:p-8 space-y-6 overflow-y-auto overscroll-contain custom-scroll">
          {activeSection === 'lore' ? (
            <LoreCodexContent />
          ) : (
            <>
              {/* Elenco Overview Section */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <StrokeText as="h3" strokeWidth={1.5} className="text-lg flex items-center gap-2">
                    <FieldShieldIcon className="w-4 h-4 text-[var(--secondary)] inline-block mr-2" />
                    <span>Elenco Atual e Guardiões ({CAMP_GUARDIANS_LIST.length})</span>
                  </StrokeText>
                </div>

                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[280px] overflow-y-auto pr-1 custom-scroll"
                  role="group"
                  aria-label="Seletor de Guardiões"
                >
                  {CAMP_GUARDIANS_LIST.map((guardian) => (
                    <GuardianSelectorCard
                      key={guardian.characterId}
                      guardian={guardian}
                      activeLevel={activeForms[guardian.characterId] || 1}
                      unlockedCount={(unlockedForms[guardian.characterId] || [1]).length}
                      isSelected={selectedGuardian.characterId === guardian.characterId}
                      onSelect={setSelectedCharacterId}
                      onKeyDown={handleGuardianCardKeyDown}
                    />
                  ))}
                </div>

                {/* Captured Creatures Summary */}
                {capturedUnits.length > 0 && (
                  <div className="pt-2">
                    <div className="text-xs font-bold text-[var(--secondary)] uppercase mb-2">
                      Criaturas Capturadas em Batalha ({capturedUnits.length})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {capturedUnits.map((u) => (
                        <div
                          key={u.instanceId}
                          className="px-3 py-1.5 rounded-[12px] bg-[var(--panel-dark)] border-2 border-[var(--ink)] text-xs flex items-center gap-2"
                        >
                          <span className="font-kit-display text-[var(--text)]">
                            {getCharacterDef(u.characterId).name}
                          </span>
                          <span className="font-bold text-[var(--primary)]">{u.starLevel}★</span>
                          {u.capturedFromWave && (
                            <span className="text-[10px] text-[var(--text-muted)]">
                              (Onda {u.capturedFromWave})
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Form Evolution Selector */}
              <section className="space-y-4 pt-3 border-t-[3px] border-[var(--ink)]">
                <div className="flex items-center justify-between">
                  <div>
                    <StrokeText as="h3" strokeWidth={1.5} className="text-lg flex items-center gap-2">
                      <FieldCentelhaIcon className="w-4 h-4 text-[var(--primary)] inline-block mr-2 shrink-0" />
                      <span>Árvore de Formas · {selectedGuardian.name}</span>
                    </StrokeText>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      Desbloqueie formas permanentes com Centelhas. Alternar entre formas já desbloqueadas é totalmente gratuito!
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {([1, 2, 3] as const).map((level) => {
                    const tier = selectedGuardian.tiers[level];
                    return (
                      <FormTierCard
                        key={`${selectedGuardian.characterId}-${level}`}
                        characterId={selectedGuardian.characterId}
                        tier={tier}
                        isUnlocked={activeCharUnlocked.includes(level)}
                        isActive={activeCharActive === level}
                        centelhas={centelhas}
                        onSelectForm={onSelectForm}
                        onAttemptUnlock={handleAttemptUnlock}
                      />
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-5 sm:px-8 py-4 border-t-[3px] border-[var(--ink)] bg-[var(--panel-dark)] flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs text-[var(--text-muted)]">
            As formas desbloqueadas permanecem salvas permanentemente no seu diário de campo.
          </span>
          <GameButton
            variant="secondary"
            size="md"
            styleVariant="sleek"
            onClick={onClose}
            className="min-h-[44px]"
          >
            Voltar ao Lobby
          </GameButton>
        </div>

        {/* Confirmation Modal Overlay */}
        {confirmTarget && (
          <div className="absolute inset-0 z-50 bg-[var(--bg-deep)]/90 flex items-center justify-center p-4">
            <div
              className="w-full max-w-md p-6 rounded-[20px] bg-[var(--panel)] border-[3px] border-[var(--ink)] text-center space-y-4"
              style={{ boxShadow: '0 8px 0 var(--ink)' }}
            >
              <div className="mx-auto w-11 h-11 rounded-[14px] bg-[var(--primary)] border-[3px] border-[var(--ink)] flex items-center justify-center text-[var(--ink)]">
                <FieldCentelhaIcon className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <StrokeText as="h3" strokeWidth={1.5} className="text-xl">
                  Confirmar Desbloqueio da Forma {confirmTarget.starLevel}★?
                </StrokeText>
                <p className="text-xs text-[var(--text-muted)]">
                  Custo: {confirmTarget.cost.toLocaleString('pt-BR')} Centelhas. Após o desbloqueio permanente, você poderá alternar para esta forma gratuitamente a qualquer momento.
                </p>
              </div>

              <div className="p-3 rounded-[12px] bg-[var(--panel-dark)] border-2 border-[var(--ink)] text-xs flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Saldo após a compra:</span>
                <span className="font-kit-display text-[var(--primary)] tabular-nums">
                  {centelhas} → {centelhas - confirmTarget.cost} Centelhas
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <GameButton
                  variant="secondary"
                  size="md"
                  styleVariant="sleek"
                  onClick={() => setConfirmTarget(null)}
                  className="min-h-[44px]"
                >
                  Voltar
                </GameButton>
                <GameButton
                  variant="primary"
                  size="md"
                  styleVariant="sleek"
                  onClick={handleConfirmPurchase}
                  className="min-h-[44px]"
                >
                  Confirmar Compra
                </GameButton>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
