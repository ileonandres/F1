import { CANVAS_WIDTH, RIVAL_MAX_HP } from './config.js';
import { SCENERY } from './tracks.js';
import { ctx, gameState, shadeHex } from './state.js';

export function drawQuad(x1, y1, halfW1, x2, y2, halfW2, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1 - halfW1, y1);
  ctx.lineTo(x1 + halfW1, y1);
  ctx.lineTo(x2 + halfW2, y2);
  ctx.lineTo(x2 - halfW2, y2);
  ctx.fill();
}

export function drawPolygon(points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

export function drawRivalHealthBar(centerX, topY, barWidth, hp) {
  if (hp >= RIVAL_MAX_HP || barWidth < 8) return;
  const ratio = Math.max(0, Math.min(1, hp / RIVAL_MAX_HP));
  const barHeight = 2;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(centerX - barWidth / 2, topY - 4, barWidth, barHeight + 1);
  ctx.fillStyle = ratio > 0.5 ? '#3ddc5a' : ratio > 0.25 ? '#ffd400' : '#ff3b30';
  ctx.fillRect(centerX - barWidth / 2, topY - 4, barWidth * ratio, barHeight);
}

export function drawDirectionalSky(timeOfDay, timeIndex, horizonY, sunPosY, sunDeltaX, rainLevel = 0, bgScroll = 0) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, timeOfDay.sky[0]);
  skyGrad.addColorStop(1, timeOfDay.sky[1]);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, horizonY + 1);

  const lightFactorAt = posX => {
    const angle = ((sunDeltaX - (posX - CANVAS_WIDTH / 2)) / 960) * Math.PI;
    return 0.5 + 0.5 * Math.cos(angle);
  };

  const shadowStrength = ([0.54, 0.80, 0.42][timeIndex] || 0.54) * (1 - 0.55 * rainLevel);
  const shadowGrad = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, 0);
  for (const stop of [0, 0.5, 1]) {
    const darkness = Math.pow(1 - lightFactorAt(stop * CANVAS_WIDTH), 1.2) * shadowStrength;
    shadowGrad.addColorStop(stop, 'rgba(6, 7, 26, ' + darkness.toFixed(3) + ')');
  }
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, horizonY + 1);

  const sunScreenX = CANVAS_WIDTH / 2 + sunDeltaX;
  const sunVisibility = Math.max(0, 1 - 0.85 * rainLevel);
  if (Math.abs(sunDeltaX) < 620 && sunVisibility > 0.02) {
    const haloRadius = timeIndex === 1 ? 320 : 260;
    const halo = ctx.createRadialGradient(sunScreenX, sunPosY, 4, sunScreenX, sunPosY, haloRadius);
    const haloRgb = timeIndex === 1 ? '255, 205, 115' : timeIndex === 0 ? '255, 250, 215' : '185, 210, 255';
    const haloAlpha = (timeIndex === 1 ? 0.62 : timeIndex === 0 ? 0.42 : 0.24) * sunVisibility;
    halo.addColorStop(0, 'rgba(' + haloRgb + ', ' + haloAlpha.toFixed(3) + ')');
    halo.addColorStop(1, 'rgba(' + haloRgb + ', 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, CANVAS_WIDTH, horizonY + 1);
  }

  // Nubes densas gris oscuro al llover
  if (rainLevel > 0.04) {
    const drift = (performance.now() / 1000) * 6;
    const cloudRgb = timeIndex === 2 ? '16, 20, 28' : '38, 44, 54';
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const cx = (((i * 92 + bgScroll * 0.35 + drift * (1 + (i % 3) * 0.2)) % 680) + 680) % 680 - 100;
      const cy = 14 + (i % 3) * 24;
      const rx = 58 + (i % 4) * 18;
      const ry = 16 + (i % 3) * 7;
      ctx.fillStyle = 'rgba(' + cloudRgb + ', ' + ((0.38 + (i % 2) * 0.16) * rainLevel).toFixed(2) + ')';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawHorizonLandscape(bgScroll, horizonY, mountainColor, timeIndex, track) {
  const cycleWidth = 2400;
  const isCoastal = Boolean(track.coastal || track.sceneryType === SCENERY.COAST);
  const isUrban = track.sceneryType === SCENERY.CITY;

  if (isCoastal) {
    ctx.fillStyle = shadeHex('#1678be', [1, 0.72, 0.28][timeIndex]);
    ctx.fillRect(0, horizonY - 14, CANVAS_WIDTH, 14);
  }

  // Capa lejana de relieve
  ctx.fillStyle = shadeHex(mountainColor, 0.72);
  for (let sector = 0; sector < 4; sector++) {
    const baseX = (((sector * 600 + bgScroll * 0.65) % cycleWidth) + cycleWidth) % cycleWidth - 300;
    if (baseX < -420 || baseX > CANVAS_WIDTH + 420) continue;
    ctx.beginPath();
    ctx.moveTo(baseX - 300, horizonY);
    if (sector === 0) {
      ctx.lineTo(baseX - 180, horizonY - 46);
      ctx.lineTo(baseX - 60, horizonY - 28);
      ctx.lineTo(baseX + 70, horizonY - 58);
      ctx.lineTo(baseX + 200, horizonY - 34);
    } else if (sector === 1) {
      ctx.quadraticCurveTo(baseX, horizonY - 12, baseX + 300, horizonY);
    } else if (sector === 2) {
      ctx.lineTo(baseX - 210, horizonY - 36);
      ctx.lineTo(baseX - 80, horizonY - 36);
      ctx.lineTo(baseX + 40, horizonY - 20);
      ctx.lineTo(baseX + 190, horizonY - 40);
    } else {
      ctx.lineTo(baseX - 150, horizonY - 28);
      ctx.lineTo(baseX + 90, horizonY - 42);
    }
    ctx.lineTo(baseX + 300, horizonY);
    ctx.fill();
  }

  // Capa principal variada
  for (let zone = 0; zone < 4; zone++) {
    const centerX = (((zone * 600 + bgScroll) % cycleWidth) + cycleWidth) % cycleWidth - 300;
    if (centerX < -420 || centerX > CANVAS_WIDTH + 420) continue;

    ctx.fillStyle = mountainColor;
    if (zone === 0) {
      const peaks = [[-220, 48], [-120, 76], [-20, 42], [90, 84], [210, 52]];
      ctx.beginPath();
      ctx.moveTo(centerX - 300, horizonY);
      peaks.forEach(([dx, h]) => ctx.lineTo(centerX + dx, horizonY - h));
      ctx.lineTo(centerX + 300, horizonY);
      ctx.fill();
      if (track.sceneryType === SCENERY.SNOW || track.sceneryType === SCENERY.VOLCANO) {
        ctx.fillStyle = track.sceneryType === SCENERY.VOLCANO ? '#ff6a00' : (timeIndex === 2 ? '#9aa8c8' : '#fff');
        for (const [dx, h] of [[-120, 76], [90, 84]]) {
          ctx.beginPath();
          ctx.moveTo(centerX + dx - 16, horizonY - h + 18);
          ctx.lineTo(centerX + dx, horizonY - h);
          ctx.lineTo(centerX + dx + 16, horizonY - h + 18);
          ctx.fill();
        }
      }
    } else if (zone === 1) {
      ctx.fillStyle = shadeHex(mountainColor, 0.9);
      ctx.beginPath();
      ctx.moveTo(centerX - 300, horizonY);
      ctx.quadraticCurveTo(centerX - 100, horizonY - 9, centerX + 80, horizonY - 5);
      ctx.quadraticCurveTo(centerX + 200, horizonY - 10, centerX + 300, horizonY);
      ctx.fill();
      ctx.fillStyle = shadeHex(track.groundColors[1], [0.85, 0.7, 0.35][timeIndex]);
      for (const treeOff of [-180, -155, -20, 140, 170]) {
        ctx.beginPath();
        ctx.arc(centerX + treeOff, horizonY - 6, 8, 0, 7);
        ctx.fill();
      }
    } else if (zone === 2) {
      ctx.beginPath();
      ctx.moveTo(centerX - 280, horizonY);
      ctx.lineTo(centerX - 220, horizonY - 42);
      ctx.lineTo(centerX - 100, horizonY - 42);
      ctx.lineTo(centerX - 40, horizonY - 18);
      ctx.quadraticCurveTo(centerX + 80, horizonY - 54, centerX + 220, horizonY - 22);
      ctx.lineTo(centerX + 290, horizonY);
      ctx.fill();
    } else if (isCoastal || track.sceneryType === SCENERY.SPEEDWAY || isUrban) {
      if (isUrban) {
        const buildings = [[-220, 44, 38], [-160, 62, 34], [-100, 38, 42], [-30, 74, 36], [40, 52, 44], [120, 66, 38], [190, 42, 40]];
        for (const [bx, bh, bw] of buildings) {
          ctx.fillStyle = shadeHex(mountainColor, 0.95);
          ctx.fillRect(centerX + bx, horizonY - bh, bw, bh);
          if (timeIndex === 2) {
            ctx.fillStyle = (bx % 2 === 0) ? 'rgba(0, 245, 212, 0.45)' : 'rgba(255, 215, 110, 0.45)';
            ctx.fillRect(centerX + bx + 6, horizonY - bh + 8, bw - 12, 3);
            ctx.fillRect(centerX + bx + 6, horizonY - bh + 18, bw - 12, 3);
          }
        }
      }
      if (isCoastal) {
        if (!isUrban) {
          ctx.beginPath();
          ctx.moveTo(centerX - 280, horizonY);
          ctx.lineTo(centerX - 200, horizonY - 38);
          ctx.lineTo(centerX - 60, horizonY - 34);
          ctx.lineTo(centerX + 20, horizonY - 10);
          ctx.lineTo(centerX + 180, horizonY - 10);
          ctx.lineTo(centerX + 240, horizonY);
          ctx.fill();
          ctx.fillStyle = '#f2f2f4';
          ctx.fillRect(centerX - 110, horizonY - 60, 7, 26);
          ctx.fillStyle = '#e10600';
          ctx.fillRect(centerX - 110, horizonY - 54, 7, 6);
          ctx.fillStyle = '#ffe994';
          ctx.fillRect(centerX - 111, horizonY - 64, 9, 4);
        }
        for (const boatX of [80, 170]) {
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.moveTo(centerX + boatX, horizonY - 14);
          ctx.lineTo(centerX + boatX + 8, horizonY - 32);
          ctx.lineTo(centerX + boatX + 12, horizonY - 14);
          ctx.fill();
        }
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(centerX - 280, horizonY);
      for (let dx = -240; dx <= 240; dx += 40) {
        ctx.lineTo(centerX + dx, horizonY - (22 + Math.abs((dx * 17) % 32)));
      }
      ctx.lineTo(centerX + 280, horizonY);
      ctx.fill();
    }
  }
}

export function drawGroundShadow(centerX, baseY, radiusX, radiusY) {
  const shadow = gameState.shadowConfig || { dx: 0, dy: 0, a: 0.3, r: 1 };
  if (shadow.a <= 0.02 || radiusX < 0.8) return;

  const sx = centerX + shadow.dx * (radiusX / 46);
  const sy = baseY + shadow.dy * (radiusY / 13) * 0.45;
  const rx = radiusX * shadow.r;
  const ry = Math.max(1.2, radiusY * shadow.r);

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1, ry / rx);
  const grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
  grad.addColorStop(0, 'rgba(0,0,0,' + shadow.a + ')');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, 7);
  ctx.fill();
  ctx.restore();
}

export function drawRivalCarSprite(centerX, baseY, width, color, drsActive = false) {
  const height = width * 0.55;
  drawGroundShadow(centerX, baseY, width * 0.55, width * 0.15);

  ctx.fillStyle = '#000';
  ctx.fillRect(centerX - width / 2, baseY - height * 0.6, width * 0.22, height * 0.6);
  ctx.fillRect(centerX + width / 2 - width * 0.22, baseY - height * 0.6, width * 0.22, height * 0.6);

  ctx.fillStyle = color;
  ctx.fillRect(centerX - width * 0.3, baseY - height * 0.75, width * 0.6, height * 0.6);
  ctx.fillStyle = drsActive ? '#70ffaa' : color;
  ctx.fillRect(centerX - width * 0.45, baseY - height, width * 0.9, height * (drsActive ? 0.11 : 0.18));

  ctx.fillStyle = '#fff';
  ctx.fillRect(centerX - width * 0.1, baseY - height * 0.85, width * 0.2, height * 0.2);
  ctx.fillStyle = '#222';
  ctx.fillRect(centerX - width * 0.3, baseY - height * 0.2, width * 0.6, height * 0.1);
}

export function drawCar3D(centerX, centerY, yaw, drsActive, colorOverride = '#e10600') {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const faces = [];

  const addBox = (bx, by, bz, halfW, halfL, height, boxColor) => {
    const projectVertex = (vx, vy, vz) => {
      const wx = bx + vx;
      const wy = by + vy;
      const rx = wx * cosY + wy * sinY;
      const ry = -wx * sinY + wy * cosY;
      return [rx * 1.6, -(bz + vz) * 1.6 - ry * gameState.car3dPitchFactor, ry];
    };

    [
      [[-halfW, -halfL, 0], [halfW, -halfL, 0], [halfW, -halfL, height], [-halfW, -halfL, height], 0, -1, 1],
      [[halfW, halfL, 0], [-halfW, halfL, 0], [-halfW, halfL, height], [halfW, halfL, height], 0, 1, 0.62],
      [[-halfW, halfL, 0], [-halfW, -halfL, 0], [-halfW, -halfL, height], [-halfW, halfL, height], -1, 0, 0.8],
      [[halfW, -halfL, 0], [halfW, halfL, 0], [halfW, halfL, height], [halfW, -halfL, height], 1, 0, 0.8],
      [[-halfW, -halfL, height], [halfW, -halfL, height], [halfW, halfL, height], [-halfW, halfL, height], 0, 0, 1.15]
    ].forEach(face => {
      const isTop = face[4] === 0 && face[5] === 0;
      if (isTop || -face[4] * sinY + face[5] * cosY < 0) {
        const pts = face.slice(0, 4).map(pt => projectVertex(pt[0], pt[1], pt[2]));
        const depth = pts.reduce((acc, pt) => acc + pt[2], 0) / 4;
        faces.push({
          pts,
          sortKey: depth - (bz + (isTop ? height : height / 2)) * 0.3,
          color: shadeHex(boxColor, face[6])
        });
      }
    });
  };

  addBox(-20, -16, 0, 4, 8, 12, '#161616');
  addBox(20, -16, 0, 4, 8, 12, '#161616');
  addBox(-18, 40, 0, 4, 7, 10, '#161616');
  addBox(18, 40, 0, 4, 7, 10, '#161616');
  addBox(0, 0, 3, 12, 26, 13, colorOverride);
  addBox(-15, -4, 3, 3, 14, 8, colorOverride);
  addBox(15, -4, 3, 3, 14, 8, colorOverride);
  addBox(0, 40, 3, 6, 16, 7, colorOverride);
  addBox(0, 58, 1, 22, 3, 3, '#f4f4f4');
  addBox(0, -30, drsActive ? 17 : 15, 21, 3, drsActive ? 1.5 : 4, drsActive ? '#9dffc2' : '#f4f4f4');
  addBox(0, -8, 16, 4, 8, 6, colorOverride);
  addBox(0, 0, 16, 4, 4, 5, '#ffd400');

  const shadow = gameState.shadowConfig || { dx: 0, dy: 0, a: 0.3, r: 1 };
  const sx = centerX + shadow.dx * 0.55;
  const sy = centerY + 2 + shadow.dy * 0.35;
  const rx = 44 * (0.85 + 0.15 * shadow.r);
  const ry = 12 * (0.85 + 0.15 * shadow.r);

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1, ry / rx);
  const grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
  grad.addColorStop(0, 'rgba(0,0,0,' + shadow.a + ')');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, 7);
  ctx.fill();
  ctx.restore();

  faces.sort((a, b) => b.sortKey - a.sortKey);
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = 'rgba(0,0,0,.35)';
  for (const face of faces) {
    ctx.fillStyle = face.color;
    ctx.beginPath();
    face.pts.forEach((pt, idx) => (idx ? ctx.lineTo(centerX + pt[0], centerY + pt[1]) : ctx.moveTo(centerX + pt[0], centerY + pt[1])));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export function drawSafetyCar(centerX, baseY, width) {
  const height = width * 0.62;
  const now = performance.now();
  drawGroundShadow(centerX, baseY, width * 0.56, width * 0.16);

  ctx.fillStyle = '#111';
  ctx.fillRect(centerX - width * 0.5, baseY - height * 0.28, width * 0.13, height * 0.28);
  ctx.fillRect(centerX + width * 0.37, baseY - height * 0.28, width * 0.13, height * 0.28);
  ctx.fillStyle = '#c8cdd3';
  ctx.fillRect(centerX - width * 0.47, baseY - height * 0.55, width * 0.94, height * 0.4);
  ctx.fillStyle = '#aab0b7';
  ctx.fillRect(centerX - width * 0.44, baseY - height * 0.62, width * 0.88, height * 0.1);

  ctx.fillStyle = '#dfe3e8';
  ctx.beginPath();
  ctx.moveTo(centerX - width * 0.36, baseY - height * 0.62);
  ctx.lineTo(centerX - width * 0.28, baseY - height * 0.95);
  ctx.lineTo(centerX + width * 0.28, baseY - height * 0.95);
  ctx.lineTo(centerX + width * 0.36, baseY - height * 0.62);
  ctx.fill();

  ctx.fillStyle = '#16202c';
  ctx.beginPath();
  ctx.moveTo(centerX - width * 0.3, baseY - height * 0.64);
  ctx.lineTo(centerX - width * 0.24, baseY - height * 0.9);
  ctx.lineTo(centerX + width * 0.24, baseY - height * 0.9);
  ctx.lineTo(centerX + width * 0.3, baseY - height * 0.64);
  ctx.fill();

  const flashSide = ((now / 180) | 0) % 2;
  ctx.fillStyle = flashSide ? '#ff9d00' : '#6a3f00';
  ctx.fillRect(centerX - width * 0.22, baseY - height * 1.03, width * 0.22, height * 0.07);
  ctx.fillStyle = flashSide ? '#6a3f00' : '#ff9d00';
  ctx.fillRect(centerX, baseY - height * 1.03, width * 0.22, height * 0.07);

  ctx.fillStyle = '#e10600';
  ctx.fillRect(centerX - width * 0.45, baseY - height * 0.52, width * 0.2, height * 0.07);
  ctx.fillRect(centerX + width * 0.25, baseY - height * 0.52, width * 0.2, height * 0.07);
  ctx.fillStyle = '#f4f4f4';
  ctx.fillRect(centerX - width * 0.1, baseY - height * 0.4, width * 0.2, height * 0.08);
  ctx.fillStyle = '#333';
  ctx.fillRect(centerX - width * 0.3, baseY - height * 0.2, width * 0.12, height * 0.05);
  ctx.fillRect(centerX + width * 0.18, baseY - height * 0.2, width * 0.12, height * 0.05);

  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.arc(centerX, baseY - height * 0.47, width * 0.04, 0, 7);
  ctx.fill();
}

export function drawTopDownCar(screenX, screenY, angle, color, scale) {
  const shadow = gameState.shadowConfig || { dx: 0, dy: 0, a: 0.3, r: 1 };
  ctx.save();
  ctx.translate(screenX + shadow.dx * 0.22, screenY + 4 + shadow.dy * 0.22);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.24, shadow.a) + ')';
  ctx.fillRect(-9, -15, 18, 38);
  ctx.restore();

  ctx.save();
  ctx.translate(screenX, screenY);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#111';
  ctx.fillRect(-10.5, -13, 4, 8);
  ctx.fillRect(6.5, -13, 4, 8);
  ctx.fillRect(-11, 7, 4.5, 9);
  ctx.fillRect(6.5, 7, 4.5, 9);
  ctx.fillStyle = color;
  ctx.fillRect(-5, -12, 10, 28);
  ctx.fillRect(-2.5, -22, 5, 12);
  ctx.fillRect(-9, 3, 5, 8);
  ctx.fillRect(4, 3, 5, 8);
  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(-10, -23, 20, 3);
  ctx.fillRect(-9, 15, 18, 3.5);
  ctx.fillStyle = '#ffd400';
  ctx.beginPath();
  ctx.arc(0, -1, 2.4, 0, 7);
  ctx.fill();
  ctx.restore();
}

