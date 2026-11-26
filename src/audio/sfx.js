/**
 * Procedural Web Audio SFX Engine for Papi Kos Simulator
 * 16 distinct synthesized sound effects, zero external audio assets.
 */

export const SFX_NAMES = [
  'click',
  'close',
  'cash',
  'pay',
  'build',
  'achievement',
  'levelUp',
  'notif',
  'good',
  'warn',
  'bad',
  'tenantIn',
  'tenantOut',
  'chat',
  'dice',
  'slot',
];

class ProceduralSfxEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.45;
    this.muted = false;
    this.listeners = new Set();
  }

  _notify() {
    for (const fn of this.listeners) {
      fn(this.getState());
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _ensureContext() {
    if (this.muted) return null;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx =
      typeof globalThis !== 'undefined'
        ? globalThis.AudioContext || globalThis.webkitAudioContext || null
        : null;
    if (!AudioCtx) return null;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
      return this.ctx;
    } catch {
      return null;
    }
  }

  _tone(freq, startOffset, duration, { type = 'sine', gain = 0.2, freqEnd = null, attack = 0.006 } = {}) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noiseBurst(startOffset, duration, { gain = 0.16, filterFreq = 1200, filterType = 'bandpass' } = {}) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime + startOffset;
    const len = Math.max(64, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  play(name) {
    if (!SFX_NAMES.includes(name)) return false;
    const ctx = this._ensureContext();
    if (!ctx) return false;

    switch (name) {
      case 'click':
        this._tone(640, 0, 0.055, { type: 'triangle', gain: 0.18, freqEnd: 820 });
        break;
      case 'close':
        this._tone(520, 0, 0.08, { type: 'triangle', gain: 0.16, freqEnd: 310 });
        break;
      case 'cash':
        this._tone(987.77, 0, 0.11, { type: 'sine', gain: 0.24 });
        this._tone(1318.51, 0.075, 0.22, { type: 'sine', gain: 0.26 });
        this._tone(1975.53, 0.12, 0.18, { type: 'triangle', gain: 0.1 });
        break;
      case 'pay':
        this._tone(523.25, 0, 0.09, { type: 'triangle', gain: 0.2 });
        this._tone(392.0, 0.07, 0.14, { type: 'triangle', gain: 0.18 });
        break;
      case 'build':
        this._noiseBurst(0, 0.09, { gain: 0.22, filterFreq: 800 });
        this._tone(190, 0, 0.1, { type: 'square', gain: 0.12, freqEnd: 110 });
        this._noiseBurst(0.11, 0.08, { gain: 0.2, filterFreq: 1100 });
        this._tone(240, 0.11, 0.11, { type: 'square', gain: 0.12, freqEnd: 150 });
        break;
      case 'achievement':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this._tone(f, idx * 0.075, 0.28, { type: 'triangle', gain: 0.22 });
        });
        break;
      case 'levelUp':
        [440, 554.37, 659.25, 880, 1108.73].forEach((f, idx) => {
          this._tone(f, idx * 0.07, 0.32, { type: 'sine', gain: 0.24 });
          this._tone(f * 1.5, idx * 0.07 + 0.02, 0.18, { type: 'triangle', gain: 0.08 });
        });
        break;
      case 'notif':
        this._tone(740, 0, 0.12, { type: 'sine', gain: 0.2 });
        this._tone(987.77, 0.09, 0.16, { type: 'sine', gain: 0.18 });
        break;
      case 'good':
        this._tone(587.33, 0, 0.11, { type: 'sine', gain: 0.2 });
        this._tone(880, 0.08, 0.2, { type: 'sine', gain: 0.22 });
        break;
      case 'warn':
        this._tone(440, 0, 0.12, { type: 'sawtooth', gain: 0.11, freqEnd: 370 });
        this._tone(370, 0.14, 0.14, { type: 'sawtooth', gain: 0.11, freqEnd: 330 });
        break;
      case 'bad':
        this._tone(320, 0, 0.15, { type: 'sawtooth', gain: 0.14, freqEnd: 220 });
        this._tone(220, 0.13, 0.22, { type: 'sawtooth', gain: 0.13, freqEnd: 140 });
        break;
      case 'tenantIn':
        this._tone(523.25, 0, 0.14, { type: 'sine', gain: 0.22 });
        this._tone(659.25, 0.11, 0.24, { type: 'sine', gain: 0.22 });
        break;
      case 'tenantOut':
        this._tone(659.25, 0, 0.12, { type: 'triangle', gain: 0.18 });
        this._tone(493.88, 0.1, 0.14, { type: 'triangle', gain: 0.18 });
        this._tone(392.0, 0.2, 0.2, { type: 'triangle', gain: 0.16 });
        break;
      case 'chat':
        this._tone(580, 0, 0.07, { type: 'sine', gain: 0.2, freqEnd: 780 });
        this._tone(840, 0.055, 0.08, { type: 'sine', gain: 0.16 });
        break;
      case 'dice':
        for (let i = 0; i < 4; i += 1) {
          this._noiseBurst(i * 0.055, 0.04, { gain: 0.18, filterFreq: 1600 + i * 250 });
          this._tone(300 + i * 95, i * 0.055, 0.04, { type: 'triangle', gain: 0.1 });
        }
        break;
      case 'slot':
        [440, 523.25, 659.25, 783.99, 987.77].forEach((f, idx) => {
          this._tone(f, idx * 0.05, 0.07, { type: 'square', gain: 0.09 });
        });
        break;
      default:
        break;
    }
    return true;
  }

  setVolume(v) {
    const clamped = Math.max(0, Math.min(1, Number(v) || 0));
    this.volume = clamped;
    if (this.ctx && this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.03);
    }
    this._notify();
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
    this._notify();
  }

  getState() {
    return {
      volume: this.volume,
      muted: this.muted,
      available: [...SFX_NAMES],
    };
  }
}

export const sfx = new ProceduralSfxEngine();
export default sfx;
