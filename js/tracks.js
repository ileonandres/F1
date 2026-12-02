import { segL, PIT_LEN, G, TIRES, maxHp } from './state.js';

const LEGACY_TRACKS = [
  {
    name: 'Clásico',
    controlPoints: [
      [12, 12], [45, 10], [78, 11], [93, 22], [88, 36], [70, 40],
      [60, 34], [48, 40], [52, 54], [66, 62], [80, 58], [88, 70],
      [70, 84], [40, 82], [22, 72], [30, 58], [14, 48], [6, 30]
    ]
  },
  {
    name: 'Rayo del Desierto',
    controlPoints: [
      [30, 8], [55, 8], [80, 8], [93, 14], [97, 28], [88, 38],
      [72, 36], [64, 46], [70, 58], [86, 62], [94, 74], [82, 84],
      [55, 84], [30, 84], [12, 80], [6, 66], [16, 54], [28, 52],
      [34, 42], [22, 34], [10, 26], [12, 14]
    ]
  }
];

export const TRACKS = [
  { n: 'Clásico', len: 2750, rv: 1, mx: 5.5, sc: 0, cp: LEGACY_TRACKS[0].controlPoints, r: ['#4a4a4a', '#525252'], rb: ['#e10600', '#fff'], g: ['#1f9d3a', '#1b8c34', '#22a33f'], mt: '#5a6b8a' },
  { n: 'Rayo del desierto', len: 3600, rv: 1.05, mx: 5.5, sc: 1, cp: LEGACY_TRACKS[1].controlPoints, r: ['#6a6050', '#736958'], rb: ['#ffb000', '#111'], g: ['#d9b66a', '#cfa95b', '#e0c077'], mt: '#c98a4b' },
  { n: 'Gran recta', len: 3250, rv: 1.08, mx: 2.4, sc: 2, cp: [[30, 10], [55, 10], [80, 10], [94, 18], [96, 34], [86, 46], [68, 52], [50, 56], [34, 62], [18, 60], [6, 48], [6, 28], [14, 16]], r: ['#8a8a92', '#93939b'], rb: ['#2f6bff', '#fff'], g: ['#4fae4a', '#46a043', '#58b852'], mt: '#7fa1a8' },
  { n: 'Callejón urbano', len: 2500, rv: 1.12, mx: 6.3, sc: 3, cp: [[45, 12], [70, 12], [86, 12], [92, 24], [80, 30], [66, 30], [60, 40], [72, 48], [88, 52], [92, 66], [78, 74], [56, 74], [44, 64], [30, 70], [14, 66], [8, 50], [18, 40], [10, 28], [10, 16], [20, 12]], r: ['#26262b', '#303036'], rb: ['#ffd400', '#e10600'], g: ['#74747c', '#6a6a72', '#7e7e86'], mt: '#3e4658' },
  { n: 'Nevado', len: 4000, rv: 1.16, mx: 4.4, sc: 4, cp: [[36, 12], [52, 9], [72, 14], [90, 28], [94, 46], [80, 58], [62, 52], [48, 60], [52, 76], [40, 88], [20, 84], [8, 70], [6, 52], [14, 36], [22, 20]], r: ['#3b4350', '#434c5a'], rb: ['#e10600', '#111'], g: ['#eef4fa', '#e2ebf5', '#f7fbff'], mt: '#8fa3bd' },
  { n: 'Bahía del Sol', len: 3400, rv: 1.18, mx: 4.2, sc: 5, cp: [[40, 18], [62, 16], [84, 24], [94, 40], [88, 56], [70, 62], [58, 72], [64, 86], [48, 92], [28, 86], [18, 72], [10, 50], [20, 30]], r: ['#6d6d74', '#76767d'], rb: ['#00a8e8', '#fff'], g: ['#3fb08a', '#37a380', '#46bd94'], mt: '#d9c99a' },
  { n: 'Bosque otoñal', len: 3100, rv: 1.22, mx: 5.2, sc: 6, cp: [[35, 10], [58, 16], [72, 28], [66, 42], [84, 50], [92, 66], [76, 80], [56, 74], [44, 60], [28, 68], [14, 56], [22, 40], [8, 32], [15, 20]], r: ['#3d352d', '#463d34'], rb: ['#e8a200', '#fff'], g: ['#b8691c', '#a85c17', '#c9791f'], mt: '#5a3414' },
  { n: 'Volcán', len: 4250, rv: 1.27, mx: 6.4, sc: 7, cp: [[48, 10], [76, 12], [90, 22], [82, 34], [62, 30], [50, 42], [66, 52], [86, 56], [94, 70], [78, 82], [58, 76], [42, 86], [22, 80], [10, 66], [24, 56], [12, 44], [8, 28], [20, 10]], r: ['#26232a', '#2f2b33'], rb: ['#ff6a00', '#111'], g: ['#4a3535', '#3f2c2c', '#573e3e'], mt: '#7a2a1a' },
  { n: 'Parque Real', insp: 'Monza', len: 4200, rv: 1.30, mx: 4.2, sc: 0, cp: [[18, 58], [40, 58], [62, 58], [80, 58], [86, 55], [80, 51], [88, 48], [94, 40], [96, 28], [88, 18], [76, 14], [66, 18], [58, 24], [50, 24], [42, 16], [30, 12], [18, 16], [10, 28], [8, 44]], r: ['#55555c', '#5e5e66'], rb: ['#e10600', '#fff'], g: ['#2f8f3a', '#2a8234', '#37a043'], mt: '#4d6d58' },
  { n: 'Puerto Principado', insp: 'Mónaco', len: 2300, rv: 1.33, mx: 6.8, sc: 3, cp: [[14, 50], [26, 56], [42, 58], [56, 54], [66, 58], [80, 56], [88, 46], [84, 36], [72, 30], [62, 34], [56, 26], [44, 22], [34, 28], [22, 24], [12, 32], [8, 42]], r: ['#2b2b30', '#34343a'], rb: ['#e10600', '#fff'], g: ['#7e8a96', '#74808c', '#8894a0'], mt: '#3a4658' },
  { n: 'Colinas doradas', insp: 'Suzuka', len: 3600, rv: 1.36, mx: 3.6, sc: 6, bridge: 14500, cp: [[43.8, 44.6], [49.0, 39.1], [54.1, 33.6], [59.3, 28.1], [65.5, 23.4], [71.7, 22.0], [77.9, 23.1], [83.2, 26.6], [86.8, 31.8], [88.0, 38.0], [86.8, 44.2], [83.2, 49.4], [77.9, 52.9], [71.7, 54.0], [65.5, 52.6], [59.3, 47.9], [54.1, 42.4], [49.0, 36.9], [43.8, 31.4], [34.5, 23.4], [28.3, 22.0], [22.1, 23.1], [16.8, 26.6], [13.2, 31.8], [12.0, 38.0], [13.2, 44.2], [16.8, 49.4], [22.1, 52.9], [28.3, 54.0], [34.5, 52.6]], r: ['#4a4540', '#524d47'], rb: ['#e8a200', '#111'], g: ['#a8721e', '#9a6619', '#b67f24'], mt: '#5a3414' },
  { n: 'Bosque de arden', insp: 'Spa', len: 4600, rv: 1.39, mx: 5.0, sc: 0, el: u => 4200 * Math.sin(2 * Math.PI * u) + 1800 * Math.sin(6 * Math.PI * u + 1), cp: [[20, 56], [44, 60], [68, 58], [84, 50], [90, 38], [80, 30], [68, 34], [60, 26], [66, 14], [52, 8], [36, 12], [28, 22], [14, 26], [8, 40]], r: ['#40454b', '#494e55'], rb: ['#e10600', '#fff'], g: ['#1c5a2c', '#184f26', '#216a33'], mt: '#2b4a3a' },
  { n: 'Gran ciudad', insp: 'Buenos Aires', len: 3300, rv: 1.42, mx: 4.8, sc: 2, cp: [[16, 60], [40, 62], [64, 60], [84, 56], [92, 46], [88, 34], [74, 30], [64, 36], [54, 30], [60, 20], [48, 12], [32, 16], [26, 26], [14, 30], [8, 44]], r: ['#505057', '#5a5a62'], rb: ['#00a8e8', '#fff'], g: ['#4fae4a', '#46a043', '#58b852'], mt: '#6b7f8e' },
  { n: 'Desierto de Sakhir', insp: 'Bahréin', len: 3900, rv: 1.45, mx: 5.8, sc: 1, cp: [[16, 66], [44, 66], [72, 66], [86, 62], [78, 52], [62, 52], [72, 42], [88, 38], [92, 26], [76, 18], [56, 22], [48, 34], [36, 30], [42, 16], [24, 12], [10, 22], [10, 46]], r: ['#46423d', '#504b45'], rb: ['#e10600', '#fff'], g: ['#d4ae66', '#c8a159', '#deb872'], mt: '#9e6838' },
  { n: 'Dunas del norte', insp: 'Zandvoort', len: 3450, rv: 1.48, mx: 5.6, sc: 5, el: u => 2800 * Math.sin(4 * Math.PI * u) + 1400 * Math.cos(6 * Math.PI * u), cp: [[18, 62], [46, 64], [72, 62], [88, 52], [82, 40], [66, 44], [58, 36], [74, 26], [86, 16], [68, 10], [50, 16], [44, 28], [32, 26], [24, 16], [12, 24], [10, 44]], r: ['#3d424a', '#464b54'], rb: ['#ff6a00', '#fff'], g: ['#c2b280', '#b5a472', '#cfc08e'], mt: '#7e8c99' },
  { n: 'Costa Esmeralda', insp: 'Túnel Costero', len: 3850, rv: 1.35, mx: 5.9, sc: 5, costa: 1, tunnel: [1150, 1780], el: u => 1600 * Math.sin(2 * Math.PI * u - 0.5), cp: [[16, 62], [42, 64], [68, 62], [86, 54], [94, 40], [88, 24], [74, 14], [56, 12], [44, 20], [52, 32], [68, 36], [62, 46], [44, 44], [32, 34], [18, 36], [10, 48]], r: ['#343842', '#3d424e'], rb: ['#00e5ff', '#ffffff'], g: ['#2ca880', '#259672', '#33ba8e'], mt: '#3b5c78' },
  { n: 'Acantilado del Túnel', insp: 'Costa Sur', len: 3750, rv: 1.40, mx: 5.4, sc: 5, costa: 1, tunnel: [1520, 2180], el: u => 1500 * Math.sin(2 * Math.PI * u), cp: [[14, 58], [38, 62], [66, 62], [86, 52], [92, 36], [82, 20], [64, 14], [48, 22], [36, 16], [20, 20], [10, 36]], r: ['#353a45', '#3e4452'], rb: ['#00e5ff', '#ffffff'], g: ['#29a37b', '#228f6c', '#30b588'], mt: '#3b5c78' }
];

