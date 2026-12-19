import type { BiomeType } from '../types/game';

export type MusicMode = 'none' | 'lobby' | 'battle' | 'boss';
export type MusicBiomeMood = 'sunny' | 'icy' | 'forest' | 'mystic';

export function resolveMusicBiome(
  biome?: BiomeType | MusicBiomeMood,
): MusicBiomeMood {
  switch (biome) {
    case 'sunny':
    case 'grassland':
    case 'town':
    case 'arid':
      return 'sunny';
    case 'icy':
    case 'snow':
    case 'coast':
      return 'icy';
    case 'forest':
      return 'forest';
    case 'mystic':
    case 'graveyard':
    case 'castle':
      return 'mystic';
    default:
      return 'sunny';
  }
}

interface SequencerStep {
  bass?: number;
  lead?: number;
  leadDur?: number;
  chord?: readonly number[];
  arp?: number;
  kick?: boolean;
  snare?: boolean;
  hat?: boolean;
}

interface BiomeProfile {
  battleBpm: number;
  bossBpm: number;
  bassType: OscillatorType;
  bassFilterFreq: number;
  leadType: OscillatorType;
  leadShimmer?: boolean;
  leadFilterFreq: number;
  padType: OscillatorType;
  padGain: number;
  padDurMult: number;
  arpType: OscillatorType;
  arpFilterFreq: number;
  pattern: readonly SequencerStep[];
}

// MIDI note -> Hz
function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Lobby: 112 BPM, 32-step (2-bar) upbeat C major / A minor groove
const LOBBY_BPM = 112;
const LOBBY_PATTERN: readonly SequencerStep[] = [
  // Bar 1 (Cmaj7 -> Am7)
  { bass: 48, lead: 72, leadDur: 0.16, chord: [60, 64, 67, 71], kick: true, hat: true },
  { hat: true },
  { lead: 76, leadDur: 0.14, hat: true },
  { bass: 48, hat: true },
  { snare: true, lead: 79, leadDur: 0.18, hat: true },
  { hat: true },
  { bass: 55, lead: 76, leadDur: 0.12, hat: true },
  { kick: true, hat: true },

  { bass: 45, lead: 72, leadDur: 0.18, chord: [57, 60, 64, 67], kick: true, hat: true },
  { hat: true },
  { lead: 74, leadDur: 0.14, hat: true },
  { bass: 45, hat: true },
  { snare: true, lead: 76, leadDur: 0.2, hat: true },
  { hat: true },
  { bass: 52, lead: 79, leadDur: 0.14, hat: true },
  { hat: true },

  // Bar 2 (Fmaj7 -> G6)
  { bass: 41, lead: 77, leadDur: 0.16, chord: [53, 57, 60, 64], kick: true, hat: true },
  { hat: true },
  { lead: 76, leadDur: 0.14, hat: true },
  { bass: 41, hat: true },
  { snare: true, lead: 72, leadDur: 0.18, hat: true },
  { hat: true },
  { bass: 48, lead: 74, leadDur: 0.14, hat: true },
  { kick: true, hat: true },

  { bass: 43, lead: 79, leadDur: 0.18, chord: [55, 59, 62, 64], kick: true, hat: true },
  { hat: true },
  { lead: 76, leadDur: 0.14, hat: true },
  { bass: 43, hat: true },
  { snare: true, lead: 74, leadDur: 0.16, hat: true },
  { hat: true },
  { bass: 50, lead: 72, leadDur: 0.16, hat: true },
  { kick: true, hat: true },
];

