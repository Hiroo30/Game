/**
 * Procedural Web Audio BGM Engine for Papi Kos Simulator
 * 64-step (4-bar, 16th-note) sequencer with Day/Night themes and 4 procedural radio channels:
 * classic (84 BPM), lofi (74 BPM), koplo (112 BPM), jazz (92 BPM).
 */

export const RADIO_CHANNELS = [
  { id: 'classic', name: 'Klasik Kos', icon: '🎵', bpm: 84, desc: 'Alunan ceria siang dan santai malam khas Papi Kos.' },
  { id: 'lofi', name: 'Lo-Fi Belajar', icon: '🎧', bpm: 74, desc: 'Rhodes hangat dan ketukan santai menemani penghuni WFH.' },
  { id: 'koplo', name: 'Koplo Gang', icon: '🥁', bpm: 112, desc: 'Irama kendang riang ala warung kopi pinggir jalan.' },
  { id: 'jazz', name: 'Jazz Kafe', icon: '🎷', bpm: 92, desc: 'Akord jazz lembut dan walking bass ala kafe modern.' },
];

const TOTAL_STEPS = 64;

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Classic Day: Cmaj7 -> Am7 -> Fmaj7 -> G6
const DAY_CHORDS = [
  [60, 64, 67, 71],
  [57, 60, 64, 67],
  [53, 57, 60, 64],
  [55, 59, 62, 64],
];

const DAY_BASS = [
  48, 0, 0, 0, 48, 0, 55, 0, 48, 0, 0, 52, 55, 0, 52, 0,
  45, 0, 0, 0, 45, 0, 52, 0, 45, 0, 0, 48, 52, 0, 48, 0,
  41, 0, 0, 0, 41, 0, 48, 0, 41, 0, 0, 45, 48, 0, 45, 0,
  43, 0, 0, 0, 43, 0, 50, 0, 43, 0, 47, 0, 50, 0, 47, 0,
];

const DAY_MELODY = [
  76, 0, 79, 0, 76, 0, 72, 0, 74, 76, 0, 79, 83, 0, 79, 0,
  76, 0, 72, 0, 74, 0, 76, 0, 72, 0, 69, 0, 72, 0, 76, 0,
  77, 0, 76, 0, 72, 0, 69, 0, 72, 74, 0, 76, 77, 0, 76, 0,
  74, 0, 79, 0, 76, 0, 74, 0, 71, 0, 74, 76, 74, 0, 71, 0,
];

// Night / Lo-Fi: Fmaj7 -> Em7 -> Dm7 -> Cmaj7
const NIGHT_CHORDS = [
  [53, 57, 60, 64],
  [52, 55, 59, 62],
  [50, 53, 57, 60],
  [48, 52, 55, 59],
];

const NIGHT_BASS = [
  41, 0, 0, 0, 0, 0, 41, 0, 45, 0, 0, 0, 0, 0, 48, 0,
  40, 0, 0, 0, 0, 0, 40, 0, 43, 0, 0, 0, 0, 0, 47, 0,
  38, 0, 0, 0, 0, 0, 38, 0, 41, 0, 0, 0, 0, 0, 45, 0,
  36, 0, 0, 0, 0, 0, 36, 0, 43, 0, 0, 0, 40, 0, 0, 0,
];

const NIGHT_MELODY = [
  72, 0, 0, 0, 76, 0, 0, 74, 72, 0, 0, 0, 69, 0, 0, 0,
  71, 0, 0, 0, 74, 0, 0, 72, 71, 0, 0, 0, 67, 0, 0, 0,
  69, 0, 0, 0, 72, 0, 0, 74, 72, 0, 69, 0, 65, 0, 0, 0,
  67, 0, 0, 0, 71, 0, 0, 72, 67, 0, 0, 0, 64, 0, 0, 0,
];

// Koplo Gang: Am -> F -> G -> Em with rhythmic bounce
const KOPLO_CHORDS = [
  [57, 60, 64],
  [53, 57, 60],
  [55, 59, 62],
  [52, 55, 59],
];

