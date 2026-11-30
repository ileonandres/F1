import { x, W, HZ, G } from './state.js';

const CATALOG = [['Sirius',6.752,-16.72,-1.46,'b'],['Canopus',6.399,-52.70,-0.74,'y'],['Rigil',14.660,-60.83,-0.27,'y'],['Arcturus',14.261,19.18,-0.05,'o'],['Vega',18.616,38.78,0.03,'b'],['Rigel',5.242,-8.20,0.13,'b'],['Procyon',7.655,5.22,0.34,'w'],['Achernar',1.629,-57.24,0.46,'b'],['Betelgeuse',5.919,7.41,0.42,'r'],['Hadar',14.064,-60.37,0.61,'b'],['Altair',19.846,8.87,0.76,'w'],['Acrux',12.443,-63.10,0.76,'b'],['Aldebaran',4.599,16.51,0.86,'o'],['Antares',16.490,-26.43,0.96,'r'],['Spica',13.420,-11.16,0.97,'b'],['Pollux',7.755,28.03,1.14,'o'],['Fomalhaut',22.961,-29.62,1.16,'w'],['Mimosa',12.795,-59.69,1.25,'b'],['Regulus',10.139,11.97,1.35,'b'],['Adhara',6.977,-28.97,1.5,'b'],['Castor',7.577,31.89,1.58,'w'],['Gacrux',12.519,-57.11,1.63,'r'],['Shaula',17.560,-37.10,1.62,'b'],['Bellatrix',5.419,6.35,1.64,'b'],['Elnath',5.438,28.61,1.65,'b'],['Miaplacidus',9.220,-69.72,1.67,'w'],['Alnilam',5.604,-1.20,1.69,'b'],['Alnair',22.137,-46.96,1.74,'b'],['Alnitak',5.679,-1.94,1.77,'b'],['Regor',8.158,-47.34,1.75,'b'],['Sargas',17.622,-43.00,1.87,'w'],['Kaus Australis',18.403,-34.38,1.85,'b'],['Avior',8.375,-59.51,1.86,'o'],['Wezen',7.140,-26.39,1.83,'w'],['Atria',16.811,-69.03,1.92,'o'],['Peacock',20.427,-56.74,1.94,'b'],['Alsephina',8.745,-54.71,1.96,'w'],['Mirzam',6.378,-17.96,1.98,'b'],['Alphard',9.460,-8.66,2.0,'o'],['Algieba',10.333,19.84,2.0,'o'],['Nunki',18.921,-26.30,2.05,'b'],['Menkent',14.111,-36.37,2.06,'o'],['Saiph',5.796,-9.67,2.06,'b'],['Denebola',11.818,14.57,2.1,'w'],['Mintaka',5.533,-0.30,2.2,'b'],['Suhail',9.133,-43.43,2.2,'o'],['Aspidiske',9.285,-59.28,2.25,'w'],['Naos',8.060,-40.00,2.25,'b'],['Dschubba',16.006,-22.62,2.3,'b'],['ε Cen',13.665,-53.47,2.3,'b'],['α Lup',14.699,-47.39,2.3,'b'],['η Cen',14.592,-42.16,2.3,'b'],['κ Sco',17.708,-39.03,2.4,'b'],['ε Sco',16.836,-34.29,2.3,'o'],['γ Cen',12.692,-48.96,2.2,'w'],['Aludra',7.402,-29.30,2.45,'b'],['Meissa',5.585,9.93,3.3,'b'],['Ascella',19.044,-29.88,2.6,'w'],['Kaus Media',18.350,-29.83,2.7,'o'],['Kaus Borealis',18.466,-25.42,2.8,'o'],['Alnasl',18.097,-30.42,2.98,'o'],['Tau Sgr',19.116,-27.67,3.3,'o'],['Phi Sgr',18.761,-26.99,3.2,'b'],['Imai',12.252,-58.75,2.8,'b'],['ε Cru',12.354,-60.40,3.6,'o'],['Graffias',16.090,-19.81,2.6,'b'],['π Sco',15.981,-26.11,2.9,'b'],['μ1 Sco',16.864,-38.05,3.0,'b'],['ζ2 Sco',16.909,-42.36,3.6,'o'],['ι1 Sco',17.793,-40.13,3.0,'w'],['Lesath',17.512,-37.30,2.7,'b'],['ζ Cen',13.925,-47.29,2.55,'b'],['δ Cen',12.139,-50.72,2.6,'b'],['ι Cen',13.343,-36.71,2.75,'w'],['θ Car',10.716,-64.39,2.7,'b'],['κ Vel',9.369,-55.01,2.5,'b'],['Gienah',12.263,-17.54,2.6,'b'],['Algorab',12.498,-16.52,2.95,'w'],['Kraz',12.573,-23.40,2.65,'o'],['Minkar',12.169,-22.62,3.0,'o'],['β TrA',15.919,-63.43,2.85,'w'],['γ TrA',15.315,-68.68,2.9,'b'],['β Gru',22.711,-46.88,2.1,'o'],['Zubenelgenubi',14.848,-16.04,2.75,'w'],['Zubeneschamali',15.283,-9.38,2.6,'b'],['β Lup',14.975,-43.13,2.7,'b'],['Phact',5.661,-34.07,2.65,'w'],['α Tuc',22.308,-60.26,2.86,'o'],['α Hyi',1.980,-61.57,2.86,'w'],['β Hyi',0.429,-77.25,2.8,'y'],['σ Oct',21.147,-88.96,5.4,'w']];
const SPN = { Sirius: 'Sirio', Canopus: 'Canopo', Rigil: 'α Centauri', Arcturus: 'Arturo', Vega: 'Vega', Rigel: 'Rigel', Procyon: 'Proción', Achernar: 'Achernar', Betelgeuse: 'Betelgeuse', Hadar: 'Hadar', Altair: 'Altair', Acrux: 'Acrux', Aldebaran: 'Aldebarán', Antares: 'Antares', Spica: 'Espiga', Pollux: 'Pólux', Fomalhaut: 'Fomalhaut', Mimosa: 'Mimosa', Regulus: 'Régulo', Adhara: 'Adhara', Gacrux: 'Gacrux', Shaula: 'Shaula', Miaplacidus: 'Miaplacidus', Alnilam: 'Alnilam', Alnair: 'Alnair', Alnitak: 'Alnitak', Regor: 'Regor' };
const CONSTL = [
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
const SCOL = { b: '175,200,255', w: '255,255,255', y: '255,244,205', o: '255,205,150', r: '255,165,135' };

const eq2hor = (raH, decD, lstH) => {
  const f = -34.6 * Math.PI / 180, d = decD * Math.PI / 180, H0 = (lstH - raH) * 15 * Math.PI / 180;
  return [Math.atan2(-Math.cos(d) * Math.sin(H0), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H0)), Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H0))];
};