// Sunny (grassland, town, arid): warm bright marimba/brass major/mixolydian feel
const SUNNY_PATTERN: readonly SequencerStep[] = [
  // Bar 1 (Fmaj7 -> C/E)
  { bass: 41, lead: 69, leadDur: 0.14, chord: [57, 60, 64], arp: 77, kick: true, hat: true },
  { hat: true },
  { bass: 53, arp: 81, hat: true },
  { lead: 72, leadDur: 0.12, hat: true },
  { bass: 41, snare: true, lead: 74, leadDur: 0.14, arp: 84, kick: true, hat: true },
  { hat: true },
  { bass: 53, lead: 72, leadDur: 0.12, arp: 81, hat: true },
  { kick: true, hat: true },

  { bass: 40, lead: 76, leadDur: 0.16, chord: [55, 60, 64], arp: 79, kick: true, hat: true },
  { hat: true },
  { bass: 52, arp: 84, hat: true },
  { lead: 72, leadDur: 0.12, hat: true },
  { bass: 40, snare: true, lead: 74, leadDur: 0.18, arp: 88, hat: true },
  { hat: true },
  { bass: 48, arp: 84, hat: true },
  { kick: true, hat: true },

  // Bar 2 (Dm7 -> Eb/Bb Mixolydian lift -> C7)
  { bass: 38, lead: 69, leadDur: 0.14, chord: [53, 57, 60], arp: 77, kick: true, hat: true },
  { hat: true },
  { bass: 50, arp: 81, hat: true },
  { lead: 74, leadDur: 0.12, hat: true },
  { bass: 38, snare: true, arp: 86, kick: true, hat: true },
  { hat: true },
  { bass: 50, lead: 72, leadDur: 0.14, arp: 81, hat: true },
  { kick: true, hat: true },

  { bass: 46, lead: 70, leadDur: 0.14, chord: [58, 62, 65], arp: 82, kick: true, hat: true },
  { hat: true },
  { bass: 48, arp: 84, hat: true },
  { lead: 72, leadDur: 0.12, hat: true },
  { bass: 48, snare: true, lead: 76, leadDur: 0.18, arp: 88, hat: true },
  { hat: true },
  { bass: 55, lead: 79, leadDur: 0.14, arp: 84, kick: true, hat: true },
  { snare: true, hat: true },
];

// Icy (snow, coast): crystalline celesta / bell shimmer + crisp winter progression
const ICY_PATTERN: readonly SequencerStep[] = [
  // Bar 1 (Em9 -> Cmaj7#11)
  { bass: 40, lead: 76, leadDur: 0.2, chord: [59, 64, 66], arp: 88, kick: true, hat: true },
  { hat: true },
  { bass: 52, arp: 91, hat: true },
  { lead: 79, leadDur: 0.18, hat: true },
  { bass: 40, snare: true, arp: 95, kick: true, hat: true },
  { hat: true },
  { bass: 52, lead: 83, leadDur: 0.22, arp: 91, hat: true },
  { kick: true, hat: true },

  { bass: 36, lead: 78, leadDur: 0.2, chord: [55, 60, 66], arp: 84, kick: true, hat: true },
  { hat: true },
  { bass: 48, arp: 88, hat: true },
  { lead: 79, leadDur: 0.16, hat: true },
  { bass: 36, snare: true, lead: 83, leadDur: 0.24, arp: 91, hat: true },
  { hat: true },
  { bass: 48, arp: 88, hat: true },
  { kick: true, hat: true },

  // Bar 2 (Am9 -> B7sus4)
  { bass: 45, lead: 81, leadDur: 0.2, chord: [57, 60, 64], arp: 88, kick: true, hat: true },
  { hat: true },
  { bass: 57, arp: 93, hat: true },
  { lead: 79, leadDur: 0.16, hat: true },
  { bass: 45, snare: true, arp: 96, kick: true, hat: true },
  { hat: true },
  { bass: 52, lead: 76, leadDur: 0.18, arp: 91, hat: true },
  { kick: true, hat: true },

  { bass: 47, lead: 78, leadDur: 0.2, chord: [59, 64, 66], arp: 88, kick: true, hat: true },
  { hat: true },
  { bass: 59, arp: 90, hat: true },
  { lead: 79, leadDur: 0.16, hat: true },
  { bass: 47, snare: true, lead: 83, leadDur: 0.22, arp: 95, hat: true },
  { hat: true },
  { bass: 54, lead: 78, leadDur: 0.18, arp: 90, kick: true, hat: true },
  { snare: true, hat: true },
];

