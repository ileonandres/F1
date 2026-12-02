import { x, W, H, HZ, segL, roadW, camH, camD, DRAW, MAX, LAPS, PIT_LEN, G, TIRES, TOD, UPG, UCOST, SL, VIDA_MAXIMA_RIVAL, NAMES, maxHp, wrapA, fmt, shd, rgbaH } from './state.js';
import { snd } from './audio.js';
import { TRACKS, MX, MY, segs, BANK, DEC, HY, MW, MH, mc, mp, SALIDAS_BOXES, trackAt, trkTang, inTunnel } from './tracks.js';
import { drawStars } from './sky.js';
import { standRows } from './physics.js';

function quad(x1, y1, w1, x2, y2, w2, col) {
  x.fillStyle = col;
  x.beginPath();
  x.moveTo(x1 - w1, y1);
  x.lineTo(x1 + w1, y1);
  x.lineTo(x2 + w2, y2);
  x.lineTo(x2 - w2, y2);
  x.fill();
}

function poly(pts, col) {
  x.fillStyle = col;
  x.beginPath();
  x.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]);
  x.closePath();
  x.fill();
}

function dibujarBarraVidaRival(centroX, topeY, anchoBarra, vidaActual) {
  if (vidaActual >= VIDA_MAXIMA_RIVAL || anchoBarra < 8) return;
  const fraccion = Math.max(0, Math.min(1, vidaActual / VIDA_MAXIMA_RIVAL));
  const alto = 2;
  x.fillStyle = 'rgba(0,0,0,0.65)';
  x.fillRect(centroX - anchoBarra / 2, topeY - 4, anchoBarra, alto + 1);
  x.fillStyle = fraccion > 0.5 ? '#3ddc5a' : fraccion > 0.25 ? '#ffd400' : '#ff3b30';
  x.fillRect(centroX - anchoBarra / 2, topeY - 4, anchoBarra * fraccion, alto);
}

function dibujarCieloDireccional(tiempoDia, indiceHora, horizonteY, posicionSolY, diferenciaSol) {
  const gradienteBase = x.createLinearGradient(0, 0, 0, horizonteY);
  gradienteBase.addColorStop(0, tiempoDia.sky[0]);
  gradienteBase.addColorStop(1, tiempoDia.sky[1]);
  x.fillStyle = gradienteBase;
  x.fillRect(0, 0, W, horizonteY + 1);

  const factorLuzEn = posX => {
    const angulo = ((diferenciaSol - (posX - W / 2)) / 960) * Math.PI;
    return 0.5 + 0.5 * Math.cos(angulo);
  };
  const intensidadSombra = [0.54, 0.80, 0.42][indiceHora] || 0.54;
  const gradienteSombra = x.createLinearGradient(0, 0, W, 0);
  for (const parada of [0, 0.5, 1]) {
    const oscuridad = Math.pow(1 - factorLuzEn(parada * W), 1.2) * intensidadSombra;
    gradienteSombra.addColorStop(parada, 'rgba(6, 7, 26, ' + oscuridad.toFixed(3) + ')');
  }
  x.fillStyle = gradienteSombra;
  x.fillRect(0, 0, W, horizonteY + 1);

  const solEnPantallaX = W / 2 + diferenciaSol;
  if (Math.abs(diferenciaSol) < 620) {
    const radioHalo = indiceHora === 1 ? 320 : 260;
    const resplandor = x.createRadialGradient(solEnPantallaX, posicionSolY, 4, solEnPantallaX, posicionSolY, radioHalo);
    const colorHalo = indiceHora === 1 ? '255, 205, 115' : indiceHora === 0 ? '255, 250, 215' : '185, 210, 255';
    const opacidadHalo = indiceHora === 1 ? 0.62 : indiceHora === 0 ? 0.42 : 0.24;
    resplandor.addColorStop(0, 'rgba(' + colorHalo + ', ' + opacidadHalo + ')');
    resplandor.addColorStop(1, 'rgba(' + colorHalo + ', 0)');
    x.fillStyle = resplandor;
    x.fillRect(0, 0, W, horizonteY + 1);
  }
}

function dibujarPaisajeVariado(fondoX, horizonteY, colorMontana, indiceHora, temaPista) {
  const cicloPanorama = 2400;
  const esCosta = Boolean(temaPista.costa || temaPista.sc === 5);

  if (esCosta) {
    x.fillStyle = shd('#1678be', [1, 0.72, 0.28][indiceHora]);
    x.fillRect(0, horizonteY - 14, W, 14);
  }

  // Capa lejana suave para profundidad
  const colorLejano = shd(colorMontana, 0.72);
  x.fillStyle = colorLejano;
  for (let sector = 0; sector < 4; sector++) {
    const baseX = (((sector * 600 + fondoX * 0.65) % cicloPanorama) + cicloPanorama) % cicloPanorama - 300;
    if (baseX < -420 || baseX > W + 420) continue;
    x.beginPath();
    x.moveTo(baseX - 300, horizonteY);
    if (sector === 0) {
      x.lineTo(baseX - 180, horizonteY - 46);
      x.lineTo(baseX - 60, horizonteY - 28);
      x.lineTo(baseX + 70, horizonteY - 58);
      x.lineTo(baseX + 200, horizonteY - 34);
    } else if (sector === 1) {
      x.quadraticCurveTo(baseX, horizonteY - 12, baseX + 300, horizonteY);
    } else if (sector === 2) {
      x.lineTo(baseX - 210, horizonteY - 36);
      x.lineTo(baseX - 80, horizonteY - 36);
      x.lineTo(baseX + 40, horizonteY - 20);
      x.lineTo(baseX + 190, horizonteY - 40);
    } else {
      x.lineTo(baseX - 150, horizonteY - 28);
      x.lineTo(baseX + 90, horizonteY - 42);
    }
    x.lineTo(baseX + 300, horizonteY);
    x.fill();
  }

  // Capa principal variada: cordillera, llanura, mesetas/colinas y costa/ciudad
  for (let zona = 0; zona < 4; zona++) {
    const centroX = (((zona * 600 + fondoX) % cicloPanorama) + cicloPanorama) % cicloPanorama - 300;
    if (centroX < -420 || centroX > W + 420) continue;

    x.fillStyle = colorMontana;
    if (zona === 0) {
      // Zona 1: Cordillera de picos altos y escarpados
      const picos = [[-220, 48], [-120, 76], [-20, 42], [90, 84], [210, 52]];
      x.beginPath();
      x.moveTo(centroX - 300, horizonteY);
      picos.forEach(([dx, alto]) => x.lineTo(centroX + dx, horizonteY - alto));
      x.lineTo(centroX + 300, horizonteY);
      x.fill();
      if (temaPista.sc === 4 || temaPista.sc === 7) {
        x.fillStyle = temaPista.sc === 7 ? '#ff6a00' : (indiceHora === 2 ? '#9aa8c8' : '#fff');
        for (const [dx, alto] of [[-120, 76], [90, 84]]) {
          x.beginPath();
          x.moveTo(centroX + dx - 16, horizonteY - alto + 18);
          x.lineTo(centroX + dx, horizonteY - alto);
          x.lineTo(centroX + dx + 16, horizonteY - alto + 18);
          x.fill();
        }
      }
    } else if (zona === 1) {
      // Zona 2: Llanura abierta con suaves ondulaciones y árboles o molinos lejanos
      x.fillStyle = shd(colorMontana, 0.9);
      x.beginPath();
      x.moveTo(centroX - 300, horizonteY);
      x.quadraticCurveTo(centroX - 100, horizonteY - 9, centroX + 80, horizonteY - 5);
      x.quadraticCurveTo(centroX + 200, horizonteY - 10, centroX + 300, horizonteY);
      x.fill();
      x.fillStyle = shd(temaPista.g[1], [0.85, 0.7, 0.35][indiceHora]);
      for (const offsetArb of [-180, -155, -20, 140, 170]) {
        x.beginPath();
        x.arc(centroX + offsetArb, horizonteY - 6, 8, 0, 7);
        x.fill();
      }
    } else if (zona === 2) {
      // Zona 3: Mesetas escalonadas y colinas anchas
      x.beginPath();
      x.moveTo(centroX - 280, horizonteY);
      x.lineTo(centroX - 220, horizonteY - 42);
      x.lineTo(centroX - 100, horizonteY - 42);
      x.lineTo(centroX - 40, horizonteY - 18);
      x.quadraticCurveTo(centroX + 80, horizonteY - 54, centroX + 220, horizonteY - 22);
      x.lineTo(centroX + 290, horizonteY);
      x.fill();
    } else {
      // Zona 4: Acantilados con faro y veleros (costa) o silueta urbana/bosque
      if (esCosta || temaPista.sc === 2 || temaPista.sc === 3) {
        if (esCosta) {
          x.beginPath();
          x.moveTo(centroX - 280, horizonteY);
          x.lineTo(centroX - 200, horizonteY - 38);
          x.lineTo(centroX - 60, horizonteY - 34);
          x.lineTo(centroX + 20, horizonteY - 10);
          x.lineTo(centroX + 180, horizonteY - 10);
          x.lineTo(centroX + 240, horizonteY);
          x.fill();
          x.fillStyle = '#f2f2f4';
          x.fillRect(centroX - 110, horizonteY - 60, 7, 26);
          x.fillStyle = '#e10600';
          x.fillRect(centroX - 110, horizonteY - 54, 7, 6);
          x.fillStyle = '#ffe994';
          x.fillRect(centroX - 111, horizonteY - 64, 9, 4);
          for (const vx of [80, 170]) {
            x.fillStyle = '#fff';
            x.beginPath();
            x.moveTo(centroX + vx, horizonteY - 14);
            x.lineTo(centroX + vx + 8, horizonteY - 32);
            x.lineTo(centroX + vx + 12, horizonteY - 14);
            x.fill();
          }
        } else {
          const edificios = [[-220, 44, 38], [-160, 62, 34], [-100, 38, 42], [-30, 74, 36], [40, 52, 44], [120, 66, 38], [190, 42, 40]];
          for (const [bx, alto, ancho] of edificios) {
            x.fillStyle = shd(colorMontana, 0.95);
            x.fillRect(centroX + bx, horizonteY - alto, ancho, alto);
          }
        }
      } else {
        x.beginPath();
        x.moveTo(centroX - 280, horizonteY);
        for (let dx = -240; dx <= 240; dx += 40) {
          x.lineTo(centroX + dx, horizonteY - (22 + Math.abs((dx * 17) % 32)));
        }
        x.lineTo(centroX + 280, horizonteY);
        x.fill();
      }
    }
  }
}

function groundShadow(cx, by, rx, ry) {
  const sh = G.SH || { dx: 0, dy: 0, a: 0.3, r: 1 };
  if (sh.a <= 0.02 || rx < 0.8) return;
  const sx = cx + sh.dx * (rx / 46);
  const sy = by + sh.dy * (ry / 13) * 0.45;
  const rrx = rx * sh.r;
  const rry = Math.max(1.2, ry * sh.r);
  x.save();
  x.translate(sx, sy);
  x.scale(1, rry / rrx);
  const gg = x.createRadialGradient(0, 0, rrx * 0.15, 0, 0, rrx);
  gg.addColorStop(0, 'rgba(0,0,0,' + sh.a + ')');
  gg.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gg;
  x.beginPath();
  x.arc(0, 0, rrx, 0, 7);
  x.fill();
  x.restore();
}

function carSpr(cx, by, w, col) {
  const h = w * 0.55;
  groundShadow(cx, by, w * 0.55, w * 0.15);
  x.fillStyle = '#000';
  x.fillRect(cx - w / 2, by - h * 0.6, w * 0.22, h * 0.6);
  x.fillRect(cx + w / 2 - w * 0.22, by - h * 0.6, w * 0.22, h * 0.6);
  x.fillStyle = col;
  x.fillRect(cx - w * 0.3, by - h * 0.75, w * 0.6, h * 0.6);
  x.fillRect(cx - w * 0.45, by - h, w * 0.9, h * 0.18);
  x.fillStyle = '#fff';
  x.fillRect(cx - w * 0.1, by - h * 0.85, w * 0.2, h * 0.2);
  x.fillStyle = '#222';
  x.fillRect(cx - w * 0.3, by - h * 0.2, w * 0.6, h * 0.1);
}

