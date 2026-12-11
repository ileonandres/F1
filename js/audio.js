import { MAX_SPEED } from './config.js';
import { gameState } from './state.js';

const MUSIC_ROOTS = [40, 36, 38, 35];
const MUSIC_BASS_STEPS = new Set([0, 1, 2, 3, 4, 6, 8, 9, 10, 11, 12, 14]);
const MUSIC_BASS_OCTAVE = new Set([3, 9, 14]);
const MUSIC_LEAD = [
  // Frase A — arranque agresivo
  76, 0, 76, 74, 72, 0, 76, 0, 79, 0, 81, 0, 79, 76, 74, 72,
  // Frase B — escalada con tensión
  74, 0, 74, 72, 71, 0, 74, 0, 77, 0, 79, 0, 81, 79, 77, 74,
  // Frase C — clímax, notas altas
  81, 0, 81, 79, 77, 0, 81, 0, 84, 0, 83, 81, 79, 0, 77, 76,
  // Frase D — resolución y retorno
  79, 0, 77, 0, 76, 74, 72, 0, 74, 0, 72, 71, 69, 0, 71, 72
];
// Segunda voz para armonía en frases C y D (terceras)
const MUSIC_HARMONY = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  76, 0, 76, 74, 72, 0, 76, 0, 79, 0, 79, 76, 74, 0, 72, 71,
  74, 0, 72, 0, 71, 69, 67, 0, 69, 0, 67, 66, 64, 0, 66, 67
];
const midiToHz = midi => 440 * Math.pow(2, (midi - 69) / 12);

