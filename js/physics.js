import { W, H, segL, MAX, TURBO, LAPS, PIT_LEN, G, TIRES, NAMES, COLORES_ESCUDERIAS, VIDA_MAXIMA_RIVAL, PTS, SL, maxHp, wrapA, pop, radio, saveG } from './state.js';
import { snd } from './audio.js';
import { TRACKS, segs, BANK, ANG, DRSZ, HY, MX, MY, SALIDAS_BOXES, setTrack, inTunnel } from './tracks.js';

export const RV = () => 1 + (TRACKS[G.track].rv - 1) * 0.6;

export function genItems() {
  const a = [];
  for (let i = 0; i < 20; i++) {
    const r = Math.random();
    a.push({ z: segL * (90 + Math.random() * (G.N - 220)), x: Math.random() * 1.5 - 0.75, t: r < 0.55 ? 0 : r < 0.8 ? 1 : 2, got: false });
  }
  return a;
}

export function spark(n, c) {
  const s = G.s;
  for (let i = 0; i < n; i++) {
    s.sprk.push({ x: W / 2 + (Math.random() - 0.5) * 50, y: H - 26 + Math.random() * 10, vx: (Math.random() - 0.5) * (c ? 120 : 260), vy: -(c ? 30 : 60) - Math.random() * (c ? 70 : 180), t: 0.4 + Math.random() * 0.5, c: c || 0 });
  }
}

export function smoke(n) {
  const s = G.s;
  for (let i = 0; i < n; i++) {
    s.sprk.push({ x: W / 2 + (Math.random() - 0.5) * 44, y: H - 24, vx: (Math.random() - 0.5) * 60, vy: -(15 + Math.random() * 30), t: 0.5 + Math.random() * 0.5, c: 3 });
  }
}

export function spray(n) {
  const s = G.s;
  for (let i = 0; i < n; i++) {
    s.sprk.push({ x: W / 2 + (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 26), y: H - 24 + Math.random() * 8, vx: (Math.random() - 0.5) * 90, vy: -(40 + Math.random() * 90), t: 0.35 + Math.random() * 0.35, c: 2 });
  }
}

export function emitirSalpicaduraAgua(intensidad) {
  const s = G.s;
  const cantidad = Math.min(14, Math.max(3, Math.round(intensidad * 10)));
  for (let i = 0; i < cantidad; i++) {
    const lado = i % 2 === 0 ? -1 : 1;
    s.sprk.push({
      x: W / 2 + lado * (22 + Math.random() * 45),
      y: H - 24 + (Math.random() - 0.5) * 10,
      vx: lado * (70 + Math.random() * 150) * intensidad,
      vy: -(90 + Math.random() * 190) * intensidad,
      t: 0.45 + Math.random() * 0.45,
      c: 4
    });
  }
}

export function tireF() {
  const w = G.tire.tw, T = G.s.tmp;
  return T < w[0] ? 1 - 0.2 * Math.min(1, (w[0] - T) / 30) : T > w[1] ? 1 - 0.25 * Math.min(1, (T - w[1]) / 30) : 1;
}

export function rs(o, tp) {
  const s = G.s, N = G.N, L = G.L;
  const tire = TIRES[o.ti ?? 3];
  const wear = o.wear || 0;
  const tSpd = s.rain ? tire.wsp : tire.sp;
  const tGrip = (s.rain ? tire.wgr : tire.gr) * (1 - 0.35 * Math.pow(wear, 1.5));
  const wPen = 1 - 0.18 * wear * wear;
  const rainPen = s.wet > 0.25 ? (o.ti === 5 ? 0.96 : 0.78 + 0.18 * tire.wgr) : 1;
  const curv = Math.min(5, Math.abs(segs[Math.floor((((o.t % L) + L) % L) / segL) % N] || 0));
  const cornerF = Math.max(0.45, 1 - (0.045 / Math.max(0.42, tGrip)) * curv);
  const vidaActual = o.hp ?? VIDA_MAXIMA_RIVAL;
  const factorDano = vidaActual < 40 ? 0.86 + 0.14 * (vidaActual / 40) : 1;
  let v = o.v * RV() * tSpd * wPen * rainPen * factorDano * 1.06 * cornerF;
  if (s.sc > 0) {
    const d = o.tg === undefined ? 0 : (o.tg - o.t) / (20 * segL);
    v = Math.min(MAX * 0.72, MAX * 0.4 * (1 + Math.max(-0.35, Math.min(0.9, d))));
    if (o.t < tp) {
      const gp = (tp - o.t) / segL;
      v = Math.min(v, Math.max(0, s.v) * Math.min(1.5, Math.max(0.3, (gp - 2) / 6)));
    }
  }
  return v;
}

