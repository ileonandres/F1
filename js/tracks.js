export const SCENERY = {
  FOREST: 0,
  DESERT: 1,
  SPEEDWAY: 2,
  CITY: 3,
  SNOW: 4,
  COAST: 5,
  AUTUMN: 6,
  VOLCANO: 7
};

export const TRACKS = [
  {
    name: 'Clásico',
    lengthSegments: 2750,
    rivalSkill: 1,
    maxCurvature: 5.5,
    sceneryType: SCENERY.FOREST,
    controlPoints: [
      [12, 12], [45, 10], [78, 11], [93, 22], [88, 36], [70, 40],
      [60, 34], [48, 40], [52, 54], [66, 62], [80, 58], [88, 70],
      [70, 84], [40, 82], [22, 72], [30, 58], [14, 48], [6, 30]
    ],
    roadColors: ['#4a4a4a', '#525252'],
    curbColors: ['#e10600', '#ffffff'],
    groundColors: ['#1f9d3a', '#1b8c34', '#22a33f'],
    mountainColor: '#5a6b8a'
  },
  {
    name: 'Rayo del desierto',
    lengthSegments: 3600,
    rivalSkill: 1.05,
    maxCurvature: 5.5,
    sceneryType: SCENERY.DESERT,
    controlPoints: [
      [30, 8], [55, 8], [80, 8], [93, 14], [97, 28], [88, 38],
      [72, 36], [64, 46], [70, 58], [86, 62], [94, 74], [82, 84],
      [55, 84], [30, 84], [12, 80], [6, 66], [16, 54], [28, 52],
      [34, 42], [22, 34], [10, 26], [12, 14]
    ],
    roadColors: ['#6a6050', '#736958'],
    curbColors: ['#ffb000', '#111111'],
    groundColors: ['#d9b66a', '#cfa95b', '#e0c077'],
    mountainColor: '#c98a4b'
  },
  {
    name: 'Gran recta',
    lengthSegments: 3250,
    rivalSkill: 1.08,
    maxCurvature: 2.4,
    sceneryType: SCENERY.SPEEDWAY,
    controlPoints: [
      [30, 10], [55, 10], [80, 10], [94, 18], [96, 34], [86, 46],
      [68, 52], [50, 56], [34, 62], [18, 60], [6, 48], [6, 28], [14, 16]
    ],
    roadColors: ['#8a8a92', '#93939b'],
    curbColors: ['#2f6bff', '#ffffff'],
    groundColors: ['#4fae4a', '#46a043', '#58b852'],
    mountainColor: '#7fa1a8'
  },
  {
    name: 'Callejón urbano',
    lengthSegments: 2500,
    rivalSkill: 1.12,
    maxCurvature: 6.3,
    sceneryType: SCENERY.CITY,
    controlPoints: [
      [45, 12], [70, 12], [86, 12], [92, 24], [80, 30], [66, 30],
      [60, 40], [72, 48], [88, 52], [92, 66], [78, 74], [56, 74],
      [44, 64], [30, 70], [14, 66], [8, 50], [18, 40], [10, 28],
      [10, 16], [20, 12]
    ],
    roadColors: ['#26262b', '#303036'],
    curbColors: ['#ffd400', '#e10600'],
    groundColors: ['#74747c', '#6a6a72', '#7e7e86'],
    mountainColor: '#3e4658'
  },
  {
    name: 'Nevado',
    lengthSegments: 4000,
    rivalSkill: 1.16,
    maxCurvature: 4.4,
    sceneryType: SCENERY.SNOW,
    controlPoints: [
      [36, 12], [52, 9], [72, 14], [90, 28], [94, 46], [80, 58],
      [62, 52], [48, 60], [52, 76], [40, 88], [20, 84], [8, 70],
      [6, 52], [14, 36], [22, 20]
    ],
    roadColors: ['#3b4350', '#434c5a'],
    curbColors: ['#e10600', '#111111'],
    groundColors: ['#eef4fa', '#e2ebf5', '#f7fbff'],
    mountainColor: '#8fa3bd'
  },
  {
    name: 'Bahía del Sol',
    lengthSegments: 3400,
    rivalSkill: 1.18,
    maxCurvature: 4.2,
    sceneryType: SCENERY.COAST,
    controlPoints: [
      [40, 18], [62, 16], [84, 24], [94, 40], [88, 56], [70, 62],
      [58, 72], [64, 86], [48, 92], [28, 86], [18, 72], [10, 50], [20, 30]
    ],
    roadColors: ['#6d6d74', '#76767d'],
    curbColors: ['#00a8e8', '#ffffff'],
    groundColors: ['#3fb08a', '#37a380', '#46bd94'],
    mountainColor: '#d9c99a'
  },
  {
    name: 'Bosque otoñal',
    lengthSegments: 3100,
    rivalSkill: 1.22,
    maxCurvature: 5.2,
    sceneryType: SCENERY.AUTUMN,
    controlPoints: [
      [35, 10], [58, 16], [72, 28], [66, 42], [84, 50], [92, 66],
      [76, 80], [56, 74], [44, 60], [28, 68], [14, 56], [22, 40],
      [8, 32], [15, 20]
    ],
    roadColors: ['#3d352d', '#463d34'],
    curbColors: ['#e8a200', '#ffffff'],
    groundColors: ['#b8691c', '#a85c17', '#c9791f'],
    mountainColor: '#5a3414'
  },
  {
    name: 'Volcán',
    lengthSegments: 4250,
    rivalSkill: 1.27,
    maxCurvature: 6.4,
    sceneryType: SCENERY.VOLCANO,
    controlPoints: [
      [48, 10], [76, 12], [90, 22], [82, 34], [62, 30], [50, 42],
      [66, 52], [86, 56], [94, 70], [78, 82], [58, 76], [42, 86],
      [22, 80], [10, 66], [24, 56], [12, 44], [8, 28], [20, 10]
    ],
    roadColors: ['#26232a', '#2f2b33'],
    curbColors: ['#ff6a00', '#111111'],
    groundColors: ['#4a3535', '#3f2c2c', '#573e3e'],
    mountainColor: '#7a2a1a'
  },
  {
    name: 'Parque Real',
    inspiration: 'Monza',
    lengthSegments: 4200,
    rivalSkill: 1.30,
    maxCurvature: 4.2,
    sceneryType: SCENERY.FOREST,
    controlPoints: [
      [18, 58], [40, 58], [62, 58], [80, 58], [86, 55], [80, 51],
      [88, 48], [94, 40], [96, 28], [88, 18], [76, 14], [66, 18],
      [58, 24], [50, 24], [42, 16], [30, 12], [18, 16], [10, 28], [8, 44]
    ],
    roadColors: ['#55555c', '#5e5e66'],
    curbColors: ['#e10600', '#ffffff'],
    groundColors: ['#2f8f3a', '#2a8234', '#37a043'],
    mountainColor: '#4d6d58'
  },
  {
    name: 'Puerto Principado',
    inspiration: 'Mónaco',
    lengthSegments: 2300,
    rivalSkill: 1.33,
    maxCurvature: 6.8,
    sceneryType: SCENERY.CITY,
    controlPoints: [
      [14, 50], [26, 56], [42, 58], [56, 54], [66, 58], [80, 56],
      [88, 46], [84, 36], [72, 30], [62, 34], [56, 26], [44, 22],
      [34, 28], [22, 24], [12, 32], [8, 42]
    ],
    roadColors: ['#2b2b30', '#34343a'],
    curbColors: ['#e10600', '#ffffff'],
    groundColors: ['#7e8a96', '#74808c', '#8894a0'],
    mountainColor: '#3a4658'
  },
  {
    name: 'Colinas doradas',
    inspiration: 'Suzuka',
    lengthSegments: 3600,
    rivalSkill: 1.36,
    maxCurvature: 3.6,
    sceneryType: SCENERY.AUTUMN,
    bridgeHeight: 14500,
    controlPoints: [
      [43.8, 44.6], [49.0, 39.1], [54.1, 33.6], [59.3, 28.1], [65.5, 23.4], [71.7, 22.0],
      [77.9, 23.1], [83.2, 26.6], [86.8, 31.8], [88.0, 38.0], [86.8, 44.2], [83.2, 49.4],
      [77.9, 52.9], [71.7, 54.0], [65.5, 52.6], [59.3, 47.9], [54.1, 42.4], [49.0, 36.9],
      [43.8, 31.4], [34.5, 23.4], [28.3, 22.0], [22.1, 23.1], [16.8, 26.6], [13.2, 31.8],
      [12.0, 38.0], [13.2, 44.2], [16.8, 49.4], [22.1, 52.9], [28.3, 54.0], [34.5, 52.6]
    ],
    roadColors: ['#4a4540', '#524d47'],
    curbColors: ['#e8a200', '#111111'],
    groundColors: ['#a8721e', '#9a6619', '#b67f24'],
    mountainColor: '#5a3414'
  },
  {
    name: 'Bosque de arden',
    inspiration: 'Spa',
    lengthSegments: 4600,
    rivalSkill: 1.39,
    maxCurvature: 5.0,
    sceneryType: SCENERY.FOREST,
    elevationFn: u => 4200 * Math.sin(2 * Math.PI * u) + 1800 * Math.sin(6 * Math.PI * u + 1),
    controlPoints: [
      [20, 56], [44, 60], [68, 58], [84, 50], [90, 38], [80, 30], [68, 34],
      [60, 26], [66, 14], [52, 8], [36, 12], [28, 22], [14, 26], [8, 40]
    ],
    roadColors: ['#40454b', '#494e55'],
    curbColors: ['#e10600', '#ffffff'],
    groundColors: ['#1c5a2c', '#184f26', '#216a33'],
    mountainColor: '#2b4a3a'
  },
  {
    name: 'Gran ciudad',
    inspiration: 'Buenos Aires',
    lengthSegments: 3300,
    rivalSkill: 1.42,
    maxCurvature: 4.8,
    sceneryType: SCENERY.SPEEDWAY,
    controlPoints: [
      [16, 60], [40, 62], [64, 60], [84, 56], [92, 46], [88, 34], [74, 30],
      [64, 36], [54, 30], [60, 20], [48, 12], [32, 16], [26, 26], [14, 30], [8, 44]
    ],
    roadColors: ['#505057', '#5a5a62'],
    curbColors: ['#00a8e8', '#ffffff'],
    groundColors: ['#4fae4a', '#46a043', '#58b852'],
    mountainColor: '#6b7f8e'
  },
  {
    name: 'Desierto de Sakhir',
    inspiration: 'Bahréin',
    lengthSegments: 3900,
    rivalSkill: 1.45,
    maxCurvature: 5.8,
    sceneryType: SCENERY.DESERT,
    controlPoints: [
      [16, 66], [44, 66], [72, 66], [86, 62], [78, 52], [62, 52],
      [72, 42], [88, 38], [92, 26], [76, 18], [56, 22], [48, 34],
      [36, 30], [42, 16], [24, 12], [10, 22], [10, 46]
    ],
    roadColors: ['#46423d', '#504b45'],
    curbColors: ['#e10600', '#ffffff'],
    groundColors: ['#d4ae66', '#c8a159', '#deb872'],
    mountainColor: '#9e6838'
  },
  {
    name: 'Dunas del norte',
    inspiration: 'Zandvoort',
    lengthSegments: 3450,
    rivalSkill: 1.48,
    maxCurvature: 5.6,
    sceneryType: SCENERY.COAST,
    elevationFn: u => 2800 * Math.sin(4 * Math.PI * u) + 1400 * Math.cos(6 * Math.PI * u),
    controlPoints: [
      [18, 62], [46, 64], [72, 62], [88, 52], [82, 40], [66, 44],
      [58, 36], [74, 26], [86, 16], [68, 10], [50, 16], [44, 28],
      [32, 26], [24, 16], [12, 24], [10, 44]
    ],
    roadColors: ['#3d424a', '#464b54'],
    curbColors: ['#ff6a00', '#ffffff'],
    groundColors: ['#c2b280', '#b5a472', '#cfc08e'],
    mountainColor: '#7e8c99'
  },
  {
    name: 'Costa Esmeralda',
    inspiration: 'Túnel Costero',
    lengthSegments: 3850,
    rivalSkill: 1.35,
    maxCurvature: 5.9,
    sceneryType: SCENERY.COAST,
    coastal: true,
    tunnelRange: [1150, 1780],
    elevationFn: u => 1600 * Math.sin(2 * Math.PI * u - 0.5),
    controlPoints: [
      [16, 62], [42, 64], [68, 62], [86, 54], [94, 40], [88, 24],
      [74, 14], [56, 12], [44, 20], [52, 32], [68, 36], [62, 46],
      [44, 44], [32, 34], [18, 36], [10, 48]
    ],
    roadColors: ['#343842', '#3d424e'],
    curbColors: ['#00e5ff', '#ffffff'],
    groundColors: ['#2ca880', '#259672', '#33ba8e'],
    mountainColor: '#3b5c78'
  },
  {
    name: 'Acantilado del Túnel',
    inspiration: 'IndyCar + Puente',
    lengthSegments: 3750,
    rivalSkill: 1.40,
    maxCurvature: 5.6,
    sceneryType: SCENERY.COAST,
    coastal: true,
    banked: true,
    tunnelRange: [1220, 2120],
    bridgeHeight: 11800,
    bridgeSpan: { start: 2320, end: 3020, rampLength: 160, style: 'suspension' },
    elevationFn: u => 1400 + 1100 * Math.sin(2 * Math.PI * u) + 500 * Math.cos(4 * Math.PI * u),
    controlPoints: [
      [14, 58], [38, 62], [66, 62], [88, 52], [94, 34], [84, 18],
      [64, 14], [48, 24], [34, 14], [18, 20], [10, 38]
    ],
    roadColors: ['#333944', '#3c4350'],
    curbColors: ['#ff9a1f', '#00e5ff'],
    groundColors: ['#29a37b', '#228f6c', '#30b588'],
    mountainColor: '#34536e'
  },
  {
    name: 'Marina Nocturna',
    inspiration: 'Singapur',
    lengthSegments: 3900,
    rivalSkill: 1.50,
    maxCurvature: 6.1,
    sceneryType: SCENERY.CITY,
    coastal: true,
    banked: true,
    tunnelRange: [1480, 1940],
    bridgeHeight: 9600,
    bridgeSpan: { start: 2420, end: 2980, rampLength: 150, style: 'suspension' },
    controlPoints: [
      [16, 62], [44, 62], [70, 62], [86, 54], [90, 40], [78, 32],
      [86, 20], [72, 12], [54, 16], [48, 28], [36, 26], [30, 14],
      [14, 18], [8, 34], [16, 46], [8, 54]
    ],
    roadColors: ['#242732', '#2d3140'],
    curbColors: ['#00f5d4', '#ff2fb0'],
    groundColors: ['#2a3c48', '#22313c', '#334856'],
    mountainColor: '#25324a'
  }
];

