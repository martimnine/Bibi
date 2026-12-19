import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { StorageLike } from './persistence';
import type { MentorMessage, ScreenTab } from '../types/game';

export const UI_SETTINGS_STORAGE_KEY = 'bibitopia_ui_settings_v1';
const UI_SETTINGS_SCHEMA_VERSION = 1;

export interface UiSettingsSnapshot {
  muted: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  mentorEnabled: boolean;
  speedMultiplier: 1 | 2;
  autoWave: boolean;
  gamepadEnabled: boolean;
  reducedShakeAndFlash?: boolean;
}

const DEFAULT_MASTER_VOLUME = 0.72;
const DEFAULT_MUSIC_VOLUME = 0.34;
const DEFAULT_SFX_VOLUME = 1;

function clampVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

const DEFAULT_UI_SETTINGS: UiSettingsSnapshot = {
  muted: false,
  masterVolume: DEFAULT_MASTER_VOLUME,
  musicVolume: DEFAULT_MUSIC_VOLUME,
  sfxVolume: DEFAULT_SFX_VOLUME,
  mentorEnabled: true,
  speedMultiplier: 1,
  autoWave: false,
  gamepadEnabled: true,
  reducedShakeAndFlash: false,
};

function resolveStorage(customStorage?: StorageLike | null): StorageLike | null {
  if (customStorage !== undefined) return customStorage;
  if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
    return null;
  }
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function loadUiSettings(
  customStorage?: StorageLike | null,
): UiSettingsSnapshot {
  const storage = resolveStorage(customStorage);
  if (!storage) return { ...DEFAULT_UI_SETTINGS };

  try {
    const raw = storage.getItem(UI_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_UI_SETTINGS };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_UI_SETTINGS };
    }
    const rec = parsed as Record<string, unknown>;
    return {
      muted: typeof rec.muted === 'boolean' ? rec.muted : false,
      masterVolume: clampVolume(rec.masterVolume, DEFAULT_MASTER_VOLUME),
      musicVolume: clampVolume(rec.musicVolume, DEFAULT_MUSIC_VOLUME),
      sfxVolume: clampVolume(rec.sfxVolume, DEFAULT_SFX_VOLUME),
      mentorEnabled:
        typeof rec.mentorEnabled === 'boolean' ? rec.mentorEnabled : true,
      speedMultiplier: rec.speedMultiplier === 2 ? 2 : 1,
      autoWave: typeof rec.autoWave === 'boolean' ? rec.autoWave : false,
      gamepadEnabled:
        typeof rec.gamepadEnabled === 'boolean' ? rec.gamepadEnabled : true,
      reducedShakeAndFlash:
        typeof rec.reducedShakeAndFlash === 'boolean'
          ? rec.reducedShakeAndFlash
          : false,
    };
  } catch {
    return { ...DEFAULT_UI_SETTINGS };
  }
}

export function persistUiSettings(
  settings: UiSettingsSnapshot,
  customStorage?: StorageLike | null,
): boolean {
  const storage = resolveStorage(customStorage);
  if (!storage) return false;

  try {
    storage.setItem(
      UI_SETTINGS_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: UI_SETTINGS_SCHEMA_VERSION,
        muted: settings.muted,
        masterVolume: clampVolume(settings.masterVolume, DEFAULT_MASTER_VOLUME),
        musicVolume: clampVolume(settings.musicVolume, DEFAULT_MUSIC_VOLUME),
        sfxVolume: clampVolume(settings.sfxVolume, DEFAULT_SFX_VOLUME),
        mentorEnabled: settings.mentorEnabled,
        speedMultiplier: settings.speedMultiplier,
        autoWave: settings.autoWave,
        gamepadEnabled: settings.gamepadEnabled ?? true,
        reducedShakeAndFlash: settings.reducedShakeAndFlash ?? false,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function useUiSettingsState() {
  const [initial] = useState<UiSettingsSnapshot>(() => loadUiSettings());
  const [activeTab, setActiveTab] = useState<ScreenTab>('play');
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(
    initial.speedMultiplier,
  );
  const [muted, setMuted] = useState(initial.muted);
  const [masterVolume, setMasterVolumeState] = useState(initial.masterVolume);
  const [musicVolume, setMusicVolumeState] = useState(initial.musicVolume);
  const [sfxVolume, setSfxVolumeState] = useState(initial.sfxVolume);
  const [mentorEnabled, setMentorEnabled] = useState(initial.mentorEnabled);
  const [mentorMessage, setMentorMessage] = useState<MentorMessage | null>(
    null,
  );
  const [recruitMode, setRecruitMode] = useState(false);
  const [cameraPresetNonce, setCameraPresetNonce] = useState(0);
  const [studioCharacterId, setStudioCharacterId] = useState('cipoalho');
  const [autoWave, setAutoWave] = useState(initial.autoWave);
  const [gamepadEnabled, setGamepadEnabled] = useState(initial.gamepadEnabled);
  const [reducedShakeAndFlash, setReducedShakeAndFlash] = useState(
    Boolean(initial.reducedShakeAndFlash),
  );

  const setMasterVolume = useCallback((volume: number) => {
    const clamped = clampVolume(volume, DEFAULT_MASTER_VOLUME);
    setMasterVolumeState(clamped);
    soundEngine.setMasterVolume(clamped);
  }, []);

  const setMusicVolume = useCallback((volume: number) => {
    const clamped = clampVolume(volume, DEFAULT_MUSIC_VOLUME);
    setMusicVolumeState(clamped);
    soundEngine.setMusicVolume(clamped);
  }, []);

  const setSfxVolume = useCallback((volume: number) => {
    const clamped = clampVolume(volume, DEFAULT_SFX_VOLUME);
    setSfxVolumeState(clamped);
    soundEngine.setSfxVolume(clamped);
  }, []);

  useEffect(() => {
    soundEngine.setMuted(muted);
    soundEngine.setMasterVolume(masterVolume);
    soundEngine.setMusicVolume(musicVolume);
    soundEngine.setSfxVolume(sfxVolume);
    persistUiSettings({
      muted,
      masterVolume,
      musicVolume,
      sfxVolume,
      mentorEnabled,
      speedMultiplier,
      autoWave,
      gamepadEnabled,
      reducedShakeAndFlash,
    });
  }, [
    muted,
    masterVolume,
    musicVolume,
    sfxVolume,
    mentorEnabled,
    speedMultiplier,
    autoWave,
    gamepadEnabled,
    reducedShakeAndFlash,
  ]);

  const pushMentor = useCallback(
    (msg: Omit<MentorMessage, 'id'>) => {
      if (!mentorEnabled) return;
      setMentorMessage({
        ...msg,
        id: `mentor-${Date.now()}-${Math.random()}`,
      });
    },
    [mentorEnabled],
  );

  const handleDismissMentor = useCallback(() => {
    setMentorMessage(null);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  return {
    activeTab,
    setActiveTab,
    speedMultiplier,
    setSpeedMultiplier,
    muted,
    masterVolume,
    setMasterVolume,
    musicVolume,
    setMusicVolume,
    sfxVolume,
    setSfxVolume,
    mentorEnabled,
    setMentorEnabled,
    mentorMessage,
    setMentorMessage,
    recruitMode,
    setRecruitMode,
    cameraPresetNonce,
    setCameraPresetNonce,
    studioCharacterId,
    setStudioCharacterId,
    autoWave,
    setAutoWave,
    gamepadEnabled,
    setGamepadEnabled,
    reducedShakeAndFlash,
    setReducedShakeAndFlash,
    pushMentor,
    handleDismissMentor,
    handleToggleMute,
  };
}