export function rstep(o, tp, dt) {
  const s = G.s, N = G.N, L = G.L;
  if (o.pitT > 0) {
    o.pitT -= dt;
    o.cv = 0;
    if (o.pitT <= 0) {
      o.pitT = 0;
      o.wear = 0;
      o.hp = Math.min(VIDA_MAXIMA_RIVAL, (o.hp ?? VIDA_MAXIMA_RIVAL) + 40);
      o.ti = s.rain ? 5 : (2 + Math.floor(Math.random() * 2));
    }
    return;
  }
  if (o.slow > 0) o.slow -= dt;
  const tv = rs(o, tp) * (o.slow > 0 ? 0.6 : 1);
  if (o.cv === undefined) o.cv = tv;
  o.cv += Math.max(-MAX * 1.2 * dt, Math.min(MAX / 3.9 * (o.acc || 1) * dt, tv - o.cv));
  o.t += o.cv * dt;

  if (!s.q) {
    const tire = TIRES[o.ti ?? 3];
    const segIdx = Math.floor((((o.t % L) + L) % L) / segL) % N;
    const curv = Math.abs(segs[segIdx] || 0);
    const sp = Math.abs(o.cv || 0) / MAX;
    o.wear = Math.min(1, (o.wear || 0) + (s.rain ? tire.ww : tire.w) * (1 + 0.35 * curv) * Math.max(0.2, sp) * dt);

    if (!(s.sc > 0) && segIdx >= G.PIT_IN && segIdx <= G.PIT_IN + 35 && !o.pitCD) {
      const vidaActual = o.hp ?? VIDA_MAXIMA_RIVAL;
      const needPit = o.wear > 0.72 || vidaActual < 35 || (s.rain && o.ti !== 5 && Math.random() < 0.7) || (!s.rain && s.wet < 0.25 && o.ti === 5 && Math.random() < 0.75);
      if (needPit) {
        o.pitT = 2.6 + Math.random() * 1.1;
        o.pitCD = 15;
        o.cv = 0;
        o.x = 1.25;
      }
    }
    if (o.pitCD > 0) o.pitCD -= dt;
  }
}

export function startSpin(d) {
  const s = G.s;
  s.spinT = 1.7;
  s.hd = 0;
  s.spinD = d;
  s.spinN = s.v > MAX * 0.7 ? 2 : 1;
  s.spCD = 4;
  s.ovT = 0;
  s.hit = 1;
  s.hp -= (8 + 10 * s.v / MAX) * (1 - 0.1 * G.U.arm);
  s.wear = Math.min(1, s.wear + 0.08);
  snd.crash();
  spark(30);
  s.ban = { t: 2.5, txt: '¡TROMPO!', c: '#ff6b5a' };
}

export function danarRival(rival, cantidadDano) {
  if (!rival || rival.out) return;
  const vidaRestante = Math.max(0, (rival.hp ?? VIDA_MAXIMA_RIVAL) - cantidadDano);
  rival.hp = vidaRestante;
  if (vidaRestante <= 0) {
    rival.out = true;
    rival.t = -1e9;
    const indiceRival = G.s.cars.indexOf(rival);
    const nombrePiloto = NAMES[indiceRival] || 'Un rival';
    pop(nombrePiloto + ' abandonó por daños', '#ff9d5c');
    radio(nombrePiloto + ' fuera de carrera por choque');
  }
}

export function crashRear(o) {
  const s = G.s;
  s.hit = 1;
  snd.crash();
  spark(16);
  s.hp -= (3 + 14 * Math.max(0, ((o.cv || 0) - Math.abs(s.v)) / MAX)) * (1 - 0.1 * G.U.arm);
  danarRival(o, 14 + 24 * Math.max(0, ((o.cv || 0) - Math.abs(s.v)) / MAX));
  s.px += (s.px >= o.x ? 1 : -1) * 0.2;
  o.cv *= 0.45;
  o.slow = 2.5;
  o.x += (o.x >= s.px ? 1 : -1) * 0.2;
  if (!o.out) pop(NAMES[s.cars.indexOf(o)] + ' te chocó y se dañó', '#f99');
}

export function crashHead(o) {
  const s = G.s;
  o.cv *= 0.4;
  o.slow = 2.5;
  s.hit = 1;
  snd.crash();
  spark(30);
  s.hp -= (10 + 24 * (Math.abs(s.v) + o.v) / MAX) * (1 - 0.1 * G.U.arm);
  danarRival(o, 28 + 38 * (Math.abs(s.v) + o.v) / MAX);
  s.v = 0;
  s.px += (s.px >= o.x ? 1 : -1) * 0.4;
}

export function standRows() {
  const r = [{ n: 'TÚ', p: G.ch.pl, me: 1 }];
  NAMES.forEach((n, i) => r.push({ n, p: G.ch.rp[i] }));
  return r.sort((a, b) => b.p - a.p || (a.me ? -1 : b.me ? 1 : 0));
}

export function endRace(tp, dnf) {
  const s = G.s, ch = G.ch;
  if (!ch || s.chDone) return;
  s.chDone = true;
  const rows = s.cars.map((o, i) => ({ id: i, p: o.t }));
  rows.push({ id: -1, p: dnf ? -1e12 : tp });
  rows.sort((a, b) => b.p - a.p);
  let mine = 0;
  rows.forEach((r, i) => {
    const pt = PTS[i] || 0;
    if (r.id < 0) {
      mine = dnf ? 0 : pt;
      ch.pl += mine;
    } else {
      ch.rp[r.id] += pt;
    }
  });
  s.chPts = mine;
  ch.round++;
  if (ch.round >= ch.len) {
    ch.fin = true;
    const rk = standRows().findIndex(r => r.me) + 1;
    ch.rank = rk;
    const b = [1000, 600, 400][rk - 1] || 0;
    if (b) {
      G.cr += b;
      saveG();
    }
    ch.bonus = b;
  }
}

export function retirarEnBoxes() {
  const s = G.s;
  if (!s || s.over) return;
  const tp = (s.lap - 1) * G.L + s.pos;
  s.v = 0;
  s.over = true;
  s.dnf = true;
  s.retired = true;
  s.pay = 25;
  G.cr += 25;
  saveG();
  G.menu = false;
  G.pitMode = false;
  endRace(tp, true);
  snd.beep(320, 0.2, 'sawtooth', 0.14);
}

export function doQuali() {
  G.qAsk = false;
  G.s.q = true;
  snd.go();
}

