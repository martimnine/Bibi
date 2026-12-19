import React, { useEffect } from 'react';
import { EyeOff, FastForward, Gamepad2, HelpCircle, Music2, PlayCircle, Sliders, Volume2, VolumeX, X } from 'lucide-react';
import { Badge, GameButton, StrokeText } from '../kit';

interface SettingsModalProps {
  open: boolean;
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  mentorEnabled: boolean;
  speedMultiplier: 1 | 2;
  autoWave: boolean;
  gamepadEnabled: boolean;
  gamepadConnected?: boolean;
  reducedShakeAndFlash?: boolean;
  isSoftwareGl: boolean;
  stageNumber: number;
  stageName: string;
  unlockedStagesCount: number;
  totalStages: number;
  ownedInstanceCount: number;
  onToggleMute: () => void;
  onChangeMasterVolume?: (volume: number) => void;
  onChangeMusicVolume?: (volume: number) => void;
  onChangeSfxVolume?: (volume: number) => void;
  onToggleMentor: () => void;
  onToggleSpeed: () => void;
  onToggleAutoWave: () => void;
  onToggleGamepad: () => void;
  onToggleReducedShakeAndFlash?: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  muted,
  masterVolume = 0.72,
  musicVolume = 0.34,
  sfxVolume = 1,
  mentorEnabled,
  speedMultiplier,
  autoWave,
  gamepadEnabled,
  gamepadConnected = false,
  reducedShakeAndFlash = false,
  isSoftwareGl,
  stageNumber,
  stageName,
  unlockedStagesCount,
  totalStages,
  ownedInstanceCount,
  onToggleMute,
  onChangeMasterVolume,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onToggleMentor,
  onToggleSpeed,
  onToggleAutoWave,
  onToggleGamepad,
  onToggleReducedShakeAndFlash,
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

  if (!open) return null;

  const formattedStage = String(stageNumber).padStart(2, '0');

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[var(--bg-deep)]/90 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Configurações do Caderno de Campo"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="btd-modal-bounce w-full max-w-lg max-h-[90dvh] flex flex-col bg-[var(--panel)] text-[var(--text)] font-kit-body rounded-[20px] border-[3px] border-[var(--ink)] overflow-hidden"
        style={{ boxShadow: '0 8px 0 var(--ink)' }}
      >
        <header className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b-[3px] border-[var(--ink)] bg-[var(--panel-dark)]">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
              PREFERÊNCIAS DE CAMPANHA
            </span>
            <StrokeText as="h2" className="text-lg sm:text-xl">
              Configurações
            </StrokeText>
          </div>

