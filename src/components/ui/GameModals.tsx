import React from 'react';
import {
  ArrowRight,
  Gamepad2,
  Home,
  LocateFixed,
  MapPin,
  MessageSquare,
  MessageSquareOff,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FieldCentelhaIcon,
  FieldDefeatSealIcon,
  FieldStarIcon,
  FieldVictorySealIcon,
} from './icons/FieldNotebookIcons';
import { GameButton, StrokeText } from './kit';
import type {
  ContractResolutionResult,
  GameStatus,
  StageVictoryRewardBreakdown,
} from '../../types/game';

interface GameModalsProps {
  status: GameStatus;
  stageName: string;
  stageNumber: number;
  hasNextStage: boolean;
  waveReached: number;
  totalWaves: number;
  gold: number;
  lives: number;
  leakedCount: number;
  capturedCount: number;
  lastContractResult?: ContractResolutionResult | null;
  victoryReward?: StageVictoryRewardBreakdown | null;
  centelhasBalance?: number;
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  mentorEnabled: boolean;
  gamepadEnabled?: boolean;
  onToggleMute: () => void;
  onChangeMasterVolume?: (v: number) => void;
  onChangeMusicVolume?: (v: number) => void;
  onChangeSfxVolume?: (v: number) => void;
  onToggleMentor: () => void;
  onToggleGamepad?: () => void;
  onResetCamera: () => void;
  onResume: () => void;
  onRestart: () => void;
  onNextStage: () => void;
  onOpenStageSelector: () => void;
  onReturnToMenu?: () => void;
  onOpenCamp?: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  status,
  stageName,
  stageNumber,
  hasNextStage,
  waveReached,
  totalWaves,
  gold,
  lives,
  leakedCount,
  capturedCount,
  lastContractResult,
  victoryReward,
  centelhasBalance,
  muted,
  masterVolume = 0.72,
  musicVolume = 0.34,
  sfxVolume = 1,
  mentorEnabled,
  gamepadEnabled = true,
  onToggleMute,
  onChangeMasterVolume,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onToggleMentor,
  onToggleGamepad,
  onResetCamera,
  onResume,
  onRestart,
  onNextStage,
  onOpenStageSelector,
  onReturnToMenu,
  onOpenCamp,
}) => {
  if (status !== 'paused' && status !== 'victory' && status !== 'gameover') {
    return null;
  }

  const stageLabel = `Fase #${String(stageNumber).padStart(2, '0')} · ${stageName}`;

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-50 flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))] pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] bg-[var(--bg-deep)]/90 overflow-y-auto overscroll-contain custom-scroll"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="btd-modal-bounce w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain custom-scroll p-5 sm:p-7 text-center space-y-4 rounded-[20px] border-[3px] border-[var(--ink)] bg-[var(--panel)] text-[var(--text)] font-kit-body relative"
        style={{ boxShadow: '0 8px 0 var(--ink)' }}
      >
        {status === 'paused' && (
          <>
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                BIBITOPIA TD · {stageLabel}
              </div>
              <StrokeText as="h2" className="text-2xl sm:text-3xl">
                Partida Pausada
              </StrokeText>
            </div>

            <div className={`grid gap-2 ${onToggleGamepad ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Ativar som' : 'Silenciar som'}
                className="min-h-[54px] px-2 rounded-[12px] bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[3px] border-[var(--ink)] text-[var(--text)] text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform active:translate-y-[2px]"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-[var(--danger)]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[var(--success)]" />
                )}
                <span>{muted ? 'Mudo' : 'Som'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetCamera();
                  onResume();
                }}
                aria-label="Centralizar câmera"
                className="min-h-[54px] px-2 rounded-[12px] bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[3px] border-[var(--ink)] text-[var(--text)] text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform active:translate-y-[2px]"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <LocateFixed className="w-4 h-4 text-[var(--secondary)]" />
                <span>Câmera</span>
              </button>

              <button
                type="button"
                onClick={onToggleMentor}
                aria-label={mentorEnabled ? 'Desativar dicas' : 'Ativar dicas'}
                className="min-h-[54px] px-2 rounded-[12px] bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[3px] border-[var(--ink)] text-[var(--text)] text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform active:translate-y-[2px]"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                {mentorEnabled ? (
                  <MessageSquare className="w-4 h-4 text-[var(--primary)]" />
                ) : (
                  <MessageSquareOff className="w-4 h-4 text-[var(--text-muted)]" />
                )}
                <span>{mentorEnabled ? 'Dicas On' : 'Dicas Off'}</span>
              </button>

              {onToggleGamepad && (
                <button
                  type="button"
                  onClick={onToggleGamepad}
                  aria-label="Suporte a Controle (PS4 / Gamepad)"
                  aria-pressed={gamepadEnabled}
                  className="min-h-[54px] px-2 rounded-[12px] bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[3px] border-[var(--ink)] text-[var(--text)] text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform active:translate-y-[2px]"
                  style={{ boxShadow: '0 4px 0 var(--ink)' }}
                >
                  <Gamepad2
                    className={`w-4 h-4 ${
                      gamepadEnabled ? 'text-[var(--secondary)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <span>{gamepadEnabled ? 'Controle On' : 'Controle Off'}</span>
                </button>
              )}
            </div>

            {onChangeMasterVolume && onChangeMusicVolume && onChangeSfxVolume && (
              <div
                className="rounded-[12px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] p-3 space-y-2"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wide">
                  <span>Mixer de Som</span>
                  <span className="text-[10px] text-[var(--primary)]">
                    {muted ? 'Mutado' : 'Ativo'}
                  </span>
                </div>
                {[
                  { label: 'Geral', value: masterVolume, onChange: onChangeMasterVolume },
                  { label: 'Música', value: musicVolume, onChange: onChangeMusicVolume },
                  { label: 'Efeitos', value: sfxVolume, onChange: onChangeSfxVolume },
                ].map((row) => (
                  <label
                    key={row.label}
                    className="flex items-center gap-2.5 text-xs font-bold text-[var(--text)] min-h-[28px]"
                  >
                    <span className="w-14 shrink-0">{row.label}</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(row.value * 100)}
                      onChange={(e) => row.onChange(Number(e.target.value) / 100)}
                      className="flex-1 accent-[var(--primary)] cursor-pointer"
                      aria-label={`Volume ${row.label}`}
                    />
                    <span className="w-9 text-right tabular-nums text-[var(--primary)]">
                      {Math.round(row.value * 100)}%
                    </span>
                  </label>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 pt-1">
              <GameButton
                variant="primary"
                size="lg"
                styleVariant="sleek"
                onClick={onResume}
                icon={<Play className="w-4 h-4 fill-current" />}
                className="w-full"
              >
                Continuar
              </GameButton>
              <GameButton
                variant="secondary"
                size="md"
                styleVariant="sleek"
                onClick={onRestart}
                icon={<RotateCcw className="w-4 h-4" />}
                className="w-full"
              >
                Reiniciar Mapa
              </GameButton>
              <GameButton
                variant="secondary"
                size="md"
                styleVariant="sleek"
                onClick={onOpenStageSelector}
                icon={<MapPin className="w-4 h-4" />}
                className="w-full"
              >
                Trocar Fase
              </GameButton>
              {onReturnToMenu && (
                <GameButton
                  variant="danger"
                  size="md"
                  styleVariant="sleek"
                  onClick={onReturnToMenu}
                  icon={<Home className="w-4 h-4" />}
                  className="w-full"
                >
                  Voltar ao Menu Principal
                </GameButton>
              )}
            </div>
          </>
        )}

        {status === 'victory' && (
          <>
            <div className="space-y-1.5">
              <div
                className="mx-auto w-11 h-11 rounded-full bg-[var(--primary)] border-[3px] border-[var(--ink)] flex items-center justify-center text-[var(--ink)]"
                style={{ boxShadow: '0 3px 0 var(--ink)' }}
              >
                <FieldVictorySealIcon className="w-6 h-6" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                FAROL PROTEGIDO · {stageLabel}
              </div>
              <StrokeText as="h2" className="text-2xl sm:text-3xl">
                Rota Protegida!
              </StrokeText>
              <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                Você superou todas as {totalWaves} ondas e protegeu o Farol de Bibitopia.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div
                className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] p-2.5"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <div className="font-kit-display text-xl text-[var(--success)] tabular-nums" style={{ textShadow: '0 2px 0 var(--ink)' }}>
                  {lives}
                </div>
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Vidas
                </div>
              </div>
              <div
                className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] p-2.5"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <div className="font-kit-display text-xl text-[var(--danger)] tabular-nums" style={{ textShadow: '0 2px 0 var(--ink)' }}>
                  {leakedCount}
                </div>
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Invadiram a Base
                </div>
              </div>
              <div
                className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] p-2.5"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <div className="font-kit-display text-xl text-[var(--primary)] tabular-nums" style={{ textShadow: '0 2px 0 var(--ink)' }}>
                  {gold}
                </div>
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Ouro
                </div>
              </div>
              <div
                className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] p-2.5"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <div className="font-kit-display text-xl text-[var(--secondary)] tabular-nums" style={{ textShadow: '0 2px 0 var(--ink)' }}>
                  {capturedCount}
                </div>
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Capturas
                </div>
              </div>
            </div>

            {victoryReward && (
              <div
                data-testid="victory-centelhas-card"
                className="rounded-[16px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] p-3.5 text-left space-y-2"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-1"
                    aria-label={`${victoryReward.starsEarned} de 3 estrelas`}
                  >
                    {[1, 2, 3].map((starIdx) => (
                      <FieldStarIcon
                        key={starIdx}
                        className={`w-4 h-4 ${
                          starIdx <= victoryReward.starsEarned
                            ? 'text-[var(--primary)]'
                            : 'text-[var(--text-muted)]/30'
                        }`}
                      />
                    ))}
                    <span className="ml-1 font-kit-display text-xs text-[var(--text)]">
                      {victoryReward.starsEarned}/3★
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1 font-kit-display text-sm text-[var(--primary)] tabular-nums">
                    <FieldCentelhaIcon className="w-4 h-4 text-[var(--primary)] shrink-0" />
                    <span>+{victoryReward.totalCentelhasEarned} Centelhas</span>
                  </div>
                </div>

                {victoryReward.totalCentelhasEarned > 0 ? (
                  <ul className="space-y-0.5 text-xs text-[var(--text-muted)]">
                    {victoryReward.firstClearBonus > 0 && (
                      <li className="flex items-center justify-between">
                        <span>1ª vitória da fase</span>
                        <span className="font-kit-display text-[var(--text)] tabular-nums">
                          +{victoryReward.firstClearBonus}
                        </span>
                      </li>
                    )}
                    {victoryReward.newStarsBonus > 0 && (
                      <li className="flex items-center justify-between">
                        <span>
                          Estrelas novas ({victoryReward.newStarsCount}★)
                        </span>
                        <span className="font-kit-display text-[var(--text)] tabular-nums">
                          +{victoryReward.newStarsBonus}
                        </span>
                      </li>
                    )}
                    {victoryReward.bossFirstWinBonus > 0 && (
                      <li className="flex items-center justify-between">
                        <span>1ª vitória contra chefe</span>
                        <span className="font-kit-display text-[var(--text)] tabular-nums">
                          +{victoryReward.bossFirstWinBonus}
                        </span>
                      </li>
                    )}
                  </ul>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    Recompensas desta fase já foram resgatadas ao máximo (replay sem ganho extra).
                  </p>
                )}

                <div className="pt-1.5 border-t-2 border-[var(--ink)] flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)] font-bold">Saldo atual</span>
                  <span className="font-kit-display text-[var(--primary)] tabular-nums">
                    {centelhasBalance ?? victoryReward.nextBalance} Centelhas
                  </span>
                </div>
              </div>
            )}

            {lastContractResult && (
              <div
                className={`rounded-[14px] border-[3px] bg-[var(--panel-dark)] px-3 py-2 text-left text-xs ${
                  lastContractResult.success
                    ? 'border-[var(--success)] text-[var(--text)]'
                    : 'border-[var(--danger)] text-[var(--text)]'
                }`}
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <div
                  className={`font-kit-display text-sm ${
                    lastContractResult.success
                      ? 'text-[var(--success)]'
                      : 'text-[var(--danger)]'
                  }`}
                >
                  Contrato: {lastContractResult.contract.title}
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  {lastContractResult.summaryText}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-1">
              {hasNextStage && (
                <GameButton
                  variant="primary"
                  size="lg"
                  styleVariant="sleek"
                  onClick={onNextStage}
                  className="w-full"
                >
                  <span className="inline-flex items-center gap-2">
                    <span>Próxima Fase</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </GameButton>
              )}
              {onOpenCamp && (
                <GameButton
                  variant="secondary"
                  size="md"
                  styleVariant="sleek"
                  onClick={onOpenCamp}
                  icon={<FieldCentelhaIcon className="w-4 h-4" />}
                  className="w-full"
                >
                  Ir ao Acampamento
                </GameButton>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <GameButton
                  variant={hasNextStage ? 'secondary' : 'primary'}
                  size="md"
                  styleVariant="sleek"
                  data-start="true"
                  onClick={onRestart}
                  icon={<RotateCcw className="w-4 h-4 shrink-0" />}
                  className="w-full"
                >
                  Jogar Novamente
                </GameButton>
                <GameButton
                  variant="secondary"
                  size="md"
                  styleVariant="sleek"
                  onClick={onOpenStageSelector}
                  icon={<MapPin className="w-4 h-4 shrink-0" />}
                  className="w-full"
                >
                  Escolher Outra Fase
                </GameButton>
              </div>
              {onReturnToMenu && (
                <GameButton
                  variant="secondary"
                  size="md"
                  styleVariant="sleek"
                  onClick={onReturnToMenu}
                  icon={<Home className="w-4 h-4 shrink-0" />}
                  className="w-full"
                >
                  Voltar ao Menu Principal
                </GameButton>
              )}
            </div>
          </>
        )}

        {status === 'gameover' && (
          <>
            <div className="space-y-1.5">
              <div
                className="mx-auto w-11 h-11 rounded-[14px] bg-[var(--danger)] border-[3px] border-[var(--ink)] flex items-center justify-center text-[var(--text)]"
                style={{ boxShadow: '0 3px 0 var(--ink)' }}
              >
                <FieldDefeatSealIcon className="w-6 h-6" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                FIM DA PARTIDA · {stageLabel}
              </div>
              <StrokeText as="h2" className="text-2xl sm:text-3xl">
                Defesa Rompida
              </StrokeText>
              <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                O Farol perdeu todas as vidas na onda {waveReached} de {totalWaves}.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div
                className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] p-2.5"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <div className="font-kit-display text-xl text-[var(--text)] tabular-nums" style={{ textShadow: '0 2px 0 var(--ink)' }}>
                  {waveReached}/{totalWaves}
                </div>
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Onda Alcançada
                </div>
              </div>
              <div
                className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] p-2.5"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <div className="font-kit-display text-xl text-[var(--danger)] tabular-nums" style={{ textShadow: '0 2px 0 var(--ink)' }}>
                  {leakedCount}
                </div>
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Invadiram a Base
                </div>
              </div>
              <div
                className="rounded-[14px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)] p-2.5"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <div className="font-kit-display text-xl text-[var(--secondary)] tabular-nums" style={{ textShadow: '0 2px 0 var(--ink)' }}>
                  {capturedCount}
                </div>
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Capturados
                </div>
              </div>
            </div>

            {lastContractResult && (
              <div
                className={`rounded-[14px] border-[3px] bg-[var(--panel-dark)] px-3 py-2 text-left text-xs ${
                  lastContractResult.success
                    ? 'border-[var(--success)] text-[var(--text)]'
                    : 'border-[var(--danger)] text-[var(--text)]'
                }`}
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <div
                  className={`font-kit-display text-sm ${
                    lastContractResult.success
                      ? 'text-[var(--success)]'
                      : 'text-[var(--danger)]'
                  }`}
                >
                  Contrato: {lastContractResult.contract.title}
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  {lastContractResult.summaryText}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-1">
              <GameButton
                variant="primary"
                size="lg"
                styleVariant="sleek"
                data-start="true"
                onClick={onRestart}
                icon={<RotateCcw className="w-4 h-4" />}
                className="w-full"
              >
                Tentar Novamente
              </GameButton>
              <GameButton
                variant="secondary"
                size="md"
                styleVariant="sleek"
                onClick={onOpenStageSelector}
                icon={<MapPin className="w-4 h-4" />}
                className="w-full"
              >
                Trocar Fase
              </GameButton>
              {onReturnToMenu && (
                <GameButton
                  variant="danger"
                  size="md"
                  styleVariant="sleek"
                  onClick={onReturnToMenu}
                  icon={<Home className="w-4 h-4" />}
                  className="w-full"
                >
                  Voltar ao Menu Principal
                </GameButton>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

