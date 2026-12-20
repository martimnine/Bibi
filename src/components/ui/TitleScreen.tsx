import React, { useState, useMemo, lazy, Suspense } from 'react';
import { Swords } from 'lucide-react';
import {
  computeLobbyMetrics,
  computeLobbyShowcaseIds,
} from '../../game/rules/lobbyRules';
import type { GlbCustomAsset, OwnedUnit, StageId } from '../../types/game';
import { Badge, BarFill, StrokeText } from './kit';
import {
  FieldCaptureSealIcon,
  FieldCentelhaIcon,
  FieldCodexTomeIcon,
  FieldMapScrollIcon,
  FieldPlayCrestIcon,
  FieldRosterCrestIcon,
  FieldSettingsGearIcon,
  FieldStarIcon,
  FieldStudioModelIcon,
  FieldSynergyIcon,
} from './icons/FieldNotebookIcons';

const OFFICIAL_HOME_BG_DESKTOP =
  '/assets/aistudio/fundo_home_oficial_desktop_sem_hud_e_sem_personagens_e5788330.jpeg';
const OFFICIAL_HOME_BG_MOBILE =
  '/assets/aistudio/fundo_home_oficial_mobile_sem_hud_e_sem_personagens_c301a454.jpeg';

const LobbyScene3D = lazy(() =>
  import('../three/LobbyScene3D').then((m) => ({
    default: m.LobbyScene3D,
  })),
);

const SynergiesModal = lazy(() =>
  import('./lobby/SynergiesModal').then((m) => ({
    default: m.SynergiesModal,
  })),
);

const CaptureEvolutionModal = lazy(() =>
  import('./lobby/CaptureEvolutionModal').then((m) => ({
    default: m.CaptureEvolutionModal,
  })),
);

const SettingsModal = lazy(() =>
  import('./lobby/SettingsModal').then((m) => ({
    default: m.SettingsModal,
  })),
);

const LoreCodexModal = lazy(() =>
  import('./lobby/LoreCodexModal').then((m) => ({
    default: m.LoreCodexModal,
  })),
);

const LoreIntroCutsceneModal = lazy(() =>
  import('./lobby/LoreIntroCutsceneModal').then((m) => ({
    default: m.LoreIntroCutsceneModal,
  })),
);

const LORE_INTRO_SEEN_KEY = 'bibitopia_lore_intro_seen_v1';

