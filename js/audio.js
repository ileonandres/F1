import { MAX, G } from './state.js';

export const snd = {
  on: true,
  ctx: null,
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    try {
      const a = this.ctx = new C();
      this.master = a.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(a.destination);
      this.eg = a.createGain();
      this.eg.gain.value = 0;
      this.ef = a.createBiquadFilter();
      this.ef.type = 'lowpass';
      this.ef.frequency.value = 800;
      this.o1 = a.createOscillator();
      this.o1.type = 'sawtooth';
      this.o2 = a.createOscillator();
      this.o2.type = 'square';
      this.o1.connect(this.ef);
      this.o2.connect(this.ef);
      this.ef.connect(this.eg);
      this.eg.connect(this.master);
      this.o1.start();
      this.o2.start();
      const nb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.nb = nb;
      const mk = (type, f, q) => {
        const src = a.createBufferSource();
        src.buffer = nb;
        src.loop = true;
        const fl = a.createBiquadFilter();
        fl.type = type;
        fl.frequency.value = f;
        fl.Q.value = q;
        const g = a.createGain();
        g.gain.value = 0;
        src.connect(fl);
        fl.connect(g);
        g.connect(this.master);
        src.start();
        return g;
      };
      this.sk = mk('bandpass', 1800, 3);
      this.rn = mk('lowpass', 1200, 0.5);
      this.wd = mk('highpass', 900, 0.5);
    } catch (e) {
      this.ctx = null;
    }
  },
  update() {
    if (!this.ctx || !G.s) return;
    const s = G.s, k = G.k, a = this.ctx, t = a.currentTime;
    const run = this.on && !G.menu && !G.shop && !G.stand && !G.qScreen && !G.qAsk && !G.paused && !s.over;
    this.master.gain.value = this.on ? 0.5 : 0;
    const sp = run ? Math.abs(s.v) / MAX : 0, g = Math.min(4, Math.floor(sp * 5)), fr = sp * 5 - g, f = 60 + g * 13 + fr * 90 + (s.tb ? 22 : 0);
    this.o1.frequency.setTargetAtTime(f, t, 0.05);
    this.o2.frequency.setTargetAtTime(f * 1.5, t, 0.05);
    this.ef.frequency.setTargetAtTime(500 + sp * 900, t, 0.1);
    this.eg.gain.setTargetAtTime(run ? (0.05 + 0.09 * sp) : 0, t, 0.08);
    this.sk.gain.setTargetAtTime(run ? Math.min(0.22, Math.abs(s.sv) * 0.4) + (s.ov > 3.4 ? 0.08 : 0) + Math.min(0.2, Math.abs(Math.sin(s.hd)) * sp * 0.35) + (s.spinT > 0 ? 0.15 : 0) + ((k.arrowdown || k.s) && sp > 0.4 ? 0.05 : 0) : 0, t, 0.05);
    this.rn.gain.setTargetAtTime(run ? 0.11 * s.wet : 0, t, 0.3);
    this.wd.gain.setTargetAtTime(run ? (0.04 * s.wet + (s.tb ? 0.06 : 0)) : 0, t, 0.1);
  },
  beep(f, d, type, v, f2) {
    if (!this.ctx || !this.on) return;
    const a = this.ctx, t = a.currentTime, o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + d + 0.02);
  },
  noise(d, v, f) {
    if (!this.ctx || !this.on) return;
    const a = this.ctx, t = a.currentTime, src = a.createBufferSource();
    src.buffer = this.nb;
    const fl = a.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = f || 600;
    const g = a.createGain();
    g.gain.setValueAtTime(v || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    src.connect(fl);
    fl.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + d + 0.02);
  },
  crash() { this.noise(0.35, 0.5, 500); this.beep(90, 0.25, 'sawtooth', 0.25, 40); },
  coin() { this.beep(880, 0.08, 'square', 0.12); setTimeout(() => this.beep(1320, 0.12, 'square', 0.12), 70); },
  fix() { this.beep(520, 0.12, 'triangle', 0.2); setTimeout(() => this.beep(780, 0.18, 'triangle', 0.2), 90); },
  nitro() { this.beep(300, 0.4, 'sawtooth', 0.15, 1200); },
  lap() { this.beep(660, 0.1, 'square', 0.12); setTimeout(() => this.beep(990, 0.15, 'square', 0.12), 100); },
  pit() { this.beep(440, 0.1, 'square', 0.15); setTimeout(() => this.beep(440, 0.1, 'square', 0.15), 150); },
  go() { this.beep(880, 0.25, 'square', 0.18); },
  fin() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.beep(f, 0.25, 'triangle', 0.22), i * 140)); },
  warn() { this.beep(200, 0.3, 'sawtooth', 0.18, 120); }
};