// Forest: wooden marimba + lush flute-like sine/triangle pad
const FOREST_PATTERN: readonly SequencerStep[] = [
  // Bar 1 (Gm7 -> Fmaj7)
  { bass: 43, lead: 74, leadDur: 0.24, chord: [58, 62, 65], arp: 79, kick: true, hat: true },
  { hat: true },
  { bass: 55, arp: 82, hat: true },
  { lead: 77, leadDur: 0.2, hat: true },
  { bass: 43, snare: true, arp: 86, kick: true, hat: true },
  { hat: true },
  { bass: 55, lead: 79, leadDur: 0.22, arp: 82, hat: true },
  { kick: true, hat: true },

  { bass: 41, lead: 76, leadDur: 0.24, chord: [57, 60, 64], arp: 77, kick: true, hat: true },
  { hat: true },
  { bass: 53, arp: 81, hat: true },
  { lead: 74, leadDur: 0.18, hat: true },
  { bass: 41, snare: true, lead: 72, leadDur: 0.26, arp: 84, hat: true },
  { hat: true },
  { bass: 53, arp: 81, hat: true },
  { kick: true, hat: true },

  // Bar 2 (Ebmaj7 -> D7sus4)
  { bass: 39, lead: 74, leadDur: 0.24, chord: [55, 58, 62], arp: 79, kick: true, hat: true },
  { hat: true },
  { bass: 51, arp: 82, hat: true },
  { lead: 77, leadDur: 0.18, hat: true },
  { bass: 39, snare: true, arp: 86, kick: true, hat: true },
  { hat: true },
  { bass: 51, lead: 75, leadDur: 0.2, arp: 82, hat: true },
  { kick: true, hat: true },

  { bass: 38, lead: 74, leadDur: 0.22, chord: [57, 60, 62], arp: 79, kick: true, hat: true },
  { hat: true },
  { bass: 50, arp: 81, hat: true },
  { lead: 72, leadDur: 0.18, hat: true },
  { bass: 38, snare: true, lead: 69, leadDur: 0.26, arp: 84, hat: true },
  { hat: true },
  { bass: 45, lead: 74, leadDur: 0.18, arp: 81, kick: true, hat: true },
  { snare: true, hat: true },
];

// Mystic (graveyard, castle): darker minor synth-strings + tense percussion
const MYSTIC_PATTERN: readonly SequencerStep[] = [
  // Bar 1 (Dm -> Bb)
  { bass: 38, lead: 62, leadDur: 0.18, chord: [53, 57, 62], arp: 74, kick: true, hat: true },
  { hat: true },
  { bass: 50, arp: 77, hat: true },
  { lead: 65, leadDur: 0.14, hat: true },
  { bass: 38, snare: true, arp: 81, kick: true, hat: true },
  { hat: true },
  { bass: 50, lead: 69, leadDur: 0.18, arp: 77, hat: true },
  { kick: true, hat: true },

  { bass: 46, lead: 67, leadDur: 0.18, chord: [58, 62, 65], arp: 74, kick: true, hat: true },
  { hat: true },
  { bass: 58, arp: 77, hat: true },
  { lead: 65, leadDur: 0.14, hat: true },
  { bass: 46, snare: true, lead: 69, leadDur: 0.2, arp: 82, hat: true },
  { hat: true },
  { bass: 53, arp: 77, hat: true },
  { kick: true, hat: true },

  // Bar 2 (C -> A7)
  { bass: 48, lead: 72, leadDur: 0.18, chord: [55, 60, 64], arp: 76, kick: true, hat: true },
  { hat: true },
  { bass: 60, arp: 79, hat: true },
  { lead: 69, leadDur: 0.14, hat: true },
  { bass: 48, snare: true, arp: 84, kick: true, hat: true },
  { hat: true },
  { bass: 55, lead: 67, leadDur: 0.16, arp: 79, hat: true },
  { kick: true, hat: true },

  { bass: 45, lead: 69, leadDur: 0.18, chord: [57, 61, 64], arp: 76, kick: true, hat: true },
  { hat: true },
  { bass: 57, arp: 81, hat: true },
  { lead: 67, leadDur: 0.14, hat: true },
  { bass: 45, snare: true, lead: 64, leadDur: 0.2, arp: 85, hat: true },
  { hat: true },
  { bass: 52, lead: 62, leadDur: 0.16, arp: 81, kick: true, hat: true },
  { snare: true, hat: true },
];