export function skipQuali() {
  G.qAsk = false;
  G.s.q = true;
  G.s.lapT = 999;
  qualiDone();
}

export function qualiDone() {
  const s = G.s, L = G.L;
  const rows = s.qCars.map((o, i) => {
    const base = L / (o.v * RV() * (s.rain ? 0.92 : 1));
    return { id: i, t: base + 2.5 + (Math.random() - 0.5) * 0.03 * base };
  });
  rows.push({ id: -1, t: s.lapT });
  rows.sort((a, b) => a.t - b.t);
  s.G = rows;
  s.pPos = rows.findIndex(r => r.id < 0);
  G.qScreen = true;
  snd.fin();
}

export function startRace() {
  const s = G.s, grp = s.G, pp = s.pPos;
  s.cars = s.qCars;
  grp.forEach((r, g) => {
    if (r.id >= 0) {
      const o = s.cars[r.id];
      o.t = (pp - g) * 7 * segL;
      o.x = g % 2 ? 0.45 : -0.45;
      o.bx = o.x;
      o.ph = r.id * 1.7;
      o.cv = 0;
      o.acc = 0.9 + Math.random() * 0.15;
      o.wear = 0;
      o.hp = VIDA_MAXIMA_RIVAL;
      o.pitT = 0;
      o.pitCD = 0;
      o.ti = 1 + (r.id % 4);
    }
  });
  const cdv = 3 + Math.random() * 0.8;
  Object.assign(s, {
    ch: undefined, camR: 1, flipT: 0, flipped: true, hd: 0, drs: false, cd: cdv, cd0: cdv, litPrev: 0,
    sprk: [], q: false, pos: 0, v: 0, px: 0, lap: 1, lapT: 0, tt: 0, laps: [], wear: 0, hit: 0,
    rot: 0, sv: 0, spinT: 0, spA: 0, spCD: 0, ovT: 0, nit: 50, slip: false, tmp: 72, pitT: 0,
    //rf: {}, rad: { t: 0 }, items: genItems(), score: 0, fallT: 0, fallVy: 0, fallZ: 0
    rf: {}, rad: { t: 0 }, items: genItems(), score: 0, fallT: 0, fallVy: 0, fallZ: 0, brokenRails: {}
  });
  G.qScreen = false;
  G.qAsk = false;
}

export function init() {
  G.race++;
  G.SKY = null;
  G.menu = true;
  G.pitMode = false;
  G.stage = 0;
  G.stand = false;
  G.qScreen = false;
  G.qAsk = false;
  if (G.ch) G.track = Math.min(G.ch.round, TRACKS.length - 1);
  else if (G.forceT != null) G.track = G.forceT;
  setTrack(G.track);
  const R = false;
  G.s = {
    camR: 1, flipT: 0, flipTo: 1, flipped: true, drs: false, drsAv: false, drsReq: false, wr: 0, hd: 0,
    sprk: [], cd: 0, tmp: 60, rf: {}, rad: { t: 0 }, spinT: 0, spinD: 1, spinN: 1, spA: 0, ovT: 0,
    spCD: 0, ov: 0, q: false, scPlan: Math.random() < 0.55, scAt: 25 + Math.random() * 100, scDone: false,
    sc: 0, scT: 0, nit: 50, items: genItems(), pop: { t: 0 }, slip: false, rot: 0, hp: maxHp(),
    rain: R, wet: 0, sv: 0, skT: 2, ban: { t: 0 }, chg: G.race > 1 && Math.random() < 0.32,
    chgT: 40 + Math.random() * 65, rainDone: false, r2: Math.random(), laps: [], pit: false, pitT: 0, wear: 0,
    pos: 0, v: 0, px: 0, tt: 0, lap: 1, lapT: 0, score: 0, hit: 0, over: false, flash: 0, place: 20,
    fallT: 0, fallVy: 0, fallZ: 0, brokenRails: {}, cars: []
  };
  for (let i = 0; i < 22; i++) {
    G.s.cars.push({
      t: segL * (10 + i * 7),
      x: i % 2 ? 0.45 : -0.45,
      v: MAX * (0.6 + Math.random() * 0.16),
      col: COLORES_ESCUDERIAS[i % COLORES_ESCUDERIAS.length],
      ti: 1 + (i % 4),
      wear: 0,
      hp: VIDA_MAXIMA_RIVAL,
      pitT: 0,
      pitCD: 0
    });
  }
}

