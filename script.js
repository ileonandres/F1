const c = document.getElementById('c');
const x = c.getContext('2d');
const W = 480;
const H = 300;
const HZ = H * .45;
const segL = 200;
const roadW = 2000;
const camH = 1200;
const camD = .84;
const DRAW = 320;
const MAX = 22000;
const TURBO = 29000;
const LAPS = 6;
const PIT_LEN = 200;
let N = 2200;
let L = N * segL;
let PIT_IN = N - 140;

/* ---- Circuito cerrado: spline Catmull-Rom sobre puntos de control ---- */
const OLDTR = [
  {
    n: 'Clásico',
    len: 2200,
    rv: 1,
    cp: [
      [12, 12], [45, 10], [78, 11], [93, 22], [88, 36], [70, 40], [60, 34], [48, 40], [52, 54],
      [66, 62], [80, 58], [88, 70], [70, 84], [40, 82], [22, 72], [30, 58], [14, 48], [6, 30],
    ]
  },
  {
    n: 'Rayo del Desierto',
    len: 2900,
    rv: 1.07,
    rb: ['#ffb000', '#111'],
    mt: ['#c98a4b', '#8a4f3a', '#1a1210'],
    g: [
      ['#d9b66a', '#cfa95b', '#e0c077'], ['#b5763a', '#a96a33', '#c1823f'],
      ['#4a3a24', '#43341f', '#52412a'],
    ],
    cp: [
      [30, 8], [55, 8], [80, 8], [93, 14], [97, 28], [88, 38], [72, 36], [64, 46], [70, 58],
      [86, 62], [94, 74], [82, 84], [55, 84], [30, 84], [12, 80], [6, 66], [16, 54], [28, 52],
      [34, 42], [22, 34], [10, 26], [12, 14],
    ]
  }
];
const TRACKS = [
  {
    n: 'Clásico',
    len: 2750,
    rv: 1,
    mx: 5.5,
    sc: 0,
    cp: OLDTR[0].cp,
    r: ['#4a4a4a', '#525252'],
    rb: ['#e10600', '#fff'],
    g: ['#1f9d3a', '#1b8c34', '#22a33f'],
    mt: '#5a6b8a'
  },
  {
    n: 'Rayo del desierto',
    len: 3600,
    rv: 1.05,
    mx: 5.5,
    sc: 1,
    cp: OLDTR[1].cp,
    r: ['#6a6050', '#736958'],
    rb: ['#ffb000', '#111'],
    g: ['#d9b66a', '#cfa95b', '#e0c077'],
    mt: '#c98a4b'
  },
  {
    n: 'Gran recta',
    len: 3250,
    rv: 1.08,
    mx: 2.4,
    sc: 2,
    cp: [
      [30, 10], [55, 10], [80, 10], [94, 18], [96, 34], [86, 46], [68, 52], [50, 56], [34, 62],
      [18, 60], [6, 48], [6, 28], [14, 16],
    ],
    r: ['#8a8a92', '#93939b'],
    rb: ['#2f6bff', '#fff'],
    g: ['#4fae4a', '#46a043', '#58b852'],
    mt: '#7fa1a8'
  },
  {
    n: 'Callejón urbano',
    len: 2500,
    rv: 1.12,
    mx: 6.3,
    sc: 3,
    cp: [
      [45, 12], [70, 12], [86, 12], [92, 24], [80, 30], [66, 30], [60, 40], [72, 48], [88, 52],
      [92, 66], [78, 74], [56, 74], [44, 64], [30, 70], [14, 66], [8, 50], [18, 40], [10, 28],
      [10, 16], [20, 12],
    ],
    r: ['#26262b', '#303036'],
    rb: ['#ffd400', '#e10600'],
    g: ['#74747c', '#6a6a72', '#7e7e86'],
    mt: '#3e4658'
  },
  {
    n: 'Nevado',
    len: 4000,
    rv: 1.16,
    mx: 4.4,
    sc: 4,
    cp: [
      [36, 12], [52, 9], [72, 14], [90, 28], [94, 46], [80, 58], [62, 52], [48, 60], [52, 76],
      [40, 88], [20, 84], [8, 70], [6, 52], [14, 36], [22, 20],
    ],
    r: ['#3b4350', '#434c5a'],
    rb: ['#e10600', '#111'],
    g: ['#eef4fa', '#e2ebf5', '#f7fbff'],
    mt: '#8fa3bd'
  },
  {
    n: 'Bahía del sol',
    len: 3400,
    rv: 1.18,
    mx: 4.2,
    sc: 5,
    cp: [
      [40, 18], [62, 16], [84, 24], [94, 40], [88, 56], [70, 62], [58, 72], [64, 86], [48, 92],
      [28, 86], [18, 72], [10, 50], [20, 30],
    ],
    r: ['#6d6d74', '#76767d'],
    rb: ['#00a8e8', '#fff'],
    g: ['#3fb08a', '#37a380', '#46bd94'],
    mt: '#d9c99a'
  },
  {
    n: 'Bosque otoñal',
    len: 3100,
    rv: 1.22,
    mx: 5.2,
    sc: 6,
    cp: [
      [35, 10], [58, 16], [72, 28], [66, 42], [84, 50], [92, 66], [76, 80], [56, 74], [44, 60],
      [28, 68], [14, 56], [22, 40], [8, 32], [15, 20],
    ],
    r: ['#3d352d', '#463d34'],
    rb: ['#e8a200', '#fff'],
    g: ['#b8691c', '#a85c17', '#c9791f'],
    mt: '#5a3414'
  },
  {
    n: 'Volcán',
    len: 4250,
    rv: 1.27,
    mx: 6.4,
    sc: 7,
    cp: [
      [48, 10], [76, 12], [90, 22], [82, 34], [62, 30], [50, 42], [66, 52], [86, 56], [94, 70],
      [78, 82], [58, 76], [42, 86], [22, 80], [10, 66], [24, 56], [12, 44], [8, 28], [20, 10],
    ],
    r: ['#26232a', '#2f2b33'],
    rb: ['#ff6a00', '#111'],
    g: ['#4a3535', '#3f2c2c', '#573e3e'],
    mt: '#7a2a1a'
  },
  {
    n: 'Parque real',
    insp: 'Monza',
    len: 4200,
    rv: 1.30,
    mx: 4.2,
    sc: 0,
    cp: [
      [18, 58], [40, 58], [62, 58], [80, 58], [86, 55], [80, 51], [88, 48], [94, 40], [96, 28],
      [88, 18], [76, 14], [66, 18], [58, 24], [50, 24], [42, 16], [30, 12], [18, 16], [10, 28],
      [8, 44],
    ],
    r: ['#55555c', '#5e5e66'],
    rb: ['#e10600', '#fff'],
    g: ['#2f8f3a', '#2a8234', '#37a043'],
    mt: '#4d6d58'
  },
  {
    n: 'Puerto principado',
    insp: 'M\u00f3naco',
    len: 2300,
    rv: 1.33,
    mx: 6.8,
    sc: 3,
    cp: [
      [14, 50], [26, 56], [42, 58], [56, 54], [66, 58], [80, 56], [88, 46], [84, 36], [72, 30],
      [62, 34], [56, 26], [44, 22], [34, 28], [22, 24], [12, 32], [8, 42],
    ],
    r: ['#2b2b30', '#34343a'],
    rb: ['#e10600', '#fff'],
    g: ['#7e8a96', '#74808c', '#8894a0'],
    mt: '#3a4658'
  },
  {
    n: 'Colinas doradas',
    insp: 'Suzuka',
    len: 3600,
    rv: 1.36,
    mx: 3.6,
    sc: 6,
    bridge: 6000,
    cp: [
      [43.8, 44.6], [49.0, 39.1], [54.1, 33.6], [59.3, 28.1], [65.5, 23.4], [71.7, 22.0],
      [77.9, 23.1], [83.2, 26.6], [86.8, 31.8], [88.0, 38.0], [86.8, 44.2], [83.2, 49.4],
      [77.9, 52.9], [71.7, 54.0], [65.5, 52.6], [59.3, 47.9], [54.1, 42.4], [49.0, 36.9],
      [43.8, 31.4], [34.5, 23.4], [28.3, 22.0], [22.1, 23.1], [16.8, 26.6], [13.2, 31.8],
      [12.0, 38.0], [13.2, 44.2], [16.8, 49.4], [22.1, 52.9], [28.3, 54.0], [34.5, 52.6],
    ],
    r: ['#4a4540', '#524d47'],
    rb: ['#e8a200', '#111'],
    g: ['#a8721e', '#9a6619', '#b67f24'],
    mt: '#5a3414'
  },
  {
    n: 'Bosque de arden',
    insp: 'Spa',
    len: 4600,
    rv: 1.39,
    mx: 5.0,
    sc: 0,
    el: u => 4200 * Math.sin(2 * Math.PI * u) + 1800 * Math.sin(6 * Math.PI * u + 1),
    cp: [
      [20, 56], [44, 60], [68, 58], [84, 50], [90, 38], [80, 30], [68, 34], [60, 26], [66, 14],
      [52, 8], [36, 12], [28, 22], [14, 26], [8, 40],
    ],
    r: ['#40454b', '#494e55'],
    rb: ['#e10600', '#fff'],
    g: ['#1c5a2c', '#184f26', '#216a33'],
    mt: '#2b4a3a'
  },
  {
    n: 'Gran ciudad',
    insp: 'Buenos Aires',
    len: 3300,
    rv: 1.42,
    mx: 4.8,
    sc: 2,
    cp: [
      [16, 60], [40, 62], [64, 60], [84, 56], [92, 46], [88, 34], [74, 30], [64, 36], [54, 30],
      [60, 20], [48, 12], [32, 16], [26, 26], [14, 30], [8, 44],
    ],
    r: ['#505057', '#5a5a62'],
    rb: ['#00a8e8', '#fff'],
    g: ['#4fae4a', '#46a043', '#58b852'],
    mt: '#6b7f8e'
  }
];
const MX = [];
const MY = [];
const segs = [];
const ANG = [];
const DEC = [];
const DRSZ = [];
let MS = 1;
let XO = null;
const HY = [];

function build(CP, len, mx, ti) {
  N = len;
  L = N * segL;
  PIT_IN = N - 140;
  MX.length = 0;
  MY.length = 0;
  segs.length = 0;
  ANG.length = 0;
  const S = [];
  const n = CP.length;
  for (let i = 0; i < n; i++) {
    const p0 = CP[(i - 1 + n) % n];
    const p1 = CP[i];
    const p2 = CP[(i + 1) % n];
    const p3 = CP[(i + 2) % n];
    for (let j = 0; j < 60; j++) {
      const t = j / 60;
      S.push([0, 1].map(a => .5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t * t * t)));
    }
  }
  S.push(S[0]);
  const cum = [0];
  for (let i = 1; i < S.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  }
  const tot = cum[cum.length - 1];
  MS = tot / N;
  let k = 0;
  for (let i = 0; i < N; i++) {
    const u = tot * i / N;
    while (cum[k + 1] < u) {
      k++;
    }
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
    while (d > Math.PI) {
      d -= 2 * Math.PI;
    }
    while (d < -Math.PI) {
      d += 2 * Math.PI;
    }
    return d;
  });
  const sm = dh.map((_, i) => {
    let a = 0;
    for (let j = -20; j <= 20; j++) {
      a += dh[(i + j + N) % N];
    }
    return a / 41;
  });
  const G = mx / Math.max(...sm.map(Math.abs));
  sm.forEach(v => {
    segs.push(v * G);
    ANG.push(v);
  });
  HY.length = 0;
  XO = null;
  for (let i = 0; i < N; i++) {
    HY.push(0);
  }
  {
    const T0 = TRACKS[ti];
    if (T0 && T0.el) {
      for (let i = 0; i < N; i++) {
        HY[i] = T0.el(i / N);
      }
    }
    if (T0 && T0.bridge) {
      let found = null;
      const st = 4;
      const ccw = (ax, ay, bx, by, cx, cy) => (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
      for (let i = 0; i < N && !found; i += st) {
        const a = i;
        const b = (i + st) % N;
        for (let j = i + 250; j < N - 250; j += st) {
          const c = j;
          const d = (j + st) % N;
          if (ccw(MX[a], MY[a], MX[c], MY[c], MX[d], MY[d]) !== ccw(MX[b], MY[b], MX[c], MY[c], MX[d], MY[d]) && ccw(MX[a], MY[a], MX[b], MY[b], MX[c], MY[c]) !== ccw(MX[a], MY[a], MX[b], MY[b], MX[d], MY[d])) {
            found = [i + 2, j + 2];
            break;
          }
        }
      }
      if (found) {
        XO = { lo: found[0], hi: found[1] };
        for (let i = 0; i < N; i++) {
          let dd = Math.abs(i - XO.hi);
          dd = Math.min(dd, N - dd);
          const t = Math.max(0, Math.min(1, (dd - 120) / 640));
          HY[i] = T0.bridge * (1 - t * t * (3 - 2 * t));
        }
      }
    }
  }
  DRSZ.length = 0;
  {
    const th = .1 * mx + .05;
    const runs = [];
    let a0 = -1;
    for (let i = 0; i <= N; i++) {
      const lo = i < N && Math.abs(segs[i]) < th;
      if (lo && a0 < 0) {
        a0 = i;
      }
      if (!lo && a0 >= 0) {
        if (i - a0 >= 70) {
          runs.push([a0 + 8, i - 8]);
        }
        a0 = -1;
      }
    }
    runs.sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]));
    runs.slice(0, 2).forEach(r => DRSZ.push(r));
  }
  DEC.length = 0;
  for (let i = 0; i < N; i++) {
    const a = [];
    if (i % 5 === 0 && HY[i] < 1200) {
      const h = ((i * 2654435761) >>> 0) / 4294967296;
      const h2 = ((i * 40503 + 7) >>> 0) % 1000 / 1000;
      a.push({ x: (i % 10 === 0 ? -1 : 1) * (1.45 + h * .9), t: Math.floor(h2 * 3) });
      if (h2 > .55) {
        a.push({ x: (i % 10 === 0 ? 1 : -1) * (1.6 + h * .8), t: Math.floor(h * 3) });
      }
    }
    if ((i < 50 || i >= N - 30) && i % 4 === 0) {
      a.push({ x: 2.05, t: 9 }, { x: -2.05, t: 9 });
    }
    const zz = ((i - PIT_IN) % N + N) % N;
    DEC.push((zz < PIT_LEN + 12 || zz > N - 16) ? a.filter(d => d.x < 0) : a);
  }
}

/* ---- Minimapa (se dibuja una vez en un canvas aparte) ---- */
const MW = 112;
const MH = 96;
const mc = document.createElement('canvas');
mc.width = MW;
mc.height = MH;
let minX;
let maxX;
let minY;
let maxY;
let ms;
let ox;
let oy;
const mp = i => {
  i = (i % N + N) % N;
  return [ox + (MX[i] - minX) * ms, oy + (MY[i] - minY) * ms];
};

function drawMini() {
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
    const v = Math.abs(segs[i]);
    const [a, b] = mp(i);
    const [a2, b2] = mp(i + 4);
    m.beginPath();
    m.moveTo(a, b);
    m.lineTo(a2, b2);
    m.lineWidth = 4;
    m.strokeStyle = v < 1 ? '#3ddc5a' : v < 2.8 ? '#ffe14a' : v < 4.2 ? '#ff9a1f' : '#ff3b30';
    m.stroke();
  }
  const [a, b] = mp(0);
  const [a2, b2] = mp(3);
  const ang = Math.atan2(b2 - b, a2 - a) + Math.PI / 2;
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

function loadBest(i) {
  try {
    const v = localStorage.getItem('f1b' + i);
    return v ? +v : null;
  }
  catch (e) {
    return null;
  }
}

function setTrack(i) {
  bests[track] = best;
  track = i;
  best = bests[i] != null ? bests[i] : loadBest(i);
  build(TRACKS[i].cp, TRACKS[i].len, TRACKS[i].mx, i);
  drawMini();
}

function toggleTrack(d) {
  if (nUn > 1 && !pitMode && !ch && forceT == null) {
    setTrack((track + (d || 1) + nUn) % nUn);
  }
}

function pickTire(i) {
  sel = i;
  tire = TIRES[i];
  if (pitMode) {
    pitMode = false;
    s.wear = 0;
    s.tmp = 55;
    s.pitT = 2.6;
    s.pm = 0;
    s.pitHit = false;
    s.pitJudged = false;
    s.pit = false;
    s.hp = Math.min(maxHp(), s.hp + 35);
  }
  else {
    s.hp = maxHp();
    forceT = null;
    try {
      localStorage.removeItem('f1force');
    }
    catch (e) { }
    s.qCars = s.cars;
    s.cars = [];
    s.items = [];
    s.nit = 100;
    qAsk = true;
  }
  menu = false;
}

const TIRES = [
  {
    n: 'SS BLANDO',
    c: '#ff2fb0',
    sp: 1.18,
    gr: .6,
    w: 1 / 30,
    wsp: .8,
    wgr: .4,
    ww: 1 / 30,
    b: [1, .12, .1],
    tw: [86, 102],
    tag: 'Mojado: nulo'
  },
  {
    n: 'SUPERBLANDO',
    c: '#c040ff',
    sp: 1.1,
    gr: .7,
    w: 1 / 50,
    wsp: .85,
    wgr: .5,
    ww: 1 / 50,
    b: [.88, .2, .2],
    tw: [88, 106],
    tag: 'Mojado: pésimo'
  },
  {
    n: 'BLANDO',
    c: '#ff3b30',
    sp: 1.06,
    gr: .8,
    w: 1 / 80,
    wsp: .87,
    wgr: .55,
    ww: 1 / 80,
    b: [.9, .35, .3],
    tw: [90, 110],
    tag: 'Mojado: malo'
  },
  {
    n: 'MEDIO',
    c: '#ffd400',
    sp: 1,
    gr: .9,
    w: 1 / 140,
    wsp: .9,
    wgr: .6,
    ww: 1 / 140,
    b: [.6, .65, .55],
    tw: [92, 114],
    tag: 'Mojado: malo'
  },
  {
    n: 'DURO',
    c: '#f2f2f2',
    sp: .96,
    gr: 1,
    w: 1 / 260,
    wsp: .92,
    wgr: .65,
    ww: 1 / 260,
    b: [.35, 1, 1],
    tw: [94, 122],
    tag: 'Mojado: flojo'
  },
  {
    n: 'LLUVIA',
    c: '#2f8bff',
    sp: .88,
    gr: .85,
    w: 1 / 60,
    wsp: .98,
    wgr: 1,
    ww: 1 / 220,
    b: [.2, .5, .4],
    tw: [50, 80],
    tag: 'Solo con lluvia'
  }
];
const TOD = [
  {
    n: 'Día',
    sky: ['#2d6fd6', '#bfe3ff'],
    mt: '#5a6b8a',
    g: ['#1f9d3a', '#1b8c34', '#22a33f'],
    r: ['#4a4a4a', '#525252'],
    body: { c: '#fff6c2', r: 15, y: 38 }
  },
  {
    n: 'Tarde',
    sky: ['#3b2a6b', '#ff9a4a'],
    mt: '#4a2f4f',
    g: ['#2c6a2a', '#27602a', '#31742f'],
    r: ['#46403f', '#4e4846'],
    tint: 'rgba(255,110,30,.16)',
    body: { c: '#ffc15a', r: 26, y: HZ - 16 }
  },
  {
    n: 'Noche',
    sky: ['#03061a', '#16224d'],
    mt: '#0b1020',
    g: ['#0c3a1c', '#0a3018', '#0f4522'],
    r: ['#2a2a30', '#303036'],
    tint: 'rgba(4,8,40,.5)',
    lights: 1,
    stars: 1,
    body: { c: '#f4f1d0', r: 11, y: 36 }
  }
];
let k = {};
let s;
let bg = 0;
let best = null;
let menu = true;
let sel = 3;
let race = 0;
let tire = TIRES[3];
let track = 0;
let nUn = 1;
let bests = [
  null,
  null,
  null,
  null,
  null
];
let pitMode = false;
let shop = false;
let stage = 0;
let mode = 0;
let stand = false;
let qScreen = false;
let paused = false;
let qAsk = false;
let lightsOn = true;
let camMode = 0;
let showLines = true;
let forceT = null;
let ch = null;
let shopSel = 0;
let cr = 400;
let U = {
  eng: 0,
  wing: 0,
  brk: 0,
  arm: 0,
  sus: 0
};
try {
  const c0 = localStorage.getItem('f1cr');
  if (c0 !== null) {
    cr = +c0;
  }
  const u0 = localStorage.getItem('f1up');
  if (u0) {
    Object.assign(U, JSON.parse(u0));
  }
}

catch (e) { }
const UPG = [
  { k: 'eng', n: 'Motor', d: '+4% vel. máx, +8% aceleración' },
  { k: 'wing', n: 'Alerón', d: '+7% agarre en curva, -1.2% vel. máx' },
  { k: 'brk', n: 'Frenos', d: '+25% potencia de frenado' },
  { k: 'arm', n: 'Carrocería', d: '+30 vida máx, -10% daño por choque' },
  { k: 'sus', n: 'Suspensión', d: '-10% desgaste, menos pérdida en pasto' }
];
const UCOST = [250, 500, 900];
const maxHp = () => 100 + 30 * U.arm;
const snd = {
  on: true,
  ctx: null,
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) {
      return;
    }
    try {
      const a = this.ctx = new C();
      this.master = a.createGain();
      this.master.gain.value = .5;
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
      const nb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        d[i] = Math.random() * 2 - 1;
      }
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
      this.rn = mk('lowpass', 1200, .5);
      this.wd = mk('highpass', 900, .5);
    }
    catch (e) {
      this.ctx = null;
    }
  },
  update() {
    if (!this.ctx) {
      return;
    }
    const a = this.ctx;
    const t = a.currentTime;
    const run = this.on && !menu && !shop && !stand && !qScreen && !qAsk && !paused && !s.over;
    this.master.gain.value = this.on ? .5 : 0;
    const sp = run ? Math.abs(s.v) / MAX : 0;
    const g = Math.min(4, Math.floor(sp * 5));
    const fr = sp * 5 - g;
    const f = 60 + g * 13 + fr * 90 + (s.tb ? 22 : 0);
    this.o1.frequency.setTargetAtTime(f, t, .05);
    this.o2.frequency.setTargetAtTime(f * 1.5, t, .05);
    this.ef.frequency.setTargetAtTime(500 + sp * 900, t, .1);
    this.eg.gain.setTargetAtTime(run ? (.05 + .09 * sp) : 0, t, .08);
    this.sk.gain.setTargetAtTime(run ? Math.min(.22, Math.abs(s.sv) * .4) + (s.ov > 3.4 ? .08 : 0) + Math.min(.2, Math.abs(Math.sin(s.hd)) * sp * .35) + (s.spinT > 0 ? .15 : 0) + ((k.arrowdown || k.s) && sp > .4 ? .05 : 0) : 0, t, .05);
    this.rn.gain.setTargetAtTime(run ? .11 * s.wet : 0, t, .3);
    this.wd.gain.setTargetAtTime(run ? (.04 * s.wet + (s.tb ? .06 : 0)) : 0, t, .1);
  },
  beep(f, d, type, v, f2) {
    if (!this.ctx || !this.on) {
      return;
    }
    const a = this.ctx;
    const t = a.currentTime;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t);
    if (f2) {
      o.frequency.exponentialRampToValueAtTime(f2, t + d);
    }
    g.gain.setValueAtTime(v || .15, t);
    g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + d + .02);
  },
  noise(d, v, f) {
    if (!this.ctx || !this.on) {
      return;
    }
    const a = this.ctx;
    const t = a.currentTime;
    const src = a.createBufferSource();
    src.buffer = this.nb;
    const fl = a.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = f || 600;
    const g = a.createGain();
    g.gain.setValueAtTime(v || .3, t);
    g.gain.exponentialRampToValueAtTime(.001, t + d);
    src.connect(fl);
    fl.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + d + .02);
  },
  crash() {
    this.noise(.35, .5, 500);
    this.beep(90, .25, 'sawtooth', .25, 40);
  },
  coin() {
    this.beep(880, .08, 'square', .12);
    setTimeout(() => this.beep(1320, .12, 'square', .12), 70);
  },
  fix() {
    this.beep(520, .12, 'triangle', .2);
    setTimeout(() => this.beep(780, .18, 'triangle', .2), 90);
  },
  nitro() {
    this.beep(300, .4, 'sawtooth', .15, 1200);
  },
  lap() {
    this.beep(660, .1, 'square', .12);
    setTimeout(() => this.beep(990, .15, 'square', .12), 100);
  },
  pit() {
    this.beep(440, .1, 'square', .15);
    setTimeout(() => this.beep(440, .1, 'square', .15), 150);
  },
  go() {
    this.beep(880, .25, 'square', .18);
  },
  fin() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.beep(f, .25, 'triangle', .22), i * 140));
  },
  warn() {
    this.beep(200, .3, 'sawtooth', .18, 120);
  }
};
const NAMES = [
  'M. Duarte', 'L. Okafor', 'S. Lindqvist', 'R. Petrov', 'H. Nakamura', 'D. Costa', 'J. Moreau',
  'A. Haddad', 'T. Brandt', 'E. Silva', 'K. Novak', 'P. Ortega', 'V. Laurent', 'N. Fischer',
  'C. Mendes', 'I. Kovac', 'B. Andersen', 'Y. Sato', 'F. Rivera',
];
const PTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const SL = [3, 5, 8];