function car3d(cx, cy, yaw, drs, col) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw), F = [];
  const B = (bx, by, bz, a, b, h, col2) => {
    const V = (px, py, pz) => {
      const X = bx + px, Y = by + py, rx = X * cs + Y * sn, ry = -X * sn + Y * cs;
      return [rx * 1.6, -(bz + pz) * 1.6 - ry * G.CARD, ry];
    };
    [
      [[-a, -b, 0], [a, -b, 0], [a, -b, h], [-a, -b, h], 0, -1, 1],
      [[a, b, 0], [-a, b, 0], [-a, b, h], [a, b, h], 0, 1, 0.62],
      [[-a, b, 0], [-a, -b, 0], [-a, -b, h], [-a, b, h], -1, 0, 0.8],
      [[a, -b, 0], [a, b, 0], [a, b, h], [a, -b, h], 1, 0, 0.8],
      [[-a, -b, h], [a, -b, h], [a, b, h], [-a, b, h], 0, 0, 1.15]
    ].forEach(f => {
      const top = f[4] === 0 && f[5] === 0;
      if (top || -f[4] * sn + f[5] * cs < 0) {
        const pts = f.slice(0, 4).map(p => V(p[0], p[1], p[2]));
        const dep = pts.reduce((q, p) => q + p[2], 0) / 4;
        F.push({ pts, key: dep - (bz + (top ? h : h / 2)) * 0.3, col: shd(col2, f[6]) });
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

  const sh = G.SH || { dx: 0, dy: 0, a: 0.3, r: 1, pa: 0 }, sx = cx + sh.dx * 0.55, sy = cy + 2 + sh.dy * 0.35, rx = 44 * (0.85 + 0.15 * sh.r), ry = 12 * (0.85 + 0.15 * sh.r);
  x.save();
  x.translate(sx, sy);
  x.scale(1, ry / rx);
  const gg = x.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
  gg.addColorStop(0, 'rgba(0,0,0,' + sh.a + ')');
  gg.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gg;
  x.beginPath();
  x.arc(0, 0, rx, 0, 7);
  x.fill();
  x.restore();

  F.sort((p, q) => q.key - p.key);
  x.lineWidth = 0.6;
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

function carSC(cx, by, w) {
  const h = w * 0.62, t = performance.now();
  groundShadow(cx, by, w * 0.56, w * 0.16);
  x.fillStyle = '#111';
  x.fillRect(cx - w * 0.5, by - h * 0.28, w * 0.13, h * 0.28);
  x.fillRect(cx + w * 0.37, by - h * 0.28, w * 0.13, h * 0.28);
  x.fillStyle = '#c8cdd3';
  x.fillRect(cx - w * 0.47, by - h * 0.55, w * 0.94, h * 0.4);
  x.fillStyle = '#aab0b7';
  x.fillRect(cx - w * 0.44, by - h * 0.62, w * 0.88, h * 0.1);
  x.fillStyle = '#dfe3e8';
  x.beginPath();
  x.moveTo(cx - w * 0.36, by - h * 0.62);
  x.lineTo(cx - w * 0.28, by - h * 0.95);
  x.lineTo(cx + w * 0.28, by - h * 0.95);
  x.lineTo(cx + w * 0.36, by - h * 0.62);
  x.fill();
  x.fillStyle = '#16202c';
  x.beginPath();
  x.moveTo(cx - w * 0.3, by - h * 0.64);
  x.lineTo(cx - w * 0.24, by - h * 0.9);
  x.lineTo(cx + w * 0.24, by - h * 0.9);
  x.lineTo(cx + w * 0.3, by - h * 0.64);
  x.fill();
  const f = ((t / 180) | 0) % 2;
  x.fillStyle = f ? '#ff9d00' : '#6a3f00';
  x.fillRect(cx - w * 0.22, by - h * 1.03, w * 0.22, h * 0.07);
  x.fillStyle = f ? '#6a3f00' : '#ff9d00';
  x.fillRect(cx, by - h * 1.03, w * 0.22, h * 0.07);
  x.fillStyle = '#e10600';
  x.fillRect(cx - w * 0.45, by - h * 0.52, w * 0.2, h * 0.07);
  x.fillRect(cx + w * 0.25, by - h * 0.52, w * 0.2, h * 0.07);
  x.fillStyle = '#f4f4f4';
  x.fillRect(cx - w * 0.1, by - h * 0.4, w * 0.2, h * 0.08);
  x.fillStyle = '#333';
  x.fillRect(cx - w * 0.3, by - h * 0.2, w * 0.12, h * 0.05);
  x.fillRect(cx + w * 0.18, by - h * 0.2, w * 0.12, h * 0.05);
  x.fillStyle = '#e8e8e8';
  x.beginPath();
  x.arc(cx, by - h * 0.47, w * 0.04, 0, 7);
  x.fill();
}

function drawDec(d, cx, by, u, sc, ti) {
  const t = d.t;
  const sh = G.SH || { dx: 0, dy: 0, a: 0.3, r: 1 };
  const shDir = sh.dx * 0.028;

  if (t === 9) {
    if (sh.a > 0.02) {
      x.fillStyle = 'rgba(0,0,0,' + (sh.a * 0.85) + ')';
      x.beginPath();
      x.moveTo(cx - u * 1.6, by);
      x.lineTo(cx + u * 1.6, by);
      x.lineTo(cx + u * 1.6 + shDir * u * 2.2, by + u * 0.42);
      x.lineTo(cx - u * 1.6 + shDir * u * 2.2, by + u * 0.42);
      x.fill();
    }
    const cw = ['#d33', '#36c', '#fc3', '#fff', '#3a6'];
    x.fillStyle = '#555';
    x.fillRect(cx - u * 1.6, by - u * 2.4, u * 3.2, u * 2.4);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        x.fillStyle = cw[(r * 6 + c + ((d.x * 10) | 0)) % 5];
        x.fillRect(cx - u * 1.5 + c * u * 0.5, by - u * 2.3 + r * u * 0.7, u * 0.38, u * 0.5);
      }
    }
    return;
  }

  if (sh.a > 0.02) {
    const sw = (sc === 3 || (sc === 2 && t !== 0)) ? u * 1.05 : u * 0.78;
    const slen = (sc === 2 && t === 0) ? u * 2.3 : u * 1.65;
    x.fillStyle = 'rgba(0,0,0,' + (sh.a * 0.8) + ')';
    x.beginPath();
    x.ellipse(cx + shDir * slen * 0.65, by + u * 0.04, sw, Math.max(1.2, u * 0.2), shDir * 0.25, 0, 7);
    x.fill();
  }

  if (sc === 0 || sc === 4) {
    x.fillStyle = '#5a3a1a';
    x.fillRect(cx - u * 0.1, by - u * 0.7, u * 0.2, u * 0.7);
    x.fillStyle = sc === 4 ? '#d8e6f0' : '#1d6b2e';
    x.beginPath();
    x.moveTo(cx - u * 0.7, by - u * 0.5);
    x.lineTo(cx, by - u * 2.4);
    x.lineTo(cx + u * 0.7, by - u * 0.5);
    x.fill();
    x.fillStyle = sc === 4 ? '#fff' : '#237a35';
    x.beginPath();
    x.moveTo(cx - u * 0.55, by - u * 1.2);
    x.lineTo(cx, by - u * 2.8);
    x.lineTo(cx + u * 0.55, by - u * 1.2);
    x.fill();
  } else if (sc === 1) {
    if (t === 0) {
      x.fillStyle = '#2f7d3a';
      x.fillRect(cx - u * 0.15, by - u * 1.6, u * 0.3, u * 1.6);
      x.fillRect(cx - u * 0.55, by - u * 1.2, u * 0.4, u * 0.2);
      x.fillRect(cx - u * 0.55, by - u * 1.6, u * 0.2, u * 0.5);
      x.fillRect(cx + u * 0.15, by - u, u * 0.4, u * 0.2);
      x.fillRect(cx + u * 0.35, by - u * 1.4, u * 0.2, u * 0.5);
    } else {
      x.fillStyle = '#9a6a3c';
      x.beginPath();
      x.moveTo(cx - u * 0.8, by);
      x.lineTo(cx - u * 0.4, by - u * 0.9);
      x.lineTo(cx + u * 0.3, by - u * 1.1);
      x.lineTo(cx + u * 0.8, by);
      x.fill();
    }
  } else if (sc === 2) {
    if (t === 0) {
      x.fillStyle = '#bbb';
      x.fillRect(cx - u * 0.06, by - u * 2.6, u * 0.12, u * 2.6);
      x.fillRect(cx - u * 0.06, by - u * 2.6, u * 0.6, u * 0.1);
      x.fillStyle = ti === 2 ? '#ffe9a0' : '#eee';
      x.fillRect(cx + u * 0.35, by - u * 2.55, u * 0.25, u * 0.12);
    } else {
      x.fillStyle = '#444';
      x.fillRect(cx - u * 0.08, by - u * 1.6, u * 0.16, u * 1.6);
      x.fillStyle = ['#e10600', '#1b7ee6', '#f6c400'][t % 3];
      x.fillRect(cx - u * 0.9, by - u * 2.5, u * 1.8, u * 0.9);
      x.fillStyle = '#fff';
      x.fillRect(cx - u * 0.7, by - u * 2.3, u * 1.4, u * 0.12);
      x.fillRect(cx - u * 0.5, by - u * 2.05, u, u * 0.12);
    }
  } else if (sc === 3) {
    const bh = u * (2.2 + t * 0.8);
    x.fillStyle = ['#5a6275', '#6b5a52', '#4b5b6b'][t % 3];
    x.fillRect(cx - u * 0.9, by - bh, u * 1.8, bh);
    x.fillStyle = ti === 2 ? '#ffd86b' : '#9fc4e8';
    for (let r = 0; r < Math.floor(bh / (u * 0.5)); r++) {
      for (let c = 0; c < 3; c++) x.fillRect(cx - u * 0.7 + c * u * 0.5, by - bh + u * 0.2 + r * u * 0.5, u * 0.25, u * 0.25);
    }
  } else if (sc === 5) {
    x.fillStyle = '#7a5a2a';
    x.fillRect(cx - u * 0.08, by - u * 2, u * 0.16, u * 2);
    x.fillStyle = '#2fa24a';
    for (let a = -2; a <= 2; a++) {
      x.beginPath();
      x.moveTo(cx, by - u * 2);
      x.quadraticCurveTo(cx + a * u * 0.6, by - u * 2.7, cx + a * u * 0.9, by - u * 1.9);
      x.lineTo(cx + a * u * 0.55, by - u * 2.05);
      x.fill();
    }
  } else if (sc === 6) {
    x.fillStyle = '#4a2e14';
    x.fillRect(cx - u * 0.12, by - u, u * 0.24, u);
    x.fillStyle = ['#d9701c', '#c4452a', '#e0a020'][t % 3];
    x.beginPath();
    x.arc(cx, by - u * 1.6, u * 0.85, 0, 7);
    x.fill();
    x.beginPath();
    x.arc(cx - u * 0.4, by - u * 1.3, u * 0.55, 0, 7);
    x.fill();
  } else {
    x.fillStyle = '#2b2125';
    x.beginPath();
    x.moveTo(cx - u * 0.7, by);
    x.lineTo(cx - u * 0.3, by - u * 1.2);
    x.lineTo(cx + u * 0.1, by - u * 0.8);
    x.lineTo(cx + u * 0.5, by - u * 1.4);
    x.lineTo(cx + u * 0.8, by);
    x.fill();
    if (t === 0) {
      x.fillStyle = '#ff6a00';
      x.fillRect(cx - u * 0.4, by - u * 0.12, u * 0.8, u * 0.12);
    }
  }
}

function topCar(sx, sy, ang, col, sc) {
  const sh = G.SH || { dx: 0, dy: 0, a: 0.3, r: 1 };
  x.save();
  x.translate(sx + sh.dx * 0.22, sy + 4 + sh.dy * 0.22);
  x.rotate(ang);
  x.scale(sc, sc);
  x.fillStyle = 'rgba(0,0,0,' + Math.max(0.24, sh.a) + ')';
  x.fillRect(-9, -15, 18, 38);
  x.restore();

  x.save();
  x.translate(sx, sy);
  x.rotate(ang);
  x.scale(sc, sc);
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

const camBgAbs = () => {
  const s = G.s, tg = trkTang(s.pos), ca = s.ch === undefined ? tg + s.hd : s.ch;
  return -ca * 305.58;
};

const hexABGR = c => {
  const r = parseInt(c.substr(1, 2), 16), g = parseInt(c.substr(3, 2), 16), b = parseInt(c.substr(5, 2), 16);
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
};

function buildTex(GG, RD, RB, key) {
  const N = G.N, PIT_IN = G.PIT_IN;
  let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9;
  for (let i = 0; i < N; i++) {
    mnx = Math.min(mnx, MX[i]);
    mxx = Math.max(mxx, MX[i]);
    mny = Math.min(mny, MY[i]);
    mxy = Math.max(mxy, MY[i]);
  }
  const pad = 10, S = Math.min(2400 / (mxx - mnx + 2 * pad), 1700 / (mxy - mny + 2 * pad));
  const w = Math.ceil((mxx - mnx + 2 * pad) * S), h = Math.ceil((mxy - mny + 2 * pad) * S), rw = 10 * G.MS;
  const c2 = document.createElement('canvas');
  c2.width = w;
  c2.height = h;
  const g = c2.getContext('2d');
  g.fillStyle = GG[0];
  g.fillRect(0, 0, w, h);
  g.setTransform(S, 0, 0, S, -(mnx - pad) * S, -(mny - pad) * S);
  g.lineJoin = 'round';
  g.lineCap = 'butt';

  const isBridgeSeg = segmentIndex => {
    if (!G.XO || !TRACKS[G.track].bridge) return false;
    return (HY[segmentIndex] || 0) > 40;
  };

  const drawFlatSegs = (a, b, off, lw, col, dashArr) => {
    g.lineWidth = lw;
    g.strokeStyle = col;
    if (dashArr) g.setLineDash(dashArr);
    g.beginPath();
    let down = false;
    for (let i = a; i <= b; i++) {
      const idx = ((i % N) + N) % N;
      if (isBridgeSeg(idx)) { down = false; continue; }
      const q = trackAt(i, off || 0);
      if (!down) { g.moveTo(q[0], q[1]); down = true; }
      else g.lineTo(q[0], q[1]);
    }
    g.stroke();
    if (dashArr) g.setLineDash([]);
  };

  const dashSegs = (a, b, off, lw, c1, c2_) => {
    drawFlatSegs(a, b, off, lw, c1, null);
    drawFlatSegs(a, b, off, lw, c2_, [0.5, 0.5]);
  };

  const pz0 = PIT_IN, pz1 = PIT_IN + 110, pz2 = PIT_IN + PIT_LEN - 35, pz3 = PIT_IN + PIT_LEN;
  if (TRACKS[G.track]?.costa) {
    drawFlatSegs(0, N, 5.2, 7.2 * rw, '#1574b8', null);
    drawFlatSegs(0, N, 1.55, 0.8 * rw, '#e2c888', null);
  }
  dashSegs(pz3, pz0 + N, 0, 2.4 * rw, RB[0], RB[1]);
  dashSegs(pz1, pz2, 0, 2.4 * rw, RB[0], RB[1]);
  [[pz0, pz1], [pz2, pz3]].forEach(r => dashSegs(r[0], r[1], -1.08, 0.2 * rw, RB[0], RB[1]));
  drawFlatSegs(0, N, 0, 2 * rw, RD[0], null);
  drawFlatSegs(0, N, 0, 0.07, 'rgba(235,235,235,.75)', [0.9, 1.5]);

  for (const sal of SALIDAS_BOXES) {
    drawFlatSegs(sal.inicio, sal.inicio + sal.largo, 1.55, 0.9 * rw, '#3a3a40', null);
  }

  g.fillStyle = '#3a3a40';
  g.beginPath();
  const inn = [], out = [];
  for (let z = 0; z <= PIT_LEN; z += 2) {
    const r = Math.min(1, z / 110, (PIT_LEN - z) / 30), a = 1 + 0.18 * r, o = a + 0.85 * r;
    inn.push(trackAt(PIT_IN + z, a));
    out.push(trackAt(PIT_IN + z, o));
  }
  inn.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]));
  for (let i = out.length - 1; i >= 0; i--) g.lineTo(out[i][0], out[i][1]);
  g.fill();

  const a = trackAt(0, -1), b = trackAt(0, 1);
  g.strokeStyle = '#fff';
  g.lineWidth = 0.5;
  g.beginPath();
  g.moveTo(a[0], a[1]);
  g.lineTo(b[0], b[1]);
  g.stroke();
  g.strokeStyle = '#111';
  g.setLineDash([0.25, 0.25]);
  g.stroke();
  g.setLineDash([]);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const id = g.getImageData(0, 0, w, h);
  G.TEX = { u32: new Uint32Array(id.data.buffer), w, h, S, ox: mnx - pad, oy: mny - pad, key, gc: hexABGR(GG[0]) };
}