const KOPLO_MELODY = [
  69, 0, 72, 74, 76, 0, 74, 72, 69, 0, 72, 0, 76, 79, 76, 0,
  77, 0, 76, 74, 72, 0, 74, 76, 72, 0, 69, 0, 72, 0, 0, 0,
  74, 0, 76, 77, 79, 0, 77, 76, 74, 0, 71, 0, 74, 76, 74, 0,
  76, 0, 74, 71, 69, 0, 71, 72, 71, 0, 67, 0, 69, 0, 0, 0,
];

// Jazz Kafe: Dm9 -> G13 -> Cmaj9 -> A7alt
const JAZZ_CHORDS = [
  [50, 53, 57, 60, 64],
  [55, 59, 62, 65, 69],
  [48, 52, 55, 59, 62],
  [45, 49, 52, 55, 60],
];

const JAZZ_WALKING_BASS = [
  38, 0, 0, 0, 41, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0,
  43, 0, 0, 0, 47, 0, 0, 0, 50, 0, 0, 0, 48, 0, 0, 0,
  48, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0,
  45, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0, 40, 0, 0, 0,
];

const NIGHT_CHIMES = new Set([0, 12, 24, 38, 48, 60]);

class ProceduralBgmEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.filterNode = null;
    this.noiseBuffer = null;
    this.isPlaying = false;
    this.theme = 'day';
    this.channel = 'classic';
    this.volume = 0.28;
    this.muted = false;
    this.step = 0;
    this.nextStepTime = 0;
    this.schedulerId = null;
    this.listeners = new Set();
  }

  _notify() {
    const snap = this.getState();
    for (const fn of this.listeners) {
      fn(snap);
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _getCurrentBpm() {
    const found = RADIO_CHANNELS.find((c) => c.id === this.channel);
    return found ? found.bpm : 84;
  }

  _getStepSec() {
    return 60 / this._getCurrentBpm() / 4;
  }

  _getTargetFilterFreq() {
    if (this.channel === 'lofi') return 1400;
    if (this.channel === 'jazz') return 2600;
    if (this.channel === 'koplo') return 5800;
    return this.theme === 'night' ? 1350 : 6200;
  }

  _getAudioContextCtor() {
    if (typeof globalThis === 'undefined') return null;
    return globalThis.AudioContext || globalThis.webkitAudioContext || null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    const AudioCtx = this._getAudioContextCtor();
    if (!AudioCtx) return false;

    try {
      this.ctx = new AudioCtx();
      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = this._getTargetFilterFreq();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.filterNode.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      const bufferLen = Math.floor(this.ctx.sampleRate * 0.08);
      this.noiseBuffer = this.ctx.createBuffer(1, bufferLen, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferLen; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      return true;
    } catch {
      return false;
    }
  }

  _playVoice({ freq, startTime, duration, type = 'triangle', peakGain = 0.08, attack = 0.015, freqEnd = null }) {
    if (!this.ctx || !this.filterNode) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.filterNode);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _playShaker(startTime, accent = false) {
    if (!this.ctx || !this.noiseBuffer || !this.filterNode) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5200, startTime);

    const gain = this.ctx.createGain();
    const vol = accent ? 0.032 : 0.016;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.filterNode);

    src.start(startTime);
    src.stop(startTime + 0.065);
  }

  _playKendang(startTime, isTak = false) {
    if (isTak) {
      this._playVoice({ freq: 290, freqEnd: 185, startTime, duration: 0.09, type: 'triangle', peakGain: 0.11, attack: 0.004 });
      this._playShaker(startTime, true);
    } else {
      this._playVoice({ freq: 145, freqEnd: 58, startTime, duration: 0.14, type: 'sine', peakGain: 0.15, attack: 0.004 });
    }
  }

  _scheduleStep(stepIndex, time) {
    const barIndex = Math.floor(stepIndex / 16) % 4;
    const stepInBar = stepIndex % 16;
    const stepSec = this._getStepSec();

    if (this.channel === 'koplo') {
      if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
        this._playKendang(time, false);
      }
      if (stepInBar === 3 || stepInBar === 8 || stepInBar === 12 || stepInBar === 14) {
        this._playKendang(time, true);
      }
      if (stepInBar === 0 || stepInBar === 8) {
        const chord = KOPLO_CHORDS[barIndex];
        chord.forEach((midi, idx) => {
          this._playVoice({
            freq: midiToFreq(midi),
            startTime: time + idx * 0.01,
            duration: stepSec * 4.2,
            type: 'triangle',
            peakGain: 0.042,
            attack: 0.008,
          });
        });
      }
      const lead = KOPLO_MELODY[stepIndex];
      if (lead) {
        this._playVoice({
          freq: midiToFreq(lead),
          startTime: time,
          duration: stepSec * 1.6,
          type: 'square',
          peakGain: 0.036,
          attack: 0.008,
        });
      }
      return;
    }

    if (this.channel === 'jazz') {
      if (stepInBar === 0 || stepInBar === 6 || stepInBar === 11) {
        const chord = JAZZ_CHORDS[barIndex];
        chord.forEach((midi, idx) => {
          this._playVoice({
            freq: midiToFreq(midi),
            startTime: time + idx * 0.012,
            duration: stepSec * 4.8,
            type: 'sine',
            peakGain: 0.038,
            attack: 0.02,
          });
        });
      }
      const bass = JAZZ_WALKING_BASS[stepIndex];
      if (bass) {
        this._playVoice({
          freq: midiToFreq(bass),
          startTime: time,
          duration: stepSec * 3.4,
          type: 'triangle',
          peakGain: 0.1,
          attack: 0.012,
        });
      }
      if (stepInBar % 4 === 0 || stepInBar % 4 === 3) {
        this._playShaker(time, stepInBar % 4 === 3);
      }
      const lead = DAY_MELODY[stepIndex];
      if (lead && stepIndex % 2 === 0) {
        this._playVoice({
          freq: midiToFreq(lead - 2),
          startTime: time,
          duration: stepSec * 2.5,
          type: 'sine',
          peakGain: 0.055,
          attack: 0.018,
        });
      }
      return;
    }

    const useNightStyle = this.channel === 'lofi' || this.theme === 'night';

    if (!useNightStyle) {
      if (stepInBar === 0 || stepInBar === 10) {
        const chord = DAY_CHORDS[barIndex];
        const dur = stepInBar === 0 ? stepSec * 7.5 : stepSec * 4.5;
        chord.forEach((midi, idx) => {
          this._playVoice({
            freq: midiToFreq(midi),
            startTime: time + idx * 0.014,
            duration: dur,
            type: 'triangle',
            peakGain: 0.045,
            attack: 0.012,
          });
        });
      }

      const leadMidi = DAY_MELODY[stepIndex];
      if (leadMidi) {
        this._playVoice({
          freq: midiToFreq(leadMidi),
          startTime: time,
          duration: stepSec * 1.9,
          type: 'sine',
          peakGain: 0.078,
          attack: 0.008,
        });
        this._playVoice({
          freq: midiToFreq(leadMidi) * 2,
          startTime: time,
          duration: stepSec * 0.85,
          type: 'triangle',
          peakGain: 0.018,
          attack: 0.005,
        });
      }

      const bassMidi = DAY_BASS[stepIndex];
      if (bassMidi) {
        this._playVoice({
          freq: midiToFreq(bassMidi),
          startTime: time,
          duration: stepSec * 2.2,
          type: 'triangle',
          peakGain: 0.095,
          attack: 0.015,
        });
      }

      if (stepIndex % 2 === 0) {
        this._playShaker(time, stepIndex % 4 === 2);
      }
    } else {
      if (stepInBar === 0 || stepInBar === 8) {
        const chord = NIGHT_CHORDS[barIndex];
        chord.forEach((midi, idx) => {
          this._playVoice({
            freq: midiToFreq(midi),
            startTime: time + idx * 0.022,
            duration: stepSec * 7.8,
            type: 'sine',
            peakGain: 0.05,
            attack: 0.045,
          });
        });
      }

      const leadMidi = NIGHT_MELODY[stepIndex];
      if (leadMidi) {
        this._playVoice({
          freq: midiToFreq(leadMidi),
          startTime: time,
          duration: stepSec * 3.4,
          type: 'sine',
          peakGain: 0.068,
          attack: 0.03,
        });
        this._playVoice({
          freq: midiToFreq(leadMidi),
          startTime: time,
          duration: stepSec * 2.1,
          type: 'triangle',
          peakGain: 0.024,
          attack: 0.02,
        });
      }

      const bassMidi = NIGHT_BASS[stepIndex];
      if (bassMidi) {
        this._playVoice({
          freq: midiToFreq(bassMidi),
          startTime: time,
          duration: stepSec * 4.2,
          type: 'sine',
          peakGain: 0.11,
          attack: 0.025,
        });
      }

      if (this.channel === 'lofi' && (stepInBar === 0 || stepInBar === 8)) {
        this._playShaker(time, stepInBar === 8);
      }

      if (NIGHT_CHIMES.has(stepIndex)) {
        const chord = NIGHT_CHORDS[barIndex];
        const chimeMidi = chord[chord.length - 1] + 12;
        this._playVoice({
          freq: midiToFreq(chimeMidi),
          startTime: time,
          duration: stepSec * 4.5,
          type: 'sine',
          peakGain: 0.026,
          attack: 0.01,
        });
      }
    }
  }

  _tickScheduler() {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.nextStepTime < now - 0.5) {
      this.nextStepTime = now + 0.05;
    }
    const lookahead = 0.14;
    const stepSec = this._getStepSec();
    let guard = 0;
    while (this.nextStepTime < now + lookahead && guard < 8) {
      this._scheduleStep(this.step, this.nextStepTime);
      this.nextStepTime += stepSec;
      this.step = (this.step + 1) % TOTAL_STEPS;
      guard += 1;
    }
  }

  play(theme = this.theme) {
    this.setTheme(theme);
    if (!this.init()) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.isPlaying) return true;

    this.isPlaying = true;
    this.nextStepTime = this.ctx.currentTime + 0.05;
    this.schedulerId = setInterval(() => this._tickScheduler(), 40);
    this._notify();
    return true;
  }

  setTheme(theme) {
    const normalized = theme === 'night' ? 'night' : 'day';
    this.theme = normalized;
    if (this.ctx && this.filterNode) {
      this.filterNode.frequency.setTargetAtTime(this._getTargetFilterFreq(), this.ctx.currentTime, 0.25);
    }
  }

  setChannel(channelId) {
    const valid = RADIO_CHANNELS.some((c) => c.id === channelId);
    if (!valid) return false;
    this.channel = channelId;
    if (this.ctx && this.filterNode) {
      this.filterNode.frequency.setTargetAtTime(this._getTargetFilterFreq(), this.ctx.currentTime, 0.2);
    }
    this._notify();
    return true;
  }

  stop() {
    this.isPlaying = false;
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this._notify();
  }

  setVolume(v) {
    const clamped = Math.max(0, Math.min(1, Number(v) || 0));
    this.volume = clamped;
    if (this.ctx && this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.05);
    }
    this._notify();
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.ctx && this.masterGain) {
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    }
    this._notify();
  }

  getState() {
    return {
      isPlaying: this.isPlaying,
      theme: this.theme,
      channel: this.channel,
      volume: this.volume,
      muted: this.muted,
      bpm: this._getCurrentBpm(),
      steps: TOTAL_STEPS,
      channels: RADIO_CHANNELS,
    };
  }
}

export const bgm = new ProceduralBgmEngine();
export default bgm;