const BIOME_PROFILES: Record<MusicBiomeMood, BiomeProfile> = {
  sunny: {
    battleBpm: 128,
    bossBpm: 146,
    bassType: 'triangle',
    bassFilterFreq: 560,
    leadType: 'triangle',
    leadFilterFreq: 2400,
    padType: 'sawtooth',
    padGain: 0.032,
    padDurMult: 3.5,
    arpType: 'triangle',
    arpFilterFreq: 3200,
    pattern: SUNNY_PATTERN,
  },
  icy: {
    battleBpm: 126,
    bossBpm: 144,
    bassType: 'triangle',
    bassFilterFreq: 480,
    leadType: 'sine',
    leadShimmer: true,
    leadFilterFreq: 4200,
    padType: 'sine',
    padGain: 0.038,
    padDurMult: 4.5,
    arpType: 'sine',
    arpFilterFreq: 4600,
    pattern: ICY_PATTERN,
  },
  forest: {
    battleBpm: 124,
    bossBpm: 142,
    bassType: 'triangle',
    bassFilterFreq: 440,
    leadType: 'sine',
    leadFilterFreq: 2100,
    padType: 'triangle',
    padGain: 0.04,
    padDurMult: 5.0,
    arpType: 'triangle',
    arpFilterFreq: 2600,
    pattern: FOREST_PATTERN,
  },
  mystic: {
    battleBpm: 134,
    bossBpm: 150,
    bassType: 'sawtooth',
    bassFilterFreq: 520,
    leadType: 'square',
    leadFilterFreq: 1850,
    padType: 'sawtooth',
    padGain: 0.03,
    padDurMult: 4.5,
    arpType: 'triangle',
    arpFilterFreq: 3200,
    pattern: MYSTIC_PATTERN,
  },
};

export class MusicSequencer {
  private mode: MusicMode = 'none';
  private biome: MusicBiomeMood = 'sunny';
  private volume = 0.34;
  private ducked = false;
  private muted = false;

  private musicGain: GainNode | null = null;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private noiseBuffer: AudioBuffer | null = null;

  public getMode(): MusicMode {
    return this.mode;
  }

  public getBiome(): MusicBiomeMood {
    return this.biome;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(volume: number, ctx: AudioContext | null): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.applyGain(ctx);
  }

  public setMuted(muted: boolean, ctx: AudioContext | null): void {
    this.muted = muted;
    if (muted) {
      this.stopTimer();
    }
    this.applyGain(ctx);
    if (!muted && this.mode !== 'none' && ctx) {
      this.startTimer(ctx);
    }
  }

  public setDucked(ducked: boolean, ctx: AudioContext | null): void {
    this.ducked = ducked;
    this.applyGain(ctx);
  }

  public setMode(
    mode: MusicMode,
    ctx: AudioContext | null,
    destination: AudioNode | null,
    biome?: BiomeType | MusicBiomeMood,
  ): void {
    const prevMode = this.mode;
    const prevBiome = this.biome;
    this.mode = mode;
    if (biome !== undefined) {
      this.biome = resolveMusicBiome(biome);
    }

    if (mode === 'none') {
      this.stopTimer();
      this.applyGain(ctx);
      return;
    }

    if (!ctx || !destination || this.muted) {
      return;
    }

    this.ensureGainNode(ctx, destination);
    this.applyGain(ctx);

    // Keep phase when transitioning between battle and boss in the same biome
    const switchingIntensity =
      prevBiome === this.biome &&
      ((prevMode === 'battle' && mode === 'boss') ||
        (prevMode === 'boss' && mode === 'battle'));
    if (!switchingIntensity) {
      this.stepIndex = 0;
      this.nextStepTime = ctx.currentTime + 0.05;
    }

    this.startTimer(ctx, destination);
  }