          <GameButton
            variant="danger"
            size="md"
            styleVariant="sleek"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="!px-3 !min-w-[48px] shrink-0"
          >
            <X className="w-5 h-5" />
          </GameButton>
        </header>

        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6 space-y-3">
          {/* Audio Toggle */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={!muted}
            className="w-full min-h-[54px] px-4 py-3 rounded-[14px] bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[3px] border-[var(--ink)] flex items-center justify-between gap-3 cursor-pointer transition-transform active:translate-y-[2px]"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <span className="flex items-center gap-3 text-left">
              {muted ? (
                <VolumeX className="w-5 h-5 text-[var(--danger)] shrink-0" />
              ) : (
                <Volume2 className="w-5 h-5 text-[var(--success)] shrink-0" />
              )}
              <span>
                <span className="font-kit-display text-sm text-[var(--text)] block" style={{ textShadow: '0 1.5px 0 var(--ink)' }}>
                  Efeitos Sonoros
                </span>
                <span className="text-xs text-[var(--text-muted)] block">
                  Sons procedurais de interface e combate
                </span>
              </span>
            </span>
            <Badge tone={muted ? 'danger' : 'success'} className="shrink-0">
              {muted ? 'MUDO' : 'ATIVO'}
            </Badge>
          </button>

          {/* Sound Mixer */}
          <section
            aria-label="Mixer de Som"
            className="rounded-[14px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-3.5 sm:p-4 space-y-2.5"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <span
                  className="font-kit-display text-sm text-[var(--text)]"
                  style={{ textShadow: '0 1.5px 0 var(--ink)' }}
                >
                  Mixer de Som
                </span>
              </div>
              <Badge tone="dark" className="shrink-0 text-[10px]">
                Pacote de Vozes: em breve
              </Badge>
            </div>

            {[
              {
                id: 'mixer-master',
                label: 'Volume Geral',
                value: masterVolume,
                onChange: onChangeMasterVolume,
                icon: <Volume2 className="w-4 h-4 text-[var(--primary)] shrink-0" />,
              },
              {
                id: 'mixer-music',
                label: 'Música',
                value: musicVolume,
                onChange: onChangeMusicVolume,
                icon: <Music2 className="w-4 h-4 text-[var(--secondary)] shrink-0" />,
              },
              {
                id: 'mixer-sfx',
                label: 'Efeitos (SFX)',
                value: sfxVolume,
                onChange: onChangeSfxVolume,
                icon: <Volume2 className="w-4 h-4 text-[var(--success)] shrink-0" />,
              },
            ].map((row) => {
              const pct = Math.round(Math.max(0, Math.min(1, row.value)) * 100);
              return (
                <label
                  key={row.id}
                  htmlFor={row.id}
                  className="min-h-[44px] px-2.5 py-1.5 rounded-[10px] border-2 border-[var(--ink)] bg-[var(--panel)]/55 flex items-center justify-between gap-3"
                >
                  <span className="flex items-center gap-2 min-w-[126px]">
                    {row.icon}
                    <span className="text-xs font-bold text-[var(--text)]">
                      {row.label}
                    </span>
                  </span>
                  <input
                    id={row.id}
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={pct}
                    disabled={muted || !row.onChange}
                    onChange={(e) => row.onChange?.(Number(e.target.value) / 100)}
                    className="flex-1 h-2 accent-[var(--primary)] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  />
                  <span className="w-11 text-right font-kit-display text-xs text-[var(--primary)] tabular-nums">
                    {pct}%
                  </span>
                </label>
              );
            })}
          </section>

          {/* Mentor Toggle */}
          <button
            type="button"
            onClick={onToggleMentor}
            aria-pressed={mentorEnabled}
            className="w-full min-h-[54px] px-4 py-3 rounded-[14px] bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[3px] border-[var(--ink)] flex items-center justify-between gap-3 cursor-pointer transition-transform active:translate-y-[2px]"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <span className="flex items-center gap-3 text-left">
              <HelpCircle className="w-5 h-5 text-[var(--primary)] shrink-0" />
              <span>
                <span className="font-kit-display text-sm text-[var(--text)] block" style={{ textShadow: '0 1.5px 0 var(--ink)' }}>
                  Dicas do Mentor em Campo
                </span>
                <span className="text-xs text-[var(--text-muted)] block">
                  Anotações táticas sobre rotas e captura
                </span>
              </span>
            </span>
            <Badge tone={mentorEnabled ? 'success' : 'dark'} className="shrink-0">
              {mentorEnabled ? 'LIGADO' : 'DESLIGADO'}
            </Badge>
          </button>

          {/* Battle Speed Toggle */}
          <button
            type="button"
            onClick={onToggleSpeed}
            aria-pressed={speedMultiplier === 2}
            className="w-full min-h-[54px] px-4 py-3 rounded-[14px] bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[3px] border-[var(--ink)] flex items-center justify-between gap-3 cursor-pointer transition-transform active:translate-y-[2px]"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <span className="flex items-center gap-3 text-left">
              <FastForward className="w-5 h-5 text-[var(--secondary)] shrink-0" />
              <span>
                <span className="font-kit-display text-sm text-[var(--text)] block" style={{ textShadow: '0 1.5px 0 var(--ink)' }}>
                  Velocidade de Batalha
                </span>
                <span className="text-xs text-[var(--text-muted)] block">
                  Ritmo inicial das ondas no tabuleiro 3D
                </span>
              </span>
            </span>
            <Badge tone={speedMultiplier === 2 ? 'primary' : 'secondary'} className="shrink-0">
              {speedMultiplier}x
            </Badge>
          </button>

          {/* Auto Wave Toggle */}
          <button
            type="button"
            onClick={onToggleAutoWave}
            aria-pressed={autoWave}
            className="w-full min-h-[54px] px-4 py-3 rounded-[14px] bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[3px] border-[var(--ink)] flex items-center justify-between gap-3 cursor-pointer transition-transform active:translate-y-[2px]"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <span className="flex items-center gap-3 text-left">
              <PlayCircle className="w-5 h-5 text-[var(--secondary)] shrink-0" />
              <span>
                <span className="font-kit-display text-sm text-[var(--text)] block" style={{ textShadow: '0 1.5px 0 var(--ink)' }}>
                  Próxima Onda Automática
                </span>
                <span className="text-xs text-[var(--text-muted)] block">
                  Inicia a onda seguinte ao limpar a trilha
                </span>
              </span>
            </span>
            <Badge tone={autoWave ? 'success' : 'dark'} className="shrink-0">
              {autoWave ? 'ATIVO' : 'MANUAL'}
            </Badge>
          </button>

          {/* Gamepad Support Toggle */}
          <button
            type="button"
            onClick={onToggleGamepad}
            aria-pressed={gamepadEnabled}
            data-testid="settings-gamepad-toggle"
            className="w-full min-h-[54px] px-4 py-3 rounded-[14px] bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[3px] border-[var(--ink)] flex items-center justify-between gap-3 cursor-pointer transition-transform active:translate-y-[2px]"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <span className="flex items-center gap-3 text-left">
              <Gamepad2
                className={`w-5 h-5 shrink-0 ${
                  gamepadEnabled ? 'text-[var(--secondary)]' : 'text-[var(--text-muted)]'
                }`}
              />
              <span>
                <span className="font-kit-display text-sm text-[var(--text)] block" style={{ textShadow: '0 1.5px 0 var(--ink)' }}>
                  Suporte a Controle (PS4 / Gamepad)
                </span>
                <span className="text-xs text-[var(--text-muted)] block">
                  {gamepadConnected
                    ? 'Controle conectado · Cursor tático e câmera no analógico'
                    : 'Navegue no tabuleiro e câmera com DualShock 4 ou XInput'}
                </span>
              </span>
            </span>
            <Badge tone={gamepadEnabled ? 'success' : 'dark'} className="shrink-0">
              {gamepadEnabled ? 'LIGADO' : 'DESLIGADO'}
            </Badge>
          </button>

          {/* Accessibility: Reduce Shake & Flash */}
          {onToggleReducedShakeAndFlash && (
            <button
              type="button"
              onClick={onToggleReducedShakeAndFlash}
              aria-pressed={reducedShakeAndFlash}
              data-testid="settings-reduced-motion-toggle"
              className="w-full min-h-[54px] px-4 py-3 rounded-[14px] bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)] border-[3px] border-[var(--ink)] flex items-center justify-between gap-3 cursor-pointer transition-transform active:translate-y-[2px]"
              style={{ boxShadow: '0 4px 0 var(--ink)' }}
            >
              <span className="flex items-center gap-3 text-left">
                <EyeOff
                  className={`w-5 h-5 shrink-0 ${
                    reducedShakeAndFlash ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
                  }`}
                />
                <span>
                  <span className="font-kit-display text-sm text-[var(--text)] block" style={{ textShadow: '0 1.5px 0 var(--ink)' }}>
                    Reduzir tremor e flash
                  </span>
                  <span className="text-xs text-[var(--text-muted)] block">
                    Desativa tremor de câmera e suaviza flashes de dano
                  </span>
                </span>
              </span>
              <Badge tone={reducedShakeAndFlash ? 'primary' : 'dark'} className="shrink-0">
                {reducedShakeAndFlash ? 'ATIVO' : 'DESLIGADO'}
              </Badge>
            </button>
          )}

          {/* Local Save Info */}
          <div className="rounded-[14px] border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-3.5 space-y-1 text-xs text-[var(--text-muted)]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[var(--text)]">Progresso salvo localmente</span>
              <span className="font-kit-display text-[var(--primary)] tabular-nums">
                {unlockedStagesCount}/{totalStages} fases
              </span>
            </div>
            <p>
              Fase selecionada: <strong className="text-[var(--text)]">Fase {formattedStage} — {stageName}</strong> ·{' '}
              {ownedInstanceCount} unidades na coleção.
            </p>
            <p className="text-[11px] opacity-80">
              Perfil gráfico: {isSoftwareGl ? 'Modo leve (economia gráfica)' : 'Padrão 3D'}
            </p>
          </div>
        </div>

        <footer className="px-4 py-3 sm:px-6 border-t-[3px] border-[var(--ink)] bg-[var(--panel-dark)] flex justify-end">
          <GameButton
            variant="primary"
            size="md"
            styleVariant="sleek"
            onClick={onClose}
          >
            Concluir
          </GameButton>
        </footer>
      </div>
    </div>
  );
};

export default SettingsModal;
