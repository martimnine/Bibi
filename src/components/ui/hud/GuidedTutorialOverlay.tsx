import React from 'react';
import { Badge, GameButton, StrokeText } from '../kit';
import type { PlacedTower, StageId } from '../../../types/game';

export const GUIDED_TUTORIAL_STORAGE_KEY = 'bibitopia_tutorial_done_v1';

export type GuidedTutorialStepId = 1 | 2 | 3;

export interface GuidedTutorialStateInput {
  stageId: StageId;
  selectedTeamUnitId: string | null;
  placedTowersCount: number;
  waveActive: boolean;
  waveIndex: number;
  tutorialDone: boolean;
}

export interface GuidedTutorialStep {
  step: GuidedTutorialStepId;
  text: string;
}

export function readTutorialDoneFromStorage(
  storage?: Pick<Storage, 'getItem'> | null,
): boolean {
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined' && window.localStorage
          ? window.localStorage
          : null;
    if (!target) return false;
    return target.getItem(GUIDED_TUTORIAL_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeTutorialDoneToStorage(
  storage?: Pick<Storage, 'setItem'> | null,
): void {
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined' && window.localStorage
          ? window.localStorage
          : null;
    if (!target) return;
    target.setItem(GUIDED_TUTORIAL_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors (SSR / restricted storage)
  }
}

export function resolveGuidedTutorialStep({
  stageId,
  selectedTeamUnitId,
  placedTowersCount,
  waveActive,
  waveIndex,
  tutorialDone,
}: GuidedTutorialStateInput): GuidedTutorialStep | null {
  if (stageId !== 'kenney-valley' || tutorialDone) {
    return null;
  }

  if (waveActive || waveIndex > 0) {
    return null;
  }

  if (!selectedTeamUnitId && placedTowersCount === 0) {
    return {
      step: 1,
      text: '1/3 · Toque em um Guardião abaixo (ex: Cipoalho) para selecioná-lo.',
    };
  }

  if (Boolean(selectedTeamUnitId) && placedTowersCount === 0) {
    return {
      step: 2,
      text: '2/3 · Toque em um espaço verde do mapa para posicionar seu Guardião.',
    };
  }

  if (placedTowersCount > 0 && !waveActive && waveIndex === 0) {
    return {
      step: 3,
      text: '3/3 · Tudo pronto! Toque em Iniciar Onda 1 para começar a batalha.',
    };
  }

  return null;
}

export interface GuidedTutorialOverlayProps {
  stageId: StageId;
  selectedTeamUnitId: string | null;
  placedTowers: PlacedTower[];
  waveActive: boolean;
  waveIndex: number;
}

export const GuidedTutorialOverlay: React.FC<GuidedTutorialOverlayProps> = ({
  stageId,
  selectedTeamUnitId,
  placedTowers,
  waveActive,
  waveIndex,
}) => {
  const [dismissed, setDismissed] = React.useState<boolean>(() =>
    readTutorialDoneFromStorage(),
  );

  React.useEffect(() => {
    if (readTutorialDoneFromStorage()) {
      setDismissed(true);
    }
  }, []);

  React.useEffect(() => {
    if (
      stageId === 'kenney-valley' &&
      !dismissed &&
      (waveActive || waveIndex > 0)
    ) {
      writeTutorialDoneToStorage();
      setDismissed(true);
    }
  }, [stageId, dismissed, waveActive, waveIndex]);

  const activeStep = resolveGuidedTutorialStep({
    stageId,
    selectedTeamUnitId,
    placedTowersCount: placedTowers.length,
    waveActive,
    waveIndex,
    tutorialDone: dismissed,
  });

  if (!activeStep) {
    return null;
  }

  const handleSkip = () => {
    writeTutorialDoneToStorage();
    setDismissed(true);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="guided-tutorial-overlay"
      className="pointer-events-none w-full flex justify-center px-2 mt-0.5"
    >
      <div
        className="pointer-events-auto max-w-xl rounded-[16px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)]/95 text-[var(--text)] px-3 py-1.5 flex items-center gap-2.5 font-kit-body"
        style={{ boxShadow: '0 4px 0 var(--ink)' }}
      >
        <Badge
          tone={activeStep.step === 3 ? 'success' : 'primary'}
          className="shrink-0 tabular-nums"
        >
          PASSO {activeStep.step}/3
        </Badge>
        <StrokeText
          as="p"
          className="text-xs sm:text-sm leading-snug flex-1 min-w-0"
          strokeWidth={1.4}
        >
          {activeStep.text}
        </StrokeText>
        <GameButton
          variant="secondary"
          size="md"
          styleVariant="sleek"
          onClick={handleSkip}
          aria-label="Pular tutorial"
          className="!min-h-[34px] !px-3 !py-1 !text-xs shrink-0"
        >
          Pular
        </GameButton>
      </div>
    </div>
  );
};