  public sync(ctx: AudioContext | null, destination: AudioNode | null): void {
    if (this.mode === 'none' || this.muted || !ctx || !destination) {
      this.stopTimer();
      return;
    }
    this.ensureGainNode(ctx, destination);
    this.applyGain(ctx);
    this.startTimer(ctx, destination);
  }

  public dispose(): void {
    this.stopTimer();
    this.mode = 'none';
    this.musicGain = null;
  }

  private ensureGainNode(ctx: AudioContext, destination: AudioNode): GainNode {
    if (!this.musicGain) {
      this.musicGain = ctx.createGain();
      const target = this.getEffectiveGain();
      this.musicGain.gain.setValueAtTime(target, ctx.currentTime);
      this.musicGain.connect(destination);
    }
    return this.musicGain;
  }

  private getEffectiveGain(): number {
    if (this.muted || this.mode === 'none') return 0;
    const duckFactor = this.ducked ? 0.38 : 1;
    const modeTrim = this.mode === 'lobby' ? 0.85 : this.mode === 'boss' ? 1.05 : 0.95;
    return this.volume * duckFactor * modeTrim;
  }

  private applyGain(ctx: AudioContext | null): void {
    if (!this.musicGain || !ctx) return;
    try {
      this.musicGain.gain.setTargetAtTime(
        this.getEffectiveGain(),
        ctx.currentTime,
        0.06,
      );
    } catch {
      // Ignore Web Audio gain errors under mocks
    }
  }