export function drawTrackHazard(screenX, groundY, roadHalfWidth, hazard) {
  const radius = Math.max(3, roadHalfWidth * 0.14);
  if (hazard.type === 'oil') {
    ctx.fillStyle = 'rgba(18, 22, 34, 0.85)';
    ctx.beginPath();
    ctx.ellipse(screenX, groundY, radius * 1.25, Math.max(1.5, radius * 0.36), 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(120, 70, 220, 0.42)';
    ctx.beginPath();
    ctx.ellipse(screenX - radius * 0.2, groundY, radius * 0.65, Math.max(1, radius * 0.2), 0, 0, 7);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ff6b5a';
    ctx.beginPath();
    ctx.moveTo(screenX, groundY - radius * 0.85);
    ctx.lineTo(screenX - radius * 0.7, groundY);
    ctx.lineTo(screenX + radius * 0.7, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b2f3a';
    ctx.fillRect(screenX - radius * 0.9, groundY - radius * 0.25, radius * 0.5, radius * 0.25);
  }
}

export function drawTracksideProp(prop, centerX, baseY, unit, sceneryType, timeIndex) {
  const propType = prop.type;
  const shadow = gameState.shadowConfig || { dx: 0, dy: 0, a: 0.3, r: 1 };
  const shadowSkew = shadow.dx * 0.028;

  if (propType === 9) {
    if (shadow.a > 0.02) {
      ctx.fillStyle = 'rgba(0,0,0,' + (shadow.a * 0.85) + ')';
      ctx.beginPath();
      ctx.moveTo(centerX - unit * 1.6, baseY);
      ctx.lineTo(centerX + unit * 1.6, baseY);
      ctx.lineTo(centerX + unit * 1.6 + shadowSkew * unit * 2.2, baseY + unit * 0.42);
      ctx.lineTo(centerX - unit * 1.6 + shadowSkew * unit * 2.2, baseY + unit * 0.42);
      ctx.fill();
    }
    const crowdColors = ['#d33', '#36c', '#fc3', '#fff', '#3a6'];
    ctx.fillStyle = '#555';
    ctx.fillRect(centerX - unit * 1.6, baseY - unit * 2.4, unit * 3.2, unit * 2.4);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = crowdColors[(r * 6 + c + ((prop.x * 10) | 0)) % 5];
        ctx.fillRect(centerX - unit * 1.5 + c * unit * 0.5, baseY - unit * 2.3 + r * unit * 0.7, unit * 0.38, unit * 0.5);
      }
    }
    return;
  }

  if (shadow.a > 0.02) {
    const sw = (sceneryType === SCENERY.CITY || (sceneryType === SCENERY.SPEEDWAY && propType !== 0)) ? unit * 1.05 : unit * 0.78;
    const slen = (sceneryType === SCENERY.SPEEDWAY && propType === 0) ? unit * 2.3 : unit * 1.65;
    ctx.fillStyle = 'rgba(0,0,0,' + (shadow.a * 0.8) + ')';
    ctx.beginPath();
    ctx.ellipse(centerX + shadowSkew * slen * 0.65, baseY + unit * 0.04, sw, Math.max(1.2, unit * 0.2), shadowSkew * 0.25, 0, 7);
    ctx.fill();
  }

  if (sceneryType === SCENERY.FOREST || sceneryType === SCENERY.SNOW) {
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(centerX - unit * 0.1, baseY - unit * 0.7, unit * 0.2, unit * 0.7);
    ctx.fillStyle = sceneryType === SCENERY.SNOW ? '#d8e6f0' : '#1d6b2e';
    ctx.beginPath();
    ctx.moveTo(centerX - unit * 0.7, baseY - unit * 0.5);
    ctx.lineTo(centerX, baseY - unit * 2.4);
    ctx.lineTo(centerX + unit * 0.7, baseY - unit * 0.5);
    ctx.fill();
    ctx.fillStyle = sceneryType === SCENERY.SNOW ? '#fff' : '#237a35';
    ctx.beginPath();
    ctx.moveTo(centerX - unit * 0.55, baseY - unit * 1.2);
    ctx.lineTo(centerX, baseY - unit * 2.8);
    ctx.lineTo(centerX + unit * 0.55, baseY - unit * 1.2);
    ctx.fill();
  } else if (sceneryType === SCENERY.DESERT) {
    if (propType === 0) {
      ctx.fillStyle = '#2f7d3a';
      ctx.fillRect(centerX - unit * 0.15, baseY - unit * 1.6, unit * 0.3, unit * 1.6);
      ctx.fillRect(centerX - unit * 0.55, baseY - unit * 1.2, unit * 0.4, unit * 0.2);
      ctx.fillRect(centerX - unit * 0.55, baseY - unit * 1.6, unit * 0.2, unit * 0.5);
      ctx.fillRect(centerX + unit * 0.15, baseY - unit, unit * 0.4, unit * 0.2);
      ctx.fillRect(centerX + unit * 0.35, baseY - unit * 1.4, unit * 0.2, unit * 0.5);
    } else {
      ctx.fillStyle = '#9a6a3c';
      ctx.beginPath();
      ctx.moveTo(centerX - unit * 0.8, baseY);
      ctx.lineTo(centerX - unit * 0.4, baseY - unit * 0.9);
      ctx.lineTo(centerX + unit * 0.3, baseY - unit * 1.1);
      ctx.lineTo(centerX + unit * 0.8, baseY);
      ctx.fill();
    }
  } else if (sceneryType === SCENERY.SPEEDWAY) {
    if (propType === 0) {
      ctx.fillStyle = '#bbb';
      ctx.fillRect(centerX - unit * 0.06, baseY - unit * 2.6, unit * 0.12, unit * 2.6);
      ctx.fillRect(centerX - unit * 0.06, baseY - unit * 2.6, unit * 0.6, unit * 0.1);
      ctx.fillStyle = timeIndex === 2 ? '#ffe9a0' : '#eee';
      ctx.fillRect(centerX + unit * 0.35, baseY - unit * 2.55, unit * 0.25, unit * 0.12);
    } else {
      ctx.fillStyle = '#444';
      ctx.fillRect(centerX - unit * 0.08, baseY - unit * 1.6, unit * 0.16, unit * 1.6);
      ctx.fillStyle = ['#e10600', '#1b7ee6', '#f6c400'][propType % 3];
      ctx.fillRect(centerX - unit * 0.9, baseY - unit * 2.5, unit * 1.8, unit * 0.9);
      ctx.fillStyle = '#fff';
      ctx.fillRect(centerX - unit * 0.7, baseY - unit * 2.3, unit * 1.4, unit * 0.12);
      ctx.fillRect(centerX - unit * 0.5, baseY - unit * 2.05, unit, unit * 0.12);
    }
  } else if (sceneryType === SCENERY.CITY) {
    const bh = unit * (2.2 + propType * 0.8);
    ctx.fillStyle = ['#5a6275', '#6b5a52', '#4b5b6b'][propType % 3];
    ctx.fillRect(centerX - unit * 0.9, baseY - bh, unit * 1.8, bh);
    ctx.fillStyle = timeIndex === 2 ? '#ffd86b' : '#9fc4e8';
    for (let r = 0; r < Math.floor(bh / (unit * 0.5)); r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillRect(centerX - unit * 0.7 + c * unit * 0.5, baseY - bh + unit * 0.2 + r * unit * 0.5, unit * 0.25, unit * 0.25);
      }
    }
  } else if (sceneryType === SCENERY.COAST) {
    ctx.fillStyle = '#7a5a2a';
    ctx.fillRect(centerX - unit * 0.08, baseY - unit * 2, unit * 0.16, unit * 2);
    ctx.fillStyle = '#2fa24a';
    for (let a = -2; a <= 2; a++) {
      ctx.beginPath();
      ctx.moveTo(centerX, baseY - unit * 2);
      ctx.quadraticCurveTo(centerX + a * unit * 0.6, baseY - unit * 2.7, centerX + a * unit * 0.9, baseY - unit * 1.9);
      ctx.lineTo(centerX + a * unit * 0.55, baseY - unit * 2.05);
      ctx.fill();
    }
  } else if (sceneryType === SCENERY.AUTUMN) {
    ctx.fillStyle = '#4a2e14';
    ctx.fillRect(centerX - unit * 0.12, baseY - unit, unit * 0.24, unit);
    ctx.fillStyle = ['#d9701c', '#c4452a', '#e0a020'][propType % 3];
    ctx.beginPath();
    ctx.arc(centerX, baseY - unit * 1.6, unit * 0.85, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX - unit * 0.4, baseY - unit * 1.3, unit * 0.55, 0, 7);
    ctx.fill();
  } else {
    ctx.fillStyle = '#2b2125';
    ctx.beginPath();
    ctx.moveTo(centerX - unit * 0.7, baseY);
    ctx.lineTo(centerX - unit * 0.3, baseY - unit * 1.2);
    ctx.lineTo(centerX + unit * 0.1, baseY - unit * 0.8);
    ctx.lineTo(centerX + unit * 0.5, baseY - unit * 1.4);
    ctx.lineTo(centerX + unit * 0.8, baseY);
    ctx.fill();
    if (propType === 0) {
      ctx.fillStyle = '#ff6a00';
      ctx.fillRect(centerX - unit * 0.4, baseY - unit * 0.12, unit * 0.8, unit * 0.12);
    }
  }
}

