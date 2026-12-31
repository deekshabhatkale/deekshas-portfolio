/**
 * Cozy Lo-Fi Electric Piano + Soft Rain Soundscape (100% Web Audio procedural).
 * Replaces raw noise hiss with warm mellow chords, bass, gentle rain droplets, and soft foley.
 */
class StudioAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private lofiTimer: number | null = null;
  private rainDropTimer: number | null = null;
  private chordStep = 0;
  private enabled = false;

  // Warm moody sunset chord progression (Fmaj7 -> Em7 -> Dm7 -> Cmaj7 -> Am7 -> Dm7 -> G9 -> Cmaj7)
  private readonly chords: number[][] = [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [164.81, 196.0, 246.94, 293.66], // Em7
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [130.81, 196.0, 246.94, 329.63], // Cmaj7
    [110.0, 164.81, 196.0, 261.63],  // Am7
    [146.83, 220.0, 261.63, 329.63], // Dm9
    [196.0, 246.94, 293.66, 349.23], // G7
    [130.81, 164.81, 246.94, 293.66], // Cmaj9
  ];

  // Delicate pentatonic Rhodes melody notes per chord
  private readonly melodies: (number | null)[][] = [
    [523.25, null, 440.0, 392.0],
    [392.0, null, 329.63, null],
    [349.23, 392.0, 440.0, null],
    [523.25, null, 493.88, 392.0],
    [440.0, null, 392.0, 329.63],
    [349.23, null, 440.0, 523.25],
    [493.88, 440.0, 392.0, null],
    [392.0, null, 329.63, 293.66],
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public toggleAmbience(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.start();
    } else {
      this.stop();
    }
    return this.enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private start(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.masterGain) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(ctx.destination);

      // Gentle soft window-pane rain bed (heavily smoothed brown noise + lowpass + soft high shelf cut)
      const len = ctx.sampleRate * 4;
      const rainBuf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = rainBuf.getChannelData(ch);
        let lastOut = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          // Deep brown noise — feels like soft distant rain, never harsh hiss!
          lastOut = (lastOut + 0.028 * white) / 1.028;
          data[i] = lastOut * 2.4;
        }
      }

      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = rainBuf;
      rainSrc.loop = true;

      const rainLowpass = ctx.createBiquadFilter();
      rainLowpass.type = 'lowpass';
      rainLowpass.frequency.value = 620;

      const rainHighpass = ctx.createBiquadFilter();
      rainHighpass.type = 'highpass';
      rainHighpass.frequency.value = 140;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.24;

      rainSrc.connect(rainHighpass);
      rainHighpass.connect(rainLowpass);
      rainLowpass.connect(rainGain);
      rainGain.connect(this.masterGain);
      rainSrc.start();
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.45, now, 0.55);

    this.playChordBeat();
    if (this.lofiTimer === null) {
      this.lofiTimer = window.setInterval(() => this.playChordBeat(), 3200);
    }
    if (this.rainDropTimer === null) {
      this.rainDropTimer = window.setInterval(() => this.playRainDroplet(), 280);
    }
  }

  private stop(): void {
    if (this.lofiTimer !== null) {
      clearInterval(this.lofiTimer);
      this.lofiTimer = null;
    }
    if (this.rainDropTimer !== null) {
      clearInterval(this.rainDropTimer);
      this.rainDropTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  private playRainDroplet(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    if (Math.random() > 0.55) return; // Organic sparse drops hitting glass

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const baseFreq = 950 + Math.random() * 1450;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + 0.045);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.006 + Math.random() * 0.008, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  private playEpianoNote(freq: number, startTime: number, duration: number, volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    // Subtle vintage tape warmth detune
    const detune = (Math.random() - 0.5) * 6;
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.detune.value = detune;

    overtone.type = 'triangle';
    overtone.frequency.value = freq * 2;
    overtone.detune.value = -detune * 0.6;

    const overGain = this.ctx.createGain();
    overGain.gain.value = 0.09;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, startTime);
    filter.frequency.exponentialRampToValueAtTime(420, startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.09);
    gain.gain.exponentialRampToValueAtTime(volume * 0.52, startTime + duration * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    overtone.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.05);
    overtone.stop(startTime + duration + 0.05);
  }

  private playChordBeat(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const idx = this.chordStep % this.chords.length;
    const chord = this.chords[idx];
    const melody = this.melodies[idx];

    // Root soft warm sub-bass
    this.playEpianoNote(chord[0] * 0.5, now, 3.0, 0.14);

    // Rolled cozy Rhodes chord voicing
    chord.forEach((freq, i) => {
      this.playEpianoNote(freq, now + i * 0.055, 2.95, 0.055);
    });

    // Sparse delicate melody sprinkles
    melody.forEach((mFreq, step) => {
      if (mFreq) {
        this.playEpianoNote(mFreq, now + step * 0.72 + 0.18, 1.35, 0.048);
      }
    });

    this.chordStep += 1;
  }

  public playInteract(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.07);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playPageFlip(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const len = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.value = 0.032;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  public dispose(): void {
    if (this.lofiTimer !== null) {
      clearInterval(this.lofiTimer);
      this.lofiTimer = null;
    }
    if (this.rainDropTimer !== null) {
      clearInterval(this.rainDropTimer);
      this.rainDropTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const studioAudio = new StudioAudio();
