import React, { useState } from 'react';
import {
  CloudFog,
  CloudRain,
  LocateFixed,
  Pause,
  Snowflake,
  Sun,
  Users,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  FieldAlertIcon,
  FieldCaptureSealIcon,
  FieldCoinIcon,
  FieldContractIcon,
  FieldHeartIcon,
  FieldStudioModelIcon,
  FieldSynergyIcon,
} from '../icons/FieldNotebookIcons';
import { Badge, Panel, StrokeText } from '../kit';
import { STAGES } from '../../../game/constants';
import { CreatureImage } from '../../../game/creatureArt';
import { getStageWeather, getWeatherInfo } from '../../../game/rules';
import type {
  ActiveContract,
  ActiveSynergy,
  ContractOffer,
  EnemyKind,
  PactarioFieldStatus,
  StageId,
  StageWeatherKind,
} from '../../../types/game';
import { ContractHudPanel } from './ContractHudPanel';

const WEATHER_ICON_MAP: Record<
  StageWeatherKind,
  { Icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>; colorToken: string }
> = {
  clear: { Icon: Sun, colorToken: 'var(--primary)' },
  rain: { Icon: CloudRain, colorToken: 'var(--secondary)' },
  snow: { Icon: Snowflake, colorToken: 'var(--text)' },
  sandstorm: { Icon: Wind, colorToken: 'var(--primary)' },
  mist: { Icon: CloudFog, colorToken: 'var(--text-muted)' },
};

const ENEMY_PREVIEW_MAP: Record<
  EnemyKind,
  { characterId: string; name: string; color: string }
> = {
  scout: { characterId: 'tiquim-cap', name: 'Tiquim', color: '#a855f7' },
  wisp: { characterId: 'assovio-cap', name: 'Assovio', color: '#6366f1' },
  armored: { characterId: 'lajota-cap', name: 'Lajota', color: '#94a3b8' },
  boss: { characterId: 'bordao', name: 'Bordão', color: '#16a34a' },
  healer: { characterId: 'sussurio', name: 'Sussúrio', color: '#10b981' },
  splitter: { characterId: 'cascalho', name: 'Cascalho', color: '#b45309' },
  splitter_fragment: {
    characterId: 'cascalho-frag',
    name: 'Estilhaço',
    color: '#d97706',
  },
  berranteiro: {
    characterId: 'berranteiro',
    name: 'Berranteiro',
    color: '#6e52a3',
  },
  escudeco: {
    characterId: 'escudeco',
    name: 'Escudeco',
    color: '#64748b',
  },
  desatador: {
    characterId: 'desatador',
    name: 'Desatador',
    color: '#6b7d72',
  },
  quebra_selo: {
    characterId: 'quebra_selo',
    name: 'Quebra-selo',
    color: '#5e498a',
  },
  rastreiro: {
    characterId: 'rastreiro',
    name: 'Rastreiro',
    color: '#467354',
  },
};