// Pistas de la Categoría GT: las 18 de F1 más pistas nuevas inspiradas en el calendario 2025
// Orden: siguen el calendario F1 2025 — R5 Jeddah, R6 Miami, R7 Imola, R12 Silverstone, R21 Interlagos
export const GT_TRACKS = [
  ...TRACKS,
  {
    name: 'Circuito del Sur',
    lengthSegments: 4100,
    rivalSkill: 1.54,
    maxCurvature: 5.4,
    sceneryType: SCENERY.COAST,
    coastal: true,
    banked: true,
    tunnelRange: [1300, 1780],
    elevationFn: u => 1500 * Math.sin(2 * Math.PI * u) + 750 * Math.cos(4 * Math.PI * u),
    controlPoints: [
      [16, 60], [42, 62], [68, 60], [88, 52], [92, 36], [80, 24],
      [66, 28], [56, 18], [40, 14], [26, 22], [14, 18], [8, 34], [12, 48]
    ],
    roadColors: ['#343842', '#3d424e'],
    curbColors: ['#00e5ff', '#ffd400'],
    groundColors: ['#258a68', '#1f785a', '#2c9c76'],
    mountainColor: '#365068'
  },
  {
    // R5 — Arabia Saudita: Jeddah Corniche Circuit
    // Callejero nocturno superrápido, paredes muy cercanas, tramos de alta velocidad entre muros
    name: 'Cornisa de Jeddah',
    inspiration: 'Jeddah',
    lengthSegments: 3800,
    rivalSkill: 1.56,
    maxCurvature: 5.2,
    sceneryType: SCENERY.CITY,
    coastal: true,
    banked: false,
    tunnelRange: [2100, 2480],
    controlPoints: [
      [14, 56], [32, 58], [52, 60], [72, 58], [88, 50], [94, 36],
      [88, 24], [76, 18], [62, 22], [56, 34], [44, 30], [34, 20],
      [20, 16], [10, 26], [8, 42]
    ],
    roadColors: ['#28282e', '#323238'],
    curbColors: ['#009b3a', '#fff'],
    groundColors: ['#4a4a52', '#424248', '#525258'],
    mountainColor: '#282832'
  },
  {
    // R6 — Miami: Miami International Autodrome
    // Circuito mixto alrededor del Hard Rock Stadium, curvas medias y largas rectas
    name: 'Autódromo de Miami',
    inspiration: 'Miami',
    lengthSegments: 3600,
    rivalSkill: 1.58,
    maxCurvature: 5.6,
    sceneryType: SCENERY.CITY,
    coastal: true,
    controlPoints: [
      [18, 54], [38, 56], [60, 54], [78, 48], [90, 36], [86, 22],
      [72, 14], [56, 16], [46, 26], [52, 38], [40, 44], [26, 42],
      [14, 36], [10, 24], [14, 14], [22, 10], [32, 14]
    ],
    roadColors: ['#303840', '#3a444c'],
    curbColors: ['#ff6b00', '#00aaff'],
    groundColors: ['#3a9a6a', '#329060', '#44a876'],
    mountainColor: '#3a5068'
  },
  {
    // R7 — Emilia Romagna: Imola (Autodromo Enzo e Dino Ferrari)
    // Histórico, muy técnico, compacto, con subidas y bajadas pronunciadas
    name: 'Autodromo de Imola',
    inspiration: 'Imola',
    lengthSegments: 3200,
    rivalSkill: 1.60,
    maxCurvature: 6.2,
    sceneryType: SCENERY.FOREST,
    elevationFn: u => 2200 * Math.sin(2 * Math.PI * u) + 900 * Math.sin(4 * Math.PI * u + 0.8),
    controlPoints: [
      [30, 56], [50, 58], [70, 54], [84, 44], [88, 30], [78, 20],
      [64, 18], [52, 26], [44, 20], [32, 14], [18, 20], [10, 34],
      [12, 46]
    ],
    roadColors: ['#4a4a4a', '#545454'],
    curbColors: ['#e10600', '#fff'],
    groundColors: ['#1c6630', '#186028', '#217538'],
    mountainColor: '#3a5240'
  },
  {
    // R12 — Gran Bretaña: Silverstone Circuit
    // Muy rápido, curvas de alta velocidad encadenadas, pista amplia y fluida
    name: 'Silverstone',
    inspiration: 'Silverstone',
    lengthSegments: 4400,
    rivalSkill: 1.62,
    maxCurvature: 4.8,
    sceneryType: SCENERY.SPEEDWAY,
    elevationFn: u => 800 * Math.sin(2 * Math.PI * u) + 400 * Math.cos(6 * Math.PI * u),
    controlPoints: [
      [22, 50], [44, 54], [66, 52], [84, 44], [92, 30], [84, 16],
      [66, 10], [48, 12], [36, 20], [26, 14], [12, 22], [8, 38]
    ],
    roadColors: ['#505058', '#5a5a62'],
    curbColors: ['#e10600', '#fff'],
    groundColors: ['#3a9040', '#348038', '#42a048'],
    mountainColor: '#5a6a70'
  },
  {
    // R21 — Brasil: Autodromo José Carlos Pace (Interlagos)
    // Sentido antihorario, muy ondulado, histórico, con la subida final icónica
    name: 'Interlagos',
    inspiration: 'São Paulo',
    lengthSegments: 3100,
    rivalSkill: 1.64,
    maxCurvature: 5.8,
    sceneryType: SCENERY.CITY,
    elevationFn: u => 3200 * Math.sin(2 * Math.PI * u) + 1400 * Math.cos(4 * Math.PI * u + 0.4),
    controlPoints: [
      [44, 20], [60, 16], [76, 22], [86, 36], [80, 50], [64, 56],
      [50, 62], [36, 58], [22, 50], [14, 36], [18, 22], [32, 14]
    ],
    roadColors: ['#3c3c44', '#46464e'],
    curbColors: ['#009b3a', '#ffd700'],
    groundColors: ['#5a7a2a', '#507020', '#648432'],
    mountainColor: '#3a4830'
  }
];

// Opciones de campeonato: 3, 5, 8 o TODAS las pistas
export const CHAMPIONSHIP_LENGTHS = [3, 5, 8, TRACKS.length];

export const CATEGORIES = [
  {
    id: 'f1',
    name: 'Fórmula 1',
    shortName: 'F1',
    color: '#e10600',
    description: 'Categoría principal · ' + TRACKS.length + ' circuitos',
    tracks: TRACKS
  },
  {
    id: 'gt',
    name: 'GT Prototipos',
    shortName: 'GT PRO',
    color: '#00e5ff',
    description: GT_TRACKS.length + ' circuitos (F1 + Circuito del Sur)',
    tracks: GT_TRACKS
  }
];

export function getCategoryTracks(categoryIndex = 0) {
  return CATEGORIES[categoryIndex]?.tracks || TRACKS;
}

export function getChampionshipLengthsForCategory(categoryIndex = 0) {
  const count = getCategoryTracks(categoryIndex).length;
  return [3, 5, 8, count];
}