function freeView(groundColors, roadColors, curbColors, timeOfDay, trackData, timeIndex) {
  const state = G.s;
  const totalSegments = G.N;
  const trackLength = G.L;
  const textureKey = `${G.track}:${timeIndex}:${totalSegments}`;
  if (!G.TEX || G.TEX.key !== textureKey) buildTex(groundColors, roadColors, curbColors, textureKey);

  const groundTex = G.TEX;
  const focalLength = 300;
  const baseCamHeight = 1.55;
  const followDist = 4.6;
  const currentSegFloat = state.pos / segL;
  const roadHalfWidth = 10 * G.MS;
  const totalProgress = (state.lap - 1) * trackLength + state.pos;
  const travelDir = Math.cos(state.hd) >= 0 ? 1 : -1;

  const carWorldPos = trackAt(currentSegFloat, state.px);
  const carX = carWorldPos[0];
  const carY = carWorldPos[1];
  const carHeading = carWorldPos[2] + state.hd;
  const camHeading = state.ch === undefined ? carHeading : state.ch;

  const forwardX = Math.cos(camHeading);
  const forwardY = Math.sin(camHeading);
  const rightX = -forwardY;
  const rightY = forwardX;
  const camX = carX - forwardX * followDist;
  const camY = carY - forwardY * followDist;

  // Escala vertical y tamaño de auto unificados con las demás vistas en proporción al ancho de pista
  const escalaAlturaVistaLibre = (roadHalfWidth / roadW) * 0.66;
  const heightScale = escalaAlturaVistaLibre;
  const segFloor = Math.floor(currentSegFloat);
  const segFrac = currentSegFloat - segFloor;
  const groundElev = (HY[segFloor % totalSegments] || 0) * (1 - segFrac) + (HY[(segFloor + 1) % totalSegments] || 0) * segFrac;
  const playerElev = state.fallT > 0 ? state.fallZ : groundElev;
  const effectiveCamHeight = baseCamHeight + playerElev * heightScale;

  const horizonHeight = H - HZ;
  if (!G.FV || G.FV.h !== horizonHeight) {
    const imgData = x.createImageData(W, horizonHeight);
    G.FV = { im: imgData, u32: new Uint32Array(imgData.data.buffer), h: horizonHeight };
  }
  const screenBuf = G.FV.u32;
  const texBuf = groundTex.u32;
  const texW = groundTex.w;
  const texH = groundTex.h;
  const texScale = groundTex.S;
  const originX = groundTex.ox;
  const originY = groundTex.oy;
  const grassColor = groundTex.gc;

  let pixelIdx = 0;
  for (let row = 0; row < horizonHeight; row++) {
    const depth = (focalLength * effectiveCamHeight) / (row + 0.5);
    const scaleFactor = depth / focalLength;
    let worldX = camX + forwardX * depth - rightX * (W / 2) * scaleFactor;
    let worldY = camY + forwardY * depth - rightY * (W / 2) * scaleFactor;
    const stepX = rightX * scaleFactor;
    const stepY = rightY * scaleFactor;
    for (let col = 0; col < W; col++) {
      const texX = ((worldX - originX) * texScale) | 0;
      const texY = ((worldY - originY) * texScale) | 0;
      screenBuf[pixelIdx++] = (texX >= 0 && texY >= 0 && texX < texW && texY < texH) ? texBuf[texY * texW + texX] : grassColor;
      worldX += stepX;
      worldY += stepY;
    }
  }
  x.putImageData(G.FV.im, 0, HZ);

  const project3D = (worldX, worldY, worldZ) => {
    const dx = worldX - camX;
    const dy = worldY - camY;
    const depthZ = dx * forwardX + dy * forwardY;
    if (depthZ < 0.7) return null;
    return {
      sx: W / 2 + (focalLength * (dx * rightX + dy * rightY)) / depthZ,
      sy: HZ + (focalLength * (effectiveCamHeight - worldZ)) / depthZ,
      w: (focalLength * roadHalfWidth) / depthZ,
      zc: depthZ
    };
  };

  // Puente elevado en 3D continuo con sombra proyectada y barandas rompibles
  if (G.XO && trackData.bridge) {
    const bridgeSegments = [];
    const scanStart = Math.floor(currentSegFloat) - 60;
    const scanEnd = Math.floor(currentSegFloat) + 280;

    for (let i = scanStart; i <= scanEnd; i++) {
      const idx1 = ((i % totalSegments) + totalSegments) % totalSegments;
      const idx2 = (((i + 1) % totalSegments) + totalSegments) % totalSegments;
      const h1 = HY[idx1] || 0;
      const h2 = HY[idx2] || 0;
      if (h1 <= 20 && h2 <= 20) continue;

      const pos1 = trackAt(i, 0);
      const pos2 = trackAt(i + 1, 0);
      const projDeck1 = project3D(pos1[0], pos1[1], h1 * heightScale);
      const projDeck2 = project3D(pos2[0], pos2[1], h2 * heightScale);
      const projGround1 = project3D(pos1[0], pos1[1], 0);
      const projGround2 = project3D(pos2[0], pos2[1], 0);

      if (projDeck1 && projDeck2 && projGround1 && projGround2) {
        bridgeSegments.push({
          idx1,
          projDeck1,
          projDeck2,
          projGround1,
          projGround2,
          z: (projDeck1.zc + projDeck2.zc) * 0.5,
          h1
        });
      }
    }

    bridgeSegments.sort((a, b) => b.z - a.z);
    const brokenRails = state.brokenRails || {};

    for (const seg of bridgeSegments) {
      const { projDeck1, projDeck2, projGround1, projGround2, idx1, h1, z } = seg;
      const isAlt = Math.floor(idx1 / 3) % 2;
      const fadeAlpha = z > 200 ? Math.max(0, 1 - (z - 200) / 80) : 1;
      if (fadeAlpha <= 0.02) continue;

      const dHi = ((idx1 - G.XO.hi) % totalSegments + totalSegments) % totalSegments;
      const absDist = Math.abs(dHi > totalSegments / 2 ? dHi - totalSegments : dHi);
      const isOpenSpan = absDist <= 170;

      x.save();
      x.globalAlpha = fadeAlpha;

      // Sombra del puente proyectada sobre el suelo / pista inferior
      quad(
        projGround1.sx + projGround1.w * 0.4, projGround1.sy, projGround1.w * 1.2,
        projGround2.sx + projGround2.w * 0.4, projGround2.sy, projGround2.w * 1.2,
        'rgba(0,0,0,0.34)'
      );

      if (!isOpenSpan) {
        // Terraplén / viaducto sólido de subida hacia el puente
        poly([
          [projDeck1.sx - projDeck1.w * 1.15, projDeck1.sy],
          [projDeck2.sx - projDeck2.w * 1.15, projDeck2.sy],
          [projDeck2.sx - projDeck2.w * 1.62, projGround2.sy],
          [projDeck1.sx - projDeck1.w * 1.62, projGround1.sy]
        ], isAlt ? '#6a707c' : '#585e6a');
        poly([
          [projDeck1.sx + projDeck1.w * 1.15, projDeck1.sy],
          [projDeck2.sx + projDeck2.w * 1.15, projDeck2.sy],
          [projDeck2.sx + projDeck2.w * 1.62, projGround2.sy],
          [projDeck1.sx + projDeck1.w * 1.62, projGround1.sy]
        ], isAlt ? '#4c525c' : '#3e434d');
        poly([
          [projDeck1.sx - projDeck1.w * 1.15, projDeck1.sy],
          [projDeck1.sx + projDeck1.w * 1.15, projDeck1.sy],
          [projDeck1.sx + projDeck1.w * 1.15, projGround1.sy],
          [projDeck1.sx - projDeck1.w * 1.15, projGround1.sy]
        ], '#383d46');
      } else if (h1 > 220 && idx1 % 18 === 0) {
        // Pilares estructurales con zapata
        x.fillStyle = '#525660';
        for (const sideDir of [-0.95, 0.95]) {
          const pillarW = Math.max(2.5, projDeck1.w * 0.16);
          const pillarH = Math.max(0, projGround1.sy - projDeck1.sy);
          x.fillRect(projDeck1.sx + sideDir * projDeck1.w - pillarW / 2, projDeck1.sy, pillarW, pillarH);
          x.fillStyle = '#707684';
          x.fillRect(projDeck1.sx + sideDir * projDeck1.w - pillarW * 0.75, projGround1.sy - Math.max(2, pillarW * 0.45), pillarW * 1.5, Math.max(2, pillarW * 0.45));
          x.fillStyle = '#525660';
        }
      }

      // Tablero lateral sólido (cara vertical completa), pianitos y asfalto
      const deckThick1 = Math.max(3, projDeck1.w * 0.28);
      const deckThick2 = Math.max(3, projDeck2.w * 0.28);
      poly([
        [projDeck1.sx - projDeck1.w * 1.18, projDeck1.sy],
        [projDeck2.sx - projDeck2.w * 1.18, projDeck2.sy],
        [projDeck2.sx + projDeck2.w * 1.18, projDeck2.sy],
        [projDeck1.sx + projDeck1.w * 1.18, projDeck1.sy]
      ], '#343842');
      poly([
        [projDeck1.sx - projDeck1.w * 1.18, projDeck1.sy],
        [projDeck2.sx - projDeck2.w * 1.18, projDeck2.sy],
        [projDeck2.sx - projDeck2.w * 1.18, projDeck2.sy + deckThick2],
        [projDeck1.sx - projDeck1.w * 1.18, projDeck1.sy + deckThick1]
      ], '#464c58');
      poly([
        [projDeck1.sx + projDeck1.w * 1.18, projDeck1.sy],
        [projDeck2.sx + projDeck2.w * 1.18, projDeck2.sy],
        [projDeck2.sx + projDeck2.w * 1.18, projDeck2.sy + deckThick2],
        [projDeck1.sx + projDeck1.w * 1.18, projDeck1.sy + deckThick1]
      ], '#2b2f38');
      poly([
        [projDeck1.sx - projDeck1.w * 1.18, projDeck1.sy + deckThick1 * 0.45],
        [projDeck2.sx - projDeck2.w * 1.18, projDeck2.sy + deckThick2 * 0.45],
        [projDeck2.sx + projDeck2.w * 1.18, projDeck2.sy + deckThick2],
        [projDeck1.sx + projDeck1.w * 1.18, projDeck1.sy + deckThick1]
      ], '#343842');
      quad(projDeck1.sx, projDeck1.sy, projDeck1.w * 1.15, projDeck2.sx, projDeck2.sy, projDeck2.w * 1.15, isAlt ? curbColors[0] : curbColors[1]);
      quad(projDeck1.sx, projDeck1.sy, projDeck1.w, projDeck2.sx, projDeck2.sy, projDeck2.w, roadColors[isAlt ? 0 : 1]);

      if (isAlt) {
        quad(projDeck1.sx, projDeck1.sy, projDeck1.w * 0.03, projDeck2.sx, projDeck2.sy, projDeck2.w * 0.03, 'rgba(235,235,235,0.75)');
      }

      // Barandas laterales (se omiten si fueron rotas en el tramo abierto del puente)
      if (h1 > 100) {
        const railH1 = projDeck1.w * 0.34;
        const railH2 = projDeck2.w * 0.34;
        const railColor = isAlt ? '#e8a200' : '#f4f4f6';
        const segDamage = isOpenSpan ? (brokenRails[idx1] || {}) : {};

        if (!segDamage.left) {
          quad(projDeck1.sx - projDeck1.w * 1.16, projDeck1.sy - railH1, projDeck1.w * 0.035, projDeck2.sx - projDeck2.w * 1.16, projDeck2.sy - railH2, projDeck2.w * 0.035, railColor);
        }
        if (!segDamage.right) {
          quad(projDeck1.sx + projDeck1.w * 1.16, projDeck1.sy - railH1, projDeck1.w * 0.035, projDeck2.sx + projDeck2.w * 1.16, projDeck2.sy - railH2, projDeck2.w * 0.035, railColor);
        }
      }

      // Torres / pórticos del puente (entrada, centro y salida)
      if (isOpenSpan && (absDist === 155 || absDist === 0)) {
        const isMain = absDist === 0;
        const tH = projDeck1.w * (isMain ? 2.8 : 1.7);
        const colW = Math.max(2.5, projDeck1.w * (isMain ? 0.16 : 0.12));
        x.fillStyle = isMain ? '#d44028' : '#e8a200';
        x.fillRect(projDeck1.sx - projDeck1.w * 1.24 - colW / 2, projDeck1.sy - tH, colW, tH);
        x.fillRect(projDeck1.sx + projDeck1.w * 1.24 - colW / 2, projDeck1.sy - tH, colW, tH);
        x.fillStyle = '#f2f4f8';
        x.fillRect(projDeck1.sx - projDeck1.w * 1.26, projDeck1.sy - tH * 0.88, projDeck1.w * 2.52, Math.max(2, colW * 0.85));
      }
      x.restore();
    }
  }

    const getTrackElevation = segFloat => {
    const i0 = ((Math.floor(segFloat) % totalSegments) + totalSegments) % totalSegments;
    const i1 = (i0 + 1) % totalSegments;
    const frac = segFloat - Math.floor(segFloat);
    return ((HY[i0] || 0) * (1 - frac) + (HY[i1] || 0) * frac) * heightScale;
  };

  // Túnel iluminado en 3D continuo (cámara libre)
  if (trackData.tunnel) {
    const [tunnelStart, tunnelEnd] = trackData.tunnel;
    const tunnelSegments = [];
    const scanStart = Math.floor(currentSegFloat) - 40;
    const scanEnd = Math.floor(currentSegFloat) + 220;

    for (let i = scanStart; i <= scanEnd; i++) {
      const segIdx = ((i % totalSegments) + totalSegments) % totalSegments;
      if (segIdx < tunnelStart || segIdx >= tunnelEnd) continue;

      const pos1 = trackAt(i, 0);
      const pos2 = trackAt(i + 1, 0);
      const proj1 = project3D(pos1[0], pos1[1], getTrackElevation(i));
      const proj2 = project3D(pos2[0], pos2[1], getTrackElevation(i + 1));

      if (proj1 && proj2) {
        tunnelSegments.push({
          segIdx,
          proj1,
          proj2,
          z: (proj1.zc + proj2.zc) * 0.5,
          isPortal: segIdx === tunnelStart || segIdx === tunnelEnd - 1
        });
      }
    }

    tunnelSegments.sort((a, b) => b.z - a.z);
    for (const seg of tunnelSegments) {
      const { segIdx, proj1, proj2, isPortal } = seg;
      const isAlt = Math.floor(segIdx / 3) % 2;
      const height1 = proj1.w * 1.45;
      const height2 = proj2.w * 1.45;
      const wallCol = isPortal ? '#8d96a6' : (isAlt ? '#222630' : '#2b303c');
      const roofCol = isPortal ? '#747d8c' : (isAlt ? '#151820' : '#1b1f29');

      quad(proj1.sx - proj1.w * 1.25, proj1.sy, proj1.w * 0.14, proj2.sx - proj2.w * 1.25, proj2.sy, proj2.w * 0.14, wallCol);
      quad(proj1.sx - proj1.w * 1.25, proj1.sy - height1, proj1.w * 0.14, proj2.sx - proj2.w * 1.25, proj2.sy - height2, proj2.w * 0.14, wallCol);
      quad(proj1.sx + proj1.w * 1.25, proj1.sy, proj1.w * 0.14, proj2.sx + proj2.w * 1.25, proj2.sy, proj2.w * 0.14, wallCol);
      quad(proj1.sx + proj1.w * 1.25, proj1.sy - height1, proj1.w * 0.14, proj2.sx + proj2.w * 1.25, proj2.sy - height2, proj2.w * 0.14, wallCol);
      quad(proj1.sx, proj1.sy - height1, proj1.w * 1.38, proj2.sx, proj2.sy - height2, proj2.w * 1.38, roofCol);

      if (segIdx % 8 === 0) {
        quad(proj1.sx, proj1.sy - height1 * 0.96, proj1.w * 0.42, proj2.sx, proj2.sy - height2 * 0.96, proj2.w * 0.42, '#9ef6ff');
        quad(proj1.sx - proj1.w * 1.18, proj1.sy - height1 * 0.45, proj1.w * 0.04, proj2.sx - proj2.w * 1.18, proj2.sy - height2 * 0.45, proj2.w * 0.04, '#ffaa00');
        quad(proj1.sx + proj1.w * 1.18, proj1.sy - height1 * 0.45, proj1.w * 0.04, proj2.sx + proj2.w * 1.18, proj2.sy - height2 * 0.45, proj2.w * 0.04, '#ffaa00');
      }
    }
  }

  const renderables = [];

  for (let i = Math.floor(currentSegFloat) - 60; i <= Math.floor(currentSegFloat) + 170; i++) {
    const decList = DEC[((i % totalSegments) + totalSegments) % totalSegments];
    if (!decList) continue;
    for (const dec of decList) {
      const worldPt = trackAt(i, dec.x);
      const proj = project3D(worldPt[0], worldPt[1], 0);
      if (!proj || proj.sx < -60 || proj.sx > W + 60) continue;
      const unitSize = (focalLength * roadHalfWidth * 0.15) / proj.zc;
      if (unitSize < 1.1) continue;
      renderables.push({ z: proj.zc, draw: () => drawDec(dec, proj.sx, proj.sy, unitSize, trackData.sc, timeIndex) });
    }
  }

  for (const item of state.items) {
    if (item.got) continue;
    let relSeg = ((item.z / segL - currentSegFloat) % totalSegments + totalSegments) % totalSegments;
    if (relSeg > totalSegments / 2) relSeg -= totalSegments;
    if (Math.abs(relSeg) > 170) continue;
    const itemSeg = currentSegFloat + relSeg;
    const worldPt = trackAt(itemSeg, item.x);
    const proj = project3D(worldPt[0], worldPt[1], getTrackElevation(itemSeg));
    if (!proj) continue;
    renderables.push({
      z: proj.zc,
      draw: () => {
        const radius = (5 * followDist) / proj.zc + 1;
        groundShadow(proj.sx, proj.sy, radius * 1.1, radius * 0.35);
        x.fillStyle = ['#ffd400', '#3ddc5a', '#2fd0ff'][item.t];
        x.beginPath();
        x.arc(proj.sx, proj.sy - (6 * followDist) / proj.zc, radius, 0, 7);
        x.fill();
      }
    });
  }

  const anchoPistaEnPantalla = (focalLength * roadHalfWidth) / followDist;
  const escalaAutoVistaLibre = Math.min(0.45, (anchoPistaEnPantalla * 0.48) / 70.4);
  for (const rival of state.cars) {
    if (rival.out || travelDir * (rival.t - totalProgress) <= 0) continue;
    let relSeg = (((rival.t - totalProgress) / segL) % totalSegments + totalSegments) % totalSegments;
    if (relSeg > totalSegments / 2) relSeg -= totalSegments;
    if (Math.abs(relSeg) > 170) continue;
    const rivalSeg = currentSegFloat + relSeg;
    const worldPt = trackAt(rivalSeg, rival.x);
    const proj = project3D(worldPt[0], worldPt[1], getTrackElevation(rivalSeg));
    if (!proj) continue;
    renderables.push({
      z: proj.zc,
      draw: () => {
        const scale = (followDist / proj.zc) * escalaAutoVistaLibre;
        G.CARD = 0.38;
        x.save();
        x.translate(proj.sx, proj.sy);
        x.scale(scale, scale);
        car3d(0, 0, wrapA(worldPt[2] - camHeading), false, rival.col);
        x.restore();
        G.CARD = 0.32;
        dibujarBarraVidaRival(proj.sx, proj.sy - 32 * scale, 36 * scale, rival.hp ?? VIDA_MAXIMA_RIVAL);
      }
    });
  }

  if (state.sc > 0 && state.scA > 0.01) {
    let relSeg = ((((state.scT - totalProgress) / segL) % totalSegments) + totalSegments) % totalSegments;
    if (relSeg > totalSegments / 2) relSeg -= totalSegments;
    if (Math.abs(relSeg) < 170) {
      const scSeg = currentSegFloat + relSeg;
      const worldPt = trackAt(scSeg, state.scX);
      const proj = project3D(worldPt[0], worldPt[1], getTrackElevation(scSeg));
      if (proj) {
        renderables.push({
          z: proj.zc,
          draw: () => {
            const scale = (followDist / proj.zc) * escalaAutoVistaLibre;
            G.CARD = 0.38;
            x.globalAlpha = state.scA;
            x.save();
            x.translate(proj.sx, proj.sy);
            x.scale(scale, scale);
            car3d(0, 0, wrapA(worldPt[2] - camHeading), false, '#c8cdd3');
            x.restore();
            x.globalAlpha = 1;
            G.CARD = 0.32;
          }
        });
      }
    }
  }

  const playerProj = project3D(carX, carY, playerElev * heightScale);
  if (playerProj) {
    renderables.push({
      z: playerProj.zc,
      draw: () => {
        if (!(state.hit <= 0 || state.spinT > 0 || ((state.hit * 12 | 0) % 2))) return;
        const scale = (followDist / playerProj.zc) * escalaAutoVistaLibre;
        G.CARD = 0.38;
        x.save();
        x.translate(playerProj.sx, playerProj.sy);
        x.scale(scale, scale);
        car3d(0, 0, wrapA(carHeading - camHeading) + state.rot * 2.2 + state.spA, state.drs);
        x.restore();
        G.CARD = 0.32;
      }
    });
  }

  renderables.sort((a, b) => b.z - a.z).forEach(item => item.draw());
}

