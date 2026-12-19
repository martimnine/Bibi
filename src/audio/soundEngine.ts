import { registerKenneyUiAudio } from './kenneyUiAudio';
import {
  MusicSequencer,
  type MusicBiomeMood,
  type MusicMode,
} from './musicSequencer';
import type { BiomeType } from '../types/game';
import {
  synthesizeCaptureSound,
  synthesizeCoinPickupSound,
  synthesizeDefeatSound,
  synthesizeEvolveSound,
  synthesizeHitSound,
  synthesizePlacePopSound,
  synthesizeSequence,
  synthesizeShotSound,
  synthesizeSpecialSound,
  synthesizeTapClickSound,
  synthesizeVictorySound,
  synthesizeWaveStartSound,
  type AudioEnvelopeOptions,
  type HitEffectiveness,
  type SynthDrivers,
} from './soundPresets';

export type { HitEffectiveness } from './soundPresets';
export type { MusicBiomeMood, MusicMode } from './musicSequencer';

const DEFAULT_MASTER_VOLUME = 0.72;
const DEFAULT_SFX_VOLUME = 1.0;
const SHOT_THROTTLE_MS = 70;
const HIT_THROTTLE_MS = 65;
const FAINT_THROTTLE_MS = 85;
const COIN_THROTTLE_MS = 65;
const TAP_THROTTLE_MS = 5;
const UI_THROTTLE_MS = 28;
const EVOLVE_THROTTLE_MS = 120;
const OUTCOME_THROTTLE_MS = 250;

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private softLimiter: WaveShaperNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private masterVolume = DEFAULT_MASTER_VOLUME;
  private sfxVolume = DEFAULT_SFX_VOLUME;
  private readonly music = new MusicSequencer();
  private unlockListenerAttached = false;
  private unlockHandler: (() => void) | null = null;

  private readonly registeredKeys = new Set<string>();
  private readonly rawBuffers = new Map<string, ArrayBuffer>();
  private readonly decodedBuffers = new Map<string, AudioBuffer>();
  private readonly decodingKeys = new Set<string>();
  private readonly activeVoiceEnds: number[] = [];

  private lastShotMs = -Infinity;
  private lastHitMs = -Infinity;
  private lastFaintMs = -Infinity;
  private lastCoinMs = -Infinity;
  private lastTapMs = -Infinity;
  private lastPlaceMs = -Infinity;
  private lastRecallMs = -Infinity;
  private lastUiMs = -Infinity;
  private lastEvolveMs = -Infinity;
  private lastWaveStartMs = -Infinity;
  private lastOutcomeMs = -Infinity;

  constructor(autoRegisterKenney = true) {
    if (autoRegisterKenney) {
      registerKenneyUiAudio((key, url) => this.registerCustomAudio(key, url));
    }
  }

  public registerCustomAudio(key: string, url: string): void {
    this.registeredKeys.add(key);
    if (typeof fetch !== 'function') return;

    void fetch(url)
      .then((res) => {
        if (!res || !res.ok) return null;
        return res.arrayBuffer();
      })
      .then((buffer) => {
        if (!buffer) return;
        this.rawBuffers.set(key, buffer);
        if (this.ctx) {
          this.decodeEntry(key, buffer);
        }
      })
      .catch(() => {
        // Fallback procedural synth covers failed fetches
      });
  }

  public getRegisteredCustomKeys(): string[] {
    return Array.from(this.registeredKeys);
  }

  public getLoadedCustomKeys(): string[] {
    return Array.from(this.decodedBuffers.keys());
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.music.setMuted(muted, this.ctx);
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.masterVolume,
        now,
        0.015,
      );
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(
        this.masterVolume,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(
        this.sfxVolume,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setMusicVolume(volume: number): void {
    this.music.setVolume(volume, this.ctx);
  }

  public getMusicVolume(): number {
    return this.music.getVolume();
  }

  public setMusicMode(
    mode: MusicMode,
    biome?: BiomeType | MusicBiomeMood,
  ): void {
    if (mode !== 'none' && !this.ctx && !this.muted) {
      this.attachUnlockListener();
    }
    this.music.setMode(mode, this.ctx, this.masterGain, biome);
  }

  public getMusicMode(): MusicMode {
    return this.music.getMode();
  }

  public getMusicBiome(): MusicBiomeMood {
    return this.music.getBiome();
  }

  public setMusicDucked(ducked: boolean): void {
    this.music.setDucked(ducked, this.ctx);
  }

  public dispose(): void {
    this.detachUnlockListener();
    this.music.dispose();
  }

  private attachUnlockListener(): void {
    if (this.unlockListenerAttached || typeof window === 'undefined') return;
    if (typeof window.addEventListener !== 'function') return;
    this.unlockListenerAttached = true;
    this.unlockHandler = () => {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (ctx) {
        this.detachUnlockListener();
      }
    };
    window.addEventListener('pointerdown', this.unlockHandler, { passive: true });
    window.addEventListener('keydown', this.unlockHandler, { passive: true });
  }

  private detachUnlockListener(): void {
    if (!this.unlockListenerAttached || !this.unlockHandler) return;
    this.unlockListenerAttached = false;
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('pointerdown', this.unlockHandler);
      window.removeEventListener('keydown', this.unlockHandler);
    }
    this.unlockHandler = null;
  }

  private nowMs(): number {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(10, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.002, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.1, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(
          this.muted ? 0 : this.masterVolume,
          this.ctx.currentTime,
        );

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);

        if (typeof this.ctx.createWaveShaper === 'function') {
          this.softLimiter = this.ctx.createWaveShaper();
          this.softLimiter.curve = this.createSoftLimiterCurve();
          this.softLimiter.oversample = '2x';
          this.sfxGain.connect(this.compressor);
          this.compressor.connect(this.softLimiter);
          this.softLimiter.connect(this.masterGain);
        } else {
          this.sfxGain.connect(this.compressor);
          this.compressor.connect(this.masterGain);
        }
        this.masterGain.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx
        .resume()
        .then(() => {
          this.music.sync(this.ctx, this.masterGain);
        })
        .catch(() => {});
    }

    this.detachUnlockListener();
    this.decodeAllPending();
    this.music.sync(this.ctx, this.masterGain);
    return this.ctx;
  }

  private decodeAllPending(): void {
    if (!this.ctx) return;
    for (const [key, bytes] of this.rawBuffers.entries()) {
      if (!this.decodedBuffers.has(key) && !this.decodingKeys.has(key)) {
        this.decodeEntry(key, bytes);
      }
    }
  }

  private decodeEntry(key: string, bytes: ArrayBuffer): void {
    const ctx = this.ctx;
    if (!ctx || this.decodingKeys.has(key)) return;
    this.decodingKeys.add(key);

    try {
      const copy = bytes.slice(0);
      const promise = ctx.decodeAudioData(
        copy,
        (decoded) => {
          this.decodingKeys.delete(key);
          if (decoded) this.decodedBuffers.set(key, decoded);
        },
        () => {
          this.decodingKeys.delete(key);
        },
      );
      if (promise && typeof promise.then === 'function') {
        void promise
          .then((decoded) => {
            this.decodingKeys.delete(key);
            if (decoded) this.decodedBuffers.set(key, decoded);
          })
          .catch(() => {
            this.decodingKeys.delete(key);
          });
      }
    } catch {
      this.decodingKeys.delete(key);
    }
  }

  private createSoftLimiterCurve(): Float32Array<ArrayBuffer> {
    const samples = 256;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    const norm = Math.tanh(1.15);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh(x * 1.15) / norm;
    }
    return curve;
  }

  private getPolyphonyGainScale(ctx: AudioContext, endTime: number): number {
    const now = ctx.currentTime;
    while (this.activeVoiceEnds.length > 0 && this.activeVoiceEnds[0] <= now) {
      this.activeVoiceEnds.shift();
    }
    this.activeVoiceEnds.push(endTime);
    if (this.activeVoiceEnds.length > 24) {
      this.activeVoiceEnds.shift();
    }
    const overflow = Math.max(0, this.activeVoiceEnds.length - 3);
    return Math.max(0.45, 1 / Math.sqrt(1 + overflow * 0.25));
  }

  private getOutputNode(ctx: AudioContext): AudioNode {
    return this.sfxGain ?? this.compressor ?? this.masterGain ?? ctx.destination;
  }

  private playCustomBuffer(
    key: string,
    volume = 0.55,
    pitchJitter = 0,
    baseRate = 1,
  ): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    const buffer = this.decodedBuffers.get(key);
    if (!buffer) return false;

    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      if (
        (pitchJitter > 0 || baseRate !== 1) &&
        source.playbackRate &&
        typeof source.playbackRate.setValueAtTime === 'function'
      ) {
        const rate = baseRate + (Math.random() * 2 - 1) * pitchJitter;
        source.playbackRate.setValueAtTime(rate, ctx.currentTime);
      }
      const gain = ctx.createGain();
      const headroom = this.getPolyphonyGainScale(
        ctx,
        ctx.currentTime + Math.min(0.4, buffer.duration || 0.15),
      );
      gain.gain.setValueAtTime(volume * headroom, ctx.currentTime);
      source.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      source.start(ctx.currentTime);
      return true;
    } catch {
      return false;
    }
  }

  private readonly drivers: SynthDrivers = {
    playTone: (opts: AudioEnvelopeOptions) => this.playTone(opts),
    playNoiseBurst: (duration, cutoffFreq, filterType, gainLevel, delay) =>
      this.playNoiseBurst(duration, cutoffFreq, filterType, gainLevel, delay),
  };

  private playTone({
    freqStart,
    freqEnd,
    duration,
    type = 'triangle',
    gainLevel = 0.06,
    delay = 0,
    filterFreq,
    slideMode = 'exp',
    attack,
  }: AudioEnvelopeOptions): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delay;
      const safeStart = Math.max(20, freqStart);
      const safeEnd = Math.max(20, freqEnd);
      const safeDur = Math.max(0.015, duration);
      const attackDur = Math.max(0.002, Math.min(attack ?? safeDur * 0.2, 0.025, safeDur * 0.45));
      const scaledGain = Math.max(
        0.0005,
        gainLevel * this.getPolyphonyGainScale(ctx, now + safeDur),
      );

      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(safeStart, now);
      if (slideMode === 'linear') {
        osc.frequency.linearRampToValueAtTime(safeEnd, now + safeDur);
      } else {
        osc.frequency.exponentialRampToValueAtTime(safeEnd, now + safeDur);
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(scaledGain, now + attackDur);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      if (filterFreq && filterFreq > 0) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, now);
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.connect(this.getOutputNode(ctx));
      osc.start(now);
      osc.stop(now + safeDur + 0.02);
    } catch {
      // Ignore Web Audio errors under headless / strict policies
    }
  }

  private playNoiseBurst(
    duration: number,
    cutoffFreq: number,
    filterType: BiquadFilterType = 'bandpass',
    gainLevel = 0.045,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      if (!this.noiseBuffer) {
        const length = Math.max(1024, Math.floor(ctx.sampleRate * 0.35));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }

      const now = ctx.currentTime + delay;
      const safeDur = Math.max(0.02, duration);
      const scaledGain = Math.max(
        0.0005,
        gainLevel * this.getPolyphonyGainScale(ctx, now + safeDur),
      );

      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(Math.max(60, cutoffFreq), now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(scaledGain, now + Math.min(0.004, safeDur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      source.start(now);
      source.stop(now + safeDur + 0.02);
    } catch {
      // Ignore Web Audio noise failures
    }
  }

  public playTap(): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastTapMs < TAP_THROTTLE_MS) return;
    this.lastTapMs = now;
    if (this.playCustomBuffer('tap', 0.62, 0.04, 1.1)) return;
    synthesizeTapClickSound(this.drivers);
  }

  public playPlace(): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastPlaceMs < UI_THROTTLE_MS) return;
    this.lastPlaceMs = now;
    if (this.playCustomBuffer('place', 0.68, 0.03, 1.08)) return;
    synthesizePlacePopSound(this.drivers);
  }

  public playRecall(): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastRecallMs < UI_THROTTLE_MS) return;
    this.lastRecallMs = now;
    if (this.playCustomBuffer('recall', 0.54, 0.025)) return;
    const jitter = 0.97 + Math.random() * 0.06;
    this.playTone({
      freqStart: 460 * jitter,
      freqEnd: 240 * jitter,
      duration: 0.075,
      type: 'sine',
      gainLevel: 0.06,
    });
  }

  public playError(): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastUiMs < UI_THROTTLE_MS) return;
    this.lastUiMs = now;
    if (this.playCustomBuffer('error', 0.55, 0.015)) return;
    const jitter = 0.98 + Math.random() * 0.04;
    this.playTone({
      freqStart: 210 * jitter,
      freqEnd: 130 * jitter,
      duration: 0.11,
      type: 'sawtooth',
      gainLevel: 0.055,
      filterFreq: 900,
    });
  }

  public playShot(elementOrKind: string, characterId?: string): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastShotMs < SHOT_THROTTLE_MS) return;
    this.lastShotMs = now;
    const cue = characterId ? `${elementOrKind} ${characterId}` : elementOrKind;
    synthesizeShotSound(this.drivers, cue);
  }

  public playSpecial(elementOrKind: string, characterId?: string): void {
    if (this.muted) return;
    synthesizeSpecialSound(this.drivers, characterId || elementOrKind);
  }

  public playHit(effectiveness: HitEffectiveness): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastHitMs < HIT_THROTTLE_MS) return;
    this.lastHitMs = now;
    synthesizeHitSound(this.drivers, effectiveness);
  }

  public playFaint(): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastFaintMs < FAINT_THROTTLE_MS) return;
    this.lastFaintMs = now;
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone({
      freqStart: 360 * jitter,
      freqEnd: 110 * jitter,
      duration: 0.14,
      type: 'triangle',
      gainLevel: 0.05,
    });
  }

  public playDamageBase(): void {
    if (this.muted) return;
    const jitter = 0.95 + Math.random() * 0.1;
    this.playNoiseBurst(0.14, 420 * jitter, 'lowpass', 0.07);
    this.playTone({
      freqStart: 170 * jitter,
      freqEnd: 62 * jitter,
      duration: 0.18,
      type: 'sawtooth',
      gainLevel: 0.075,
      filterFreq: 680,
    });
  }

  public playCoinPickup(amount = 10): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastCoinMs < COIN_THROTTLE_MS) return;
    this.lastCoinMs = now;
    synthesizeCoinPickupSound(this.drivers, amount);
  }

  public playEvolve(): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastEvolveMs < EVOLVE_THROTTLE_MS) return;
    this.lastEvolveMs = now;
    synthesizeEvolveSound(this.drivers);
  }

  public playUpgrade(): void {
    this.playEvolve();
  }

  public playWaveStart(): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastWaveStartMs < EVOLVE_THROTTLE_MS) return;
    this.lastWaveStartMs = now;
    synthesizeWaveStartSound(this.drivers);
  }

  public playVictory(): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastOutcomeMs < OUTCOME_THROTTLE_MS) return;
    this.lastOutcomeMs = now;
    synthesizeVictorySound(this.drivers);
  }

  public playDefeat(): void {
    if (this.muted) return;
    const now = this.nowMs();
    if (now - this.lastOutcomeMs < OUTCOME_THROTTLE_MS) return;
    this.lastOutcomeMs = now;
    synthesizeDefeatSound(this.drivers);
  }

  public playBossAlert(): void {
    if (this.muted) return;
    synthesizeSequence(this.drivers, [220, 196, 174.61], 0.12, 0.28, 0.11, 0.075);
  }

  public playCaptureAttempt(success: boolean): void {
    if (this.muted) return;
    synthesizeCaptureSound(this.drivers, success);
  }

  public playCaptureSuccess(): void {
    this.playCaptureAttempt(true);
  }

  public playCaptureFail(): void {
    this.playCaptureAttempt(false);
  }

  public play(soundKey: string): void {
    switch (soundKey) {
      case 'tap':
      case 'click':
        this.playTap();
        break;
      case 'place':
        this.playPlace();
        break;
      case 'recall':
        this.playRecall();
        break;
      case 'error':
        this.playError();
        break;
      case 'evolve':
      case 'upgrade':
        this.playEvolve();
        break;
      case 'coin':
      case 'coin_pickup':
        this.playCoinPickup();
        break;
      case 'capture_success':
        this.playCaptureAttempt(true);
        break;
      case 'capture_fail':
        this.playCaptureAttempt(false);
        break;
      case 'boss_alert':
        this.playBossAlert();
        break;
      case 'wave_start':
        this.playWaveStart();
        break;
      case 'victory':
        this.playVictory();
        break;
      case 'defeat':
        this.playDefeat();
        break;
      default:
        this.playTap();
        break;
    }
  }
}

export const soundEngine = new SoundEngine(true);
