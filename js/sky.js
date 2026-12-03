import { CANVAS_WIDTH, HORIZON_Y } from './config.js';
import { ctx, gameState } from './state.js';

const STAR_CATALOG = [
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
  ['Dschubba', 16.006, -22.62, 2.3, 'b'], ['ε Cen', 13.665, -53.47, 2.3, 'b'],
  ['α Lup', 14.699, -47.39, 2.3, 'b'], ['η Cen', 14.592, -42.16, 2.3, 'b'],
  ['κ Sco', 17.708, -39.03, 2.4, 'b'], ['ε Sco', 16.836, -34.29, 2.3, 'o'],
  ['γ Cen', 12.692, -48.96, 2.2, 'w'], ['Aludra', 7.402, -29.30, 2.45, 'b'],
  ['Meissa', 5.585, 9.93, 3.3, 'b'], ['Ascella', 19.044, -29.88, 2.6, 'w'],
  ['Kaus Media', 18.350, -29.83, 2.7, 'o'], ['Kaus Borealis', 18.466, -25.42, 2.8, 'o'],
  ['Alnasl', 18.097, -30.42, 2.98, 'o'], ['Tau Sgr', 19.116, -27.67, 3.3, 'o'],
  ['Phi Sgr', 18.761, -26.99, 3.2, 'b'], ['Imai', 12.252, -58.75, 2.8, 'b'],
  ['ε Cru', 12.354, -60.40, 3.6, 'o'], ['Graffias', 16.090, -19.81, 2.6, 'b'],
  ['π Sco', 15.981, -26.11, 2.9, 'b'], ['μ1 Sco', 16.864, -38.05, 3.0, 'b'],
  ['ζ2 Sco', 16.909, -42.36, 3.6, 'o'], ['ι1 Sco', 17.793, -40.13, 3.0, 'w'],
  ['Lesath', 17.512, -37.30, 2.7, 'b'], ['ζ Cen', 13.925, -47.29, 2.55, 'b'],
  ['δ Cen', 12.139, -50.72, 2.6, 'b'], ['ι Cen', 13.343, -36.71, 2.75, 'w'],
  ['θ Car', 10.716, -64.39, 2.7, 'b'], ['κ Vel', 9.369, -55.01, 2.5, 'b'],
  ['Gienah', 12.263, -17.54, 2.6, 'b'], ['Algorab', 12.498, -16.52, 2.95, 'w'],
  ['Kraz', 12.573, -23.40, 2.65, 'o'], ['Minkar', 12.169, -22.62, 3.0, 'o'],
  ['β TrA', 15.919, -63.43, 2.85, 'w'], ['γ TrA', 15.315, -68.68, 2.9, 'b'],
  ['β Gru', 22.711, -46.88, 2.1, 'o'], ['Zubenelgenubi', 14.848, -16.04, 2.75, 'w'],
  ['Zubeneschamali', 15.283, -9.38, 2.6, 'b'], ['β Lup', 14.975, -43.13, 2.7, 'b'],
  ['Phact', 5.661, -34.07, 2.65, 'w'], ['α Tuc', 22.308, -60.26, 2.86, 'o'],
  ['α Hyi', 1.980, -61.57, 2.86, 'w'], ['β Hyi', 0.429, -77.25, 2.8, 'y'],
  ['σ Oct', 21.147, -88.96, 5.4, 'w']
];

const SPANISH_STAR_NAMES = {
  Sirius: 'Sirio', Canopus: 'Canopo', Rigil: 'α Centauri', Arcturus: 'Arturo',
  Vega: 'Vega', Rigel: 'Rigel', Procyon: 'Proción', Achernar: 'Achernar',
  Betelgeuse: 'Betelgeuse', Hadar: 'Hadar', Altair: 'Altair', Acrux: 'Acrux',
  Aldebaran: 'Aldebarán', Antares: 'Antares', Spica: 'Espiga', Pollux: 'Pólux',
  Fomalhaut: 'Fomalhaut', Mimosa: 'Mimosa', Regulus: 'Régulo', Adhara: 'Adhara',
  Gacrux: 'Gacrux', Shaula: 'Shaula', Miaplacidus: 'Miaplacidus',
  Alnilam: 'Alnilam', Alnair: 'Alnair', Alnitak: 'Alnitak', Regor: 'Regor'
};