function standRows() {
  const r = [{ n: 'TÚ', p: ch.pl, me: 1 }];
  NAMES.forEach((n, i) => r.push({ n, p: ch.rp[i] }));
  return r.sort((a, b) => b.p - a.p || (a.me ? -1 : b.me ? 1 : 0));
}

function endRace(tp, dnf) {
  if (!ch || s.chDone) {
    return;
  }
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
    }
    else {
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
      cr += b;
      saveG();
    }
    ch.bonus = b;
  }
}

function goTires() {
  if (mode > 0 && !ch && forceT == null) {
    ch = {
      len: SL[mode - 1],
      round: 0,
      pl: 0,
      rp: Array(19).fill(0),
      log: []
    };
    setTrack(0);
  }
  stage = 1;
}

function nextScreen() {
  if (ch && !stand) {
    stand = true;
    return;
  }
  if (stand) {
    stand = false;
    if (ch && ch.fin) {
      ch = null;
      mode = 0;
    }
  }
  init();
}

try {
  const f0 = localStorage.getItem('f1force');
  if (f0 !== null && +f0 < nUn) {
    forceT = +f0;
  }
}

catch (e) { }
const shd = (c, f) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(c.substr(i, 2), 16) * f)).toString(16).padStart(2, '0')).join('');

function car3d(cx, cy, yaw, drs, col) {
  const cs = Math.cos(yaw);
  const sn = Math.sin(yaw);
  const F = [];
  const B = (bx, by, bz, a, b, h, col) => {
    const V = (px, py, pz) => {
      const X = bx + px;
      const Y = by + py;
      const rx = X * cs + Y * sn;
      const ry = -X * sn + Y * cs;
      return [rx * 1.6, -(bz + pz) * 1.6 - ry * CARD, ry];
    };
    [
      [
        [-a, -b, 0],
        [a, -b, 0],
        [a, -b, h],
        [-a, -b, h],
        0,
        -1,
        1
      ],
      [
        [a, b, 0],
        [-a, b, 0],
        [-a, b, h],
        [a, b, h],
        0, 1, .62
      ],
      [
        [-a, b, 0],
        [-a, -b, 0],
        [-a, -b, h],
        [-a, b, h],
        -1,
        0, .8
      ],
      [
        [a, -b, 0],
        [a, b, 0],
        [a, b, h],
        [a, -b, h],
        1, 0, .8
      ],
      [
        [-a, -b, h],
        [a, -b, h],
        [a, b, h],
        [-a, b, h],
        0, 0, 1.15
      ]
    ].forEach(f => {
      const top = f[4] === 0 && f[5] === 0;
      if (top || -f[4] * sn + f[5] * cs < 0) {
        const pts = f.slice(0, 4).map(p => V(p[0], p[1], p[2]));
        const dep = pts.reduce((q, p) => q + p[2], 0) / 4;
        F.push({ pts, key: dep - (bz + (top ? h : h / 2)) * .3, col: shd(col, f[6]) });
      }
    });
  };
  const R = col || '#e10600';
  B(-20, -16, 0, 4, 8, 12, '#161616');
  B(20, -16, 0, 4, 8, 12, '#161616');
  B(-18, 40, 0, 4, 7, 10, '#161616');
  B(18, 40, 0, 4, 7, 10, '#161616');
  B(0, 0, 3, 12, 26, 13, R);
  B(-15, -4, 3, 3, 14, 8, R);
  B(15, -4, 3, 3, 14, 8, R);
  B(0, 40, 3, 6, 16, 7, R);
  B(0, 58, 1, 22, 3, 3, '#f4f4f4');
  B(0, -30, drs ? 17 : 15, 21, 3, drs ? 1.5 : 4, drs ? '#9dffc2' : '#f4f4f4');
  B(0, -8, 16, 4, 8, 6, R);
  B(0, 0, 16, 4, 4, 5, '#ffd400');
  {
    const sh = SH || {
      dx: 0,
      dy: 0,
      a: .3,
      r: 1,
      pa: 0
    };
    const sx = cx + sh.dx;
    const sy = cy + 8 + sh.dy;
    const rx = 46 * sh.r;
    const ry = 13 * sh.r;
    x.save();
    x.translate(sx, sy);
    x.scale(1, ry / rx);
    const gg = x.createRadialGradient(0, 0, rx * .15, 0, 0, rx);
    gg.addColorStop(0, 'rgba(0,0,0,' + sh.a + ')');
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gg;
    x.beginPath();
    x.arc(0, 0, rx, 0, 7);
    x.fill();
    x.restore();
  }
  F.sort((p, q) => q.key - p.key);
  x.lineWidth = .6;
  x.strokeStyle = 'rgba(0,0,0,.35)';
  F.forEach(f => {
    x.fillStyle = f.col;
    x.beginPath();
    f.pts.forEach((p, i) => i ? x.lineTo(cx + p[0], cy + p[1]) : x.moveTo(cx + p[0], cy + p[1]));
    x.closePath();
    x.fill();
    x.stroke();
  });
}

const RV = () => 1 + (TRACKS[track].rv - 1) * .6;

function rs(o, tp) {
  let v = o.v * RV() * (s.rain ? .92 : 1) * 1.06 * (1 - .045 * Math.min(5, Math.abs(segs[Math.floor((((o.t % L) + L) % L) / segL) % N] || 0)));
  if (s.sc > 0) {
    const d = o.tg === undefined ? 0 : (o.tg - o.t) / (20 * segL);
    v = Math.min(MAX * .72, MAX * .4 * (1 + Math.max(-.35, Math.min(.9, d))));
    if (o.t < tp) {
      const gp = (tp - o.t) / segL;
      v = Math.min(v, Math.max(0, s.v) * Math.min(1.5, Math.max(.3, (gp - 2) / 6)));
    }
  }
  return v;
}

function startSpin(d) {
  s.spinT = 1.7;
  s.hd = 0;
  s.spinD = d;
  s.spinN = s.v > MAX * .7 ? 2 : 1;
  s.spCD = 4;
  s.ovT = 0;
  s.hit = 1;
  s.hp -= (8 + 10 * s.v / MAX) * (1 - .1 * U.arm);
  s.wear = Math.min(1, s.wear + .08);
  snd.crash();
  spark(30);
  s.ban = { t: 2.5, txt: '¡TROMPO!', c: '#ff6b5a' };
}

function doQuali() {
  qAsk = false;
  s.q = true;
  snd.go();
}

function skipQuali() {
  qAsk = false;
  s.q = true;
  s.lapT = 999;
  qualiDone();
}

function drawAsk() {
  x.fillStyle = 'rgba(0,0,0,.78)';
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.fillStyle = '#fff';
  x.font = 'bold 18px "Courier New"';
  x.fillText('CLASIFICACI\u00d3N', W / 2, 70);
  x.font = '12px "Courier New"';
  x.fillStyle = '#bbb';
  x.fillText('Una vuelta cronometrada define tu lugar en la parrilla.', W / 2, 94);
  x.fillText('Si la saltas, largas \u00faltimo (puesto 20).', W / 2, 110);
  x.fillStyle = 'rgba(61,220,90,.2)';
  x.fillRect(40, 140, 190, 90);
  x.strokeStyle = '#3ddc5a';
  x.lineWidth = 2;
  x.strokeRect(40, 140, 190, 90);
  x.fillStyle = '#3ddc5a';
  x.font = 'bold 15px "Courier New"';
  x.fillText('HACER LA VUELTA', 135, 175);
  x.font = '11px "Courier New"';
  x.fillStyle = '#ddd';
  x.fillText('Enter / Q / toca aqu\u00ed', 135, 200);
  x.fillStyle = 'rgba(255,90,70,.18)';
  x.fillRect(250, 140, 190, 90);
  x.strokeStyle = '#ff6b5a';
  x.strokeRect(250, 140, 190, 90);
  x.fillStyle = '#ff6b5a';
  x.font = 'bold 15px "Courier New"';
  x.fillText('SALTAR', 345, 175);
  x.font = '11px "Courier New"';
  x.fillStyle = '#ddd';
  x.fillText('Esc / N / toca aqu\u00ed', 345, 200);
  x.textAlign = 'left';
}

function qualiDone() {
  const rows = s.qCars.map((o, i) => {
    const base = L / (o.v * RV() * (s.rain ? .92 : 1));
    return { id: i, t: base + 2.5 + (Math.random() - .5) * .03 * base };
  });
  rows.push({ id: -1, t: s.lapT });
  rows.sort((a, b) => a.t - b.t);
  s.G = rows;
  s.pPos = rows.findIndex(r => r.id < 0);
  qScreen = true;
  snd.fin();
}

function startRace() {
  const G = s.G;
  const pp = s.pPos;
  s.cars = s.qCars;
  G.forEach((r, g) => {
    if (r.id >= 0) {
      const o = s.cars[r.id];
      o.t = (pp - g) * 7 * segL;
      o.x = g % 2 ? .45 : -.45;
      o.bx = o.x;
      o.ph = r.id * 1.7;
      o.cv = 0;
      o.acc = .9 + Math.random() * .15;
    }
  });
  const cdv = 3 + Math.random() * .8;
  Object.assign(s, {
    ch: undefined,
    camR: 1,
    flipT: 0,
    flipped: true,
    hd: 0,
    drs: false,
    cd: cdv,
    cd0: cdv,
    litPrev: 0,
    sprk: [],
    q: false,
    pos: 0,
    v: 0,
    px: 0,
    lap: 1,
    lapT: 0,
    tt: 0,
    laps: [],
    wear: 0,
    hit: 0,
    rot: 0,
    sv: 0,
    spinT: 0,
    spA: 0,
    spCD: 0,
    ovT: 0,
    nit: 50,
    slip: false,
    tmp: 72,
    pitT: 0,
    rf: {},
    rad: { t: 0 },
    items: genItems(),
    score: 0
  });
  qScreen = false;
  qAsk = false;
}

function drawQual() {
  x.fillStyle = 'rgba(0,0,0,.9)';
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.fillStyle = '#fff';
  x.font = 'bold 17px "Courier New"';
  x.fillText('CLASIFICACIÓN', W / 2, 24);
  x.font = '12px "Courier New"';
  x.fillStyle = '#ffd400';
  x.fillText('Tu tiempo: ' + (s.lapT > 900 ? 'sin tiempo' : fmt(s.lapT)) + ' · sales ' + (s.pPos + 1) + 'º de 20', W / 2, 42);
  s.G.slice(0, 10).forEach((r, i) => {
    const y = 62 + i * 18;
    const me = r.id < 0;
    x.fillStyle = me ? 'rgba(255,215,0,.22)' : (i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)');
    x.fillRect(100, y - 12, 280, 16);
    x.textAlign = 'left';
    x.fillStyle = me ? '#ffd400' : '#fff';
    x.fillText((i + 1) + '. ' + (me ? 'TÚ' : NAMES[r.id]), 110, y);
    x.textAlign = 'right';
    x.fillText(r.t > 900 ? '--' : fmt(r.t), 370, y);
  });
  if (s.pPos >= 10) {
    const y = 62 + 10 * 18;
    x.fillStyle = 'rgba(255,215,0,.22)';
    x.fillRect(100, y - 12, 280, 16);
    x.textAlign = 'left';
    x.fillStyle = '#ffd400';
    x.fillText((s.pPos + 1) + '. TÚ', 110, y);
    x.textAlign = 'right';
    x.fillText(s.lapT > 900 ? '--' : fmt(s.lapT), 370, y);
  }
  x.textAlign = 'center';
  x.fillStyle = '#ccc';
  x.fillText('Enter / toca: ir a la parrilla de salida', W / 2, H - 10);
  x.textAlign = 'left';
}

function radio(m) {
  s.rad = { t: 4.5, txt: m };
}

function carSC(cx, by, w) {
  const h = w * .62;
  const t = performance.now();
  x.fillStyle = '#111';
  x.fillRect(cx - w * .5, by - h * .28, w * .13, h * .28);
  x.fillRect(cx + w * .37, by - h * .28, w * .13, h * .28);
  x.fillStyle = '#c8cdd3';
  x.fillRect(cx - w * .47, by - h * .55, w * .94, h * .4);
  x.fillStyle = '#aab0b7';
  x.fillRect(cx - w * .44, by - h * .62, w * .88, h * .1);
  x.fillStyle = '#dfe3e8';
  x.beginPath();
  x.moveTo(cx - w * .36, by - h * .62);
  x.lineTo(cx - w * .28, by - h * .95);
  x.lineTo(cx + w * .28, by - h * .95);
  x.lineTo(cx + w * .36, by - h * .62);
  x.fill();
  x.fillStyle = '#16202c';
  x.beginPath();
  x.moveTo(cx - w * .3, by - h * .64);
  x.lineTo(cx - w * .24, by - h * .9);
  x.lineTo(cx + w * .24, by - h * .9);
  x.lineTo(cx + w * .3, by - h * .64);
  x.fill();
  const f = ((t / 180) | 0) % 2;
  x.fillStyle = f ? '#ff9d00' : '#6a3f00';
  x.fillRect(cx - w * .22, by - h * 1.03, w * .22, h * .07);
  x.fillStyle = f ? '#6a3f00' : '#ff9d00';
  x.fillRect(cx, by - h * 1.03, w * .22, h * .07);
  x.fillStyle = '#e10600';
  x.fillRect(cx - w * .45, by - h * .52, w * .2, h * .07);
  x.fillRect(cx + w * .25, by - h * .52, w * .2, h * .07);
  x.fillStyle = '#f4f4f4';
  x.fillRect(cx - w * .1, by - h * .4, w * .2, h * .08);
  x.fillStyle = '#333';
  x.fillRect(cx - w * .3, by - h * .2, w * .12, h * .05);
  x.fillRect(cx + w * .18, by - h * .2, w * .12, h * .05);
  x.fillStyle = '#e8e8e8';
  x.beginPath();
  x.arc(cx, by - h * .47, w * .04, 0, 7);
  x.fill();
}

function drawTower() {
  const tp = (s.lap - 1) * L + s.pos;
  const all = s.cars.map((o, i) => ({ n: NAMES[i], p: o.t, out: o.out })).filter(r => !r.out);
  all.push({ n: 'TÚ', p: tp, me: 1 });
  all.sort((a, b) => b.p - a.p);
  const idx = all.findIndex(r => r.me);
  const st = Math.max(0, Math.min(all.length - 5, idx - 2));
  const rows = all.slice(st, st + 5);
  if (st > 0) {
    rows.unshift(all[0]);
  }
  const X0 = W - 118;
  const Y0 = 124;
  const ref = MAX * .65;
  x.fillStyle = 'rgba(0,0,0,.45)';
  x.fillRect(X0, Y0, 112, rows.length * 11 + 5);
  x.font = '9px "Courier New"';
  rows.forEach((r, j) => {
    const pos = all.indexOf(r) + 1;
    const y = Y0 + 11 + j * 11;
    x.fillStyle = r.me ? '#ffd400' : '#fff';
    x.textAlign = 'left';
    x.fillText(pos + ' ' + r.n, X0 + 3, y);
    if (!r.me) {
      const g = (r.p - tp) / ref;
      x.textAlign = 'right';
      x.fillText((g > 0 ? '-' : '+') + Math.abs(g).toFixed(1), X0 + 109, y);
    }
  });
  x.textAlign = 'left';
}

function tireF() {
  const w = tire.tw;
  const T = s.tmp;
  return T < w[0] ? 1 - .2 * Math.min(1, (w[0] - T) / 30) : T > w[1] ? 1 - .25 * Math.min(1, (T - w[1]) / 30) : 1;
}

function rstep(o, tp, dt) {
  if (o.slow > 0) {
    o.slow -= dt;
  }
  const tv = rs(o, tp) * (o.slow > 0 ? .6 : 1);
  if (o.cv === undefined) {
    o.cv = tv;
  }
  o.cv += Math.max(-MAX * 1.2 * dt, Math.min(MAX / 3.9 * (o.acc || 1) * dt, tv - o.cv));
  o.t += o.cv * dt;
}

function spark(n, c) {
  for (let i = 0; i < n; i++) {
    s.sprk.push({
      x: W / 2 + (Math.random() - .5) * 50,
      y: H - 26 + Math.random() * 10,
      vx: (Math.random() - .5) * (c ? 120 : 260),
      vy: -(c ? 30 : 60) - Math.random() * (c ? 70 : 180),
      t: .4 + Math.random() * .5,
      c: c || 0
    });
  }
}

function drawDec(d, cx, by, u, sc, ti) {
  const t = d.t;
  if (t === 9) {
    const cw = ['#d33', '#36c', '#fc3', '#fff', '#3a6'];
    x.fillStyle = '#555';
    x.fillRect(cx - u * 1.6, by - u * 2.4, u * 3.2, u * 2.4);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        x.fillStyle = cw[(r * 6 + c + ((d.x * 10) | 0)) % 5];
        x.fillRect(cx - u * 1.5 + c * u * .5, by - u * 2.3 + r * u * .7, u * .38, u * .5);
      }
    }
    return;
  }
  if (sc === 0 || sc === 4) {
    x.fillStyle = '#5a3a1a';
    x.fillRect(cx - u * .1, by - u * .7, u * .2, u * .7);
    x.fillStyle = sc === 4 ? '#d8e6f0' : '#1d6b2e';
    x.beginPath();
    x.moveTo(cx - u * .7, by - u * .5);
    x.lineTo(cx, by - u * 2.4);
    x.lineTo(cx + u * .7, by - u * .5);
    x.fill();
    x.fillStyle = sc === 4 ? '#fff' : '#237a35';
    x.beginPath();
    x.moveTo(cx - u * .55, by - u * 1.2);
    x.lineTo(cx, by - u * 2.8);
    x.lineTo(cx + u * .55, by - u * 1.2);
    x.fill();
  }
  else if (sc === 1) {
    if (t === 0) {
      x.fillStyle = '#2f7d3a';
      x.fillRect(cx - u * .15, by - u * 1.6, u * .3, u * 1.6);
      x.fillRect(cx - u * .55, by - u * 1.2, u * .4, u * .2);
      x.fillRect(cx - u * .55, by - u * 1.6, u * .2, u * .5);
      x.fillRect(cx + u * .15, by - u, u * .4, u * .2);
      x.fillRect(cx + u * .35, by - u * 1.4, u * .2, u * .5);
    }
    else {
      x.fillStyle = '#9a6a3c';
      x.beginPath();
      x.moveTo(cx - u * .8, by);
      x.lineTo(cx - u * .4, by - u * .9);
      x.lineTo(cx + u * .3, by - u * 1.1);
      x.lineTo(cx + u * .8, by);
      x.fill();
    }
  }
  else if (sc === 2) {
    if (t === 0) {
      x.fillStyle = '#bbb';
      x.fillRect(cx - u * .06, by - u * 2.6, u * .12, u * 2.6);
      x.fillRect(cx - u * .06, by - u * 2.6, u * .6, u * .1);
      x.fillStyle = ti === 2 ? '#ffe9a0' : '#eee';
      x.fillRect(cx + u * .35, by - u * 2.55, u * .25, u * .12);
    }
    else {
      x.fillStyle = '#444';
      x.fillRect(cx - u * .08, by - u * 1.6, u * .16, u * 1.6);
      x.fillStyle = ['#e10600', '#1b7ee6', '#f6c400'][t % 3];
      x.fillRect(cx - u * .9, by - u * 2.5, u * 1.8, u * .9);
      x.fillStyle = '#fff';
      x.fillRect(cx - u * .7, by - u * 2.3, u * 1.4, u * .12);
      x.fillRect(cx - u * .5, by - u * 2.05, u, u * .12);
    }
  }
  else if (sc === 3) {
    const bh = u * (2.2 + t * .8);
    x.fillStyle = ['#5a6275', '#6b5a52', '#4b5b6b'][t % 3];
    x.fillRect(cx - u * .9, by - bh, u * 1.8, bh);
    x.fillStyle = ti === 2 ? '#ffd86b' : '#9fc4e8';
    for (let r = 0; r < Math.floor(bh / (u * .5)); r++) {
      for (let c = 0; c < 3; c++) {
        x.fillRect(cx - u * .7 + c * u * .5, by - bh + u * .2 + r * u * .5, u * .25, u * .25);
      }
    }
  }
  else if (sc === 5) {
    x.fillStyle = '#7a5a2a';
    x.fillRect(cx - u * .08, by - u * 2, u * .16, u * 2);
    x.fillStyle = '#2fa24a';
    for (let a = -2; a <= 2; a++) {
      x.beginPath();
      x.moveTo(cx, by - u * 2);
      x.quadraticCurveTo(cx + a * u * .6, by - u * 2.7, cx + a * u * .9, by - u * 1.9);
      x.lineTo(cx + a * u * .55, by - u * 2.05);
      x.fill();
    }
  }
  else if (sc === 6) {
    x.fillStyle = '#4a2e14';
    x.fillRect(cx - u * .12, by - u, u * .24, u);
    x.fillStyle = ['#d9701c', '#c4452a', '#e0a020'][t % 3];
    x.beginPath();
    x.arc(cx, by - u * 1.6, u * .85, 0, 7);
    x.fill();
    x.beginPath();
    x.arc(cx - u * .4, by - u * 1.3, u * .55, 0, 7);
    x.fill();
  }
  else {
    x.fillStyle = '#2b2125';
    x.beginPath();
    x.moveTo(cx - u * .7, by);
    x.lineTo(cx - u * .3, by - u * 1.2);
    x.lineTo(cx + u * .1, by - u * .8);
    x.lineTo(cx + u * .5, by - u * 1.4);
    x.lineTo(cx + u * .8, by);
    x.fill();
    if (t === 0) {
      x.fillStyle = '#ff6a00';
      x.fillRect(cx - u * .4, by - u * .12, u * .8, u * .12);
    }
  }
}