function hasSeenLoreIntro(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(LORE_INTRO_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

function markLoreIntroSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LORE_INTRO_SEEN_KEY, '1');
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

const OnlineArenaModal = lazy(() =>
  import('./lobby/OnlineArenaModal').then((m) => ({
    default: m.OnlineArenaModal,
  })),
);

interface TitleScreenProps {
  stageId: StageId;
  maxUnlockedIndex: number;
  gold: number;
  centelhas: number;
  captureCharges: number;
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  customGlbs: Record<string, GlbCustomAsset>;
  activeForms?: Record<string, number>;
  isSoftwareGl: boolean;
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  mentorEnabled: boolean;
  speedMultiplier: 1 | 2;
  autoWave: boolean;
  gamepadEnabled?: boolean;
  gamepadConnected?: boolean;
  reducedShakeAndFlash?: boolean;
  showStudio?: boolean;
  onStart: () => void;
  onOpenStageSelector: () => void;
  onOpenRoster: () => void;
  onOpenStudio: () => void;
  onOpenCamp: () => void;
  onSpendCentelhas?: (amount: number) => boolean;
  onPromoteUnit: (instanceId: string) => void;
  onToggleMute: () => void;
  onChangeMasterVolume?: (volume: number) => void;
  onChangeMusicVolume?: (volume: number) => void;
  onChangeSfxVolume?: (volume: number) => void;
  onToggleMentor: () => void;
  onToggleSpeed: () => void;
  onToggleAutoWave: () => void;
  onToggleGamepad?: () => void;
  onToggleReducedShakeAndFlash?: () => void;
}

const BrandMascotMark: React.FC = () => (
  <svg
    width="28"
    height="28"
    viewBox="0 0 136 136"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <path
      d="M 68 30 C 67 18, 76 10, 88 12"
      stroke="var(--ink)"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path
      d="M 88 17 C 94 19, 95 27, 88 30 C 81 27, 82 19, 88 17 Z"
      fill="var(--primary)"
      stroke="var(--ink)"
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <path
      d="M 68 30 C 90 30, 108 48, 107 70 C 106 90, 92 104, 72 108 C 62 110, 54 116, 46 112 C 50 105, 47 99, 42 92 C 36 82, 37 66, 44 50 C 50 37, 58 30, 68 30 Z"
      fill="var(--panel)"
      stroke="var(--ink)"
      strokeWidth="5.5"
      strokeLinejoin="round"
    />
    <ellipse
      cx="60"
      cy="64"
      rx="7"
      ry="8.6"
      fill="var(--text)"
      stroke="var(--ink)"
      strokeWidth="3.5"
    />
    <circle cx="62" cy="65" r="3.5" fill="var(--ink)" />
    <ellipse
      cx="83"
      cy="63"
      rx="8"
      ry="9.6"
      fill="var(--text)"
      stroke="var(--ink)"
      strokeWidth="3.5"
    />
    <circle cx="85" cy="64" r="3.9" fill="var(--ink)" />
  </svg>
);

export const TitleScreen: React.FC<TitleScreenProps> = ({
  stageId,
  maxUnlockedIndex,
  gold,
  centelhas,
  captureCharges,
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds,
  customGlbs,
  activeForms,
  isSoftwareGl,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  mentorEnabled,
  speedMultiplier,
  autoWave,
  gamepadEnabled = true,
  gamepadConnected = false,
  reducedShakeAndFlash = false,
  showStudio = true,
  onStart,
  onOpenStageSelector,
  onOpenRoster,
  onOpenStudio,
  onOpenCamp,
  onSpendCentelhas,
  onPromoteUnit,
  onToggleMute,
  onChangeMasterVolume,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onToggleMentor,
  onToggleSpeed,
  onToggleAutoWave,
  onToggleGamepad,
  onToggleReducedShakeAndFlash,
}) => {
  const [synergiesOpen, setSynergiesOpen] = useState(false);
  const [captureModalOpen, setCaptureModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loreOpen, setLoreOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState<boolean>(() => !hasSeenLoreIntro());
  const [onlineArenaOpen, setOnlineArenaOpen] = useState(false);

  const metrics = useMemo(
    () =>
      computeLobbyMetrics({
        stageId,
        maxUnlockedIndex,
        gold,
        captureCharges,
        ownedUnits,
      }),
    [stageId, maxUnlockedIndex, gold, captureCharges, ownedUnits],
  );

  const showcaseIds = useMemo(
    () => computeLobbyShowcaseIds(ownedUnits, teamUnitIds, specialTeamUnitIds),
    [ownedUnits, teamUnitIds, specialTeamUnitIds],
  );

  const chapterPad = String(metrics.chapterNumber).padStart(2, '0');
  const stagePad = String(metrics.stageNumber).padStart(2, '0');
  const progressPercent = Math.max(4, Math.round(metrics.unlockedRatio * 100));

  return (
    <div className="fixed inset-0 z-[35] w-full h-[100dvh] overflow-hidden flex flex-col justify-between bg-[var(--bg-deep)] text-[var(--text)] font-kit-body select-none pointer-events-auto">

      {/* Official Home Background Artwork (Mobile 9:16 & Desktop 16:9, No Battle Map) */}
      <picture
        className="fixed inset-0 z-0 w-full h-full pointer-events-none select-none"
        aria-hidden="true"
      >
        <source media="(min-width: 768px)" srcSet={OFFICIAL_HOME_BG_DESKTOP} />
        <img
          src={OFFICIAL_HOME_BG_MOBILE}
          alt="Fundo oficial do vale de Bibitopia com ponte de madeira e pedra, rio turquesa e trilha iluminada"
          className="w-full h-full object-cover object-center"
          referrerPolicy="no-referrer"
        />
      </picture>

      {/* Subtle Field-Notebook Paper Texture */}
      <div
        className="notebook-paper-dots absolute inset-0 pointer-events-none z-[5] opacity-35"
        aria-hidden="true"
      />

      {/* Official Live 3D Guardians Layer Positioned Over the Official Home Background */}
      <Suspense fallback={null}>
        <LobbyScene3D
          isSoftwareGl={isSoftwareGl}
          showcaseIds={showcaseIds}
          customGlbs={customGlbs}
          activeForms={activeForms}
        />
      </Suspense>

      {/* Subtle Atmospheric Light Motes */}
      <div
        className="absolute inset-0 pointer-events-none z-20"
        aria-hidden="true"
      >
        <span className="lobby-mote-1 absolute top-[39%] left-[28%] w-2 h-2 rounded-full bg-[var(--primary)] border border-[var(--ink)]" />
        <span className="lobby-mote-2 absolute top-[45%] left-[72%] w-1.5 h-1.5 rounded-full bg-[var(--text)] border border-[var(--ink)]" />
        <span className="lobby-mote-3 absolute top-[55%] left-[51%] w-2 h-2 rounded-full bg-[var(--primary)] border border-[var(--ink)]" />
      </div>

      {/* Cartoon Ink Border Frame */}
      <div
        className="absolute inset-2 sm:inset-3 rounded-[16px] border-2 border-[var(--ink)]/40 pointer-events-none z-20"
        aria-hidden="true"
      >
        <span className="absolute -top-0.5 -left-0.5 w-3.5 h-3.5 border-t-[3px] border-l-[3px] border-[var(--ink)] rounded-tl-sm" />
        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 border-t-[3px] border-r-[3px] border-[var(--ink)] rounded-tr-sm" />
        <span className="absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 border-b-[3px] border-l-[3px] border-[var(--ink)] rounded-bl-sm" />
        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 border-b-[3px] border-r-[3px] border-[var(--ink)] rounded-br-sm" />
      </div>

      {/* Unified Responsive Top Status Bar (Single Instance for Mobile & Desktop) */}
      <header className="btd-lobby-header relative z-30 pt-[max(0.75rem,env(safe-area-inset-top,0px))] sm:pt-[max(1.25rem,env(safe-area-inset-top,0px))] pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:pl-[max(1.5rem,env(safe-area-inset-left,0px))] sm:pr-[max(1.5rem,env(safe-area-inset-right,0px))] max-w-[1440px] w-full mx-auto grid grid-cols-[minmax(0,1fr)_auto] md:flex md:flex-row md:items-center md:justify-between gap-2 md:gap-3">
        {/* 1. Brand Trigger: Quick Start */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          aria-label="Bibitopia TD — Entrar direto na fase selecionada"
          className="btd-lobby-brand-btn btd-lobby-pill justify-self-start md:order-1 inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-[14px] bg-[var(--panel)] hover:bg-[var(--bg-mid)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer transition-transform active:translate-y-[3px] shrink-0 min-h-[48px] sm:min-h-[52px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          style={{ boxShadow: '0 4px 0 var(--ink)' }}
        >
          <BrandMascotMark />
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <StrokeText as="span" className="text-xl sm:text-2xl">
              Bibitopia
            </StrokeText>
            <Badge tone="primary">TD</Badge>
          </div>
        </button>

        {/* 2. Arena Online, Crônicas & Settings Triggers (Top-Right on Mobile Row 1 & Far-Right on Desktop) */}
        <div className="btd-lobby-actions col-start-2 justify-self-end md:col-start-auto md:order-4 flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="lobby-online-arena-btn"
            onClick={() => setOnlineArenaOpen(true)}
            aria-label="Abrir Arena Online de Duelo"
            title="Arena Online"
            className="btd-lobby-pill inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[48px] h-12 px-3 sm:px-3.5 shrink-0 rounded-[12px] bg-[var(--panel-dark)] hover:bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer transition-transform active:translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <Swords className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--primary)] shrink-0" />
            <StrokeText
              as="span"
              strokeWidth={1.5}
              className="btd-lobby-sublabel hidden xl:inline text-xs whitespace-nowrap"
            >
              Arena Online
            </StrokeText>
          </button>
          <button
            type="button"
            data-testid="lobby-lore-btn"
            onClick={() => setLoreOpen(true)}
            aria-label="Abrir Crônicas de Altaluz"
            title="Crônicas de Altaluz"
            className="btd-lobby-pill inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[48px] h-12 px-3 sm:px-3.5 shrink-0 rounded-[12px] bg-[var(--panel-dark)] hover:bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer transition-transform active:translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <FieldCodexTomeIcon className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--primary)] shrink-0" />
            <StrokeText
              as="span"
              strokeWidth={1.5}
              className="btd-lobby-sublabel hidden xl:inline text-xs"
            >
              Crônicas
            </StrokeText>
          </button>

          <button
            type="button"
            data-testid="lobby-settings-btn"
            onClick={() => setSettingsOpen(true)}
            aria-label="Configurações"
            className="btd-lobby-settings-btn inline-flex items-center justify-center min-w-[48px] min-h-[48px] w-12 h-12 shrink-0 rounded-[12px] bg-[var(--panel-dark)] hover:bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer transition-transform active:translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <FieldSettingsGearIcon className="w-5 h-5" />
          </button>
        </div>

        {/* 3. Chapter & Stage Progress Selector */}
        <button
          type="button"
          onClick={onOpenStageSelector}
          aria-label={`Capítulo ${chapterPad} ${metrics.chapterTitle}, Fase ${stagePad} de ${metrics.totalStages}`}
          className="btd-lobby-stage-btn btd-lobby-pill col-span-2 md:col-span-1 md:order-2 flex items-center justify-between md:justify-start gap-2.5 sm:gap-3 px-3 sm:px-4 py-2 rounded-[14px] bg-[var(--panel-dark)] hover:bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer transition-transform active:translate-y-[3px] min-w-0 min-h-[48px] sm:min-h-[52px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          style={{ boxShadow: '0 4px 0 var(--ink)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded-[10px] bg-[var(--panel)] border-2 border-[var(--ink)]">
              <FieldMapScrollIcon className="w-4 h-4 text-[var(--secondary)]" />
            </span>
            <div className="flex flex-col gap-1 text-left min-w-0">
              <div className="flex items-center gap-2 whitespace-nowrap">
                <span className="font-kit-display text-[11px] sm:text-sm text-[var(--text)] truncate" style={{ textShadow: '0 1.5px 0 var(--ink)' }}>
                  Cap. {chapterPad} · {metrics.chapterTitle}
                </span>
                <span className="hidden md:inline font-kit-display text-[11px] text-[var(--primary)] tabular-nums">
                  FASE {stagePad}/{metrics.totalStages}
                </span>
              </div>
              <BarFill
                value={progressPercent}
                max={100}
                tone="primary"
                className="btd-lobby-sublabel w-36 sm:w-44 !h-3"
              />
            </div>
          </div>

          <Badge tone="secondary" className="md:hidden shrink-0">
            FASE {stagePad}/{metrics.totalStages}
          </Badge>
          <Badge tone="dark" className="hidden xl:inline-flex shrink-0">
            {metrics.totalChapters} CAPÍTULOS
          </Badge>
        </button>

        {/* 4. Live Resources Cluster */}
        <div className="btd-lobby-resources col-span-2 grid grid-cols-3 md:flex md:items-center md:order-3 md:ml-auto gap-2 min-w-0">

          {/* Centelhas / Acampamento */}
          <button
            type="button"
            onClick={onOpenCamp}
            data-testid="lobby-centelhas-pill"
            aria-label={`${centelhas} Centelhas permanentes. Abrir Acampamento`}
            className="btd-lobby-pill flex items-center gap-2 px-2 sm:px-3 py-1.5 rounded-full bg-[var(--panel-dark)] hover:bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer text-left min-h-[48px] sm:min-h-[52px] min-w-0 transition-transform active:translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <span className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-full bg-[var(--primary)] border-2 border-[var(--ink)]">
              <FieldCentelhaIcon className="w-3.5 h-3.5 text-[var(--ink)]" />
            </span>
            <div className="flex flex-col leading-none min-w-0">
              <span
                className="font-kit-display text-sm sm:text-base text-[var(--text)] tabular-nums whitespace-nowrap truncate"
                style={{ textShadow: '0 2px 0 var(--ink)' }}
              >
                {centelhas}
              </span>
              <span className="btd-lobby-sublabel font-kit-body text-[9px] sm:text-[10px] font-bold uppercase tracking-normal sm:tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                CENTELHAS
              </span>
            </div>
          </button>

          {/* Captures & Charges */}
          <button
            type="button"
            onClick={() => setCaptureModalOpen(true)}
            data-testid="lobby-captures-pill"
            aria-label={`${metrics.captureCharges} cargas disponíveis`}
            className="btd-lobby-pill flex items-center gap-2 px-2 sm:px-3 py-1.5 rounded-full bg-[var(--panel-dark)] hover:bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer text-left min-h-[48px] sm:min-h-[52px] min-w-0 transition-transform active:translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <span className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-full bg-[var(--secondary)] border-2 border-[var(--ink)]">
              <FieldCaptureSealIcon className="w-3.5 h-3.5 text-[var(--ink)]" />
            </span>
            <div className="flex flex-col leading-none min-w-0">
              <span
                className="font-kit-display text-sm sm:text-base text-[var(--text)] tabular-nums whitespace-nowrap truncate"
                style={{ textShadow: '0 2px 0 var(--ink)' }}
              >
                {metrics.captureCharges}C · {metrics.capturedUnitsCount}
              </span>
              <span className="btd-lobby-sublabel font-kit-body text-[9px] sm:text-[10px] font-bold uppercase tracking-normal sm:tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                CARGAS
              </span>
            </div>
          </button>

          {/* Roster Count */}
          <button
            type="button"
            onClick={onOpenRoster}
            data-testid="lobby-roster-pill"
            aria-label={`Elenco: ${metrics.ownedSpeciesCount} de ${metrics.totalRosterSpecies} espécies`}
            className="btd-lobby-pill flex items-center gap-2 px-2 sm:px-3 py-1.5 rounded-full bg-[var(--panel-dark)] hover:bg-[var(--panel)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer text-left min-h-[48px] sm:min-h-[52px] min-w-0 transition-transform active:translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            style={{ boxShadow: '0 4px 0 var(--ink)' }}
          >
            <span className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-full bg-[var(--success)] border-2 border-[var(--ink)]">
              <FieldStarIcon className="w-3.5 h-3.5 text-[var(--ink)]" />
            </span>
            <div className="flex flex-col leading-none min-w-0">
              <span
                className="font-kit-display text-sm sm:text-base text-[var(--text)] tabular-nums whitespace-nowrap truncate"
                style={{ textShadow: '0 2px 0 var(--ink)' }}
              >
                {metrics.ownedSpeciesCount}/{metrics.totalRosterSpecies}
              </span>
              <span className="btd-lobby-sublabel font-kit-body text-[9px] sm:text-[10px] font-bold uppercase tracking-normal sm:tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                ELENCO
              </span>
            </div>
          </button>
        </div>
      </header>

      {/* Center World Scene Breathing Room */}
      <main className="relative z-20 flex-1 pointer-events-none" />

      {/* Unified Responsive Bottom 5-Item Dock Bar (Single Instance, Safe-Area Respected) */}
      <footer className="btd-lobby-footer relative z-30 pl-[max(0.625rem,env(safe-area-inset-left,0px))] pr-[max(0.625rem,env(safe-area-inset-right,0px))] sm:pl-[max(1.5rem,env(safe-area-inset-left,0px))] sm:pr-[max(1.5rem,env(safe-area-inset-right,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0.75rem))] md:pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]">
        <nav aria-label="Menu principal do lobby" className="max-w-4xl mx-auto">
          <div
            className="dock-shell grid grid-cols-5 items-end gap-2 sm:gap-3 px-2 sm:px-4 py-2.5 sm:py-3 rounded-[20px] bg-[var(--panel-dark)] border-[3px] border-[var(--ink)]"
            style={{ boxShadow: '0 6px 0 var(--ink)' }}
          >
            {/* 1. Elenco */}
            <button
              type="button"
              data-open-roster="true"
              onClick={onOpenRoster}
              className="dock-btn min-h-[56px] sm:min-h-[68px] flex flex-col items-center justify-center gap-1 py-1.5 px-1 sm:px-2 rounded-[12px] bg-[var(--panel)] hover:bg-[var(--bg-mid)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer transition-transform active:translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
              style={{ boxShadow: '0 4px 0 var(--ink)' }}
            >
              <FieldRosterCrestIcon className="w-5 h-5 sm:w-6 sm:h-6 text-[var(--secondary)] shrink-0" />
              <StrokeText as="span" strokeWidth={1.5} className="text-[11px] sm:text-sm leading-tight whitespace-nowrap">
                Elenco
              </StrokeText>
            </button>

            {/* 2. Captura & ★ */}
            <button
              type="button"
              data-testid="dock-capture-btn"
              onClick={() => setCaptureModalOpen(true)}
              className="dock-btn relative min-h-[56px] sm:min-h-[68px] flex flex-col items-center justify-center gap-1 py-1.5 px-1 sm:px-2 rounded-[12px] bg-[var(--panel)] hover:bg-[var(--bg-mid)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer transition-transform active:translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
              style={{ boxShadow: '0 4px 0 var(--ink)' }}
            >
              {metrics.captureCharges > 0 && (
                <Badge tone="primary" className="absolute -top-2 -right-1 z-10 !px-1.5">
                  {metrics.captureCharges}
                </Badge>
              )}
              <FieldCaptureSealIcon className="w-5 h-5 sm:w-6 sm:h-6 text-[var(--primary)] shrink-0" />
              <StrokeText as="span" strokeWidth={1.5} className="text-[11px] sm:text-sm leading-tight whitespace-nowrap">
                Captura
              </StrokeText>
            </button>

            {/* 3. Jogar (Featured Center Button - Sleek Primary) */}
            <button
              type="button"
              data-open-stages="true"
              data-testid="dock-play-btn"
              onClick={onOpenStageSelector}
              className="dock-play-btn lobby-play-breathe relative -mt-5 sm:-mt-8 min-h-[76px] sm:min-h-[96px] flex flex-col items-center justify-center gap-1.5 pt-2 pb-2.5 sm:py-3 px-1.5 sm:px-3 rounded-[14px] bg-[var(--primary)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer overflow-hidden transition-transform active:translate-y-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text)]"
              style={{ boxShadow: '0 6px 0 var(--primary-shadow), 0 9px 0 var(--ink)' }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-1 top-0.5 rounded-t-[10px] bg-white/18 h-[32%]"
              />
              <span className="btd-lobby-play-circle relative z-10 inline-flex items-center justify-center w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-[var(--panel-dark)] text-[var(--primary)] border-[3px] border-[var(--ink)]">
                <FieldPlayCrestIcon className="w-4 h-4 sm:w-6 sm:h-6 ml-0.5" />
              </span>
              <StrokeText as="span" strokeWidth={2} className="relative z-10 text-sm sm:text-xl leading-none whitespace-nowrap">
                Jogar
              </StrokeText>
            </button>

            {/* 4. Sinergias */}
            <button
              type="button"
              data-testid="dock-synergies-btn"
              onClick={() => setSynergiesOpen(true)}
              className="dock-btn min-h-[56px] sm:min-h-[68px] flex flex-col items-center justify-center gap-1 py-1.5 px-1 sm:px-2 rounded-[12px] bg-[var(--panel)] hover:bg-[var(--bg-mid)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer transition-transform active:translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
              style={{ boxShadow: '0 4px 0 var(--ink)' }}
            >
              <FieldSynergyIcon className="w-5 h-5 sm:w-6 sm:h-6 text-[var(--text-muted)] shrink-0" />
              <StrokeText as="span" strokeWidth={1.5} className="text-[11px] sm:text-sm leading-tight whitespace-nowrap">
                Sinergias
              </StrokeText>
            </button>

            {/* 5. Estúdio .GLB */}
            {showStudio && (
              <button
                type="button"
                data-testid="dock-studio-btn"
                onClick={onOpenStudio}
                className="dock-btn min-h-[56px] sm:min-h-[68px] flex flex-col items-center justify-center gap-1 py-1.5 px-1 sm:px-2 rounded-[12px] bg-[var(--panel)] hover:bg-[var(--bg-mid)] text-[var(--text)] border-[3px] border-[var(--ink)] cursor-pointer transition-transform active:translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
                style={{ boxShadow: '0 4px 0 var(--ink)' }}
              >
                <FieldStudioModelIcon
                  className="w-5 h-5 sm:w-6 sm:h-6 text-[var(--text-muted)] shrink-0"
                  aria-hidden="true"
                />
                <StrokeText as="span" strokeWidth={1.5} className="text-[11px] sm:text-sm leading-tight whitespace-nowrap">
                  <span className="sm:hidden">.GLB</span>
                  <span className="hidden sm:inline">Estúdio .GLB</span>
                </StrokeText>
              </button>
            )}
          </div>
        </nav>
      </footer>

      {/* Connected Hub Modals */}
      {synergiesOpen && (
        <Suspense fallback={null}>
          <SynergiesModal
            open={synergiesOpen}
            ownedUnits={ownedUnits}
            teamUnitIds={teamUnitIds}
            specialTeamUnitIds={specialTeamUnitIds}
            onOpenRoster={onOpenRoster}
            onClose={() => setSynergiesOpen(false)}
          />
        </Suspense>
      )}

      {captureModalOpen && (
        <Suspense fallback={null}>
          <CaptureEvolutionModal
            open={captureModalOpen}
            gold={gold}
            captureCharges={captureCharges}
            ownedUnits={ownedUnits}
            onPromoteUnit={onPromoteUnit}
            onOpenRoster={onOpenRoster}
            onOpenStageSelector={onOpenStageSelector}
            onClose={() => setCaptureModalOpen(false)}
          />
        </Suspense>
      )}

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            open={settingsOpen}
            muted={muted}
            masterVolume={masterVolume}
            musicVolume={musicVolume}
            sfxVolume={sfxVolume}
            mentorEnabled={mentorEnabled}
            speedMultiplier={speedMultiplier}
            autoWave={autoWave}
            gamepadEnabled={gamepadEnabled}
            gamepadConnected={gamepadConnected}
            reducedShakeAndFlash={reducedShakeAndFlash}
            isSoftwareGl={isSoftwareGl}
            stageNumber={metrics.stageNumber}
            stageName={
              metrics.chapterTitle
                ? `${metrics.chapterTitle} • Fase ${stagePad}`
                : `Fase ${stagePad}`
            }
            unlockedStagesCount={metrics.unlockedStagesCount}
            totalStages={metrics.totalStages}
            ownedInstanceCount={metrics.ownedInstanceCount}
            onToggleMute={onToggleMute}
            onChangeMasterVolume={onChangeMasterVolume}
            onChangeMusicVolume={onChangeMusicVolume}
            onChangeSfxVolume={onChangeSfxVolume}
            onToggleMentor={onToggleMentor}
            onToggleSpeed={onToggleSpeed}
            onToggleAutoWave={onToggleAutoWave}
            onToggleGamepad={onToggleGamepad ?? (() => {})}
            onToggleReducedShakeAndFlash={onToggleReducedShakeAndFlash}
            onClose={() => setSettingsOpen(false)}
          />
        </Suspense>
      )}
      {loreOpen && (
        <Suspense fallback={null}>
          <LoreCodexModal
            open={loreOpen}
            onClose={() => setLoreOpen(false)}
            onReplayIntro={() => {
              setLoreOpen(false);
              setIntroOpen(true);
            }}
          />
        </Suspense>
      )}
      {introOpen && (
        <Suspense fallback={null}>
          <LoreIntroCutsceneModal
            open={introOpen}
            onComplete={() => {
              markLoreIntroSeen();
              setIntroOpen(false);
            }}
          />
        </Suspense>
      )}
      {onlineArenaOpen && (
        <Suspense fallback={null}>
          <OnlineArenaModal
            open={onlineArenaOpen}
            captureCharges={captureCharges}
            ownedUnits={ownedUnits}
            teamUnitIds={teamUnitIds}
            centelhas={centelhas}
            onSpendCentelhas={onSpendCentelhas}
            onClose={() => setOnlineArenaOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};