const gal2eq = (l, b) => {
  const L0 = l * Math.PI / 180, B = b * Math.PI / 180, dG = 27.12825 * Math.PI / 180, lN = 122.93192 * Math.PI / 180;
  const sd = Math.sin(B) * Math.sin(dG) + Math.cos(B) * Math.cos(dG) * Math.cos(lN - L0);
  const yy = Math.cos(B) * Math.sin(lN - L0), xx = Math.sin(B) * Math.cos(dG) - Math.cos(B) * Math.sin(dG) * Math.cos(lN - L0);
  const ra = 192.85948 + Math.atan2(yy, xx) * 180 / Math.PI;
  return [((ra % 360) + 360) % 360 / 15, Math.asin(sd) * 180 / Math.PI];
};

function buildSky() {
  const lst = (G.race * 3.3 + 18) % 24, az0 = (G.race * 1.9) % 6.2832;
  let sd = 4242 + G.race * 17;
  const r = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296, g = () => r() + r() + r() - 1.5;
  const P = (ra, dec) => {
    const h = eq2hor(ra, dec, lst), alt = h[1] * 180 / Math.PI;
    return { x: (((h[0] - az0) * 305.58) % 1920 + 1920) % 1920, y: HZ - alt * 2.25, alt };
  };
  const sk = { cat: [], idx: {}, stars: [], mw: [], lines: [] };
  CATALOG.forEach((c, i) => {
    const q = P(c[1], c[2]);
    sk.cat.push({ n: c[0], x: q.x, y: q.y, alt: q.alt, m: c[3], c: c[4] });
    sk.idx[c[0]] = i;
  });
  CONSTL.forEach(gr => {
    const segs = [];
    let sx = 0, sy = 0, n = 0;
    gr[1].forEach(pr => {
      const a = sk.cat[sk.idx[pr[0]]], b = sk.cat[sk.idx[pr[1]]];
      segs.push([a, b]);
      sx += a.x + b.x;
      sy += a.y + b.y;
      n += 2;
    });
    sk.lines.push({ n: gr[0], segs, cx: sx / n, cy: sy / n });
  });
  for (let i = 0; i < 650; i++) {
    const az = r() * 6.2832, alt = Math.asin(r()) * 180 / Math.PI;
    if (alt > 58) continue;
    const m = Math.pow(r(), 2.4);
    sk.stars.push({ x: (((az - az0) * 305.58) % 1920 + 1920) % 1920, y: HZ - alt * 2.25, b: 0.3 + 0.6 * m, s: m > 0.8 ? 1.7 : m > 0.4 ? 1.3 : 1, c: r(), ph: r() * 6.28 });
  }
  const mww = l => {
    const d = ((l + 180) % 360 + 360) % 360 - 180;
    return 0.25 + 0.75 * Math.exp(-(d / 60) * (d / 60));
  };
  for (let l = 0; l < 360; l += 2) {
    const e = gal2eq(l, 0), q = P(e[0], e[1]);
    sk.mw.push({ x: q.x, y: q.y, alt: q.alt, w: mww(l), l });
  }
  for (let i = 0; i < 6500; i++) {
    let l;
    do { l = r() * 360; } while (r() > mww(l));
    const b = g() * 12 * (0.55 + 0.6 * mww(l)), e = gal2eq(l, b), q = P(e[0], e[1]);
    if (q.alt < 0.5 || q.alt > 58) continue;
    sk.stars.push({ x: q.x, y: q.y, b: 0.16 + 0.5 * r() * mww(l), s: 0.8, c: r(), ph: r() * 6.28 });
  }
  sk.cl = [];
  for (let i = 0; i < 420; i++) {
    let l;
    do { l = r() * 360; } while (r() > mww(l));
    const e = gal2eq(l, g() * 9), q = P(e[0], e[1]);
    if (q.alt > -2 && q.alt < 58) sk.cl.push({ x: q.x, y: q.y, r: 9 + r() * 24, a: 0.04 + 0.1 * r() * mww(l) });
  }
  sk.dust = [];
  for (let i = 0; i < 55; i++) {
    const l = -25 + r() * 80, e = gal2eq((l + 360) % 360, g() * 3), q = P(e[0], e[1]);
    if (q.alt > -2 && q.alt < 58) sk.dust.push({ x: q.x, y: q.y, r: 5 + r() * 8, a: 0.22 + 0.25 * r() });
  }
  sk.neb = [[10.75, -59.9, 11, '255,140,170'], [18.06, -24.4, 8, '255,160,190'], [5.59, -5.4, 5, '190,170,255'], [13.45, -47.5, 4, '255,240,215'], [0.40, -72.1, 3.5, '255,240,215'], [17.9, -23.0, 6, '255,150,180']].map(q => {
    const pp = P(q[0], q[1]);
    return { x: pp.x, y: pp.y, r: q[2], c: q[3] };
  });
  sk.lmc = P(5.39, -69.75);
  sk.smc = P(0.877, -72.8);
  sk.coal = P(12.5, -63);
  return sk;
}