const CONSTELLATIONS = [
  ['Cruz del Sur', [['Acrux', 'Gacrux'], ['Mimosa', 'Imai']]],
  ['Orión', [['Betelgeuse', 'Meissa'], ['Meissa', 'Bellatrix'], ['Betelgeuse', 'Alnitak'], ['Bellatrix', 'Mintaka'], ['Alnitak', 'Alnilam'], ['Alnilam', 'Mintaka'], ['Alnitak', 'Saiph'], ['Mintaka', 'Rigel']]],
  ['Escorpio', [['Graffias', 'Dschubba'], ['Dschubba', 'Antares'], ['Dschubba', 'π Sco'], ['Antares', 'ε Sco'], ['ε Sco', 'μ1 Sco'], ['μ1 Sco', 'ζ2 Sco'], ['ζ2 Sco', 'Sargas'], ['Sargas', 'ι1 Sco'], ['ι1 Sco', 'κ Sco'], ['κ Sco', 'Shaula'], ['Shaula', 'Lesath']]],
  ['Sagitario', [['Alnasl', 'Kaus Media'], ['Kaus Media', 'Kaus Borealis'], ['Kaus Borealis', 'Phi Sgr'], ['Phi Sgr', 'Nunki'], ['Nunki', 'Tau Sgr'], ['Tau Sgr', 'Ascella'], ['Ascella', 'Kaus Australis'], ['Kaus Australis', 'Alnasl'], ['Kaus Media', 'Ascella']]],
  ['Can Mayor', [['Sirius', 'Mirzam'], ['Sirius', 'Adhara'], ['Adhara', 'Wezen'], ['Wezen', 'Aludra'], ['Sirius', 'Wezen']]],
  ['Centauro', [['Rigil', 'Hadar'], ['Hadar', 'ε Cen'], ['ε Cen', 'ζ Cen'], ['ζ Cen', 'η Cen'], ['η Cen', 'Menkent'], ['Menkent', 'ι Cen'], ['Hadar', 'γ Cen'], ['γ Cen', 'δ Cen']]],
  ['Falsa Cruz', [['Avior', 'Aspidiske'], ['Aspidiske', 'κ Vel'], ['κ Vel', 'Alsephina'], ['Alsephina', 'Avior']]],
  ['Cuervo', [['Gienah', 'Algorab'], ['Algorab', 'Kraz'], ['Kraz', 'Minkar'], ['Minkar', 'Gienah']]],
  ['Triángulo Austral', [['Atria', 'β TrA'], ['β TrA', 'γ TrA'], ['γ TrA', 'Atria']]]
];

const STAR_RGB = {
  b: '175,200,255',
  w: '255,255,255',
  y: '255,244,205',
  o: '255,205,150',
  r: '255,165,135'
};

function equatorialToHorizontal(raHours, decDeg, lstHours) {
  const lat = (-34.6 * Math.PI) / 180;
  const dec = (decDeg * Math.PI) / 180;
  const hourAngle = ((lstHours - raHours) * 15 * Math.PI) / 180;
  return [
    Math.atan2(-Math.cos(dec) * Math.sin(hourAngle), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(hourAngle)),
    Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hourAngle))
  ];
}

function galacticToEquatorial(galLonDeg, galLatDeg) {
  const l = (galLonDeg * Math.PI) / 180;
  const b = (galLatDeg * Math.PI) / 180;
  const dG = (27.12825 * Math.PI) / 180;
  const lN = (122.93192 * Math.PI) / 180;
  const sinDec = Math.sin(b) * Math.sin(dG) + Math.cos(b) * Math.cos(dG) * Math.cos(lN - l);
  const yy = Math.cos(b) * Math.sin(lN - l);
  const xx = Math.sin(b) * Math.cos(dG) - Math.cos(b) * Math.sin(dG) * Math.cos(lN - l);
  const ra = 192.85948 + (Math.atan2(yy, xx) * 180) / Math.PI;
  return [((ra % 360) + 360) % 360 / 15, (Math.asin(sinDec) * 180) / Math.PI];
}

