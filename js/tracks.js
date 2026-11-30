import { segL, PIT_LEN, G, TIRES, maxHp } from './state.js';

const OLDTR = [
  { n: 'Clásico', len: 2200, rv: 1, cp: [[12, 12], [45, 10], [78, 11], [93, 22], [88, 36], [70, 40], [60, 34], [48, 40], [52, 54], [66, 62], [80, 58], [88, 70], [70, 84], [40, 82], [22, 72], [30, 58], [14, 48], [6, 30]] },
  { n: 'Rayo del Desierto', len: 2900, rv: 1.07, rb: ['#ffb000', '#111'], mt: ['#c98a4b', '#8a4f3a', '#1a1210'], g: [['#d9b66a', '#cfa95b', '#e0c077'], ['#b5763a', '#a96a33', '#c1823f'], ['#4a3a24', '#43341f', '#52412a']], cp: [[30, 8], [55, 8], [80, 8], [93, 14], [97, 28], [88, 38], [72, 36], [64, 46], [70, 58], [86, 62], [94, 74], [82, 84], [55, 84], [30, 84], [12, 80], [6, 66], [16, 54], [28, 52], [34, 42], [22, 34], [10, 26], [12, 14]] }
];

export const TRACKS = [
  { n: 'Clásico', len: 2750, rv: 1, mx: 5.5, sc: 0, cp: OLDTR[0].cp, r: ['#4a4a4a', '#525252'], rb: ['#e10600', '#fff'], g: ['#1f9d3a', '#1b8c34', '#22a33f'], mt: '#5a6b8a' },
  { n: 'Rayo del desierto', len: 3600, rv: 1.05, mx: 5.5, sc: 1, cp: OLDTR[1].cp, r: ['#6a6050', '#736958'], rb: ['#ffb000', '#111'], g: ['#d9b66a', '#cfa95b', '#e0c077'], mt: '#c98a4b' },
  { n: 'Gran recta', len: 3250, rv: 1.08, mx: 2.4, sc: 2, cp: [[30, 10], [55, 10], [80, 10], [94, 18], [96, 34], [86, 46], [68, 52], [50, 56], [34, 62], [18, 60], [6, 48], [6, 28], [14, 16]], r: ['#8a8a92', '#93939b'], rb: ['#2f6bff', '#fff'], g: ['#4fae4a', '#46a043', '#58b852'], mt: '#7fa1a8' },
  { n: 'Callejón urbano', len: 2500, rv: 1.12, mx: 6.3, sc: 3, cp: [[45, 12], [70, 12], [86, 12], [92, 24], [80, 30], [66, 30], [60, 40], [72, 48], [88, 52], [92, 66], [78, 74], [56, 74], [44, 64], [30, 70], [14, 66], [8, 50], [18, 40], [10, 28], [10, 16], [20, 12]], r: ['#26262b', '#303036'], rb: ['#ffd400', '#e10600'], g: ['#74747c', '#6a6a72', '#7e7e86'], mt: '#3e4658' },
  { n: 'Nevado', len: 4000, rv: 1.16, mx: 4.4, sc: 4, cp: [[36, 12], [52, 9], [72, 14], [90, 28], [94, 46], [80, 58], [62, 52], [48, 60], [52, 76], [40, 88], [20, 84], [8, 70], [6, 52], [14, 36], [22, 20]], r: ['#3b4350', '#434c5a'], rb: ['#e10600', '#111'], g: ['#eef4fa', '#e2ebf5', '#f7fbff'], mt: '#8fa3bd' },
  { n: 'Bahía del Sol', len: 3400, rv: 1.18, mx: 4.2, sc: 5, cp: [[40, 18], [62, 16], [84, 24], [94, 40], [88, 56], [70, 62], [58, 72], [64, 86], [48, 92], [28, 86], [18, 72], [10, 50], [20, 30]], r: ['#6d6d74', '#76767d'], rb: ['#00a8e8', '#fff'], g: ['#3fb08a', '#37a380', '#46bd94'], mt: '#d9c99a' },
  { n: 'Bosque otoñal', len: 3100, rv: 1.22, mx: 5.2, sc: 6, cp: [[35, 10], [58, 16], [72, 28], [66, 42], [84, 50], [92, 66], [76, 80], [56, 74], [44, 60], [28, 68], [14, 56], [22, 40], [8, 32], [15, 20]], r: ['#3d352d', '#463d34'], rb: ['#e8a200', '#fff'], g: ['#b8691c', '#a85c17', '#c9791f'], mt: '#5a3414' },
  { n: 'Volcán', len: 4250, rv: 1.27, mx: 6.4, sc: 7, cp: [[48, 10], [76, 12], [90, 22], [82, 34], [62, 30], [50, 42], [66, 52], [86, 56], [94, 70], [78, 82], [58, 76], [42, 86], [22, 80], [10, 66], [24, 56], [12, 44], [8, 28], [20, 10]], r: ['#26232a', '#2f2b33'], rb: ['#ff6a00', '#111'], g: ['#4a3535', '#3f2c2c', '#573e3e'], mt: '#7a2a1a' },
  { n: 'Parque Real', insp: 'Monza', len: 4200, rv: 1.30, mx: 4.2, sc: 0, cp: [[18, 58], [40, 58], [62, 58], [80, 58], [86, 55], [80, 51], [88, 48], [94, 40], [96, 28], [88, 18], [76, 14], [66, 18], [58, 24], [50, 24], [42, 16], [30, 12], [18, 16], [10, 28], [8, 44]], r: ['#55555c', '#5e5e66'], rb: ['#e10600', '#fff'], g: ['#2f8f3a', '#2a8234', '#37a043'], mt: '#4d6d58' },
  { n: 'Puerto Principado', insp: 'Mónaco', len: 2300, rv: 1.33, mx: 6.8, sc: 3, cp: [[14, 50], [26, 56], [42, 58], [56, 54], [66, 58], [80, 56], [88, 46], [84, 36], [72, 30], [62, 34], [56, 26], [44, 22], [34, 28], [22, 24], [12, 32], [8, 42]], r: ['#2b2b30', '#34343a'], rb: ['#e10600', '#fff'], g: ['#7e8a96', '#74808c', '#8894a0'], mt: '#3a4658' },
  { n: 'Colinas doradas', insp: 'Suzuka', len: 3600, rv: 1.36, mx: 3.6, sc: 6, bridge: 6000, cp: [[43.8, 44.6], [49.0, 39.1], [54.1, 33.6], [59.3, 28.1], [65.5, 23.4], [71.7, 22.0], [77.9, 23.1], [83.2, 26.6], [86.8, 31.8], [88.0, 38.0], [86.8, 44.2], [83.2, 49.4], [77.9, 52.9], [71.7, 54.0], [65.5, 52.6], [59.3, 47.9], [54.1, 42.4], [49.0, 36.9], [43.8, 31.4], [34.5, 23.4], [28.3, 22.0], [22.1, 23.1], [16.8, 26.6], [13.2, 31.8], [12.0, 38.0], [13.2, 44.2], [16.8, 49.4], [22.1, 52.9], [28.3, 54.0], [34.5, 52.6]], r: ['#4a4540', '#524d47'], rb: ['#e8a200', '#111'], g: ['#a8721e', '#9a6619', '#b67f24'], mt: '#5a3414' },
  { n: 'Bosque de arden', insp: 'Spa', len: 4600, rv: 1.39, mx: 5.0, sc: 0, el: u => 4200 * Math.sin(2 * Math.PI * u) + 1800 * Math.sin(6 * Math.PI * u + 1), cp: [[20, 56], [44, 60], [68, 58], [84, 50], [90, 38], [80, 30], [68, 34], [60, 26], [66, 14], [52, 8], [36, 12], [28, 22], [14, 26], [8, 40]], r: ['#40454b', '#494e55'], rb: ['#e10600', '#fff'], g: ['#1c5a2c', '#184f26', '#216a33'], mt: '#2b4a3a' },
  { n: 'Gran ciudad', insp: 'Buenos Aires', len: 3300, rv: 1.42, mx: 4.8, sc: 2, cp: [[16, 60], [40, 62], [64, 60], [84, 56], [92, 46], [88, 34], [74, 30], [64, 36], [54, 30], [60, 20], [48, 12], [32, 16], [26, 26], [14, 30], [8, 44]], r: ['#505057', '#5a5a62'], rb: ['#00a8e8', '#fff'], g: ['#4fae4a', '#46a043', '#58b852'], mt: '#6b7f8e' },
  { n: 'Desierto de Sakhir', insp: 'Bahréin', len: 3900, rv: 1.45, mx: 5.8, sc: 1, cp: [[16, 66], [44, 66], [72, 66], [86, 62], [78, 52], [62, 52], [72, 42], [88, 38], [92, 26], [76, 18], [56, 22], [48, 34], [36, 30], [42, 16], [24, 12], [10, 22], [10, 46]], r: ['#46423d', '#504b45'], rb: ['#e10600', '#fff'], g: ['#d4ae66', '#c8a159', '#deb872'], mt: '#9e6838' },
  { n: 'Dunas del norte', insp: 'Zandvoort', len: 3450, rv: 1.48, mx: 5.6, sc: 5, el: u => 2800 * Math.sin(4 * Math.PI * u) + 1400 * Math.cos(6 * Math.PI * u), cp: [[18, 62], [46, 64], [72, 62], [88, 52], [82, 40], [66, 44], [58, 36], [74, 26], [86, 16], [68, 10], [50, 16], [44, 28], [32, 26], [24, 16], [12, 24], [10, 44]], r: ['#3d424a', '#464b54'], rb: ['#ff6a00', '#fff'], g: ['#c2b280', '#b5a472', '#cfc08e'], mt: '#7e8c99' }
];

