import { saveManager } from '../storage/saveManager';
import {
  clearCustomAudioTrack,
  loadCustomAudioTrack,
  saveCustomAudioTrack,
} from '../storage/audioStore';
import type { HeroId } from '../types';

export type MusicMood = 'menu' | 'adventure' | 'boss' | 'victory';

const MELODY_PATTERNS: Record<MusicMood, number[]> = {
  // Original joyful upbeat dance-pop melodies (scale indices, -1 = rest)
  menu: [0, 2, 4, 5, 4, 2, 3, 2, 0, 2, 4, 5, 7, 5, 4, 2],
  adventure: [0, 2, 4, 4, 5, 4, 2, 0, 1, 3, 5, 5, 4, 2, 3, 4],
  boss: [0, 0, 4, 3, 5, 4, 2, 4, 0, 2, 5, 4, 6, 5, 4, 2],
  victory: [0, 2, 4, 5, 7, 5, 7, 7, 4, 5, 7, 9, 7, 5, 7, -1],
};

const BASS_PATTERNS: Record<MusicMood, number[]> = {
  menu: [0, 0, 3, 3, 4, 4, 2, 2],
  adventure: [0, 0, 4, 4, 5, 5, 3, 4],
  boss: [0, 2, 0, 3, 4, 2, 5, 4],
  victory: [0, 4, 5, 4, 0, 4, 5, 7],
};