  private startTimer(ctx: AudioContext, destination?: AudioNode): void {
    if (this.timerId !== null) return;
    if (destination) {
      this.ensureGainNode(ctx, destination);
    }
    if (this.nextStepTime < ctx.currentTime) {
      this.nextStepTime = ctx.currentTime + 0.04;
    }
    this.timerId = setInterval(() => {
      this.scheduleAhead(ctx);
    }, 65);
    if (typeof (this.timerId as { unref?: () => void }).unref === 'function') {
      (this.timerId as { unref: () => void }).unref();
    }
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private scheduleAhead(ctx: AudioContext): void {
    if (this.muted || this.mode === 'none' || !this.musicGain) return;
    if (ctx.state === 'suspended') return;

    const lookahead = 0.16;
    const profile = BIOME_PROFILES[this.biome];
    const bpm =
      this.mode === 'lobby'
        ? LOBBY_BPM
        : this.mode === 'boss'
          ? profile.bossBpm
          : profile.battleBpm;
    const stepDur = 60 / bpm / 4;

    if (this.nextStepTime < ctx.currentTime - 0.25) {
      this.nextStepTime = ctx.currentTime + 0.03;
    }

    while (this.nextStepTime < ctx.currentTime + lookahead) {
      const pattern = this.mode === 'lobby' ? LOBBY_PATTERN : profile.pattern;
      const step = pattern[this.stepIndex % pattern.length];
      this.scheduleStep(ctx, step, this.nextStepTime, stepDur, profile);
      this.nextStepTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % pattern.length;
    }
  }

  private scheduleStep(
    ctx: AudioContext,
    step: SequencerStep,
    when: number,
    stepDur: number,
    profile: BiomeProfile,
  ): void {
    const out = this.musicGain;
    if (!out) return;

    const isBoss = this.mode === 'boss';
    const isLobby = this.mode === 'lobby';

    // Bass
    if (step.bass !== undefined) {
      this.triggerTone(ctx, out, {
        freq: midiToHz(step.bass),
        when,
        dur: stepDur * (isLobby ? 1.5 : 1.15),
        type: isLobby ? 'triangle' : profile.bassType,
        gain: isBoss ? 0.22 : isLobby ? 0.18 : 0.19,
        filterFreq: isBoss
          ? profile.bassFilterFreq + 160
          : isLobby
            ? 420
            : profile.bassFilterFreq,
      });
    }

    // Lead melody
    if (step.lead !== undefined) {
      this.triggerTone(ctx, out, {
        freq: midiToHz(step.lead),
        when,
        dur: step.leadDur ?? stepDur * 1.4,
        type: isLobby ? 'triangle' : profile.leadType,
        gain: isLobby ? 0.14 : isBoss ? 0.115 : 0.105,
        filterFreq: isLobby ? 2200 : profile.leadFilterFreq,
      });
      if (!isLobby && profile.leadShimmer) {
        this.triggerTone(ctx, out, {
          freq: midiToHz(step.lead + 12),
          when,
          dur: (step.leadDur ?? stepDur * 1.4) * 0.75,
          type: 'sine',
          gain: isBoss ? 0.048 : 0.036,
          filterFreq: 5200,
        });
      }
    }

    // Chord pad (lobby uses sine pad; battle/boss uses biome pad)
    if (step.chord) {
      if (isLobby) {
        for (const note of step.chord) {
          this.triggerTone(ctx, out, {
            freq: midiToHz(note),
            when,
            dur: stepDur * 4.5,
            type: 'sine',
            gain: 0.045,
          });
        }
      } else {
        for (const note of step.chord) {
          this.triggerTone(ctx, out, {
            freq: midiToHz(note),
            when,
            dur: stepDur * profile.padDurMult,
            type: profile.padType,
            gain: profile.padGain * (isBoss ? 1.15 : 1),
            filterFreq: profile.padType === 'sawtooth' ? 1400 : undefined,
          });
        }
      }
    }

    // Boss intensity arpeggio layer
    if (isBoss && step.arp !== undefined) {
      this.triggerTone(ctx, out, {
        freq: midiToHz(step.arp),
        when,
        dur: stepDur * 0.85,
        type: profile.arpType,
        gain: 0.095,
        filterFreq: profile.arpFilterFreq,
      });
    }

    // Percussion
    if (step.kick || (isBoss && this.stepIndex % 4 === 2)) {
      this.triggerKick(ctx, out, when, isBoss ? 0.24 : 0.18);
    }
    if (step.snare) {
      this.triggerNoise(ctx, out, when, 0.065, 1900, 'bandpass', isLobby ? 0.055 : 0.085);
    }
    if (step.hat || isBoss) {
      const hatGain = isBoss ? 0.042 : isLobby ? 0.025 : 0.032;
      this.triggerNoise(ctx, out, when, 0.028, 6500, 'highpass', hatGain);
    }
  }

  private triggerTone(
    ctx: AudioContext,
    out: AudioNode,
    opts: {
      freq: number;
      when: number;
      dur: number;
      type: OscillatorType;
      gain: number;
      filterFreq?: number;
    },
  ): void {
    try {
      const osc = ctx.createOscillator();
      osc.type = opts.type;
      osc.frequency.setValueAtTime(Math.max(20, opts.freq), opts.when);

      const gain = ctx.createGain();
      const safeDur = Math.max(0.02, opts.dur);
      gain.gain.setValueAtTime(0.0001, opts.when);
      gain.gain.linearRampToValueAtTime(opts.gain, opts.when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, opts.when + safeDur);

      if (opts.filterFreq) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(opts.filterFreq, opts.when);
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.connect(out);
      osc.start(opts.when);
      osc.stop(opts.when + safeDur + 0.02);
    } catch {
      // Ignore Web Audio errors in headless/mock environments
    }
  }

  private triggerKick(
    ctx: AudioContext,
    out: AudioNode,
    when: number,
    gainLevel: number,
  ): void {
    try {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(138, when);
      osc.frequency.exponentialRampToValueAtTime(44, when + 0.09);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(gainLevel, when + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.11);

      osc.connect(gain);
      gain.connect(out);
      osc.start(when);
      osc.stop(when + 0.13);
    } catch {
      // Ignore Web Audio errors in headless/mock environments
    }
  }

  private triggerNoise(
    ctx: AudioContext,
    out: AudioNode,
    when: number,
    dur: number,
    freq: number,
    filterType: BiquadFilterType,
    gainLevel: number,
  ): void {
    try {
      if (!this.noiseBuffer) {
        const length = Math.max(1024, Math.floor(ctx.sampleRate * 0.15));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }

      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freq, when);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(gainLevel, when + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      source.start(when);
      source.stop(when + dur + 0.02);
    } catch {
      // Ignore Web Audio errors in headless/mock environments
    }
  }
}