const rgbaH = (c, a) => 'rgba(' + parseInt(c.substr(1, 2), 16) + ',' + parseInt(c.substr(3, 2), 16) + ',' + parseInt(c.substr(5, 2), 16) + ',' + a + ')';

function smoke(n) {
  for (let i = 0; i < n; i++) {
    s.sprk.push({
      x: W / 2 + (Math.random() - .5) * 44,
      y: H - 24,
      vx: (Math.random() - .5) * 60,
      vy: -(15 + Math.random() * 30),
      t: .5 + Math.random() * .5,
      c: 3
    });
  }
}

function spray(n) {
  for (let i = 0; i < n; i++) {
    s.sprk.push({
      x: W / 2 + (Math.random() < .5 ? -1 : 1) * (18 + Math.random() * 26),
      y: H - 24 + Math.random() * 8,
      vx: (Math.random() - .5) * 90,
      vy: -(40 + Math.random() * 90),
      t: .35 + Math.random() * .35,
      c: 2
    });
  }
}

const CAMNEXT = [4, 2, 0, 1, 5, 3];
const CAMNAMES = [
  'C\u00e1mara trasera', 'C\u00e1mara frontal', 'C\u00e1mara lateral', 'C\u00e1mara a\u00e9rea',
  'C\u00e1mara intermedia', 'C\u00e1mara libre (sigue al auto)',
];
const wrapA = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

function crashRear(o) {
  s.hit = 1;
  snd.crash();
  spark(16);
  s.hp -= (3 + 14 * Math.max(0, ((o.cv || 0) - Math.abs(s.v)) / MAX)) * (1 - .1 * U.arm);
  s.px += (s.px >= o.x ? 1 : -1) * .2;
  o.cv *= .45;
  o.slow = 2.5;
  o.x += (o.x >= s.px ? 1 : -1) * .2;
  pop(NAMES[s.cars.indexOf(o)] + ' te choc\u00f3 y se da\u00f1\u00f3', '#f99');
}

function crashHead(o) {
  o.cv *= .4;
  o.slow = 2.5;
  s.hit = 1;
  snd.crash();
  spark(30);
  s.hp -= (10 + 24 * (Math.abs(s.v) + o.v) / MAX) * (1 - .1 * U.arm);
  s.v = 0;
  s.px += (s.px >= o.x ? 1 : -1) * .4;
}

function topCar(sx, sy, ang, col, sc) {
  x.save();
  x.translate(sx, sy);
  x.rotate(ang);
  x.scale(sc, sc);
  x.fillStyle = 'rgba(0,0,0,.28)';
  x.fillRect(-7, -12, 16, 36);
  x.fillStyle = '#111';
  x.fillRect(-10.5, -13, 4, 8);
  x.fillRect(6.5, -13, 4, 8);
  x.fillRect(-11, 7, 4.5, 9);
  x.fillRect(6.5, 7, 4.5, 9);
  x.fillStyle = col;
  x.fillRect(-5, -12, 10, 28);
  x.fillRect(-2.5, -22, 5, 12);
  x.fillRect(-9, 3, 5, 8);
  x.fillRect(4, 3, 5, 8);
  x.fillStyle = '#f2f2f2';
  x.fillRect(-10, -23, 20, 3);
  x.fillRect(-9, 15, 18, 3.5);
  x.fillStyle = '#ffd400';
  x.beginPath();
  x.arc(0, -1, 2.4, 0, 7);
  x.fill();
  x.restore();
}

let TEX = null;
let FV = null;
const trkTang = pos => {
  const i = Math.floor(pos / segL) % N;
  const j = (i + 1) % N;
  return Math.atan2(MY[j] - MY[i], MX[j] - MX[i]);
};
const camBgOff = () => {
  const tg = trkTang(s.pos);
  const ca = s.ch === undefined ? tg + s.hd : s.ch;
  return -wrapA(ca - tg) * 305.58;
};
const trackAt = (f, off) => {
  const i = Math.floor(f);
  const u = f - i;
  const a = ((i % N) + N) % N;
  const b = (a + 1) % N;
  const t = Math.atan2(MY[b] - MY[a], MX[b] - MX[a]);
  return [
    MX[a] + (MX[b] - MX[a]) * u - Math.sin(t) * off * 10 * MS,
    MY[a] + (MY[b] - MY[a]) * u + Math.cos(t) * off * 10 * MS,
    t
  ];
};
const hexABGR = c => {
  const r = parseInt(c.substr(1, 2), 16);
  const g = parseInt(c.substr(3, 2), 16);
  const b = parseInt(c.substr(5, 2), 16);
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
};

function buildTex(GG, RD, RB, key) {
  let mnx = 1e9;
  let mny = 1e9;
  let mxx = -1e9;
  let mxy = -1e9;
  for (let i = 0; i < N; i++) {
    mnx = Math.min(mnx, MX[i]);
    mxx = Math.max(mxx, MX[i]);
    mny = Math.min(mny, MY[i]);
    mxy = Math.max(mxy, MY[i]);
  }
  const pad = 10;
  const S = Math.min(2400 / (mxx - mnx + 2 * pad), 1700 / (mxy - mny + 2 * pad));
  const w = Math.ceil((mxx - mnx + 2 * pad) * S);
  const h = Math.ceil((mxy - mny + 2 * pad) * S);
  const rw = 10 * MS;
  const c2 = document.createElement('canvas');
  c2.width = w;
  c2.height = h;
  const g = c2.getContext('2d');
  g.fillStyle = GG[0];
  g.fillRect(0, 0, w, h);
  g.setTransform(S, 0, 0, S, -(mnx - pad) * S, -(mny - pad) * S);
  g.lineJoin = 'round';
  g.lineCap = 'butt';
  const path = (a, b, off) => {
    g.beginPath();
    for (let i = a; i <= b; i++) {
      const q = trackAt(i, off || 0);
      i === a ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]);
    }
  };
  const dash = (lw, c1, c2_) => {
    g.lineWidth = lw;
    g.strokeStyle = c1;
    g.stroke();
    g.setLineDash([.5, .5]);
    g.strokeStyle = c2_;
    g.stroke();
    g.setLineDash([]);
  };
  const pz0 = PIT_IN;
  const pz1 = PIT_IN + 110;
  const pz2 = PIT_IN + PIT_LEN - 35;
  const pz3 = PIT_IN + PIT_LEN;
  path(pz3, pz0 + N);
  dash(2.4 * rw, RB[0], RB[1]);
  path(pz1, pz2);
  dash(2.4 * rw, RB[0], RB[1]);
  [[pz0, pz1], [pz2, pz3]].forEach(r => {
    path(r[0], r[1], -1.08);
    dash(.2 * rw, RB[0], RB[1]);
  });
  path(0, N);
  g.lineWidth = 2 * rw;
  g.strokeStyle = RD[0];
  g.stroke();
  path(0, N);
  g.lineWidth = .07;
  g.setLineDash([.9, 1.5]);
  g.strokeStyle = 'rgba(235,235,235,.75)';
  g.stroke();
  g.setLineDash([]);
  {
    g.fillStyle = '#3a3a40';
    g.beginPath();
    const inn = [];
    const out = [];
    for (let z = 0; z <= PIT_LEN; z += 2) {
      const r = Math.min(1, z / 110, (PIT_LEN - z) / 30);
      const a = 1 + .18 * r;
      const o = a + .85 * r;
      inn.push(trackAt(PIT_IN + z, a));
      out.push(trackAt(PIT_IN + z, o));
    }
    inn.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]));
    for (let i = out.length - 1; i >= 0; i--) {
      g.lineTo(out[i][0], out[i][1]);
    }
    g.fill();
  }
  {
    const a = trackAt(0, -1);
    const b = trackAt(0, 1);
    g.strokeStyle = '#fff';
    g.lineWidth = .5;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
    g.strokeStyle = '#111';
    g.setLineDash([.25, .25]);
    g.stroke();
    g.setLineDash([]);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  const id = g.getImageData(0, 0, w, h);
  TEX = {
    u32: new Uint32Array(id.data.buffer),
    w,
    h,
    S,
    ox: mnx - pad,
    oy: mny - pad,
    key,
    gc: hexABGR(GG[0])
  };
}

function freeView(GG, RD, RB, T, TH, ti) {
  const key = track + ':' + ti + ':' + N;
  if (!TEX || TEX.key !== key) {
    buildTex(GG, RD, RB, key);
  }
  const f = 300;
  const Hc = 1.8;
  const back = 4.6;
  const i0 = s.pos / segL;
  const rw = 10 * MS;
  const tp = (s.lap - 1) * L + s.pos;
  const tdir = Math.cos(s.hd) >= 0 ? 1 : -1;
  const cq = trackAt(i0, s.px);
  const carx = cq[0];
  const cary = cq[1];
  const phi = cq[2] + s.hd;
  const ch = s.ch === undefined ? phi : s.ch;
  const fx = Math.cos(ch);
  const fy = Math.sin(ch);
  const rx = -fy;
  const ry = fx;
  const camx = carx - fx * back;
  const camy = cary - fy * back;
  const Hh = H - HZ;
  if (!FV || FV.h !== Hh) {
    const im = x.createImageData(W, Hh);
    FV = { im, u32: new Uint32Array(im.data.buffer), h: Hh };
  }
  const u = FV.u32;
  const tx = TEX.u32;
  const tw = TEX.w;
  const th = TEX.h;
  const S = TEX.S;
  const ox = TEX.ox;
  const oy = TEX.oy;
  const gc = TEX.gc;
  let o = 0;
  for (let r = 0; r < Hh; r++) {
    const z = f * Hc / (r + .5);
    const k = z / f;
    let wx = camx + fx * z - rx * (W / 2) * k;
    let wy = camy + fy * z - ry * (W / 2) * k;
    const sx = rx * k;
    const sy = ry * k;
    for (let xx = 0; xx < W; xx++) {
      const px = ((wx - ox) * S) | 0;
      const py = ((wy - oy) * S) | 0;
      u[o++] = (px >= 0 && py >= 0 && px < tw && py < th) ? tx[py * tw + px] : gc;
      wx += sx;
      wy += sy;
    }
  }
  x.putImageData(FV.im, 0, HZ);
  const ents = [];
  const proj = (mx, my) => {
    const dx = mx - camx;
    const dy = my - camy;
    const zc = dx * fx + dy * fy;
    if (zc < .7) {
      return null;
    }
    return { sx: W / 2 + f * (dx * rx + dy * ry) / zc, sy: HZ + f * Hc / zc, zc };
  };
  for (let i = Math.floor(i0) - 60; i <= Math.floor(i0) + 170; i++) {
    const dl = DEC[((i % N) + N) % N];
    if (!dl) {
      continue;
    }
    for (const d of dl) {
      const q = trackAt(i, d.x);
      const pr = proj(q[0], q[1]);
      if (!pr || pr.sx < -60 || pr.sx > W + 60) {
        continue;
      }
      const uu = f * rw * .15 / pr.zc;
      if (uu < 1.1) {
        continue;
      }
      ents.push({ z: pr.zc, draw: () => drawDec(d, pr.sx, pr.sy, uu, TH.sc, ti) });
    }
  }
  for (const it of s.items) {
    if (it.got) {
      continue;
    }
    let rel = ((it.z / segL - i0) % N + N) % N;
    if (rel > N / 2) {
      rel -= N;
    }
    if (Math.abs(rel) > 170) {
      continue;
    }
    const q = trackAt(i0 + rel, it.x);
    const pr = proj(q[0], q[1]);
    if (!pr) {
      continue;
    }
    ents.push({
      z: pr.zc,
      draw: () => {
        x.fillStyle = ['#ffd400', '#3ddc5a', '#2fd0ff'][it.t];
        x.beginPath();
        x.arc(pr.sx, pr.sy - 6 * back / pr.zc, 5 * back / pr.zc + 1, 0, 7);
        x.fill();
      }
    });
  }
  for (const oo of s.cars) {
    if (oo.out || tdir * (oo.t - tp) <= 0) {
      continue;
    }
    let rel = (((oo.t - tp) / segL) % N + N) % N;
    if (rel > N / 2) {
      rel -= N;
    }
    if (Math.abs(rel) > 170) {
      continue;
    }
    const q = trackAt(i0 + rel, oo.x);
    const pr = proj(q[0], q[1]);
    if (!pr) {
      continue;
    }
    ents.push({
      z: pr.zc,
      draw: () => {
        const sc = back / pr.zc;
        x.save();
        x.translate(pr.sx, pr.sy);
        x.scale(sc, sc);
        car3d(0, 0, wrapA(q[2] - ch), false, oo.col);
        x.restore();
      }
    });
  }
  if (s.sc > 0 && s.scA > .01) {
    let rel = ((((s.scT - tp) / segL) % N) + N) % N;
    if (rel > N / 2) {
      rel -= N;
    }
    if (Math.abs(rel) < 170) {
      const q = trackAt(i0 + rel, s.scX);
      const pr = proj(q[0], q[1]);
      if (pr) {
        ents.push({
          z: pr.zc,
          draw: () => {
            const sc = back / pr.zc;
            x.globalAlpha = s.scA;
            x.save();
            x.translate(pr.sx, pr.sy);
            x.scale(sc, sc);
            car3d(0, 0, wrapA(q[2] - ch), false, '#c8cdd3');
            x.restore();
            x.globalAlpha = 1;
          }
        });
      }
    }
  }
  {
    const pr = proj(carx, cary);
    if (pr) {
      ents.push({
        z: pr.zc,
        draw: () => {
          if (!(s.hit <= 0 || s.spinT > 0 || ((s.hit * 12 | 0) % 2))) {
            return;
          }
          const sc = back / pr.zc;
          x.save();
          x.translate(pr.sx, pr.sy);
          x.scale(sc, sc);
          car3d(0, 0, wrapA(phi - ch) + s.rot * 2.2 + s.spA, s.drs);
          x.restore();
        }
      });
    }
  }
  ents.sort((a, b) => b.z - a.z).forEach(e => e.draw());
}

function sideView(GG, RD, RB, T, TH, ti) {
  const F = 218;
  const HC = 1954;
  const CL = 5457;
  const yAt = d => HZ + F * HC / d;
  const posS = s.pos / segL;
  const iC = Math.floor(posS);
  const tp = (s.lap - 1) * L + s.pos;
  const dN = CL - roadW * 1.15;
  const dF = CL + roadW * 1.15;
  const yN = yAt(dN);
  const yF = yAt(dF);
  const sxAt = (idx, k) => W / 2 + (idx - posS) * segL * k;
  const dec = side => {
    for (let i = iC - 30; i <= iC + 30; i++) {
      const dl = DEC[((i % N) + N) % N];
      if (!dl) {
        continue;
      }
      for (const d of dl) {
        if ((d.x > 0) !== (side > 0)) {
          continue;
        }
        const dist = CL - d.x * roadW;
        if (dist < 900) {
          continue;
        }
        const k = F / dist;
        const sx = sxAt(i, k);
        if (sx < -80 || sx > W + 80) {
          continue;
        }
        drawDec(d, sx, yAt(dist), k * roadW * .15, TH.sc, ti);
      }
    }
  };
  dec(-1);
  x.fillStyle = RD[0];
  x.fillRect(0, yF, W, yN - yF);
  const edge = (dA, dB) => {
    const yA = yAt(dA);
    const yB = yAt(dB);
    const k = F / ((dA + dB) / 2);
    for (let i = iC - 34; i <= iC + 34; i++) {
      const sx = sxAt(i, k);
      if (sx < -40 || sx > W + 40) {
        continue;
      }
      x.fillStyle = (i % 2) ? RB[0] : RB[1];
      x.fillRect(sx, Math.min(yA, yB), segL * k + 1, Math.abs(yA - yB) + 1);
    }
  };
  edge(CL - roadW * 1.15, CL - roadW);
  edge(CL + roadW, CL + roadW * 1.15);
  {
    const yy = yAt(CL);
    const k = F / CL;
    x.fillStyle = 'rgba(235,235,235,.7)';
    for (let i = iC - 34; i <= iC + 34; i += 2) {
      const sx = sxAt(i, k);
      if (sx < -40 || sx > W + 40) {
        continue;
      }
      x.fillRect(sx, yy - 1, segL * k * .6, 2);
    }
  }
  {
    const rel = (((0 - iC) % N) + N) % N;
    const r2 = rel > N / 2 ? rel - N : rel;
    if (Math.abs(r2) < 30) {
      const k = F / CL;
      const sx = sxAt(iC + r2, k);
      const hh = (yN - yF) / 6;
      x.fillStyle = '#fff';
      x.fillRect(sx, yF, segL * k * .9, yN - yF);
      x.fillStyle = '#111';
      for (let j = 0; j < 6; j++) {
        x.fillRect(sx + (j % 2) * segL * k * .45, yF + j * hh, segL * k * .45, hh);
      }
    }
  }
  if (s.wet > .05) {
    x.fillStyle = rgbaH(T.sky[1], .12 * s.wet);
    x.fillRect(0, yF, W, yN - yF);
  }
  const ents = [];
  const dCar = Math.max(1400, CL - s.px * roadW);
  ents.push({
    d: dCar,
    draw: () => {
      const sc = Math.min(1.15, .62 * CL / dCar);
      x.save();
      x.translate(W / 2, yAt(dCar));
      x.scale(sc, sc);
      car3d(0, 0, Math.PI / 2 + s.hd + s.rot * 2.2 + s.spA, s.drs);
      x.restore();
    }
  });
  for (const o of s.cars) {
    if (o.out) {
      continue;
    }
    const df = ((o.t - tp + L / 2) % L + L) % L - L / 2;
    const dist = Math.max(1400, CL - o.x * roadW);
    const sx = W / 2 + df * F / dist;
    if (sx < -90 || sx > W + 90) {
      continue;
    }
    ents.push({
      d: dist,
      draw: () => {
        const sc = .56 * CL / dist;
        x.save();
        x.translate(sx, yAt(dist));
        x.scale(sc, sc);
        car3d(0, 0, Math.PI / 2, false, o.col);
        x.restore();
      }
    });
  }
  for (const it of s.items) {
    if (it.got) {
      continue;
    }
    const df = ((it.z - s.pos + L / 2) % L + L) % L - L / 2;
    const dist = CL - it.x * roadW;
    const sx = W / 2 + df * F / dist;
    if (sx < -20 || sx > W + 20) {
      continue;
    }
    ents.push({
      d: dist,
      draw: () => {
        x.fillStyle = ['#ffd400', '#3ddc5a', '#2fd0ff'][it.t];
        x.beginPath();
        x.arc(sx, yAt(dist) - 5, 5, 0, 7);
        x.fill();
      }
    });
  }
  ents.sort((p, q) => q.d - p.d).forEach(e => e.draw());
  dec(1);
}

function topView(GG, RD, RB, T, TH, ti) {
  const S = 26;
  const cxS = W / 2;
  const cyS = H * .64;
  const i0 = s.pos / segL;
  const ii = Math.floor(i0);
  const fr = i0 - ii;
  const rw = 10 * MS;
  const tp = (s.lap - 1) * L + s.pos;
  const P = i => {
    i = ((i % N) + N) % N;
    return [MX[i], MY[i]];
  };
  const ap = P(ii);
  const bp = P(ii + 1);
  const cxm = ap[0] + (bp[0] - ap[0]) * fr;
  const cym = ap[1] + (bp[1] - ap[1]) * fr;
  const tang = Math.atan2(bp[1] - ap[1], bp[0] - ap[0]);
  const carx = cxm - Math.sin(tang) * s.px * rw;
  const cary = cym + Math.cos(tang) * s.px * rw;
  const phi = tang + s.hd;
  const R = -Math.PI / 2 - phi;
  const cR = Math.cos(R);
  const sR = Math.sin(R);
  const toS = (mx, my) => {
    const dx = (mx - carx) * S;
    const dy = (my - cary) * S;
    return [cxS + dx * cR - dy * sR, cyS + dx * sR + dy * cR];
  };
  const at = (f, off) => {
    const i = Math.floor(f);
    const u = f - i;
    const a = P(i);
    const b = P(i + 1);
    const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return [
      a[0] + (b[0] - a[0]) * u - Math.sin(t) * off * rw,
      a[1] + (b[1] - a[1]) * u + Math.cos(t) * off * rw,
      t
    ];
  };
  x.fillStyle = GG[0];
  x.fillRect(0, 0, W, H);
  x.save();
  x.translate(cxS, cyS);
  x.rotate(R);
  x.scale(S, S);
  x.translate(-carx, -cary);
  x.lineJoin = 'round';
  const r0 = ii - 70;
  const r1 = ii + 160;
  const path = () => {
    x.beginPath();
    for (let i = r0; i <= r1; i++) {
      const q = P(i);
      i === r0 ? x.moveTo(q[0], q[1]) : x.lineTo(q[0], q[1]);
    }
  };
  path();
  x.lineWidth = 2.4 * rw;
  x.strokeStyle = RB[0];
  x.stroke();
  x.setLineDash([.5, .5]);
  x.strokeStyle = RB[1];
  x.stroke();
  x.setLineDash([]);
  path();
  x.lineWidth = 2 * rw;
  x.strokeStyle = RD[0];
  x.stroke();
  path();
  x.lineWidth = .07;
  x.setLineDash([.9, 1.5]);
  x.strokeStyle = 'rgba(235,235,235,.75)';
  x.stroke();
  x.setLineDash([]);
  x.restore();
  {
    const rel = (((0 - ii) % N) + N) % N;
    const rl = rel > N / 2 ? rel - N : rel;
    if (rl > -70 && rl < 160) {
      const q1 = at(ii + rl, -1);
      const q2 = at(ii + rl, 1);
      const a1 = toS(q1[0], q1[1]);
      const a2 = toS(q2[0], q2[1]);
      x.strokeStyle = '#fff';
      x.lineWidth = 5;
      x.beginPath();
      x.moveTo(a1[0], a1[1]);
      x.lineTo(a2[0], a2[1]);
      x.stroke();
      x.strokeStyle = '#111';
      x.lineWidth = 5;
      x.setLineDash([4, 4]);
      x.stroke();
      x.setLineDash([]);
    }
  }
  const cols = [
    '#1d6b2e', '#9a6a3c', '#7d7d86', '#5a6275', '#cfe0ea', '#2fa24a', '#c4452a', '#2b2125',
  ];
  for (let i = ii - 60; i <= ii + 150; i++) {
    const dl = DEC[((i % N) + N) % N];
    if (dl) {
      for (const d of dl) {
        const q = at(i, d.x);
        const sp0 = toS(q[0], q[1]);
        if (sp0[0] < -20 || sp0[0] > W + 20 || sp0[1] < -20 || sp0[1] > H + 20) {
          continue;
        }
        if (d.t === 9) {
          x.fillStyle = '#8a2a2a';
          x.fillRect(sp0[0] - 8, sp0[1] - 5, 16, 10);
        }
        else if (TH.sc === 3) {
          x.fillStyle = cols[3];
          x.fillRect(sp0[0] - 6, sp0[1] - 6, 12, 12);
        }
        else {
          x.fillStyle = cols[TH.sc];
          x.beginPath();
          x.arc(sp0[0], sp0[1], 5.5, 0, 7);
          x.fill();
        }
      }
    }
  }
  for (const it of s.items) {
    if (it.got) {
      continue;
    }
    let rel = ((it.z / segL - i0) % N + N) % N;
    if (rel > N / 2) {
      rel -= N;
    }
    if (rel < -60 || rel > 150) {
      continue;
    }
    const q = at(i0 + rel, it.x);
    const p2 = toS(q[0], q[1]);
    x.fillStyle = ['#ffd400', '#3ddc5a', '#2fd0ff'][it.t];
    x.beginPath();
    x.arc(p2[0], p2[1], 4.5, 0, 7);
    x.fill();
  }
  for (const o of s.cars) {
    if (o.out) {
      continue;
    }
    let rel = (((o.t - tp) / segL) % N + N) % N;
    if (rel > N / 2) {
      rel -= N;
    }
    if (rel < -60 || rel > 150) {
      continue;
    }
    const q = at(i0 + rel, o.x);
    const p2 = toS(q[0], q[1]);
    topCar(p2[0], p2[1], q[2] + R + Math.PI / 2, o.col, .9);
  }
  if (s.sc > 0 && s.scA > .01) {
    let rel = ((((s.scT - tp) / segL) % N) + N) % N;
    if (rel > N / 2) {
      rel -= N;
    }
    if (rel > -60 && rel < 150) {
      const q = at(i0 + rel, s.scX);
      const p2 = toS(q[0], q[1]);
      x.globalAlpha = s.scA;
      topCar(p2[0], p2[1], q[2] + R + Math.PI / 2, '#ff9d00', 1.05);
      x.globalAlpha = 1;
    }
  }
  if (T.lights && lightsOn) {
    x.save();
    x.globalCompositeOperation = 'lighter';
    const gl = x.createLinearGradient(0, cyS - 10, 0, cyS - 125);
    gl.addColorStop(0, 'rgba(255,235,170,.3)');
    gl.addColorStop(1, 'rgba(255,235,170,0)');
    x.fillStyle = gl;
    x.beginPath();
    x.moveTo(cxS - 7, cyS - 20);
    x.lineTo(cxS - 48, cyS - 125);
    x.lineTo(cxS + 48, cyS - 125);
    x.lineTo(cxS + 7, cyS - 20);
    x.fill();
    x.restore();
  }
  if (s.hit <= 0 || s.spinT > 0 || ((s.hit * 12 | 0) % 2)) {
    topCar(cxS, cyS, s.spA + s.rot * .8, s.drs ? '#18c070' : '#e10600', 1);
  }
}