export const MX = [];
export const MY = [];
export const segs = [];
export const ANG = [];
export const DEC = [];
export const DRSZ = [];
export const HY = [];

try {
  G.nUn = Math.max(1, Math.min(TRACKS.length, +localStorage.getItem('f1n') || (localStorage.getItem('f1u') === '1' ? 2 : 1)));
  const f0 = localStorage.getItem('f1force');
  if (f0 !== null && +f0 < G.nUn) G.forceT = +f0;
} catch (e) {}

export function build(CP, len, mx, ti) {
  G.N = len;
  G.L = G.N * segL;
  G.PIT_IN = G.N - 140;
  const N = G.N;
  MX.length = 0;
  MY.length = 0;
  segs.length = 0;
  ANG.length = 0;
  const S = [], n = CP.length;
  for (let i = 0; i < n; i++) {
    const p0 = CP[(i - 1 + n) % n], p1 = CP[i], p2 = CP[(i + 1) % n], p3 = CP[(i + 2) % n];
    for (let j = 0; j < 60; j++) {
      const t = j / 60;
      S.push([0, 1].map(a => 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t * t * t)));
    }
  }
  S.push(S[0]);
  const cum = [0];
  for (let i = 1; i < S.length; i++) cum.push(cum[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const tot = cum[cum.length - 1];
  G.MS = tot / N;
  let k = 0;
  for (let i = 0; i < N; i++) {
    const u = tot * i / N;
    while (cum[k + 1] < u) k++;
    const f = (u - cum[k]) / (cum[k + 1] - cum[k] || 1);
    MX.push(S[k][0] + (S[k + 1][0] - S[k][0]) * f);
    MY.push(S[k][1] + (S[k + 1][1] - S[k][1]) * f);
  }
  const h = [];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    h.push(Math.atan2(MY[j] - MY[i], MX[j] - MX[i]));
  }
  const dh = h.map((v, i) => {
    let d = v - h[(i - 1 + N) % N];
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d;
  });
  const sm = dh.map((_, i) => {
    let a = 0;
    for (let j = -20; j <= 20; j++) a += dh[(i + j + N) % N];
    return a / 41;
  });
  const Gf = mx / Math.max(...sm.map(Math.abs));
  sm.forEach(v => {
    segs.push(v * Gf);
    ANG.push(v);
  });

  HY.length = 0;
  G.XO = null;
  for (let i = 0; i < N; i++) HY.push(0);

  const T0 = TRACKS[ti];
  if (T0 && T0.el) {
    for (let i = 0; i < N; i++) HY[i] = T0.el(i / N);
  }
  if (T0 && T0.bridge) {
    let found = null;
    const st = 4, ccw = (ax, ay, bx, by, cx, cy) => (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
    for (let i = 0; i < N && !found; i += st) {
      const a = i, b = (i + st) % N;
      for (let j = i + 250; j < N - 250; j += st) {
        const c = j, d = (j + st) % N;
        if (ccw(MX[a], MY[a], MX[c], MY[c], MX[d], MY[d]) !== ccw(MX[b], MY[b], MX[c], MY[c], MX[d], MY[d]) &&
            ccw(MX[a], MY[a], MX[b], MY[b], MX[c], MY[c]) !== ccw(MX[a], MY[a], MX[b], MY[b], MX[d], MY[d])) {
          found = [i + 2, j + 2];
          break;
        }
      }
    }
    if (found) {
      G.XO = { lo: found[0], hi: found[1] };
      for (let i = 0; i < N; i++) {
        let dd = Math.abs(i - G.XO.hi);
        dd = Math.min(dd, N - dd);
        const t = Math.max(0, Math.min(1, (dd - 160) / 720));
        HY[i] = T0.bridge * (1 - t * t * (3 - 2 * t));
      }
    }
  }

  DRSZ.length = 0;
  const th = 0.1 * mx + 0.05, runs = [];
  let a0 = -1;
  for (let i = 0; i <= N; i++) {
    const lo = i < N && Math.abs(segs[i]) < th;
    if (lo && a0 < 0) a0 = i;
    if (!lo && a0 >= 0) {
      if (i - a0 >= 70) runs.push([a0 + 8, i - 8]);
      a0 = -1;
    }
  }
  runs.sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]));
  runs.slice(0, 2).forEach(r => DRSZ.push(r));

  DEC.length = 0;
  for (let i = 0; i < N; i++) {
    const a = [];
    if (i % 5 === 0 && HY[i] < 1200) {
      const h = ((i * 2654435761) >>> 0) / 4294967296, h2 = ((i * 40503 + 7) >>> 0) % 1000 / 1000;
      a.push({ x: (i % 10 === 0 ? -1 : 1) * (1.45 + h * 0.9), t: Math.floor(h2 * 3) });
      if (h2 > 0.55) a.push({ x: (i % 10 === 0 ? 1 : -1) * (1.6 + h * 0.8), t: Math.floor(h * 3) });
    }
    if ((i < 50 || i >= N - 30) && i % 4 === 0) a.push({ x: 2.05, t: 9 }, { x: -2.05, t: 9 });
    const zz = ((i - G.PIT_IN) % N + N) % N;
    DEC.push((zz < PIT_LEN + 12 || zz > N - 16) ? a.filter(d => d.x < 0) : a);
  }
}