function sideView(GG, RD, RB, T, TH, ti) {
  const s = G.s, N = G.N, L = G.L;
  const F = 218, HC = 1954, CL = 5457, yAt = d => HZ + F * HC / d, posS = s.pos / segL, iC = Math.floor(posS), fr = posS - iC, tp = (s.lap - 1) * L + s.pos;
  const dN = CL - roadW * 1.15, dF = CL + roadW * 1.15;
  const playerElev = s.fallT > 0 ? s.fallZ : (HY[iC % N] || 0) * (1 - fr) + (HY[(iC + 1) % N] || 0) * fr;
  const elevShift = playerElev * 0.0025;
  const yN = yAt(dN) - elevShift, yF = yAt(dF) - elevShift, sxAt = (idx, k) => W / 2 + (idx - posS) * segL * k;
  const ySuelo = yAt(dN) + playerElev * 0.004;
  const yOffAt = sf => {
    const i0 = ((Math.floor(sf) % N) + N) % N, i1 = (i0 + 1) % N, u = sf - Math.floor(sf);
    const h = (HY[i0] || 0) * (1 - u) + (HY[i1] || 0) * u;
    return -(h - playerElev) * 0.0065;
  };
  const dec = side => {
    for (let i = iC - 30; i <= iC + 30; i++) {
      const dl = DEC[((i % N) + N) % N];
      if (!dl) continue;
      for (const d of dl) {
        if ((d.x > 0) !== (side > 0)) continue;
        const dist = CL - d.x * roadW;
        if (dist < 900) continue;
        const k = F / dist, sx = sxAt(i, k);
        if (sx < -80 || sx > W + 80) continue;
        drawDec(d, sx, yAt(dist) - elevShift + yOffAt(i), k * roadW * 0.15, TH.sc, ti);
      }
    }
  };
  dec(-1);

  const kC = F / CL;
  const yN_in = yAt(CL - roadW) - elevShift, yF_in = yAt(CL + roadW) - elevShift;
  if (TH.costa) {
    x.fillStyle = shd('#1574b8', [1, 0.72, 0.28][ti]);
    x.fillRect(0, HZ, W, Math.max(0, yF - HZ));
    x.fillStyle = '#e2c888';
    x.fillRect(0, Math.max(HZ, yF - 8), W, 8);
  }
  const esPuente = G.XO && TH.bridge;

  // Dibuja columnas y estructura del puente/rampa debajo de la calzada
  for (let i = iC - 36; i <= iC + 55; i++) {
    const sx1 = sxAt(i, kC), sx2 = sxAt(i + 1, kC);
    if (sx2 < -40 || sx1 > W + 40) continue;
    const idx = ((i % N) + N) % N;
    const o1 = yOffAt(i), o2 = yOffAt(i + 1);
    const h = HY[idx] || 0;

    let absDist = 9999;
    if (esPuente) {
      const dHi = ((idx - G.XO.hi) % N + N) % N;
      absDist = Math.abs(dHi > N / 2 ? dHi - N : dHi);
    }

    if (esPuente && h > 150 && absDist <= 170) {
      // Tramo abierto del puente: viga cajón + columnas altas hasta el suelo
      const altoViga = 11;
      const topeSuelo = Math.min(H, ySuelo + 22);
      if (idx % 6 === 0 && topeSuelo > yN + o1) {
        const anchoCol = Math.max(5, segL * kC * 0.65);
        x.fillStyle = '#5a5e68';
        x.fillRect(sx1, yN + o1 + altoViga * 0.5, anchoCol, topeSuelo - (yN + o1 + altoViga * 0.5));
        x.fillStyle = '#7b8290';
        x.fillRect(sx1, yN + o1 + altoViga * 0.5, 2, topeSuelo - (yN + o1 + altoViga * 0.5));
      }
      poly([[sx1, yN + o1], [sx2, yN + o2], [sx2, yN + o2 + altoViga], [sx1, yN + o1 + altoViga]], '#383c46');
      poly([[sx1, yN + o1], [sx2, yN + o2], [sx2, yN + o2 + 3], [sx1, yN + o1 + 3]], '#b8beca');
    } else if (h > 100) {
      // Terraplén sólido de subida/bajada
      const topeSuelo = Math.min(H, ySuelo + 22);
      poly([[sx1, yN + o1], [sx2, yN + o2], [sx2, topeSuelo], [sx1, topeSuelo]], (i % 2) ? '#555b66' : '#464b56');
      if (idx % 4 === 0 && topeSuelo > yN + o1) {
        x.fillStyle = '#757c8a';
        x.fillRect(sx1, yN + o1, 2, topeSuelo - (yN + o1));
      }
    }
  }

  for (let i = iC - 34; i <= iC + 48; i++) {
    const sx1 = sxAt(i, kC), sx2 = sxAt(i + 1, kC);
    if (sx2 < -40 || sx1 > W + 40) continue;
    const idx = ((i % N) + N) % N;
    const o1 = yOffAt(i), o2 = yOffAt(i + 1);
    const h = HY[idx] || 0;

    poly([[sx1, yF + o1], [sx2, yF + o2], [sx2, yN + o2], [sx1, yN + o1]], RD[0]);
    poly([[sx1, yF + o1], [sx2, yF + o2], [sx2, yF_in + o2], [sx1, yF_in + o1]], (i % 2) ? RB[0] : RB[1]);
    poly([[sx1, yN_in + o1], [sx2, yN_in + o2], [sx2, yN + o2], [sx1, yN + o1]], (i % 2) ? RB[0] : RB[1]);
    if (i % 2 === 0) {
      const yy = yAt(CL) - elevShift;
      poly([[sx1, yy - 1 + o1], [sx1 + segL * kC * 0.6, yy - 1 + (o1 + o2) * 0.5], [sx1 + segL * kC * 0.6, yy + 1 + (o1 + o2) * 0.5], [sx1, yy + 1 + o1]], 'rgba(235,235,235,.7)');
    }

    if (esPuente && h > 150) {
      const dHi = ((idx - G.XO.hi) % N + N) % N;
      const absDist = Math.abs(dHi > N / 2 ? dHi - N : dHi);
      const colBaranda = (i % 2) ? '#e8a200' : '#f4f4f6';
      poly([[sx1, yF + o1 - 8], [sx2, yF + o2 - 8], [sx2, yF + o2 - 5], [sx1, yF + o1 - 5]], colBaranda);
      if (absDist === 155 || absDist === 0) {
        const esTorreMain = absDist === 0;
        const altoTorre = esTorreMain ? 76 : 44;
        x.fillStyle = esTorreMain ? '#d44028' : '#e8a200';
        x.fillRect(sx1 - 3, yF + o1 - altoTorre, 6, altoTorre);
        x.fillRect(sx1 - 3, yN + o1 - altoTorre, 6, altoTorre);
        x.fillStyle = '#f2f4f8';
        x.fillRect(sx1 - 4, yF + o1 - altoTorre * 0.9, 8, (yN - yF) + 6);
      }
    }
  }

  // Sombra del puente aéreo sobre la pista inferior
  let puenteAereo = null;
  if (esPuente) {
    const relLo = (((G.XO.lo - iC) % N) + N) % N;
    const dLo = relLo > N / 2 ? relLo - N : relLo;
    if (Math.abs(dLo) < 42) {
      const sxPuente = sxAt(iC + dLo, kC);
      const anchoPuente = 46;
      const yPuenteSuperior = Math.max(24, yF - 74);
      puenteAereo = { sxPuente, anchoPuente, yPuenteSuperior };
      x.fillStyle = 'rgba(0,0,0,0.34)';
      x.fillRect(sxPuente - anchoPuente / 2, yF, anchoPuente, yN - yF);
      x.fillStyle = '#5a5e68';
      x.fillRect(sxPuente - anchoPuente / 2, yPuenteSuperior + 10, 7, yF - yPuenteSuperior - 10);
      x.fillRect(sxPuente + anchoPuente / 2 - 7, yPuenteSuperior + 10, 7, yF - yPuenteSuperior - 10);
    }
  }
  const rel = (((0 - iC) % N) + N) % N, r2 = rel > N / 2 ? rel - N : rel;
  if (Math.abs(r2) < 30) {
    const sx = sxAt(iC + r2, kC), o0 = yOffAt(iC + r2), hh = (yN - yF) / 6;
    x.fillStyle = '#fff';
    x.fillRect(sx, yF + o0, segL * kC * 0.9, yN - yF);
    x.fillStyle = '#111';
    for (let j = 0; j < 6; j++) x.fillRect(sx + (j % 2) * segL * kC * 0.45, yF + o0 + j * hh, segL * kC * 0.45, hh);
  }
  if (s.wet > 0.05) {
    x.fillStyle = rgbaH(T.sky[1], 0.12 * s.wet);
    x.fillRect(0, yF, W, yN - yF);
  }
  const ents = [], dCar = Math.max(1400, CL - s.px * roadW);
  ents.push({ d: dCar, draw: () => { const sc = Math.min(1.15, 0.62 * CL / dCar); x.save(); x.translate(W / 2, yAt(dCar) - elevShift); x.scale(sc, sc); car3d(0, 0, Math.PI / 2 + s.hd + s.rot * 2.2 + s.spA, s.drs); x.restore(); } });
  for (const o of s.cars) {
    if (o.out) continue;
    const df = ((o.t - tp + L / 2) % L + L) % L - L / 2, dist = Math.max(1400, CL - o.x * roadW), sx = W / 2 + df * F / dist;
    if (sx < -90 || sx > W + 90) continue;
    const oSeg = posS + df / segL;
    ents.push({ d: dist, draw: () => { const sc = 0.56 * CL / dist; x.save(); x.translate(sx, yAt(dist) - elevShift + yOffAt(oSeg)); x.scale(sc, sc); car3d(0, 0, Math.PI / 2, false, o.col); x.restore(); } });
  }
  for (const it of s.items) {
    if (it.got) continue;
    const df = ((it.z - s.pos + L / 2) % L + L) % L - L / 2, dist = CL - it.x * roadW, sx = W / 2 + df * F / dist;
    if (sx < -20 || sx > W + 20) continue;
    const itSeg = posS + df / segL;
    ents.push({
      d: dist,
      draw: () => {
        const sy = yAt(dist) - elevShift + yOffAt(itSeg);
        groundShadow(sx, sy, 6, 2);
        x.fillStyle = ['#ffd400', '#3ddc5a', '#2fd0ff'][it.t];
        x.beginPath();
        x.arc(sx, sy - 5, 5, 0, 7);
        x.fill();
      }
    });
  }
  ents.sort((p, q) => q.d - p.d).forEach(e => e.draw());
  if (puenteAereo) {
    const { sxPuente, anchoPuente, yPuenteSuperior } = puenteAereo;
    x.fillStyle = '#383c46';
    x.fillRect(sxPuente - anchoPuente / 2 - 4, yPuenteSuperior, anchoPuente + 8, 12);
    x.fillStyle = '#e8a200';
    x.fillRect(sxPuente - anchoPuente / 2 - 4, yPuenteSuperior - 4, anchoPuente + 8, 4);
    x.fillStyle = '#d44028';
    x.fillRect(sxPuente - 3, yPuenteSuperior - 42, 6, 42);
    x.fillStyle = '#5a5e68';
    x.fillRect(sxPuente - anchoPuente / 2, yPuenteSuperior + 12, 7, yN - yPuenteSuperior);
    x.fillRect(sxPuente + anchoPuente / 2 - 7, yPuenteSuperior + 12, 7, yN - yPuenteSuperior);
  }
  dec(1);
}