const CATALOG = [
  ['Sirius', 6.752, -16.72, -1.46, 'b'], ['Canopus', 6.399, -52.70, -0.74, 'y'],
  ['Rigil', 14.660, -60.83, -0.27, 'y'], ['Arcturus', 14.261, 19.18, -0.05, 'o'],
  ['Vega', 18.616, 38.78, 0.03, 'b'], ['Rigel', 5.242, -8.20, 0.13, 'b'],
  ['Procyon', 7.655, 5.22, 0.34, 'w'], ['Achernar', 1.629, -57.24, 0.46, 'b'],
  ['Betelgeuse', 5.919, 7.41, 0.42, 'r'], ['Hadar', 14.064, -60.37, 0.61, 'b'],
  ['Altair', 19.846, 8.87, 0.76, 'w'], ['Acrux', 12.443, -63.10, 0.76, 'b'],
  ['Aldebaran', 4.599, 16.51, 0.86, 'o'], ['Antares', 16.490, -26.43, 0.96, 'r'],
  ['Spica', 13.420, -11.16, 0.97, 'b'], ['Pollux', 7.755, 28.03, 1.14, 'o'],
  ['Fomalhaut', 22.961, -29.62, 1.16, 'w'], ['Mimosa', 12.795, -59.69, 1.25, 'b'],
  ['Regulus', 10.139, 11.97, 1.35, 'b'], ['Adhara', 6.977, -28.97, 1.5, 'b'],
  ['Castor', 7.577, 31.89, 1.58, 'w'], ['Gacrux', 12.519, -57.11, 1.63, 'r'],
  ['Shaula', 17.560, -37.10, 1.62, 'b'], ['Bellatrix', 5.419, 6.35, 1.64, 'b'],
  ['Elnath', 5.438, 28.61, 1.65, 'b'], ['Miaplacidus', 9.220, -69.72, 1.67, 'w'],
  ['Alnilam', 5.604, -1.20, 1.69, 'b'], ['Alnair', 22.137, -46.96, 1.74, 'b'],
  ['Alnitak', 5.679, -1.94, 1.77, 'b'], ['Regor', 8.158, -47.34, 1.75, 'b'],
  ['Sargas', 17.622, -43.00, 1.87, 'w'], ['Kaus Australis', 18.403, -34.38, 1.85, 'b'],
  ['Avior', 8.375, -59.51, 1.86, 'o'], ['Wezen', 7.140, -26.39, 1.83, 'w'],
  ['Atria', 16.811, -69.03, 1.92, 'o'], ['Peacock', 20.427, -56.74, 1.94, 'b'],
  ['Alsephina', 8.745, -54.71, 1.96, 'w'], ['Mirzam', 6.378, -17.96, 1.98, 'b'],
  ['Alphard', 9.460, -8.66, 2.0, 'o'], ['Algieba', 10.333, 19.84, 2.0, 'o'],
  ['Nunki', 18.921, -26.30, 2.05, 'b'], ['Menkent', 14.111, -36.37, 2.06, 'o'],
  ['Saiph', 5.796, -9.67, 2.06, 'b'], ['Denebola', 11.818, 14.57, 2.1, 'w'],
  ['Mintaka', 5.533, -0.30, 2.2, 'b'], ['Suhail', 9.133, -43.43, 2.2, 'o'],
  ['Aspidiske', 9.285, -59.28, 2.25, 'w'], ['Naos', 8.060, -40.00, 2.25, 'b'],
  ['Dschubba', 16.006, -22.62, 2.3, 'b'], ['\u03b5 Cen', 13.665, -53.47, 2.3, 'b'],
  ['\u03b1 Lup', 14.699, -47.39, 2.3, 'b'], ['\u03b7 Cen', 14.592, -42.16, 2.3, 'b'],
  ['\u03ba Sco', 17.708, -39.03, 2.4, 'b'], ['\u03b5 Sco', 16.836, -34.29, 2.3, 'o'],
  ['\u03b3 Cen', 12.692, -48.96, 2.2, 'w'], ['Aludra', 7.402, -29.30, 2.45, 'b'],
  ['Meissa', 5.585, 9.93, 3.3, 'b'], ['Ascella', 19.044, -29.88, 2.6, 'w'],
  ['Kaus Media', 18.350, -29.83, 2.7, 'o'], ['Kaus Borealis', 18.466, -25.42, 2.8, 'o'],
  ['Alnasl', 18.097, -30.42, 2.98, 'o'], ['Tau Sgr', 19.116, -27.67, 3.3, 'o'],
  ['Phi Sgr', 18.761, -26.99, 3.2, 'b'], ['Imai', 12.252, -58.75, 2.8, 'b'],
  ['\u03b5 Cru', 12.354, -60.40, 3.6, 'o'], ['Graffias', 16.090, -19.81, 2.6, 'b'],
  ['\u03c0 Sco', 15.981, -26.11, 2.9, 'b'], ['\u03bc1 Sco', 16.864, -38.05, 3.0, 'b'],
  ['\u03b62 Sco', 16.909, -42.36, 3.6, 'o'], ['\u03b91 Sco', 17.793, -40.13, 3.0, 'w'],
  ['Lesath', 17.512, -37.30, 2.7, 'b'], ['\u03b6 Cen', 13.925, -47.29, 2.55, 'b'],
  ['\u03b4 Cen', 12.139, -50.72, 2.6, 'b'], ['\u03b9 Cen', 13.343, -36.71, 2.75, 'w'],
  ['\u03b8 Car', 10.716, -64.39, 2.7, 'b'], ['\u03ba Vel', 9.369, -55.01, 2.5, 'b'],
  ['Gienah', 12.263, -17.54, 2.6, 'b'], ['Algorab', 12.498, -16.52, 2.95, 'w'],
  ['Kraz', 12.573, -23.40, 2.65, 'o'], ['Minkar', 12.169, -22.62, 3.0, 'o'],
  ['\u03b2 TrA', 15.919, -63.43, 2.85, 'w'], ['\u03b3 TrA', 15.315, -68.68, 2.9, 'b'],
  ['\u03b2 Gru', 22.711, -46.88, 2.1, 'o'], ['Zubenelgenubi', 14.848, -16.04, 2.75, 'w'],
  ['Zubeneschamali', 15.283, -9.38, 2.6, 'b'], ['\u03b2 Lup', 14.975, -43.13, 2.7, 'b'],
  ['Phact', 5.661, -34.07, 2.65, 'w'], ['\u03b1 Tuc', 22.308, -60.26, 2.86, 'o'],
  ['\u03b1 Hyi', 1.980, -61.57, 2.86, 'w'], ['\u03b2 Hyi', 0.429, -77.25, 2.8, 'y'],
  ['\u03c3 Oct', 21.147, -88.96, 5.4, 'w'],
];
const SPN = {
  Sirius: 'Sirio',
  Canopus: 'Canopo',
  Rigil: '\u03b1 Centauri',
  Arcturus: 'Arturo',
  Vega: 'Vega',
  Rigel: 'Rigel',
  Procyon: 'Proci\u00f3n',
  Achernar: 'Achernar',
  Betelgeuse: 'Betelgeuse',
  Hadar: 'Hadar',
  Altair: 'Altair',
  Acrux: 'Acrux',
  Aldebaran: 'Aldebar\u00e1n',
  Antares: 'Antares',
  Spica: 'Espiga',
  Pollux: 'P\u00f3lux',
  Fomalhaut: 'Fomalhaut',
  Mimosa: 'Mimosa',
  Regulus: 'R\u00e9gulo',
  Adhara: 'Adhara',
  Gacrux: 'Gacrux',
  Shaula: 'Shaula',
  Miaplacidus: 'Miaplacidus',
  Alnilam: 'Alnilam',
  Alnair: 'Alnair',
  Alnitak: 'Alnitak',
  Regor: 'Regor'
};
const CONSTL = [
  ['Cruz del Sur', [['Acrux', 'Gacrux'], ['Mimosa', 'Imai']]],
  ['Ori\u00f3n', [['Betelgeuse', 'Meissa'], ['Meissa', 'Bellatrix'], ['Betelgeuse', 'Alnitak'], ['Bellatrix', 'Mintaka'], ['Alnitak', 'Alnilam'], ['Alnilam', 'Mintaka'], ['Alnitak', 'Saiph'], ['Mintaka', 'Rigel']]],
  ['Escorpio', [['Graffias', 'Dschubba'], ['Dschubba', 'Antares'], ['Dschubba', '\u03c0 Sco'], ['Antares', '\u03b5 Sco'], ['\u03b5 Sco', '\u03bc1 Sco'], ['\u03bc1 Sco', '\u03b62 Sco'], ['\u03b62 Sco', 'Sargas'], ['Sargas', '\u03b91 Sco'], ['\u03b91 Sco', '\u03ba Sco'], ['\u03ba Sco', 'Shaula'], ['Shaula', 'Lesath']]],
  ['Sagitario', [['Alnasl', 'Kaus Media'], ['Kaus Media', 'Kaus Borealis'], ['Kaus Borealis', 'Phi Sgr'], ['Phi Sgr', 'Nunki'], ['Nunki', 'Tau Sgr'], ['Tau Sgr', 'Ascella'], ['Ascella', 'Kaus Australis'], ['Kaus Australis', 'Alnasl'], ['Kaus Media', 'Ascella']]],
  ['Can Mayor', [['Sirius', 'Mirzam'], ['Sirius', 'Adhara'], ['Adhara', 'Wezen'], ['Wezen', 'Aludra'], ['Sirius', 'Wezen']]],
  ['Centauro', [['Rigil', 'Hadar'], ['Hadar', '\u03b5 Cen'], ['\u03b5 Cen', '\u03b6 Cen'], ['\u03b6 Cen', '\u03b7 Cen'], ['\u03b7 Cen', 'Menkent'], ['Menkent', '\u03b9 Cen'], ['Hadar', '\u03b3 Cen'], ['\u03b3 Cen', '\u03b4 Cen']]],
  ['Falsa Cruz', [['Avior', 'Aspidiske'], ['Aspidiske', '\u03ba Vel'], ['\u03ba Vel', 'Alsephina'], ['Alsephina', 'Avior']]],
  ['Cuervo', [['Gienah', 'Algorab'], ['Algorab', 'Kraz'], ['Kraz', 'Minkar'], ['Minkar', 'Gienah']]],
  ['Tri\u00e1ngulo Austral', [['Atria', '\u03b2 TrA'], ['\u03b2 TrA', '\u03b3 TrA'], ['\u03b3 TrA', 'Atria']]],
];
const eq2hor = (raH, decD, lstH) => {
  const f = -34.6 * Math.PI / 180;
  const d = decD * Math.PI / 180;
  const H0 = (lstH - raH) * 15 * Math.PI / 180;
  return [
    Math.atan2(-Math.cos(d) * Math.sin(H0), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H0)),
    Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H0))
  ];
};
const gal2eq = (l, b) => {
  const L0 = l * Math.PI / 180;
  const B = b * Math.PI / 180;
  const dG = 27.12825 * Math.PI / 180;
  const lN = 122.93192 * Math.PI / 180;
  const sd = Math.sin(B) * Math.sin(dG) + Math.cos(B) * Math.cos(dG) * Math.cos(lN - L0);
  const yy = Math.cos(B) * Math.sin(lN - L0);
  const xx = Math.sin(B) * Math.cos(dG) - Math.cos(B) * Math.sin(dG) * Math.cos(lN - L0);
  const ra = 192.85948 + Math.atan2(yy, xx) * 180 / Math.PI;
  return [((ra % 360) + 360) % 360 / 15, Math.asin(sd) * 180 / Math.PI];
};
let SKY = null;

function buildSky() {
  const lst = (race * 3.3 + 18) % 24;
  const az0 = (race * 1.9) % 6.2832;
  let sd = 4242 + race * 17;
  const r = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
  const g = () => r() + r() + r() - 1.5;
  const P = (ra, dec) => {
    const h = eq2hor(ra, dec, lst);
    const alt = h[1] * 180 / Math.PI;
    return { x: (((h[0] - az0) * 305.58) % 1920 + 1920) % 1920, y: HZ - alt * 2.25, alt };
  };
  const sk = {
    cat: [],
    idx: {},
    stars: [],
    mw: [],
    lines: []
  };
  CATALOG.forEach((c, i) => {
    const q = P(c[1], c[2]);
    sk.cat.push({
      n: c[0],
      x: q.x,
      y: q.y,
      alt: q.alt,
      m: c[3],
      c: c[4]
    });
    sk.idx[c[0]] = i;
  });
  CONSTL.forEach(gr => {
    const segs = [];
    let sx = 0;
    let sy = 0;
    let n = 0;
    gr[1].forEach(pr => {
      const a = sk.cat[sk.idx[pr[0]]];
      const b = sk.cat[sk.idx[pr[1]]];
      segs.push([a, b]);
      sx += a.x + b.x;
      sy += a.y + b.y;
      n += 2;
    });
    sk.lines.push({ n: gr[0], segs, cx: sx / n, cy: sy / n });
  });
  for (let i = 0; i < 650; i++) {
    const az = r() * 6.2832;
    const alt = Math.asin(r()) * 180 / Math.PI;
    if (alt > 58) {
      continue;
    }
    const m = Math.pow(r(), 2.4);
    sk.stars.push({
      x: (((az - az0) * 305.58) % 1920 + 1920) % 1920,
      y: HZ - alt * 2.25,
      b: .3 + .6 * m,
      s: m > .8 ? 1.7 : m > .4 ? 1.3 : 1,
      c: r(),
      ph: r() * 6.28
    });
  }
  const mww = l => {
    const d = ((l + 180) % 360 + 360) % 360 - 180;
    return .25 + .75 * Math.exp(-(d / 60) * (d / 60));
  };
  for (let l = 0; l < 360; l += 2) {
    const e = gal2eq(l, 0);
    const q = P(e[0], e[1]);
    sk.mw.push({
      x: q.x,
      y: q.y,
      alt: q.alt,
      w: mww(l),
      l
    });
  }
  for (let i = 0; i < 6500; i++) {
    let l;
    do {
      l = r() * 360;
    } while (r() > mww(l));
    const b = g() * 12 * (.55 + .6 * mww(l));
    const e = gal2eq(l, b);
    const q = P(e[0], e[1]);
    if (q.alt < .5 || q.alt > 58) {
      continue;
    }
    sk.stars.push({
      x: q.x,
      y: q.y,
      b: .16 + .5 * r() * mww(l),
      s: .8,
      c: r(),
      ph: r() * 6.28
    });
  }
  sk.cl = [];
  for (let i = 0; i < 420; i++) {
    let l;
    do {
      l = r() * 360;
    } while (r() > mww(l));
    const e = gal2eq(l, g() * 9);
    const q = P(e[0], e[1]);
    if (q.alt > -2 && q.alt < 58) {
      sk.cl.push({ x: q.x, y: q.y, r: 9 + r() * 24, a: .04 + .1 * r() * mww(l) });
    }
  }
  sk.dust = [];
  for (let i = 0; i < 55; i++) {
    const l = -25 + r() * 80;
    const e = gal2eq((l + 360) % 360, g() * 3);
    const q = P(e[0], e[1]);
    if (q.alt > -2 && q.alt < 58) {
      sk.dust.push({ x: q.x, y: q.y, r: 5 + r() * 8, a: .22 + .25 * r() });
    }
  }
  sk.neb = [
    [10.75, -59.9, 11, '255,140,170'], [18.06, -24.4, 8, '255,160,190'],
    [5.59, -5.4, 5, '190,170,255'], [13.45, -47.5, 4, '255,240,215'],
    [0.40, -72.1, 3.5, '255,240,215'], [17.9, -23.0, 6, '255,150,180'],
  ].map(q => {
    const pp = P(q[0], q[1]);
    return { x: pp.x, y: pp.y, r: q[2], c: q[3] };
  });
  sk.lmc = P(5.39, -69.75);
  sk.smc = P(0.877, -72.8);
  sk.coal = P(12.5, -63);
  return sk;
}

const SCOL = {
  b: '175,200,255',
  w: '255,255,255',
  y: '255,244,205',
  o: '255,205,150',
  r: '255,165,135'
};