function buildSky() {
  const lst = (gameState.raceNumber * 3.3 + 18) % 24;
  const azOffset = (gameState.raceNumber * 1.9) % 6.2832;
  let seed = 4242 + gameState.raceNumber * 17;
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const gauss = () => rand() + rand() + rand() - 1.5;

  const projectStar = (ra, dec) => {
    const horiz = equatorialToHorizontal(ra, dec, lst);
    const alt = (horiz[1] * 180) / Math.PI;
    return { x: (((horiz[0] - azOffset) * 305.58) % 1920 + 1920) % 1920, y: HORIZON_Y - alt * 2.25, alt };
  };

  const sky = { catalog: [], indexByName: {}, stars: [], milkyWay: [], lines: [] };

  STAR_CATALOG.forEach((entry, idx) => {
    const pos = projectStar(entry[1], entry[2]);
    sky.catalog.push({ name: entry[0], x: pos.x, y: pos.y, alt: pos.alt, mag: entry[3], colorKey: entry[4] });
    sky.indexByName[entry[0]] = idx;
  });

  CONSTELLATIONS.forEach(group => {
    const segments = [];
    let sumX = 0;
    let sumY = 0;
    let count = 0;
    group[1].forEach(pair => {
      const a = sky.catalog[sky.indexByName[pair[0]]];
      const b = sky.catalog[sky.indexByName[pair[1]]];
      segments.push([a, b]);
      sumX += a.x + b.x;
      sumY += a.y + b.y;
      count += 2;
    });
    sky.lines.push({ name: group[0], segments, cx: sumX / count, cy: sumY / count });
  });

  for (let i = 0; i < 650; i++) {
    const az = rand() * 6.2832;
    const alt = (Math.asin(rand()) * 180) / Math.PI;
    if (alt > 58) continue;
    const mag = Math.pow(rand(), 2.4);
    sky.stars.push({
      x: (((az - azOffset) * 305.58) % 1920 + 1920) % 1920,
      y: HORIZON_Y - alt * 2.25,
      brightness: 0.3 + 0.6 * mag,
      size: mag > 0.8 ? 1.7 : mag > 0.4 ? 1.3 : 1,
      tint: rand(),
      phase: rand() * 6.28
    });
  }

  const mwDensity = l => {
    const d = ((l + 180) % 360 + 360) % 360 - 180;
    return 0.25 + 0.75 * Math.exp(-(d / 60) * (d / 60));
  };

  for (let l = 0; l < 360; l += 2) {
    const eq = galacticToEquatorial(l, 0);
    const pos = projectStar(eq[0], eq[1]);
    sky.milkyWay.push({ x: pos.x, y: pos.y, alt: pos.alt, density: mwDensity(l), l });
  }

  for (let i = 0; i < 6500; i++) {
    let l;
    do { l = rand() * 360; } while (rand() > mwDensity(l));
    const b = gauss() * 12 * (0.55 + 0.6 * mwDensity(l));
    const eq = galacticToEquatorial(l, b);
    const pos = projectStar(eq[0], eq[1]);
    if (pos.alt < 0.5 || pos.alt > 58) continue;
    sky.stars.push({
      x: pos.x,
      y: pos.y,
      brightness: 0.16 + 0.5 * rand() * mwDensity(l),
      size: 0.8,
      tint: rand(),
      phase: rand() * 6.28
    });
  }

  sky.clouds = [];
  for (let i = 0; i < 420; i++) {
    let l;
    do { l = rand() * 360; } while (rand() > mwDensity(l));
    const eq = galacticToEquatorial(l, gauss() * 9);
    const pos = projectStar(eq[0], eq[1]);
    if (pos.alt > -2 && pos.alt < 58) {
      sky.clouds.push({ x: pos.x, y: pos.y, r: 9 + rand() * 24, a: 0.04 + 0.1 * rand() * mwDensity(l) });
    }
  }

  sky.dust = [];
  for (let i = 0; i < 55; i++) {
    const l = -25 + rand() * 80;
    const eq = galacticToEquatorial((l + 360) % 360, gauss() * 3);
    const pos = projectStar(eq[0], eq[1]);
    if (pos.alt > -2 && pos.alt < 58) {
      sky.dust.push({ x: pos.x, y: pos.y, r: 5 + rand() * 8, a: 0.22 + 0.25 * rand() });
    }
  }

  sky.nebulae = [
    [10.75, -59.9, 11, '255,140,170'],
    [18.06, -24.4, 8, '255,160,190'],
    [5.59, -5.4, 5, '190,170,255'],
    [13.45, -47.5, 4, '255,240,215'],
    [0.40, -72.1, 3.5, '255,240,215'],
    [17.9, -23.0, 6, '255,150,180']
  ].map(n => {
    const pos = projectStar(n[0], n[1]);
    return { x: pos.x, y: pos.y, r: n[2], rgb: n[3] };
  });

  sky.lmc = projectStar(5.39, -69.75);
  sky.smc = projectStar(0.877, -72.8);
  sky.coalsack = projectStar(12.5, -63);
  return sky;
}

