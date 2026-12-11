export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 300;
export const HORIZON_Y = CANVAS_HEIGHT * 0.45;

export const SEGMENT_LENGTH = 200;
export const ROAD_HALF_WIDTH = 2000;
export const CAMERA_HEIGHT = 1200;
export const CAMERA_DEPTH = 0.84;
export const BASE_DRAW_DISTANCE = 320;
export const BRIDGE_DRAW_DISTANCE = 520;

export const MAX_SPEED = 22000;
export const TURBO_SPEED = 29000;
export const RACE_LAPS = 3;
export const PIT_LANE_LENGTH = 200;

export const RIVAL_MAX_HP = 100;

export const CAMERA_NAMES = ['Clásica', 'Retrovisor', 'Lateral', 'Cenital', 'Helicóptero', '3D Libre'];

export const TIRE_COMPOUNDS = [
  {
    name: 'SS BLANDO',
    color: '#ff2fb0',
    drySpeed: 1.18,
    dryGrip: 0.6,
    dryWearRate: 1 / 30,
    wetSpeed: 0.8,
    wetGrip: 0.4,
    wetWearRate: 1 / 30,
    statBars: [1, 0.12, 0.1],
    tempWindow: [86, 102],
    weatherNote: 'Mojado: nulo'
  },
  {
    name: 'SUPERBLANDO',
    color: '#c040ff',
    drySpeed: 1.1,
    dryGrip: 0.7,
    dryWearRate: 1 / 50,
    wetSpeed: 0.85,
    wetGrip: 0.5,
    wetWearRate: 1 / 50,
    statBars: [0.88, 0.2, 0.2],
    tempWindow: [88, 106],
    weatherNote: 'Mojado: pésimo'
  },
  {
    name: 'BLANDO',
    color: '#ff3b30',
    drySpeed: 1.06,
    dryGrip: 0.8,
    dryWearRate: 1 / 80,
    wetSpeed: 0.87,
    wetGrip: 0.55,
    wetWearRate: 1 / 80,
    statBars: [0.9, 0.35, 0.3],
    tempWindow: [90, 110],
    weatherNote: 'Mojado: malo'
  },
  {
    name: 'MEDIO',
    color: '#ffd400',
    drySpeed: 1,
    dryGrip: 0.9,
    dryWearRate: 1 / 140,
    wetSpeed: 0.9,
    wetGrip: 0.6,
    wetWearRate: 1 / 140,
    statBars: [0.6, 0.65, 0.55],
    tempWindow: [92, 114],
    weatherNote: 'Mojado: malo'
  },
  {
    name: 'DURO',
    color: '#f2f2f2',
    drySpeed: 0.96,
    dryGrip: 1,
    dryWearRate: 1 / 260,
    wetSpeed: 0.92,
    wetGrip: 0.65,
    wetWearRate: 1 / 260,
    statBars: [0.35, 1, 1],
    tempWindow: [94, 122],
    weatherNote: 'Mojado: flojo'
  },
  {
    name: 'LLUVIA',
    color: '#2f8bff',
    drySpeed: 0.88,
    dryGrip: 0.85,
    dryWearRate: 1 / 60,
    wetSpeed: 0.98,
    wetGrip: 1,
    wetWearRate: 1 / 220,
    statBars: [0.2, 0.5, 0.4],
    tempWindow: [50, 80],
    weatherNote: 'Solo con lluvia'
  }
];

export const TIMES_OF_DAY = [
  {
    name: 'Día',
    sky: ['#2d6fd6', '#bfe3ff'],
    mountain: '#5a6b8a',
    grass: ['#1f9d3a', '#1b8c34', '#22a33f'],
    road: ['#4a4a4a', '#525252'],
    celestialBody: { color: '#fff6c2', radius: 15, y: 38 }
  },
  {
    name: 'Tarde',
    sky: ['#3b2a6b', '#ff9a4a'],
    mountain: '#4a2f4f',
    grass: ['#2c6a2a', '#27602a', '#31742f'],
    road: ['#46403f', '#4e4846'],
    tint: 'rgba(255,110,30,.16)',
    celestialBody: { color: '#ffc15a', radius: 26, y: HORIZON_Y - 16 }
  },
  {
    name: 'Noche',
    sky: ['#03061a', '#16224d'],
    mountain: '#0b1020',
    grass: ['#0c3a1c', '#0a3018', '#0f4522'],
    road: ['#2a2a30', '#303036'],
    tint: 'rgba(4,8,40,.5)',
    hasHeadlights: true,
    hasStars: true,
    celestialBody: { color: '#f4f1d0', radius: 11, y: 36 }
  }
];

export const UPGRADES = [
  { key: 'eng', name: 'Motor', description: '+4% vel. máx, +8% aceleración' },
  { key: 'wing', name: 'Alerón', description: '+7% agarre en curva, -1.2% vel. máx' },
  { key: 'brk', name: 'Frenos', description: '+25% potencia de frenado' },
  { key: 'arm', name: 'Carrocería', description: '+30 vida máx, -10% daño por choque' },
  { key: 'sus', name: 'Suspensión', description: '-10% desgaste, menos pérdida en pasto' }
];

export const UPGRADE_COSTS = [250, 500, 900];

// 22 pilotos inspirados en nombres clásicos y modernos del automovilismo
export const DRIVER_NAMES = [
  'Kimi Antonelli', 'Max Verstappen', 'George Russell', 'Lewis Hamilton', 'Lando Norris',
  'Charles Leclerc', 'Oscar Piastri', 'Isack Hadjar', 'Liam Lawson', 'Pierre Gasly',
  'Arvid Lindblad', 'Franco Colapinto', 'Oliver Bearman', 'Gabriel Bortoleto', 'Nico Hülkenberg',
  'Carlos Sainz', 'Esteban Ocon', 'Fernando Alonso', 'Alex Albon', 'Lance Stroll',
  'Valtteri Bottas', 'Sergio Pérez'
];

export const TEAM_COLORS = [
  // Kimi Antonelli — Mercedes (plateado/negro)
  '#00d2be',
  // Max Verstappen — Red Bull (azul marino)
  '#1e3a8a',
  // George Russell — Mercedes
  '#00d2be',
  // Lewis Hamilton — Ferrari (rojo)
  '#dc0000',
  // Lando Norris — McLaren (naranja papaya)
  '#ff8000',
  // Charles Leclerc — Ferrari
  '#dc0000',
  // Oscar Piastri — McLaren
  '#ff8000',
  // Isack Hadjar — Racing Bulls (azul/blanco)
  '#1565c0',
  // Liam Lawson — Red Bull
  '#1e3a8a',
  // Pierre Gasly — Alpine (rosa/azul)
  '#ff79c6',
  // Alexander Lindblad — Haas (gris/rojo)
  '#b0b0b0',
  // Franco Colapinto — Alpine
  '#ff79c6',
  // Oliver Bearman — Haas
  '#b0b0b0',
  // Gabriel Bortoleto — Sauber/Audi (verde)
  '#52e252',
  // Nico Hülkenberg — Sauber/Audi
  '#52e252',
  // Carlos Sainz — Williams (azul marino/blanco)
  '#005aff',
  // Esteban Ocon — Haas
  '#b0b0b0',
  // Fernando Alonso — Aston Martin (verde oscuro)
  '#006f62',
  // Alex Albon — Williams
  '#005aff',
  // Lance Stroll — Aston Martin
  '#006f62',
  // Valtteri Bottas — Sauber/Audi
  '#52e252',
  // Sergio Pérez — Red Bull
  '#1e3a8a'
];

export const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