interface TopStatusBarProps {
  stageId: StageId;
  waveIndex: number;
  waveActive: boolean;
  stageWavesLength: number;
  gold: number;
  lives: number;
  captureCharges: number;
  speedMultiplier: 1 | 2;
  muted: boolean;
  showStudio?: boolean;
  synergies: ActiveSynergy[];
  availableContractOffer?: ContractOffer | null;
  pactarioFieldStatus?: PactarioFieldStatus;
  activeContract?: ActiveContract | null;
  tacticalAlert?: string | null;
  inspectorOpen?: boolean;
  onActivateContract?: (chosenBet: number) => void;
  onDismissContractResult?: () => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenRoster: () => void;
  onOpenStudio: () => void;
  onResetCamera?: () => void;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({
  stageId,
  waveIndex,
  waveActive,
  stageWavesLength,
  gold,
  lives,
  captureCharges,
  speedMultiplier,
  muted,
  showStudio = false,
  synergies,
  availableContractOffer = null,
  pactarioFieldStatus = 'not_equipped',
  activeContract,
  tacticalAlert,
  inspectorOpen = false,
  onActivateContract,
  onDismissContractResult,
  onToggleSpeed,
  onToggleMute,
  onPause,
  onOpenRoster,
  onOpenStudio,
  onResetCamera,
}) => {
  const [wavePopoverOpen, setWavePopoverOpen] = useState(false);
  const [weatherPopoverOpen, setWeatherPopoverOpen] = useState(false);
  const [weatherHovered, setWeatherHovered] = useState(false);
  const [contractPanelOpen, setContractPanelOpen] = useState(false);
  const [synergyPopoverOpen, setSynergyPopoverOpen] = useState(false);
  const [livesFlashing, setLivesFlashing] = useState(false);
  const [goldFlashing, setGoldFlashing] = useState(false);
  const [captureFlashing, setCaptureFlashing] = useState(false);
  const [waveFlashing, setWaveFlashing] = useState(false);
  const prevLivesRef = React.useRef(lives);
  const prevGoldRef = React.useRef(gold);
  const prevCaptureRef = React.useRef(captureCharges);
  const prevWaveKeyRef = React.useRef(`${waveIndex}-${waveActive}`);

  const triggerHaptic = (ms = 15) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore
    }
  };

  React.useEffect(() => {
    if (lives !== prevLivesRef.current) {
      prevLivesRef.current = lives;
      setLivesFlashing(true);
      const t = setTimeout(() => setLivesFlashing(false), 420);
      return () => clearTimeout(t);
    }
  }, [lives]);

  React.useEffect(() => {
    if (gold !== prevGoldRef.current) {
      prevGoldRef.current = gold;
      setGoldFlashing(true);
      const t = setTimeout(() => setGoldFlashing(false), 420);
      return () => clearTimeout(t);
    }
  }, [gold]);

  React.useEffect(() => {
    if (captureCharges !== prevCaptureRef.current) {
      prevCaptureRef.current = captureCharges;
      setCaptureFlashing(true);
      const t = setTimeout(() => setCaptureFlashing(false), 420);
      return () => clearTimeout(t);
    }
  }, [captureCharges]);

  React.useEffect(() => {
    const waveKey = `${waveIndex}-${waveActive}`;
    if (waveKey !== prevWaveKeyRef.current) {
      prevWaveKeyRef.current = waveKey;
      setWaveFlashing(true);
      const t = setTimeout(() => setWaveFlashing(false), 420);
      return () => clearTimeout(t);
    }
  }, [waveIndex, waveActive]);

  const currentStage = STAGES[stageId];
  const stageWeather = getStageWeather(currentStage);
  const weatherInfo = getWeatherInfo(stageWeather);
  const WeatherIcon = WEATHER_ICON_MAP[stageWeather].Icon;
  const weatherIconColor = WEATHER_ICON_MAP[stageWeather].colorToken;
  const showWeatherPopover = weatherPopoverOpen || weatherHovered;
  const currentWave =
    currentStage.waves[Math.min(waveIndex, currentStage.waves.length - 1)];
  const activeTierSynergies = synergies.filter((s) => s.tier > 0);
  const hasUnresolvedContract = Boolean(
    activeContract && !activeContract.resolved,
  );
  const showContractIndicator =
    !hasUnresolvedContract && pactarioFieldStatus !== 'not_equipped';

  const pillSurfaceClass =
    'btd-hud-pill rounded-full border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] text-[var(--text)]';

  return (
    <div className="btd-landscape-topbar relative flex flex-wrap sm:flex-nowrap items-start justify-between gap-1.5 sm:gap-2 w-full min-w-0">
      {/* Top-Left: Resource Pills & Status */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 min-w-0">
        <div
          className={`${pillSurfaceClass} px-2.5 sm:px-3.5 min-h-[48px] flex items-center gap-2.5 sm:gap-3.5`}
          style={{ boxShadow: '0 4px 0 var(--ink)' }}
          aria-label="Recursos da partida"
        >
          <StrokeText
            className="btd-landscape-topbar-label hidden md:inline text-xs sm:text-sm pr-2.5 border-r-2 border-[var(--ink)]"
            strokeWidth={1.5}
          >
            Bibitopia TD
          </StrokeText>

          <div
            className={`flex items-center gap-1.5 transition-all ${livesFlashing ? 'btd-pop-rose rounded px-1' : ''}`}
            title="Vidas"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--danger)] border-2 border-[var(--ink)] shrink-0">
              <FieldHeartIcon className="w-3.5 h-3.5 text-[var(--text)]" />
            </span>
            <StrokeText className="text-sm sm:text-base tabular-nums" strokeWidth={1.5}>
              {lives}
            </StrokeText>
            <span className="hidden sm:inline font-kit-body text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              VIDAS
            </span>
          </div>

          <div
            className={`flex items-center gap-1.5 transition-all ${goldFlashing ? 'btd-pop-gold rounded px-1' : ''}`}
            title="Ouro"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--primary)] border-2 border-[var(--ink)] shrink-0">
              <FieldCoinIcon className="w-3.5 h-3.5 text-[var(--ink)]" />
            </span>
            <StrokeText
              className="text-sm sm:text-base tabular-nums text-[var(--primary)]"
              strokeWidth={1.5}
            >
              {gold}
            </StrokeText>
            <span className="hidden sm:inline font-kit-body text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              OURO
            </span>
          </div>

          <div
            className={`flex items-center gap-1.5 transition-all ${captureFlashing ? 'btd-pop-violet rounded px-1' : ''}`}
            title="Cargas de Captura"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--secondary)] border-2 border-[var(--ink)] shrink-0">
              <FieldCaptureSealIcon className="w-3.5 h-3.5 text-[var(--text)]" />
            </span>
            <StrokeText className="text-sm sm:text-base tabular-nums" strokeWidth={1.5}>
              {captureCharges}
            </StrokeText>
            <span className="hidden lg:inline font-kit-body text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              CAPTURAS
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              setWavePopoverOpen((v) => !v);
              setWeatherPopoverOpen(false);
              setContractPanelOpen(false);
              setSynergyPopoverOpen(false);
            }}
            aria-expanded={wavePopoverOpen}
            aria-label={`Onda ${Math.min(waveIndex + 1, stageWavesLength)} de ${stageWavesLength}. Toque para ver inimigos`}
            className={`flex items-center justify-center gap-1 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer min-h-[44px] min-w-[44px] px-2 pl-2.5 border-l-2 border-[var(--ink)] transition-colors ${
              waveFlashing ? 'btd-flash-gold' : ''
            }`}
            title="Ver inimigos da onda"
          >
            <span className="hidden sm:inline font-kit-body text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              ONDA
            </span>
            <StrokeText className="text-sm sm:text-base tabular-nums" strokeWidth={1.5}>
              {Math.min(waveIndex + 1, stageWavesLength)}/{stageWavesLength}
            </StrokeText>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              onToggleSpeed();
            }}
            aria-label={`Velocidade ${speedMultiplier}x`}
            title={`Velocidade ${speedMultiplier}x`}
            className="min-h-[44px] min-w-[44px] px-2.5 border-l-2 border-[var(--ink)] flex items-center justify-center gap-1 cursor-pointer transition-colors"
          >
            <StrokeText
              className={`text-sm tabular-nums ${
                speedMultiplier === 2 ? 'text-[var(--primary)]' : 'text-[var(--text)]'
              }`}
              strokeWidth={1.5}
            >
              {speedMultiplier}x
            </StrokeText>
          </button>
        </div>

        <div
          className="relative"
          onMouseEnter={() => setWeatherHovered(true)}
          onMouseLeave={() => setWeatherHovered(false)}
        >
          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              setWeatherPopoverOpen((v) => !v);
              setWavePopoverOpen(false);
              setContractPanelOpen(false);
              setSynergyPopoverOpen(false);
            }}
            aria-expanded={showWeatherPopover}
            aria-label={`Clima: ${weatherInfo.name}. ${weatherInfo.description}`}
            className={`${pillSurfaceClass} px-3 min-h-[48px] min-w-[44px] flex items-center justify-center gap-1.5 text-xs font-kit-body font-bold hover:bg-[var(--panel)] cursor-pointer transition-colors`}
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
            title={`${weatherInfo.name} — toque ou passe o mouse para detalhes`}
          >
            <WeatherIcon className="w-4 h-4 shrink-0" style={{ color: weatherIconColor }} />
            <span className="hidden sm:inline text-xs tracking-wide">
              {weatherInfo.shortName}
            </span>
          </button>

          {showWeatherPopover && (
            <div
              className="btd-popover-pop pointer-events-auto absolute top-full mt-2 left-0 z-30 min-w-[230px] max-w-[90vw]"
              role="dialog"
              aria-label={`Clima atual: ${weatherInfo.name}`}
            >
              <Panel className="text-xs">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <WeatherIcon className="w-4 h-4 shrink-0" style={{ color: weatherIconColor }} />
                    <StrokeText className="text-sm" strokeWidth={1.5}>
                      {weatherInfo.name}
                    </StrokeText>
                  </div>
                  <p className="text-xs leading-snug text-[var(--text-muted)]">
                    {weatherInfo.description}
                  </p>
                  {(weatherInfo.boosted.length > 0 || weatherInfo.dampened.length > 0) && (
                    <div className="space-y-1 pt-1.5 border-t-2 border-[var(--ink)] text-xs">
                      {weatherInfo.boosted.map((mod) => (
                        <div
                          key={`boost-${mod.element}`}
                          className="flex items-center justify-between gap-3 font-bold text-[var(--success)]"
                        >
                          <span>{mod.element}</span>
                          <span className="tabular-nums">{mod.pctLabel}</span>
                        </div>
                      ))}
                      {weatherInfo.dampened.map((mod) => (
                        <div
                          key={`damp-${mod.element}`}
                          className="flex items-center justify-between gap-3 font-bold text-[var(--danger)]"
                        >
                          <span>{mod.element}</span>
                          <span className="tabular-nums">{mod.pctLabel}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Panel>
            </div>
          )}
        </div>

        {activeTierSynergies.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(15);
                setSynergyPopoverOpen((v) => !v);
                setWavePopoverOpen(false);
                setWeatherPopoverOpen(false);
                setContractPanelOpen(false);
              }}
              aria-expanded={synergyPopoverOpen}
              aria-label={`Sinergias ativas (${activeTierSynergies.length}). Toque para ver detalhes`}
              className={`sm:hidden ${pillSurfaceClass} px-3 min-h-[48px] flex items-center gap-1.5 text-xs font-bold cursor-pointer`}
              style={{ boxShadow: '0 4px 0 var(--ink)' }}
            >
              <FieldSynergyIcon className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <StrokeText className="text-sm tabular-nums" strokeWidth={1.5}>
                {activeTierSynergies.length}
              </StrokeText>
            </button>
            <div
              className={`hidden sm:flex ${pillSurfaceClass} px-3 min-h-[48px] items-center gap-1.5 text-xs text-[var(--text-muted)] font-kit-body font-bold`}
              style={{ boxShadow: '0 4px 0 var(--ink)' }}
              title={activeTierSynergies
                .map((s) => `${s.faction} (${s.bonusLabel})`)
                .join(' · ')}
            >
              <FieldSynergyIcon className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <span>
                {activeTierSynergies.map((s) => `${s.faction} ${s.bonusLabel}`).join(' · ')}
              </span>
            </div>
          </>
        )}

        {activeContract && !activeContract.resolved && (
          <div
            role="status"
            aria-label={
              activeContract.suspended
                ? `Contrato suspenso: ${activeContract.title}. Pactário indisponível.`
                : `Contrato ativo: ${activeContract.title}`
            }
            className={`rounded-[14px] px-3 min-h-[48px] flex items-center gap-1.5 text-xs border-[3px] ${
              activeContract.suspended
                ? 'bg-[var(--panel-dark)] border-[var(--danger)] text-[var(--text)]'
                : 'bg-[var(--panel-dark)] border-[var(--primary)] text-[var(--text)]'
            }`}
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <FieldContractIcon
              className={`w-4 h-4 shrink-0 ${
                activeContract.suspended ? 'text-[var(--danger)]' : 'text-[var(--primary)]'
              }`}
            />
            <StrokeText className="text-xs whitespace-nowrap" strokeWidth={1.5}>
              {activeContract.title}
            </StrokeText>
            {activeContract.suspended ? (
              <Badge tone="danger" className="whitespace-nowrap">
                Suspenso ·{' '}
                {activeContract.suspensionReason === 'incapacitated'
                  ? 'Pactário caído'
                  : 'Pactário indisponível'}
              </Badge>
            ) : (
              <>
                <span className="font-kit-display text-xs text-[var(--primary)] tabular-nums whitespace-nowrap">
                  {activeContract.type === 'farol_sob_controle'
                    ? `${activeContract.waveLeaks}/${activeContract.targetMaxLeaks ?? 0} fugas`
                    : activeContract.type === 'equipe_de_pe'
                      ? `${activeContract.waveIncapacitations} quedas`
                      : `${activeContract.waveCaptures}/1 captura`}
                </span>
                <span className="hidden sm:inline font-kit-body text-[11px] font-bold text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                  (+{activeContract.bonusAmount} Ouro)
                </span>
              </>
            )}
          </div>
        )}

        {showContractIndicator && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              const next = !contractPanelOpen;
              setContractPanelOpen(next);
              if (next) onDismissContractResult?.();
              setWavePopoverOpen(false);
              setWeatherPopoverOpen(false);
              setSynergyPopoverOpen(false);
            }}
            aria-expanded={contractPanelOpen}
            aria-label={
              pactarioFieldStatus === 'active' && availableContractOffer
                ? `Contrato disponível: ${availableContractOffer.title}`
                : pactarioFieldStatus === 'incapacitated'
                  ? 'Pactário indisponível no momento'
                  : pactarioFieldStatus === 'not_placed'
                    ? 'Pactário fora de campo'
                    : 'Painel de contrato do Pactário'
            }
            className={`min-h-[48px] px-3 rounded-[14px] border-[3px] flex items-center gap-1.5 text-xs font-kit-body font-bold cursor-pointer transition-colors ${
              inspectorOpen ? 'btd-landscape-hide-when-inspector ' : ''
            }${
              pactarioFieldStatus === 'active' && availableContractOffer
                ? 'bg-[var(--panel)] hover:bg-[var(--secondary)]/30 border-[var(--primary)] text-[var(--text)]'
                : pactarioFieldStatus === 'incapacitated'
                  ? 'bg-[var(--panel-dark)] border-[var(--danger)] text-[var(--text)]'
                  : 'bg-[var(--panel-dark)] hover:bg-[var(--panel)] border-[var(--ink)] text-[var(--text-muted)]'
            }`}
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <FieldContractIcon
              className={`w-4 h-4 shrink-0 ${
                pactarioFieldStatus === 'active' && availableContractOffer
                  ? 'text-[var(--primary)]'
                  : pactarioFieldStatus === 'incapacitated'
                    ? 'text-[var(--danger)]'
                    : 'text-[var(--text-muted)]'
              }`}
            />
            <span className="whitespace-nowrap">
              {pactarioFieldStatus === 'active' && availableContractOffer
                ? `Contrato · Onda ${availableContractOffer.waveNumber}`
                : pactarioFieldStatus === 'incapacitated'
                  ? 'Pactário indisponível'
                  : pactarioFieldStatus === 'not_placed'
                    ? 'Pactário fora'
                    : 'Contrato (10+ Ouro)'}
            </span>
          </button>
        )}

        {tacticalAlert && (
          <div
            role="status"
            className="bg-[var(--danger)] border-[3px] border-[var(--ink)] rounded-[14px] px-3 min-h-[44px] flex items-center gap-1.5 text-xs text-[var(--text)] font-kit-display tracking-wide"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <FieldAlertIcon className="w-4 h-4 text-[var(--text)] shrink-0" />
            <StrokeText className="text-xs whitespace-nowrap" strokeWidth={1.5}>
              {tacticalAlert}
            </StrokeText>
          </div>
        )}
      </div>

      {/* Top-Right: Action Icons */}
      <div className="pointer-events-auto flex items-center gap-1.5 shrink-0 ml-auto">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(15);
            onOpenRoster();
          }}
          aria-label="Abrir Elenco e Equipe"
          title="Elenco"
          className={`${pillSurfaceClass} btd-landscape-topbar-icon min-w-[48px] min-h-[48px] px-3 hover:bg-[var(--panel)] flex items-center justify-center gap-1.5 cursor-pointer text-xs font-kit-display`}
          style={{ boxShadow: '0 4px 0 var(--ink)' }}
        >
          <Users className="w-4 h-4 text-[var(--secondary)] shrink-0" strokeWidth={2.5} />
          <span className="btd-landscape-topbar-label hidden md:inline">Elenco</span>
        </button>

        {showStudio && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              onOpenStudio();
            }}
            aria-label="Abrir Estúdio 3D"
            title="Estúdio .GLB"
            className={`${pillSurfaceClass} btd-landscape-topbar-icon min-w-[48px] min-h-[48px] px-3 hover:bg-[var(--panel)] flex items-center justify-center gap-1.5 cursor-pointer text-xs font-kit-display`}
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <FieldStudioModelIcon className="w-4 h-4 text-[var(--primary)] shrink-0" />
            <span className="btd-landscape-topbar-label hidden md:inline">Estúdio</span>
          </button>
        )}

        {onResetCamera && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              onResetCamera();
            }}
            aria-label="Centralizar câmera (R)"
            title="Centralizar câmera (R ou Home)"
            className={`flex ${pillSurfaceClass} btd-landscape-topbar-icon min-w-[48px] min-h-[48px] items-center justify-center cursor-pointer text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--panel)]`}
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <LocateFixed className="w-4 h-4" strokeWidth={2.5} />
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            triggerHaptic(15);
            onToggleMute();
          }}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          title={muted ? 'Ativar som' : 'Silenciar som'}
          className={`flex ${pillSurfaceClass} btd-landscape-topbar-icon min-w-[48px] min-h-[48px] items-center justify-center cursor-pointer ${
            muted ? 'text-[var(--danger)]' : 'text-[var(--text)] hover:bg-[var(--panel)]'
          }`}
          style={{ boxShadow: '0 4px 0 var(--ink)' }}
        >
          {muted ? (
            <VolumeX className="w-4 h-4" strokeWidth={2.5} />
          ) : (
            <Volume2 className="w-4 h-4" strokeWidth={2.5} />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(15);
            onPause();
          }}
          aria-label="Pausar e opções"
          title="Pausar"
          className={`${pillSurfaceClass} btd-landscape-topbar-icon min-w-[48px] min-h-[48px] hover:bg-[var(--panel)] flex items-center justify-center cursor-pointer`}
          style={{ boxShadow: '0 4px 0 var(--ink)' }}
        >
          <Pause className="w-4 h-4 text-[var(--text)]" strokeWidth={2.5} />
        </button>
      </div>

      {/* On-Demand Wave Preview Popover */}
      {wavePopoverOpen && currentWave && (
        <div
          className="btd-popover-pop pointer-events-auto absolute top-full mt-2 left-0 z-30 min-w-[220px] max-w-[90vw]"
          role="dialog"
          aria-label="Detalhes da onda atual"
        >
          <Panel>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 text-xs">
                <StrokeText className="text-sm text-[var(--primary)]" strokeWidth={1.5}>
                  {waveActive ? 'Onda Ativa' : 'Próxima Onda'}: {currentWave.title}
                </StrokeText>
                <Badge tone="dark" className="tabular-nums">
                  #{String(currentStage.mapIndex).padStart(2, '0')}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {currentWave.groups.map((grp) => {
                  const info = ENEMY_PREVIEW_MAP[grp.kind];
                  return (
                    <div key={grp.kind} className="flex items-center gap-1.5">
                      <CreatureImage
                        characterId={info.characterId}
                        name={info.name}
                        tipo="icone"
                        size={26}
                        fallbackColor={info.color}
                      />
                      <span className="font-kit-display text-xs text-[var(--text)] tabular-nums">
                        ×{grp.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* Mobile Active Synergies Popover */}
      {synergyPopoverOpen && activeTierSynergies.length > 0 && (
        <div
          className="btd-popover-pop pointer-events-auto sm:hidden absolute top-full mt-2 left-0 z-30 min-w-[220px] max-w-[90vw]"
          role="dialog"
          aria-label="Sinergias ativas da equipe"
        >
          <Panel>
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <FieldSynergyIcon className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <StrokeText className="text-sm text-[var(--primary)]" strokeWidth={1.5}>
                  Sinergias Ativas
                </StrokeText>
              </div>
              <ul className="space-y-1 text-xs text-[var(--text)]">
                {activeTierSynergies.map((s) => (
                  <li key={s.faction} className="flex items-center justify-between gap-2">
                    <span className="font-bold">{s.faction}</span>
                    <Badge tone="secondary" className="tabular-nums">
                      {s.bonusLabel}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>
        </div>
      )}

      {/* Discreet Non-Blocking Contract Panel */}
      {contractPanelOpen && !hasUnresolvedContract && (
        <div className="absolute top-full mt-2 left-0 z-40">
          <ContractHudPanel
            offer={availableContractOffer}
            fieldStatus={pactarioFieldStatus}
            currentGold={gold}
            onActivate={(bet) => {
              onActivateContract?.(bet);
              setContractPanelOpen(false);
            }}
            onClose={() => setContractPanelOpen(false)}
          />
        </div>
      )}
    </div>
  );
};
