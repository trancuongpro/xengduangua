// Polyphonic multi-instrument Web Audio API synthesizer & music sequencer
// Zero external audio files — lightweight CPU execution for Android, iOS & Desktop.

type MusicTrack = 'NONE' | 'BETTING' | 'RACING';

class ArcadeSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean = false;
  private currentTrack: MusicTrack = 'NONE';
  private seqTimer: number | null = null;
  private stepIndex: number = 0;
  private unlocked: boolean = false;

  public unlock() {
    this.unlocked = true;
    const ctx = this.getContext();
    if (ctx && ctx.state === 'running' && this.currentTrack !== 'NONE' && this.seqTimer === null && !this.muted) {
      this.startScheduler(this.currentTrack);
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.ctx.onstatechange = () => {
          if (
            this.ctx?.state === 'running' &&
            this.currentTrack !== 'NONE' &&
            this.seqTimer === null &&
            !this.muted
          ) {
            this.startScheduler(this.currentTrack);
          }
        };
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.noiseBuffer) {
      // Reusable 1s white noise buffer for percussion & gunshot
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sr; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopScheduler();
    } else if (this.currentTrack !== 'NONE' && this.unlocked) {
      this.startScheduler(this.currentTrack);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  // --- Low-level multi-instrument voices ---

  private playMarimba(freq: number, dur: number, vol = 0.055, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    // Fundamental + soft 2nd harmonic
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.25, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  private playBrass(freq: number, dur: number, vol = 0.048, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.004, now); // subtle brass chorus

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.linearRampToValueAtTime(2200, now + 0.04);
    filter.frequency.exponentialRampToValueAtTime(1100, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  private playStrings(freqs: number[], dur: number, vol = 0.022, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1500, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    filter.connect(gain);
    gain.connect(ctx.destination);

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    });
  }

  private playBass(freq: number, dur: number, vol = 0.065, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private playKick(vol = 0.09, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  private playSnare(vol = 0.04, delay = 0) {
    const ctx = this.getContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime + delay;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.1);
  }

  private playHiHat(vol = 0.022, delay = 0) {
    const ctx = this.getContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime + delay;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.045);
  }

  // --- Polyphonic Background Music Sequencer ---

  public playMusic(track: MusicTrack) {
    this.unlocked = true;
    if (this.currentTrack === track && this.seqTimer !== null) return;
    this.currentTrack = track;
    this.stopScheduler();
    if (track === 'NONE' || this.muted) return;
    this.getContext();
    this.startScheduler(track);
  }

  public stopMusic() {
    this.currentTrack = 'NONE';
    this.stopScheduler();
  }

  private stopScheduler() {
    if (this.seqTimer !== null) {
      window.clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
  }

  private startScheduler(track: MusicTrack) {
    this.stopScheduler();
    this.stepIndex = 0;

    if (track === 'BETTING') {
      // Cheerful playful casino-lounge groove (120 BPM, 16th/8th steps ~165ms)
      // Instruments: Marimba melody + Warm Walking Bass + Soft Lounge Chords + Brush Drums
      const melody = [
        523.25, 0, 659.25, 783.99, 659.25, 0, 880.0, 783.99,
        698.46, 0, 659.25, 587.33, 523.25, 0, 587.33, 659.25,
        783.99, 0, 880.0, 1046.5, 880.0, 0, 783.99, 659.25,
        587.33, 659.25, 698.46, 783.99, 659.25, 0, 523.25, 0,
      ];
      const bass = [
        130.81, 0, 164.81, 0, 196.0, 0, 164.81, 0,
        174.61, 0, 196.0, 0, 130.81, 0, 146.83, 0,
        196.0, 0, 220.0, 0, 261.63, 0, 196.0, 0,
        146.83, 0, 196.0, 0, 130.81, 0, 196.0, 0,
      ];
      const chords: Record<number, number[]> = {
        0: [261.63, 329.63, 392.0], // C
        8: [349.23, 440.0, 523.25], // F
        16: [261.63, 329.63, 392.0], // C
        24: [293.66, 392.0, 493.88], // G7-ish
      };

      const runStep = () => {
        if (this.muted || this.currentTrack !== 'BETTING') return;
        const s = this.stepIndex % 32;
        if (melody[s] > 0) this.playMarimba(melody[s], 0.22, 0.048);
        if (bass[s] > 0) this.playBass(bass[s], 0.26, 0.055);
        if (chords[s]) this.playStrings(chords[s], 0.65, 0.018);
        if (s % 4 === 0) this.playKick(0.055);
        if (s % 4 === 2) this.playSnare(0.022);
        this.playHiHat(s % 2 === 0 ? 0.018 : 0.011);
        this.stepIndex++;
      };
      runStep();
      this.seqTimer = window.setInterval(runStep, 175);
    } else if (track === 'RACING') {
      // High-energy thrilling thoroughbred gallop fanfare (~168 BPM, 112ms steps)
      // Instruments: Brass Fanfare + Driving Gallop Bass + String Arpeggio + Snare/Kick/Hat
      const brass = [
        523.25, 0, 523.25, 659.25, 783.99, 0, 1046.5, 0,
        880.0, 0, 783.99, 659.25, 783.99, 0, 0, 0,
        587.33, 0, 587.33, 698.46, 880.0, 0, 987.77, 0,
        1046.5, 0, 987.77, 880.0, 783.99, 0, 659.25, 0,
      ];
      const gallopBass = [
        130.81, 130.81, 196.0, 130.81, 130.81, 196.0, 130.81, 196.0,
        174.61, 174.61, 220.0, 174.61, 196.0, 196.0, 246.94, 196.0,
        146.83, 146.83, 220.0, 146.83, 196.0, 196.0, 246.94, 196.0,
        130.81, 130.81, 196.0, 130.81, 196.0, 246.94, 261.63, 196.0,
      ];
      const stringArp = [
        523.25, 659.25, 783.99, 659.25, 523.25, 659.25, 783.99, 1046.5,
        698.46, 880.0, 1046.5, 880.0, 783.99, 987.77, 1174.66, 987.77,
        587.33, 698.46, 880.0, 698.46, 783.99, 987.77, 1174.66, 987.77,
        523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 523.25, 783.99,
      ];

      const runStep = () => {
        if (this.muted || this.currentTrack !== 'RACING') return;
        const s = this.stepIndex % 32;
        if (brass[s] > 0) this.playBrass(brass[s], 0.22, 0.042);
        this.playBass(gallopBass[s], 0.11, 0.055);
        this.playMarimba(stringArp[s], 0.09, 0.022);
        if (s % 2 === 0) this.playKick(0.075);
        if (s % 4 === 2) this.playSnare(0.042);
        this.playHiHat(0.02);
        this.stepIndex++;
      };
      runStep();
      this.seqTimer = window.setInterval(runStep, 115);
    }
  }

  // --- Sound Effects ---

  public playCoin() {
    this.unlock();
    this.playMarimba(1318.51, 0.09, 0.07, 0);
    this.playMarimba(1760.0, 0.14, 0.07, 0.045);
  }

  public playUndo() {
    this.unlock();
    this.playMarimba(659.25, 0.08, 0.06, 0);
    this.playMarimba(493.88, 0.1, 0.05, 0.04);
  }

  public playShuffleOdds() {
    this.unlock();
    this.playMarimba(523.25, 0.07, 0.06, 0);
    this.playMarimba(659.25, 0.07, 0.06, 0.05);
    this.playMarimba(783.99, 0.09, 0.06, 0.1);
  }

  public playCountdownBeep(count: 3 | 2 | 1) {
    this.unlock();
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const freq = count === 1 ? 1046.5 : 783.99;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playGunshot() {
    this.unlock();
    const ctx = this.getContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // 1. Sharp crack transient (high-energy filtered noise)
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.setValueAtTime(4800, now);
    bp.frequency.exponentialRampToValueAtTime(320, now + 0.38);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.32, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.45);

    // 2. Low cannon/pistol thump punch
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(220, now);
    thump.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    tGain.gain.setValueAtTime(0.28, now);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    thump.connect(tGain);
    tGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.2);

    // 3. Starting gate bell clang right after shot
    this.playMarimba(1568, 0.12, 0.08, 0.06);
  }

  public playHoofTick(intensity = 1) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140 * intensity, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.035);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playSprintCue() {
    this.playBrass(587.33, 0.1, 0.06, 0);
    this.playBrass(783.99, 0.1, 0.06, 0.08);
    this.playBrass(1046.5, 0.22, 0.07, 0.16);
  }

  public playCrowdCheer(durationSec: number = 3.0, intensity: number = 1.0) {
    const ctx = this.getContext();
    if (!ctx || !this.noiseBuffer || this.muted) return;
    const now = ctx.currentTime;

    // 2 layered formant-filtered looped noise voices simulating stadium crowd roar ("Hô hò cổ vũ!")
    const formants = [
      { freq: 620, q: 2.2, peak: 0.085 * intensity },
      { freq: 1320, q: 3.0, peak: 0.055 * intensity },
    ];

    formants.forEach((f, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      src.loopStart = idx * 0.25;
      src.loopEnd = 0.95;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(f.freq, now);
      bp.frequency.linearRampToValueAtTime(f.freq * 1.18, now + durationSec * 0.45);
      bp.frequency.linearRampToValueAtTime(f.freq * 0.95, now + durationSec);
      bp.Q.setValueAtTime(f.q, now);

      // LFO shimmer for cheering "Hooray / Yeah!" pulses
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(3.2 + idx * 1.1, now);
      lfoGain.gain.setValueAtTime(f.peak * 0.35, now);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(f.peak, now + 0.35);
      env.gain.setValueAtTime(f.peak * 0.9, now + durationSec * 0.6);
      env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      lfo.connect(lfoGain);
      lfoGain.connect(env.gain);

      src.connect(bp);
      bp.connect(env);
      env.connect(ctx.destination);

      src.start(now);
      lfo.start(now);
      src.stop(now + durationSec + 0.05);
      lfo.stop(now + durationSec + 0.05);
    });

    // Excited crowd "Hú!" / stadium fanfare shout accents
    const cheerShouts = [
      { f1: 420, f2: 560, delay: 0.25, dur: 0.32 },
      { f1: 520, f2: 680, delay: 0.85, dur: 0.36 },
      { f1: 580, f2: 740, delay: 1.55, dur: 0.4 },
    ];
    cheerShouts.forEach((sh) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const t0 = now + sh.delay;
      osc.frequency.setValueAtTime(sh.f1, t0);
      osc.frequency.exponentialRampToValueAtTime(sh.f2, t0 + sh.dur * 0.65);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, t0);

      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.025 * intensity, t0 + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + sh.dur);

      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + sh.dur + 0.02);
    });
  }

  public playPhotoFinish() {
    this.playBrass(880, 0.12, 0.065, 0);
    this.playBrass(1174.66, 0.24, 0.075, 0.09);
  }

  public playWinFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.09, 0.18, 0.27, 0.42, 0.52];
    const durs = [0.1, 0.1, 0.1, 0.16, 0.1, 0.38];
    notes.forEach((n, idx) => {
      this.playBrass(n, durs[idx], 0.065, times[idx]);
      this.playMarimba(n * 2, durs[idx], 0.035, times[idx]);
    });
    this.playStrings([523.25, 659.25, 783.99, 1046.5], 0.65, 0.03, 0.52);
  }

  public playLoseTone() {
    this.playMarimba(392.0, 0.16, 0.055, 0);
    this.playMarimba(329.63, 0.28, 0.055, 0.14);
  }

  public playRefill() {
    this.playMarimba(523.25, 0.09, 0.065, 0);
    this.playMarimba(659.25, 0.09, 0.065, 0.08);
    this.playMarimba(783.99, 0.09, 0.065, 0.16);
    this.playBrass(1046.5, 0.24, 0.065, 0.24);
  }
}

export const arcadeSound = new ArcadeSoundEngine();