function drawStars() {
  if (!SKY) {
    SKY = buildSky();
  }
  const sk = SKY;
  const t = performance.now() / 1000;
  const cl = 1 - .88 * (s.wet || 0);
  if (cl < .04) {
    return;
  }
  const mxp = (((700 + bg) % 1920) + 1920) % 1920 - 200;
  const myp = 36;
  const vx = xp => {
    const v = (((xp + bg) % 1920) + 1920) % 1920;
    return v > 1880 ? v - 1920 : v;
  };
  const ag = x.createLinearGradient(0, HZ - 55, 0, HZ);
  ag.addColorStop(0, 'rgba(60,90,120,0)');
  ag.addColorStop(1, 'rgba(70,100,130,' + (.16 * cl) + ')');
  x.fillStyle = ag;
  x.fillRect(0, HZ - 55, W, 55);
  x.save();
  x.lineCap = 'round';
  for (const ps of [[70, .05], [42, .08], [20, .12], [9, .12]]) {
    for (let i = 0; i < sk.mw.length - 1; i++) {
      const a = sk.mw[i];
      const b = sk.mw[i + 1];
      if (a.alt < -6 || b.alt < -6) {
        continue;
      }
      const xa = vx(a.x);
      const xb = vx(b.x);
      if (Math.abs(xa - xb) > 200 || (xa > W + 50 && xb > W + 50) || (xa < -50 && xb < -50)) {
        continue;
      }
      const w = (a.w + b.w) / 2;
      const wm = Math.max(0, w - .7) * 2;
      x.strokeStyle = 'rgba(' + (165 + 90 * wm | 0) + ',' + (180 + 55 * wm | 0) + ',' + (255 - 50 * wm | 0) + ',' + (ps[1] * w * cl) + ')';
      x.lineWidth = ps[0] * (.7 + .5 * w);
      x.beginPath();
      x.moveTo(xa, a.y);
      x.lineTo(xb, b.y);
      x.stroke();
    }
  }
  x.strokeStyle = 'rgba(5,8,20,' + (.2 * cl) + ')';
  x.lineWidth = 4;
  x.beginPath();
  {
    let on = false;
    for (const q of sk.mw) {
      const ll = q.l > 180 ? q.l - 360 : q.l;
      if (ll < -25 || ll > 45) {
        on = false;
        continue;
      }
      const xx = vx(q.x);
      if (xx < -30 || xx > W + 30) {
        on = false;
        continue;
      }
      const yy = q.y - 5 + Math.sin(q.l * .8) * 2;
      on ? x.lineTo(xx, yy) : x.moveTo(xx, yy);
      on = true;
    }
  }
  x.stroke();
  x.restore();
  for (const q of sk.cl) {
    const xx = vx(q.x);
    if (xx < -30 || xx > W + 30) {
      continue;
    }
    const gr = x.createRadialGradient(xx, q.y, 0, xx, q.y, q.r);
    gr.addColorStop(0, 'rgba(200,212,255,' + (q.a * cl) + ')');
    gr.addColorStop(1, 'rgba(200,212,255,0)');
    x.fillStyle = gr;
    x.beginPath();
    x.arc(xx, q.y, q.r, 0, 7);
    x.fill();
  }
  {
    const bq = sk.mw[0];
    const bx = vx(bq.x);
    if (bx > -60 && bx < W + 60 && bq.alt > -10) {
      const gr = x.createRadialGradient(bx, bq.y, 2, bx, bq.y, 56);
      gr.addColorStop(0, 'rgba(255,236,205,' + (.3 * cl) + ')');
      gr.addColorStop(1, 'rgba(255,236,205,0)');
      x.fillStyle = gr;
      x.beginPath();
      x.arc(bx, bq.y, 56, 0, 7);
      x.fill();
    }
  }
  for (const q of sk.neb) {
    const xx = vx(q.x);
    if (xx < -30 || xx > W + 30) {
      continue;
    }
    const gr = x.createRadialGradient(xx, q.y, 0, xx, q.y, q.r);
    gr.addColorStop(0, 'rgba(' + q.c + ',' + (.35 * cl) + ')');
    gr.addColorStop(1, 'rgba(' + q.c + ',0)');
    x.fillStyle = gr;
    x.beginPath();
    x.arc(xx, q.y, q.r, 0, 7);
    x.fill();
  }
  for (const q of sk.dust) {
    const xx = vx(q.x);
    if (xx < -20 || xx > W + 20) {
      continue;
    }
    const gr = x.createRadialGradient(xx, q.y, 0, xx, q.y, q.r);
    gr.addColorStop(0, 'rgba(4,6,16,' + (q.a * cl) + ')');
    gr.addColorStop(1, 'rgba(4,6,16,0)');
    x.fillStyle = gr;
    x.beginPath();
    x.arc(xx, q.y, q.r, 0, 7);
    x.fill();
  }
  {
    const cs = sk.coal;
    const cxs = vx(cs.x);
    if (cxs > -40 && cxs < W + 40) {
      const gr = x.createRadialGradient(cxs, cs.y, 1, cxs, cs.y, 11);
      gr.addColorStop(0, 'rgba(4,6,16,' + (.5 * cl) + ')');
      gr.addColorStop(1, 'rgba(4,6,16,0)');
      x.fillStyle = gr;
      x.beginPath();
      x.arc(cxs, cs.y, 11, 0, 7);
      x.fill();
    }
  }
  for (const q of [[sk.lmc, 16], [sk.smc, 9]]) {
    const xx = vx(q[0].x);
    if (xx > -30 && xx < W + 30) {
      const gr = x.createRadialGradient(xx, q[0].y, 1, xx, q[0].y, q[1]);
      gr.addColorStop(0, 'rgba(205,220,255,' + (.2 * cl) + ')');
      gr.addColorStop(1, 'rgba(205,220,255,0)');
      x.fillStyle = gr;
      x.beginPath();
      x.arc(xx, q[0].y, q[1], 0, 7);
      x.fill();
    }
  }
  if (mxp > -80 && mxp < W + 80) {
    const hg = x.createRadialGradient(mxp, myp, 8, mxp, myp, 70);
    hg.addColorStop(0, 'rgba(210,225,255,' + (.16 * cl) + ')');
    hg.addColorStop(1, 'rgba(210,225,255,0)');
    x.fillStyle = hg;
    x.beginPath();
    x.arc(mxp, myp, 70, 0, 7);
    x.fill();
  }
  for (const q of sk.stars) {
    const sx = vx(q.x);
    if (sx < -2 || sx > W || q.y > HZ) {
      continue;
    }
    const ext = Math.min(1, (HZ - q.y) / (HZ * .4));
    const tw = .78 + (.22 + .25 * (1 - ext)) * Math.sin(t * (2 + q.c * 3) + q.ph);
    let a = q.b * cl * ext * tw;
    const dm = Math.hypot(sx - mxp, q.y - myp);
    a *= Math.min(1, .3 + dm / 120);
    if (a < .03) {
      continue;
    }
    const col = q.c < .15 ? '255,200,160' : q.c < .35 ? '200,215,255' : '255,255,255';
    x.fillStyle = 'rgba(' + col + ',' + Math.min(1, a) + ')';
    x.fillRect(sx, q.y, q.s, q.s);
  }
  for (const c of sk.cat) {
    const sx = vx(c.x);
    if (sx < -6 || sx > W + 6 || c.y > HZ || c.alt < .5) {
      continue;
    }
    const ext = Math.min(1, (HZ - c.y) / (HZ * .4));
    const tw = .9 + .1 * Math.sin(t * (2 + (c.m + 2) % 1 * 3) + c.x);
    const dm = Math.hypot(sx - mxp, c.y - myp);
    const a = Math.min(1, 1.2 - c.m * .13) * cl * ext * tw * Math.min(1, .35 + dm / 110);
    if (a < .05) {
      continue;
    }
    const sz = c.m < 0 ? 3.2 : c.m < 1 ? 2.7 : c.m < 2 ? 2.2 : c.m < 3 ? 1.7 : 1.2;
    const col = SCOL[c.c];
    {
      const gl = x.createRadialGradient(sx + sz / 2, c.y + sz / 2, 0, sx + sz / 2, c.y + sz / 2, sz * 3.4);
      gl.addColorStop(0, 'rgba(' + col + ',' + (a * .45) + ')');
      gl.addColorStop(1, 'rgba(' + col + ',0)');
      x.fillStyle = gl;
      x.beginPath();
      x.arc(sx + sz / 2, c.y + sz / 2, sz * 3.4, 0, 7);
      x.fill();
    }
    x.fillStyle = 'rgba(' + col + ',' + a + ')';
    x.fillRect(sx, c.y, sz, sz);
    if (c.m < 1.7) {
      x.strokeStyle = 'rgba(' + col + ',' + (a * .35) + ')';
      x.lineWidth = .6;
      x.beginPath();
      x.moveTo(sx - sz * 2.2, c.y + sz / 2);
      x.lineTo(sx + sz * 3.2, c.y + sz / 2);
      x.moveTo(sx + sz / 2, c.y - sz * 2.2);
      x.lineTo(sx + sz / 2, c.y + sz * 3.2);
      x.stroke();
    }
  }
  if (showLines) {
    x.strokeStyle = 'rgba(150,180,255,' + (.12 * cl) + ')';
    x.lineWidth = .7;
    x.beginPath();
    for (const gr of sk.lines) {
      for (const sg of gr.segs) {
        const xa = vx(sg[0].x);
        const xb = vx(sg[1].x);
        if (Math.abs(xa - xb) > 200 || (xa < -20 && xb < -20) || (xa > W + 20 && xb > W + 20) || (sg[0].y > HZ && sg[1].y > HZ)) {
          continue;
        }
        x.moveTo(xa, Math.min(sg[0].y, HZ));
        x.lineTo(xb, Math.min(sg[1].y, HZ));
      }
    }
    x.stroke();
    x.font = 'bold 10px "Courier New"';
    x.textAlign = 'center';
    for (const gr of sk.lines) {
      const xx = vx(gr.cx);
      if (xx > 14 && xx < W - 14 && gr.cy < HZ - 8) {
        x.fillStyle = 'rgba(0,0,0,' + (.55 * cl) + ')';
        x.fillText(gr.n, xx + 1, gr.cy + 17);
        x.fillStyle = 'rgba(185,205,255,' + (.62 * cl) + ')';
        x.fillText(gr.n, xx, gr.cy + 16);
      }
    }
    x.font = '9px "Courier New"';
    x.textAlign = 'left';
    for (const c of sk.cat) {
      const nm = SPN[c.n];
      if (!nm || c.m > 1.7) {
        continue;
      }
      const xx = vx(c.x);
      if (xx > 6 && xx < W - 30 && c.y < HZ - 4) {
        x.fillStyle = 'rgba(0,0,0,' + (.5 * cl) + ')';
        x.fillText(nm, xx + 7, c.y - 3);
        x.fillStyle = 'rgba(235,240,255,' + (.6 * cl) + ')';
        x.fillText(nm, xx + 6, c.y - 4);
      }
    }
  }
  const per = 24;
  const ph = t % per;
  if (ph < .7 && cl > .5) {
    const k2 = Math.floor(t / per);
    const sx0 = ((k2 * 97) % 320) + 60;
    const sy0 = ((k2 * 53) % 60) + 10;
    const pr = ph / .7;
    x.strokeStyle = 'rgba(255,255,255,' + (.8 * (1 - pr) * cl) + ')';
    x.lineWidth = 1.2;
    x.beginPath();
    x.moveTo(sx0 + pr * 140, sy0 + pr * 70);
    x.lineTo(sx0 + pr * 140 - 34 * (1 - pr * .3), sy0 + pr * 70 - 17 * (1 - pr * .3));
    x.stroke();
  }
}

let SH = null;
let CARD = .32;

function genItems() {
  const a = [];
  for (let i = 0; i < 20; i++) {
    const r = Math.random();
    a.push({
      z: segL * (90 + Math.random() * (N - 220)),
      x: Math.random() * 1.5 - .75,
      t: r < .55 ? 0 : r < .8 ? 1 : 2,
      got: false
    });
  }
  return a;
}

function pop(t, c) {
  s.pop = { t: 1.2, txt: t, c: c };
}

function saveG() {
  try {
    localStorage.setItem('f1cr', cr);
    localStorage.setItem('f1up', JSON.stringify(U));
  }
  catch (e) { }
}

function buy(i) {
  const u = UPG[i];
  const l = U[u.k];
  if (l < 3 && cr >= UCOST[l]) {
    cr -= UCOST[l];
    U[u.k]++;
    saveG();
  }
}

try {
  nUn = Math.max(1, Math.min(TRACKS.length, +localStorage.getItem('f1n') || (localStorage.getItem('f1u') === '1' ? 2 : 1)));
}

catch (e) { }

function init() {
  race++;
  SKY = null;
  menu = true;
  pitMode = false;
  stage = 0;
  stand = false;
  qScreen = false;
  qAsk = false;
  if (ch) {
    track = Math.min(ch.round, TRACKS.length - 1);
  }
  else if (forceT != null) {
    track = forceT;
  }
  setTrack(track);
  const R = race > 1 && Math.random() < .4;
  s = {
    camR: 1,
    flipT: 0,
    flipTo: 1,
    flipped: true,
    drs: false,
    drsAv: false,
    drsReq: false,
    wr: 0,
    hd: 0,
    sprk: [],
    cd: 0,
    tmp: 60,
    rf: {},
    rad: { t: 0 },
    spinT: 0,
    spinD: 1,
    spinN: 1,
    spA: 0,
    ovT: 0,
    spCD: 0,
    ov: 0,
    q: false,
    scPlan: Math.random() < .55,
    scAt: 25 + Math.random() * 100,
    scDone: false,
    sc: 0,
    scT: 0,
    nit: 50,
    items: genItems(),
    pop: { t: 0 },
    slip: false,
    rot: 0,
    hp: maxHp(),
    rain: R,
    wet: R ? 1 : 0,
    sv: 0,
    skT: 2,
    ban: { t: 0 },
    chg: Math.random() < .45,
    chgT: 40 + Math.random() * 90,
    r2: Math.random(),
    laps: [],
    pit: false,
    pitT: 0,
    wear: 0,
    pos: 0,
    v: 0,
    px: 0,
    tt: 0,
    lap: 1,
    lapT: 0,
    score: 0,
    hit: 0,
    over: false,
    flash: 0,
    place: 20,
    cars: []
  };
  for (let i = 0; i < 19; i++) {
    s.cars.push({
      t: segL * (10 + i * 7),
      x: i % 2 ? .45 : -.45,
      v: MAX * (.6 + Math.random() * .16),
      col: ['#2a6cff', '#ffd400', '#18b84a', '#ff7a00', '#b04cff'][i % 5]
    });
  }
}

init();
addEventListener('keydown', e => {
  const K = e.key.toLowerCase();
  snd.init();
  if (K === 'm') {
    snd.on = !snd.on;
  }
  if (qAsk) {
    if (K === 'enter' || K === 'q' || K === ' ') {
      doQuali();
    }
    if (K === 'escape' || K === 'n' || K === 's') {
      skipQuali();
    }
    e.preventDefault();
    return;
  }
  if (paused) {
    if (K === 'p' || K === 'enter' || K === ' ') {
      paused = false;
    }
    if (K === 'r') {
      paused = false;
      init();
    }
    e.preventDefault();
    return;
  }
  if (K === 'p' && !menu && !shop && !stand && !qScreen && !s.over) {
    paused = true;
    e.preventDefault();
    return;
  }
  if (qScreen) {
    if (K === 'enter' || K === ' ') {
      startRace();
    }
    e.preventDefault();
    return;
  }
  if (K === 'escape' && s.q && !menu && !shop && !stand) {
    s.lapT = 999;
    qualiDone();
    e.preventDefault();
    return;
  }
  if (stand) {
    if (K === 'enter' || K === ' ') {
      nextScreen();
    }
    e.preventDefault();
    return;
  }
  if (shop) {
    if (K === 'arrowup') {
      shopSel = (shopSel + 4) % 5;
    }
    if (K === 'arrowdown') {
      shopSel = (shopSel + 1) % 5;
    }
    if (K === 'enter' || K === ' ') {
      buy(shopSel);
    }
    if (K === 'escape' || K === 'u' || K === 'backspace') {
      shop = false;
      s.hp = maxHp();
    }
    e.preventDefault();
    return;
  }
  if (menu) {
    if (K === 'u' && !pitMode) {
      shop = true;
      e.preventDefault();
      return;
    }
    if (stage === 0 && !pitMode) {
      if (K === 'c' && !ch) {
        mode = (mode + 1) % 4;
      }
      if (K === 'escape' && ch) {
        ch = null;
        mode = 0;
      }
      if (!ch && forceT == null && K >= '1' && K <= '9' && +K <= nUn) {
        setTrack(+K - 1);
      }
      if (K === 'arrowleft' || K === 'arrowup') {
        toggleTrack(-1);
      }
      if (K === 'arrowright' || K === 'arrowdown' || K === 't') {
        toggleTrack(1);
      }
      if (K === 'enter' || K === ' ') {
        goTires();
      }
      e.preventDefault();
      return;
    }
    if (K === 'escape' || K === 'backspace') {
      if (!pitMode) {
        stage = 0;
      }
      e.preventDefault();
      return;
    }
    if (K >= '1' && K <= '6') {
      sel = +K - 1;
    }
    const nT = TIRES.length;
    if (K === 'arrowleft') {
      sel = (sel + nT - 1) % nT;
    }
    if (K === 'arrowright') {
      sel = (sel + 1) % nT;
    }
    if (K === 'enter' || K === ' ') {
      pickTire(sel);
    }
    e.preventDefault();
    return;
  }
  k[K] = 1;
  if (K === 'e' && !e.repeat) {
    s.drsReq = true;
  }
  if (K === 'l') {
    lightsOn = !lightsOn;
  }
  if (K === 'k') {
    showLines = !showLines;
  }
  if (K === 'v' && !e.repeat) {
    camMode = CAMNEXT[camMode];
    pop(CAMNAMES[camMode], '#fff');
  }
  if (s.pitT > 0 && !e.repeat && (K === ' ' || K === 'enter')) {
    s.pitHit = true;
  }
  if (K === 'enter' && s.over) {
    nextScreen();
  }
  if (K === ' ') {
    e.preventDefault();
  }
});
addEventListener('keyup', e => k[e.key.toLowerCase()] = 0);

function touch(e) {
  snd.init();
  const r = c.getBoundingClientRect();
  if (paused) {
    if (e.type === 'touchstart') {
      paused = false;
    }
    e.preventDefault();
    return;
  }
  if (qAsk) {
    if (e.type === 'touchstart') {
      const qx = (e.touches[0].clientX - r.left) / r.width;
      if (qx < .5) {
        doQuali();
      }
      else {
        skipQuali();
      }
    }
    e.preventDefault();
    return;
  }
  if (qScreen) {
    if (e.type === 'touchstart') {
      startRace();
    }
    e.preventDefault();
    return;
  }
  if (stand) {
    if (e.type === 'touchstart') {
      nextScreen();
    }
    e.preventDefault();
    return;
  }
  if (shop) {
    if (e.type === 'touchstart') {
      const t0 = e.touches[0];
      const py = (t0.clientY - r.top) / r.height;
      if (py > .88) {
        shop = false;
        s.hp = maxHp();
      }
      else {
        const i = Math.floor((py * H - 50) / 40);
        if (i >= 0 && i < 5) {
          shopSel = i;
          buy(i);
        }
      }
    }
    e.preventDefault();
    return;
  }
  if (menu) {
    if (e.type === 'touchstart') {
      const px = (e.touches[0].clientX - r.left) / r.width;
      const py = (e.touches[0].clientY - r.top) / r.height;
      if (stage === 0 && !pitMode && px < .25 && py > .1 && py < .15) {
        snd.on = !snd.on;
      }
      else if (stage === 0 && !pitMode && px < .25 && py >= .15 && py < .3) {
        if (!ch) {
          mode = (mode + 1) % 4;
        }
      }
      else if (py < .12 && px > .78 && !pitMode) {
        shop = true;
      }
      else if (stage === 0 && !pitMode) {
        if (py > .84) {
          goTires();
        }
        else if (px < .25) {
          toggleTrack(-1);
        }
        else if (px > .75) {
          toggleTrack(1);
        }
        else {
          goTires();
        }
      }
      else if (py > .88) {
        if (!pitMode) {
          stage = 0;
        }
      }
      else if (py > .2) {
        pickTire(Math.min(TIRES.length - 1, Math.floor(px * TIRES.length)));
      }
    }
    e.preventDefault();
    return;
  }
  if (e.type === 'touchstart' && (e.touches[0].clientX - r.left) / r.width > .38 && (e.touches[0].clientX - r.left) / r.width < .6 && (e.touches[0].clientY - r.top) / r.height < .07) {
    camMode = CAMNEXT[camMode];
    pop(CAMNAMES[camMode], '#fff');
    e.preventDefault();
    return;
  }
  if (e.type === 'touchstart' && (e.touches[0].clientX - r.left) / r.width > .72 && (e.touches[0].clientY - r.top) / r.height < .07 && !s.over) {
    paused = true;
    e.preventDefault();
    return;
  }
  if (s.pitT > 0) {
    if (e.type === 'touchstart') {
      s.pitHit = true;
    }
    e.preventDefault();
    return;
  }
  k.tl = k.tr = k.tt = k.arrowdown = 0;
  k.hb = e.touches.length >= 2 ? 1 : 0;
  for (const p of e.touches) {
    const px = (p.clientX - r.left) / r.width;
    const py = (p.clientY - r.top) / r.height;
    if (px < .2 && py < .18) {
      if (e.type === 'touchstart') {
        s.drsReq = true;
      }
    }
    else if (px < .2 && py < .3) {
      if (e.type === 'touchstart') {
        lightsOn = !lightsOn;
      }
    }
    else if (py < .3) {
      k.tt = 1;
    }
    else if (py > .85) {
      k.arrowdown = 1;
    }
    else if (px < .5) {
      k.tl = 1;
    }
    else {
      k.tr = 1;
    }
  }
  if (e.type === 'touchstart' && e.touches.length && s.over) {
    nextScreen();
  }
  e.preventDefault();
}

['touchstart', 'touchmove', 'touchend'].forEach(n => c.addEventListener(n, touch, { passive: false }));