export function drawNightSky() {
  if (!gameState.nightSkyCache) gameState.nightSkyCache = buildSky();
  const sky = gameState.nightSkyCache;
  const race = gameState.race;
  const bg = gameState.bgScroll;
  const nowSec = performance.now() / 1000;
  const clarity = 1 - 0.88 * (race.wetness || 0);
  if (clarity < 0.04) return;

  const moonX = (((700 + bg) % 1920) + 1920) % 1920 - 200;
  const moonY = 36;
  const toScreenX = xp => {
    const v = (((xp + bg) % 1920) + 1920) % 1920;
    return v > 1880 ? v - 1920 : v;
  };

  const horizonGlow = ctx.createLinearGradient(0, HORIZON_Y - 55, 0, HORIZON_Y);
  horizonGlow.addColorStop(0, 'rgba(60,90,120,0)');
  horizonGlow.addColorStop(1, 'rgba(70,100,130,' + (0.16 * clarity) + ')');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, HORIZON_Y - 55, CANVAS_WIDTH, 55);

  ctx.save();
  ctx.lineCap = 'round';
  for (const [width, alpha] of [[70, 0.05], [42, 0.08], [20, 0.12], [9, 0.12]]) {
    for (let i = 0; i < sky.milkyWay.length - 1; i++) {
      const a = sky.milkyWay[i];
      const b = sky.milkyWay[i + 1];
      if (a.alt < -6 || b.alt < -6) continue;
      const xa = toScreenX(a.x);
      const xb = toScreenX(b.x);
      if (Math.abs(xa - xb) > 200 || (xa > CANVAS_WIDTH + 50 && xb > CANVAS_WIDTH + 50) || (xa < -50 && xb < -50)) continue;
      const w = (a.density + b.density) / 2;
      const warm = Math.max(0, w - 0.7) * 2;
      ctx.strokeStyle = 'rgba(' + ((165 + 90 * warm) | 0) + ',' + ((180 + 55 * warm) | 0) + ',' + ((255 - 50 * warm) | 0) + ',' + (alpha * w * clarity) + ')';
      ctx.lineWidth = width * (0.7 + 0.5 * w);
      ctx.beginPath();
      ctx.moveTo(xa, a.y);
      ctx.lineTo(xb, b.y);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(5,8,20,' + (0.2 * clarity) + ')';
  ctx.lineWidth = 4;
  ctx.beginPath();
  let penDown = false;
  for (const q of sky.milkyWay) {
    const ll = q.l > 180 ? q.l - 360 : q.l;
    if (ll < -25 || ll > 45) { penDown = false; continue; }
    const xx = toScreenX(q.x);
    if (xx < -30 || xx > CANVAS_WIDTH + 30) { penDown = false; continue; }
    const yy = q.y - 5 + Math.sin(q.l * 0.8) * 2;
    penDown ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
    penDown = true;
  }
  ctx.stroke();
  ctx.restore();

  for (const q of sky.clouds) {
    const xx = toScreenX(q.x);
    if (xx < -30 || xx > CANVAS_WIDTH + 30) continue;
    const grad = ctx.createRadialGradient(xx, q.y, 0, xx, q.y, q.r);
    grad.addColorStop(0, 'rgba(200,212,255,' + (q.a * clarity) + ')');
    grad.addColorStop(1, 'rgba(200,212,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(xx, q.y, q.r, 0, 7);
    ctx.fill();
  }

  const bulge = sky.milkyWay[0];
  const bulgeX = toScreenX(bulge.x);
  if (bulgeX > -60 && bulgeX < CANVAS_WIDTH + 60 && bulge.alt > -10) {
    const grad = ctx.createRadialGradient(bulgeX, bulge.y, 2, bulgeX, bulge.y, 56);
    grad.addColorStop(0, 'rgba(255,236,205,' + (0.3 * clarity) + ')');
    grad.addColorStop(1, 'rgba(255,236,205,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bulgeX, bulge.y, 56, 0, 7);
    ctx.fill();
  }

  for (const n of sky.nebulae) {
    const xx = toScreenX(n.x);
    if (xx < -30 || xx > CANVAS_WIDTH + 30) continue;
    const grad = ctx.createRadialGradient(xx, n.y, 0, xx, n.y, n.r);
    grad.addColorStop(0, 'rgba(' + n.rgb + ',' + (0.35 * clarity) + ')');
    grad.addColorStop(1, 'rgba(' + n.rgb + ',0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(xx, n.y, n.r, 0, 7);
    ctx.fill();
  }

  for (const d of sky.dust) {
    const xx = toScreenX(d.x);
    if (xx < -20 || xx > CANVAS_WIDTH + 20) continue;
    const grad = ctx.createRadialGradient(xx, d.y, 0, xx, d.y, d.r);
    grad.addColorStop(0, 'rgba(4,6,16,' + (d.a * clarity) + ')');
    grad.addColorStop(1, 'rgba(4,6,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(xx, d.y, d.r, 0, 7);
    ctx.fill();
  }

  const coalsackX = toScreenX(sky.coalsack.x);
  if (coalsackX > -40 && coalsackX < CANVAS_WIDTH + 40) {
    const grad = ctx.createRadialGradient(coalsackX, sky.coalsack.y, 1, coalsackX, sky.coalsack.y, 11);
    grad.addColorStop(0, 'rgba(4,6,16,' + (0.5 * clarity) + ')');
    grad.addColorStop(1, 'rgba(4,6,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(coalsackX, sky.coalsack.y, 11, 0, 7);
    ctx.fill();
  }

  for (const [cloudPos, radius] of [[sky.lmc, 16], [sky.smc, 9]]) {
    const xx = toScreenX(cloudPos.x);
    if (xx > -30 && xx < CANVAS_WIDTH + 30) {
      const grad = ctx.createRadialGradient(xx, cloudPos.y, 1, xx, cloudPos.y, radius);
      grad.addColorStop(0, 'rgba(205,220,255,' + (0.2 * clarity) + ')');
      grad.addColorStop(1, 'rgba(205,220,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(xx, cloudPos.y, radius, 0, 7);
      ctx.fill();
    }
  }

  if (moonX > -80 && moonX < CANVAS_WIDTH + 80) {
    const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 70);
    halo.addColorStop(0, 'rgba(210,225,255,' + (0.16 * clarity) + ')');
    halo.addColorStop(1, 'rgba(210,225,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 70, 0, 7);
    ctx.fill();
  }

  for (const star of sky.stars) {
    const sx = toScreenX(star.x);
    if (sx < -2 || sx > CANVAS_WIDTH || star.y > HORIZON_Y) continue;
    const ext = Math.min(1, (HORIZON_Y - star.y) / (HORIZON_Y * 0.4));
    const twinkle = 0.78 + (0.22 + 0.25 * (1 - ext)) * Math.sin(nowSec * (2 + star.tint * 3) + star.phase);
    const dm = Math.hypot(sx - moonX, star.y - moonY);
    const alpha = star.brightness * clarity * ext * twinkle * Math.min(1, 0.3 + dm / 120);
    if (alpha < 0.03) continue;
    const rgb = star.tint < 0.15 ? '255,200,160' : star.tint < 0.35 ? '200,215,255' : '255,255,255';
    ctx.fillStyle = 'rgba(' + rgb + ',' + Math.min(1, alpha) + ')';
    ctx.fillRect(sx, star.y, star.size, star.size);
  }

  for (const star of sky.catalog) {
    const sx = toScreenX(star.x);
    if (sx < -6 || sx > CANVAS_WIDTH + 6 || star.y > HORIZON_Y || star.alt < 0.5) continue;
    const ext = Math.min(1, (HORIZON_Y - star.y) / (HORIZON_Y * 0.4));
    const twinkle = 0.9 + 0.1 * Math.sin(nowSec * (2 + ((star.mag + 2) % 1) * 3) + star.x);
    const dm = Math.hypot(sx - moonX, star.y - moonY);
    const alpha = Math.min(1, 1.2 - star.mag * 0.13) * clarity * ext * twinkle * Math.min(1, 0.35 + dm / 110);
    if (alpha < 0.05) continue;
    const sz = star.mag < 0 ? 3.2 : star.mag < 1 ? 2.7 : star.mag < 2 ? 2.2 : star.mag < 3 ? 1.7 : 1.2;
    const rgb = STAR_RGB[star.colorKey];
    const glow = ctx.createRadialGradient(sx + sz / 2, star.y + sz / 2, 0, sx + sz / 2, star.y + sz / 2, sz * 3.4);
    glow.addColorStop(0, 'rgba(' + rgb + ',' + (alpha * 0.45) + ')');
    glow.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx + sz / 2, star.y + sz / 2, sz * 3.4, 0, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(' + rgb + ',' + alpha + ')';
    ctx.fillRect(sx, star.y, sz, sz);

    if (star.mag < 1.7) {
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (alpha * 0.35) + ')';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(sx - sz * 2.2, star.y + sz / 2);
      ctx.lineTo(sx + sz * 3.2, star.y + sz / 2);
      ctx.moveTo(sx + sz / 2, star.y - sz * 2.2);
      ctx.lineTo(sx + sz / 2, star.y + sz * 3.2);
      ctx.stroke();
    }
  }

  if (gameState.showConstellations) {
    ctx.strokeStyle = 'rgba(150,180,255,' + (0.12 * clarity) + ')';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (const group of sky.lines) {
      for (const [starA, starB] of group.segments) {
        const xa = toScreenX(starA.x);
        const xb = toScreenX(starB.x);
        if (Math.abs(xa - xb) > 200 || (xa < -20 && xb < -20) || (xa > CANVAS_WIDTH + 20 && xb > CANVAS_WIDTH + 20) || (starA.y > HORIZON_Y && starB.y > HORIZON_Y)) continue;
        ctx.moveTo(xa, Math.min(starA.y, HORIZON_Y));
        ctx.lineTo(xb, Math.min(starB.y, HORIZON_Y));
      }
    }
    ctx.stroke();

    ctx.font = 'bold 10px "Courier New"';
    ctx.textAlign = 'center';
    for (const group of sky.lines) {
      const xx = toScreenX(group.cx);
      if (xx > 14 && xx < CANVAS_WIDTH - 14 && group.cy < HORIZON_Y - 8) {
        ctx.fillStyle = 'rgba(0,0,0,' + (0.55 * clarity) + ')';
        ctx.fillText(group.name, xx + 1, group.cy + 17);
        ctx.fillStyle = 'rgba(185,205,255,' + (0.62 * clarity) + ')';
        ctx.fillText(group.name, xx, group.cy + 16);
      }
    }

    ctx.font = '9px "Courier New"';
    ctx.textAlign = 'left';
    for (const star of sky.catalog) {
      const label = SPANISH_STAR_NAMES[star.name];
      if (!label || star.mag > 1.7) continue;
      const xx = toScreenX(star.x);
      if (xx > 6 && xx < CANVAS_WIDTH - 30 && star.y < HORIZON_Y - 4) {
        ctx.fillStyle = 'rgba(0,0,0,' + (0.5 * clarity) + ')';
        ctx.fillText(label, xx + 7, star.y - 3);
        ctx.fillStyle = 'rgba(235,240,255,' + (0.6 * clarity) + ')';
        ctx.fillText(label, xx + 6, star.y - 4);
      }
    }
  }

  // Estrella fugaz periódica
  const meteorPeriod = 24;
  const meteorPhase = nowSec % meteorPeriod;
  if (meteorPhase < 0.7 && clarity > 0.5) {
    const index = Math.floor(nowSec / meteorPeriod);
    const sx0 = ((index * 97) % 320) + 60;
    const sy0 = ((index * 53) % 60) + 10;
    const progress = meteorPhase / 0.7;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - progress) * clarity) + ')';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx0 + progress * 140, sy0 + progress * 70);
    ctx.lineTo(sx0 + progress * 140 - 34 * (1 - progress * 0.3), sy0 + progress * 70 - 17 * (1 - progress * 0.3));
    ctx.stroke();
  }
}