export function drawStars() {
  if (!G.SKY) G.SKY = buildSky();
  const sk = G.SKY, s = G.s, bg = G.bg, t = performance.now() / 1000, cl = 1 - 0.88 * (s.wet || 0);
  if (cl < 0.04) return;
  const mxp = (((700 + bg) % 1920) + 1920) % 1920 - 200, myp = 36;
  const vx = xp => {
    const v = (((xp + bg) % 1920) + 1920) % 1920;
    return v > 1880 ? v - 1920 : v;
  };
  const ag = x.createLinearGradient(0, HZ - 55, 0, HZ);
  ag.addColorStop(0, 'rgba(60,90,120,0)');
  ag.addColorStop(1, 'rgba(70,100,130,' + (0.16 * cl) + ')');
  x.fillStyle = ag;
  x.fillRect(0, HZ - 55, W, 55);
  x.save();
  x.lineCap = 'round';
  for (const ps of [[70, 0.05], [42, 0.08], [20, 0.12], [9, 0.12]]) {
    for (let i = 0; i < sk.mw.length - 1; i++) {
      const a = sk.mw[i], b = sk.mw[i + 1];
      if (a.alt < -6 || b.alt < -6) continue;
      const xa = vx(a.x), xb = vx(b.x);
      if (Math.abs(xa - xb) > 200 || (xa > W + 50 && xb > W + 50) || (xa < -50 && xb < -50)) continue;
      const w = (a.w + b.w) / 2, wm = Math.max(0, w - 0.7) * 2;
      x.strokeStyle = 'rgba(' + (165 + 90 * wm | 0) + ',' + (180 + 55 * wm | 0) + ',' + (255 - 50 * wm | 0) + ',' + (ps[1] * w * cl) + ')';
      x.lineWidth = ps[0] * (0.7 + 0.5 * w);
      x.beginPath();
      x.moveTo(xa, a.y);
      x.lineTo(xb, b.y);
      x.stroke();
    }
  }
  x.strokeStyle = 'rgba(5,8,20,' + (0.2 * cl) + ')';
  x.lineWidth = 4;
  x.beginPath();
  let on = false;
  for (const q of sk.mw) {
    const ll = q.l > 180 ? q.l - 360 : q.l;
    if (ll < -25 || ll > 45) { on = false; continue; }
    const xx = vx(q.x);
    if (xx < -30 || xx > W + 30) { on = false; continue; }
    const yy = q.y - 5 + Math.sin(q.l * 0.8) * 2;
    on ? x.lineTo(xx, yy) : x.moveTo(xx, yy);
    on = true;
  }
  x.stroke();
  x.restore();
  for (const q of sk.cl) {
    const xx = vx(q.x);
    if (xx < -30 || xx > W + 30) continue;
    const gr = x.createRadialGradient(xx, q.y, 0, xx, q.y, q.r);
    gr.addColorStop(0, 'rgba(200,212,255,' + (q.a * cl) + ')');
    gr.addColorStop(1, 'rgba(200,212,255,0)');
    x.fillStyle = gr;
    x.beginPath();
    x.arc(xx, q.y, q.r, 0, 7);
    x.fill();
  }
  const bq = sk.mw[0], bx = vx(bq.x);
  if (bx > -60 && bx < W + 60 && bq.alt > -10) {
    const gr = x.createRadialGradient(bx, bq.y, 2, bx, bq.y, 56);
    gr.addColorStop(0, 'rgba(255,236,205,' + (0.3 * cl) + ')');
    gr.addColorStop(1, 'rgba(255,236,205,0)');
    x.fillStyle = gr;
    x.beginPath();
    x.arc(bx, bq.y, 56, 0, 7);
    x.fill();
  }
  for (const q of sk.neb) {
    const xx = vx(q.x);
    if (xx < -30 || xx > W + 30) continue;
    const gr = x.createRadialGradient(xx, q.y, 0, xx, q.y, q.r);
    gr.addColorStop(0, 'rgba(' + q.c + ',' + (0.35 * cl) + ')');
    gr.addColorStop(1, 'rgba(' + q.c + ',0)');
    x.fillStyle = gr;
    x.beginPath();
    x.arc(xx, q.y, q.r, 0, 7);
    x.fill();
  }
  for (const q of sk.dust) {
    const xx = vx(q.x);
    if (xx < -20 || xx > W + 20) continue;
    const gr = x.createRadialGradient(xx, q.y, 0, xx, q.y, q.r);
    gr.addColorStop(0, 'rgba(4,6,16,' + (q.a * cl) + ')');
    gr.addColorStop(1, 'rgba(4,6,16,0)');
    x.fillStyle = gr;
    x.beginPath();
    x.arc(xx, q.y, q.r, 0, 7);
    x.fill();
  }
  const cs = sk.coal, cxs = vx(cs.x);
  if (cxs > -40 && cxs < W + 40) {
    const gr = x.createRadialGradient(cxs, cs.y, 1, cxs, cs.y, 11);
    gr.addColorStop(0, 'rgba(4,6,16,' + (0.5 * cl) + ')');
    gr.addColorStop(1, 'rgba(4,6,16,0)');
    x.fillStyle = gr;
    x.beginPath();
    x.arc(cxs, cs.y, 11, 0, 7);
    x.fill();
  }
  for (const q of [[sk.lmc, 16], [sk.smc, 9]]) {
    const xx = vx(q[0].x);
    if (xx > -30 && xx < W + 30) {
      const gr = x.createRadialGradient(xx, q[0].y, 1, xx, q[0].y, q[1]);
      gr.addColorStop(0, 'rgba(205,220,255,' + (0.2 * cl) + ')');
      gr.addColorStop(1, 'rgba(205,220,255,0)');
      x.fillStyle = gr;
      x.beginPath();
      x.arc(xx, q[0].y, q[1], 0, 7);
      x.fill();
    }
  }
  if (mxp > -80 && mxp < W + 80) {
    const hg = x.createRadialGradient(mxp, myp, 8, mxp, myp, 70);
    hg.addColorStop(0, 'rgba(210,225,255,' + (0.16 * cl) + ')');
    hg.addColorStop(1, 'rgba(210,225,255,0)');
    x.fillStyle = hg;
    x.beginPath();
    x.arc(mxp, myp, 70, 0, 7);
    x.fill();
  }
  for (const q of sk.stars) {
    const sx = vx(q.x);
    if (sx < -2 || sx > W || q.y > HZ) continue;
    const ext = Math.min(1, (HZ - q.y) / (HZ * 0.4)), tw = 0.78 + (0.22 + 0.25 * (1 - ext)) * Math.sin(t * (2 + q.c * 3) + q.ph);
    let a = q.b * cl * ext * tw;
    const dm = Math.hypot(sx - mxp, q.y - myp);
    a *= Math.min(1, 0.3 + dm / 120);
    if (a < 0.03) continue;
    const col = q.c < 0.15 ? '255,200,160' : q.c < 0.35 ? '200,215,255' : '255,255,255';
    x.fillStyle = 'rgba(' + col + ',' + Math.min(1, a) + ')';
    x.fillRect(sx, q.y, q.s, q.s);
  }
  for (const c of sk.cat) {
    const sx = vx(c.x);
    if (sx < -6 || sx > W + 6 || c.y > HZ || c.alt < 0.5) continue;
    const ext = Math.min(1, (HZ - c.y) / (HZ * 0.4)), tw = 0.9 + 0.1 * Math.sin(t * (2 + (c.m + 2) % 1 * 3) + c.x), dm = Math.hypot(sx - mxp, c.y - myp);
    const a = Math.min(1, 1.2 - c.m * 0.13) * cl * ext * tw * Math.min(1, 0.35 + dm / 110);
    if (a < 0.05) continue;
    const sz = c.m < 0 ? 3.2 : c.m < 1 ? 2.7 : c.m < 2 ? 2.2 : c.m < 3 ? 1.7 : 1.2, col = SCOL[c.c];
    const gl = x.createRadialGradient(sx + sz / 2, c.y + sz / 2, 0, sx + sz / 2, c.y + sz / 2, sz * 3.4);
    gl.addColorStop(0, 'rgba(' + col + ',' + (a * 0.45) + ')');
    gl.addColorStop(1, 'rgba(' + col + ',0)');
    x.fillStyle = gl;
    x.beginPath();
    x.arc(sx + sz / 2, c.y + sz / 2, sz * 3.4, 0, 7);
    x.fill();
    x.fillStyle = 'rgba(' + col + ',' + a + ')';
    x.fillRect(sx, c.y, sz, sz);
    if (c.m < 1.7) {
      x.strokeStyle = 'rgba(' + col + ',' + (a * 0.35) + ')';
      x.lineWidth = 0.6;
      x.beginPath();
      x.moveTo(sx - sz * 2.2, c.y + sz / 2);
      x.lineTo(sx + sz * 3.2, c.y + sz / 2);
      x.moveTo(sx + sz / 2, c.y - sz * 2.2);
      x.lineTo(sx + sz / 2, c.y + sz * 3.2);
      x.stroke();
    }
  }
  if (G.showLines) {
    x.strokeStyle = 'rgba(150,180,255,' + (0.12 * cl) + ')';
    x.lineWidth = 0.7;
    x.beginPath();
    for (const gr of sk.lines) {
      for (const sg of gr.segs) {
        const xa = vx(sg[0].x), xb = vx(sg[1].x);
        if (Math.abs(xa - xb) > 200 || (xa < -20 && xb < -20) || (xa > W + 20 && xb > W + 20) || (sg[0].y > HZ && sg[1].y > HZ)) continue;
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
        x.fillStyle = 'rgba(0,0,0,' + (0.55 * cl) + ')';
        x.fillText(gr.n, xx + 1, gr.cy + 17);
        x.fillStyle = 'rgba(185,205,255,' + (0.62 * cl) + ')';
        x.fillText(gr.n, xx, gr.cy + 16);
      }
    }
    x.font = '9px "Courier New"';
    x.textAlign = 'left';
    for (const c of sk.cat) {
      const nm = SPN[c.n];
      if (!nm || c.m > 1.7) continue;
      const xx = vx(c.x);
      if (xx > 6 && xx < W - 30 && c.y < HZ - 4) {
        x.fillStyle = 'rgba(0,0,0,' + (0.5 * cl) + ')';
        x.fillText(nm, xx + 7, c.y - 3);
        x.fillStyle = 'rgba(235,240,255,' + (0.6 * cl) + ')';
        x.fillText(nm, xx + 6, c.y - 4);
      }
    }
  }
  const per = 24, ph = t % per;
  if (ph < 0.7 && cl > 0.5) {
    const k2 = Math.floor(t / per), sx0 = ((k2 * 97) % 320) + 60, sy0 = ((k2 * 53) % 60) + 10, pr = ph / 0.7;
    x.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - pr) * cl) + ')';
    x.lineWidth = 1.2;
    x.beginPath();
    x.moveTo(sx0 + pr * 140, sy0 + pr * 70);
    x.lineTo(sx0 + pr * 140 - 34 * (1 - pr * 0.3), sy0 + pr * 70 - 17 * (1 - pr * 0.3));
    x.stroke();
  }
}