// C-major / bright pentatonic-pop frequencies spanning two octaves
const DEFAULT_SCALE = [
  261.63, // 0 C4
  293.66, // 1 D4
  329.63, // 2 E4
  349.23, // 3 F4
  392.0,  // 4 G4
  440.0,  // 5 A4
  493.88, // 6 B4
  523.25, // 7 C5
  587.33, // 8 D5
  659.25, // 9 E5
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterMusicGain: GainNode | null = null;
  private masterSfxGain: GainNode | null = null;
  private unlocked = false;

  private currentMood: MusicMood = 'menu';
  private currentTempo = 122;
  private currentScale = DEFAULT_SCALE;
  private stepIndex = 0;
  private sequencerTimer: number | null = null;
  private isPausedByVisibility = false;

  private customAudioEl: HTMLAudioElement | null = null;
  private customObjectUrl: string | null = null;
  private customTrackAvailable = false;
  private checkedBundledGolden = false;

  public async unlock(): Promise<void> {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterMusicGain = this.ctx.createGain();
      this.masterSfxGain = this.ctx.createGain();

      const settings = saveManager.get().audio;
      this.masterMusicGain.gain.value = settings.musicEnabled ? settings.musicVolume * 0.32 : 0;
      this.masterSfxGain.gain.value = settings.sfxEnabled ? settings.sfxVolume * 0.55 : 0;

      this.masterMusicGain.connect(this.ctx.destination);
      this.masterSfxGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore resume rejection before user gesture
      }
    }

    this.unlocked = true;
    await this.restoreCustomAudioIfNeeded();
    this.startMusic(this.currentMood, this.currentTempo, this.currentScale);
  }

  private async restoreCustomAudioIfNeeded(): Promise<void> {
    if (this.checkedBundledGolden) return;
    this.checkedBundledGolden = true;

    // 1. Restore user-selected IndexedDB track if saved
    const stored = await loadCustomAudioTrack();
    if (stored) {
      this.attachCustomBlob(stored.blob, stored.name);
      return;
    }

    // 2. Check optional authorized local file at public/audio/custom/golden.mp3
    try {
      const base = import.meta.env.BASE_URL || './';
      const url = `${base}audio/custom/golden.mp3`;
      const res = await fetch(url, { method: 'HEAD' });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('audio')) {
        this.attachCustomUrl(url, 'golden.mp3');
      }
    } catch {
      // Optional file absent — smoothly use built-in original soundtrack
    }
  }

  private attachCustomBlob(blob: Blob, name: string): void {
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
    }
    this.customObjectUrl = URL.createObjectURL(blob);
    this.attachCustomUrl(this.customObjectUrl, name);
  }

  private attachCustomUrl(url: string, name: string): void {
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
    const audio = new Audio(url);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = saveManager.get().audio.musicEnabled
      ? saveManager.get().audio.musicVolume * 0.7
      : 0;
    this.customAudioEl = audio;
    this.customTrackAvailable = true;
    saveManager.update((d) => {
      d.audio.useCustomMusic = true;
      d.audio.customMusicName = name;
    });
  }

  public async loadCustomMusicFile(file: File): Promise<boolean> {
    try {
      this.attachCustomBlob(file, file.name);
      await saveCustomAudioTrack(file);
      this.stopSynthSequencer();
      if (this.unlocked && saveManager.get().audio.musicEnabled && !this.isPausedByVisibility) {
        await this.playCustomElementWithFade();
      }
      return true;
    } catch {
      return false;
    }
  }

  public async clearCustomMusic(): Promise<void> {
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl = null;
    }
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
    this.customTrackAvailable = false;
    await clearCustomAudioTrack();
    saveManager.update((d) => {
      d.audio.useCustomMusic = false;
      d.audio.customMusicName = null;
    });
    if (this.unlocked && saveManager.get().audio.musicEnabled && !this.isPausedByVisibility) {
      this.startSynthSequencer();
    }
  }

  private async playCustomElementWithFade(): Promise<void> {
    if (!this.customAudioEl) return;
    const settings = saveManager.get().audio;
    const targetVol = settings.musicEnabled ? settings.musicVolume * 0.7 : 0;
    this.customAudioEl.volume = 0;
    try {
      await this.customAudioEl.play();
      let step = 0;
      const fade = window.setInterval(() => {
        step += 1;
        if (!this.customAudioEl) {
          window.clearInterval(fade);
          return;
        }
        this.customAudioEl.volume = Math.min(targetVol, (step / 10) * targetVol);
        if (step >= 10) window.clearInterval(fade);
      }, 45);
    } catch {
      // Fallback to procedural music if browser refuses HTMLAudio playback
      this.startSynthSequencer();
    }
  }

  public startMusic(mood: MusicMood, tempoBpm = 122, scale = DEFAULT_SCALE): void {
    this.currentMood = mood;
    this.currentTempo = tempoBpm;
    this.currentScale = scale.length >= 6 ? this.expandScale(scale) : DEFAULT_SCALE;

    const settings = saveManager.get().audio;
    if (!this.unlocked || !settings.musicEnabled || this.isPausedByVisibility) {
      this.stopSynthSequencer();
      if (this.customAudioEl) this.customAudioEl.pause();
      return;
    }

    if (this.customTrackAvailable && settings.useCustomMusic && this.customAudioEl && mood !== 'victory') {
      this.stopSynthSequencer();
      if (this.customAudioEl.paused) {
        void this.playCustomElementWithFade();
      }
      return;
    }

    if (this.customAudioEl && !this.customAudioEl.paused) {
      this.customAudioEl.pause();
    }
    this.startSynthSequencer();
  }

  private expandScale(base: number[]): number[] {
    const out = [...base];
    while (out.length < 10) {
      const idx = out.length - base.length;
      out.push(base[idx % base.length] * 2);
    }
    return out;
  }

  private startSynthSequencer(): void {
    this.stopSynthSequencer();
    if (!this.ctx || !this.masterMusicGain) return;

    const stepMs = Math.round((60 / this.currentTempo / 2) * 1000);
    this.sequencerTimer = window.setInterval(() => {
      this.playSequencerStep();
    }, stepMs);
  }

  private stopSynthSequencer(): void {
    if (this.sequencerTimer !== null) {
      window.clearInterval(this.sequencerTimer);
      this.sequencerTimer = null;
    }
  }

  private playSequencerStep(): void {
    if (!this.ctx || !this.masterMusicGain || this.isPausedByVisibility) return;
    if (!saveManager.get().audio.musicEnabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const melody = MELODY_PATTERNS[this.currentMood];
    const bass = BASS_PATTERNS[this.currentMood];

    const noteIdx = melody[this.stepIndex % melody.length];
    if (noteIdx >= 0) {
      const freq = this.currentScale[noteIdx % this.currentScale.length];
      this.playSoftSynthVoice(freq, now, 0.22, 'triangle', 0.34, this.masterMusicGain);
      // Sparkle harmonic shimmer
      if (this.stepIndex % 2 === 0) {
        this.playSoftSynthVoice(freq * 2, now, 0.14, 'sine', 0.1, this.masterMusicGain);
      }
    }

    if (this.stepIndex % 2 === 0) {
      const bassIdx = bass[Math.floor(this.stepIndex / 2) % bass.length];
      const bassFreq = this.currentScale[bassIdx % this.currentScale.length] * 0.5;
      this.playSoftSynthVoice(bassFreq, now, 0.32, 'sine', 0.32, this.masterMusicGain);
    }

    // Gentle upbeat pop pulse
    if (this.stepIndex % 4 === 0) {
      this.playSoftKick(now, this.masterMusicGain);
    } else if (this.stepIndex % 4 === 2) {
      this.playSoftChimeTick(now, this.masterMusicGain);
    }

    this.stepIndex += 1;
  }

  private playSoftSynthVoice(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    destination: GainNode,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playSoftKick(startTime: number, destination: GainNode): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, startTime);
    osc.frequency.exponentialRampToValueAtTime(52, startTime + 0.12);
    gain.gain.setValueAtTime(0.26, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.14);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(startTime);
    osc.stop(startTime + 0.16);
  }

  private playSoftChimeTick(startTime: number, destination: GainNode): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1760, startTime);
    gain.gain.setValueAtTime(0.05, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.05);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(startTime);
    osc.stop(startTime + 0.06);
  }

  public syncVolumes(): void {
    const settings = saveManager.get().audio;
    if (this.ctx && this.masterMusicGain && this.masterSfxGain) {
      const now = this.ctx.currentTime;
      const musicTarget = settings.musicEnabled ? settings.musicVolume * 0.32 : 0;
      const sfxTarget = settings.sfxEnabled ? settings.sfxVolume * 0.55 : 0;
      this.masterMusicGain.gain.setTargetAtTime(musicTarget, now, 0.06);
      this.masterSfxGain.gain.setTargetAtTime(sfxTarget, now, 0.04);
    }

    if (this.customAudioEl) {
      this.customAudioEl.volume = settings.musicEnabled ? settings.musicVolume * 0.7 : 0;
      if (!settings.musicEnabled) {
        this.customAudioEl.pause();
      } else if (this.unlocked && settings.useCustomMusic && !this.isPausedByVisibility) {
        void this.playCustomElementWithFade();
      }
    }

    if (settings.musicEnabled && this.unlocked && !this.isPausedByVisibility) {
      this.startMusic(this.currentMood, this.currentTempo, this.currentScale);
    } else if (!settings.musicEnabled) {
      this.stopSynthSequencer();
    }
  }

  public handleVisibilityChange(hidden: boolean): void {
    this.isPausedByVisibility = hidden;
    if (hidden) {
      this.stopSynthSequencer();
      if (this.customAudioEl && !this.customAudioEl.paused) {
        this.customAudioEl.pause();
      }
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend();
      }
    } else {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.unlocked && saveManager.get().audio.musicEnabled) {
        this.startMusic(this.currentMood, this.currentTempo, this.currentScale);
      }
    }
  }

  private canPlaySfx(): boolean {
    return Boolean(
      this.ctx &&
        this.masterSfxGain &&
        this.unlocked &&
        saveManager.get().audio.sfxEnabled &&
        !this.isPausedByVisibility,
    );
  }

  public playButtonClick(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterSfxGain) return;
    const now = this.ctx.currentTime;
    this.playSoftSynthVoice(587.33, now, 0.08, 'sine', 0.3, this.masterSfxGain);
    this.playSoftSynthVoice(880.0, now + 0.03, 0.1, 'triangle', 0.22, this.masterSfxGain);
  }

  public playHeroSelect(heroId: HeroId): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterSfxGain) return;
    const chords: Record<HeroId, number[]> = {
      rumi: [523.25, 659.25, 783.99, 1046.5],
      mira: [587.33, 739.99, 880.0, 1174.66],
      zoey: [659.25, 783.99, 987.77, 1318.51],
    };
    const now = this.ctx.currentTime;
    chords[heroId].forEach((freq, i) => {
      if (this.masterSfxGain) {
        this.playSoftSynthVoice(freq, now + i * 0.06, 0.24, 'triangle', 0.25, this.masterSfxGain);
      }
    });
  }

  public playAttack(heroId: HeroId): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterSfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (heroId === 'rumi') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(1280, now + 0.11);
    } else if (heroId === 'mira') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.15);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(960, now);
      osc.frequency.exponentialRampToValueAtTime(1640, now + 0.09);
    }

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterSfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playFlyLift(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterSfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterSfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playCollect(kind: 'star' | 'heart' | 'crystal' | 'note'): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterSfxGain) return;
    const now = this.ctx.currentTime;
    const notes: Record<typeof kind, number[]> = {
      star: [880, 1174.66],
      heart: [659.25, 880, 1046.5],
      crystal: [987.77, 1318.51, 1567.98],
      note: [783.99, 1046.5],
    };
    notes[kind].forEach((freq, idx) => {
      if (this.masterSfxGain) {
        this.playSoftSynthVoice(freq, now + idx * 0.045, 0.16, 'sine', 0.24, this.masterSfxGain);
      }
    });
  }

  public playMonsterTransform(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterSfxGain) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      if (this.masterSfxGain) {
        this.playSoftSynthVoice(f, now + idx * 0.04, 0.2, 'triangle', 0.22, this.masterSfxGain);
      }
    });
  }

  public playSpecialAbility(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterSfxGain) return;
    const now = this.ctx.currentTime;
    const arpeggio = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    arpeggio.forEach((freq, idx) => {
      if (this.masterSfxGain) {
        this.playSoftSynthVoice(freq, now + idx * 0.065, 0.36, 'triangle', 0.26, this.masterSfxGain);
      }
    });
  }

  public playTeamGoldenPower(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterSfxGain) return;
    const now = this.ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51, 1567.98];
    fanfare.forEach((freq, idx) => {
      if (this.masterSfxGain) {
        this.playSoftSynthVoice(freq, now + idx * 0.09, 0.45, 'triangle', 0.28, this.masterSfxGain);
        this.playSoftSynthVoice(freq * 0.5, now + idx * 0.09, 0.45, 'sine', 0.16, this.masterSfxGain);
      }
    });
  }

  public playVictoryFanfare(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterSfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      if (this.masterSfxGain) {
        this.playSoftSynthVoice(f, now + idx * 0.11, 0.45, 'triangle', 0.26, this.masterSfxGain);
      }
    });
  }

  public playGentleBounce(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterSfxGain) return;
    const now = this.ctx.currentTime;
    this.playSoftSynthVoice(392, now, 0.14, 'sine', 0.2, this.masterSfxGain);
    this.playSoftSynthVoice(523.25, now + 0.07, 0.16, 'sine', 0.18, this.masterSfxGain);
  }
}

export const soundEngine = new SoundEngine();