function step(dt) {
  if (s.over || menu || qScreen || qAsk || paused) {
    return;
  }
  if (s.cd > 0) {
    s.cd -= dt;
    const lit = Math.min(5, Math.floor((s.cd0 - s.cd) / .5));
    if (lit > (s.litPrev || 0)) {
      s.litPrev = lit;
      snd.beep(600, .08, 'square', .12);
    }
    if (s.cd <= 0) {
      s.cd = 0;
      snd.go();
    }
    return;
  }
  if (s.pitT > 0) {
    s.pm = (s.pm || 0) + dt * 1.7;
    if (s.pitHit && s.pm < .25) {
      s.pitHit = false;
    }
    const tri = Math.abs(((s.pm % 2) + 2) % 2 - 1);
    if (s.pitHit && !s.pitJudged) {
      s.pitJudged = true;
      if (tri > .38 && tri < .62) {
        s.pitT = Math.min(s.pitT, .5);
        radio('¡Parada perfecta!');
      }
      else {
        s.pitT += .8;
        radio('Mala parada: +0.8 s');
      }
    }
    s.pitT -= dt;
    if (s.pitT <= 0) {
      snd.go();
    }
    s.tt += dt;
    s.lapT += dt;
    {
      const tq = (s.lap - 1) * L + s.pos;
      for (const o of s.cars) {
        rstep(o, tq, dt);
      }
    }
    s.v = 0;
    return;
  }
  const wantT = k[' '] || k.tt;
  const turbo = wantT && s.nit > 0;
  s.nit = Math.max(0, Math.min(100, s.nit + (turbo ? -28 : 7) * dt));
  s.tb = turbo;
  let top = (turbo ? TURBO : MAX) * (s.rain ? tire.wsp : tire.sp) * (1 - .18 * s.wear * s.wear) * (.9 + .1 * tireF()) * (1 + .04 * U.eng - .012 * U.wing) * (.8 + .2 * Math.min(1, s.hp / maxHp() * 2)) * (s.slip ? 1.07 : 1) * (s.drs ? 1.12 : 1);
  if (s.sc > 0) {
    const tp0 = (s.lap - 1) * L + s.pos;
    let gm = s.scAge >= 4 ? s.scT - tp0 : 1e9;
    for (const o of s.cars) {
      if (!o.out) {
        const dd = o.t - tp0;
        if (dd > 0 && dd < gm) {
          gm = dd;
        }
      }
    }
    const gs = gm / segL;
    top = Math.min(top, s.scAge < 4 ? MAX * .45 : MAX * (.388 + .34 * Math.max(0, Math.min(1, (gs - 8) / 30))));
  }
  const lock = s.spinT > 0;
  const acc = !lock && (k.arrowup || k.w || k.tl || k.tr || k.tt);
  const brk = lock || k.arrowdown || k.s;
  s.v += (acc ? MAX / 3.5 * (s.rain ? tire.wsp : tire.sp) * (1 + .08 * U.eng) : brk ? (s.v > 0 ? -MAX / 1.5 * (1 + .25 * U.brk) : -MAX / 3.5) : (s.v > 0 ? -MAX / 6 : MAX / 6)) * dt;
  const zi = (Math.floor(s.pos / segL) - PIT_IN + N) % N;
  const zin = zi < PIT_LEN;
  const ramp = Math.min(1, zi / 110, (PIT_LEN - zi) / 30);
  const lane = zin && s.camR > 0 && s.px > .97 + .18 * ramp && s.px < 1.05 + 1.03 * ramp;
  if (!zin) {
    s.pitDone = false;
  }
  if (!zin || s.px < 1.05) {
    s.inPit = false;
  }
  else if (lane) {
    s.inPit = true;
  }
  if (s.inPit) {
    if (s.v > MAX * .3) {
      s.v -= MAX * 1.5 * dt;
    }
  }
  else if (Math.abs(s.px) > 1 && s.v > MAX / 4) {
    s.v -= MAX * .7 * (1 - .15 * U.sus) * dt;
  }
  if (s.v > top) {
    s.v -= MAX * .4 * dt;
  }
  if (brk && !lock && s.v <= 60) {
    s.stopT = (s.stopT || 0) + dt;
  }
  else if (!brk || s.v > 200) {
    s.stopT = 0;
  }
  s.v = Math.max((s.stopT > .35 || s.v < -1) ? -MAX * .2 : 0, s.v);
  if (lock && s.v < 0) {
    s.v = 0;
  }
  const sp = Math.abs(s.v) / MAX;
  const off = Math.abs(s.px) > 1;
  const mv = Math.min(1, Math.abs(s.v) / 1500);
  const dxp = dt * 2 * Math.max(sp, off ? .42 : 0) * mv;
  const cur = segs[Math.floor(s.pos / segL) % N];
  const tf = tireF();
  const mvw = Math.min(1, Math.abs(s.v) / 1500);
  const wF = 2.2 * mvw * (.12 * sp + .2 * Math.min(6, s.ov) + (brk && !lock && sp > .15 ? sp * sp : 0) + (acc ? (sp < .35 ? .25 * (1 - sp / .35) : .08 * sp) : 0) + Math.abs(Math.sin(s.hd)) * 1.6 * sp + ((k.shift || k.z || k.hb) && !lock ? .6 * sp : 0) + (lock ? sp : 0) + (off ? .25 * sp : 0) + (s.tb ? .15 : 0));
  s.wr = (s.wr || 0) + (wF - (s.wr || 0)) * Math.min(1, dt * 2);
  s.wear = Math.min(1, s.wear + (s.rain ? tire.ww : tire.w) * (1 - .1 * U.sus) * (1 + Math.max(0, s.tmp - tire.tw[1]) / 25) * dt * wF);
  const gr = (s.rain ? tire.wgr : tire.gr) * (1 - .35 * Math.pow(s.wear, 1.5)) * (1 + .07 * U.wing) * tf;
  const dir = lock ? 0 : ((k.arrowright || k.d || k.tr) ? 1 : 0) - ((k.arrowleft || k.a || k.tl) ? 1 : 0);
  const cmR = s.camR;
  const cBase = cmR < 0 ? Math.PI : 0;
  const hr0 = wrapA(s.hd - cBase);
  const hb = !lock && (k.shift || k.z || k.hb);
  const free = !lock && (hb || Math.abs(hr0) > .9);
  let hr = hr0;
  if (free) {
    hr += dir * (.9 + 1.7 * Math.min(1, sp * 2.5)) * dt;
    if (hb && sp > .2) {
      s.v *= 1 - .3 * dt;
    }
  }
  else {
    hr *= Math.max(0, 1 - 5 * dt);
  }
  s.hd = wrapA(hr + cBase);
  {
    const ti3 = Math.floor(s.pos / segL) % N;
    const tj = (ti3 + 1) % N;
    const phC = Math.atan2(MY[tj] - MY[ti3], MX[tj] - MX[ti3]) + s.hd;
    if (s.ch === undefined) {
      s.ch = phC;
    }
    s.ch += wrapA(phC - s.ch) * Math.min(1, dt * 3.5);
  }
  if (s.flipT > 0) {
    s.flipT -= dt;
    bg += 960 * dt / .5;
    if (!s.flipped && s.flipT <= .25) {
      s.camR = s.flipTo;
      s.flipped = true;
    }
  }
  else if (!lock && ((cmR > 0 && Math.abs(wrapA(s.hd)) > 2.0) || (cmR < 0 && Math.abs(wrapA(s.hd)) < 1.1))) {
    s.flipT = .5;
    s.flipTo = -cmR;
    s.flipped = false;
  }
  s.px += (free ? 0 : cmR * dir * dxp * 1.2 * (.7 + .3 * gr) * (off ? 1.7 : 1)) - dxp * sp * cur * .25 / gr + s.v * Math.sin(s.hd) * dt / 2000 + (lock ? s.spinD * .45 * sp * dt : 0);
  s.px = Math.max(-2.2, Math.min(2.2, s.px));
  s.rot += (Math.max(-.22, Math.min(.22, dir * .12 + cmR * cur * .022 * sp + s.sv * .12)) - s.rot) * Math.min(1, dt * 8);
  {
    s.ov = Math.abs(cur) * sp * sp / gr + Math.abs(s.sv) * 2.5;
    {
      const ell = s.ov * .18 + Math.abs(Math.sin(s.hd)) * .8 + (brk ? .9 * sp : 0) + (acc ? .08 : 0);
      const tss = (s.rain ? 20 : 32) + 26 + 66 * Math.min(1.5, ell + .32 * sp) - 22 * s.wet + (tire.n === 'LLUVIA' && !s.rain ? 18 : 0);
      s.tmp += (tss - s.tmp) * Math.min(1, dt * .25);
    }
    s.spCD = Math.max(0, s.spCD - dt);
    if (lock) {
      s.spinT -= dt;
      const u = 1 - Math.max(0, s.spinT) / 1.7;
      s.spA = s.spinD * 6.2832 * s.spinN * (1 - Math.pow(1 - u, 2));
    }
    else {
      s.spA = 0;
      if (s.ov > 4.6 && s.v > MAX * .35 && s.spCD <= 0 && Math.abs(s.hd) < .5) {
        s.ovT += dt;
      }
      else {
        s.ovT = Math.max(0, s.ovT - dt * 1.5);
      }
      if (s.ovT > .7) {
        startSpin(cur >= 0 ? 1 : -1);
      }
    }
  }
  {
    const d = (s.rain && tire.n !== 'LLUVIA') ? 1 - tire.wgr : 0;
    if (d > 0 && sp > .3 && !s.inPit && (s.ov > 1.5 || (brk && sp > .5) || Math.abs(dir) > 0)) {
      s.skT -= dt * (1 + Math.abs(cur) * .35 + (brk ? 1 : 0));
      if (s.skT <= 0) {
        s.skT = 1 + Math.random() * 1.6;
        s.sv += (Math.random() < .5 ? -1 : 1) * (.25 + d * .8) * (.6 + Math.random() * .6);
      }
    }
    s.px += s.sv * dt;
    s.px = Math.max(-2.2, Math.min(2.2, s.px));
    s.sv *= Math.max(0, 1 - 3 * dt);
    if (Math.abs(s.sv) > .12) {
      s.v *= 1 - .25 * dt;
    }
  }
  if (s.inPit && zi > PIT_LEN - 35) {
    s.px += (.9 - s.px) * Math.min(1, dt * 4);
  }
  if (s.inPit && !s.pitDone && zi >= 138 && zi <= 142 && s.lap < LAPS && !s.q) {
    s.pitDone = true;
    s.v = 0;
    menu = true;
    pitMode = true;
    snd.pit();
    sel = TIRES.indexOf(tire);
  }
  bg -= ANG[Math.floor(s.pos / segL) % N] * (s.v * Math.cos(s.hd) * dt / segL) * 305.58;
  if (Math.abs(s.v) > 300) {
    const gi = Math.floor(s.pos / segL) % N;
    s.v -= (HY[(gi + 1) % N] - HY[gi]) / segL * (Math.cos(s.hd) >= 0 ? 1 : -1) * MAX * 1.6 * dt;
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
    if (best === null || s.lapT < best) {
      best = s.lapT;
      s.flash = 2.5;
      try {
        localStorage.setItem('f1b' + track, best);
      }
      catch (e) { }
    }
    s.lapT = 0;
  }
  const tp = (s.lap - 1) * L + s.pos;
  let ahead = 0;
  let sl = false;
  for (const o of s.cars) {
    rstep(o, tp, dt);
    if (o.bx !== undefined) {
      const wx = o.bx + Math.sin(o.t / 5000 + o.ph) * .32 + (o.av || 0);
      const dd = tp - o.t;
      let tgt = 0;
      if (dd > 0 && dd < 18 * segL && Math.abs(wx - s.px) < .55 && s.camR > 0) {
        tgt = (wx >= s.px ? 1 : -1) * .7;
        if (dd < 6 * segL && Math.abs(o.x - s.px) < .3) {
          o.cv = Math.min(o.cv, Math.max(0, s.v) * 1.03);
        }
      }
      o.av = (o.av || 0) + (tgt - (o.av || 0)) * Math.min(1, dt * 3);
      o.x = Math.max(-.92, Math.min(.92, o.bx + Math.sin(o.t / 5000 + o.ph) * .32 + o.av));
    }
    const diff = o.t - tp;
    const pd0 = o.pd;
    if (o.pd !== undefined && !s.q && !s.sc) {
      if (o.pd > 0 && diff <= 0 && diff > -6 * segL) {
        pop('Pasaste a ' + NAMES[s.cars.indexOf(o)] + '!', '#9f9');
      }
      else if (o.pd <= 0 && diff > 0 && diff < 6 * segL) {
        pop(NAMES[s.cars.indexOf(o)] + ' te pasa', '#f99');
      }
    }
    o.pd = diff;
    if (diff > 0) {
      ahead++;
      const dz = diff % L;
      if (dz > segL * 1.6 && dz < segL * 14 && Math.abs(o.x - s.px) < .3) {
        sl = true;
      }
      if (dz < segL * 1.6 && Math.abs(o.x - s.px) < .28 && s.hit <= 0) {
        if (pd0 !== undefined && pd0 <= segL * .3) {
          crashRear(o);
        }
        else {
          s.hit = 1;
          snd.crash();
          spark(24);
          const sv0 = s.v;
          o.cv *= .6;
          o.slow = 1.5;
          s.hp -= (6 + 22 * s.v / MAX) * (1 - .1 * U.arm);
          s.v = Math.min(s.v, o.v * .5);
          s.px += (s.px >= o.x ? 1 : -1) * .35;
          if (sv0 > MAX * .65 && sv0 > o.v * 1.7 && Math.random() < .45 && !lock) {
            startSpin(s.px >= o.x ? 1 : -1);
            s.v = Math.min(s.v, sv0 * .6);
          }
        }
      }
    }
    else if (Math.cos(s.hd) < 0 && diff > -segL * 1.6 && Math.abs(o.x - s.px) < .28 && s.hit <= 0 && !o.out && Math.abs(s.v) > 200) {
      crashHead(o);
    }
  }
  s.place = ahead + 1;
  s.slip = sl;
  if (s.chg && !s.q && s.tt > s.chgT) {
    s.chg = false;
    s.rain = !s.rain;
    snd.warn();
    radio(s.rain ? 'Llueve: pon neumáticos lluvia' : 'Para de llover: usa slicks');
    s.ban = {
      t: 4,
      txt: s.rain ? '¡EMPIEZA A LLOVER!' : '¡PARA LA LLUVIA!',
      c: s.rain ? '#7fc0ff' : '#ffd400'
    };
  }
  s.wet += ((s.rain ? 1 : 0) - s.wet) * Math.min(1, dt * .4);
  if (s.ban.t > 0) {
    s.ban.t -= dt;
  }
  {
    const idx = Math.floor(s.pos / segL) % N;
    const inZ = DRSZ.some(z => idx >= z[0] && idx <= z[1]);
    let near = false;
    if (!s.q && s.cars.length) {
      const lim = Math.max(Math.abs(s.v), MAX * .35);
      for (const o of s.cars) {
        const df = o.t - tp;
        if (df > 0 && df < lim) {
          near = true;
          break;
        }
      }
    }
    const ok = !s.q && s.lap >= 2 && s.camR > 0 && inZ && !s.rain && !(s.sc > 0) && Math.abs(s.hd) < .3 && s.cd <= 0 && !(s.spinT > 0);
    if (!ok || brk) {
      s.drs = false;
    }
    s.drsAv = ok && near;
    if (s.drsReq) {
      s.drsReq = false;
      if (s.drsAv && !s.drs) {
        s.drs = true;
        snd.beep(1000, .08, 'square', .1);
      }
    }
    if (s.drsAv && !s.drsMsg) {
      s.drsMsg = 1;
      radio('DRS disponible: pulsa E');
    }
    if (!inZ) {
      s.drsMsg = 0;
    }
  }
  {
    s.sprk.forEach(p => {
      p.t -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.c === 2 ? 260 : p.c ? -20 : 500) * dt;
    });
    s.sprk = s.sprk.filter(p => p.t > 0);
    if (Math.abs(s.px) > 1 && Math.abs(s.v) > MAX * .2 && Math.random() < .7) {
      spark(2, 1);
    }
    if (s.wet > .3 && Math.abs(s.v) > MAX * .25) {
      spray(Math.abs(s.v) > MAX * .7 ? 3 : 1);
    }
    if (Math.abs(Math.sin(s.hd)) > .25 && Math.abs(s.v) > MAX * .2) {
      smoke(2);
    }
    if (s.wet > .7) {
      s.ltT = (s.ltT === undefined ? 8 + Math.random() * 20 : s.ltT) - dt;
      if (s.ltT <= 0) {
        s.ltT = 15 + Math.random() * 30;
        s.fl = 1;
        setTimeout(() => snd.noise(1.4, .4, 180), 500 + Math.random() * 700);
      }
    }
    s.fl = Math.max(0, (s.fl || 0) - dt * 3);
  }
  if (s.rad.t > 0) {
    s.rad.t -= dt;
  }
  if (!s.q) {
    const rf = s.rf;
    if (s.wear > .7 && !rf.w) {
      rf.w = 1;
      radio('Neumáticos al 70%: ¿boxes?');
    }
    if (s.hp < maxHp() * .4 && !rf.h) {
      rf.h = 1;
      radio('Daños altos: boxes repara');
    }
    if (s.lap === LAPS && !rf.l) {
      rf.l = 1;
      radio('¡Última vuelta! ¡A fondo!');
    }
    if (s.tt > 8 && s.tt < 30 && !rf.f && (s.chg ? s.r2 < .8 : s.r2 < .2)) {
      rf.f = 1;
      radio(s.rain ? 'Podría parar la lluvia' : 'Pronostican lluvia pronto');
    }
    if (s.nit >= 99 && !rf.n && s.tt > 5) {
      rf.n = 1;
      radio('Nitro al máximo');
    }
    if (!rf.t1 && s.tmp > tire.tw[1] + 8 && s.tt > 10) {
      rf.t1 = 1;
      radio('Neumáticos sobrecalentados');
    }
    if (!rf.t2 && s.tmp < tire.tw[0] - 12 && s.tt > 25) {
      rf.t2 = 1;
      radio('Neumáticos fríos: caldea');
    }
    if ((s.wr || 0) > 2.4) {
      s.wrHi = (s.wrHi || 0) + dt;
    }
    else {
      s.wrHi = 0;
    }
    if (s.wrHi > 4 && !rf.cw) {
      rf.cw = 1;
      radio('Cuida los neumáticos: suaviza');
    }
  }
  if (!s.q && s.scPlan && !s.scDone && s.tt > s.scAt) {
    s.scDone = true;
    const w = Math.floor(Math.random() * s.cars.length);
    const vo = s.cars[w];
    vo.out = true;
    vo.t = -1e9;
    s.sc = 30 + Math.random() * 6;
    s.rf.scf = 0;
    s.scAge = 0;
    s.scSide = Math.random() < .5 ? -1 : 1;
    s.scSeen = false;
    s.scA = 0;
    s.scX = 2.4;
    s.ban = {
      t: 5,
      txt: '¡SAFETY CAR!',
      sub: 'Accidente: ' + NAMES[w] + ' · límite 150 km/h',
      c: '#ffd400'
    };
    snd.warn();
  }
  if (s.sc > 0) {
    s.sc -= dt;
    s.scAge += dt;
    {
      const ld = Math.max(tp, ...s.cars.map(o => o.t));
      const ap = Math.min(1, Math.max(0, (s.scAge - 4) / 1.6));
      const ex = Math.min(1, Math.max(0, s.sc / 2));
      const jn = Math.min(1, Math.max(0, (s.scAge - 4) / 2.5));
      s.scA = ap * ex;
      s.scX = s.scSide * 2.4 * ((1 - jn) + (1 - ex));
      if (s.scAge >= 4) {
        if (!s.scSeen) {
          s.scSeen = true;
          s.scT = ld + 30 * segL;
          radio('Safety car en pista');
        }
        else {
          s.scT += MAX * .4 * dt;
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
    }
    if (s.sc <= 0) {
      s.sc = 0;
      s.cars.forEach(o => o.tg = undefined);
      s.ban = { t: 3.5, txt: 'BANDERA VERDE', sub: '¡A correr!', c: '#3ddc5a' };
      snd.go();
    }
  }
  for (const it of s.items) {
    if (it.got) {
      continue;
    }
    const dz = (((it.z - s.pos) * (Math.cos(s.hd) >= 0 ? 1 : -1)) % L + L) % L;
    if (dz < segL * 4 && Math.abs(it.x - s.px) < .3) {
      it.got = true;
      if (it.t === 0) {
        cr += 25;
        saveG();
        pop('+25 cr', '#ffd400');
        snd.coin();
      }
      else if (it.t === 1) {
        s.hp = Math.min(maxHp(), s.hp + 20);
        pop('+20 vida', '#3ddc5a');
        snd.fix();
      }
      else {
        s.nit = Math.min(100, s.nit + 50);
        pop('+50 nitro', '#2fd0ff');
        snd.nitro();
      }
    }
  }
  if (s.pop.t > 0) {
    s.pop.t -= dt;
  }
  if (s.hp <= 0) {
    s.hp = 0;
    s.over = true;
    s.dnf = true;
    s.pay = 40;
    cr += 40;
    saveG();
    endRace(tp, true);
    snd.crash();
  }
  if (s.lap > LAPS) {
    s.lap = LAPS;
    s.over = true;
    s.pay = [600, 450, 350][s.place - 1] || (s.place <= 10 ? 200 : 100);
    cr += s.pay;
    saveG();
    endRace(tp, false);
    snd.fin();
    if (s.place <= 3 && track + 1 === nUn && nUn < TRACKS.length) {
      nUn++;
      s.newUnlock = true;
      if (!ch) {
        forceT = nUn - 1;
        try {
          localStorage.setItem('f1force', forceT);
        }
        catch (e) { }
      }
      try {
        localStorage.setItem('f1n', nUn);
      }
      catch (e) { }
    }
  }
}

function quad(x1, y1, w1, x2, y2, w2, col) {
  x.fillStyle = col;
  x.beginPath();
  x.moveTo(x1 - w1, y1);
  x.lineTo(x1 + w1, y1);
  x.lineTo(x2 + w2, y2);
  x.lineTo(x2 - w2, y2);
  x.fill();
}

function carSpr(cx, by, w, col) {
  const h = w * .55;
  x.fillStyle = '#000';
  x.fillRect(cx - w / 2, by - h * .6, w * .22, h * .6);
  x.fillRect(cx + w / 2 - w * .22, by - h * .6, w * .22, h * .6);
  x.fillStyle = col;
  x.fillRect(cx - w * .3, by - h * .75, w * .6, h * .6);
  x.fillRect(cx - w * .45, by - h, w * .9, h * .18);
  x.fillStyle = '#fff';
  x.fillRect(cx - w * .1, by - h * .85, w * .2, h * .2);
  x.fillStyle = '#222';
  x.fillRect(cx - w * .3, by - h * .2, w * .6, h * .1);
}

const fmt = t => t == null ? '--:--.-' : (t / 60 | 0) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(1);

function drawMap() {
  const X0 = W - MW - 6;
  const Y0 = 24;
  x.fillStyle = 'rgba(0,0,0,.6)';
  x.fillRect(X0, Y0, MW, MH);
  x.drawImage(mc, X0, Y0);
  for (const o of s.cars) {
    if (o.out) {
      continue;
    }
    const [a, b] = mp(Math.floor((o.t % L) / segL));
    x.fillStyle = o.col;
    x.fillRect(X0 + a - 1.5, Y0 + b - 1.5, 3, 3);
  }
  const fi = s.pos / segL;
  const i0 = Math.floor(fi);
  const f = fi - i0;
  const [a, b] = mp(i0);
  const [a2, b2] = mp(i0 + 1);
  const px = X0 + a + (a2 - a) * f;
  const py = Y0 + b + (b2 - b) * f;
  const ang = Math.atan2(b2 - b, a2 - a) + (s.hd || 0);
  x.fillStyle = 'rgba(255,255,255,' + (.25 + .25 * Math.sin(performance.now() / 150)) + ')';
  x.beginPath();
  x.arc(px, py, 7, 0, 7);
  x.fill();
  x.save();
  x.translate(px, py);
  x.rotate(ang);
  x.fillStyle = '#fff';
  x.strokeStyle = '#e10600';
  x.lineWidth = 1.5;
  x.beginPath();
  x.moveTo(6, 0);
  x.lineTo(-4, -4);
  x.lineTo(-2, 0);
  x.lineTo(-4, 4);
  x.closePath();
  x.fill();
  x.stroke();
  x.restore();
  x.fillStyle = '#fff';
  x.font = '9px "Courier New"';
  x.fillText('Vuelta ' + (((fi / N) * 100) | 0) + '%', X0 + 4, Y0 + MH - 3);
}

function draw() {
  const bgSave = bg;
  bg += camMode === 5 ? camBgOff() : [0, 960, 480, 0, 0][camMode];
  const chase = camMode < 2 || camMode === 4;
  const ti = (race - 1) % 3;
  const T = TOD[ti];
  const TH = TRACKS[track];
  const sh = (c, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.substr(i, 2), 16) * f).toString(16).padStart(2, '0')).join('');
  const GG = TH.g.map(c => sh(c, [1, .8, .35][ti]));
  const RD = TH.r.map(c => sh(c, [1, .85, .6][ti]));
  const MT = sh(TH.mt, [1, .8, .35][ti]);
  const RB = TH.rb;
  const g = x.createLinearGradient(0, 0, 0, HZ);
  g.addColorStop(0, T.sky[0]);
  g.addColorStop(1, T.sky[1]);
  x.fillStyle = g;
  x.fillRect(0, 0, W, HZ + 1);
  if (T.stars) {
    drawStars();
  }
  x.fillStyle = T.body.c;
  x.beginPath();
  x.arc((((700 + bg) % 1920) + 1920) % 1920 - 200, T.body.y, T.body.r, 0, 7);
  x.fill();
  x.fillStyle = MT;
  const hs = [30, 55, 40, 70, 35, 60, 45, 50, 65, 38, 52, 44];
  for (let i = 0; i < 12; i++) {
    const bx = (((i * 160 + bg) % 1920) + 1920) % 1920 - 160;
    const h = hs[i];
    if (TH.sc === 5 && i === 0) {
      x.fillStyle = sh('#1d7fc4', [1, .7, .25][ti]);
      x.fillRect(0, HZ - 12, W, 12);
      x.fillStyle = MT;
    }
    x.beginPath();
    x.moveTo(bx - 90, HZ);
    const sc = TH.sc;
    if (sc === 1) {
      x.lineTo(bx - 55, HZ - h * .8);
      x.lineTo(bx + 55, HZ - h * .8);
    }
    else if (sc === 2) {
      x.quadraticCurveTo(bx, HZ - h * 1.1, bx + 90, HZ);
    }
    else if (sc === 3) {
      x.lineTo(bx - 90, HZ - h * .9);
      x.lineTo(bx - 30, HZ - h * .9);
      x.lineTo(bx - 30, HZ - h * .5);
      x.lineTo(bx + 40, HZ - h * .5);
      x.lineTo(bx + 40, HZ - h * 1.2);
      x.lineTo(bx + 90, HZ - h * 1.2);
    }
    else if (sc === 5) {
      x.quadraticCurveTo(bx, HZ - h * .6, bx + 90, HZ);
    }
    else if (sc === 6) {
      [
        [-60, .9], [-45, .4], [-25, 1], [-5, .4], [15, .85], [35, .4], [60, .95],
      ].forEach(([dx, f]) => x.lineTo(bx + dx, HZ - h * f));
    }
    else {
      x.lineTo(bx, HZ - h * (sc === 4 ? 1.6 : sc === 7 ? 1.7 : 1));
    }
    x.lineTo(bx + 90, HZ);
    x.fill();
    if (sc === 4) {
      x.fillStyle = ti === 2 ? '#9aa8c8' : '#fff';
      x.beginPath();
      x.moveTo(bx - 22, HZ - h * 1.6 + h * .55);
      x.lineTo(bx, HZ - h * 1.6);
      x.lineTo(bx + 22, HZ - h * 1.6 + h * .55);
      x.fill();
      x.fillStyle = MT;
    }
    if (sc === 7) {
      x.fillStyle = '#ff6a00';
      x.fillRect(bx - 6, HZ - h * 1.7, 12, 4);
      x.fillStyle = MT;
    }
  }
  x.fillStyle = GG[0];
  x.fillRect(0, HZ, W, H - HZ);
  const cd = camMode === 1 ? -s.camR : s.camR;
  const LG = [];
  if (camMode === 2) {
    sideView(GG, RD, RB, T, TH, ti);
  }
  else if (camMode === 3) {
    topView(GG, RD, RB, T, TH, ti);
  }
  else if (camMode === 5) {
    freeView(GG, RD, RB, T, TH, ti);
  }
  else {
    const bi = Math.floor(s.pos / segL);
    const off0 = s.pos % segL;
    const off = cd > 0 ? off0 : segL - off0;
    const camHv = camMode === 4 ? 2400 : camH;
    const zB = camMode === 4 ? 1500 : 800;
    const hI = Math.floor(s.pos / segL);
    const camY = camHv + HY[hI % N] + (HY[(hI + 1) % N] - HY[hI % N]) * (off0 / segL);
    let xa = 0;
    let dx = cd > 0 ? -segs[bi % N] * (off / segL) : segs[bi % N] * (off / segL);
    const P = [];
    for (let n = 0; n < DRAW; n++) {
      const sg = cd > 0 ? (bi + n) % N : (((bi - n) % N) + N) % N;
      const z1 = n * segL - off + zB;
      const z2 = z1 + segL;
      const s1 = camD / z1;
      const s2 = camD / z2;
      const cx = cd * s.px * roadW;
      const e1 = cd > 0 ? HY[sg] : HY[(sg + 1) % N];
      const e2 = cd > 0 ? HY[(sg + 1) % N] : HY[sg];
      P.push({
        i: cd > 0 ? bi + n : sg,
        x1: W / 2 + s1 * (xa - cx) * W / 2,
        y1: HZ + s1 * (camY - e1) * (H - HZ) / 1.1,
        w1: s1 * roadW * W / 2,
        e1,
        s1,
        x2: W / 2 + s2 * (xa + dx - cx) * W / 2,
        y2: HZ + s2 * (camY - e2) * (H - HZ) / 1.1,
        w2: s2 * roadW * W / 2,
        e2,
        s2
      });
      xa += dx;
      dx += cd * segs[sg];
    }
    const by = {};
    const ib = {};
    const tp = (s.lap - 1) * L + s.pos;
    for (const o of s.cars) {
      if (o.out) {
        continue;
      }
      const diff = cd * (o.t - tp);
      if (diff <= 0) {
        continue;
      }
      const dz = diff % L + off;
      const n = Math.floor(dz / segL);
      if (n > 0 && n < DRAW - 1) {
        (by[n] = by[n] || []).push({ o, p: (dz % segL) / segL });
      }
    }
    for (const it of s.items) {
      if (it.got) {
        continue;
      }
      const dz = (((it.z - s.pos) * cd) % L + L) % L + off;
      const n = Math.floor(dz / segL);
      if (n > 0 && n < DRAW - 1) {
        (ib[n] = ib[n] || []).push({ it, p: (dz % segL) / segL });
      }
    }
    if (s.sc > 0 && s.scA > .01 && cd > 0) {
      const dz = (((s.scT - tp) % L) + L) + off;
      const n = Math.floor(dz / segL);
      if (n > 0 && n < DRAW - 1) {
        (by[n] = by[n] || []).push({ o: { x: s.scX, col: '#ff9d00', sc: 1, a: s.scA }, p: (dz % segL) / segL });
      }
    }
    for (let n = DRAW - 1; n >= 0; n--) {
      const p = P[n];
      const alt = (Math.floor(p.i / 3) % 2);
      if (p.y1 <= p.y2) {
        continue;
      }
      x.fillStyle = GG[alt ? 1 : 2];
      x.fillRect(0, p.y2, W, p.y1 - p.y2 + 1);
      if (p.e1 > 300) {
        x.fillStyle = 'rgba(6,10,22,' + Math.min(.55, p.e1 / 9000) + ')';
        x.fillRect(0, p.y2, W, p.y1 - p.y2 + 1);
      }
      {
        const zr = ((p.i - PIT_IN) % N + N) % N;
        if (zr < 110 || (zr > PIT_LEN - 35 && zr < PIT_LEN)) {
          quad(p.x1 - cd * p.w1 * 1.075, p.y1, p.w1 * .075, p.x2 - cd * p.w2 * 1.075, p.y2, p.w2 * .075, alt ? RB[0] : RB[1]);
        }
        else {
          quad(p.x1, p.y1, p.w1 * 1.15, p.x2, p.y2, p.w2 * 1.15, alt ? RB[0] : RB[1]);
        }
      }
      quad(p.x1, p.y1, p.w1, p.x2, p.y2, p.w2, RD[alt ? 0 : 1]);
      if (p.e1 > 700) {
        const kk = (H - HZ) / 1.1;
        const r1 = p.s1 * 420 * kk;
        const r2 = p.s2 * 420 * kk;
        for (const sd of [-1, 1]) {
          quad(p.x1 + sd * p.w1 * 1.19, p.y1 - r1, p.w1 * .04, p.x2 + sd * p.w2 * 1.19, p.y2 - r2, p.w2 * .04, '#dedee4');
        }
      }
      if (XO && TH.bridge) {
        const dl = ((p.i - XO.lo) % N + N) % N;
        const d2 = dl > N / 2 ? dl - N : dl;
        if (Math.abs(d2) <= 10) {
          const kk = (H - HZ) / 1.1;
          const B = TH.bridge;
          const ya1 = HZ + p.s1 * (camY - (p.e1 + B)) * kk;
          const ya2 = HZ + p.s2 * (camY - (p.e2 + B)) * kk;
          x.fillStyle = '#3c3c46';
          x.fillRect(0, Math.min(ya1, ya2), W, Math.abs(ya2 - ya1) + 1);
          x.fillStyle = '#8a8a94';
          x.fillRect(0, Math.min(ya1, ya2), W, 1.2);
          if (Math.abs(d2) <= 1) {
            for (const sd of [-1, 1]) {
              x.fillStyle = '#6a6a74';
              x.fillRect(p.x1 + sd * p.w1 * 1.5 - p.w1 * .07, Math.min(ya1, p.y1), p.w1 * .14, Math.abs(p.y1 - ya1));
            }
          }
        }
      }
      if (s.wet > .05) {
        quad(p.x1, p.y1, p.w1 * .98, p.x2, p.y2, p.w2 * .98, rgbaH(T.sky[1], .1 * s.wet));
        if (p.i % 11 < 3) {
          const po = (((p.i / 11) | 0) % 2 ? .28 : -.28);
          quad(p.x1 + p.w1 * po, p.y1, p.w1 * .3, p.x2 + p.w2 * po, p.y2, p.w2 * .3, rgbaH(T.sky[1], .32 * s.wet));
        }
      }
      {
        const z = ((p.i - PIT_IN) % N + N) % N;
        if (z < PIT_LEN) {
          const rr1 = Math.min(1, z / 110, (PIT_LEN - z) / 30);
          const rr2 = Math.min(1, (z + 1) / 110, (PIT_LEN - z - 1) / 30);
          const a1 = 1 + .18 * rr1;
          const a2 = 1 + .18 * rr2;
          const o1 = a1 + .85 * rr1;
          const o2 = a2 + .85 * rr2;
          quad(p.x1 + cd * p.w1 * (a1 + o1) / 2, p.y1, p.w1 * (o1 - a1) / 2, p.x2 + cd * p.w2 * (a2 + o2) / 2, p.y2, p.w2 * (o2 - a2) / 2, '#3a3a40');
          if (rr1 > .9) {
            quad(p.x1 + cd * p.w1 * (a1 + .03), p.y1, p.w1 * .03, p.x2 + cd * p.w2 * (a2 + .03), p.y2, p.w2 * .03, '#fff');
          }
          if (z >= 136 && z <= 142 && z % 2 == 0) {
            quad(p.x1 + cd * p.w1 * (a1 + o1) / 2, p.y1, p.w1 * (o1 - a1) / 2, p.x2 + cd * p.w2 * (a2 + o2) / 2, p.y2, p.w2 * (o2 - a2) / 2, '#ffd400');
          }
          if (z >= 95 && z <= 175) {
            quad(p.x1 + cd * p.w1 * 2.5, p.y1, p.w1 * .3, p.x2 + cd * p.w2 * 2.5, p.y2, p.w2 * .3, ['#c33', '#36c', '#3a3', '#e90'][Math.floor(z / 6) % 4]);
          }
        }
      }
      if (alt) {
        for (const lx of [-.33, .33]) {
          quad(p.x1 + p.w1 * lx, p.y1, p.w1 * .025, p.x2 + p.w2 * lx, p.y2, p.w2 * .025, '#ddd');
        }
      }
      if (p.i % N < 3) {
        for (let j = 0; j < 8; j++) {
          const o = (j + .5) / 4 - 1;
          quad(p.x1 + p.w1 * o, p.y1, p.w1 / 8, p.x2 + p.w2 * o, p.y2, p.w2 / 8, (j + p.i) % 2 ? '#111' : '#fff');
        }
      }
      {
        const dl = DEC[p.i % N];
        if (dl) {
          for (const d of dl) {
            const u = p.w1 * .15;
            if (u < 1.1) {
              continue;
            }
            const dcx = p.x1 + p.w1 * d.x * cd;
            if (dcx < -60 || dcx > W + 60) {
              continue;
            }
            drawDec(d, dcx, p.y1, u, TH.sc, ti);
          }
        }
      }
      if (ti === 2 && p.i % 4 === 0) {
        LG.push(p.x1 - p.w1 * 1.22, p.y1, Math.max(.8, p.w1 * .016), p.x1 + p.w1 * 1.22, Math.min(1, p.w1 / 70));
      }
      if (by[n]) {
        for (const { o, p: pc } of by[n]) {
          const cx = p.x1 + (p.x2 - p.x1) * pc + (p.w1 + (p.w2 - p.w1) * pc) * o.x * cd;
          const cy = p.y1 + (p.y2 - p.y1) * pc;
          const w = (p.w1 + (p.w2 - p.w1) * pc) * .32;
          if (o.sc) {
            x.globalAlpha = o.a;
            carSC(cx, cy, w * 1.12);
            x.globalAlpha = 1;
          }
          else {
            carSpr(cx, cy, w, o.col);
          }
        }
      }
      if (ib[n]) {
        for (const { it, p: pc } of ib[n]) {
          const cx = p.x1 + (p.x2 - p.x1) * pc + (p.w1 + (p.w2 - p.w1) * pc) * it.x * cd;
          const cy = p.y1 + (p.y2 - p.y1) * pc;
          const r = (p.w1 + (p.w2 - p.w1) * pc) * .06;
          const yy = cy - r * 1.1;
          if (it.t === 0) {
            x.fillStyle = '#ffd400';
            x.beginPath();
            x.arc(cx, yy, r, 0, 7);
            x.fill();
            x.fillStyle = '#b8860b';
            x.beginPath();
            x.arc(cx, yy, r * .55, 0, 7);
            x.fill();
          }
          else if (it.t === 1) {
            x.fillStyle = '#3ddc5a';
            x.fillRect(cx - r, yy - r, 2 * r, 2 * r);
            x.fillStyle = '#fff';
            x.fillRect(cx - r * .15, yy - r * .7, r * .3, r * 1.4);
            x.fillRect(cx - r * .7, yy - r * .15, r * 1.4, r * .3);
          }
          else {
            x.fillStyle = '#2fd0ff';
            x.beginPath();
            x.arc(cx, yy, r, 0, 7);
            x.fill();
            x.fillStyle = '#fff';
            x.beginPath();
            x.moveTo(cx + r * .2, yy - r * .8);
            x.lineTo(cx - r * .5, yy + r * .1);
            x.lineTo(cx, yy + r * .1);
            x.lineTo(cx - r * .2, yy + r * .8);
            x.lineTo(cx + r * .5, yy - r * .1);
            x.lineTo(cx, yy - r * .1);
            x.fill();
          }
        }
      }
    }
  }
  if (camMode !== 3) {
    const sc1 = T.sky[1];
    const fr = parseInt(sc1.substr(1, 2), 16);
    const fg2 = parseInt(sc1.substr(3, 2), 16);
    const fb = parseInt(sc1.substr(5, 2), 16);
    const fgr = x.createLinearGradient(0, HZ, 0, HZ + 75 + 55 * s.wet);
    fgr.addColorStop(0, 'rgba(' + fr + ',' + fg2 + ',' + fb + ',.95)');
    fgr.addColorStop(1, 'rgba(' + fr + ',' + fg2 + ',' + fb + ',0)');
    x.fillStyle = fgr;
    x.fillRect(0, HZ, W, 75 + 55 * s.wet);
  }
  if (T.tint) {
    x.fillStyle = T.tint;
    x.fillRect(0, camMode === 3 ? 0 : HZ, W, camMode === 3 ? H : H - HZ);
  }
  if (LG.length) {
    x.save();
    x.globalCompositeOperation = 'lighter';
    const al = .2 + .2 * s.wet;
    for (let i = 0; i < LG.length; i += 5) {
      const ly = LG[i + 1];
      const r = LG[i + 2];
      const fa = al * LG[i + 4];
      for (const cx of [LG[i], LG[i + 3]]) {
        x.fillStyle = 'rgba(255,240,200,' + (fa * .35) + ')';
        x.beginPath();
        x.arc(cx, ly - r, r * 3, 0, 7);
        x.fill();
        x.fillStyle = 'rgba(255,246,220,' + fa + ')';
        x.beginPath();
        x.arc(cx, ly - r, r, 0, 7);
        x.fill();
        if (s.wet > .2) {
          x.fillStyle = 'rgba(255,240,200,' + (fa * .3) + ')';
          x.fillRect(cx - r * .45, ly, r * .9, r * 6 * s.wet);
        }
      }
    }
    x.restore();
  }
  if (T.lights && lightsOn && (camMode === 0 || camMode === 4)) {
    x.save();
    x.globalCompositeOperation = 'lighter';
    const gl = x.createLinearGradient(0, H, 0, HZ + 30);
    gl.addColorStop(0, 'rgba(255,230,150,.5)');
    gl.addColorStop(1, 'rgba(255,230,150,0)');
    x.fillStyle = gl;
    x.beginPath();
    x.moveTo(W / 2 - 34, H - 20);
    x.lineTo(W / 2 + 34, H - 20);
    x.lineTo(W / 2 + 95, HZ + 30);
    x.lineTo(W / 2 - 95, HZ + 30);
    x.fill();
    x.restore();
  }
  if (s.wet > .02) {
    const w = s.wet;
    const tm = performance.now() / 1000;
    const sf = Math.min(1, Math.abs(s.v) / MAX);
    const wind = .2 + s.rot * .9;
    x.fillStyle = 'rgba(50,60,80,' + (.3 * w) + ')';
    x.fillRect(0, 0, W, H);
    x.lineCap = 'round';
    for (let L = 0; L < 3; L++) {
      const n = Math.round(38 * w * (1 + L * .35));
      const v0 = 480 + L * 320;
      const len = 6 + L * 7;
      x.strokeStyle = 'rgba(205,225,255,' + ((.2 + .16 * L) * w) + ')';
      x.lineWidth = .6 + L * .5;
      x.beginPath();
      for (let i = 0; i < n; i++) {
        const rx = ((i * 97.3 + L * 53 + tm * wind * 60 * (1 + L)) % (W + 40) + W + 40) % (W + 40) - 20;
        const ry = ((i * 37.7 + L * 19 + tm * v0) % (H + 30)) - 15;
        x.moveTo(rx, ry);
        x.lineTo(rx - wind * len, ry + len);
      }
      x.stroke();
    }
    if (sf > .35) {
      x.strokeStyle = 'rgba(215,232,255,' + (.22 * w * sf) + ')';
      x.lineWidth = 1;
      x.beginPath();
      for (let i = 0; i < 26; i++) {
        const ang = Math.PI * (.08 + .84 * ((i * .618) % 1));
        const t0 = (tm * (1 + sf) + i * .37) % 1;
        const d = 24 + t0 * t0 * 360;
        const ln = 5 + t0 * 34 * sf;
        const cx0 = W / 2 + Math.cos(ang) * d * 1.5;
        const cy0 = HZ + 8 + Math.sin(ang) * d;
        x.moveTo(cx0, cy0);
        x.lineTo(cx0 + Math.cos(ang) * ln * 1.5, cy0 + Math.sin(ang) * ln);
      }
      x.stroke();
    }
    x.lineCap = 'butt';
    if (s.fl > 0) {
      x.fillStyle = 'rgba(230,240,255,' + (.5 * s.fl) + ')';
      x.fillRect(0, 0, W, H);
    }
  }
  if (Math.abs(s.v) > MAX * .7 && chase) {
    const a = Math.min(.35, (Math.abs(s.v) / MAX - .7) * 1.1 + (s.tb ? .12 : 0));
    x.strokeStyle = 'rgba(255,255,255,' + a + ')';
    x.lineWidth = 1;
    x.beginPath();
    for (let i = 0; i < 16; i++) {
      const sd = i % 2 ? 1 : -1;
      const t0 = ((performance.now() / 170 + i * .37) % 1);
      const yy = HZ + 14 + t0 * t0 * 175;
      const xx = W / 2 + sd * (45 + t0 * t0 * 240 + (i * 13 % 60));
      x.moveTo(xx, yy);
      x.lineTo(xx + sd * 16 * t0, yy + 26 * t0);
    }
    x.stroke();
  }
  s.sprk.forEach(p => {
    if (p.c === 2) {
      x.fillStyle = 'rgba(210,228,255,' + (.5 * p.t) + ')';
      x.beginPath();
      x.arc(p.x, p.y, 1.2 + (.7 - p.t) * 2, 0, 7);
      x.fill();
    }
    else if (p.c === 3) {
      x.fillStyle = 'rgba(235,235,235,' + (.3 * p.t) + ')';
      x.beginPath();
      x.arc(p.x, p.y, 3 + (1 - p.t) * 7, 0, 7);
      x.fill();
    }
    else if (p.c) {
      x.fillStyle = 'rgba(160,130,90,' + (.55 * p.t) + ')';
      x.beginPath();
      x.arc(p.x, p.y, 3 + (.9 - p.t) * 5, 0, 7);
      x.fill();
    }
    else {
      x.fillStyle = 'rgba(255,' + (150 + p.t * 150 | 0) + ',40,' + Math.min(1, p.t * 2) + ')';
      x.fillRect(p.x, p.y, 2, 2);
    }
  });
  const tilt = ((k.arrowright || k.d || k.tr) ? 1 : 0) - ((k.arrowleft || k.a || k.tl) ? 1 : 0);
  {
    const mxp = (((700 + bg) % 1920) + 1920) % 1920 - 200;
    let dxm = mxp - W / 2;
    dxm = ((dxm % 1920) + 1920 + 960) % 1920 - 960;
    const ang = dxm / 1920 * 2 * Math.PI;
    const cfg = [[8, .32, 0], [26, .34, 0], [20, .72, 0]][ti];
    SH = {
      dx: -Math.sin(ang) * cfg[0] * 2.2,
      dy: Math.cos(ang) * cfg[0] * .8,
      a: cfg[1] * (1 - .8 * s.wet),
      r: 1 + cfg[0] / 40,
      pa: cfg[2] * (1 - .8 * s.wet),
      pc: ti === 1 ? '255,190,120' : '170,190,255'
    };
  }
  if (chase && (s.hit <= 0 || s.spinT > 0 || ((s.hit * 12 | 0) % 2))) {
    const hrv = wrapA(s.hd - (s.camR < 0 ? Math.PI : 0));
    const yaw = s.rot * 2.2 + s.spA + (camMode === 1 ? wrapA(hrv + Math.PI) : hrv) + (s.ov > 3.4 && !(s.spinT > 0) ? Math.sin(performance.now() / 40) * .07 : 0);
    if (camMode === 4) {
      CARD = .62;
      x.save();
      x.translate(W / 2 + tilt * 5, H - 64);
      x.scale(.62, .62);
      car3d(0, 0, yaw, s.drs);
      x.restore();
      CARD = .32;
    }
    else {
      car3d(W / 2 + tilt * 5, H - 31 + (s.v > 0 ? Math.sin(s.pos / 40) * 1.5 : 0), yaw, s.drs);
    }
  }
  if (s.hp < maxHp() * .35) {
    for (let i = 0; i < 4; i++) {
      const ph = (performance.now() / 400 + i * .25) % 1;
      x.fillStyle = 'rgba(120,120,120,' + (.5 * (1 - ph)) + ')';
      x.beginPath();
      x.arc(W / 2 + (i - 1.5) * 10 + Math.sin(ph * 6 + i) * 4, H - 45 - ph * 40, 5 + ph * 7, 0, 7);
      x.fill();
    }
  }
  if (s.flipT > 0 && chase) {
    const fa = Math.sin(Math.PI * (1 - s.flipT / .5)) * .85;
    x.fillStyle = 'rgba(0,0,0,' + fa + ')';
    x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(255,255,255,' + (fa * .35) + ')';
    x.lineWidth = 1;
    x.beginPath();
    for (let i = 0; i < 14; i++) {
      const yy = (i * 43 + performance.now() / 3) % H;
      x.moveTo(0, yy);
      x.lineTo(W, yy);
    }
    x.stroke();
  }
  x.fillStyle = 'rgba(0,0,0,.6)';
  x.fillRect(0, 0, W, 20);
  x.fillStyle = '#fff';
  x.font = 'bold 12px "Courier New"';
  x.fillText(s.q ? 'CLASIFICACIÓN' : 'POS ' + s.place + '/20', 6, 14);
  if (!s.q) {
    x.fillText('VUELTA ' + s.lap + '/' + LAPS, 80, 14);
  }
  x.fillText(fmt(s.lapT), 170, 14);
  x.fillStyle = '#ffd400';
  x.fillText('MEJOR ' + fmt(best), 240, 14);
  if (s.laps.length) {
    x.fillStyle = 'rgba(0,0,0,.45)';
    x.fillRect(4, 24, 92, 6 + s.laps.length * 12);
    x.font = '10px "Courier New"';
    s.laps.forEach((t, i) => {
      x.fillStyle = t === best ? '#ffd400' : '#fff';
      x.fillText('V' + (i + 1) + ' ' + fmt(t), 8, 36 + i * 12);
    });
  }
  x.fillStyle = '#fff';
  x.font = 'bold 20px "Courier New"';
  x.fillText((s.v < -20 ? 'R ' : '') + (Math.abs(s.v) / MAX * 330 | 0) + ' km/h', 8, H - 8);
  x.fillStyle = tire.c;
  x.beginPath();
  x.arc(14, H - 44, 7, 0, 7);
  x.fill();
  x.fillStyle = '#000';
  x.beginPath();
  x.arc(14, H - 44, 3, 0, 7);
  x.fill();
  x.fillStyle = '#000';
  x.fillRect(26, H - 48, 64, 8);
  x.fillStyle = s.wear < .6 ? '#3ddc5a' : s.wear < .85 ? '#ffd400' : '#ff3b30';
  x.fillRect(27, H - 47, 62 * (1 - s.wear), 6);
  x.fillStyle = '#fff';
  x.font = '10px "Courier New"';
  x.fillText(tire.n, 26, H - 51);
  {
    const wr = s.wr || 0;
    const lv = wr < .7 ? 'BAJO' : wr < 1.5 ? 'MEDIO' : 'ALTO';
    x.fillStyle = wr < .7 ? '#3ddc5a' : wr < 1.5 ? '#ffd400' : '#ff3b30';
    x.font = '9px "Courier New"';
    x.fillText('Desgaste ' + lv, 26, H - 36);
  }
  if (s.drsAv || s.drs) {
    x.fillStyle = s.drs ? '#00c060' : 'rgba(0,0,0,.6)';
    x.fillRect(8, H - 78, 40, 14);
    x.strokeStyle = s.drs ? '#9dffc2' : '#ffd400';
    x.lineWidth = 1.5;
    x.strokeRect(8, H - 78, 40, 14);
    x.fillStyle = s.drs ? '#fff' : '#ffd400';
    x.font = 'bold 11px "Courier New"';
    x.fillText('DRS', 17, H - 67);
  }
  {
    const lo = tire.tw[0];
    const hi = tire.tw[1];
    const X = 100;
    const Wd = 104;
    const mn = 40;
    const mx = 140;
    const pp = v => X + Wd * Math.max(0, Math.min(1, (v - mn) / (mx - mn)));
    x.fillStyle = '#000';
    x.fillRect(X - 1, H - 49, Wd + 2, 10);
    x.fillStyle = '#1f6f3a';
    x.fillRect(pp(lo), H - 48, pp(hi) - pp(lo), 8);
    const T = s.tmp;
    const ok = T >= lo && T <= hi;
    x.fillStyle = T < lo ? '#4ab3ff' : ok ? '#fff' : '#ff3b30';
    x.fillRect(pp(T) - 1.5, H - 51, 3, 14);
    x.fillStyle = '#fff';
    x.font = '10px "Courier New"';
    x.fillText('TEMP ' + Math.round(T) + '°' + (ok ? ' OK' : T < lo ? ' FRÍO' : ' CALIENTE'), X, H - 54);
  }
  {
    const mh = maxHp();
    const f = Math.max(0, s.hp / mh);
    x.fillStyle = '#000';
    x.fillRect(W - 112, H - 20, 104, 10);
    x.fillStyle = f > .6 ? '#3ddc5a' : f > .3 ? '#ffd400' : '#ff3b30';
    x.fillRect(W - 111, H - 19, 102 * f, 8);
    x.fillStyle = '#fff';
    x.font = '10px "Courier New"';
    x.fillText('VIDA ' + Math.ceil(s.hp), W - 112, H - 24);
  }
  if (ti === 2) {
    x.fillStyle = '#cfe';
    x.font = '9px "Courier New"';
    x.fillText('LUCES (L): ' + (lightsOn ? 'ON' : 'OFF'), W - 112, H - 58);
  }
  x.fillStyle = '#000';
  x.fillRect(W - 112, H - 38, 104, 8);
  x.fillStyle = '#2fd0ff';
  x.fillRect(W - 111, H - 37, 102 * s.nit / 100, 6);
  x.fillStyle = '#fff';
  x.font = '10px "Courier New"';
  x.fillText('NITRO', W - 112, H - 42);
  if (s.slip) {
    x.fillStyle = '#fff';
    x.font = 'bold 12px "Courier New"';
    x.fillText('REBUFO >>', W / 2 - 40, H - 60);
  }
  if (s.ov > 3.4 && !(s.spinT > 0) && (performance.now() / 150 | 0) % 2) {
    x.fillStyle = '#ff3b30';
    x.font = 'bold 12px "Courier New"';
    x.textAlign = 'center';
    x.fillText('¡SOBREVIRAJE!', W / 2, H - 104);
    x.textAlign = 'left';
  }
  if (Math.cos(s.hd) < -.3 && Math.abs(s.v) > 1500 && (performance.now() / 250 | 0) % 2) {
    x.fillStyle = '#ff3b30';
    x.font = 'bold 13px "Courier New"';
    x.textAlign = 'center';
    x.fillText('¡SENTIDO CONTRARIO!', W / 2, H - 120);
    x.textAlign = 'left';
  }
  if (Math.abs(s.sv) > .12) {
    x.fillStyle = '#ff9a1f';
    x.font = 'bold 14px "Courier New"';
    x.textAlign = 'center';
    x.fillText('¡PATINA!', W / 2, H - 75);
    x.textAlign = 'left';
  }
  if (s.pop.t > 0) {
    x.globalAlpha = Math.min(1, s.pop.t * 2);
    x.fillStyle = s.pop.c;
    x.font = 'bold 16px "Courier New"';
    x.textAlign = 'center';
    x.fillText(s.pop.txt, W / 2, H - 90 - (1.2 - s.pop.t) * 20);
    x.textAlign = 'left';
    x.globalAlpha = 1;
  }
  if (s.ban.t > 0) {
    x.globalAlpha = Math.min(1, s.ban.t);
    x.fillStyle = 'rgba(0,0,0,.55)';
    x.fillRect(70, 60, 340, 50);
    x.fillStyle = s.ban.c;
    x.font = 'bold 18px "Courier New"';
    x.textAlign = 'center';
    x.fillText(s.ban.txt, W / 2, 83);
    if (s.ban.sub) {
      x.font = '11px "Courier New"';
      x.fillText(s.ban.sub, W / 2, 102);
    }
    x.textAlign = 'left';
    x.globalAlpha = 1;
  }
  {
    const z0 = (Math.floor(s.pos / segL) - PIT_IN + N) % N;
    if (s.lap < LAPS && z0 > N - 260 && (performance.now() / 350 | 0) % 2) {
      x.fillStyle = '#ffd400';
      x.font = 'bold 12px "Courier New"';
      x.fillText('BOXES ►', W / 2 - 30, 44);
    }
  }
  drawMap();
  if (!s.q) {
    drawTower();
  }
  x.fillStyle = '#fff';
  x.font = 'bold 10px "Courier New"';
  x.textAlign = 'right';
  x.fillText('P' + (track + 1) + ' ' + TRACKS[track].n.toUpperCase(), W - 6, 14);
  x.textAlign = 'left';
  if (s.cd > 0) {
    const lit = Math.min(5, Math.floor((s.cd0 - s.cd) / .5));
    x.fillStyle = 'rgba(0,0,0,.7)';
    x.fillRect(W / 2 - 62, 36, 124, 26);
    for (let i = 0; i < 5; i++) {
      x.fillStyle = i < lit ? '#ff2a1a' : '#3a0a08';
      x.beginPath();
      x.arc(W / 2 - 44 + i * 22, 49, 8, 0, 7);
      x.fill();
    }
  }
  if (s.rad.t > 0 && !s.q) {
    x.globalAlpha = Math.min(1, s.rad.t);
    x.fillStyle = 'rgba(0,0,0,.6)';
    x.fillRect(6, H - 100, 232, 16);
    x.fillStyle = '#8ff';
    x.font = '10px "Courier New"';
    x.fillText('RADIO: ' + s.rad.txt, 10, H - 88);
    x.globalAlpha = 1;
  }
  if (s.sc > 0) {
    x.fillStyle = 'rgba(255,200,0,.88)';
    x.fillRect(0, 20, W, 14);
    x.fillStyle = '#000';
    x.font = 'bold 11px "Courier New"';
    x.textAlign = 'center';
    x.fillText((s.scAge < 4 ? 'SAFETY CAR DESPLEGADO' : 'SAFETY CAR') + ' · límite 150 km/h · ' + Math.ceil(s.sc) + 's', W / 2, 31);
    x.textAlign = 'left';
  }
  if (!menu && s.tt < 3.5 && !s.over) {
    x.fillStyle = 'rgba(0,0,0,.55)';
    x.fillRect(60, 96, 360, 52);
    x.textAlign = 'center';
    x.fillStyle = '#ffd400';
    x.font = 'bold 12px "Courier New"';
    x.fillText((s.q ? 'CLASIFICACIÓN · ' : '') + (ch ? 'RONDA ' + (ch.round + 1) + '/' + ch.len + ' · ' : '') + 'PISTA ' + (track + 1) + ' DE ' + TRACKS.length + ' · ' + LAPS + ' VUELTAS', W / 2, 116);
    x.fillStyle = '#fff';
    x.font = 'bold 18px "Courier New"';
    x.fillText(TRACKS[track].n.toUpperCase(), W / 2, 138);
    x.textAlign = 'left';
  }
  if (s.flash > 0) {
    x.fillStyle = '#ffd400';
    x.font = 'bold 16px "Courier New"';
    x.textAlign = 'center';
    x.fillText('¡MEJOR VUELTA! ' + fmt(best), W / 2, 70);
    x.textAlign = 'left';
  }
  if (paused) {
    x.fillStyle = 'rgba(0,0,0,.6)';
    x.fillRect(0, 0, W, H);
    x.textAlign = 'center';
    x.fillStyle = '#fff';
    x.font = 'bold 26px "Courier New"';
    x.fillText('PAUSA', W / 2, 130);
    x.font = '13px "Courier New"';
    x.fillText('P / Enter / toca: continuar', W / 2, 160);
    x.fillText('R: reiniciar (vuelve al menú)', W / 2, 180);
    x.textAlign = 'left';
  }
  if (qAsk) {
    drawAsk();
  }
  else if (qScreen) {
    drawQual();
  }
  else if (stand) {
    drawStand();
  }
  else if (shop) {
    drawShop();
  }
  else if (menu) {
    (stage === 0 && !pitMode ? drawTrackMenu() : drawMenu());
  }
  else if (s.pitT > 0) {
    x.fillStyle = 'rgba(0,0,0,.45)';
    x.fillRect(150, 110, 180, 50);
    x.fillStyle = '#ffd400';
    x.font = 'bold 18px "Courier New"';
    x.textAlign = 'center';
    x.fillText('BOXES ' + s.pitT.toFixed(1) + 's', W / 2, 142);
    x.textAlign = 'left';
    const tm = Math.abs((((s.pm || 0) % 2) + 2) % 2 - 1);
    x.fillStyle = 'rgba(0,0,0,.6)';
    x.fillRect(150, 162, 180, 30);
    x.fillStyle = '#333';
    x.fillRect(160, 170, 160, 8);
    x.fillStyle = '#2e9e4e';
    x.fillRect(160 + 160 * .38, 170, 160 * .24, 8);
    x.fillStyle = '#fff';
    x.fillRect(160 + 160 * tm - 1.5, 166, 3, 16);
    x.font = '10px "Courier New"';
    x.textAlign = 'center';
    x.fillText(s.pitJudged ? '...' : 'ESPACIO / toca en lo verde', W / 2, 188);
    x.textAlign = 'left';
  }
  else if (s.over) {
    x.fillStyle = 'rgba(0,0,0,.75)';
    x.fillRect(90, 36, 300, 236);
    x.fillStyle = '#fff';
    x.font = 'bold 22px "Courier New"';
    x.textAlign = 'center';
    x.fillText(s.dnf ? 'AUTO DESTRUIDO' : s.place === 1 ? '¡GANASTE!' : 'META: puesto ' + s.place + '/20', W / 2, 66);
    x.font = '13px "Courier New"';
    x.fillText('Tiempo total ' + fmt(s.tt), W / 2, 88);
    s.laps.forEach((t, i) => {
      x.fillStyle = t === best ? '#ffd400' : '#fff';
      x.fillText('Vuelta ' + (i + 1) + ':  ' + fmt(t) + (t === best ? '  (mejor)' : ''), W / 2, 114 + i * 17);
    });
    x.fillStyle = '#ffd400';
    x.fillText('Mejor vuelta: ' + fmt(best), W / 2, 206);
    x.fillText('Premio: +' + s.pay + ' cr (total ' + cr + ')', W / 2, 222);
    x.fillText(s.newUnlock ? '¡PISTA ' + nUn + ' DESBLOQUEADA!' : (ch && s.chPts != null) ? 'Puntos: +' + s.chPts + ' (total ' + ch.pl + ')' : (track + 1 === nUn && nUn < TRACKS.length) ? 'Top 3 = pista nueva' : '', W / 2, 238);
    x.fillStyle = '#fff';
    x.fillText('Enter / toca para continuar', W / 2, 260);
    x.textAlign = 'left';
  }
  bg = bgSave;
}