export function step(dt) {
  const s = G.s, k = G.k, N = G.N, L = G.L, PIT_IN = G.PIT_IN, tire = G.tire, U = G.U;
  if (s.over || G.menu || G.qScreen || G.qAsk || G.paused) return;

  if (s.cd > 0) {
    s.cd -= dt;
    const lit = Math.min(5, Math.floor((s.cd0 - s.cd) / 0.5));
    if (lit > (s.litPrev || 0)) {
      s.litPrev = lit;
      snd.beep(600, 0.08, 'square', 0.12);
    }
    if (s.cd <= 0) {
      s.cd = 0;
      snd.go();
    }
    return;
  }

  // Física de caída si te sales del puente elevado
  if (s.fallT > 0) {
    s.fallT -= dt;
    s.fallVy += 26000 * dt;
    s.fallZ = Math.max(0, s.fallZ - s.fallVy * dt);
    s.pos += s.v * Math.cos(s.hd) * dt * 0.65;
    s.px += (s.px >= 0 ? 1 : -1) * dt * 0.4;
    s.spA += (s.px >= 0 ? 1 : -1) * 7 * dt;
    s.tt += dt;
    s.lapT += dt;
    if (s.fallZ <= 0 && !s.fallHit) {
      s.fallHit = true;
      snd.crash();
      spark(40);
      smoke(14);
      s.hp -= Math.max(35, 55 * (1 - 0.1 * U.arm));
    }
    if (s.fallT <= 0) {
      s.fallT = 0;
      s.fallVy = 0;
      s.fallZ = 0;
      s.fallHit = false;
      s.spA = 0;
      s.v *= 0.25;
      s.px = Math.max(-0.7, Math.min(0.7, s.px * 0.3));
      s.hit = 1.4;
      radio('¡Caíste del puente! Vuelves a pista');
    }
    if (s.hp <= 0) {
      s.hp = 0;
      s.over = true;
      s.dnf = true;
      s.pay = 40;
      G.cr += 40;
      saveG();
      endRace((s.lap - 1) * L + s.pos, true);
      snd.crash();
    }
    return;
  }

  if (s.pitT > 0) {
    s.pm = (s.pm || 0) + dt * 1.7;
    if (s.pitHit && s.pm < 0.25) s.pitHit = false;
    const tri = Math.abs(((s.pm % 2) + 2) % 2 - 1);
    if (s.pitHit && !s.pitJudged) {
      s.pitJudged = true;
      if (tri > 0.38 && tri < 0.62) {
        s.pitT = Math.min(s.pitT, 0.5);
        radio('¡Parada perfecta!');
      } else {
        s.pitT += 0.8;
        radio('Mala parada: +0.8 s');
      }
    }
    s.pitT -= dt;
    if (s.pitT <= 0) snd.go();
    s.tt += dt;
    s.lapT += dt;
    const tq = (s.lap - 1) * L + s.pos;
    for (const o of s.cars) rstep(o, tq, dt);
    s.v = 0;
    return;
  }

  const wantT = k[' '] || k.tt, turbo = wantT && s.nit > 0;
  s.nit = Math.max(0, Math.min(100, s.nit + (turbo ? -28 : 7) * dt));
  s.tb = turbo;
  let top = (turbo ? TURBO : MAX) * (s.rain ? tire.wsp : tire.sp) * (1 - 0.18 * s.wear * s.wear) * (0.9 + 0.1 * tireF()) * (1 + 0.04 * U.eng - 0.012 * U.wing) * (0.8 + 0.2 * Math.min(1, s.hp / maxHp() * 2)) * (s.slip ? 1.07 : 1) * (s.drs ? 1.12 : 1);

  if (s.sc > 0) {
    const tp0 = (s.lap - 1) * L + s.pos;
    let gm = s.scAge >= 4 ? s.scT - tp0 : 1e9;
    for (const o of s.cars) {
      if (!o.out) {
        const dd = o.t - tp0;
        if (dd > 0 && dd < gm) gm = dd;
      }
    }
    const gs = gm / segL;
    top = Math.min(top, s.scAge < 4 ? MAX * 0.45 : MAX * (0.388 + 0.34 * Math.max(0, Math.min(1, (gs - 8) / 30))));
  }

  const lock = s.spinT > 0, acc = !lock && (k.arrowup || k.w || k.tl || k.tr || k.tt), brk = lock || k.arrowdown || k.s;
  s.v += (acc ? MAX / 3.5 * (s.rain ? tire.wsp : tire.sp) * (1 + 0.08 * U.eng) : brk ? (s.v > 0 ? -MAX / 1.5 * (1 + 0.25 * U.brk) : -MAX / 3.5) : (s.v > 0 ? -MAX / 6 : MAX / 6)) * dt;

  const segActual = Math.floor(s.pos / segL) % N;
  const zi = (segActual - PIT_IN + N) % N, zin = zi < PIT_LEN, ramp = Math.min(1, zi / 110, (PIT_LEN - zi) / 30);
  const lane = zin && s.camR > 0 && s.px > 0.97 + 0.18 * ramp && s.px < 1.05 + 1.03 * ramp;
  let salidaActiva = null;
  if (!s.q && s.camR > 0 && s.px > 1.02) {
    for (const sal of SALIDAS_BOXES) {
      const offSal = (segActual - sal.inicio + N) % N;
      if (offSal >= 0 && offSal < sal.largo) {
        salidaActiva = { sal, offSal };
        break;
      }
    }
  }
  if (!zin) s.pitDone = false;
  if (!zin || s.px < 1.05) s.inPit = false;
  else if (lane) s.inPit = true;

  if (s.inPit || salidaActiva) {
    if (s.v > MAX * 0.35) s.v -= MAX * 1.4 * dt;
  } else if (Math.abs(s.px) > 1 && s.v > MAX / 4) {
    s.v -= MAX * 0.7 * (1 - 0.15 * U.sus) * dt;
  }

  if (s.v > top) s.v -= MAX * 0.4 * dt;
  if (brk && !lock && s.v <= 60) s.stopT = (s.stopT || 0) + dt;
  else if (!brk || s.v > 200) s.stopT = 0;
  s.v = Math.max((s.stopT > 0.35 || s.v < -1) ? -MAX * 0.2 : 0, s.v);
  if (lock && s.v < 0) s.v = 0;

  const sp = Math.abs(s.v) / MAX, off = Math.abs(s.px) > 1, mv = Math.min(1, Math.abs(s.v) / 1500);
  const dxp = dt * 2 * Math.max(sp, off ? 0.42 : 0) * mv, cur = segs[Math.floor(s.pos / segL) % N];
  const tf = tireF(), mvw = Math.min(1, Math.abs(s.v) / 1500);
  const wF = 2.2 * mvw * (0.12 * sp + 0.2 * Math.min(6, s.ov) + (brk && !lock && sp > 0.15 ? sp * sp : 0) + (acc ? (sp < 0.35 ? 0.25 * (1 - sp / 0.35) : 0.08 * sp) : 0) + Math.abs(Math.sin(s.hd)) * 1.6 * sp + ((k.shift || k.z || k.hb) && !lock ? 0.6 * sp : 0) + (lock ? sp : 0) + (off ? 0.25 * sp : 0) + (s.tb ? 0.15 : 0));
  s.wr = (s.wr || 0) + (wF - (s.wr || 0)) * Math.min(1, dt * 2);
  s.wear = Math.min(1, s.wear + (s.rain ? tire.ww : tire.w) * (1 - 0.1 * U.sus) * (1 + Math.max(0, s.tmp - tire.tw[1]) / 25) * dt * wF);
  const gr = (s.rain ? tire.wgr : tire.gr) * (1 - 0.35 * Math.pow(s.wear, 1.5)) * (1 + 0.07 * U.wing) * tf;

  const trackActual = TRACKS[G.track];
  const banking = (typeof BANK !== 'undefined' && BANK[segActual]) ? BANK[segActual] : 0;

  // El peralte ayuda a sostener el auto en curvas inclinadas
  const apoyoPeralte = 1 + Math.abs(banking) * 0.35;
  const efectoGravedadCurva = 0;

  // En pistas costeras, entrar al agua moja, frena y levanta salpicaduras
  const enAgua = Boolean(trackActual?.costa && !inTunnel(segActual) && Math.abs(s.px) > 1.75);
  if (enAgua) {
    s.wet = Math.min(1, s.wet + dt * 1.4);
    s.soakedT = 3.0;
    if (Math.abs(s.v) > 250) {
      s.v -= MAX * 1.25 * dt;
      if (Math.random() < 0.85) emitirSalpicaduraAgua(Math.min(1.5, 0.5 + sp));
      if (!s.waterWarnT || s.waterWarnT <= 0) {
        s.waterWarnT = 4.0;
        radio('¡Cuidado con el agua! Te moja y te frena');
      }
    }
  }
  if (s.waterWarnT > 0) s.waterWarnT -= dt;
  if (s.soakedT > 0) {
    s.soakedT -= dt;
    s.wet = Math.max(s.wet, s.rain ? 1 : 0.65);
  }

  const dir = lock ? 0 : ((k.arrowright || k.d || k.tr) ? 1 : 0) - ((k.arrowleft || k.a || k.tl) ? 1 : 0);
  const cmR = s.camR, cBase = cmR < 0 ? Math.PI : 0, hr0 = wrapA(s.hd - cBase);
  const hb = !lock && (k.shift || k.z || k.hb), free = !lock && (hb || Math.abs(hr0) > 0.9);
  let hr = hr0;
  if (free) {
    hr += dir * (0.9 + 1.7 * Math.min(1, sp * 2.5)) * dt;
    if (hb && sp > 0.2) s.v *= 1 - 0.3 * dt;
  } else {
    hr *= Math.max(0, 1 - 5 * dt);
  }
  s.hd = wrapA(hr + cBase);

  const ti3 = Math.floor(s.pos / segL) % N, tj = (ti3 + 1) % N, phC = Math.atan2(MY[tj] - MY[ti3], MX[tj] - MX[ti3]) + s.hd;
  if (s.ch === undefined) s.ch = phC;
  s.ch += wrapA(phC - s.ch) * Math.min(1, dt * 3.5);

  if (s.flipT > 0) {
    s.flipT -= dt;
    G.bg += 960 * dt / 0.5;
    if (!s.flipped && s.flipT <= 0.25) {
      s.camR = s.flipTo;
      s.flipped = true;
    }
  } else if (!lock && ((cmR > 0 && Math.abs(wrapA(s.hd)) > 2.0) || (cmR < 0 && Math.abs(wrapA(s.hd)) < 1.1))) {
    s.flipT = 0.5;
    s.flipTo = -cmR;
    s.flipped = false;
  }

  s.px += (free ? 0 : cmR * dir * dxp * 1.2 * (0.7 + 0.3 * gr) * (off ? 1.7 : 1)) - (dxp * sp * cur * 0.25 / (gr * apoyoPeralte)) - efectoGravedadCurva + s.v * Math.sin(s.hd) * dt / 2000 + (lock ? s.spinD * 0.45 * sp * dt : 0);
  s.px = Math.max(-2.2, Math.min(2.2, s.px));

  // Verificar si el auto se sale del puente elevado (altura > 1100 y fuera de los bordes de la calzada)
  const curIdx = Math.floor(s.pos / segL) % N;
  const curH = HY[curIdx] || 0;
  let onBridgeSeg = false;
  if (G.XO && TRACKS[G.track].bridge && curH > 220) {
    const dHi = ((curIdx - G.XO.hi) % N + N) % N;
    const distHi = dHi > N / 2 ? dHi - N : dHi;
    if (Math.abs(distHi) <= 170) onBridgeSeg = true;
  }
  if (onBridgeSeg && Math.abs(s.px) > 1.18) {
    const side = s.px < 0 ? 'left' : 'right';
    if (!s.brokenRails) s.brokenRails = {};
    for (let offset = -5; offset <= 7; offset++) {
      const segIdx = ((curIdx + offset) % N + N) % N;
      if (!s.brokenRails[segIdx]) s.brokenRails[segIdx] = {};
      s.brokenRails[segIdx][side] = true;
    }
    snd.crash();
    spark(38);
    s.hp -= 12 * (1 - 0.1 * U.arm);
    s.fallT = 1.35;
    s.fallVy = 0;
    s.fallZ = curH;
    s.fallHit = false;
    s.ban = { t: 2.2, txt: '¡CAÍDA DEL PUENTE!', c: '#ff3b30' };
    snd.warn();
    return;
  }

  s.rot += (Math.max(-0.22, Math.min(0.22, dir * 0.12 + cmR * cur * 0.022 * sp + s.sv * 0.12)) - s.rot) * Math.min(1, dt * 8);

  s.ov = Math.abs(cur) * sp * sp / gr + Math.abs(s.sv) * 2.5;
  const ell = s.ov * 0.18 + Math.abs(Math.sin(s.hd)) * 0.8 + (brk ? 0.9 * sp : 0) + (acc ? 0.08 : 0);
  const tss = (s.rain ? 20 : 32) + 26 + 66 * Math.min(1.5, ell + 0.32 * sp) - 22 * s.wet + (tire.n === 'LLUVIA' && !s.rain ? 18 : 0);
  s.tmp += (tss - s.tmp) * Math.min(1, dt * 0.25);
  s.spCD = Math.max(0, s.spCD - dt);

  if (lock) {
    s.spinT -= dt;
    const u = 1 - Math.max(0, s.spinT) / 1.7;
    s.spA = s.spinD * 6.2832 * s.spinN * (1 - Math.pow(1 - u, 2));
  } else {
    s.spA = 0;
    if (s.ov > 4.6 && s.v > MAX * 0.35 && s.spCD <= 0 && Math.abs(s.hd) < 0.5) s.ovT += dt;
    else s.ovT = Math.max(0, s.ovT - dt * 1.5);
    if (s.ovT > 0.7) startSpin(cur >= 0 ? 1 : -1);
  }

  const d = (s.rain && tire.n !== 'LLUVIA') ? 1 - tire.wgr : 0;
  if (d > 0 && sp > 0.3 && !s.inPit && (s.ov > 1.5 || (brk && sp > 0.5) || Math.abs(dir) > 0)) {
    s.skT -= dt * (1 + Math.abs(cur) * 0.35 + (brk ? 1 : 0));
    if (s.skT <= 0) {
      s.skT = 1 + Math.random() * 1.6;
      s.sv += (Math.random() < 0.5 ? -1 : 1) * (0.25 + d * 0.8) * (0.6 + Math.random() * 0.6);
    }
  }
  s.px += s.sv * dt;
  s.px = Math.max(-2.2, Math.min(2.2, s.px));
  s.sv *= Math.max(0, 1 - 3 * dt);
  if (Math.abs(s.sv) > 0.12) s.v *= 1 - 0.25 * dt;

  if (s.inPit && zi > PIT_LEN - 35) s.px += (0.9 - s.px) * Math.min(1, dt * 4);
  if (salidaActiva && salidaActiva.offSal >= 18 && s.px > 1.12) {
    s.pos = ((PIT_IN + 138) % N) * segL;
    s.px = 1.45;
    s.inPit = true;
    s.pitDone = true;
    s.v = 0;
    G.menu = true;
    G.pitMode = true;
    snd.pit();
    G.sel = TIRES.indexOf(tire);
    radio('Entraste al box: cambia gomas o retira el auto');
    return;
  }
  if (s.inPit && !s.pitDone && zi >= 138 && zi <= 142 && !s.q) {
    s.pitDone = true;
    s.v = 0;
    G.menu = true;
    G.pitMode = true;
    snd.pit();
    G.sel = TIRES.indexOf(tire);
  }

  G.bg -= ANG[Math.floor(s.pos / segL) % N] * (s.v * Math.cos(s.hd) * dt / segL) * 305.58;
  if (Math.abs(s.v) > 300) {
    const gi = Math.floor(s.pos / segL) % N;
    const slope = Math.max(-0.12, Math.min(0.12, (HY[(gi + 1) % N] - HY[gi]) / segL));
    s.v -= slope * (Math.cos(s.hd) >= 0 ? 1 : -1) * MAX * 0.95 * dt;
  }

  s.pos += s.v * Math.cos(s.hd) * dt;
  if (s.v * Math.cos(s.hd) < 0 && s.pos < segL * 1.5) {
    s.pos = segL * 1.5;
    s.v = 0;
  }
  s.tt += dt;
  s.lapT += dt;
  s.score += s.v * dt / 1000;
  s.hit = Math.max(0, s.hit - dt);
  s.flash = Math.max(0, s.flash - dt);

  if (s.pos >= L) {
    if (s.q) {
      qualiDone();
      return;
    }
    s.pos -= L;
    s.lap++;
    s.laps.push(s.lapT);
    snd.lap();
    s.items.forEach(i => i.got = false);
    if (G.best === null || s.lapT < G.best) {
      G.best = s.lapT;
      s.flash = 2.5;
      try { localStorage.setItem('f1b' + G.track, G.best); } catch (e) {}
    }
    s.lapT = 0;
  }

  const tp = (s.lap - 1) * L + s.pos;
  let ahead = 0, sl = false;
  for (const o of s.cars) {
    rstep(o, tp, dt);
    if (o.bx !== undefined && !(o.pitT > 0)) {
      const wx = o.bx + Math.sin(o.t / 5000 + o.ph) * 0.32 + (o.av || 0), dd = tp - o.t;
      let tgt = 0;
      if (dd > 0 && dd < 18 * segL && Math.abs(wx - s.px) < 0.55 && s.camR > 0) {
        tgt = (wx >= s.px ? 1 : -1) * 0.7;
        if (dd < 6 * segL && Math.abs(o.x - s.px) < 0.3) o.cv = Math.min(o.cv, Math.max(0, s.v) * 1.03);
      }
      o.av = (o.av || 0) + (tgt - (o.av || 0)) * Math.min(1, dt * 3);
      o.x = Math.max(-0.92, Math.min(0.92, o.bx + Math.sin(o.t / 5000 + o.ph) * 0.32 + o.av));
    }
    const diff = o.t - tp, pd0 = o.pd;
    if (o.pd !== undefined && !s.q && !s.sc) {
      if (o.pd > 0 && diff <= 0 && diff > -6 * segL) pop('Pasaste a ' + NAMES[s.cars.indexOf(o)] + '!', '#9f9');
      else if (o.pd <= 0 && diff > 0 && diff < 6 * segL) pop(NAMES[s.cars.indexOf(o)] + ' te pasa', '#f99');
    }
    o.pd = diff;
    if (diff > 0) {
      ahead++;
      const dz = diff % L;
      if (dz > segL * 1.6 && dz < segL * 14 && Math.abs(o.x - s.px) < 0.3) sl = true;
      if (dz < segL * 1.6 && Math.abs(o.x - s.px) < 0.28 && s.hit <= 0) {
        if (pd0 !== undefined && pd0 <= segL * 0.3) {
          crashRear(o);
        } else {
          s.hit = 1;
          snd.crash();
          spark(24);
          const sv0 = s.v;
          o.cv *= 0.6;
          o.slow = 1.5;
          s.hp -= (6 + 22 * s.v / MAX) * (1 - 0.1 * U.arm);
          danarRival(o, 12 + 28 * Math.abs(s.v) / MAX);
          s.v = Math.min(s.v, o.v * 0.5);
          s.px += (s.px >= o.x ? 1 : -1) * 0.35;
          if (sv0 > MAX * 0.65 && sv0 > o.v * 1.7 && Math.random() < 0.45 && !lock) {
            startSpin(s.px >= o.x ? 1 : -1);
            s.v = Math.min(s.v, sv0 * 0.6);
          }
        }
      }
    } else if (Math.cos(s.hd) < 0 && diff > -segL * 1.6 && Math.abs(o.x - s.px) < 0.28 && s.hit <= 0 && !o.out && Math.abs(s.v) > 200) {
      crashHead(o);
    }
  }
  s.place = ahead + 1;
  s.slip = sl;

  if (s.chg && !s.q && s.tt > s.chgT) {
    s.rain = !s.rain;
    if (s.rain && !s.rainDone) {
      s.rainDone = true;
      s.chgT = s.tt + 30 + Math.random() * 25;
    } else {
      s.chg = false;
    }
    snd.warn();
    radio(s.rain ? 'Llueve: pon neumáticos lluvia' : 'Para de llover: usa slicks');
    s.ban = { t: 4, txt: s.rain ? '¡EMPIEZA A LLOVER!' : '¡PARA LA LLUVIA!', c: s.rain ? '#7fc0ff' : '#ffd400' };
  }
  s.wet += ((s.rain ? 1 : 0) - s.wet) * Math.min(1, dt * 0.4);
  if (s.ban.t > 0) s.ban.t -= dt;

  const idx = Math.floor(s.pos / segL) % N, inZ = DRSZ.some(z => idx >= z[0] && idx <= z[1]);
  let near = false;
  if (!s.q && s.cars.length) {
    const lim = Math.max(Math.abs(s.v), MAX * 0.35);
    for (const o of s.cars) {
      const df = o.t - tp;
      if (df > 0 && df < lim) { near = true; break; }
    }
  }
  const ok = !s.q && s.lap >= 2 && s.camR > 0 && inZ && !s.rain && !(s.sc > 0) && Math.abs(s.hd) < 0.3 && s.cd <= 0 && !(s.spinT > 0);
  if (!ok || brk) s.drs = false;
  s.drsAv = ok && near;
  if (s.drsReq) {
    s.drsReq = false;
    if (s.drsAv && !s.drs) {
      s.drs = true;
      snd.beep(1000, 0.08, 'square', 0.1);
    }
  }
  if (s.drsAv && !s.drsMsg) {
    s.drsMsg = 1;
    radio('DRS disponible: pulsa E');
  }
  if (!inZ) s.drsMsg = 0;

  s.sprk.forEach(p => {
    p.t -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.c === 2 ? 260 : p.c ? -20 : 500) * dt;
  });
  s.sprk = s.sprk.filter(p => p.t > 0);
  if (Math.abs(s.px) > 1 && Math.abs(s.v) > MAX * 0.2 && Math.random() < 0.7) spark(2, 1);
  if (s.wet > 0.3 && Math.abs(s.v) > MAX * 0.25) spray(Math.abs(s.v) > MAX * 0.7 ? 3 : 1);
  if (Math.abs(Math.sin(s.hd)) > 0.25 && Math.abs(s.v) > MAX * 0.2) smoke(2);
  if (s.wet > 0.7) {
    s.ltT = (s.ltT === undefined ? 8 + Math.random() * 20 : s.ltT) - dt;
    if (s.ltT <= 0) {
      s.ltT = 15 + Math.random() * 30;
      s.fl = 1;
      setTimeout(() => snd.noise(1.4, 0.4, 180), 500 + Math.random() * 700);
    }
  }
  s.fl = Math.max(0, (s.fl || 0) - dt * 3);

  if (s.rad.t > 0) s.rad.t -= dt;
  if (!s.q) {
    const rf = s.rf;
    if (s.wear > 0.7 && !rf.w) { rf.w = 1; radio('Neumáticos al 70%: ¿boxes?'); }
    if (s.hp < maxHp() * 0.4 && !rf.h) { rf.h = 1; radio('Daños altos: boxes repara'); }
    if (s.lap === LAPS && !rf.l) { rf.l = 1; radio('¡Última vuelta! ¡A fondo!'); }
    if (s.tt > 8 && s.tt < 30 && !rf.f && (s.chg ? s.r2 < 0.8 : s.r2 < 0.2)) { rf.f = 1; radio(s.rain ? 'Podría parar la lluvia' : 'Pronostican lluvia pronto'); }
    if (s.nit >= 99 && !rf.n && s.tt > 5) { rf.n = 1; radio('Nitro al máximo'); }
    if (!rf.t1 && s.tmp > tire.tw[1] + 8 && s.tt > 10) { rf.t1 = 1; radio('Neumáticos sobrecalentados'); }
    if (!rf.t2 && s.tmp < tire.tw[0] - 12 && s.tt > 25) { rf.t2 = 1; radio('Neumáticos fríos: caldea'); }
    if ((s.wr || 0) > 2.4) s.wrHi = (s.wrHi || 0) + dt;
    else s.wrHi = 0;
    if (s.wrHi > 4 && !rf.cw) { rf.cw = 1; radio('Cuida los neumáticos: suaviza'); }
  }

  if (!s.q && s.scPlan && !s.scDone && s.tt > s.scAt) {
    s.scDone = true;
    const w = Math.floor(Math.random() * s.cars.length), vo = s.cars[w];
    vo.out = true;
    vo.t = -1e9;
    s.sc = 30 + Math.random() * 6;
    s.rf.scf = 0;
    s.scAge = 0;
    s.scSide = Math.random() < 0.5 ? -1 : 1;
    s.scSeen = false;
    s.scA = 0;
    s.scX = 2.4;
    s.ban = { t: 5, txt: '¡SAFETY CAR!', sub: 'Accidente: ' + NAMES[w] + ' · límite 150 km/h', c: '#ffd400' };
    snd.warn();
  }
  if (s.sc > 0) {
    s.sc -= dt;
    s.scAge += dt;
    const ld = Math.max(tp, ...s.cars.map(o => o.t)), ap = Math.min(1, Math.max(0, (s.scAge - 4) / 1.6)), ex = Math.min(1, Math.max(0, s.sc / 2)), jn = Math.min(1, Math.max(0, (s.scAge - 4) / 2.5));
    s.scA = ap * ex;
    s.scX = s.scSide * 2.4 * ((1 - jn) + (1 - ex));
    if (s.scAge >= 4) {
      if (!s.scSeen) {
        s.scSeen = true;
        s.scT = ld + 30 * segL;
        radio('Safety car en pista');
      } else {
        s.scT += MAX * 0.4 * dt;
      }
      const al = s.cars.filter(o => !o.out && o.t > tp).sort((a, b) => b.t - a.t);
      const bh = s.cars.filter(o => !o.out && o.t <= tp).sort((a, b) => b.t - a.t);
      al.forEach((o, i) => o.tg = s.scT - (6 + 2.6 * i) * segL);
      bh.forEach((o, i) => o.tg = tp - (5 + 2.6 * i) * segL);
      if ((s.scT - tp) / segL > 45 && !s.rf.scf) {
        s.rf.scf = 1;
        radio('Acércate al safety car');
      }
    }
    if (s.sc <= 0) {
      s.sc = 0;
      s.cars.forEach(o => o.tg = undefined);
      s.ban = { t: 3.5, txt: 'BANDERA VERDE', sub: '¡A correr!', c: '#3ddc5a' };
      snd.go();
    }
  }

  for (const it of s.items) {
    if (it.got) continue;
    const dz = (((it.z - s.pos) * (Math.cos(s.hd) >= 0 ? 1 : -1)) % L + L) % L;
    if (dz < segL * 4 && Math.abs(it.x - s.px) < 0.3) {
      it.got = true;
      if (it.t === 0) {
        G.cr += 25;
        saveG();
        pop('+25 cr', '#ffd400');
        snd.coin();
      } else if (it.t === 1) {
        s.hp = Math.min(maxHp(), s.hp + 20);
        pop('+20 vida', '#3ddc5a');
        snd.fix();
      } else {
        s.nit = Math.min(100, s.nit + 50);
        pop('+50 nitro', '#2fd0ff');
        snd.nitro();
      }
    }
  }

  if (s.pop.t > 0) s.pop.t -= dt;
  if (s.hp <= 0) {
    s.hp = 0;
    s.over = true;
    s.dnf = true;
    s.pay = 40;
    G.cr += 40;
    saveG();
    endRace(tp, true);
    snd.crash();
  }
  if (s.lap > LAPS) {
    s.lap = LAPS;
    s.over = true;
    s.pay = [600, 450, 350][s.place - 1] || (s.place <= 10 ? 200 : 100);
    G.cr += s.pay;
    saveG();
    endRace(tp, false);
    snd.fin();
    if (s.place <= 3 && G.track + 1 === G.nUn && G.nUn < TRACKS.length) {
      G.nUn++;
      s.newUnlock = true;
      if (!G.ch) {
        G.forceT = G.nUn - 1;
        try { localStorage.setItem('f1force', G.forceT); } catch (e) {}
      }
      try { localStorage.setItem('f1n', G.nUn); } catch (e) {}
    }
  }
}