export function drawTopDownCrane(screenX, screenY, angle, carColor) {
  const now = performance.now();
  const flashOn = ((now / 260) | 0) % 2 === 0;

  ctx.save();
  ctx.translate(screenX, screenY);
  ctx.rotate(angle);

  // Sombra
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(-10, -24, 22, 50);

  // Plataforma de la grúa
  ctx.fillStyle = '#555b66';
  ctx.fillRect(-8, -4, 16, 28);
  ctx.fillStyle = '#8b929e';
  ctx.fillRect(-7, -2, 14, 24);

  // Cabina amarilla de la grúa
  ctx.fillStyle = '#e6b800';
  ctx.fillRect(-8, -22, 16, 18);
  ctx.fillStyle = '#ffd93d';
  ctx.fillRect(-7, -20, 14, 8);
  ctx.fillStyle = '#7ec8ff';
  ctx.fillRect(-6, -19, 12, 5);

  // Baliza alternante
  ctx.fillStyle = flashOn ? '#ff8800' : '#ff2200';
  ctx.fillRect(-4, -12, 4, 3);
  ctx.fillStyle = flashOn ? '#4a0000' : '#ff8800';
  ctx.fillRect(1, -12, 4, 3);

  // Auto F1 accidentado sobre la plataforma
  ctx.save();
  ctx.translate(0, 10);
  ctx.rotate(0.14);
  ctx.fillStyle = carColor || '#888';
  ctx.fillRect(-4, -8, 8, 18);
  ctx.fillStyle = '#111';
  ctx.fillRect(-7, -7, 3, 5);
  ctx.fillRect(4, -7, 3, 5);
  ctx.fillRect(-7, 4, 3, 5);
  ctx.fillRect(4, 4, 3, 5);
  ctx.restore();

  ctx.restore();
}