function drawMenu() {
  x.fillStyle = 'rgba(0,0,0,.72)';
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.fillStyle = '#fff';
  x.font = 'bold 18px "Courier New"';
  x.fillText(pitMode ? 'BOXES · VUELTA ' + s.lap + '/' + LAPS : 'CARRERA ' + race + ' · ' + TOD[(race - 1) % 3].n.toUpperCase() + (s.rain ? ' · LLUVIA' : ''), W / 2, 34);
  x.font = '12px "Courier New"';
  x.fillText(pitMode ? 'Neumáticos nuevos + reparación · parada de 2 s · 1-6, Enter o toca' : 'Elige neumáticos: 1-6 o ← → + Enter, o toca uno', W / 2, 52);
  {
    const fcst = s.chg ? s.r2 < .8 : s.r2 < .2;
    if (s.rain) {
      x.fillStyle = '#7fc0ff';
      x.fillText('Pista MOJADA: los de lluvia agarran más' + (fcst ? ' · ¿parará?' : ''), W / 2, 66);
    }
    else if (fcst) {
      x.fillStyle = '#ffe08a';
      x.fillText('Pronóstico: puede llover durante la carrera', W / 2, 66);
    }
  }
  const lb = ['Velocidad', 'Agarre', 'Duración'];
  TIRES.forEach((t, i) => {
    const cx = 40 + i * 80;
    const y = 72;
    x.fillStyle = i === sel ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.06)';
    x.fillRect(cx - 38, y, 76, 178);
    x.strokeStyle = i === sel ? t.c : '#444';
    x.lineWidth = 2;
    x.strokeRect(cx - 38, y, 76, 178);
    x.fillStyle = t.c;
    x.beginPath();
    x.arc(cx, y + 30, 16, 0, 7);
    x.fill();
    x.fillStyle = '#111';
    x.beginPath();
    x.arc(cx, y + 30, 6, 0, 7);
    x.fill();
    x.fillStyle = '#fff';
    x.font = 'bold 10px "Courier New"';
    x.fillText(t.n, cx, y + 64);
    t.b.forEach((v, j) => {
      const yy = y + 86 + j * 26;
      x.textAlign = 'left';
      x.fillStyle = '#bbb';
      x.font = '10px "Courier New"';
      x.fillText(lb[j], cx - 32, yy);
      x.fillStyle = '#333';
      x.fillRect(cx - 32, yy + 4, 64, 6);
      x.fillStyle = t.c;
      x.fillRect(cx - 32, yy + 4, 64 * v, 6);
    });
    x.textAlign = 'center';
    x.font = '8px "Courier New"';
    x.fillStyle = '#9ab';
    x.fillText('Temp ' + t.tw[0] + '-' + t.tw[1] + '°', cx, y + 158);
    x.fillText(t.tag, cx, y + 170);
  });
  x.font = '12px "Courier New"';
  if (pitMode) {
    x.fillStyle = '#ffd400';
    x.fillText('Los rivales siguen corriendo mientras paras', W / 2, 274);
    x.textAlign = 'left';
    return;
  }
  x.fillStyle = '#ffd400';
  x.fillText('PISTA ' + (track + 1) + '/' + TRACKS.length + ': ' + TRACKS[track].n.toUpperCase(), W / 2, 274);
  x.fillStyle = '#bbb';
  x.fillText('Mejor vuelta: ' + fmt(best) + '  ·  Esc / toca aquí: cambiar pista', W / 2, 291);
  x.strokeStyle = '#ffd400';
  x.lineWidth = 1.5;
  x.strokeRect(W - 100, 8, 92, 20);
  x.fillStyle = '#ffd400';
  x.font = 'bold 11px "Courier New"';
  x.fillText('MEJORAS (U)', W - 54, 22);
  x.textAlign = 'left';
  x.fillText('CR ' + cr, 8, 22);
  x.textAlign = 'center';
  x.textAlign = 'left';
}