export const MX = [];
export const MY = [];
export const segs = [];
export const ANG = [];
export const DEC = [];
export const DRSZ = [];
export const HY = [];
export const SALIDAS_BOXES = [];

// Desbloqueo temporal de todas las pistas para pruebas
G.nUn = TRACKS.length;
G.forceT = null;
/*
try {
  const savedUnlocked = +localStorage.getItem('f1n') || (localStorage.getItem('f1u') === '1' ? 2 : 1);
  G.nUn = Math.max(1, Math.min(TRACKS.length, savedUnlocked));
  const forcedTrack = localStorage.getItem('f1force');
  if (forcedTrack !== null && +forcedTrack < G.nUn) G.forceT = +forcedTrack;
} catch (err) {}
*/

export function inTunnel(segmentIndex) {
  const tunnelRange = TRACKS[G.track]?.tunnel;
  if (!tunnelRange) return false;
  const wrappedIndex = ((segmentIndex % G.N) + G.N) % G.N;
  return wrappedIndex >= tunnelRange[0] && wrappedIndex <= tunnelRange[1];
}

function interpolateSpline(controlPoints, subdivisions = 60) {
  const splinePoints = [];
  const count = controlPoints.length;
  for (let i = 0; i < count; i++) {
    const p0 = controlPoints[(i - 1 + count) % count];
    const p1 = controlPoints[i];
    const p2 = controlPoints[(i + 1) % count];
    const p3 = controlPoints[(i + 2) % count];
    for (let step = 0; step < subdivisions; step++) {
      const t = step / subdivisions;
      const t2 = t * t;
      const t3 = t2 * t;
      const point = [0, 1].map(axis =>
        0.5 * (
          2 * p1[axis] +
          (-p0[axis] + p2[axis]) * t +
          (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t2 +
          (-p0[axis] + 3 * p1[axis] - 3 * p2[axis] + p3[axis]) * t3
        )
      );
      splinePoints.push(point);
    }
  }
  splinePoints.push(splinePoints[0]);
  return splinePoints;
}

function findBridgeIntersection(totalSegments) {
  const step = 4;
  const ccw = (ax, ay, bx, by, cx, cy) => (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
  for (let i = 0; i < totalSegments; i += step) {
    const a = i;
    const b = (i + step) % totalSegments;
    for (let j = i + 250; j < totalSegments - 250; j += step) {
      const c = j;
      const d = (j + step) % totalSegments;
      const intersects =
        ccw(MX[a], MY[a], MX[c], MY[c], MX[d], MY[d]) !== ccw(MX[b], MY[b], MX[c], MY[c], MX[d], MY[d]) &&
        ccw(MX[a], MY[a], MX[b], MY[b], MX[c], MY[c]) !== ccw(MX[a], MY[a], MX[b], MY[b], MX[d], MY[d]);
      if (intersects) return { lo: i + 2, hi: j + 2 };
    }
  }
  return null;
}

export function build(controlPoints, totalSegments, maxCurvature, trackIndex) {
  G.N = totalSegments;
  G.L = totalSegments * segL;
  G.PIT_IN = totalSegments - 140;

  MX.length = 0;
  MY.length = 0;
  segs.length = 0;
  ANG.length = 0;

  const splinePoints = interpolateSpline(controlPoints);
  const cumulativeDist = [0];
  for (let i = 1; i < splinePoints.length; i++) {
    const dx = splinePoints[i][0] - splinePoints[i - 1][0];
    const dy = splinePoints[i][1] - splinePoints[i - 1][1];
    cumulativeDist.push(cumulativeDist[i - 1] + Math.hypot(dx, dy));
  }

  const totalLength = cumulativeDist[cumulativeDist.length - 1];
  G.MS = totalLength / totalSegments;

  let sampleIdx = 0;
  for (let i = 0; i < totalSegments; i++) {
    const targetDist = (totalLength * i) / totalSegments;
    while (cumulativeDist[sampleIdx + 1] < targetDist) sampleIdx++;
    const segSpan = cumulativeDist[sampleIdx + 1] - cumulativeDist[sampleIdx] || 1;
    const frac = (targetDist - cumulativeDist[sampleIdx]) / segSpan;
    MX.push(splinePoints[sampleIdx][0] + (splinePoints[sampleIdx + 1][0] - splinePoints[sampleIdx][0]) * frac);
    MY.push(splinePoints[sampleIdx][1] + (splinePoints[sampleIdx + 1][1] - splinePoints[sampleIdx][1]) * frac);
  }

  const headings = [];
  for (let i = 0; i < totalSegments; i++) {
    const next = (i + 1) % totalSegments;
    headings.push(Math.atan2(MY[next] - MY[i], MX[next] - MX[i]));
  }

  const deltaAngles = headings.map((angle, i) => {
    let diff = angle - headings[(i - 1 + totalSegments) % totalSegments];
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    return diff;
  });

  const smoothedCurvatures = deltaAngles.map((_, i) => {
    let sum = 0;
    for (let offset = -20; offset <= 20; offset++) {
      sum += deltaAngles[(i + offset + totalSegments) % totalSegments];
    }
    return sum / 41;
  });

  const curvatureScale = maxCurvature / Math.max(...smoothedCurvatures.map(Math.abs));
  smoothedCurvatures.forEach(curv => {
    segs.push(curv * curvatureScale);
    ANG.push(curv);
  });

  // Elevación y puente
  HY.length = 0;
  G.XO = null;
  for (let i = 0; i < totalSegments; i++) HY.push(0);

  const trackConfig = TRACKS[trackIndex];
  if (trackConfig?.el) {
    for (let i = 0; i < totalSegments; i++) {
      HY[i] = trackConfig.el(i / totalSegments);
    }
  }
  if (trackConfig?.bridge) {
    const crossover = findBridgeIntersection(totalSegments);
    if (crossover) {
      G.XO = crossover;
      for (let i = 0; i < totalSegments; i++) {
        let distFromBridge = Math.abs(i - crossover.hi);
        distFromBridge = Math.min(distFromBridge, totalSegments - distFromBridge);
        const rampFactor = Math.max(0, Math.min(1, (distFromBridge - 110) / 320));
        HY[i] = trackConfig.bridge * (1 - rampFactor * rampFactor * (3 - 2 * rampFactor));
      }
    }
  }

  // Zonas DRS (las 2 rectas más largas)
  DRSZ.length = 0;
  const straightThreshold = 0.1 * maxCurvature + 0.05;
  const straightRuns = [];
  let runStart = -1;
  for (let i = 0; i <= totalSegments; i++) {
    const isStraight = i < totalSegments && Math.abs(segs[i]) < straightThreshold;
    if (isStraight && runStart < 0) runStart = i;
    if (!isStraight && runStart >= 0) {
      if (i - runStart >= 70) straightRuns.push([runStart + 8, i - 8]);
      runStart = -1;
    }
  }
  straightRuns.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  straightRuns.slice(0, 2).forEach(zone => DRSZ.push(zone));

  // Salidas secundarias hacia el boxes real (evitan puentes, túneles y la entrada principal)
  const tunnelRange = trackConfig?.tunnel;
  SALIDAS_BOXES.length = 0;
  const largoSalida = 56;
  const esTramoValidoSalida = inicio => {
    for (let k = -10; k <= largoSalida + 10; k++) {
      const segIdx = ((inicio + k) % totalSegments + totalSegments) % totalSegments;
      if (Math.abs(HY[segIdx] || 0) > 350) return false;
      if (tunnelRange && segIdx >= tunnelRange[0] - 15 && segIdx <= tunnelRange[1] + 15) return false;
      const pitOff = ((segIdx - G.PIT_IN) % totalSegments + totalSegments) % totalSegments;
      if (pitOff < PIT_LEN + 40 || pitOff > totalSegments - 40) return false;
    }
    return true;
  };
  for (const fraccion of [0.24, 0.5, 0.74]) {
    const objetivo = Math.floor(totalSegments * fraccion);
    for (let paso = 0; paso < 420; paso += 12) {
      for (const dir of [1, -1]) {
        const candidato = ((objetivo + dir * paso) % totalSegments + totalSegments) % totalSegments;
        if (esTramoValidoSalida(candidato)) {
          const repetido = SALIDAS_BOXES.some(sal => Math.abs(sal.inicio - candidato) < 180);
          if (!repetido) {
            SALIDAS_BOXES.push({ inicio: candidato, fin: (candidato + largoSalida) % totalSegments, largo: largoSalida });
            paso = 9999;
            break;
          }
        }
      }
    }
  }

  // Decoración lateral (se omite dentro y cerca de los portales del túnel)
  DEC.length = 0;
  for (let i = 0; i < totalSegments; i++) {
    const items = [];
    const nearOrInsideTunnel = tunnelRange && i >= tunnelRange[0] - 12 && i <= tunnelRange[1] + 12;

    if (!nearOrInsideTunnel && i % 5 === 0 && HY[i] < 1200) {
      const hash1 = ((i * 2654435761) >>> 0) / 4294967296;
      const hash2 = (((i * 40503 + 7) >>> 0) % 1000) / 1000;
      const side = i % 10 === 0 ? -1 : 1;
      items.push({ x: side * (1.45 + hash1 * 0.9), t: Math.floor(hash2 * 3) });
      if (hash2 > 0.55) {
        items.push({ x: -side * (1.6 + hash1 * 0.8), t: Math.floor(hash1 * 3) });
      }
    }

    if (!nearOrInsideTunnel && (i < 50 || i >= totalSegments - 30) && i % 4 === 0) {
      items.push({ x: 2.05, t: 9 }, { x: -2.05, t: 9 });
    }

    const pitOffset = ((i - G.PIT_IN) % totalSegments + totalSegments) % totalSegments;
    const isPitZone = pitOffset < PIT_LEN + 12 || pitOffset > totalSegments - 16;
    const enSalidaBox = SALIDAS_BOXES.some(sal => ((i - sal.inicio + totalSegments) % totalSegments) < sal.largo + 8);
    DEC.push((isPitZone || enSalidaBox) ? items.filter(dec => dec.x < 0) : items);
  }
}

export const MW = 112;
export const MH = 96;
export const mc = document.createElement('canvas');
mc.width = MW;
mc.height = MH;

let minX, maxX, minY, maxY, mapScale, offsetX, offsetY;

export function mp(segmentIndex) {
  const wrapped = ((segmentIndex % G.N) + G.N) % G.N;
  return [
    offsetX + (MX[wrapped] - minX) * mapScale,
    offsetY + (MY[wrapped] - minY) * mapScale
  ];
}

export function drawMini() {
  const totalSegments = G.N;
  minX = Math.min(...MX);
  maxX = Math.max(...MX);
  minY = Math.min(...MY);
  maxY = Math.max(...MY);
  mapScale = Math.min((MW - 12) / (maxX - minX), (MH - 12) / (maxY - minY));
  offsetX = (MW - (maxX - minX) * mapScale) / 2;
  offsetY = (MH - (maxY - minY) * mapScale) / 2;

  const ctx = mc.getContext('2d');
  ctx.clearRect(0, 0, MW, MH);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Borde negro exterior
  ctx.beginPath();
  for (let i = 0; i <= totalSegments; i += 4) {
    const [px, py] = mp(i);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#000';
  ctx.stroke();

  // Trazado coloreado por dificultad de curva
  for (let i = 0; i < totalSegments; i += 4) {
    const curvature = Math.abs(segs[i]);
    const [x1, y1] = mp(i);
    const [x2, y2] = mp(i + 4);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = 4;
    ctx.strokeStyle =
      curvature < 1 ? '#3ddc5a' :
      curvature < 2.8 ? '#ffe14a' :
      curvature < 4.2 ? '#ff9a1f' : '#ff3b30';
    ctx.stroke();
  }

  // Resaltado del túnel en cian
  const tunnelRange = TRACKS[G.track]?.tunnel;
  if (tunnelRange) {
    ctx.save();
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 6.5;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    for (let i = tunnelRange[0]; i <= tunnelRange[1]; i += 4) {
      const [px, py] = mp(i);
      i === tunnelRange[0] ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Marca de puente elevado
  if (G.XO) {
    ctx.save();
    ctx.strokeStyle = '#ffd400';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = G.XO.hi - 90; i <= G.XO.hi + 90; i += 10) {
      const [px, py] = mp(i);
      i === G.XO.hi - 90 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
    const [bx, by] = mp(G.XO.hi);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx - 4, by - 4, 8, 8);
    ctx.restore();
  }

  // Salidas al boxes en minimapa
  for (const sal of SALIDAS_BOXES) {
    const [sx, sy] = mp(sal.inicio + 12);
    ctx.fillStyle = '#ff9a1f';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
  }

  // Línea de meta
  const [startX, startY] = mp(0);
  const [nextX, nextY] = mp(3);
  const startAngle = Math.atan2(nextY - startY, nextX - startX) + Math.PI / 2;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(startX - Math.cos(startAngle) * 4, startY - Math.sin(startAngle) * 4);
  ctx.lineTo(startX + Math.cos(startAngle) * 4, startY + Math.sin(startAngle) * 4);
  ctx.stroke();

  // Zonas DRS
  ctx.strokeStyle = '#00ff88';
  ctx.lineWidth = 1.3;
  DRSZ.forEach(zone => {
    ctx.beginPath();
    for (let i = zone[0]; i <= zone[1]; i += 4) {
      const [px, py] = mp(i);
      i === zone[0] ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  });
}

export function loadBest(trackIndex) {
  try {
    const stored = localStorage.getItem('f1b' + trackIndex);
    return stored ? +stored : null;
  } catch (err) {
    return null;
  }
}

export function setTrack(trackIndex) {
  G.bests[G.track] = G.best;
  G.track = trackIndex;
  G.best = G.bests[trackIndex] != null ? G.bests[trackIndex] : loadBest(trackIndex);
  const track = TRACKS[trackIndex];
  build(track.cp, track.len, track.mx, trackIndex);
  drawMini();
}

export function toggleTrack(direction) {
  if (G.nUn > 1 && !G.pitMode && !G.ch && G.forceT == null) {
    setTrack((G.track + (direction || 1) + G.nUn) % G.nUn);
  }
}

export function pickTire(tireIndex) {
  const state = G.s;
  G.sel = tireIndex;
  G.tire = TIRES[tireIndex];

  if (G.pitMode) {
    G.pitMode = false;
    state.wear = 0;
    state.tmp = 55;
    state.pitT = 2.6;
    state.pm = 0;
    state.pitHit = false;
    state.pitJudged = false;
    state.pit = false;
    state.hp = Math.min(maxHp(), state.hp + 35);
  } else {
    state.hp = maxHp();
    G.forceT = null;
    try { localStorage.removeItem('f1force'); } catch (err) {}
    state.qCars = state.cars;
    state.cars = [];
    state.items = [];
    state.nit = 100;
    G.qAsk = true;
  }
  G.menu = false;
}

export function trackAt(segmentFloat, lateralOffset) {
  const totalSegments = G.N;
  const baseIdx = Math.floor(segmentFloat);
  const frac = segmentFloat - baseIdx;
  const idxA = ((baseIdx % totalSegments) + totalSegments) % totalSegments;
  const idxB = (idxA + 1) % totalSegments;
  const tangent = Math.atan2(MY[idxB] - MY[idxA], MX[idxB] - MX[idxA]);
  const halfWidth = 10 * G.MS;

  return [
    MX[idxA] + (MX[idxB] - MX[idxA]) * frac - Math.sin(tangent) * lateralOffset * halfWidth,
    MY[idxA] + (MY[idxB] - MY[idxA]) * frac + Math.cos(tangent) * lateralOffset * halfWidth,
    tangent
  ];
}

export function trkTang(trackPos) {
  const totalSegments = G.N;
  const idxA = Math.floor(trackPos / segL) % totalSegments;
  const idxB = (idxA + 1) % totalSegments;
  return Math.atan2(MY[idxB] - MY[idxA], MX[idxB] - MX[idxA]);
}