/**
 * Dibuja un auto accidentado siendo retirado por una grúa plataforma mejorada.
 */
export function drawWreckedCar(screenX, groundY, roadHalfWidth, rival) {
  const w = roadHalfWidth * 0.34;
  const now = performance.now();
  const flashOn = ((now / 260) | 0) % 2 === 0;

  const truckRearX = screenX - w * 0.25;
  const truckFrontX = screenX - w * 2.65;
  const truckTopY = groundY - w * 0.74;
  const cabinSplit = truckFrontX + (truckRearX - truckFrontX) * 0.42;

  // Sombra general
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(screenX - w * 1.15, groundY + w * 0.06, w * 1.9, w * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Conos de seguridad delante y detrás
  for (const coneOff of [-2.85, 1.05]) {
    const cx = screenX + coneOff * w;
    ctx.fillStyle = '#ff6a00';
    ctx.beginPath();
    ctx.moveTo(cx, groundY - w * 0.24);
    ctx.lineTo(cx - w * 0.09, groundY);
    ctx.lineTo(cx + w * 0.09, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(cx - w * 0.045, groundY - w * 0.13, w * 0.09, w * 0.04);
  }

  // Plataforma inclinada + pistón hidráulico
  const rampHighX = truckRearX;
  const rampHighY = groundY - w * 0.56;
  const rampLowX = truckRearX + w * 0.92;
  const rampLowY = groundY;

  ctx.strokeStyle = '#9aa2b2';
  ctx.lineWidth = Math.max(1.2, w * 0.05);
  ctx.beginPath();
  ctx.moveTo(truckRearX - w * 0.35, groundY - w * 0.16);
  ctx.lineTo(rampHighX + w * 0.22, rampHighY + w * 0.12);
  ctx.stroke();

  ctx.fillStyle = '#7b8290';
  ctx.beginPath();
  ctx.moveTo(rampHighX, rampHighY - w * 0.09);
  ctx.lineTo(rampLowX, rampLowY - w * 0.09);
  ctx.lineTo(rampLowX, rampLowY);
  ctx.lineTo(rampHighX, rampHighY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#484e5a';
  ctx.lineWidth = Math.max(1, w * 0.04);
  for (const off of [-0.07, 0.07]) {
    ctx.beginPath();
    ctx.moveTo(rampHighX + off * w, rampHighY);
    ctx.lineTo(rampLowX + off * w, rampLowY);
    ctx.stroke();
  }

  // Auto F1 accidentado sobre la rampa
  const wreckCenterX = rampHighX + w * 0.34;
  const wreckCenterY = rampHighY + w * 0.12;
  ctx.save();
  ctx.translate(wreckCenterX, wreckCenterY);
  ctx.rotate(-0.2);

  // Neumáticos F1
  ctx.fillStyle = '#111';
  for (const wx of [-w * 0.32, w * 0.32]) {
    ctx.fillRect(wx - w * 0.09, -w * 0.08, w * 0.18, w * 0.22);
  }
  // Alerón trasero torcido y carrocería F1
  ctx.fillStyle = rival.color || '#888';
  ctx.fillRect(-w * 0.4, -w * 0.26, w * 0.8, w * 0.32);
  ctx.fillStyle = '#222';
  ctx.fillRect(-w * 0.36, -w * 0.44, w * 0.72, w * 0.08);
  // Halo y casco
  ctx.fillStyle = '#151820';
  ctx.fillRect(-w * 0.14, -w * 0.38, w * 0.28, w * 0.14);
  ctx.fillStyle = '#ffd400';
  ctx.beginPath();
  ctx.arc(0, -w * 0.32, w * 0.07, 0, Math.PI * 2);
  ctx.fill();
  // Humo leve del motor dañado
  const smokePhase = (now / 450) % 1;
  ctx.fillStyle = 'rgba(180,180,190,' + (0.45 * (1 - smokePhase)) + ')';
  ctx.beginPath();
  ctx.arc(w * 0.05, -w * 0.42 - smokePhase * w * 0.45, w * (0.12 + smokePhase * 0.16), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Pluma/grúa hidráulica y cable tenso
  ctx.fillStyle = '#d49a00';
  ctx.fillRect(truckRearX - w * 0.16, rampHighY - w * 0.34, w * 0.14, w * 0.36);
  ctx.strokeStyle = '#e5e9f0';
  ctx.lineWidth = Math.max(1, w * 0.025);
  ctx.beginPath();
  ctx.moveTo(truckRearX - w * 0.09, rampHighY - w * 0.32);
  ctx.lineTo(wreckCenterX - w * 0.26, wreckCenterY - w * 0.22);
  ctx.moveTo(truckRearX - w * 0.09, rampHighY - w * 0.32);
  ctx.lineTo(wreckCenterX + w * 0.26, wreckCenterY - w * 0.22);
  ctx.stroke();

  // Chasis con franja de seguridad y sombra metálica
  const bodyGrad = ctx.createLinearGradient(0, truckTopY, 0, groundY);
  bodyGrad.addColorStop(0, '#ffd93d');
  bodyGrad.addColorStop(0.6, '#e6b800');
  bodyGrad.addColorStop(1, '#a88200');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(truckFrontX, truckTopY, truckRearX - truckFrontX, w * 0.72);

  // Franja reflectante lateral
  ctx.fillStyle = '#ff6a00';
  ctx.fillRect(cabinSplit, truckTopY + w * 0.48, truckRearX - cabinSplit, w * 0.09);

  // Cabina trapezoidal con vidrio y reflejo
  ctx.fillStyle = '#e0b000';
  ctx.beginPath();
  ctx.moveTo(truckFrontX, groundY);
  ctx.lineTo(truckFrontX, truckTopY - w * 0.3);
  ctx.lineTo(truckFrontX + w * 0.18, truckTopY - w * 0.46);
  ctx.lineTo(cabinSplit, truckTopY - w * 0.46);
  ctx.lineTo(cabinSplit, groundY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#8ecfff';
  ctx.beginPath();
  ctx.moveTo(truckFrontX + w * 0.04, truckTopY - w * 0.28);
  ctx.lineTo(truckFrontX + w * 0.19, truckTopY - w * 0.41);
  ctx.lineTo(cabinSplit - w * 0.06, truckTopY - w * 0.41);
  ctx.lineTo(cabinSplit - w * 0.06, truckTopY - w * 0.28);
  ctx.closePath();
  ctx.fill();

  // Parrilla delantera y faro
  ctx.fillStyle = '#2a2e36';
  ctx.fillRect(truckFrontX, groundY - w * 0.28, w * 0.08, w * 0.22);
  ctx.fillStyle = '#fff5b8';
  ctx.fillRect(truckFrontX, groundY - w * 0.32, w * 0.05, w * 0.06);

  // 4 ruedas con llanta
  for (const wx of [truckFrontX + w * 0.22, truckFrontX + w * 0.52, truckRearX - w * 0.52, truckRearX - w * 0.18]) {
    ctx.fillStyle = '#18181c';
    ctx.beginPath();
    ctx.arc(wx, groundY, w * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#707784';
    ctx.beginPath();
    ctx.arc(wx, groundY, w * 0.065, 0, Math.PI * 2);
    ctx.fill();
  }

  // Balizas alternantes en el techo
  const balizaY = truckTopY - w * 0.54;
  for (const [idx, bx] of [truckFrontX + w * 0.3, truckFrontX + w * 0.56].entries()) {
    const isOrange = idx === 0;
    const litNow = isOrange ? flashOn : !flashOn;
    ctx.fillStyle = '#333';
    ctx.fillRect(bx - w * 0.04, balizaY, w * 0.08, w * 0.1);
    if (litNow) {
      ctx.fillStyle = isOrange ? '#ff8800' : '#ff2200';
      ctx.beginPath();
      ctx.ellipse(bx, balizaY, w * 0.11, w * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isOrange ? 'rgba(255,140,0,0.28)' : 'rgba(255,40,0,0.24)';
      ctx.beginPath();
      ctx.ellipse(bx, balizaY, w * 0.28, w * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = isOrange ? '#5a3200' : '#4a0000';
      ctx.beginPath();
      ctx.ellipse(bx, balizaY, w * 0.09, w * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Comisarios de pista (uno con bandera amarilla)
  for (const [offsetX, facingRight, hasFlag] of [[-0.65, true, false], [0.76, false, true]]) {
    const px = screenX + offsetX * w;
    ctx.fillStyle = '#1a3a5c';
    ctx.fillRect(px - w * 0.055, groundY - w * 0.22, w * 0.05, w * 0.22);
    ctx.fillRect(px + w * 0.005, groundY - w * 0.22, w * 0.05, w * 0.22);
    ctx.fillStyle = '#e85500';
    ctx.fillRect(px - w * 0.1, groundY - w * 0.46, w * 0.2, w * 0.26);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(px - w * 0.1, groundY - w * 0.36, w * 0.2, w * 0.04);
    ctx.fillStyle = '#e85500';
    ctx.fillRect(facingRight ? px + w * 0.1 : px - w * 0.18, groundY - w * 0.44, w * 0.08, w * 0.18);
    ctx.fillStyle = '#ffe0b0';
    ctx.beginPath();
    ctx.arc(px, groundY - w * 0.54, w * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5c300';
    ctx.beginPath();
    ctx.arc(px, groundY - w * 0.56, w * 0.075, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(px - w * 0.085, groundY - w * 0.57, w * 0.17, w * 0.03);
    if (hasFlag) {
      ctx.fillStyle = '#ddd';
      ctx.fillRect(px - w * 0.2, groundY - w * 0.72, w * 0.025, w * 0.42);
      ctx.fillStyle = flashOn ? '#ffd400' : '#ffea55';
      ctx.fillRect(px - w * 0.42, groundY - w * 0.72, w * 0.22, w * 0.15);
    }
  }
}