export const MW = 112;
export const MH = 96;
export const mc = document.createElement('canvas');
mc.width = MW;
mc.height = MH;
let minX, maxX, minY, maxY, ms, ox, oy;

export const mp = i => {
  i = (i % G.N + G.N) % G.N;
  return [ox + (MX[i] - minX) * ms, oy + (MY[i] - minY) * ms];
};

export function drawMini() {
  const N = G.N;
  minX = Math.min(...MX);
  maxX = Math.max(...MX);
  minY = Math.min(...MY);
  maxY = Math.max(...MY);
  ms = Math.min((MW - 12) / (maxX - minX), (MH - 12) / (maxY - minY));
  ox = (MW - (maxX - minX) * ms) / 2;
  oy = (MH - (maxY - minY) * ms) / 2;
  const m = mc.getContext('2d');
  m.clearRect(0, 0, MW, MH);
  m.lineCap = 'round';
  m.lineJoin = 'round';
  m.beginPath();
  for (let i = 0; i <= N; i += 4) {
    const [a, b] = mp(i);
    i ? m.lineTo(a, b) : m.moveTo(a, b);
  }
  m.lineWidth = 7;
  m.strokeStyle = '#000';
  m.stroke();
  for (let i = 0; i < N; i += 4) {
    const v = Math.abs(segs[i]), [a, b] = mp(i), [a2, b2] = mp(i + 4);
    m.beginPath();
    m.moveTo(a, b);
    m.lineTo(a2, b2);
    m.lineWidth = 4;
    m.strokeStyle = v < 1 ? '#3ddc5a' : v < 2.8 ? '#ffe14a' : v < 4.2 ? '#ff9a1f' : '#ff3b30';
    m.stroke();
  }
  if (G.XO) {
    const [bx, by] = mp(G.XO.hi);
    m.strokeStyle = '#ffd400';
    m.lineWidth = 2;
    m.strokeRect(bx - 4, by - 4, 8, 8);
  }
  const [a, b] = mp(0), [a2, b2] = mp(3), ang = Math.atan2(b2 - b, a2 - a) + Math.PI / 2;
  m.strokeStyle = '#fff';
  m.lineWidth = 2;
  m.beginPath();
  m.moveTo(a - Math.cos(ang) * 4, b - Math.sin(ang) * 4);
  m.lineTo(a + Math.cos(ang) * 4, b + Math.sin(ang) * 4);
  m.stroke();
  m.strokeStyle = '#00ff88';
  m.lineWidth = 1.3;
  DRSZ.forEach(z => {
    m.beginPath();
    for (let i = z[0]; i <= z[1]; i += 4) {
      const q = mp(i);
      i === z[0] ? m.moveTo(q[0], q[1]) : m.lineTo(q[0], q[1]);
    }
    m.stroke();
  });
}