function topView(GG, RD, RB, T, TH, ti) {
  const s = G.s, N = G.N, L = G.L;
  const S = 26, cxS = W / 2, cyS = H * 0.64, i0 = s.pos / segL, ii = Math.floor(i0), fr = i0 - ii, rw = 10 * G.MS, tp = (s.lap - 1) * L + s.pos;
  const P = i => {
    i = ((i % N) + N) % N;
    return [MX[i], MY[i]];
  };
  const ap = P(ii), bp = P(ii + 1), cxm = ap[0] + (bp[0] - ap[0]) * fr, cym = ap[1] + (bp[1] - ap[1]) * fr, tang = Math.atan2(bp[1] - ap[1], bp[0] - ap[0]);
  const carx = cxm - Math.sin(tang) * s.px * rw, cary = cym + Math.cos(tang) * s.px * rw, phi = tang + s.hd, R = -Math.PI / 2 - phi, cR = Math.cos(R), sR = Math.sin(R);
  const toS = (mx, my) => {
    const dx = (mx - carx) * S, dy = (my - cary) * S;
    return [cxS + dx * cR - dy * sR, cyS + dx * sR + dy * cR];
  };
  const at = (f, off) => {
    const i = Math.floor(f), u = f - i, a = P(i), b = P(i + 1), t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return [a[0] + (b[0] - a[0]) * u - Math.sin(t) * off * rw, a[1] + (b[1] - a[1]) * u + Math.cos(t) * off * rw, t];
  };

  x.fillStyle = GG[0];
  x.fillRect(0, 0, W, H);

  if (G.XO && TH.bridge) {
    // Camino inferior que pasa por debajo del puente (siempre visible en vista superior)
    const lo0 = G.XO.lo - 110, lo1 = G.XO.lo + 110;
    x.save();
    x.translate(cxS, cyS);
    x.rotate(R);
    x.scale(S, S);
    x.translate(-carx, -cary);
    x.lineJoin = 'round';
    const loPath = () => {
      x.beginPath();
      for (let i = lo0; i <= lo1; i++) {
        const q = P(i);
        i === lo0 ? x.moveTo(q[0], q[1]) : x.lineTo(q[0], q[1]);
      }
    };
    loPath();
    x.lineWidth = 2.4 * rw;
    x.strokeStyle = RB[0];
    x.stroke();
    x.setLineDash([0.5, 0.5]);
    x.strokeStyle = RB[1];
    x.stroke();
    x.setLineDash([]);
    loPath();
    x.lineWidth = 2 * rw;
    x.strokeStyle = RD[0];
    x.stroke();
    loPath();
    x.lineWidth = 0.07;
    x.setLineDash([0.9, 1.5]);
    x.strokeStyle = 'rgba(235,235,235,.75)';
    x.stroke();
    x.setLineDash([]);
    x.restore();
  }

  if (G.XO && TH.bridge) {
    const bridgeSegs = [];
    for (let i = G.XO.hi - 280; i <= G.XO.hi + 280; i += 2) {
      const idx = ((i % N) + N) % N;
      const hRatio = (HY[idx] || 0) / TH.bridge;
      if (hRatio > 0.08) {
        const q = P(idx), sp = toS(q[0], q[1]);
        bridgeSegs.push({ sp, hRatio, idx });
      }
    }
    if (bridgeSegs.length > 1) {
      x.save();
      x.lineCap = 'round';
      x.lineJoin = 'round';
      for (let j = 0; j < bridgeSegs.length - 1; j++) {
        const a = bridgeSegs[j], b = bridgeSegs[j + 1];
        const offX = 24 * a.hRatio, offY = 20 * a.hRatio;
        x.strokeStyle = 'rgba(0,0,0,' + (0.38 * a.hRatio) + ')';
        x.lineWidth = 2.4 * rw * S;
        x.beginPath();
        x.moveTo(a.sp[0] + offX, a.sp[1] + offY);
        x.lineTo(b.sp[0] + offX, b.sp[1] + offY);
        x.stroke();
      }
      x.restore();
    }
  }

  x.save();
  x.translate(cxS, cyS);
  x.rotate(R);
  x.scale(S, S);
  x.translate(-carx, -cary);
  x.lineJoin = 'round';
  const r0 = ii - 70, r1 = ii + 160;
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
  x.setLineDash([0.5, 0.5]);
  x.strokeStyle = RB[1];
  x.stroke();
  x.setLineDash([]);
  path();
  x.lineWidth = 2 * rw;
  x.strokeStyle = RD[0];
  x.stroke();
  path();
  x.lineWidth = 0.07;
  x.setLineDash([0.9, 1.5]);
  x.strokeStyle = 'rgba(235,235,235,.75)';
  x.stroke();
  x.setLineDash([]);
  x.restore();

  if (G.XO && TH.bridge) {
    const hi = G.XO.hi;
    const pts = [];
    for (let i = hi - 260; i <= hi + 260; i += 2) {
      const idx = ((i % N) + N) % N;
      const hRatio = (HY[idx] || 0) / TH.bridge;
      if (hRatio > 0.05) {
        const q = P(idx), sp = toS(q[0], q[1]);
        const lift = 1 + 0.24 * hRatio;
        pts.push({
          x: cxS + (sp[0] - cxS) * lift - 6 * hRatio,
          y: cyS + (sp[1] - cyS) * lift - 10 * hRatio,
          hRatio,
          w: rw * S * lift
        });
      }
    }
    if (pts.length > 1) {
      x.save();
      x.lineCap = 'butt';
      x.lineJoin = 'round';
      for (let j = 0; j < pts.length - 1; j++) {
        const p1 = pts[j], p2 = pts[j + 1];
        x.strokeStyle = '#d4d8e0';
        x.lineWidth = p1.w * 2.55;
        x.beginPath();
        x.moveTo(p1.x, p1.y);
        x.lineTo(p2.x, p2.y);
        x.stroke();

        x.strokeStyle = (j % 2) ? RB[0] : RB[1];
        x.lineWidth = p1.w * 2.25;
        x.beginPath();
        x.moveTo(p1.x, p1.y);
        x.lineTo(p2.x, p2.y);
        x.stroke();

        x.strokeStyle = shd(RD[0], 1.15);
        x.lineWidth = p1.w * 1.95;
        x.beginPath();
        x.moveTo(p1.x, p1.y);
        x.lineTo(p2.x, p2.y);
        x.stroke();
      }
      x.restore();
    }
  }

  if (TH.tunnel) {
    const [tunnelStart, tunnelEnd] = TH.tunnel;
    x.save();
    x.translate(cxS, cyS);
    x.rotate(R);
    x.scale(S, S);
    x.translate(-carx, -cary);
    x.lineJoin = 'round';
    x.beginPath();
    let started = false;
    for (let i = r0; i <= r1; i++) {
      const idx = ((i % N) + N) % N;
      if (idx >= tunnelStart && idx <= tunnelEnd) {
        const q = P(i);
        if (!started) { x.moveTo(q[0], q[1]); started = true; }
        else x.lineTo(q[0], q[1]);
      } else {
        started = false;
      }
    }
    x.lineWidth = 2.55 * rw;
    x.strokeStyle = 'rgba(20, 26, 38, 0.78)';
    x.stroke();
    x.lineWidth = 0.25 * rw;
    x.setLineDash([1.2, 2.2]);
    x.strokeStyle = 'rgba(0, 229, 255, 0.75)';
    x.stroke();
    x.setLineDash([]);
    x.restore();
  }

  const rel = (((0 - ii) % N) + N) % N, rl = rel > N / 2 ? rel - N : rel;
  if (rl > -70 && rl < 160) {
    const q1 = at(ii + rl, -1), q2 = at(ii + rl, 1), a1 = toS(q1[0], q1[1]), a2 = toS(q2[0], q2[1]);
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
  const cols = ['#1d6b2e', '#9a6a3c', '#7d7d86', '#5a6275', '#cfe0ea', '#2fa24a', '#c4452a', '#2b2125'];
  const sh = G.SH || { dx: 0, dy: 0, a: 0.3, r: 1 };
  for (let i = ii - 60; i <= ii + 150; i++) {
    const dl = DEC[((i % N) + N) % N];
    if (dl) {
      for (const d of dl) {
        const q = at(i, d.x), sp0 = toS(q[0], q[1]);
        if (sp0[0] < -20 || sp0[0] > W + 20 || sp0[1] < -20 || sp0[1] > H + 20) continue;
        if (d.t === 9) {
          x.fillStyle = 'rgba(0,0,0,' + Math.max(0.25, sh.a) + ')';
          x.fillRect(sp0[0] - 8 + sh.dx * 0.25, sp0[1] - 5 + 3 + sh.dy * 0.25, 16, 10);
          x.fillStyle = '#8a2a2a';
          x.fillRect(sp0[0] - 8, sp0[1] - 5, 16, 10);
        } else if (TH.sc === 3) {
          x.fillStyle = 'rgba(0,0,0,' + Math.max(0.25, sh.a) + ')';
          x.fillRect(sp0[0] - 6 + sh.dx * 0.3, sp0[1] - 6 + 3 + sh.dy * 0.3, 12, 12);
          x.fillStyle = cols[3];
          x.fillRect(sp0[0] - 6, sp0[1] - 6, 12, 12);
        } else {
          x.fillStyle = 'rgba(0,0,0,' + Math.max(0.22, sh.a) + ')';
          x.beginPath();
          x.arc(sp0[0] + sh.dx * 0.25, sp0[1] + 2.5 + sh.dy * 0.25, 5.5, 0, 7);
          x.fill();
          x.fillStyle = cols[TH.sc];
          x.beginPath();
          x.arc(sp0[0], sp0[1], 5.5, 0, 7);
          x.fill();
        }
      }
    }
  }
  for (const it of s.items) {
    if (it.got) continue;
    let rel2 = ((it.z / segL - i0) % N + N) % N;
    if (rel2 > N / 2) rel2 -= N;
    if (rel2 < -60 || rel2 > 150) continue;
    const q = at(i0 + rel2, it.x), p2 = toS(q[0], q[1]);
    x.fillStyle = 'rgba(0,0,0,0.28)';
    x.beginPath();
    x.arc(p2[0] + 1.5, p2[1] + 2, 4.5, 0, 7);
    x.fill();
    x.fillStyle = ['#ffd400', '#3ddc5a', '#2fd0ff'][it.t];
    x.beginPath();
    x.arc(p2[0], p2[1], 4.5, 0, 7);
    x.fill();
  }
  for (const o of s.cars) {
    if (o.out) continue;
    let rel2 = (((o.t - tp) / segL) % N + N) % N;
    if (rel2 > N / 2) rel2 -= N;
    if (rel2 < -60 || rel2 > 150) continue;
    const q = at(i0 + rel2, o.x), p2 = toS(q[0], q[1]);
    topCar(p2[0], p2[1], q[2] + R + Math.PI / 2, o.col, 0.9);
  }
  if (s.sc > 0 && s.scA > 0.01) {
    let rel2 = ((((s.scT - tp) / segL) % N) + N) % N;
    if (rel2 > N / 2) rel2 -= N;
    if (rel2 > -60 && rel2 < 150) {
      const q = at(i0 + rel2, s.scX), p2 = toS(q[0], q[1]);
      x.globalAlpha = s.scA;
      topCar(p2[0], p2[1], q[2] + R + Math.PI / 2, '#ff9d00', 1.05);
      x.globalAlpha = 1;
    }
  }
  if (T.lights && G.lightsOn) {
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
  const curH = HY[ii % N] || 0;
  const carScale = s.fallT > 0 ? Math.max(0.55, 0.55 + 0.45 * (s.fallZ / (TH.bridge || 6000))) : (TH.bridge && curH > 300 ? 1 + 0.14 * (curH / TH.bridge) : 1);
  if (s.hit <= 0 || s.spinT > 0 || ((s.hit * 12 | 0) % 2)) {
    topCar(cxS, cyS, s.spA + s.rot * 0.8, s.drs ? '#18c070' : '#e10600', carScale);
  }
}

function drawTower() {
  const s = G.s, L = G.L, tp = (s.lap - 1) * L + s.pos;
  const all = s.cars
    .map((o, i) => ({ n: NAMES[i] || ('Piloto ' + (i + 1)), p: o.t, out: o.out }))
    .filter(r => !r.out);
  all.push({ n: 'TÚ', p: tp, me: 1 });
  all.sort((a, b) => b.p - a.p);
  const idx = all.findIndex(r => r.me), st = Math.max(0, Math.min(all.length - 5, idx - 2)), rows = all.slice(st, st + 5);
  if (st > 0) rows.unshift(all[0]);
  const X0 = W - 118, Y0 = 124, ref = MAX * 0.65;
  x.fillStyle = 'rgba(0,0,0,.45)';
  x.fillRect(X0, Y0, 112, rows.length * 11 + 5);
  x.font = '9px "Courier New"';
  rows.forEach((r, j) => {
    const pos = all.indexOf(r) + 1, y = Y0 + 11 + j * 11;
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

function drawMap() {
  const s = G.s, N = G.N, L = G.L;
  const X0 = W - MW - 6, Y0 = 24;
  x.fillStyle = 'rgba(0,0,0,.6)';
  x.fillRect(X0, Y0, MW, MH);
  x.drawImage(mc, X0, Y0);
  for (const o of s.cars) {
    if (o.out) continue;
    const [a, b] = mp(Math.floor((o.t % L) / segL));
    x.fillStyle = o.col;
    x.fillRect(X0 + a - 1.5, Y0 + b - 1.5, 3, 3);
  }
  const fi = s.pos / segL, i0 = Math.floor(fi), f = fi - i0, [a, b] = mp(i0), [a2, b2] = mp(i0 + 1);
  const px = X0 + a + (a2 - a) * f, py = Y0 + b + (b2 - b) * f, ang = Math.atan2(b2 - b, a2 - a) + (s.hd || 0);
  x.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.25 * Math.sin(performance.now() / 150)) + ')';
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

function drawAsk() {
  x.fillStyle = 'rgba(0,0,0,.78)';
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.fillStyle = '#fff';
  x.font = 'bold 18px "Courier New"';
  x.fillText('CLASIFICACIÓN', W / 2, 70);
  x.font = '12px "Courier New"';
  x.fillStyle = '#bbb';
  x.fillText('Una vuelta cronometrada define tu lugar en la parrilla.', W / 2, 94);
  x.fillText('Si la saltas, largas último (puesto 20).', W / 2, 110);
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
  x.fillText('Enter / Q / toca aquí', 135, 200);
  x.fillStyle = 'rgba(255,90,70,.18)';
  x.fillRect(250, 140, 190, 90);
  x.strokeStyle = '#ff6b5a';
  x.strokeRect(250, 140, 190, 90);
  x.fillStyle = '#ff6b5a';
  x.font = 'bold 15px "Courier New"';
  x.fillText('SALTAR', 345, 175);
  x.font = '11px "Courier New"';
  x.fillStyle = '#ddd';
  x.fillText('Esc / N / toca aquí', 345, 200);
  x.textAlign = 'left';
}

function drawQual() {
  const s = G.s;
  const totalCars = s.G ? s.G.length : s.cars.length + 1;
  x.fillStyle = 'rgba(0,0,0,.9)';
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.fillStyle = '#fff';
  x.font = 'bold 17px "Courier New"';
  x.fillText('CLASIFICACIÓN', W / 2, 24);
  x.font = '12px "Courier New"';
  x.fillStyle = '#ffd400';
  x.fillText('Tu tiempo: ' + (s.lapT > 900 ? 'sin tiempo' : fmt(s.lapT)) + ' · sales ' + (s.pPos + 1) + 'º de ' + totalCars, W / 2, 42);
  s.G.slice(0, 10).forEach((r, i) => {
    const y = 62 + i * 18, me = r.id < 0;
    x.fillStyle = me ? 'rgba(255,215,0,.22)' : (i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)');
    x.fillRect(100, y - 12, 280, 16);
    x.textAlign = 'left';
    x.fillStyle = me ? '#ffd400' : '#fff';
    x.fillText((i + 1) + '. ' + (me ? 'TÚ' : (NAMES[r.id] || ('Piloto ' + (r.id + 1)))), 110, y);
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

function drawMenu() {
  const s = G.s;
  x.fillStyle = 'rgba(0,0,0,.72)';
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.fillStyle = '#fff';
  x.font = 'bold 18px "Courier New"';
  x.fillText(G.pitMode ? 'BOXES · VUELTA ' + s.lap + '/' + LAPS : 'CARRERA ' + G.race + ' · ' + TOD[(G.race - 1) % 3].n.toUpperCase() + (s.rain ? ' · LLUVIA' : ''), W / 2, 34);
  x.font = '12px "Courier New"';
  x.fillText(G.pitMode ? 'Neumáticos nuevos + reparación · parada de 2 s · 1-6, Enter o toca' : 'Elige neumáticos: 1-6 o ← → + Enter, o toca uno', W / 2, 52);
  const fcst = s.chg ? s.r2 < 0.8 : s.r2 < 0.2;
  if (s.rain) {
    x.fillStyle = '#7fc0ff';
    x.fillText('Pista MOJADA: los de lluvia agarran más' + (fcst ? ' · ¿parará?' : ''), W / 2, 66);
  } else if (fcst) {
    x.fillStyle = '#ffe08a';
    x.fillText('Pronóstico: puede llover durante la carrera', W / 2, 66);
  }
  const lb = ['Velocidad', 'Agarre', 'Duración'];
  TIRES.forEach((t, i) => {
    const cx = 40 + i * 80, y = 72;
    x.fillStyle = i === G.sel ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.06)';
    x.fillRect(cx - 38, y, 76, 178);
    x.strokeStyle = i === G.sel ? t.c : '#444';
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
  if (G.pitMode) {
    x.fillStyle = '#ffd400';
    x.fillText('Los rivales siguen corriendo mientras paras', W / 2, 266);
    x.fillStyle = 'rgba(255,59,48,.2)';
    x.fillRect(W / 2 - 125, 274, 250, 20);
    x.strokeStyle = '#ff3b30';
    x.lineWidth = 1.5;
    x.strokeRect(W / 2 - 125, 274, 250, 20);
    x.fillStyle = '#ff9a8a';
    x.font = 'bold 11px "Courier New"';
    x.fillText('[R] RETIRAR AUTO (ABANDONAR)', W / 2, 288);
    x.textAlign = 'left';
    return;
  }
  x.fillStyle = '#ffd400';
  x.fillText('PISTA ' + (G.track + 1) + '/' + TRACKS.length + ': ' + TRACKS[G.track].n.toUpperCase(), W / 2, 274);
  x.fillStyle = '#bbb';
  x.fillText('Mejor vuelta: ' + fmt(G.best) + '  ·  Esc / toca aquí: cambiar pista', W / 2, 291);
  x.strokeStyle = '#ffd400';
  x.lineWidth = 1.5;
  x.strokeRect(W - 100, 8, 92, 20);
  x.fillStyle = '#ffd400';
  x.font = 'bold 11px "Courier New"';
  x.fillText('MEJORAS (U)', W - 54, 22);
  x.textAlign = 'left';
  x.fillText('CR ' + G.cr, 8, 22);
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
  const TR = TRACKS[G.track];
  x.fillStyle = 'rgba(255,255,255,.07)';
  x.fillRect(W / 2 - 110, 34, 220, 186);
  x.drawImage(mc, W / 2 - 105, 37, 210, 180);
  if (G.nUn > 1 && !G.ch && G.forceT == null) {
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
  x.fillText('P' + (G.track + 1) + ' · ' + TR.n.toUpperCase(), W / 2, 240);
  const cv = TR.mx < 3 ? 'curvas suaves' : TR.mx < 5 ? 'curvas medias' : TR.mx < 6 ? 'curvas fuertes' : 'curvas muy cerradas';
  x.font = '11px "Courier New"';
  x.fillStyle = '#bbb';
  x.fillText((TR.insp ? 'tipo ' + TR.insp + ' · ' : '') + (TR.len / 1000).toFixed(1) + ' km · ' + cv + ' · rivales ' + (TR.rv > 1 ? '+' + Math.round((TR.rv - 1) * 100) + '%' : 'normales') + ' · mejor ' + fmt(G.best), W / 2, 256);
  for (let i = 0; i < TRACKS.length; i++) {
    const bx = W / 2 - TRACKS.length * 13 + i * 26;
    x.fillStyle = i === G.track ? '#ffd400' : i < G.nUn ? '#555' : '#222';
    x.fillRect(bx, 262, 22, 14);
    x.fillStyle = i === G.track ? '#000' : i < G.nUn ? '#fff' : '#666';
    x.font = 'bold 10px "Courier New"';
    x.fillText(i < G.nUn ? String(i + 1) : 'x', bx + 11, 273);
  }
  x.font = '10px "Courier New"';
  x.fillStyle = '#8c9';
  if (G.forceT != null) {
    x.fillStyle = '#ffd400';
    x.fillText('¡PISTA NUEVA! Debes correrla ahora', W / 2, 288);
  } else if (G.nUn < TRACKS.length) {
    x.fillText('Top 3 en la pista ' + G.nUn + ' desbloquea la ' + (G.nUn + 1), W / 2, 288);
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
  x.fillText('CR ' + G.cr, 8, 22);
  x.font = '10px "Courier New"';
  x.fillStyle = '#ccc';
  x.fillText('SONIDO: ' + (snd.on ? 'SÍ' : 'NO') + ' (M)', 8, 38);
  x.fillText('MODO (C):', 8, 54);
  x.fillStyle = '#ffd400';
  if (G.ch) {
    x.fillText('CAMPEONATO', 8, 66);
    x.fillText('Ronda ' + (G.ch.round + 1) + '/' + G.ch.len, 8, 78);
    x.fillText('Puntos: ' + G.ch.pl, 8, 90);
    x.fillStyle = '#ff9a8a';
    x.fillText('Esc: abandonar', 8, 102);
  } else {
    x.fillText(G.mode === 0 ? 'RÁPIDA' : 'CAMP. ' + SL[G.mode - 1] + ' RONDAS', 8, 66);
  }
}

function drawStand() {
  const s = G.s, ch = G.ch;
  x.fillStyle = 'rgba(0,0,0,.92)';
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.fillStyle = ch.fin ? '#ffd400' : '#fff';
  x.font = 'bold 17px "Courier New"';
  x.fillText(ch.fin ? (ch.rank === 1 ? '¡CAMPEÓN!' : 'CAMPEONATO TERMINADO · puesto ' + ch.rank) : 'CLASIFICACIÓN · Ronda ' + ch.round + '/' + ch.len, W / 2, 24);
  x.font = '11px "Courier New"';
  x.fillStyle = '#bbb';
  x.fillText('Esta carrera: ' + (s.dnf ? 'abandono' : 'puesto ' + s.place) + ' · +' + (s.chPts || 0) + ' pts' + (ch.fin && ch.bonus ? ' · bono +' + ch.bonus + ' cr' : ''), W / 2, 40);
  const rows = standRows(), my = rows.findIndex(r => r.me);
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
  x.fillText('Créditos: ' + G.cr, W / 2, 41);
  UPG.forEach((u, i) => {
    const y = 50 + i * 40, l = G.U[u.k];
    x.fillStyle = i === G.shopSel ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.06)';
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
    x.fillStyle = l >= 3 ? '#3ddc5a' : G.cr >= UCOST[l] ? '#ffd400' : '#ff6b5a';
    x.fillText(l >= 3 ? 'MAX' : UCOST[l] + ' cr', 446, y + 27);
  });
  x.textAlign = 'center';
  x.fillStyle = '#bbb';
  x.font = '10px "Courier New"';
  x.fillText('↑/↓ elegir · Enter o toca para comprar · U/Esc o toca abajo para volver', W / 2, H - 8);
  x.textAlign = 'left';
}

export function draw() {
  const s = G.s, k = G.k, N = G.N, L = G.L, PIT_IN = G.PIT_IN, tire = G.tire, camMode = G.camMode;
  const bgSave = G.bg;
  if (camMode === 5) G.bg = camBgAbs();
  else G.bg += [0, 960, 480, 0, 0][camMode];
  const bg = G.bg, chase = camMode < 2 || camMode === 4;
  const ti = (G.race - 1) % 3, T = TOD[ti], TH = TRACKS[G.track];
  const sh = (c, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.substr(i, 2), 16) * f).toString(16).padStart(2, '0')).join('');
  const GG = TH.g.map(c => sh(c, [1, 0.8, 0.35][ti])), RD = TH.r.map(c => sh(c, [1, 0.85, 0.6][ti])), MT = sh(TH.mt, [1, 0.8, 0.35][ti]), RB = TH.rb;

  const mxp = (((700 + bg) % 1920) + 1920) % 1920 - 200;
  let dxm = mxp - W / 2;
  dxm = ((dxm % 1920) + 1920 + 960) % 1920 - 960;
  const ang = dxm / 1920 * 2 * Math.PI, cfg = [[8, 0.32, 0], [26, 0.34, 0], [20, 0.72, 0]][ti];
  G.SH = { dx: -Math.sin(ang) * cfg[0] * 2.2, dy: Math.cos(ang) * cfg[0] * 0.8, a: cfg[1] * (1 - 0.8 * s.wet), r: 1 + cfg[0] / 40, pa: cfg[2] * (1 - 0.8 * s.wet), pc: ti === 1 ? '255,190,120' : '170,190,255' };

  const cd = camMode === 1 ? -s.camR : s.camR, LG = [];
  const camHv = camMode === 4 ? 2400 : camH, zB = camMode === 4 ? 1500 : 800, hI = Math.floor(s.pos / segL);
  const off0 = s.pos % segL;
  const groundY = (HY[hI % N] || 0) + ((HY[(hI + 1) % N] || 0) - (HY[hI % N] || 0)) * (off0 / segL);
  const hAhead = HY[(hI + cd * 6 + N) % N] ?? groundY;
  const hBehind = HY[(hI - cd * 4 + N) % N] ?? groundY;
  const rawSlope = (hAhead - hBehind) / (10 * segL);
  G.pitch = (G.pitch || 0) + (Math.max(-0.35, Math.min(0.35, rawSlope)) - (G.pitch || 0)) * 0.15;
  const pitchPx = chase ? G.pitch * (G.pitch > 0 ? 10 : 52) : 0;
  const hy = HZ + pitchPx;

  const posicionSolY = T.body.y + pitchPx * 0.6;
  dibujarCieloDireccional(T, ti, hy, posicionSolY, dxm);
  if (T.stars) drawStars();
  x.fillStyle = T.body.c;
  x.beginPath();
  x.arc(W / 2 + dxm, posicionSolY, T.body.r, 0, 7);
  x.fill();
  dibujarPaisajeVariado(bg, hy, MT, ti, TH);
  x.fillStyle = GG[0];
  x.fillRect(0, hy, W, H - hy);

  if (camMode === 2) sideView(GG, RD, RB, T, TH, ti);
  else if (camMode === 3) topView(GG, RD, RB, T, TH, ti);
  else if (camMode === 5) freeView(GG, RD, RB, T, TH, ti);
  else {
    const bi = Math.floor(s.pos / segL), off = cd > 0 ? off0 : segL - off0;
    const carElev = s.fallT > 0 ? s.fallZ : groundY;
    const camY = camHv + carElev;

    let xa = 0, dx = cd > 0 ? -segs[bi % N] * (off / segL) : segs[bi % N] * (off / segL);
    const P = [];
    const drawN = TH.bridge ? 520 : DRAW;
    for (let n = 0; n < drawN; n++) {
      const sg = cd > 0 ? (bi + n) % N : (((bi - n) % N) + N) % N, z1 = n * segL - off + zB, z2 = z1 + segL;
      const s1 = camD / z1, s2 = camD / z2, cx = cd * s.px * roadW, e1 = cd > 0 ? HY[sg] : HY[(sg + 1) % N], e2 = cd > 0 ? HY[(sg + 1) % N] : HY[sg];
      P.push({
        i: cd > 0 ? bi + n : sg,
        x1: W / 2 + s1 * (xa - cx) * W / 2, y1: hy + s1 * (camY - e1) * (H - HZ) / 1.1, w1: s1 * roadW * W / 2, e1, s1,
        x2: W / 2 + s2 * (xa + dx - cx) * W / 2, y2: hy + s2 * (camY - e2) * (H - HZ) / 1.1, w2: s2 * roadW * W / 2, e2, s2
      });
      xa += dx;
      dx += cd * segs[sg];
    }
    const by = {}, ib = {}, tp = (s.lap - 1) * L + s.pos;
    for (const o of s.cars) {
      if (o.out) continue;
      const diff = cd * (o.t - tp);
      if (diff <= 0) continue;
      const dz = diff % L + off, n = Math.floor(dz / segL);
      if (n > 0 && n < drawN - 1) (by[n] = by[n] || []).push({ o, p: (dz % segL) / segL });
    }
    for (const it of s.items) {
      if (it.got) continue;
      const dz = (((it.z - s.pos) * cd) % L + L) % L + off, n = Math.floor(dz / segL);
      if (n > 0 && n < drawN - 1) (ib[n] = ib[n] || []).push({ it, p: (dz % segL) / segL });
    }
    if (s.sc > 0 && s.scA > 0.01 && cd > 0) {
      const dz = (((s.scT - tp) % L) + L) % L + off, n = Math.floor(dz / segL);
      if (n > 0 && n < drawN - 1) (by[n] = by[n] || []).push({ o: { x: s.scX, col: '#ff9d00', sc: 1, a: s.scA }, p: (dz % segL) / segL });
    }
  for (let n = drawN - 1; n >= 0; n--) {
      const p = P[n], alt = (Math.floor(p.i / 3) % 2);
      const segIdx = ((p.i % N) + N) % N;
      const bk1 = (BANK[segIdx] || 0) * 0.14;
      const bk2 = (BANK[(segIdx + 1) % N] || 0) * 0.14;
      const x1b = p.x1 + p.w1 * bk1;
      const x2b = p.x2 + p.w2 * bk2;

      let absDist = 9999;
      let onBridge = false;
      let onRamp = false;
      if (G.XO && TH.bridge) {
        const dHi = ((p.i - G.XO.hi) % N + N) % N;
        const distHi = dHi > N / 2 ? dHi - N : dHi;
        absDist = Math.abs(distHi);
        if (absDist <= 170 && p.e1 > 200) onBridge = true;
        else if (p.e1 > 40 || p.e2 > 40) onRamp = true;
      }

      const kk = (H - HZ) / 1.1;
      const yGround1 = hy + p.s1 * camY * kk;
      const yGround2 = hy + p.s2 * camY * kk;

      const roadVisible = p.y1 > p.y2;
      const isBridgeSideView = (onBridge || (onRamp && p.e2 >= p.e1 - 15)) && p.e1 > 200;
      if (!roadVisible && !isBridgeSideView) {
        if ((onBridge || onRamp) && yGround1 > yGround2) {
          x.fillStyle = sh(GG[alt ? 1 : 2], 0.8);
          x.fillRect(0, yGround2, W, yGround1 - yGround2 + 1);
        }
        continue;
      }

      if (!onBridge && !onRamp) {
        x.fillStyle = GG[alt ? 1 : 2];
        x.fillRect(0, p.y2, W, p.y1 - p.y2 + 1);
        if (TH.costa && !inTunnel(segIdx)) {
          const inicioArena1 = p.x1 + cd * p.w1 * 1.25;
          const inicioArena2 = p.x2 + cd * p.w2 * 1.25;
          const inicioMar1 = p.x1 + cd * p.w1 * 1.85;
          const inicioMar2 = p.x2 + cd * p.w2 * 1.85;
          const bordePantalla = cd > 0 ? W : 0;
          poly([[inicioArena1, p.y1], [inicioArena2, p.y2], [inicioMar2, p.y2], [inicioMar1, p.y1]], alt ? '#e2c888' : '#d6ba78');
          poly([[inicioMar1, p.y1], [inicioMar2, p.y2], [bordePantalla, p.y2], [bordePantalla, p.y1]], shd(alt ? '#1472b5' : '#1b86cf', [1, 0.72, 0.3][ti]));
          poly([
            [inicioMar1, p.y1],
            [inicioMar2, p.y2],
            [inicioMar2 + cd * p.w2 * 0.16, p.y2],
            [inicioMar1 + cd * p.w1 * 0.16, p.y1]
          ], 'rgba(235, 248, 255, 0.8)');
        }
        if (p.e1 > 300) {
          x.fillStyle = 'rgba(6,10,22,' + Math.min(0.55, p.e1 / 9000) + ')';
          x.fillRect(0, p.y2, W, p.y1 - p.y2 + 1);
        }
      } else {
        const topMin = Math.min(p.y1, p.y2);
        if (yGround1 > topMin) {
          const gy2 = Math.max(topMin, yGround2);
          const gh = Math.max(0, yGround1 - gy2 + 1);
          x.fillStyle = sh(GG[alt ? 1 : 2], onBridge ? 0.72 : 0.86);
          x.fillRect(0, gy2, W, gh);
          // Camino inferior visible debajo del puente cuando lo cruzamos por arriba
          if (onBridge && absDist <= 10 && gh > 0) {
            if (absDist >= 9) {
              x.fillStyle = alt ? RB[0] : RB[1];
              x.fillRect(0, gy2, W, gh);
            } else {
              x.fillStyle = RD[0];
              x.fillRect(0, gy2, W, gh);
              if (absDist <= 1) {
                x.fillStyle = 'rgba(235,235,235,0.65)';
                for (let lx = 0; lx < W; lx += 28) x.fillRect(lx, gy2, 14, gh);
              }
            }
          }
        }

        if (onRamp) {
          // Terraplén y muro de viaducto sólido en la subida/bajada hacia el puente
          if (yGround1 > p.y1 || yGround2 > p.y2) {
            const yg1 = Math.max(p.y1, yGround1);
            const yg2 = Math.max(p.y2, yGround2);
            poly([
              [p.x1 - p.w1 * 1.15, p.y1],
              [p.x2 - p.w2 * 1.15, p.y2],
              [p.x2 - p.w2 * 1.62, yg2],
              [p.x1 - p.w1 * 1.62, yg1]
            ], alt ? '#767c8a' : '#616774');
            poly([
              [p.x1 + p.w1 * 1.15, p.y1],
              [p.x2 + p.w2 * 1.15, p.y2],
              [p.x2 + p.w2 * 1.62, yg2],
              [p.x1 + p.w1 * 1.62, yg1]
            ], alt ? '#505662' : '#404550');
            if (yg1 > p.y1 || yg2 > p.y2) {
              poly([
                [p.x2 - p.w2 * 1.16, p.y2],
                [p.x2 + p.w2 * 1.16, p.y2],
                [p.x1 + p.w1 * 1.16, yg1],
                [p.x1 - p.w1 * 1.16, yg1]
              ], '#383d46');
            }
            if (p.i % 8 === 0) {
              const ribW = Math.max(1.5, p.w1 * 0.08);
              x.fillStyle = '#8e95a3';
              x.fillRect(p.x1 - p.w1 * 1.24 - ribW / 2, p.y1, ribW, yg1 - p.y1);
              x.fillStyle = '#606674';
              x.fillRect(p.x1 + p.w1 * 1.24 - ribW / 2, p.y1, ribW, yg1 - p.y1);
            }
          }
          const deckThick1 = p.s1 * 210 * kk, deckThick2 = p.s2 * 210 * kk;
          poly([
            [p.x1 - p.w1 * 1.18, p.y1],
            [p.x2 - p.w2 * 1.18, p.y2],
            [p.x2 + p.w2 * 1.18, p.y2 + deckThick2],
            [p.x1 + p.w1 * 1.18, p.y1 + deckThick1]
          ], '#484e5a');
          poly([
            [p.x1 - p.w1 * 1.18, p.y1 + deckThick1],
            [p.x2 - p.w2 * 1.18, p.y2 + deckThick2],
            [p.x2 + p.w2 * 1.18, p.y2 + deckThick2],
            [p.x1 + p.w1 * 1.18, p.y1 + deckThick1]
          ], '#3a3f4a');
        } else {
          // Puente elevado abierto: sombra, pilares con zapata y viga cajón
          quad(p.x1 + p.w1 * 0.45, yGround1, p.w1 * 1.25, p.x2 + p.w2 * 0.45, yGround2, p.w2 * 1.25, 'rgba(0,0,0,0.34)');
          if (p.i % 16 === 0 && yGround1 > p.y1) {
            for (const sd of [-0.95, 0.95]) {
              const pw = Math.max(2, p.w1 * 0.14);
              x.fillStyle = '#5a5e68';
              x.fillRect(p.x1 + sd * p.w1 - pw / 2, p.y1, pw, yGround1 - p.y1);
              x.fillStyle = '#7b8290';
              x.fillRect(p.x1 + sd * p.w1 - pw * 0.72, yGround1 - Math.max(2, pw * 0.4), pw * 1.44, Math.max(2, pw * 0.4));
            }
          }
          const deckThick1 = p.s1 * 320 * kk, deckThick2 = p.s2 * 320 * kk;
          poly([
            [p.x1 - p.w1 * 1.19, p.y1],
            [p.x2 - p.w2 * 1.19, p.y2],
            [p.x2 + p.w2 * 1.19, p.y2],
            [p.x1 + p.w1 * 1.19, p.y1]
          ], '#383c46');
          poly([
            [p.x1 - p.w1 * 1.19, p.y1],
            [p.x2 - p.w2 * 1.19, p.y2],
            [p.x2 - p.w2 * 1.19, p.y2 + deckThick2],
            [p.x1 - p.w1 * 1.19, p.y1 + deckThick1]
          ], '#4b515e');
          poly([
            [p.x1 + p.w1 * 1.19, p.y1],
            [p.x2 + p.w2 * 1.19, p.y2],
            [p.x2 + p.w2 * 1.19, p.y2 + deckThick2],
            [p.x1 + p.w1 * 1.19, p.y1 + deckThick1]
          ], '#2b2f38');
          poly([
            [p.x1 - p.w1 * 1.19, p.y1 + deckThick1 * 0.35],
            [p.x2 - p.w2 * 1.19, p.y2 + deckThick2 * 0.35],
            [p.x2 + p.w2 * 1.19, p.y2 + deckThick2],
            [p.x1 + p.w1 * 1.19, p.y1 + deckThick1]
          ], '#383c46');
          quad(p.x1, p.y1 + deckThick1 * 0.25, p.w1 * 1.2, p.x2, p.y2 + deckThick2 * 0.25, p.w2 * 1.2, '#b8beca');
        }
      }

if (roadVisible) {
        const zr = ((p.i - PIT_IN) % N + N) % N;
        if (zr < 110 || (zr > PIT_LEN - 35 && zr < PIT_LEN)) {
          quad(x1b - cd * p.w1 * 1.075, p.y1, p.w1 * 0.075, x2b - cd * p.w2 * 1.075, p.y2, p.w2 * 0.075, alt ? RB[0] : RB[1]);
        } else {
          quad(x1b, p.y1, p.w1 * 1.15, x2b, p.y2, p.w2 * 1.15, alt ? RB[0] : RB[1]);
        }
        quad(x1b, p.y1, p.w1, x2b, p.y2, p.w2, RD[alt ? 0 : 1]);

        // Flechas/galones luminosos de subida en la rampa hacia el puente
        if (onRamp && p.e2 > p.e1 + 6 && p.i % 10 === 0) {
          quad(x1b, p.y1, p.w1 * 0.24, x2b, p.y2, p.w2 * 0.04, 'rgba(255,212,0,0.48)');
        }
      }

      // Barandas de la rampa (sólidas) y del puente (rompibles)
      if ((onBridge || (onRamp && p.e1 > 100)) && p.w1 > 0.8) {
        const railH1 = p.s1 * (onBridge ? 520 : 380) * kk;
        const railH2 = p.s2 * (onBridge ? 520 : 380) * kk;
        const segDamage = onBridge && s.brokenRails ? (s.brokenRails[segIdx] || {}) : {};
        const railCol = alt ? '#e8a200' : '#f4f4f6';

        if (!segDamage.left) {
          quad(p.x1 - p.w1 * 1.17, p.y1, p.w1 * 0.035, p.x2 - p.w2 * 1.17, p.y2, p.w2 * 0.035, '#8c929e');
          quad(p.x1 - p.w1 * 1.17, p.y1 - railH1, p.w1 * 0.045, p.x2 - p.w2 * 1.17, p.y2 - railH2, p.w2 * 0.045, railCol);
        }
        if (!segDamage.right) {
          quad(p.x1 + p.w1 * 1.17, p.y1, p.w1 * 0.035, p.x2 + p.w2 * 1.17, p.y2, p.w2 * 0.035, '#8c929e');
          quad(p.x1 + p.w1 * 1.17, p.y1 - railH1, p.w1 * 0.045, p.x2 + p.w2 * 1.17, p.y2 - railH2, p.w2 * 0.045, railCol);
        }
      }

      // Pórticos y torre principal del puente (visibles desde abajo de la rampa)
      if (onBridge && (absDist === 155 || absDist === 0)) {
        const isMain = absDist === 0;
        const tH = p.s1 * (isMain ? 5600 : 3200) * kk;
        const colW = Math.max(2, p.w1 * (isMain ? 0.16 : 0.11));
        const txL = p.x1 - p.w1 * 1.24;
        const txR = p.x1 + p.w1 * 1.24;
        const colTop = p.y1 - tH;
        const beamY = p.y1 - tH * 0.88;
        const beamH = Math.max(2, colW * 0.85);

        x.fillStyle = isMain ? '#d44028' : '#e8a200';
        x.fillRect(txL - colW / 2, colTop, colW, tH);
        x.fillRect(txR - colW / 2, colTop, colW, tH);
        x.fillStyle = '#f2f4f8';
        x.fillRect(txL - colW / 2, beamY, txR - txL + colW, beamH);

        if (isMain) {
          x.strokeStyle = 'rgba(235,240,250,0.82)';
          x.lineWidth = Math.max(1, p.w1 * 0.025);
          x.beginPath();
          for (const kCab of [0.35, 0.7]) {
            x.moveTo(txL, colTop + beamH);
            x.lineTo(txL + p.w1 * kCab * 0.5, p.y1 - p.s1 * 520 * kk);
            x.moveTo(txR, colTop + beamH);
            x.lineTo(txR - p.w1 * kCab * 0.5, p.y1 - p.s1 * 520 * kk);
          }
          x.stroke();
        }
      }

      if (G.XO && TH.bridge) {
        const dl = ((p.i - G.XO.lo) % N + N) % N, d2 = dl > N / 2 ? dl - N : dl;
        if (Math.abs(d2) <= 12) {
          const B = TH.bridge;
          const ya1 = hy + p.s1 * (camY - (p.e1 + B)) * kk;
          const ya2 = hy + p.s2 * (camY - (p.e2 + B)) * kk;
          const deckTop = Math.min(ya1, ya2), deckH = Math.max(3, Math.abs(ya2 - ya1) + 3);
          if (roadVisible && Math.abs(d2) <= 8) {
            quad(p.x1, p.y1, p.w1 * 1.15, p.x2, p.y2, p.w2 * 1.15, 'rgba(0,0,0,0.34)');
          }
          x.fillStyle = '#3c3c46';
          x.fillRect(0, deckTop, W, deckH);
          x.fillStyle = '#e8a200';
          x.fillRect(0, deckTop - Math.max(2, p.s1 * 220 * kk), W, Math.max(2, p.s1 * 220 * kk));
          x.fillStyle = '#b4b8c4';
          x.fillRect(0, deckTop + deckH, W, Math.max(1.5, p.s1 * 110 * kk));
          if (Math.abs(d2) === 10 || d2 === 0) {
            for (const sd of [-1.45, 1.45]) {
              x.fillStyle = '#6a6a74';
              x.fillRect(p.x1 + sd * p.w1 - p.w1 * 0.09, deckTop + deckH, p.w1 * 0.18, Math.max(0, p.y1 - (deckTop + deckH)));
            }
          }
          if (d2 === 0) {
            const pH = Math.max(6, p.s1 * 4800 * kk);
            const pw = Math.max(2, p.w1 * 0.15);
            x.fillStyle = '#d44028';
            x.fillRect(p.x1 - p.w1 * 1.2 - pw / 2, deckTop - pH, pw, pH);
            x.fillRect(p.x1 + p.w1 * 1.2 - pw / 2, deckTop - pH, pw, pH);
          }
        }
      }

      if (!roadVisible) continue;

      // Túnel en vista principal (paredes, techo, luces LED y portales)
      if (TH.tunnel) {
        const segIdx = ((p.i % N) + N) % N;
        const [tunnelStart, tunnelEnd] = TH.tunnel;
        if (segIdx >= tunnelStart && segIdx <= tunnelEnd) {
          const isPortal = segIdx === tunnelStart || segIdx === tunnelEnd;
          const roofH1 = p.s1 * 2150 * kk;
          const roofH2 = p.s2 * 2150 * kk;
          const wallCol = isPortal ? '#9aa3b2' : (alt ? '#222630' : '#2c313d');
          const roofCol = isPortal ? '#7b8494' : (alt ? '#12151c' : '#181c26');

          quad(p.x1 - p.w1 * 1.24, p.y1 - roofH1 * 0.5, p.w1 * 0.14, p.x2 - p.w2 * 1.24, p.y2 - roofH2 * 0.5, p.w2 * 0.14, wallCol);
          quad(p.x1 + p.w1 * 1.24, p.y1 - roofH1 * 0.5, p.w1 * 0.14, p.x2 + p.w2 * 1.24, p.y2 - roofH2 * 0.5, p.w2 * 0.14, wallCol);
          quad(p.x1, p.y1 - roofH1, p.w1 * 1.38, p.x2, p.y2 - roofH2, p.w2 * 1.38, roofCol);

          if (isPortal) {
            quad(p.x1, p.y1 - roofH1 * 1.08, p.w1 * 1.44, p.x2, p.y2 - roofH2 * 1.08, p.w2 * 1.44, '#aeb7c4');
            quad(p.x1, p.y1 - roofH1 * 0.94, p.w1 * 0.72, p.x2, p.y2 - roofH2 * 0.94, p.w2 * 0.72, '#00e5ff');
          } else if (segIdx % 7 === 0) {
            quad(p.x1, p.y1 - roofH1 * 0.96, p.w1 * 0.44, p.x2, p.y2 - roofH2 * 0.96, p.w2 * 0.44, '#b8f8ff');
            quad(p.x1 - p.w1 * 1.15, p.y1 - roofH1 * 0.42, p.w1 * 0.04, p.x2 - p.w2 * 1.15, p.y2 - roofH2 * 0.42, p.w2 * 0.04, '#ffaa00');
            quad(p.x1 + p.w1 * 1.15, p.y1 - roofH1 * 0.42, p.w1 * 0.04, p.x2 + p.w2 * 1.15, p.y2 - roofH2 * 0.42, p.w2 * 0.04, '#ffaa00');
          }
        }
      }

      if (s.wet > 0.05) {
        quad(p.x1, p.y1, p.w1 * 0.98, p.x2, p.y2, p.w2 * 0.98, rgbaH(T.sky[1], 0.1 * s.wet));
        if (p.i % 11 < 3) {
          const po = (((p.i / 11) | 0) % 2 ? 0.28 : -0.28);
          quad(p.x1 + p.w1 * po, p.y1, p.w1 * 0.3, p.x2 + p.w2 * po, p.y2, p.w2 * 0.3, rgbaH(T.sky[1], 0.32 * s.wet));
        }
      }
      const z = ((p.i - PIT_IN) % N + N) % N;
      if (z < PIT_LEN) {
        const rr1 = Math.min(1, z / 110, (PIT_LEN - z) / 30), rr2 = Math.min(1, (z + 1) / 110, (PIT_LEN - z - 1) / 30), a1 = 1 + 0.18 * rr1, a2 = 1 + 0.18 * rr2, o1 = a1 + 0.85 * rr1, o2 = a2 + 0.85 * rr2;
        quad(p.x1 + cd * p.w1 * (a1 + o1) / 2, p.y1, p.w1 * (o1 - a1) / 2, p.x2 + cd * p.w2 * (a2 + o2) / 2, p.y2, p.w2 * (o2 - a2) / 2, '#3a3a40');
        if (rr1 > 0.9) quad(p.x1 + cd * p.w1 * (a1 + 0.03), p.y1, p.w1 * 0.03, p.x2 + cd * p.w2 * (a2 + 0.03), p.y2, p.w2 * 0.03, '#fff');
        if (z >= 136 && z <= 142 && z % 2 == 0) quad(p.x1 + cd * p.w1 * (a1 + o1) / 2, p.y1, p.w1 * (o1 - a1) / 2, p.x2 + cd * p.w2 * (a2 + o2) / 2, p.y2, p.w2 * (o2 - a2) / 2, '#ffd400');
        if (z >= 95 && z <= 175) quad(p.x1 + cd * p.w1 * 2.5, p.y1, p.w1 * 0.3, p.x2 + cd * p.w2 * 2.5, p.y2, p.w2 * 0.3, ['#c33', '#36c', '#3a3', '#e90'][Math.floor(z / 6) % 4]);
      } else {
        for (const sal of SALIDAS_BOXES) {
          const offSal = (p.i - sal.inicio + N) % N;
          if (offSal < sal.largo) {
            const rampSal1 = Math.min(1, offSal / 14);
            const rampSal2 = Math.min(1, (offSal + 1) / 14);
            const bordeIn1 = 1 + 0.06 * rampSal1, bordeIn2 = 1 + 0.06 * rampSal2;
            const bordeOut1 = bordeIn1 + 0.95 * rampSal1, bordeOut2 = bordeIn2 + 0.95 * rampSal2;
            quad(p.x1 + cd * p.w1 * (bordeIn1 + bordeOut1) / 2, p.y1, p.w1 * (bordeOut1 - bordeIn1) / 2, p.x2 + cd * p.w2 * (bordeIn2 + bordeOut2) / 2, p.y2, p.w2 * (bordeOut2 - bordeIn2) / 2, '#3a3a40');
            if (offSal % 3 === 0) {
              quad(p.x1 + cd * p.w1 * (bordeIn1 + 0.04), p.y1, p.w1 * 0.03, p.x2 + cd * p.w2 * (bordeIn2 + 0.04), p.y2, p.w2 * 0.03, '#ffd400');
            }
            if (offSal === 4 && p.w1 > 5) {
              const bxSign = p.x1 + cd * p.w1 * 1.5;
              x.fillStyle = '#ff9a1f';
              x.fillRect(bxSign - p.w1 * 0.16, p.y1 - p.w1 * 0.32, p.w1 * 0.32, p.w1 * 0.16);
              x.fillStyle = '#111';
              x.fillRect(bxSign - p.w1 * 0.02, p.y1 - p.w1 * 0.16, p.w1 * 0.04, p.w1 * 0.16);
            }
            break;
          }
        }
      }
      if (alt) {
        for (const lx of [-0.33, 0.33]) quad(x1b + p.w1 * lx, p.y1, p.w1 * 0.025, x2b + p.w2 * lx, p.y2, p.w2 * 0.025, '#ddd');
      }
      if (p.i % N < 3) {
        for (let j = 0; j < 8; j++) {
          const o = (j + 0.5) / 4 - 1;
          quad(x1b + p.w1 * o, p.y1, p.w1 / 8, x2b + p.w2 * o, p.y2, p.w2 / 8, (j + p.i) % 2 ? '#111' : '#fff');
        }
      }
      const dl = DEC[p.i % N];
      if (dl) {
        for (const d of dl) {
          const u = p.w1 * 0.15;
          if (u < 1.1) continue;
          const dcx = p.x1 + p.w1 * d.x * cd;
          if (dcx < -60 || dcx > W + 60) continue;
          drawDec(d, dcx, p.y1, u, TH.sc, ti);
        }
      }
      if (ti === 2 && p.i % 4 === 0) LG.push(p.x1 - p.w1 * 1.22, p.y1, Math.max(0.8, p.w1 * 0.016), p.x1 + p.w1 * 1.22, Math.min(1, p.w1 / 70));
      if (by[n]) {
        for (const { o, p: pc } of by[n]) {
          const cx = (x1b + (x2b - x1b) * pc) + (p.w1 + (p.w2 - p.w1) * pc) * o.x * cd, cy = p.y1 + (p.y2 - p.y1) * pc, w = (p.w1 + (p.w2 - p.w1) * pc) * 0.32;
          if (o.sc) {
            x.globalAlpha = o.a;
            carSC(cx, cy, w * 1.12);
            x.globalAlpha = 1;
          } else {
            carSpr(cx, cy, w, o.col);
            dibujarBarraVidaRival(cx, cy - w * 0.55, w * 0.8, o.hp ?? VIDA_MAXIMA_RIVAL);
          }
        }
      }
      if (ib[n]) {
        for (const { it, p: pc } of ib[n]) {
          const cx = (x1b + (x2b - x1b) * pc) + (p.w1 + (p.w2 - p.w1) * pc) * it.x * cd, cy = p.y1 + (p.y2 - p.y1) * pc, r = (p.w1 + (p.w2 - p.w1) * pc) * 0.06, yy = cy - r * 1.1;
          groundShadow(cx, cy, r * 1.2, r * 0.38);
          if (it.t === 0) {
            x.fillStyle = '#ffd400';
            x.beginPath();
            x.arc(cx, yy, r, 0, 7);
            x.fill();
            x.fillStyle = '#b8860b';
            x.beginPath();
            x.arc(cx, yy, r * 0.55, 0, 7);
            x.fill();
          } else if (it.t === 1) {
            x.fillStyle = '#3ddc5a';
            x.fillRect(cx - r, yy - r, 2 * r, 2 * r);
            x.fillStyle = '#fff';
            x.fillRect(cx - r * 0.15, yy - r * 0.7, r * 0.3, r * 1.4);
            x.fillRect(cx - r * 0.7, yy - r * 0.15, r * 1.4, r * 0.3);
          } else {
            x.fillStyle = '#2fd0ff';
            x.beginPath();
            x.arc(cx, yy, r, 0, 7);
            x.fill();
            x.fillStyle = '#fff';
            x.beginPath();
            x.moveTo(cx + r * 0.2, yy - r * 0.8);
            x.lineTo(cx - r * 0.5, yy + r * 0.1);
            x.lineTo(cx, yy + r * 0.1);
            x.lineTo(cx - r * 0.2, yy + r * 0.8);
            x.lineTo(cx + r * 0.5, yy - r * 0.1);
            x.lineTo(cx, yy - r * 0.1);
            x.fill();
          }
        }
      }
    }
  }

  if (camMode !== 3) {
    const sc1 = T.sky[1], fr = parseInt(sc1.substr(1, 2), 16), fg2 = parseInt(sc1.substr(3, 2), 16), fb = parseInt(sc1.substr(5, 2), 16);
    const fogH = 28 + 60 * s.wet;
    const fgr = x.createLinearGradient(0, hy, 0, hy + fogH);
    fgr.addColorStop(0, 'rgba(' + fr + ',' + fg2 + ',' + fb + ',' + (0.22 + 0.55 * s.wet).toFixed(2) + ')');
    fgr.addColorStop(1, 'rgba(' + fr + ',' + fg2 + ',' + fb + ',0)');
    x.fillStyle = fgr;
    x.fillRect(0, hy, W, fogH);
  }

  const playerInTunnel = inTunnel(Math.floor(s.pos / segL));

  if (T.tint) {
    x.fillStyle = T.tint;
    x.fillRect(0, camMode === 3 ? 0 : hy, W, camMode === 3 ? H : H - hy);
  }

  if (playerInTunnel && camMode !== 3) {
    x.fillStyle = 'rgba(4, 10, 24, 0.48)';
    x.fillRect(0, 0, W, H);
  }

  if (LG.length) {
    x.save();
    x.globalCompositeOperation = 'lighter';
    const al = 0.2 + 0.2 * s.wet;
    for (let i = 0; i < LG.length; i += 5) {
      const ly = LG[i + 1], r = LG[i + 2], fa = al * LG[i + 4];
      for (const cx of [LG[i], LG[i + 3]]) {
        x.fillStyle = 'rgba(255,240,200,' + (fa * 0.35) + ')';
        x.beginPath();
        x.arc(cx, ly - r, r * 3, 0, 7);
        x.fill();
        x.fillStyle = 'rgba(255,246,220,' + fa + ')';
        x.beginPath();
        x.arc(cx, ly - r, r, 0, 7);
        x.fill();
        if (s.wet > 0.2) {
          x.fillStyle = 'rgba(255,240,200,' + (fa * 0.3) + ')';
          x.fillRect(cx - r * 0.45, ly, r * 0.9, r * 6 * s.wet);
        }
      }
    }
    x.restore();
  }

  if (((T.lights && G.lightsOn) || playerInTunnel) && (camMode === 0 || camMode === 4)) {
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
  if (s.wet > 0.02) {
    const w = s.wet, tm = performance.now() / 1000, sf = Math.min(1, Math.abs(s.v) / MAX), wind = 0.2 + s.rot * 0.9;
    x.fillStyle = 'rgba(50,60,80,' + (0.3 * w) + ')';
    x.fillRect(0, 0, W, H);
    x.lineCap = 'round';
    for (let L2 = 0; L2 < 3; L2++) {
      const n = Math.round(38 * w * (1 + L2 * 0.35)), v0 = 480 + L2 * 320, len = 6 + L2 * 7;
      x.strokeStyle = 'rgba(205,225,255,' + ((0.2 + 0.16 * L2) * w) + ')';
      x.lineWidth = 0.6 + L2 * 0.5;
      x.beginPath();
      for (let i = 0; i < n; i++) {
        const rx = ((i * 97.3 + L2 * 53 + tm * wind * 60 * (1 + L2)) % (W + 40) + W + 40) % (W + 40) - 20, ry = ((i * 37.7 + L2 * 19 + tm * v0) % (H + 30)) - 15;
        x.moveTo(rx, ry);
        x.lineTo(rx - wind * len, ry + len);
      }
      x.stroke();
    }
    if (sf > 0.35) {
      x.strokeStyle = 'rgba(215,232,255,' + (0.22 * w * sf) + ')';
      x.lineWidth = 1;
      x.beginPath();
      for (let i = 0; i < 26; i++) {
        const ang = Math.PI * (0.08 + 0.84 * ((i * 0.618) % 1)), t0 = (tm * (1 + sf) + i * 0.37) % 1, d = 24 + t0 * t0 * 360, ln = 5 + t0 * 34 * sf, cx0 = W / 2 + Math.cos(ang) * d * 1.5, cy0 = HZ + 8 + Math.sin(ang) * d;
        x.moveTo(cx0, cy0);
        x.lineTo(cx0 + Math.cos(ang) * ln * 1.5, cy0 + Math.sin(ang) * ln);
      }
      x.stroke();
    }
    x.lineCap = 'butt';
    if (s.fl > 0) {
      x.fillStyle = 'rgba(230,240,255,' + (0.5 * s.fl) + ')';
      x.fillRect(0, 0, W, H);
    }
  }
  if (Math.abs(s.v) > MAX * 0.7 && chase) {
    const a = Math.min(0.35, (Math.abs(s.v) / MAX - 0.7) * 1.1 + (s.tb ? 0.12 : 0));
    x.strokeStyle = 'rgba(255,255,255,' + a + ')';
    x.lineWidth = 1;
    x.beginPath();
    for (let i = 0; i < 16; i++) {
      const sd = i % 2 ? 1 : -1, t0 = ((performance.now() / 170 + i * 0.37) % 1), yy = HZ + 14 + t0 * t0 * 175, xx = W / 2 + sd * (45 + t0 * t0 * 240 + (i * 13 % 60));
      x.moveTo(xx, yy);
      x.lineTo(xx + sd * 16 * t0, yy + 26 * t0);
    }
    x.stroke();
  }
  s.sprk.forEach(p => {
    if (p.c === 2) {
      x.fillStyle = 'rgba(210,228,255,' + (0.5 * p.t) + ')';
      x.beginPath();
      x.arc(p.x, p.y, 1.2 + (0.7 - p.t) * 2, 0, 7);
      x.fill();
    } else if (p.c === 3) {
      x.fillStyle = 'rgba(235,235,235,' + (0.3 * p.t) + ')';
      x.beginPath();
      x.arc(p.x, p.y, 3 + (1 - p.t) * 7, 0, 7);
      x.fill();
    } else if (p.c === 4) {
      x.fillStyle = 'rgba(130,210,255,' + Math.min(0.85, 0.9 * p.t) + ')';
      x.beginPath();
      x.arc(p.x, p.y, 2.2 + (0.9 - p.t) * 4, 0, 7);
      x.fill();
    } else if (p.c) {
      x.fillStyle = 'rgba(160,130,90,' + (0.55 * p.t) + ')';
      x.beginPath();
      x.arc(p.x, p.y, 3 + (0.9 - p.t) * 5, 0, 7);
      x.fill();
    } else {
      x.fillStyle = 'rgba(255,' + (150 + p.t * 150 | 0) + ',40,' + Math.min(1, p.t * 2) + ')';
      x.fillRect(p.x, p.y, 2, 2);
    }
  });
  const tilt = ((k.arrowright || k.d || k.tr) ? 1 : 0) - ((k.arrowleft || k.a || k.tl) ? 1 : 0);

  if (chase && (s.hit <= 0 || s.spinT > 0 || ((s.hit * 12 | 0) % 2))) {
    const hrv = wrapA(s.hd - (s.camR < 0 ? Math.PI : 0));
    const yaw = s.rot * 2.2 + s.spA + (camMode === 1 ? wrapA(hrv + Math.PI) : hrv) + (s.ov > 3.4 && !(s.spinT > 0) ? Math.sin(performance.now() / 40) * 0.07 : 0);
    const pitchTilt = (G.pitch || 0) * 0.45;
    if (camMode === 4) {
      G.CARD = 0.44 - pitchTilt;
      x.save();
      x.translate(W / 2 + tilt * 5, H - 56 - pitchTilt * 14);
      x.scale(0.45, 0.45);
      car3d(0, 0, yaw, s.drs);
      x.restore();
      G.CARD = 0.32;
    } else {
      G.CARD = 0.32 - pitchTilt;
      car3d(W / 2 + tilt * 5, H - 31 - pitchTilt * 14 + (s.v > 0 ? Math.sin(s.pos / 40) * 1.5 : 0), yaw, s.drs);
      G.CARD = 0.32;
    }
  }
  if (s.hp < maxHp() * 0.35) {
    for (let i = 0; i < 4; i++) {
      const ph = (performance.now() / 400 + i * 0.25) % 1;
      x.fillStyle = 'rgba(120,120,120,' + (0.5 * (1 - ph)) + ')';
      x.beginPath();
      x.arc(W / 2 + (i - 1.5) * 10 + Math.sin(ph * 6 + i) * 4, H - 45 - ph * 40, 5 + ph * 7, 0, 7);
      x.fill();
    }
  }
  if (s.flipT > 0 && chase) {
    const fa = Math.sin(Math.PI * (1 - s.flipT / 0.5)) * 0.85;
    x.fillStyle = 'rgba(0,0,0,' + fa + ')';
    x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(255,255,255,' + (fa * 0.35) + ')';
    x.lineWidth = 1;
    x.beginPath();
    for (let i = 0; i < 14; i++) {
      const yy = (i * 43 + performance.now() / 3) % H;
      x.moveTo(0, yy);
      x.lineTo(W, yy);
    }
    x.stroke();
  }

  // HUD Superior
  x.fillStyle = 'rgba(0,0,0,.6)';
  x.fillRect(0, 0, W, 20);
  x.fillStyle = '#fff';
  x.font = 'bold 12px "Courier New"';
  x.fillText(s.q ? 'CLASIFICACIÓN' : 'POS ' + s.place + '/' + (s.cars.length + 1), 6, 14);
  
  if (!s.q) x.fillText('VUELTA ' + s.lap + '/' + LAPS, 80, 14);
  x.fillText(fmt(s.lapT), 170, 14);
  x.fillStyle = '#ffd400';
  x.fillText('MEJOR ' + fmt(G.best), 240, 14);
  if (s.laps.length) {
    x.fillStyle = 'rgba(0,0,0,.45)';
    x.fillRect(4, 24, 92, 6 + s.laps.length * 12);
    x.font = '10px "Courier New"';
    s.laps.forEach((t, i) => {
      x.fillStyle = t === G.best ? '#ffd400' : '#fff';
      x.fillText('V' + (i + 1) + ' ' + fmt(t), 8, 36 + i * 12);
    });
  }

  // HUD Inferior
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
  x.fillStyle = s.wear < 0.6 ? '#3ddc5a' : s.wear < 0.85 ? '#ffd400' : '#ff3b30';
  x.fillRect(27, H - 47, 62 * (1 - s.wear), 6);
  x.fillStyle = '#fff';
  x.font = '10px "Courier New"';
  x.fillText(tire.n, 26, H - 51);
  const wr = s.wr || 0, lv = wr < 0.7 ? 'BAJO' : wr < 1.5 ? 'MEDIO' : 'ALTO';
  x.fillStyle = wr < 0.7 ? '#3ddc5a' : wr < 1.5 ? '#ffd400' : '#ff3b30';
  x.font = '9px "Courier New"';
  x.fillText('Desgaste ' + lv, 26, H - 36);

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
  const lo = tire.tw[0], hi = tire.tw[1], X = 100, Wd = 104, mn = 40, mx = 140, pp = v => X + Wd * Math.max(0, Math.min(1, (v - mn) / (mx - mn)));
  x.fillStyle = '#000';
  x.fillRect(X - 1, H - 49, Wd + 2, 10);
  x.fillStyle = '#1f6f3a';
  x.fillRect(pp(lo), H - 48, pp(hi) - pp(lo), 8);
  const T2 = s.tmp, ok = T2 >= lo && T2 <= hi;
  x.fillStyle = T2 < lo ? '#4ab3ff' : ok ? '#fff' : '#ff3b30';
  x.fillRect(pp(T2) - 1.5, H - 51, 3, 14);
  x.fillStyle = '#fff';
  x.font = '10px "Courier New"';
  x.fillText('TEMP ' + Math.round(T2) + '°' + (ok ? ' OK' : T2 < lo ? ' FRÍO' : ' CALIENTE'), X, H - 54);

  const mh = maxHp(), f = Math.max(0, s.hp / mh);
  x.fillStyle = '#000';
  x.fillRect(W - 112, H - 20, 104, 10);
  x.fillStyle = f > 0.6 ? '#3ddc5a' : f > 0.3 ? '#ffd400' : '#ff3b30';
  x.fillRect(W - 111, H - 19, 102 * f, 8);
  x.fillStyle = '#fff';
  x.font = '10px "Courier New"';
  x.fillText('VIDA ' + Math.ceil(s.hp), W - 112, H - 24);
  if (ti === 2) {
    x.fillStyle = '#cfe';
    x.font = '9px "Courier New"';
    x.fillText('LUCES (L): ' + (G.lightsOn ? 'ON' : 'OFF'), W - 112, H - 58);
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
  if (Math.cos(s.hd) < -0.3 && Math.abs(s.v) > 1500 && (performance.now() / 250 | 0) % 2) {
    x.fillStyle = '#ff3b30';
    x.font = 'bold 13px "Courier New"';
    x.textAlign = 'center';
    x.fillText('¡SENTIDO CONTRARIO!', W / 2, H - 120);
    x.textAlign = 'left';
  }
  if (Math.abs(s.sv) > 0.15) {
    x.fillStyle = '#ff6b5a';
    x.font = 'bold 13px "Courier New"';
    x.fillText('¡DESLIZANDO!', W / 2 - 46, H - 76);
  }
  if (s.pop.t > 0) {
    x.textAlign = 'center';
    x.fillStyle = s.pop.c;
    x.font = 'bold 14px "Courier New"';
    x.fillText(s.pop.txt, W / 2, H - 90 - (1.2 - s.pop.t) * 14);
    x.textAlign = 'left';
  }
  if (s.ban.t > 0) {
    x.fillStyle = 'rgba(0,0,0,.7)';
    x.fillRect(W / 2 - 140, 26, 280, s.ban.sub ? 34 : 22);
    x.textAlign = 'center';
    x.fillStyle = s.ban.c;
    x.font = 'bold 14px "Courier New"';
    x.fillText(s.ban.txt, W / 2, 42);
    if (s.ban.sub) {
      x.font = '10px "Courier New"';
      x.fillStyle = '#fff';
      x.fillText(s.ban.sub, W / 2, 54);
    }
    x.textAlign = 'left';
  }
  if (s.sc > 0 && s.ban.t <= 0) {
    x.fillStyle = '#ffd400';
    x.fillRect(W / 2 - 58, 22, 116, 15);
    x.fillStyle = '#000';
    x.font = 'bold 11px "Courier New"';
    x.textAlign = 'center';
    x.fillText('SC · ' + Math.ceil(s.sc) + 's', W / 2, 33);
    x.textAlign = 'left';
  }
  if (s.rain) {
    x.fillStyle = '#7fc0ff';
    x.font = 'bold 12px "Courier New"';
    x.fillText('LLUVIA', 350, 14);
  }
  if (s.wear > 0.75 && !s.inPit && (performance.now() / 300 | 0) % 2) {
    x.fillStyle = '#ffd400';
    x.font = 'bold 13px "Courier New"';
    x.fillText('NEUMÁTICOS GASTADOS · BOXES ->', 100, H - 64);
  }
  if (s.inPit) {
    x.fillStyle = '#3ddc5a';
    x.font = 'bold 14px "Courier New"';
    x.fillText('EN BOXES (60 km/h)', 140, 44);
  }
  if (s.pitT > 0) {
    x.fillStyle = 'rgba(0,0,0,.75)';
    x.fillRect(W / 2 - 125, H / 2 - 52, 250, 104);
    x.strokeStyle = '#ffd400';
    x.lineWidth = 2;
    x.strokeRect(W / 2 - 125, H / 2 - 52, 250, 104);
    x.textAlign = 'center';
    x.fillStyle = '#ffd400';
    x.font = 'bold 15px "Courier New"';
    x.fillText('CAMBIANDO NEUMÁTICOS...', W / 2, H / 2 - 30);
    x.font = '12px "Courier New"';
    x.fillStyle = '#fff';
    x.fillText(s.pitT.toFixed(1) + ' s', W / 2, H / 2 - 12);
    const bx = W / 2 - 90, bw = 180, by2 = H / 2 + 2;
    x.fillStyle = '#333';
    x.fillRect(bx, by2, bw, 14);
    x.fillStyle = '#3ddc5a';
    x.fillRect(bx + bw * 0.38, by2, bw * 0.24, 14);
    const tri = Math.abs((((s.pm || 0) % 2) + 2) % 2 - 1);
    x.fillStyle = s.pitJudged ? '#fff' : '#ffd400';
    x.fillRect(bx + bw * tri - 2, by2 - 3, 4, 20);
    x.font = '10px "Courier New"';
    x.fillStyle = '#ccc';
    x.fillText(s.pitJudged ? 'listo' : 'Espacio o toca en la zona verde', W / 2, H / 2 + 34);
    x.textAlign = 'left';
  }
  if (s.flash > 0) {
    x.fillStyle = '#ffd400';
    x.font = 'bold 16px "Courier New"';
    x.fillText('¡NUEVO RÉCORD!', W / 2 - 70, 56);
  }
  if (!G.menu && !G.shop && !G.stand && !G.qScreen && !G.qAsk && !s.over) {
    drawMap();
    if (!s.q) drawTower();
  }
  if (s.rad.t > 0 && !G.menu && !G.shop && !G.stand && !G.qScreen && !G.qAsk && !s.over) {
    const X0 = 6, Y0 = 24 + (s.laps.length ? 10 + s.laps.length * 12 : 0), bW = 244;
    x.fillStyle = 'rgba(0,0,0,.7)';
    x.fillRect(X0, Y0, bW, 28);
    x.fillStyle = '#3ddc5a';
    x.fillRect(X0, Y0, 3, 28);
    x.font = 'bold 9px "Courier New"';
    x.fillText('INGENIERO · RADIO', X0 + 8, Y0 + 11);
    x.fillStyle = '#fff';
    x.font = '10px "Courier New"';
    x.fillText(s.rad.txt, X0 + 8, Y0 + 23);
  }
  if (s.cd > 0) {
    const lit = Math.min(5, Math.floor((s.cd0 - s.cd) / 0.5));
    x.fillStyle = 'rgba(0,0,0,.6)';
    x.fillRect(W / 2 - 110, 44, 220, 46);
    for (let i = 0; i < 5; i++) {
      x.fillStyle = i < lit ? '#ff2a1f' : '#2a1a1a';
      x.beginPath();
      x.arc(W / 2 - 80 + i * 40, 67, 13, 0, 7);
      x.fill();
    }
  }
  if (G.paused && !G.menu && !G.shop && !G.stand && !G.qScreen && !G.qAsk && !s.over) {
    x.fillStyle = 'rgba(0,0,0,.65)';
    x.fillRect(0, 0, W, H);
    x.textAlign = 'center';
    x.fillStyle = '#fff';
    x.font = 'bold 26px "Courier New"';
    x.fillText('PAUSA', W / 2, H / 2 - 4);
    x.font = '12px "Courier New"';
    x.fillStyle = '#ccc';
    x.fillText('P para seguir · Enter para reiniciar', W / 2, H / 2 + 20);
    x.textAlign = 'left';
  }
  if (G.qAsk) drawAsk();
  else if (G.qScreen) drawQual();
  else if (G.stand && G.ch) drawStand();
  else if (G.shop) drawShop();
  else if (G.menu) (G.stage || G.pitMode) ? drawMenu() : drawTrackMenu();

  if (s.over && !G.stand) {
    x.fillStyle = 'rgba(0,0,0,.78)';
    x.fillRect(0, 0, W, H);
    x.textAlign = 'center';
    x.fillStyle = s.dnf ? '#ff3b30' : '#fff';
    x.font = 'bold 22px "Courier New"';
    x.fillText(s.retired ? 'RETIRO EN BOXES' : s.dnf ? 'ABANDONO · AUTO DESTRUIDO' : 'META · PUESTO ' + s.place + '/' + (s.cars.length + 1), W / 2, 56);
    x.fillStyle = '#fff';
    x.font = '13px "Courier New"';
    x.fillText('Tiempo total: ' + fmt(s.tt) + '  ·  Mejor vuelta: ' + fmt(G.best), W / 2, 82);
    x.fillStyle = '#ffd400';
    x.fillText('Premio: +' + s.pay + ' cr (total ' + G.cr + ' cr)' + (G.ch ? ' · +' + (s.chPts || 0) + ' pts' : ''), W / 2, 102);
    if (s.newUnlock) {
      x.fillStyle = '#3ddc5a';
      x.font = 'bold 12px "Courier New"';
      x.fillText('¡NUEVA PISTA DESBLOQUEADA: ' + TRACKS[G.nUn - 1].n.toUpperCase() + '!', W / 2, 120);
    }
    x.font = '12px "Courier New"';
    s.laps.forEach((t, i) => {
      x.fillStyle = t === G.best ? '#ffd400' : '#ccc';
      x.fillText('Vuelta ' + (i + 1) + ': ' + fmt(t), W / 2, 144 + i * 17);
    });
    x.fillStyle = '#fff';
    x.fillText(G.ch ? 'Enter o toca: ver clasificación' : 'Enter o toca: siguiente carrera', W / 2, H - 14);
    x.textAlign = 'left';
  }
  G.bg = bgSave;
}