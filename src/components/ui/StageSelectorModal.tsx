import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Play } from 'lucide-react';
import { FieldStageBookmarkIcon } from './icons/FieldNotebookIcons';
import { CHAPTER_META, STAGE_ORDER, STAGES } from '../../game/constants';
import type { ActNumber, StageId } from '../../types/game';
import { StageMiniPreview } from './StageMiniPreview';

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
      className="btd-backdrop-fade fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[#201336]/85 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Caderno de Rotas • Seletor de Fases"
    >
      <div className="btd-modal-bounce w-full max-w-[1440px] max-h-[92dvh] flex flex-col justify-between bg-[#F3E9D2] text-[#30204E] rounded-2xl sm:rounded-3xl border-[2.5px] border-[#30204E] shadow-[5px_7px_0_#201336] overflow-hidden">
        {/* Top Header */}
        <header className="flex items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-4 bg-[#30204E] text-[#F3E9D2] border-b-2 border-[#30204E] shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Voltar para a tela anterior"
              className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#5B3A92] hover:bg-[#B9A5E8] hover:text-[#30204E] border-2 border-[#B9A5E8]/40 text-[#F3E9D2] font-display font-extrabold text-xs sm:text-sm cursor-pointer active:translate-x-[1px] active:translate-y-[1px] transition-all shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Início</span>
            </button>

            <div className="min-w-0">
              <span className="font-mono text-[10px] sm:text-xs text-[#B9A5E8] uppercase font-bold block truncate">
                CADERNO DE ROTAS
              </span>
              <h1 className="font-display text-base sm:text-xl md:text-2xl font-extrabold text-[#F3E9D2] leading-tight truncate">
                Seletor de Fases • 50 Fases
              </h1>
            </div>
          </div>

          <span className="font-mono text-[11px] sm:text-xs px-2.5 sm:px-3.5 py-1 rounded-full bg-[#5B3A92] border border-[#B9A5E8]/40 text-[#F3E9D2] font-bold shrink-0">
            <span className="hidden sm:inline">FASES 01–50 EM </span>5 CAPÍTULOS
          </span>
        </header>

        <div className="flex-1 flex flex-col gap-3 sm:gap-4 p-3 sm:p-5 md:p-6 overflow-hidden">
          {/* 5 Chapters Navigation Tabs */}
          <nav
            className="flex items-center gap-1.5 sm:gap-2.5 overflow-x-auto overscroll-contain custom-scroll pb-1 shrink-0"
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
                  className={`min-h-[48px] px-3 sm:px-4 py-1.5 rounded-xl text-xs sm:text-sm font-display font-extrabold whitespace-nowrap transition-all cursor-pointer shrink-0 border-2 ${
                    isSelected
                      ? 'bg-[#5B3A92] text-[#F3E9D2] border-[#30204E] shadow-[2px_3px_0_#30204E]'
                      : 'bg-[#FFFFFF] text-[#30204E] border-[#30204E]/25 hover:border-[#30204E]'
                  }`}
                >
                  <span>{chapterTitle}</span>{' '}
                  <span className="font-mono text-xs opacity-85">
                    ({startNum}–{endNum})
                  </span>
                </button>
              );
            })}
          </nav>

          {/* 10-Stage Grid for Selected Chapter (Mobile 2 cols, Desktop 5 cols) */}
          <main className="grid grid-cols-2 md:grid-cols-5 gap-2.5 sm:gap-3.5 flex-1 overflow-y-auto overscroll-contain custom-scroll pr-1">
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
                  className={`rounded-xl sm:rounded-2xl border-2 p-2.5 sm:p-3 flex flex-col justify-between text-left transition-all ${
                    isLocked
                      ? 'bg-[#E5DEC9] border-[#30204E]/25 opacity-65 cursor-not-allowed'
                      : isSelected
                        ? 'bg-[#FFFFFF] border-[#30204E] shadow-[3px_4px_0_#30204E] ring-2 ring-[#E8A317] cursor-pointer'
                        : 'bg-[#FFFFFF] border-[#30204E]/35 hover:border-[#30204E] hover:shadow-[2px_3px_0_#30204E] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5 w-full">
                    <span className="font-mono text-[10px] sm:text-xs font-bold text-[#5B3A92] uppercase truncate">
                      {CHAPTER_TITLES[stage.actNumber]}
                    </span>
                    {isLocked ? (
                      <span
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#30204E]/15 text-[#30204E] shrink-0"
                        title="Fase bloqueada"
                      >
                        <Lock className="w-3 h-3 shrink-0" />
                      </span>
                    ) : isSelected ? (
                      <span
                        className="w-2.5 h-2.5 rounded-full bg-[#E8A317] border border-[#30204E] shrink-0"
                        title="Fase Selecionada"
                      />
                    ) : isCleared ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5B3A92] shrink-0" />
                    ) : isNext ? (
                      <FieldStageBookmarkIcon className="w-3.5 h-3.5 text-[#E8A317] shrink-0" />
                    ) : null}
                  </div>

                  {/* Tactical Stage Mini Preview */}
                  <div
                    className={`my-1 h-20 sm:h-24 w-full rounded-lg bg-[#F3E9D2] border overflow-hidden flex items-center justify-center p-1 ${
                      isLocked
                        ? 'border-[#30204E]/20 grayscale'
                        : 'border-[#30204E]/30'
                    }`}
                  >
                    <StageMiniPreview
                      stage={stage}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="mt-1.5 flex flex-col gap-0.5 w-full">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono-num text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-[#5B3A92]">
                        Fase {stageNumFormatted}
                      </span>
                      {isLocked ? (
                        <span className="font-mono text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-[#30204E]/15 text-[#30204E] font-bold shrink-0">
                          BLOQUEADA
                        </span>
                      ) : isSelected ? (
                        <span className="font-mono text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-[#30204E] text-[#E8A317] font-bold shrink-0">
                          ATIVA
                        </span>
                      ) : null}
                    </div>
                    <h2 className="font-display font-extrabold text-xs sm:text-sm text-[#30204E] leading-snug">
                      {stage.name}
                    </h2>
                    <p className="font-mono-num text-[10px] sm:text-xs font-semibold text-[#5E5370]">
                      {stage.waves.length} ondas
                    </p>
                  </div>
                </button>
              );
            })}
          </main>
        </div>

        {/* Bottom Footer Actions */}
        <footer className="flex flex-col sm:flex-row items-center justify-between gap-2.5 px-3 py-3 sm:px-6 border-t-2 border-[#30204E] bg-[#FFFFFF] shrink-0">
          <span className="font-sans text-xs sm:text-sm text-[#5E5370] text-center sm:text-left">
            Selecionada:{' '}
            <strong className="text-[#30204E]">
              Fase {activeStageNum} — {activeStage.name}
            </strong>{' '}
            ({activeStage.waves.length} ondas)
          </span>

          <button
            type="button"
            data-confirm-stage="true"
            disabled={isActiveLocked}
            onClick={() => handleConfirmStage(selectedStageId)}
            className="w-full sm:w-auto min-h-[48px] px-6 py-2.5 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] disabled:bg-[#E5E0D5] disabled:text-[#5E5370] text-[#30204E] border-2 border-[#30204E] font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-[3px_4px_0_#30204E] active:translate-x-[1px] active:translate-y-[1px] transition-transform"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>Começar Fase {activeStageNum}</span>
          </button>
        </footer>
      </div>
    </div>
  );
};