export function loadBest(i) {
  try {
    const v = localStorage.getItem('f1b' + i);
    return v ? +v : null;
  } catch (e) {
    return null;
  }
}

export function setTrack(i) {
  G.bests[G.track] = G.best;
  G.track = i;
  G.best = G.bests[i] != null ? G.bests[i] : loadBest(i);
  build(TRACKS[i].cp, TRACKS[i].len, TRACKS[i].mx, i);
  drawMini();
}

export function toggleTrack(d) {
  if (G.nUn > 1 && !G.pitMode && !G.ch && G.forceT == null) {
    setTrack((G.track + (d || 1) + G.nUn) % G.nUn);
  }
}

export function pickTire(i) {
  const s = G.s;
  G.sel = i;
  G.tire = TIRES[i];
  if (G.pitMode) {
    G.pitMode = false;
    s.wear = 0;
    s.tmp = 55;
    s.pitT = 2.6;
    s.pm = 0;
    s.pitHit = false;
    s.pitJudged = false;
    s.pit = false;
    s.hp = Math.min(maxHp(), s.hp + 35);
  } else {
    s.hp = maxHp();
    G.forceT = null;
    try { localStorage.removeItem('f1force'); } catch (e) {}
    s.qCars = s.cars;
    s.cars = [];
    s.items = [];
    s.nit = 100;
    G.qAsk = true;
  }
  G.menu = false;
}

export const trackAt = (f, off) => {
  const N = G.N, i = Math.floor(f), u = f - i, a = ((i % N) + N) % N, b = (a + 1) % N;
  const t = Math.atan2(MY[b] - MY[a], MX[b] - MX[a]);
  return [MX[a] + (MX[b] - MX[a]) * u - Math.sin(t) * off * 10 * G.MS, MY[a] + (MY[b] - MY[a]) * u + Math.cos(t) * off * 10 * G.MS, t];
};

export const trkTang = pos => {
  const N = G.N, i = Math.floor(pos / segL) % N, j = (i + 1) % N;
  return Math.atan2(MY[j] - MY[i], MX[j] - MX[i]);
};