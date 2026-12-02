export const c = document.getElementById('c');
export const x = c.getContext('2d');
export const W = 480;
export const H = 300;
export const HZ = H * 0.45;

export const segL = 200;
export const roadW = 2000;
export const camH = 1200;
export const camD = 0.84;
export const DRAW = 320;
export const MAX = 22000;
export const TURBO = 29000;
export const LAPS = 6;
export const PIT_LEN = 200;

export const TIRES = [
  { n: 'SS BLANDO', c: '#ff2fb0', sp: 1.18, gr: 0.6, w: 1 / 30, wsp: 0.8, wgr: 0.4, ww: 1 / 30, b: [1, 0.12, 0.1], tw: [86, 102], tag: 'Mojado: nulo' },
  { n: 'SUPERBLANDO', c: '#c040ff', sp: 1.1, gr: 0.7, w: 1 / 50, wsp: 0.85, wgr: 0.5, ww: 1 / 50, b: [0.88, 0.2, 0.2], tw: [88, 106], tag: 'Mojado: pésimo' },
  { n: 'BLANDO', c: '#ff3b30', sp: 1.06, gr: 0.8, w: 1 / 80, wsp: 0.87, wgr: 0.55, ww: 1 / 80, b: [0.9, 0.35, 0.3], tw: [90, 110], tag: 'Mojado: malo' },
  { n: 'MEDIO', c: '#ffd400', sp: 1, gr: 0.9, w: 1 / 140, wsp: 0.9, wgr: 0.6, ww: 1 / 140, b: [0.6, 0.65, 0.55], tw: [92, 114], tag: 'Mojado: malo' },
  { n: 'DURO', c: '#f2f2f2', sp: 0.96, gr: 1, w: 1 / 260, wsp: 0.92, wgr: 0.65, ww: 1 / 260, b: [0.35, 1, 1], tw: [94, 122], tag: 'Mojado: flojo' },
  { n: 'LLUVIA', c: '#2f8bff', sp: 0.88, gr: 0.85, w: 1 / 60, wsp: 0.98, wgr: 1, ww: 1 / 220, b: [0.2, 0.5, 0.4], tw: [50, 80], tag: 'Solo con lluvia' }
];

export const TOD = [
  { n: 'Día', sky: ['#2d6fd6', '#bfe3ff'], mt: '#5a6b8a', g: ['#1f9d3a', '#1b8c34', '#22a33f'], r: ['#4a4a4a', '#525252'], body: { c: '#fff6c2', r: 15, y: 38 } },
  { n: 'Tarde', sky: ['#3b2a6b', '#ff9a4a'], mt: '#4a2f4f', g: ['#2c6a2a', '#27602a', '#31742f'], r: ['#46403f', '#4e4846'], tint: 'rgba(255,110,30,.16)', body: { c: '#ffc15a', r: 26, y: HZ - 16 } },
  { n: 'Noche', sky: ['#03061a', '#16224d'], mt: '#0b1020', g: ['#0c3a1c', '#0a3018', '#0f4522'], r: ['#2a2a30', '#303036'], tint: 'rgba(4,8,40,.5)', lights: 1, stars: 1, body: { c: '#f4f1d0', r: 11, y: 36 } }
];

export const UPG = [
  { k: 'eng', n: 'Motor', d: '+4% vel. máx, +8% aceleración' },
  { k: 'wing', n: 'Alerón', d: '+7% agarre en curva, -1.2% vel. máx' },
  { k: 'brk', n: 'Frenos', d: '+25% potencia de frenado' },
  { k: 'arm', n: 'Carrocería', d: '+30 vida máx, -10% daño por choque' },
  { k: 'sus', n: 'Suspensión', d: '-10% desgaste, menos pérdida en pasto' }
];

export const UCOST = [250, 500, 900];

// 22 pilotos inspirados en nombres clásicos y modernos del automovilismo
export const NAMES = [
  'Kimi Antonelli', 'Max Verstappen', 'George Russell', 'Lewis Hamilton', 'Lando Norris',
  'Charles Leclerc', 'Oscar Piastri', 'Igor Hadjar', 'Logan Lawson', 'Pierre Gasly',
  'Alexander Lindblad', 'Fernando Colapinto', 'Oliver Bearman', 'Giovanbattista Bortoleto', 'Nico Hülkenberg',
  'Carlos Sainz', 'Esteban Ocon', 'Fernando Alonso', 'Alex Albon', 'Lance Stroll',
  'Valtteri Bottas', 'Sergio Pérez'
];

export const VIDA_MAXIMA_RIVAL = 100;
export const COLORES_ESCUDERIAS = [
  '#dc0000',
  '#1e3a8a', '#1e3a8a',
  '#00d2be', '#b8c2cc',
  '#ff8000', '#ff8000',
  '#006f62', '#006f62',
  '#0093cc', '#ff5aa5',
  '#005aff', '#005aff',
  '#2b45d4', '#e8ecf2',
  '#52e252', '#52e252',
  '#d4d8de', '#9aa0a6'
];
export const PTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
export const SL = [3, 5, 8];

export const G = {
  N: 2200,
  L: 2200 * segL,
  PIT_IN: 2200 - 140,
  MS: 1,
  XO: null,
  k: {},
  s: null,
  bg: 0,
  best: null,
  menu: true,
  sel: 3,
  race: 0,
  tire: TIRES[3],
  track: 0,
  nUn: 1,
  bests: Array(20).fill(null),
  pitMode: false,
  shop: false,
  stage: 0,
  mode: 0,
  stand: false,
  qScreen: false,
  paused: false,
  qAsk: false,
  lightsOn: true,
  camMode: 0,
  showLines: true,
  forceT: null,
  ch: null,
  shopSel: 0,
  cr: 400,
  U: { eng: 0, wing: 0, brk: 0, arm: 0, sus: 0 },
  SKY: null,
  SH: null,
  CARD: 0.32,
  TEX: null,
  FV: null
};

try {
  const c0 = localStorage.getItem('f1cr');
  if (c0 !== null) G.cr = +c0;
  const u0 = localStorage.getItem('f1up');
  if (u0) Object.assign(G.U, JSON.parse(u0));
} catch (e) {}

export const maxHp = () => 100 + 30 * G.U.arm;
export const wrapA = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
export const fmt = t => t == null ? '--:--.-' : (t / 60 | 0) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(1);
export const shd = (c, f) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(c.substr(i, 2), 16) * f)).toString(16).padStart(2, '0')).join('');
export const rgbaH = (c, a) => 'rgba(' + parseInt(c.substr(1, 2), 16) + ',' + parseInt(c.substr(3, 2), 16) + ',' + parseInt(c.substr(5, 2), 16) + ',' + a + ')';

export function pop(t, c) {
  if (G.s) G.s.pop = { t: 1.2, txt: t, c };
}

export function radio(m) {
  if (G.s) G.s.rad = { t: 4.5, txt: m };
}

export function saveG() {
  try {
    localStorage.setItem('f1cr', G.cr);
    localStorage.setItem('f1up', JSON.stringify(G.U));
  } catch (e) {}
}

export function buy(i) {
  const u = UPG[i], l = G.U[u.k];
  if (l < 3 && G.cr >= UCOST[l]) {
    G.cr -= UCOST[l];
    G.U[u.k]++;
    saveG();
  }
}