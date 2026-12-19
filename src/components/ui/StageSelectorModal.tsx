import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, LayoutGrid, Lock, Map as MapIcon, Play } from 'lucide-react';
import { FieldStageBookmarkIcon } from './icons/FieldNotebookIcons';
import { CHAPTER_META, STAGE_ORDER, STAGES } from '../../game/constants';
import type { ActNumber, StageId } from '../../types/game';
import { StageMiniPreview } from './StageMiniPreview';
import { FloatingIslandsMap } from './lobby/FloatingIslandsMap';
import { Badge, GameButton, StrokeText } from './kit';

interface StageSelectorModalProps {
  open: boolean;
  currentStageId: StageId;
  maxUnlockedIndex: number;
  actionLabel?: string;
  onSelectStage: (stageId: StageId) => void;
  onClose: () => void;
}

const CHAPTER_TITLES: Record<ActNumber, string> = {
  1: 'Vale Clássico',
  2: 'Cumes Nevados',
  3: 'Bosques Ancestrais',
  4: 'Ermos Rochosos',
  5: 'Terras Lendárias',
};

export const StageSelectorModal: React.FC<StageSelectorModalProps> = ({
  open,
  currentStageId,
  maxUnlockedIndex,
  onSelectStage,
  onClose,
}) => {
  const [selectedStageId, setSelectedStageId] = useState<StageId>(currentStageId);

  const initialChapter: ActNumber = STAGES[currentStageId]?.actNumber ?? 1;
  const [selectedChapter, setSelectedChapter] =
    useState<ActNumber>(initialChapter);
  const [viewMode, setViewMode] = useState<'islands' | 'grid'>('islands');

  useEffect(() => {
    setSelectedStageId(currentStageId);
    setSelectedChapter(STAGES[currentStageId]?.actNumber ?? 1);
  }, [currentStageId, open]);

  const chapterStages = useMemo(() => {
    return STAGE_ORDER.map((id) => STAGES[id]).filter(
      (s) => s.actNumber === selectedChapter,
    );
  }, [selectedChapter]);

  const activeStage = STAGES[selectedStageId] ?? STAGES[currentStageId];
  const activeStageNum = String(activeStage.mapIndex).padStart(2, '0');
  const activeOrderIdx = STAGE_ORDER.indexOf(activeStage.id);
  const isActiveLocked = activeOrderIdx > maxUnlockedIndex;

  if (!open) return null;

  const handleConfirmStage = (stageId: StageId) => {
    const orderIdx = STAGE_ORDER.indexOf(stageId);
    if (orderIdx > maxUnlockedIndex) return;
    onSelectStage(stageId);
    onClose();
  };

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[var(--bg-deep)]/90 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Caderno de Rotas • Seletor de Fases"
    >
      <div
        className="btd-modal-bounce w-full max-w-[1440px] max-h-[92dvh] flex flex-col justify-between bg-[var(--panel)] text-[var(--text)] font-kit-body rounded-[20px] border-[3px] border-[var(--ink)] overflow-hidden"
        style={{ boxShadow: '0 8px 0 var(--ink)' }}
      >
        {/* Top Header */}
        <header className="flex items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-4 bg-[var(--panel-dark)] text-[var(--text)] border-b-[3px] border-[var(--ink)] shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <GameButton
              variant="secondary"
              size="md"
              styleVariant="sleek"
              onClick={onClose}
              aria-label="Voltar para a tela anterior"
              icon={<ArrowLeft className="w-4 h-4 shrink-0" />}
              className="shrink-0"
            >
              <span className="hidden sm:inline">Início</span>
            </GameButton>

            <div className="min-w-0">
              <span className="text-[10px] sm:text-xs text-[var(--text-muted)] uppercase font-bold tracking-wider block truncate">
                CADERNO DE ROTAS
              </span>
              <StrokeText
                as="h1"
                className="text-base sm:text-xl md:text-2xl leading-tight truncate"
              >
                Seletor de Fases • 50 Fases
              </StrokeText>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="inline-flex items-center rounded-[12px] border-[3px] border-[var(--ink)] bg-[var(--bg-deep)] p-0.5"
              role="group"
              aria-label="Modo de visualização das fases"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'islands'}
                onClick={() => setViewMode('islands')}
                className={`min-h-[40px] px-2.5 sm:px-3 rounded-[9px] inline-flex items-center gap-1.5 text-xs font-kit-display transition-colors cursor-pointer ${
                  viewMode === 'islands'
                    ? 'bg-[var(--primary)] text-[var(--ink)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Mapa de Ilhas</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={`min-h-[40px] px-2.5 sm:px-3 rounded-[9px] inline-flex items-center gap-1.5 text-xs font-kit-display transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[var(--primary)] text-[var(--ink)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Grade</span>
              </button>
            </div>

            <Badge tone="primary" className="hidden md:inline-flex shrink-0">
              FASES 01–50 EM 5 CAPÍTULOS
            </Badge>
          </div>
        </header>

        <div className="flex-1 flex flex-col gap-3 sm:gap-4 p-3 sm:p-5 md:p-6 overflow-hidden">
          {/* 5 Chapters Navigation Tabs */}
          <nav
            className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto overscroll-contain custom-scroll pb-1.5 shrink-0"
            aria-label="Capítulos da campanha"
          >
            {CHAPTER_META.map((chap) => {
              const isSelected = chap.actNumber === selectedChapter;
              const startNum = String((chap.actNumber - 1) * 10 + 1).padStart(2, '0');
              const endNum = String(chap.actNumber * 10).padStart(2, '0');
              const chapterTitle = CHAPTER_TITLES[chap.actNumber];

              return (
                <button
                  key={chap.actNumber}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedChapter(chap.actNumber)}
                  className={`min-h-[48px] px-3.5 sm:px-4 py-1.5 rounded-[12px] text-xs sm:text-sm font-kit-display whitespace-nowrap transition-transform active:translate-y-[3px] cursor-pointer shrink-0 border-[3px] border-[var(--ink)] ${
                    isSelected
                      ? 'bg-[var(--primary)] text-[var(--text)]'
                      : 'bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] text-[var(--text)]'
                  }`}
                  style={{
                    boxShadow: isSelected
                      ? '0 4px 0 var(--primary-shadow), 0 6px 0 var(--ink)'
                      : '0 4px 0 var(--ink)',
                    textShadow: '0 1.5px 0 var(--ink)',
                  }}
                >
                  <span>{chapterTitle}</span>{' '}
                  <span className="text-xs opacity-90 tabular-nums">
                    ({startNum}–{endNum})
                  </span>
                </button>
              );
            })}
          </nav>

          {viewMode === 'islands' ? (
            <FloatingIslandsMap
              chapterStages={chapterStages}
              selectedStageId={selectedStageId}
              maxUnlockedIndex={maxUnlockedIndex}
              onSelectStage={(stageId) => setSelectedStageId(stageId)}
              onConfirmStage={handleConfirmStage}
            />
          ) : (
            /* 10-Stage Grid for Selected Chapter (Mobile 2 cols, Desktop 5 cols) */
            <main className="grid grid-cols-2 md:grid-cols-5 gap-2.5 sm:gap-3.5 flex-1 overflow-y-auto overscroll-contain custom-scroll pr-1 pb-1">
              {chapterStages.map((stage) => {
                const orderIdx = STAGE_ORDER.indexOf(stage.id);
                const isLocked = orderIdx > maxUnlockedIndex;
                const isSelected = !isLocked && stage.id === selectedStageId;
                const isCleared = orderIdx >= 0 && orderIdx < maxUnlockedIndex;
                const isNext = orderIdx === maxUnlockedIndex;
                const stageNumFormatted = String(stage.mapIndex).padStart(2, '0');

                return (
                  <button
                    key={stage.id}
                    type="button"
                    disabled={isLocked}
                    aria-disabled={isLocked}
                    onClick={() => {
                      if (!isLocked) setSelectedStageId(stage.id);
                    }}
                    onDoubleClick={() => {
                      if (!isLocked) handleConfirmStage(stage.id);
                    }}
                    className={`rounded-[16px] border-[3px] p-2.5 sm:p-3 flex flex-col justify-between text-left transition-transform ${
                      isLocked
                        ? 'bg-[var(--bg-deep)] border-[var(--ink)] opacity-60 cursor-not-allowed'
                        : isSelected
                          ? 'bg-[var(--bg-mid)] border-[var(--primary)] ring-2 ring-[var(--primary)] cursor-pointer active:translate-y-[2px]'
                          : 'bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[var(--ink)] cursor-pointer active:translate-y-[2px]'
                    }`}
                    style={{
                      boxShadow: isLocked ? 'none' : '0 4px 0 var(--ink)',
                    }}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5 w-full">
                      <span className="text-[10px] sm:text-xs font-bold text-[var(--text-muted)] uppercase truncate">
                        {CHAPTER_TITLES[stage.actNumber]}
                      </span>
                      {isLocked ? (
                        <span
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[var(--panel)] text-[var(--text-muted)] border border-[var(--ink)] shrink-0"
                          title="Fase bloqueada"
                        >
                          <Lock className="w-3 h-3 shrink-0" />
                        </span>
                      ) : isSelected ? (
                        <span
                          className="w-3 h-3 rounded-full bg-[var(--primary)] border-2 border-[var(--ink)] shrink-0"
                          title="Fase Selecionada"
                        />
                      ) : isCleared ? (
                        <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />
                      ) : isNext ? (
                        <FieldStageBookmarkIcon className="w-4 h-4 text-[var(--primary)] shrink-0" />
                      ) : null}
                    </div>

                    {/* Tactical Stage Mini Preview */}
                    <div
                      className={`my-1 h-20 sm:h-24 w-full rounded-[12px] bg-[var(--bg-deep)] border-2 border-[var(--ink)] overflow-hidden flex items-center justify-center p-1 ${
                        isLocked ? 'grayscale opacity-70' : ''
                      }`}
                    >
                      <StageMiniPreview
                        stage={stage}
                        className="w-full h-full object-contain"
                      />
                    </div>

                    <div className="mt-1.5 flex flex-col gap-0.5 w-full">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-kit-display text-[11px] sm:text-xs uppercase tracking-wide text-[var(--secondary)] tabular-nums">
                          Fase {stageNumFormatted}
                        </span>
                        {isLocked ? (
                          <Badge tone="dark" className="!text-[9px] !px-1.5">
                            BLOQUEADA
                          </Badge>
                        ) : isSelected ? (
                          <Badge tone="primary" className="!text-[9px] !px-1.5">
                            ATIVA
                          </Badge>
                        ) : null}
                      </div>
                      <h2 className="font-kit-display text-xs sm:text-sm text-[var(--text)] leading-snug" style={{ textShadow: '0 1.5px 0 var(--ink)' }}>
                        {stage.name}
                      </h2>
                      <p className="text-[10px] sm:text-xs font-bold text-[var(--text-muted)] tabular-nums">
                        {stage.waves.length} ondas
                      </p>
                    </div>
                  </button>
                );
              })}
            </main>
          )}
        </div>

        {/* Bottom Footer Actions */}
        <footer className="flex flex-col sm:flex-row items-center justify-between gap-2.5 px-3 py-3 sm:px-6 border-t-[3px] border-[var(--ink)] bg-[var(--panel-dark)] shrink-0">
          <span className="text-xs sm:text-sm text-[var(--text-muted)] text-center sm:text-left">
            Selecionada:{' '}
            <strong className="text-[var(--text)] font-kit-display tracking-wide">
              Fase {activeStageNum} — {activeStage.name}
            </strong>{' '}
            ({activeStage.waves.length} ondas)
          </span>

          <GameButton
            variant="primary"
            size="lg"
            styleVariant="sleek"
            data-confirm-stage="true"
            disabled={isActiveLocked}
            onClick={() => handleConfirmStage(selectedStageId)}
            icon={<Play className="w-4 h-4 fill-current shrink-0" />}
            className="w-full sm:w-auto"
          >
            Começar Fase {activeStageNum}
          </GameButton>
        </footer>
      </div>
    </div>
  );
};