function drawTrackMenu() {
  x.fillStyle = 'rgba(0,0,0,.78)';
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.fillStyle = '#fff';
  x.font = 'bold 18px "Courier New"';
  x.fillText('ELIGE PISTA', W / 2, 24);
  const TR = TRACKS[track];
  x.fillStyle = 'rgba(255,255,255,.07)';
  x.fillRect(W / 2 - 110, 34, 220, 186);
  x.drawImage(mc, W / 2 - 105, 37, 210, 180);
  if (nUn > 1 && !ch && forceT == null) {
    x.fillStyle = '#ffd400';
    x.beginPath();
    x.moveTo(40, 130);
    x.lineTo(64, 112);
    x.lineTo(64, 148);
    x.fill();
    x.beginPath();
    x.moveTo(440, 130);
    x.lineTo(416, 112);
    x.lineTo(416, 148);
    x.fill();
  }
  x.fillStyle = '#fff';
  x.font = 'bold 18px "Courier New"';
  x.fillText('P' + (track + 1) + ' · ' + TR.n.toUpperCase(), W / 2, 240);
  const cv = TR.mx < 3 ? 'curvas suaves' : TR.mx < 5 ? 'curvas medias' : TR.mx < 6 ? 'curvas fuertes' : 'curvas muy cerradas';
  x.font = '11px "Courier New"';
  x.fillStyle = '#bbb';
  x.fillText((TR.insp ? 'tipo ' + TR.insp + ' \u00b7 ' : '') + (TR.len / 1000).toFixed(1) + ' km · ' + cv + ' · rivales ' + (TR.rv > 1 ? '+' + Math.round((TR.rv - 1) * 100) + '%' : 'normales') + ' · mejor ' + fmt(best), W / 2, 256);
  for (let i = 0; i < TRACKS.length; i++) {
    const bx = W / 2 - TRACKS.length * 13 + i * 26;
    x.fillStyle = i === track ? '#ffd400' : i < nUn ? '#555' : '#222';
    x.fillRect(bx, 262, 22, 14);
    x.fillStyle = i === track ? '#000' : i < nUn ? '#fff' : '#666';
    x.font = 'bold 10px "Courier New"';
    x.fillText(i < nUn ? String(i + 1) : 'x', bx + 11, 273);
  }
  x.font = '10px "Courier New"';
  x.fillStyle = '#8c9';
  if (forceT != null) {
    x.fillStyle = '#ffd400';
    x.fillText('¡PISTA NUEVA! Debes correrla ahora', W / 2, 288);
  }
  else if (nUn < TRACKS.length) {
    x.fillText('Top 3 en la pista ' + nUn + ' desbloquea la ' + (nUn + 1), W / 2, 288);
  }
  x.fillStyle = '#ccc';
  x.fillText('Enter: continuar · ←/→ o 1-9: cambiar pista · U: mejoras', W / 2, 298);
  x.strokeStyle = '#ffd400';
  x.lineWidth = 1.5;
  x.strokeRect(W - 100, 8, 92, 20);
  x.fillStyle = '#ffd400';
  x.font = 'bold 11px "Courier New"';
  x.fillText('MEJORAS (U)', W - 54, 22);
  x.textAlign = 'left';
  x.fillText('CR ' + cr, 8, 22);
  x.font = '10px "Courier New"';
  x.fillStyle = '#ccc';
  x.fillText('SONIDO: ' + (snd.on ? 'SÍ' : 'NO') + ' (M)', 8, 38);
  x.fillText('MODO (C):', 8, 54);
  x.fillStyle = '#ffd400';
  if (ch) {
    x.fillText('CAMPEONATO', 8, 66);
    x.fillText('Ronda ' + (ch.round + 1) + '/' + ch.len, 8, 78);
    x.fillText('Puntos: ' + ch.pl, 8, 90);
    x.fillStyle = '#ff9a8a';
    x.fillText('Esc: abandonar', 8, 102);
  }
  else {
    x.fillText(mode === 0 ? 'RÁPIDA' : 'CAMP. ' + SL[mode - 1] + ' RONDAS', 8, 66);
  }
}

function drawStand() {
  x.fillStyle = 'rgba(0,0,0,.92)';
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.fillStyle = ch.fin ? '#ffd400' : '#fff';
  x.font = 'bold 17px "Courier New"';
  x.fillText(ch.fin ? (ch.rank === 1 ? '¡CAMPEÓN!' : 'CAMPEONATO TERMINADO · puesto ' + ch.rank) : 'CLASIFICACIÓN · Ronda ' + ch.round + '/' + ch.len, W / 2, 24);
  x.font = '11px "Courier New"';
  x.fillStyle = '#bbb';
  x.fillText('Esta carrera: ' + (s.dnf ? 'abandono' : 'puesto ' + s.place) + ' · +' + (s.chPts || 0) + ' pts' + (ch.fin && ch.bonus ? ' · bono +' + ch.bonus + ' cr' : ''), W / 2, 40);
  const rows = standRows();
  const my = rows.findIndex(r => r.me);
  x.font = '12px "Courier New"';
  rows.slice(0, 12).forEach((r, i) => {
    const y = 60 + i * 18;
    x.fillStyle = r.me ? 'rgba(255,215,0,.22)' : (i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)');
    x.fillRect(110, y - 12, 260, 16);
    x.textAlign = 'left';
    x.fillStyle = r.me ? '#ffd400' : '#fff';
    x.fillText((i + 1) + '. ' + r.n, 120, y);
    x.textAlign = 'right';
    x.fillText(r.p + ' pts', 360, y);
  });
  if (my >= 12) {
    const y = 60 + 12 * 18;
    x.fillStyle = 'rgba(255,215,0,.22)';
    x.fillRect(110, y - 12, 260, 16);
    x.textAlign = 'left';
    x.fillStyle = '#ffd400';
    x.fillText((my + 1) + '. TÚ', 120, y);
    x.textAlign = 'right';
    x.fillText(rows[my].p + ' pts', 360, y);
  }
  x.textAlign = 'center';
  x.fillStyle = '#ccc';
  x.fillText('Enter / toca para continuar', W / 2, H - 8);
  x.textAlign = 'left';
}

function drawShop() {
  x.fillStyle = 'rgba(0,0,0,.9)';
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.fillStyle = '#fff';
  x.font = 'bold 18px "Courier New"';
  x.fillText('MEJORAS DEL AUTO', W / 2, 24);
  x.font = '12px "Courier New"';
  x.fillStyle = '#ffd400';
  x.fillText('Créditos: ' + cr, W / 2, 41);
  UPG.forEach((u, i) => {
    const y = 50 + i * 40;
    const l = U[u.k];
    x.fillStyle = i === shopSel ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.06)';
    x.fillRect(24, y, 432, 36);
    x.textAlign = 'left';
    x.fillStyle = '#fff';
    x.font = 'bold 13px "Courier New"';
    x.fillText(u.n, 34, y + 15);
    x.font = '10px "Courier New"';
    x.fillStyle = '#aab';
    x.fillText(u.d, 34, y + 29);
    for (let j = 0; j < 3; j++) {
      x.fillStyle = j < l ? '#3ddc5a' : '#333';
      x.fillRect(300 + j * 22, y + 8, 18, 8);
    }
    x.textAlign = 'right';
    x.font = 'bold 12px "Courier New"';
    x.fillStyle = l >= 3 ? '#3ddc5a' : cr >= UCOST[l] ? '#ffd400' : '#ff6b5a';
    x.fillText(l >= 3 ? 'MAX' : UCOST[l] + ' cr', 446, y + 27);
  });
  x.textAlign = 'center';
  x.fillStyle = '#bbb';
  x.font = '10px "Courier New"';
  x.fillText('↑/↓ elegir · Enter o toca para comprar · U/Esc o toca abajo para volver', W / 2, H - 8);
  x.textAlign = 'left';
}

let last = performance.now();
(function loop(n) {
  const dt = Math.min(.05, (n - last) / 1000);
  last = n;
  step(dt);
  draw();
  snd.update();
  requestAnimationFrame(loop);
})(last);