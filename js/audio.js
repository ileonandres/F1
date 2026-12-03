import { MAX_SPEED } from './config.js';
import { gameState } from './state.js';

export const soundEngine = {
  enabled: true,
  audioCtx: null,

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
  warn() {
    this.beep(200, 0.3, 'sawtooth', 0.18, 120);
  }
};