export const soundEngine = {
  enabled: true,
  musicEnabled: true,
  audioCtx: null,
  musicStep: 0,
  nextNoteTime: 0,

  init() {
    if (this.audioCtx) {
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      const audio = (this.audioCtx = new AudioContextClass());
      this.masterGain = audio.createGain();
      this.masterGain.gain.value = 0.5;
      this.masterGain.connect(audio.destination);

      this.engineGain = audio.createGain();
      this.engineGain.gain.value = 0;

      this.engineFilter = audio.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 800;

      this.oscPrimary = audio.createOscillator();
      this.oscPrimary.type = 'sawtooth';
      this.oscSecondary = audio.createOscillator();
      this.oscSecondary.type = 'square';

      this.oscPrimary.connect(this.engineFilter);
      this.oscSecondary.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.oscPrimary.start();
      this.oscSecondary.start();

      // Buffer de ruido blanco para derrapes, lluvia y viento
      const noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      this.noiseBuffer = noiseBuffer;

      const createNoiseChannel = (filterType, freq, q) => {
        const source = audio.createBufferSource();
        source.buffer = noiseBuffer;
        source.loop = true;

        const filter = audio.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.value = freq;
        filter.Q.value = q;

        const gain = audio.createGain();
        gain.gain.value = 0;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        source.start();
        return gain;
      };

      this.skidGain = createNoiseChannel('bandpass', 1800, 3);
      this.rainGain = createNoiseChannel('lowpass', 1200, 0.5);
      this.windGain = createNoiseChannel('highpass', 900, 0.5);

      this.musicGain = audio.createGain();
      this.musicGain.gain.value = 0;
      this.musicGain.connect(this.masterGain);
    } catch (err) {
      this.audioCtx = null;
    }
  },

  update() {
    if (!this.audioCtx || !gameState.race) return;

    const race = gameState.race;
    const keys = gameState.keys;
    const audio = this.audioCtx;
    const now = audio.currentTime;

    const isRunning =
      this.enabled &&
      !gameState.inMenu &&
      !gameState.inShop &&
      !gameState.showingStandings &&
      !gameState.showingQualiGrid &&
      !gameState.askingQuali &&
      !gameState.paused &&
      !race.over;

    this.masterGain.gain.value = this.enabled ? 0.5 : 0;

    // Permite escuchar el motor al acelerar durante el semáforo de salida
    const revvingAtStart = isRunning && race.countdown > 0 && (race.launchRpm || 0) > 0.02;
    const speedRatio = revvingAtStart
      ? (race.launchRpm || 0) * 0.85
      : isRunning
        ? Math.abs(race.speed) / MAX_SPEED
        : 0;

    const gear = Math.min(4, Math.floor(speedRatio * 5));
    const gearFrac = speedRatio * 5 - gear;
    const baseFreq = 60 + gear * 13 + gearFrac * 90 + (race.turboActive ? 22 : 0);

    this.oscPrimary.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.oscSecondary.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(500 + speedRatio * 900, now, 0.1);
    this.engineGain.gain.setTargetAtTime(
      isRunning ? (revvingAtStart ? 0.06 + 0.07 * speedRatio : 0.05 + 0.09 * speedRatio) : 0,
      now,
      0.08
    );

    const skidLevel = isRunning && race.countdown <= 0
      ? Math.min(0.22, Math.abs(race.slideVel) * 0.4) +
        (race.oversteer > 3.4 ? 0.08 : 0) +
        Math.min(0.2, Math.abs(Math.sin(race.headingOffset)) * speedRatio * 0.35) +
        (race.spinTimer > 0 ? 0.15 : 0) +
        ((keys.arrowdown || keys.s) && speedRatio > 0.4 ? 0.05 : 0)
      : 0;

    this.skidGain.gain.setTargetAtTime(skidLevel, now, 0.05);
    this.rainGain.gain.setTargetAtTime(isRunning ? 0.11 * race.wetness : 0, now, 0.3);
    this.windGain.gain.setTargetAtTime(
      isRunning ? 0.04 * race.wetness + (race.turboActive ? 0.06 : 0) : 0,
      now,
      0.1
    );

    const musicPlaying = isRunning && this.musicEnabled && race.countdown <= 0;
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(musicPlaying ? (race.pitStopTimer > 0 ? 0.18 : 0.32) : 0, now, 0.08);
    }
    if (musicPlaying) {
      const stepDur = 0.086;
      if (!this.nextNoteTime || this.nextNoteTime < now - 0.25) {
        this.nextNoteTime = now + 0.04;
      }
      while (this.nextNoteTime < now + 0.18) {
        this.scheduleMusicStep(this.musicStep, this.nextNoteTime, stepDur);
        this.nextNoteTime += stepDur;
        this.musicStep = (this.musicStep + 1) % 64;
      }
    } else {
      this.nextNoteTime = 0;
    }
  },

  scheduleMusicStep(step, time, stepDur) {
    const audio = this.audioCtx;
    if (!audio || !this.musicGain) return;

    const bar = (step / 16) | 0;
    const s = step % 16;

    // Bajo sintético — más prominente con dos capas (octava + quinta)
    if (MUSIC_BASS_STEPS.has(s)) {
      const root = MUSIC_ROOTS[bar] + (MUSIC_BASS_OCTAVE.has(s) ? 12 : 0);
      for (const [interval, vol] of [[0, 0.32], [12, 0.14]]) {
        const osc = audio.createOscillator();
        const filter = audio.createBiquadFilter();
        const gain = audio.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(midiToHz(root + interval), time);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, time);
        filter.frequency.exponentialRampToValueAtTime(300, time + stepDur * 0.9);
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.linearRampToValueAtTime(vol, time + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 0.88);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        osc.start(time);
        osc.stop(time + stepDur);
      }
    }

    // Melodía principal — oscilador de onda cuadrada con vibrato leve
    const leadNote = MUSIC_LEAD[step];
    if (leadNote) {
      const osc = audio.createOscillator();
      const filter = audio.createBiquadFilter();
      const gain = audio.createGain();
      const dur = stepDur * (s % 2 === 0 ? 1.6 : 0.9);
      osc.type = 'square';
      osc.frequency.setValueAtTime(midiToHz(leadNote), time);
      // Vibrato sutil al final de notas largas
      if (s % 2 === 0) {
        osc.frequency.setValueAtTime(midiToHz(leadNote), time + dur * 0.6);
        osc.frequency.linearRampToValueAtTime(midiToHz(leadNote) * 1.012, time + dur * 0.75);
        osc.frequency.linearRampToValueAtTime(midiToHz(leadNote) * 0.988, time + dur * 0.9);
        osc.frequency.linearRampToValueAtTime(midiToHz(leadNote), time + dur);
      }
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, time);
      filter.frequency.exponentialRampToValueAtTime(1200, time + dur);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.18, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    // Segunda voz (armonía en terceras, solo frases C y D)
    const harmonyNote = MUSIC_HARMONY[step];
    if (harmonyNote) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const dur = stepDur * (s % 2 === 0 ? 1.6 : 0.9);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(harmonyNote), time);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.09, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    // Bombo en negras — más punch
    if (s % 4 === 0) {
      const kick = audio.createOscillator();
      const gain = audio.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(160, time);
      kick.frequency.exponentialRampToValueAtTime(38, time + 0.08);
      gain.gain.setValueAtTime(0.42, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
      kick.connect(gain);
      gain.connect(this.musicGain);
      kick.start(time);
      kick.stop(time + 0.1);
    }

    // Caja y hi-hat
    if (this.noiseBuffer && (s === 4 || s === 12 || s % 2 === 1)) {
      const src = audio.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = audio.createBiquadFilter();
      const gain = audio.createGain();
      const isSnare = s === 4 || s === 12;
      filter.type = isSnare ? 'bandpass' : 'highpass';
      filter.frequency.setValueAtTime(isSnare ? 2200 : 7000, time);
      const dur = isSnare ? 0.08 : 0.025;
      gain.gain.setValueAtTime(isSnare ? 0.22 : 0.06, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      src.start(time);
      src.stop(time + dur + 0.01);
    }
  },

  beep(freq, duration, waveType = 'square', volume = 0.15, endFreq = null) {
    if (!this.audioCtx || !this.enabled) return;
    const audio = this.audioCtx;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  },

  noise(duration, volume = 0.3, cutoffFreq = 600) {
    if (!this.audioCtx || !this.enabled) return;
    const audio = this.audioCtx;
    const now = audio.currentTime;
    const source = audio.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoffFreq;

    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start(now);
    source.stop(now + duration + 0.02);
  },

  crash() {
    this.noise(0.35, 0.5, 500);
    this.beep(90, 0.25, 'sawtooth', 0.25, 40);
  },
  blowout() {
    // Reventón de neumático: explosión seca seguida de golpeteo grave
    this.noise(0.18, 0.7, 320);
    this.beep(55, 0.4, 'sawtooth', 0.35, 28);
    setTimeout(() => this.noise(0.25, 0.3, 180), 160);
  },
  coin() {
    this.beep(880, 0.08, 'square', 0.12);
    setTimeout(() => this.beep(1320, 0.12, 'square', 0.12), 70);
  },
  fix() {
    this.beep(520, 0.12, 'triangle', 0.2);
    setTimeout(() => this.beep(780, 0.18, 'triangle', 0.2), 90);
  },
  nitro() {
    this.beep(300, 0.4, 'sawtooth', 0.15, 1200);
  },
  boost() {
    this.beep(420, 0.14, 'sawtooth', 0.16, 1100);
    setTimeout(() => this.beep(960, 0.2, 'triangle', 0.16, 1480), 80);
  },
  lap() {
    this.beep(660, 0.1, 'square', 0.12);
    setTimeout(() => this.beep(990, 0.15, 'square', 0.12), 100);
  },
  pit() {
    this.beep(440, 0.1, 'square', 0.15);
    setTimeout(() => this.beep(440, 0.1, 'square', 0.15), 150);
  },
  go() {
    this.beep(880, 0.25, 'square', 0.18);
  },
  fin() {
    [523, 659, 784, 1047].forEach((freq, idx) =>
      setTimeout(() => this.beep(freq, 0.25, 'triangle', 0.22), idx * 140)
    );
  },
  champion() {
    const notes = [
      [523, 0, 0.14], [659, 120, 0.14], [784, 240, 0.14],
      [1047, 380, 0.32], [784, 560, 0.14], [1047, 700, 0.5]
    ];
    notes.forEach(([freq, delay, dur]) =>
      setTimeout(() => this.beep(freq, dur, 'triangle', 0.24), delay)
    );
  },
  warn() {
    this.beep(200, 0.3, 'sawtooth', 0.18, 120);
  }
};
