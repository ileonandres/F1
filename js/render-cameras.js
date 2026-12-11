import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  HORIZON_Y,
  SEGMENT_LENGTH,
  ROAD_HALF_WIDTH,
  CAMERA_HEIGHT,
  CAMERA_DEPTH,
  BASE_DRAW_DISTANCE,
  BRIDGE_DRAW_DISTANCE,
  RIVAL_MAX_HP
} from './config.js';
import { getCategoryTracks } from './tracks.js';
import { ctx, gameState, wrapAngle, shadeHex, hexToRgba } from './state.js';
import { trackGeometry, sampleTrackAt, isInTunnel, getBridgeSegmentInfo } from './track-builder.js';
import {
  drawQuad,
  drawPolygon,
  drawGroundShadow,
  drawRivalCarSprite,
  drawCar3D,
  drawSafetyCar,
  drawTopDownCar,
  drawTracksideProp,
  drawRivalHealthBar,
  drawTrackHazard,
  drawWreckedCar,
  drawTopDownCrane
} from './render-sprites.js';

function getInterpolatedElevation(segFloat, heightScale) {
  const totalSegments = gameState.totalSegments;
  const elevations = trackGeometry.elevations;
  const i0 = ((Math.floor(segFloat) % totalSegments) + totalSegments) % totalSegments;
  const i1 = (i0 + 1) % totalSegments;
  const frac = segFloat - Math.floor(segFloat);
  return ((elevations[i0] || 0) * (1 - frac) + (elevations[i1] || 0) * frac) * heightScale;
}

function buildFreeViewGroundTexture(groundColors, roadColors, curbColors, cacheKey) {
  const totalSegments = gameState.totalSegments;
  const pitEntry = gameState.pitEntrySegment;
  const { centerX, centerY, elevations, pitExits } = trackGeometry;
  const track = getCategoryTracks(gameState.activeCategoryIndex)[gameState.trackIndex];

  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (let i = 0; i < totalSegments; i++) {
    minX = Math.min(minX, centerX[i]);
    maxX = Math.max(maxX, centerX[i]);
    minY = Math.min(minY, centerY[i]);
    maxY = Math.max(maxY, centerY[i]);
  }

  const pad = 10;
  const scale = Math.min(2400 / (maxX - minX + 2 * pad), 1700 / (maxY - minY + 2 * pad));
  const texW = Math.ceil((maxX - minX + 2 * pad) * scale);
  const texH = Math.ceil((maxY - minY + 2 * pad) * scale);
  const halfWidth = 10 * gameState.mapMetersPerSeg;

  const offscreen = document.createElement('canvas');
  offscreen.width = texW;
  offscreen.height = texH;
  const g = offscreen.getContext('2d');

  g.fillStyle = groundColors[0];
  g.fillRect(0, 0, texW, texH);
  g.setTransform(scale, 0, 0, scale, -(minX - pad) * scale, -(minY - pad) * scale);
  g.lineJoin = 'round';
  g.lineCap = 'butt';

  const isElevatedBridgeSeg = segIdx => {
    const info = getBridgeSegmentInfo(segIdx, track);
    return info.hasBridge && (elevations[segIdx] || 0) > 40;
  };

  const strokeFlat = (start, end, latOffset, lineWidth, color, dashPattern) => {
    g.lineWidth = lineWidth;
    g.strokeStyle = color;
    if (dashPattern) g.setLineDash(dashPattern);
    g.beginPath();
    let penDown = false;
    for (let i = start; i <= end; i++) {
      const idx = ((i % totalSegments) + totalSegments) % totalSegments;
      if (isElevatedBridgeSeg(idx)) {
        penDown = false;
        continue;
      }
      const pt = sampleTrackAt(i, latOffset || 0);
      if (!penDown) {
        g.moveTo(pt[0], pt[1]);
        penDown = true;
      } else {
        g.lineTo(pt[0], pt[1]);
      }
    }
    g.stroke();
    if (dashPattern) g.setLineDash([]);
  };

  const strokeCurbs = (start, end, latOffset, lineWidth, colorA, colorB) => {
    strokeFlat(start, end, latOffset, lineWidth, colorA, null);
    strokeFlat(start, end, latOffset, lineWidth, colorB, [0.5, 0.5]);
  };

  const pz0 = pitEntry;
  const pz1 = pitEntry + 110;
  const pz2 = pitEntry + 200 - 35;
  const pz3 = pitEntry + 200;

  if (track?.coastal) {
    strokeFlat(0, totalSegments, 5.2, 7.2 * halfWidth, '#1574b8', null);
    strokeFlat(0, totalSegments, 1.55, 0.8 * halfWidth, '#e2c888', null);
  }

  strokeCurbs(pz3, pz0 + totalSegments, 0, 2.4 * halfWidth, curbColors[0], curbColors[1]);
  strokeCurbs(pz1, pz2, 0, 2.4 * halfWidth, curbColors[0], curbColors[1]);
  [[pz0, pz1], [pz2, pz3]].forEach(range => strokeCurbs(range[0], range[1], -1.08, 0.2 * halfWidth, curbColors[0], curbColors[1]));
  strokeFlat(0, totalSegments, 0, 2 * halfWidth, roadColors[0], null);
  strokeFlat(0, totalSegments, 0, 0.07, 'rgba(235,235,235,.75)', [0.9, 1.5]);

  for (const exit of pitExits) {
    strokeFlat(exit.start, exit.start + exit.length, 1.55, 0.9 * halfWidth, '#3a3a40', null);
  }

  g.fillStyle = '#3a3a40';
  g.beginPath();
  const innerPts = [];
  const outerPts = [];
  for (let z = 0; z <= 200; z += 2) {
    const ramp = Math.min(1, z / 110, (200 - z) / 30);
    const a = 1 + 0.18 * ramp;
    const o = a + 0.85 * ramp;
    innerPts.push(sampleTrackAt(pitEntry + z, a));
    outerPts.push(sampleTrackAt(pitEntry + z, o));
  }
  innerPts.forEach((pt, idx) => (idx ? g.lineTo(pt[0], pt[1]) : g.moveTo(pt[0], pt[1])));
  for (let idx = outerPts.length - 1; idx >= 0; idx--) g.lineTo(outerPts[idx][0], outerPts[idx][1]);
  g.fill();

  const lineA = sampleTrackAt(0, -1);
  const lineB = sampleTrackAt(0, 1);
  g.strokeStyle = '#fff';
  g.lineWidth = 0.5;
  g.beginPath();
  g.moveTo(lineA[0], lineA[1]);
  g.lineTo(lineB[0], lineB[1]);
  g.stroke();
  g.strokeStyle = '#111';
  g.setLineDash([0.25, 0.25]);
  g.stroke();
  g.setLineDash([]);
  g.setTransform(1, 0, 0, 1, 0, 0);

  const imgData = g.getImageData(0, 0, texW, texH);
  const hex = groundColors[0];
  const r = parseInt(hex.substr(1, 2), 16);
  const gr = parseInt(hex.substr(3, 2), 16);
  const b = parseInt(hex.substr(5, 2), 16);
  const grassAbgr = ((255 << 24) | (b << 16) | (gr << 8) | r) >>> 0;

  gameState.freeViewTexture = {
    u32: new Uint32Array(imgData.data.buffer),
    w: texW,
    h: texH,
    scale,
    ox: minX - pad,
    oy: minY - pad,
    key: cacheKey,
    grassColor: grassAbgr
  };
}

function drawBridgeSuspensionTower(xLeft, xRight, deckY, towerHeight, colWidth, isMainTower, curbColor = '#e8a200') {
  const colTop = deckY - towerHeight;
  const beamY = deckY - towerHeight * 0.88;
  const beamH = Math.max(2, colWidth * 0.85);

  ctx.fillStyle = isMainTower ? '#d44028' : curbColor;
  ctx.fillRect(xLeft - colWidth / 2, colTop, colWidth, towerHeight);
  ctx.fillRect(xRight - colWidth / 2, colTop, colWidth, towerHeight);

  ctx.fillStyle = '#f2f4f8';
  ctx.fillRect(xLeft - colWidth / 2, beamY, xRight - xLeft + colWidth, beamH);

  if (isMainTower) {
    // Tirantes de suspensión estilo puente colgante
    ctx.strokeStyle = 'rgba(235, 242, 255, 0.86)';
    ctx.lineWidth = Math.max(1, colWidth * 0.18);
    ctx.beginPath();
    const halfSpanPx = (xRight - xLeft) * 0.5;
    for (const anchorFrac of [0.22, 0.45, 0.68, 0.9]) {
      ctx.moveTo(xLeft, colTop + beamH);
      ctx.lineTo(xLeft + halfSpanPx * anchorFrac * 0.5, deckY - colWidth * 1.4);
      ctx.moveTo(xRight, colTop + beamH);
      ctx.lineTo(xRight - halfSpanPx * anchorFrac * 0.5, deckY - colWidth * 1.4);
    }
    ctx.stroke();
  }
}

export function renderFree3DCamera(groundColors, roadColors, curbColors, track, timeIndex) {
  const race = gameState.race;
  const totalSegments = gameState.totalSegments;
  const trackLength = gameState.trackLength;
  const cacheKey = `${gameState.trackIndex}:${timeIndex}:${totalSegments}`;

  if (!gameState.freeViewTexture || gameState.freeViewTexture.key !== cacheKey) {
    buildFreeViewGroundTexture(groundColors, roadColors, curbColors, cacheKey);
  }

  const tex = gameState.freeViewTexture;
  const focalLength = 300;
  const baseCamHeight = 1.55;
  const followDist = 4.6;
  const curSegFloat = race.pos / SEGMENT_LENGTH;
  const roadHalfWidth = 10 * gameState.mapMetersPerSeg;
  const totalProgress = (race.lap - 1) * trackLength + race.pos;

  const carWorld = sampleTrackAt(curSegFloat, race.playerX);
  const carHeading = carWorld[2] + race.headingOffset;
  const camHeading = race.camHeading === undefined ? carHeading : race.camHeading;

  const fwdX = Math.cos(camHeading);
  const fwdY = Math.sin(camHeading);
  const rightX = -fwdY;
  const rightY = fwdX;
  const camX = carWorld[0] - fwdX * followDist;
  const camY = carWorld[1] - fwdY * followDist;

  const heightScale = (roadHalfWidth / ROAD_HALF_WIDTH) * 0.66;
  const groundElev = getInterpolatedElevation(curSegFloat, 1);
  const playerElev = race.fallTimer > 0 ? race.fallZ : groundElev;
  const effectiveCamHeight = baseCamHeight + playerElev * heightScale;

  const groundScreenH = CANVAS_HEIGHT - HORIZON_Y;
  if (!gameState.freeViewBuffer || gameState.freeViewBuffer.h !== groundScreenH) {
    const imgData = ctx.createImageData(CANVAS_WIDTH, groundScreenH);
    gameState.freeViewBuffer = {
      im: imgData,
      u32: new Uint32Array(imgData.data.buffer),
      h: groundScreenH
    };
  }

  const screenBuf = gameState.freeViewBuffer.u32;
  const texBuf = tex.u32;
  let pixelIdx = 0;
  for (let row = 0; row < groundScreenH; row++) {
    const depth = (focalLength * effectiveCamHeight) / (row + 0.5);
    const scaleFactor = depth / focalLength;
    let wx = camX + fwdX * depth - rightX * (CANVAS_WIDTH / 2) * scaleFactor;
    let wy = camY + fwdY * depth - rightY * (CANVAS_WIDTH / 2) * scaleFactor;
    const stepX = rightX * scaleFactor;
    const stepY = rightY * scaleFactor;

    for (let col = 0; col < CANVAS_WIDTH; col++) {
      const tx = ((wx - tex.ox) * tex.scale) | 0;
      const ty = ((wy - tex.oy) * tex.scale) | 0;
      screenBuf[pixelIdx++] = tx >= 0 && ty >= 0 && tx < tex.w && ty < tex.h ? texBuf[ty * tex.w + tx] : tex.grassColor;
      wx += stepX;
      wy += stepY;
    }
  }
  ctx.putImageData(gameState.freeViewBuffer.im, 0, HORIZON_Y);

  const NEAR_Z = 0.7;
  const toCamSpace = (wx, wy, wz) => {
    const dx = wx - camX;
    const dy = wy - camY;
    return [dx * rightX + dy * rightY, effectiveCamHeight - wz, dx * fwdX + dy * fwdY];
  };
  const clipPolyNear = pts => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const aIn = a[2] >= NEAR_Z;
      const bIn = b[2] >= NEAR_Z;
      if (aIn && bIn) {
        out.push(b);
      } else if (aIn && !bIn) {
        const t = (NEAR_Z - a[2]) / (b[2] - a[2]);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR_Z]);
      } else if (!aIn && bIn) {
        const t = (NEAR_Z - a[2]) / (b[2] - a[2]);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR_Z]);
        out.push(b);
      }
    }
    return out;
  };
  const drawQuad3D = (w0, w1, w2, w3, color) => {
    const clipped = clipPolyNear([
      toCamSpace(w0[0], w0[1], w0[2]),
      toCamSpace(w1[0], w1[1], w1[2]),
      toCamSpace(w2[0], w2[1], w2[2]),
      toCamSpace(w3[0], w3[1], w3[2])
    ]);
    if (clipped.length < 3) return;
    drawPolygon(
      clipped.map(([rx, ry, rz]) => [
        CANVAS_WIDTH / 2 + (focalLength * rx) / rz,
        HORIZON_Y + (focalLength * ry) / rz
      ]),
      color
    );
  };
  const drawLine3D = (wA, wB, lineWidth, color) => {
    let a = toCamSpace(wA[0], wA[1], wA[2]);
    let b = toCamSpace(wB[0], wB[1], wB[2]);
    if (a[2] < NEAR_Z && b[2] < NEAR_Z) return;
    if (a[2] < NEAR_Z) {
      const t = (NEAR_Z - a[2]) / (b[2] - a[2]);
      a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR_Z];
    } else if (b[2] < NEAR_Z) {
      const t = (NEAR_Z - a[2]) / (b[2] - a[2]);
      b = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR_Z];
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(CANVAS_WIDTH / 2 + (focalLength * a[0]) / a[2], HORIZON_Y + (focalLength * a[1]) / a[2]);
    ctx.lineTo(CANVAS_WIDTH / 2 + (focalLength * b[0]) / b[2], HORIZON_Y + (focalLength * b[1]) / b[2]);
    ctx.stroke();
  };

  const project3D = (wx, wy, wz) => {
    const dx = wx - camX;
    const dy = wy - camY;
    const depthZ = dx * fwdX + dy * fwdY;
    if (depthZ < NEAR_Z) return null;
    return {
      sx: CANVAS_WIDTH / 2 + (focalLength * (dx * rightX + dy * rightY)) / depthZ,
      sy: HORIZON_Y + (focalLength * (effectiveCamHeight - wz)) / depthZ,
      w: (focalLength * roadHalfWidth) / depthZ,
      zc: depthZ
    };
  };

  const renderables = [];
  const maxBridgeDist = 92;

  // Renderizado 3D del puente (tanto cruce en 8 como viaducto costero) en toda su extensión visible
  if (track.bridgeHeight && trackGeometry.bridgeSegments.length) {
    const bridgeSegs = [];
    const shadowOffX = roadHalfWidth * 0.45;
    const shadowOffY = roadHalfWidth * 0.35;

    for (const idx1 of trackGeometry.bridgeSegments) {
      const idx2 = (idx1 + 1) % totalSegments;
      const p1 = sampleTrackAt(idx1, 0);
      const p2 = sampleTrackAt(idx2, 0);
      const midX = (p1[0] + p2[0]) * 0.5 - camX;
      const midY = (p1[1] + p2[1]) * 0.5 - camY;
      const depthZ = midX * fwdX + midY * fwdY;
      if (depthZ < -2 || depthZ > maxBridgeDist) continue;
      const latDist = Math.abs(midX * rightX + midY * rightY);
      if (latDist > Math.max(12, depthZ * 1.35)) continue;

      const h1 = trackGeometry.elevations[idx1] || 0;
      const h2 = trackGeometry.elevations[idx2] || 0;
      const info1 = getBridgeSegmentInfo(idx1, track);
      bridgeSegs.push({ idx1, idx2, z: depthZ, h1, h2, info: info1 });

      // Sombra del puente proyectada sobre el suelo / vía inferior (antes de autos y tablero)
      if (h1 > 80) {
        const s1L = sampleTrackAt(idx1, -1.22);
        const s1R = sampleTrackAt(idx1, 1.22);
        const s2L = sampleTrackAt(idx2, -1.22);
        const s2R = sampleTrackAt(idx2, 1.22);
        drawQuad3D(
          [s1L[0] + shadowOffX, s1L[1] + shadowOffY, 0],
          [s2L[0] + shadowOffX, s2L[1] + shadowOffY, 0],
          [s2R[0] + shadowOffX, s2R[1] + shadowOffY, 0],
          [s1R[0] + shadowOffX, s1R[1] + shadowOffY, 0],
          'rgba(0,0,0,0.32)'
        );
      }
    }

    const brokenRails = race.brokenRails || {};
    const deckThick = roadHalfWidth * 0.32;
    const railHeight = roadHalfWidth * 0.34;

    for (const seg of bridgeSegs) {
      const { idx1, idx2, z, h1, h2, info } = seg;
      const fadeAlpha = z > 65 ? Math.max(0, 1 - (z - 65) / 27) : 1;
      if (fadeAlpha <= 0.02) continue;

      renderables.push({
        z: z + 0.5,
        draw: () => {
          const isAlt = Math.floor(idx1 / 3) % 2;
          const wz1 = h1 * heightScale;
          const wz2 = h2 * heightScale;
          const wz1Bot = Math.max(0, wz1 - deckThick);
          const wz2Bot = Math.max(0, wz2 - deckThick);

          const deck1L = sampleTrackAt(idx1, -1.18);
          const deck1R = sampleTrackAt(idx1, 1.18);
          const deck2L = sampleTrackAt(idx2, -1.18);
          const deck2R = sampleTrackAt(idx2, 1.18);

          const curb1L = sampleTrackAt(idx1, -1.15);
          const curb1R = sampleTrackAt(idx1, 1.15);
          const curb2L = sampleTrackAt(idx2, -1.15);
          const curb2R = sampleTrackAt(idx2, 1.15);

          const road1L = sampleTrackAt(idx1, -1);
          const road1R = sampleTrackAt(idx1, 1);
          const road2L = sampleTrackAt(idx2, -1);
          const road2R = sampleTrackAt(idx2, 1);

          ctx.save();
          if (fadeAlpha < 1) ctx.globalAlpha = fadeAlpha;

          if (!info.isOpenSpan) {
            const base1L = sampleTrackAt(idx1, -1.62);
            const base1R = sampleTrackAt(idx1, 1.62);
            const base2L = sampleTrackAt(idx2, -1.62);
            const base2R = sampleTrackAt(idx2, 1.62);
            drawQuad3D([deck1L[0], deck1L[1], wz1], [deck2L[0], deck2L[1], wz2], [base2L[0], base2L[1], 0], [base1L[0], base1L[1], 0], isAlt ? '#6a707c' : '#585e6a');
            drawQuad3D([deck1R[0], deck1R[1], wz1], [deck2R[0], deck2R[1], wz2], [base2R[0], base2R[1], 0], [base1R[0], base1R[1], 0], isAlt ? '#4c525c' : '#3e434d');
          } else if (h1 > 220) {
            // Pilares fuera de la zona de cruce inferior para no bloquear el camino de abajo
            const allowPillar = !gameState.bridgeCrossover || info.distFromCenter > 15;
            if (allowPillar && idx1 % 16 === 0) {
              for (const sideDir of [-0.95, 0.95]) {
                const pPos = sampleTrackAt(idx1, sideDir);
                const topP = project3D(pPos[0], pPos[1], wz1Bot);
                const botP = project3D(pPos[0], pPos[1], 0);
                if (topP && botP) {
                  const pillarW = Math.max(2.5, topP.w * 0.16);
                  const pillarH = Math.max(0, botP.sy - topP.sy);
                  ctx.fillStyle = '#525660';
                  ctx.fillRect(topP.sx - pillarW / 2, topP.sy, pillarW, pillarH);
                  ctx.fillStyle = '#707684';
                  ctx.fillRect(botP.sx - pillarW * 0.75, botP.sy - Math.max(2, pillarW * 0.45), pillarW * 1.5, Math.max(2, pillarW * 0.45));
                }
              }
            }
          }

          const drawDeckSurface = () => {
            drawQuad3D([deck1L[0], deck1L[1], wz1], [deck2L[0], deck2L[1], wz2], [deck2R[0], deck2R[1], wz2], [deck1R[0], deck1R[1], wz1], '#343842');
            drawQuad3D([curb1L[0], curb1L[1], wz1 + 0.004], [curb2L[0], curb2L[1], wz2 + 0.004], [curb2R[0], curb2R[1], wz2 + 0.004], [curb1R[0], curb1R[1], wz1 + 0.004], isAlt ? curbColors[0] : curbColors[1]);
            drawQuad3D([road1L[0], road1L[1], wz1 + 0.008], [road2L[0], road2L[1], wz2 + 0.008], [road2R[0], road2R[1], wz2 + 0.008], [road1R[0], road1R[1], wz1 + 0.008], roadColors[isAlt ? 0 : 1]);
            if (isAlt) {
              const line1L = sampleTrackAt(idx1, -0.03);
              const line1R = sampleTrackAt(idx1, 0.03);
              const line2L = sampleTrackAt(idx2, -0.03);
              const line2R = sampleTrackAt(idx2, 0.03);
              drawQuad3D([line1L[0], line1L[1], wz1 + 0.012], [line2L[0], line2L[1], wz2 + 0.012], [line2R[0], line2R[1], wz2 + 0.012], [line1R[0], line1R[1], wz1 + 0.012], 'rgba(235,235,235,0.75)');
            }
          };

          const drawUndersideAndSides = () => {
            drawQuad3D([deck1L[0], deck1L[1], wz1Bot], [deck2L[0], deck2L[1], wz2Bot], [deck2R[0], deck2R[1], wz2Bot], [deck1R[0], deck1R[1], wz1Bot], '#292d36');
            drawQuad3D([deck1L[0], deck1L[1], wz1], [deck2L[0], deck2L[1], wz2], [deck2L[0], deck2L[1], wz2Bot], [deck1L[0], deck1L[1], wz1Bot], '#4b515e');
            drawQuad3D([deck1R[0], deck1R[1], wz1], [deck2R[0], deck2R[1], wz2], [deck2R[0], deck2R[1], wz2Bot], [deck1R[0], deck1R[1], wz1Bot], '#303540');
            drawQuad3D([deck1L[0], deck1L[1], wz1Bot], [deck2L[0], deck2L[1], wz2Bot], [deck2L[0], deck2L[1], wz2Bot + deckThick * 0.22], [deck1L[0], deck1L[1], wz1Bot + deckThick * 0.22], '#9ca4b4');
            drawQuad3D([deck1R[0], deck1R[1], wz1Bot], [deck2R[0], deck2R[1], wz2Bot], [deck2R[0], deck2R[1], wz2Bot + deckThick * 0.22], [deck1R[0], deck1R[1], wz1Bot + deckThick * 0.22], '#7f8796');
          };

          // Si la cámara está por debajo del tablero, el fondo inferior tapa el asfalto superior
          if (effectiveCamHeight < (wz1 + wz2) * 0.5) {
            drawDeckSurface();
            drawUndersideAndSides();
          } else {
            drawUndersideAndSides();
            drawDeckSurface();
          }

          if (h1 > 100) {
            const wallCol = isAlt ? '#5f6775' : '#4e5563';
            const railCol = isAlt ? '#e8a200' : '#f4f4f6';
            const wallHeight = railHeight * 0.52;
            const dmg = info.isOpenSpan ? (brokenRails[idx1] || {}) : {};

            if (!dmg.left) {
              const r1L = sampleTrackAt(idx1, -1.16);
              const r2L = sampleTrackAt(idx2, -1.16);
              // Muro sólido inferior + baranda superior + postes verticales
              drawQuad3D([r1L[0], r1L[1], wz1], [r2L[0], r2L[1], wz2], [r2L[0], r2L[1], wz2 + wallHeight], [r1L[0], r1L[1], wz1 + wallHeight], wallCol);
              drawQuad3D([r1L[0], r1L[1], wz1 + railHeight * 0.78], [r2L[0], r2L[1], wz2 + railHeight * 0.78], [r2L[0], r2L[1], wz2 + railHeight], [r1L[0], r1L[1], wz1 + railHeight], railCol);
              if (idx1 % 3 === 0) {
                const postNext = sampleTrackAt(idx1 + 0.35, -1.16);
                drawQuad3D([r1L[0], r1L[1], wz1], [postNext[0], postNext[1], wz1], [postNext[0], postNext[1], wz1 + railHeight], [r1L[0], r1L[1], wz1 + railHeight], '#9aa2b2');
              }
            }
            if (!dmg.right) {
              const r1R = sampleTrackAt(idx1, 1.16);
              const r2R = sampleTrackAt(idx2, 1.16);
              drawQuad3D([r1R[0], r1R[1], wz1], [r2R[0], r2R[1], wz2], [r2R[0], r2R[1], wz2 + wallHeight], [r1R[0], r1R[1], wz1 + wallHeight], wallCol);
              drawQuad3D([r1R[0], r1R[1], wz1 + railHeight * 0.78], [r2R[0], r2R[1], wz2 + railHeight * 0.78], [r2R[0], r2R[1], wz2 + railHeight], [r1R[0], r1R[1], wz1 + railHeight], railCol);
              if (idx1 % 3 === 0) {
                const postNext = sampleTrackAt(idx1 + 0.35, 1.16);
                drawQuad3D([r1R[0], r1R[1], wz1], [postNext[0], postNext[1], wz1], [postNext[0], postNext[1], wz1 + railHeight], [r1R[0], r1R[1], wz1 + railHeight], '#808898');
              }
            }
          }

          if (info.isCenterTower || info.isPortalTower) {
            const isMain = info.isCenterTower;
            const towerH = roadHalfWidth * (isMain ? 3.1 : 1.9);
            const tL = sampleTrackAt(idx1, -1.24);
            const tR = sampleTrackAt(idx1, 1.24);
            const tL2 = sampleTrackAt(idx1 + 1.4, -1.24);
            const tR2 = sampleTrackAt(idx1 + 1.4, 1.24);
            const pL = project3D(tL[0], tL[1], wz1);
            const pR = project3D(tR[0], tR[1], wz1);
            const towerCol = isMain ? '#d44028' : curbColors[0];
            const towerSideCol = shadeHex(towerCol, 0.76);

            // Columnas 3D con clipping real para que la viga superior nunca quede flotando
            const tLIn = sampleTrackAt(idx1, -1.13);
            const tLOut = sampleTrackAt(idx1, -1.35);
            const tRIn = sampleTrackAt(idx1, 1.13);
            const tROut = sampleTrackAt(idx1, 1.35);
            const tL2In = sampleTrackAt(idx1 + 1.4, -1.13);
            const tL2Out = sampleTrackAt(idx1 + 1.4, -1.35);
            const tR2In = sampleTrackAt(idx1 + 1.4, 1.13);
            const tR2Out = sampleTrackAt(idx1 + 1.4, 1.35);

            drawQuad3D([tLIn[0], tLIn[1], wz1], [tLOut[0], tLOut[1], wz1], [tLOut[0], tLOut[1], wz1 + towerH], [tLIn[0], tLIn[1], wz1 + towerH], towerCol);
            drawQuad3D([tLIn[0], tLIn[1], wz1], [tL2In[0], tL2In[1], wz2], [tL2In[0], tL2In[1], wz2 + towerH], [tLIn[0], tLIn[1], wz1 + towerH], towerSideCol);
            drawQuad3D([tLOut[0], tLOut[1], wz1], [tL2Out[0], tL2Out[1], wz2], [tL2Out[0], tL2Out[1], wz2 + towerH], [tLOut[0], tLOut[1], wz1 + towerH], towerSideCol);

            drawQuad3D([tRIn[0], tRIn[1], wz1], [tROut[0], tROut[1], wz1], [tROut[0], tROut[1], wz1 + towerH], [tRIn[0], tRIn[1], wz1 + towerH], towerCol);
            drawQuad3D([tRIn[0], tRIn[1], wz1], [tR2In[0], tR2In[1], wz2], [tR2In[0], tR2In[1], wz2 + towerH], [tRIn[0], tRIn[1], wz1 + towerH], towerSideCol);
            drawQuad3D([tROut[0], tROut[1], wz1], [tR2Out[0], tR2Out[1], wz2], [tR2Out[0], tR2Out[1], wz2 + towerH], [tROut[0], tROut[1], wz1 + towerH], towerSideCol);

            drawQuad3D(
              [tLOut[0], tLOut[1], wz1 + towerH * 0.84],
              [tROut[0], tROut[1], wz1 + towerH * 0.84],
              [tROut[0], tROut[1], wz1 + towerH * 0.96],
              [tLOut[0], tLOut[1], wz1 + towerH * 0.96],
              '#f2f4f8'
            );
            drawQuad3D(
              [tL2Out[0], tL2Out[1], wz2 + towerH * 0.84],
              [tR2Out[0], tR2Out[1], wz2 + towerH * 0.84],
              [tR2Out[0], tR2Out[1], wz2 + towerH * 0.96],
              [tL2Out[0], tL2Out[1], wz2 + towerH * 0.96],
              '#dce1ea'
            );

            if (isMain) {
              const cableW = Math.max(1, ((pL?.w || pR?.w || 10) * 0.03));
              for (const offset of [-55, -35, -18, 18, 35, 55]) {
                const anchorSeg = (((idx1 + offset) % totalSegments) + totalSegments) % totalSegments;
                const anchorElev = (trackGeometry.elevations[anchorSeg] || 0) * heightScale;
                const aL = sampleTrackAt(anchorSeg, -1.16);
                const aR = sampleTrackAt(anchorSeg, 1.16);
                drawLine3D([tL[0], tL[1], wz1 + towerH * 0.9], [aL[0], aL[1], anchorElev + railHeight], cableW, 'rgba(235, 242, 255, 0.85)');
                drawLine3D([tR[0], tR[1], wz1 + towerH * 0.9], [aR[0], aR[1], anchorElev + railHeight], cableW, 'rgba(235, 242, 255, 0.85)');
              }
            }
          }
          ctx.restore();
        }
      });
    }
  }

  // Túnel iluminado 3D con paredes verticales sólidas del piso al techo
  if (track.tunnelRange) {
    const [tStart, tEnd] = track.tunnelRange;
    const tunnelSegs = [];
    const scanStart = Math.floor(curSegFloat) - 40;
    const scanEnd = Math.floor(curSegFloat) + 220;
    const tunnelH = roadHalfWidth * 1.45;

    for (let i = scanStart; i <= scanEnd; i++) {
      const segIdx = ((i % totalSegments) + totalSegments) % totalSegments;
      if (segIdx < tStart || segIdx >= tEnd) continue;
      const p1 = sampleTrackAt(i, 0);
      const p2 = sampleTrackAt(i + 1, 0);
      const midX = (p1[0] + p2[0]) * 0.5 - camX;
      const midY = (p1[1] + p2[1]) * 0.5 - camY;
      const depthZ = midX * fwdX + midY * fwdY;
      if (depthZ < -2 || depthZ > 90) continue;
      tunnelSegs.push({
        i,
        segIdx,
        z: depthZ,
        isPortal: segIdx === tStart || segIdx === tEnd - 1
      });
    }

    tunnelSegs.sort((a, b) => b.z - a.z);
    for (const seg of tunnelSegs) {
      const { i, segIdx, isPortal } = seg;
      const isAlt = Math.floor(segIdx / 3) % 2;
      const wz1 = getInterpolatedElevation(i, heightScale);
      const wz2 = getInterpolatedElevation(i + 1, heightScale);
      const wallCol = isPortal ? '#8d96a6' : (isAlt ? '#242934' : '#2e3442');
      const outerWallCol = isPortal ? '#747d8c' : '#1b1f28';
      const roofCol = isPortal ? '#747d8c' : (isAlt ? '#151820' : '#1b1f29');

      const w1L = sampleTrackAt(i, -1.16);
      const w2L = sampleTrackAt(i + 1, -1.16);
      const w1R = sampleTrackAt(i, 1.16);
      const w2R = sampleTrackAt(i + 1, 1.16);
      const o1L = sampleTrackAt(i, -1.42);
      const o2L = sampleTrackAt(i + 1, -1.42);
      const o1R = sampleTrackAt(i, 1.42);
      const o2R = sampleTrackAt(i + 1, 1.42);

      // Paredes laterales sólidas desde el suelo hasta el techo
      drawQuad3D([o1L[0], o1L[1], wz1], [o2L[0], o2L[1], wz2], [o2L[0], o2L[1], wz2 + tunnelH], [o1L[0], o1L[1], wz1 + tunnelH], outerWallCol);
      drawQuad3D([w1L[0], w1L[1], wz1], [w2L[0], w2L[1], wz2], [w2L[0], w2L[1], wz2 + tunnelH], [w1L[0], w1L[1], wz1 + tunnelH], wallCol);
      drawQuad3D([o1R[0], o1R[1], wz1], [o2R[0], o2R[1], wz2], [o2R[0], o2R[1], wz2 + tunnelH], [o1R[0], o1R[1], wz1 + tunnelH], outerWallCol);
      drawQuad3D([w1R[0], w1R[1], wz1], [w2R[0], w2R[1], wz2], [w2R[0], w2R[1], wz2 + tunnelH], [w1R[0], w1R[1], wz1 + tunnelH], wallCol);

      // Columnas de refuerzo en portales y cada 6 segmentos
      if (isPortal || segIdx % 6 === 0) {
        const pilCol = isPortal ? '#b0b8c6' : '#3d4454';
        drawQuad3D([o1L[0], o1L[1], wz1], [w1L[0], w1L[1], wz1], [w1L[0], w1L[1], wz1 + tunnelH], [o1L[0], o1L[1], wz1 + tunnelH], pilCol);
        drawQuad3D([o1R[0], o1R[1], wz1], [w1R[0], w1R[1], wz1], [w1R[0], w1R[1], wz1 + tunnelH], [o1R[0], o1R[1], wz1 + tunnelH], pilCol);
      }

      // Techo completo apoyado sobre ambas paredes
      drawQuad3D([o1L[0], o1L[1], wz1 + tunnelH], [o2L[0], o2L[1], wz2 + tunnelH], [o2R[0], o2R[1], wz2 + tunnelH], [o1R[0], o1R[1], wz1 + tunnelH], roofCol);

      if (segIdx % 8 === 0) {
        const l1L = sampleTrackAt(i, -0.42);
        const l1R = sampleTrackAt(i, 0.42);
        const l2L = sampleTrackAt(i + 1, -0.42);
        const l2R = sampleTrackAt(i + 1, 0.42);
        drawQuad3D([l1L[0], l1L[1], wz1 + tunnelH * 0.96], [l2L[0], l2L[1], wz2 + tunnelH * 0.96], [l2R[0], l2R[1], wz2 + tunnelH * 0.96], [l1R[0], l1R[1], wz1 + tunnelH * 0.96], '#9ef6ff');
        drawQuad3D([w1L[0], w1L[1], wz1 + tunnelH * 0.42], [w2L[0], w2L[1], wz2 + tunnelH * 0.42], [w2L[0], w2L[1], wz2 + tunnelH * 0.5], [w1L[0], w1L[1], wz1 + tunnelH * 0.5], '#ffaa00');
        drawQuad3D([w1R[0], w1R[1], wz1 + tunnelH * 0.42], [w2R[0], w2R[1], wz2 + tunnelH * 0.42], [w2R[0], w2R[1], wz2 + tunnelH * 0.5], [w1R[0], w1R[1], wz1 + tunnelH * 0.5], '#ffaa00');
      }
    }
  }

  for (let i = Math.floor(curSegFloat) - 60; i <= Math.floor(curSegFloat) + 170; i++) {
    const props = trackGeometry.decorations[((i % totalSegments) + totalSegments) % totalSegments];
    if (!props) continue;
    for (const prop of props) {
      const pt = sampleTrackAt(i, prop.x);
      const proj = project3D(pt[0], pt[1], 0);
      if (!proj || proj.sx < -60 || proj.sx > CANVAS_WIDTH + 60) continue;
      const unitSize = (focalLength * roadHalfWidth * 0.15) / proj.zc;
      if (unitSize < 1.1) continue;
      renderables.push({ z: proj.zc, draw: () => drawTracksideProp(prop, proj.sx, proj.sy, unitSize, track.sceneryType, timeIndex) });
    }
  }

  for (const hazard of race.hazards) {
    let relSeg = ((hazard.z / SEGMENT_LENGTH - curSegFloat) % totalSegments + totalSegments) % totalSegments;
    if (relSeg > totalSegments / 2) relSeg -= totalSegments;
    if (Math.abs(relSeg) > 170) continue;
    const hSeg = curSegFloat + relSeg;
    const pt = sampleTrackAt(hSeg, hazard.x);
    const proj = project3D(pt[0], pt[1], getInterpolatedElevation(hSeg, heightScale));
    if (proj) {
      renderables.push({ z: proj.zc, draw: () => drawTrackHazard(proj.sx, proj.sy, proj.w, hazard) });
    }
  }

  for (const item of race.items) {
    if (item.collected) continue;
    let relSeg = ((item.z / SEGMENT_LENGTH - curSegFloat) % totalSegments + totalSegments) % totalSegments;
    if (relSeg > totalSegments / 2) relSeg -= totalSegments;
    if (Math.abs(relSeg) > 170) continue;
    const itemSeg = curSegFloat + relSeg;
    const pt = sampleTrackAt(itemSeg, item.x);
    const proj = project3D(pt[0], pt[1], getInterpolatedElevation(itemSeg, heightScale));
    if (!proj) continue;
    renderables.push({
      z: proj.zc,
      draw: () => {
        const r = (5 * followDist) / proj.zc + 1;
        drawGroundShadow(proj.sx, proj.sy, r * 1.1, r * 0.35);
        ctx.fillStyle = ['#ffd400', '#3ddc5a', '#2fd0ff'][item.type];
        ctx.beginPath();
        ctx.arc(proj.sx, proj.sy - (6 * followDist) / proj.zc, r, 0, 7);
        ctx.fill();
      }
    });
  }

  const roadScreenWidth = (focalLength * roadHalfWidth) / followDist;
  const carScaleBase = Math.min(0.45, (roadScreenWidth * 0.48) / 70.4);

  for (const rival of race.cars) {
    if (rival.out) continue;
    const rSeg = (((rival.trackPos % trackLength) + trackLength) % trackLength) / SEGMENT_LENGTH;
    const pt = sampleTrackAt(rSeg, rival.x);
    const proj = project3D(pt[0], pt[1], getInterpolatedElevation(rSeg, heightScale));
    if (!proj || proj.zc > 85) continue;
    renderables.push({
      z: proj.zc,
      draw: () => {
        const sc = (followDist / proj.zc) * carScaleBase;
        gameState.car3dPitchFactor = 0.38;
        ctx.save();
        ctx.translate(proj.sx, proj.sy);
        ctx.scale(sc, sc);
        drawCar3D(0, 0, wrapAngle(pt[2] - camHeading), rival.drsActive, rival.color);
        ctx.restore();
        gameState.car3dPitchFactor = 0.32;
        drawRivalHealthBar(proj.sx, proj.sy - 32 * sc, 36 * sc, rival.hp ?? RIVAL_MAX_HP);
      }
    });
  }

  if (race.safetyCarTimer > 0 && race.safetyCarAlpha > 0.01) {
    let relSeg = ((((race.safetyCarPos - totalProgress) / SEGMENT_LENGTH) % totalSegments) + totalSegments) % totalSegments;
    if (relSeg > totalSegments / 2) relSeg -= totalSegments;
    if (Math.abs(relSeg) < 170) {
      const scSeg = curSegFloat + relSeg;
      const pt = sampleTrackAt(scSeg, race.safetyCarX);
      const proj = project3D(pt[0], pt[1], getInterpolatedElevation(scSeg, heightScale));
      if (proj) {
        renderables.push({
          z: proj.zc,
          draw: () => {
            const sc = (followDist / proj.zc) * carScaleBase;
            gameState.car3dPitchFactor = 0.38;
            ctx.globalAlpha = race.safetyCarAlpha;
            ctx.save();
            ctx.translate(proj.sx, proj.sy);
            ctx.scale(sc, sc);
            drawCar3D(0, 0, wrapAngle(pt[2] - camHeading), false, '#c8cdd3');
            ctx.restore();
            ctx.globalAlpha = 1;
            gameState.car3dPitchFactor = 0.32;
          }
        });
      }
    }
  }

  const playerProj = project3D(carWorld[0], carWorld[1], playerElev * heightScale);
  if (playerProj) {
    const freeLightsActive = (timeIndex === 2 && gameState.lightsOn) || isInTunnel(Math.floor(race.pos / SEGMENT_LENGTH));
    renderables.push({
      z: playerProj.zc,
      draw: () => {
        if (!(race.hitFlash <= 0 || race.spinTimer > 0 || ((race.hitFlash * 12) | 0) % 2)) return;
        const sc = (followDist / playerProj.zc) * carScaleBase;
        if (freeLightsActive) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const nearPool = ctx.createRadialGradient(
            playerProj.sx, playerProj.sy - 16 * sc, 4 * sc,
            playerProj.sx, playerProj.sy - 26 * sc, 95 * sc
          );
          nearPool.addColorStop(0, 'rgba(235, 244, 255, 0.16)');
          nearPool.addColorStop(0.55, 'rgba(220, 236, 255, 0.06)');
          nearPool.addColorStop(1, 'rgba(220, 236, 255, 0)');
          ctx.fillStyle = nearPool;
          ctx.beginPath();
          ctx.arc(playerProj.sx, playerProj.sy - 26 * sc, 95 * sc, 0, Math.PI * 2);
          ctx.fill();

          const coneGrad = ctx.createLinearGradient(0, playerProj.sy - 10 * sc, 0, playerProj.sy - 105 * sc);
          coneGrad.addColorStop(0, 'rgba(245, 248, 255, 0.14)');
          coneGrad.addColorStop(1, 'rgba(230, 242, 255, 0)');
          ctx.fillStyle = coneGrad;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(playerProj.sx + side * 8 * sc, playerProj.sy - 10 * sc);
            ctx.lineTo(playerProj.sx + side * 20 * sc, playerProj.sy - 10 * sc);
            ctx.lineTo(playerProj.sx + side * 56 * sc, playerProj.sy - 105 * sc);
            ctx.lineTo(playerProj.sx + side * 6 * sc, playerProj.sy - 105 * sc);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        gameState.car3dPitchFactor = 0.38;
        ctx.save();
        ctx.translate(playerProj.sx, playerProj.sy);
        ctx.scale(sc, sc);
        drawCar3D(0, 0, wrapAngle(carHeading - camHeading) + race.visualRoll * 2.2 + race.spinAngle, race.drsActive);
        ctx.restore();
        gameState.car3dPitchFactor = 0.32;

        if (freeLightsActive || race.wetness > 0.35) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          if (freeLightsActive) {
            const carGlow = ctx.createRadialGradient(playerProj.sx, playerProj.sy - 6 * sc, 2, playerProj.sx, playerProj.sy - 6 * sc, 40 * sc);
            carGlow.addColorStop(0, 'rgba(245, 250, 255, 0.14)');
            carGlow.addColorStop(1, 'rgba(245, 250, 255, 0)');
            ctx.fillStyle = carGlow;
            ctx.beginPath();
            ctx.arc(playerProj.sx, playerProj.sy - 6 * sc, 40 * sc, 0, Math.PI * 2);
            ctx.fill();
          }
          const tailGlow = ctx.createRadialGradient(playerProj.sx, playerProj.sy + 3 * sc, 1, playerProj.sx, playerProj.sy + 3 * sc, 10 * sc);
          tailGlow.addColorStop(0, 'rgba(255, 45, 45, 0.55)');
          tailGlow.addColorStop(1, 'rgba(255, 45, 45, 0)');
          ctx.fillStyle = tailGlow;
          ctx.beginPath();
          ctx.arc(playerProj.sx, playerProj.sy + 3 * sc, 10 * sc, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    });
  }

  renderables.sort((a, b) => b.z - a.z).forEach(entry => entry.draw());
}

export function renderSideCamera(groundColors, roadColors, curbColors, timeOfDay, track, timeIndex) {
  const race = gameState.race;
  const totalSegments = gameState.totalSegments;
  const trackLength = gameState.trackLength;
  const focal = 218;
  const camHeight = 1954;
  const centerDist = 5457;
  const yAt = d => HORIZON_Y + (focal * camHeight) / d;

  const posSeg = race.pos / SEGMENT_LENGTH;
  const baseSeg = Math.floor(posSeg);
  const segFrac = posSeg - baseSeg;
  const totalProgress = (race.lap - 1) * trackLength + race.pos;

  const distNear = centerDist - ROAD_HALF_WIDTH * 1.15;
  const distFar = centerDist + ROAD_HALF_WIDTH * 1.15;
  const playerElev =
    race.fallTimer > 0
      ? race.fallZ
      : (trackGeometry.elevations[baseSeg % totalSegments] || 0) * (1 - segFrac) +
        (trackGeometry.elevations[(baseSeg + 1) % totalSegments] || 0) * segFrac;

  const elevShift = playerElev * 0.0025;
  const yNear = yAt(distNear) - elevShift;
  const yFar = yAt(distFar) - elevShift;
  const yGround = yAt(distNear) + playerElev * 0.004;
  const screenXAt = (idx, scale) => CANVAS_WIDTH / 2 + (idx - posSeg) * SEGMENT_LENGTH * scale;

  const yOffsetAt = segFloat => {
    const i0 = ((Math.floor(segFloat) % totalSegments) + totalSegments) % totalSegments;
    const i1 = (i0 + 1) % totalSegments;
    const u = segFloat - Math.floor(segFloat);
    const h = (trackGeometry.elevations[i0] || 0) * (1 - u) + (trackGeometry.elevations[i1] || 0) * u;
    return -(h - playerElev) * 0.0065;
  };

  const drawSideProps = side => {
    for (let i = baseSeg - 30; i <= baseSeg + 30; i++) {
      const props = trackGeometry.decorations[((i % totalSegments) + totalSegments) % totalSegments];
      if (!props) continue;
      for (const prop of props) {
        if ((prop.x > 0) !== (side > 0)) continue;
        const dist = centerDist - prop.x * ROAD_HALF_WIDTH;
        if (dist < 900) continue;
        const k = focal / dist;
        const sx = screenXAt(i, k);
        if (sx < -80 || sx > CANVAS_WIDTH + 80) continue;
        drawTracksideProp(prop, sx, yAt(dist) - elevShift + yOffsetAt(i), k * ROAD_HALF_WIDTH * 0.15, track.sceneryType, timeIndex);
      }
    }
  };
  drawSideProps(-1);

  const kCenter = focal / centerDist;
  const yNearIn = yAt(centerDist - ROAD_HALF_WIDTH) - elevShift;
  const yFarIn = yAt(centerDist + ROAD_HALF_WIDTH) - elevShift;

  if (track.coastal) {
    ctx.fillStyle = shadeHex('#1574b8', [1, 0.72, 0.28][timeIndex]);
    ctx.fillRect(0, HORIZON_Y, CANVAS_WIDTH, Math.max(0, yFar - HORIZON_Y));
    ctx.fillStyle = '#e2c888';
    ctx.fillRect(0, Math.max(HORIZON_Y, yFar - 8), CANVAS_WIDTH, 8);
  }

  // Pilares y estructura inferior de puente/rampa
  for (let i = baseSeg - 36; i <= baseSeg + 55; i++) {
    const sx1 = screenXAt(i, kCenter);
    const sx2 = screenXAt(i + 1, kCenter);
    if (sx2 < -40 || sx1 > CANVAS_WIDTH + 40) continue;

    const idx = ((i % totalSegments) + totalSegments) % totalSegments;
    const o1 = yOffsetAt(i);
    const o2 = yOffsetAt(i + 1);
    const h = trackGeometry.elevations[idx] || 0;
    const info = getBridgeSegmentInfo(idx, track);

    if (info.isOpenSpan && h > 150) {
      const girderH = 11;
      const groundCap = Math.min(CANVAS_HEIGHT, yGround + 22);
      if (idx % 6 === 0 && groundCap > yNear + o1) {
        const colW = Math.max(5, SEGMENT_LENGTH * kCenter * 0.65);
        ctx.fillStyle = '#5a5e68';
        ctx.fillRect(sx1, yNear + o1 + girderH * 0.5, colW, groundCap - (yNear + o1 + girderH * 0.5));
        ctx.fillStyle = '#7b8290';
        ctx.fillRect(sx1, yNear + o1 + girderH * 0.5, 2, groundCap - (yNear + o1 + girderH * 0.5));
      }
      drawPolygon([[sx1, yNear + o1], [sx2, yNear + o2], [sx2, yNear + o2 + girderH], [sx1, yNear + o1 + girderH]], '#383c46');
      drawPolygon([[sx1, yNear + o1], [sx2, yNear + o2], [sx2, yNear + o2 + 3], [sx1, yNear + o1 + 3]], '#b8beca');
    } else if (info.isRamp && h > 100) {
      const groundCap = Math.min(CANVAS_HEIGHT, yGround + 22);
      drawPolygon([[sx1, yNear + o1], [sx2, yNear + o2], [sx2, groundCap], [sx1, groundCap]], i % 2 ? '#555b66' : '#464b56');
      if (idx % 4 === 0 && groundCap > yNear + o1) {
        ctx.fillStyle = '#757c8a';
        ctx.fillRect(sx1, yNear + o1, 2, groundCap - (yNear + o1));
      }
    }
  }

  for (let i = baseSeg - 34; i <= baseSeg + 48; i++) {
    const sx1 = screenXAt(i, kCenter);
    const sx2 = screenXAt(i + 1, kCenter);
    if (sx2 < -40 || sx1 > CANVAS_WIDTH + 40) continue;

    const idx = ((i % totalSegments) + totalSegments) % totalSegments;
    const o1 = yOffsetAt(i);
    const o2 = yOffsetAt(i + 1);
    const h = trackGeometry.elevations[idx] || 0;
    const info = getBridgeSegmentInfo(idx, track);

    drawPolygon([[sx1, yFar + o1], [sx2, yFar + o2], [sx2, yNear + o2], [sx1, yNear + o1]], roadColors[0]);
    drawPolygon([[sx1, yFar + o1], [sx2, yFar + o2], [sx2, yFarIn + o2], [sx1, yFarIn + o1]], i % 2 ? curbColors[0] : curbColors[1]);
    drawPolygon([[sx1, yNearIn + o1], [sx2, yNearIn + o2], [sx2, yNear + o2], [sx1, yNear + o1]], i % 2 ? curbColors[0] : curbColors[1]);

    if (i % 2 === 0) {
      const yy = yAt(centerDist) - elevShift;
      drawPolygon(
        [[sx1, yy - 1 + o1], [sx1 + SEGMENT_LENGTH * kCenter * 0.6, yy - 1 + (o1 + o2) * 0.5], [sx1 + SEGMENT_LENGTH * kCenter * 0.6, yy + 1 + (o1 + o2) * 0.5], [sx1, yy + 1 + o1]],
        'rgba(235,235,235,.7)'
      );
    }

    if ((info.isOpenSpan || info.isRamp) && h > 150) {
      const railColor = i % 2 ? '#e8a200' : '#f4f4f6';
      const wallCol = i % 2 ? '#616875' : '#4e5461';
      // Muro sólido inferior + postes verticales + baranda superior para que no quede flotando
      drawPolygon([[sx1, yFar + o1 - 5], [sx2, yFar + o2 - 5], [sx2, yFar + o2], [sx1, yFar + o1]], wallCol);
      drawPolygon([[sx1, yFar + o1 - 9], [sx2, yFar + o2 - 9], [sx2, yFar + o2 - 6], [sx1, yFar + o1 - 6]], railColor);
      if (idx % 2 === 0) {
        ctx.fillStyle = '#9aa2b2';
        ctx.fillRect(sx1 - 1, yFar + o1 - 9, 2, 9);
      }
      if (info.isCenterTower || info.isPortalTower || (info.isOpenSpan && info.distFromCenter > 20 && info.distFromCenter % 115 === 0)) {
        const isMain = info.isCenterTower;
        const towerH = isMain ? 76 : 44;
        ctx.fillStyle = isMain ? '#d44028' : curbColors[0];
        ctx.fillRect(sx1 - 3, yFar + o1 - towerH, 6, towerH);
        ctx.fillRect(sx1 - 3, yNear + o1 - towerH, 6, towerH);
        ctx.fillStyle = '#f2f4f8';
        ctx.fillRect(sx1 - 4, yFar + o1 - towerH * 0.9, 8, yNear - yFar + 6);
      }
    }
  }

  let overheadBridge = null;
  if (gameState.bridgeCrossover && track.bridgeHeight) {
    const relLo = (((gameState.bridgeCrossover.lo - baseSeg) % totalSegments) + totalSegments) % totalSegments;
    const dLo = relLo > totalSegments / 2 ? relLo - totalSegments : relLo;
    if (Math.abs(dLo) < 42) {
      const bx = screenXAt(baseSeg + dLo, kCenter);
      const bw = 46;
      const byTop = Math.max(24, yFar - 74);
      overheadBridge = { bx, bw, byTop };
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(bx - bw / 2, yFar, bw, yNear - yFar);
      ctx.fillStyle = '#5a5e68';
      ctx.fillRect(bx - bw / 2, byTop + 10, 7, yFar - byTop - 10);
      ctx.fillRect(bx + bw / 2 - 7, byTop + 10, 7, yFar - byTop - 10);
    }
  }

  const finishRel = (((0 - baseSeg) % totalSegments) + totalSegments) % totalSegments;
  const finishSigned = finishRel > totalSegments / 2 ? finishRel - totalSegments : finishRel;
  if (Math.abs(finishSigned) < 30) {
    const sx = screenXAt(baseSeg + finishSigned, kCenter);
    const o0 = yOffsetAt(baseSeg + finishSigned);
    const cellH = (yNear - yFar) / 6;
    ctx.fillStyle = '#fff';
    ctx.fillRect(sx, yFar + o0, SEGMENT_LENGTH * kCenter * 0.9, yNear - yFar);
    ctx.fillStyle = '#111';
    for (let j = 0; j < 6; j++) {
      ctx.fillRect(sx + (j % 2) * SEGMENT_LENGTH * kCenter * 0.45, yFar + o0 + j * cellH, SEGMENT_LENGTH * kCenter * 0.45, cellH);
    }
  }

  if (race.wetness > 0.05) {
    ctx.fillStyle = hexToRgba(timeOfDay.sky[1], 0.12 * race.wetness);
    ctx.fillRect(0, yFar, CANVAS_WIDTH, yNear - yFar);
  }

  const drawList = [];
  const dPlayer = Math.max(1400, centerDist - race.playerX * ROAD_HALF_WIDTH);
  const sideLightsActive = (timeOfDay.hasHeadlights && gameState.lightsOn) || isInTunnel(baseSeg);
  drawList.push({
    d: dPlayer,
    draw: () => {
      const sc = Math.min(1.15, (0.62 * centerDist) / dPlayer);
      const carX = CANVAS_WIDTH / 2;
      const carY = yAt(dPlayer) - elevShift;
      const fwdDir = Math.cos(race.headingOffset) >= 0 ? 1 : -1;

      if (sideLightsActive) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const coneGrad = ctx.createLinearGradient(carX + fwdDir * 24 * sc, 0, carX + fwdDir * 135 * sc, 0);
        coneGrad.addColorStop(0, 'rgba(245, 248, 255, 0.16)');
        coneGrad.addColorStop(1, 'rgba(230, 242, 255, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(carX + fwdDir * 24 * sc, carY - 12 * sc);
        ctx.lineTo(carX + fwdDir * 135 * sc, carY - 26 * sc);
        ctx.lineTo(carX + fwdDir * 135 * sc, carY + 12 * sc);
        ctx.lineTo(carX + fwdDir * 24 * sc, carY - 2 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(carX, carY);
      ctx.scale(sc, sc);
      drawCar3D(0, 0, Math.PI / 2 + race.headingOffset + race.visualRoll * 2.2 + race.spinAngle, race.drsActive);
      ctx.restore();

      if (sideLightsActive || race.wetness > 0.35) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (sideLightsActive) {
          const carGlow = ctx.createRadialGradient(carX, carY - 8 * sc, 3, carX, carY - 8 * sc, 44 * sc);
          carGlow.addColorStop(0, 'rgba(245, 250, 255, 0.15)');
          carGlow.addColorStop(1, 'rgba(245, 250, 255, 0)');
          ctx.fillStyle = carGlow;
          ctx.beginPath();
          ctx.arc(carX, carY - 8 * sc, 44 * sc, 0, Math.PI * 2);
          ctx.fill();
        }
        const tailGlow = ctx.createRadialGradient(carX - fwdDir * 28 * sc, carY - 10 * sc, 1, carX - fwdDir * 28 * sc, carY - 10 * sc, 10 * sc);
        tailGlow.addColorStop(0, 'rgba(255, 45, 45, 0.55)');
        tailGlow.addColorStop(1, 'rgba(255, 45, 45, 0)');
        ctx.fillStyle = tailGlow;
        ctx.beginPath();
        ctx.arc(carX - fwdDir * 28 * sc, carY - 10 * sc, 10 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  });

  for (const rival of race.cars) {
    if (rival.out) continue;
    const df = ((rival.trackPos - totalProgress + trackLength / 2) % trackLength + trackLength) % trackLength - trackLength / 2;
    const dist = Math.max(1400, centerDist - rival.x * ROAD_HALF_WIDTH);
    const sx = CANVAS_WIDTH / 2 + (df * focal) / dist;
    if (sx < -90 || sx > CANVAS_WIDTH + 90) continue;
    const rSeg = posSeg + df / SEGMENT_LENGTH;
    drawList.push({
      d: dist,
      draw: () => {
        const sc = (0.56 * centerDist) / dist;
        ctx.save();
        ctx.translate(sx, yAt(dist) - elevShift + yOffsetAt(rSeg));
        ctx.scale(sc, sc);
        drawCar3D(0, 0, Math.PI / 2, rival.drsActive, rival.color);
        ctx.restore();
      }
    });
  }

  for (const item of race.items) {
    if (item.collected) continue;
    const df = ((item.z - race.pos + trackLength / 2) % trackLength + trackLength) % trackLength - trackLength / 2;
    const dist = centerDist - item.x * ROAD_HALF_WIDTH;
    const sx = CANVAS_WIDTH / 2 + (df * focal) / dist;
    if (sx < -20 || sx > CANVAS_WIDTH + 20) continue;
    const itemSeg = posSeg + df / SEGMENT_LENGTH;
    drawList.push({
      d: dist,
      draw: () => {
        const sy = yAt(dist) - elevShift + yOffsetAt(itemSeg);
        drawGroundShadow(sx, sy, 6, 2);
        ctx.fillStyle = ['#ffd400', '#3ddc5a', '#2fd0ff'][item.type];
        ctx.beginPath();
        ctx.arc(sx, sy - 5, 5, 0, 7);
        ctx.fill();
      }
    });
  }

  drawList.sort((a, b) => b.d - a.d).forEach(entry => entry.draw());

  if (overheadBridge) {
    const { bx, bw, byTop } = overheadBridge;
    ctx.fillStyle = '#383c46';
    ctx.fillRect(bx - bw / 2 - 4, byTop, bw + 8, 12);
    ctx.fillStyle = '#e8a200';
    ctx.fillRect(bx - bw / 2 - 4, byTop - 4, bw + 8, 4);
    ctx.fillStyle = '#d44028';
    ctx.fillRect(bx - 3, byTop - 42, 6, 42);
    ctx.fillStyle = '#5a5e68';
    ctx.fillRect(bx - bw / 2, byTop + 12, 7, yNear - byTop);
    ctx.fillRect(bx + bw / 2 - 7, byTop + 12, 7, yNear - byTop);
  }
  drawSideProps(1);
}

export function renderTopDownCamera(groundColors, roadColors, curbColors, timeOfDay, track) {
  const race = gameState.race;
  const totalSegments = gameState.totalSegments;
  const trackLength = gameState.trackLength;
  const mapZoom = 26;
  const camScreenX = CANVAS_WIDTH / 2;
  const camScreenY = CANVAS_HEIGHT * 0.64;
  const segFloat = race.pos / SEGMENT_LENGTH;
  const segBase = Math.floor(segFloat);
  const segFrac = segFloat - segBase;
  const halfWidth = 10 * gameState.mapMetersPerSeg;
  const totalProgress = (race.lap - 1) * trackLength + race.pos;

  const getPt = i => {
    const idx = ((i % totalSegments) + totalSegments) % totalSegments;
    return [trackGeometry.centerX[idx], trackGeometry.centerY[idx]];
  };

  const ptA = getPt(segBase);
  const ptB = getPt(segBase + 1);
  const centerX = ptA[0] + (ptB[0] - ptA[0]) * segFrac;
  const centerY = ptA[1] + (ptB[1] - ptA[1]) * segFrac;
  const tangent = Math.atan2(ptB[1] - ptA[1], ptB[0] - ptA[0]);

  const carX = centerX - Math.sin(tangent) * race.playerX * halfWidth;
  const carY = centerY + Math.cos(tangent) * race.playerX * halfWidth;
  const phi = tangent + race.headingOffset;
  const rotAngle = -Math.PI / 2 - phi;
  const cosR = Math.cos(rotAngle);
  const sinR = Math.sin(rotAngle);

  const toScreen = (mx, my) => {
    const dx = (mx - carX) * mapZoom;
    const dy = (my - carY) * mapZoom;
    return [camScreenX + dx * cosR - dy * sinR, camScreenY + dx * sinR + dy * cosR];
  };

  const atSeg = (f, latOff) => {
    const i = Math.floor(f);
    const u = f - i;
    const a = getPt(i);
    const b = getPt(i + 1);
    const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return [a[0] + (b[0] - a[0]) * u - Math.sin(t) * latOff * halfWidth, a[1] + (b[1] - a[1]) * u + Math.cos(t) * latOff * halfWidth, t];
  };

  ctx.fillStyle = groundColors[0];
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Paso inferior del cruce en 8
  if (gameState.bridgeCrossover && track.bridgeHeight) {
    const loStart = gameState.bridgeCrossover.lo - 110;
    const loEnd = gameState.bridgeCrossover.lo + 110;
    ctx.save();
    ctx.translate(camScreenX, camScreenY);
    ctx.rotate(rotAngle);
    ctx.scale(mapZoom, mapZoom);
    ctx.translate(-carX, -carY);
    ctx.lineJoin = 'round';
    const traceLo = () => {
      ctx.beginPath();
      for (let i = loStart; i <= loEnd; i++) {
        const pt = getPt(i);
        i === loStart ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1]);
      }
    };
    traceLo();
    ctx.lineWidth = 2.4 * halfWidth;
    ctx.strokeStyle = curbColors[0];
    ctx.stroke();
    ctx.setLineDash([0.5, 0.5]);
    ctx.strokeStyle = curbColors[1];
    ctx.stroke();
    ctx.setLineDash([]);
    traceLo();
    ctx.lineWidth = 2 * halfWidth;
    ctx.strokeStyle = roadColors[0];
    ctx.stroke();
    traceLo();
    ctx.lineWidth = 0.07;
    ctx.setLineDash([0.9, 1.5]);
    ctx.strokeStyle = 'rgba(235,235,235,.75)';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Asfalto principal
  ctx.save();
  ctx.translate(camScreenX, camScreenY);
  ctx.rotate(rotAngle);
  ctx.scale(mapZoom, mapZoom);
  ctx.translate(-carX, -carY);
  ctx.lineJoin = 'round';
  const r0 = segBase - 70;
  const r1 = segBase + 160;
  const traceMain = () => {
    ctx.beginPath();
    for (let i = r0; i <= r1; i++) {
      const pt = getPt(i);
      i === r0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1]);
    }
  };
  traceMain();
  ctx.lineWidth = 2.4 * halfWidth;
  ctx.strokeStyle = curbColors[0];
  ctx.stroke();
  ctx.setLineDash([0.5, 0.5]);
  ctx.strokeStyle = curbColors[1];
  ctx.stroke();
  ctx.setLineDash([]);
  traceMain();
  ctx.lineWidth = 2 * halfWidth;
  ctx.strokeStyle = roadColors[0];
  ctx.stroke();
  traceMain();
  ctx.lineWidth = 0.07;
  ctx.setLineDash([0.9, 1.5]);
  ctx.strokeStyle = 'rgba(235,235,235,.75)';
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Zona de boxes y salidas auxiliares visibles en vista cenital
  const pitEntry = gameState.pitEntrySegment;
  const pitInner = [];
  const pitOuter = [];
  const pitGarage = [];
  for (let z = 0; z <= 200; z += 2) {
    const segIdx = (pitEntry + z) % totalSegments;
    const rel = (((segIdx - segBase) % totalSegments) + totalSegments) % totalSegments;
    const signed = rel > totalSegments / 2 ? rel - totalSegments : rel;
    if (signed < -75 || signed > 165) continue;
    const ramp = Math.min(1, z / 110, (200 - z) / 30);
    const a = 1 + 0.18 * ramp;
    const o = a + 0.85 * ramp;
    const pIn = atSeg(pitEntry + z, a);
    const pOut = atSeg(pitEntry + z, o);
    const pGar = atSeg(pitEntry + z, o + 0.55);
    pitInner.push({ sp: toScreen(pIn[0], pIn[1]), z, ramp });
    pitOuter.push({ sp: toScreen(pOut[0], pOut[1]), z });
    pitGarage.push({ sp: toScreen(pGar[0], pGar[1]), z });
  }
  if (pitInner.length > 1) {
    ctx.fillStyle = '#3a3a40';
    ctx.beginPath();
    pitInner.forEach((pt, idx) => (idx ? ctx.lineTo(pt.sp[0], pt.sp[1]) : ctx.moveTo(pt.sp[0], pt.sp[1])));
    for (let i = pitOuter.length - 1; i >= 0; i--) ctx.lineTo(pitOuter[i].sp[0], pitOuter[i].sp[1]);
    ctx.closePath();
    ctx.fill();

    // Línea blanca de carril de boxes
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let drawingWhite = false;
    for (const pt of pitInner) {
      if (pt.ramp > 0.85) {
        drawingWhite ? ctx.lineTo(pt.sp[0], pt.sp[1]) : ctx.moveTo(pt.sp[0], pt.sp[1]);
        drawingWhite = true;
      } else {
        drawingWhite = false;
      }
    }
    ctx.stroke();

    // Zona amarilla de parada en boxes (128..158) y garajes de escuderías
    for (let i = 0; i < pitInner.length - 1; i++) {
      const z = pitInner[i].z;
      if (z >= 128 && z <= 158) {
        drawPolygon(
          [pitInner[i].sp, pitInner[i + 1].sp, pitOuter[i + 1].sp, pitOuter[i].sp],
          z % 4 === 0 ? '#ffd400' : 'rgba(255, 212, 0, 0.45)'
        );
      }
      if (z >= 95 && z <= 175) {
        drawPolygon(
          [pitOuter[i].sp, pitOuter[i + 1].sp, pitGarage[i + 1].sp, pitGarage[i].sp],
          ['#c33', '#36c', '#3a3', '#e90'][Math.floor(z / 6) % 4]
        );
      }
    }
  }

  for (const aux of trackGeometry.auxExits) {
    const auxInner = [];
    const auxOuter = [];
    for (let z = 0; z <= aux.length; z += 4) {
      const segIdx = (aux.start + z) % totalSegments;
      const rel = (((segIdx - segBase) % totalSegments) + totalSegments) % totalSegments;
      const signed = rel > totalSegments / 2 ? rel - totalSegments : rel;
      if (signed < -75 || signed > 165) continue;
      const ramp = Math.min(1, z / 12);
      const a = aux.side * (1.02 + 0.08 * ramp);
      const o = aux.side * (1.02 + 0.92 * ramp);
      const pIn = atSeg(aux.start + z, a);
      const pOut = atSeg(aux.start + z, o);
      auxInner.push(toScreen(pIn[0], pIn[1]));
      auxOuter.push(toScreen(pOut[0], pOut[1]));
    }
    if (auxInner.length > 1) {
      ctx.fillStyle = '#3a3a40';
      ctx.beginPath();
      auxInner.forEach((pt, idx) => (idx ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1])));
      for (let i = auxOuter.length - 1; i >= 0; i--) ctx.lineTo(auxOuter[i][0], auxOuter[i][1]);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Línea de meta (nivel suelo)
  const finishRel = (((0 - segBase) % totalSegments) + totalSegments) % totalSegments;
  const rl = finishRel > totalSegments / 2 ? finishRel - totalSegments : finishRel;
  if (rl > -70 && rl < 160) {
    const q1 = atSeg(segBase + rl, -1);
    const q2 = atSeg(segBase + rl, 1);
    const a1 = toScreen(q1[0], q1[1]);
    const a2 = toScreen(q2[0], q2[1]);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(a1[0], a1[1]);
    ctx.lineTo(a2[0], a2[1]);
    ctx.stroke();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Decoración lateral (nivel suelo: se dibuja debajo del puente elevado)
  const topPropColors = ['#1d6b2e', '#9a6a3c', '#7d7d86', '#5a6275', '#cfe0ea', '#2fa24a', '#c4452a', '#2b2125'];
  const shadow = gameState.shadowConfig || { dx: 0, dy: 0, a: 0.3 };
  for (let i = segBase - 60; i <= segBase + 150; i++) {
    const props = trackGeometry.decorations[((i % totalSegments) + totalSegments) % totalSegments];
    if (!props) continue;
    for (const prop of props) {
      const q = atSeg(i, prop.x);
      const sp = toScreen(q[0], q[1]);
      if (sp[0] < -20 || sp[0] > CANVAS_WIDTH + 20 || sp[1] < -20 || sp[1] > CANVAS_HEIGHT + 20) continue;
      if (prop.type === 9) {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.25, shadow.a) + ')';
        ctx.fillRect(sp[0] - 8 + shadow.dx * 0.25, sp[1] - 5 + 3 + shadow.dy * 0.25, 16, 10);
        ctx.fillStyle = '#8a2a2a';
        ctx.fillRect(sp[0] - 8, sp[1] - 5, 16, 10);
      } else if (track.sceneryType === 3) {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.25, shadow.a) + ')';
        ctx.fillRect(sp[0] - 6 + shadow.dx * 0.3, sp[1] - 6 + 3 + shadow.dy * 0.3, 12, 12);
        ctx.fillStyle = topPropColors[3];
        ctx.fillRect(sp[0] - 6, sp[1] - 6, 12, 12);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.22, shadow.a) + ')';
        ctx.beginPath();
        ctx.arc(sp[0] + shadow.dx * 0.25, sp[1] + 2.5 + shadow.dy * 0.25, 5.5, 0, 7);
        ctx.fill();
        ctx.fillStyle = topPropColors[track.sceneryType];
        ctx.beginPath();
        ctx.arc(sp[0], sp[1], 5.5, 0, 7);
        ctx.fill();
      }
    }
  }

  const isSegOnBridge = segFloat => {
    const idx = ((Math.floor(segFloat) % totalSegments) + totalSegments) % totalSegments;
    return Boolean(track.bridgeHeight && (trackGeometry.elevations[idx] || 0) >= 300);
  };

  const drawTopDownItems = onBridgePass => {
    for (const item of race.items) {
      if (item.collected) continue;
      let rel = ((item.z / SEGMENT_LENGTH - segFloat) % totalSegments + totalSegments) % totalSegments;
      if (rel > totalSegments / 2) rel -= totalSegments;
      if (rel < -60 || rel > 150) continue;
      const itemSeg = segFloat + rel;
      if (isSegOnBridge(itemSeg) !== onBridgePass) continue;
      const q = atSeg(itemSeg, item.x);
      const p2 = toScreen(q[0], q[1]);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.arc(p2[0] + 1.5, p2[1] + 2, 4.5, 0, 7);
      ctx.fill();
      ctx.fillStyle = ['#ffd400', '#3ddc5a', '#2fd0ff'][item.type];
      ctx.beginPath();
      ctx.arc(p2[0], p2[1], 4.5, 0, 7);
      ctx.fill();
    }
  };

  const drawTopDownCars = onBridgePass => {
    for (const rival of race.cars) {
      if (rival.out) {
        if (rival.wreckTimer > 0 && rival.trackPos !== -1e9) {
          let rel = (((rival.trackPos - totalProgress) / SEGMENT_LENGTH) % totalSegments + totalSegments) % totalSegments;
          if (rel > totalSegments / 2) rel -= totalSegments;
          if (rel >= -60 && rel <= 150) {
            const wSeg = segFloat + rel;
            if (isSegOnBridge(wSeg) === onBridgePass) {
              const q = atSeg(wSeg, rival.x);
              const p2 = toScreen(q[0], q[1]);
              drawTopDownCrane(p2[0], p2[1], q[2] + rotAngle + Math.PI / 2, rival.color);
            }
          }
        }
        continue;
      }
      let rel = (((rival.trackPos - totalProgress) / SEGMENT_LENGTH) % totalSegments + totalSegments) % totalSegments;
      if (rel > totalSegments / 2) rel -= totalSegments;
      if (rel < -60 || rel > 150) continue;
      const rSeg = segFloat + rel;
      if (isSegOnBridge(rSeg) !== onBridgePass) continue;
      const q = atSeg(rSeg, rival.x);
      const p2 = toScreen(q[0], q[1]);
      drawTopDownCar(p2[0], p2[1], q[2] + rotAngle + Math.PI / 2, rival.color, 0.9);
    }

    if (race.safetyCarTimer > 0 && race.safetyCarAlpha > 0.01) {
      let rel = ((((race.safetyCarPos - totalProgress) / SEGMENT_LENGTH) % totalSegments) + totalSegments) % totalSegments;
      if (rel > totalSegments / 2) rel -= totalSegments;
      const scSeg = segFloat + rel;
      if (rel > -60 && rel < 150 && isSegOnBridge(scSeg) === onBridgePass) {
        const q = atSeg(scSeg, race.safetyCarX);
        const p2 = toScreen(q[0], q[1]);
        ctx.globalAlpha = race.safetyCarAlpha;
        drawTopDownCar(p2[0], p2[1], q[2] + rotAngle + Math.PI / 2, '#ff9d00', 1.05);
        ctx.globalAlpha = 1;
      }
    }
  };

  const curElev = trackGeometry.elevations[segBase % totalSegments] || 0;
  const playerOnBridge = Boolean((track.bridgeHeight && curElev >= 300) || race.fallTimer > 0);
  const playerScale =
    race.fallTimer > 0
      ? Math.max(0.55, 0.55 + 0.45 * (race.fallZ / (track.bridgeHeight || 6000)))
      : (track.bridgeHeight && curElev > 300 ? 1 + 0.14 * (curElev / track.bridgeHeight) : 1);

  const drawTopDownPlayer = () => {
    if (timeOfDay.hasHeadlights && gameState.lightsOn) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const carGlow = ctx.createRadialGradient(camScreenX, camScreenY - 4, 4, camScreenX, camScreenY - 4, 34);
      carGlow.addColorStop(0, 'rgba(240, 248, 255, 0.16)');
      carGlow.addColorStop(1, 'rgba(240, 248, 255, 0)');
      ctx.fillStyle = carGlow;
      ctx.beginPath();
      ctx.arc(camScreenX, camScreenY - 4, 34, 0, Math.PI * 2);
      ctx.fill();

      const gl = ctx.createLinearGradient(0, camScreenY - 12, 0, camScreenY - 110);
      gl.addColorStop(0, 'rgba(240, 248, 255, 0.16)');
      gl.addColorStop(1, 'rgba(240, 248, 255, 0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.moveTo(camScreenX - 7, camScreenY - 20);
      ctx.lineTo(camScreenX - 40, camScreenY - 110);
      ctx.lineTo(camScreenX + 40, camScreenY - 110);
      ctx.lineTo(camScreenX + 7, camScreenY - 20);
      ctx.fill();
      ctx.restore();
    }

    if (race.hitFlash <= 0 || race.spinTimer > 0 || ((race.hitFlash * 12) | 0) % 2) {
      drawTopDownCar(
        camScreenX,
        camScreenY,
        race.spinAngle + race.visualRoll * 0.8,
        race.drsActive ? '#18c070' : '#e10600',
        playerScale
      );
    }
  };

  // Capa inferior (debajo del puente elevado)
  drawTopDownItems(false);
  drawTopDownCars(false);
  if (!playerOnBridge) drawTopDownPlayer();

  // Sombra proyectada del puente sobre el suelo/vía inferior
  const bridgeCenterInfo = getBridgeSegmentInfo(segBase, track);
  if (track.bridgeHeight && (gameState.bridgeCrossover || track.bridgeSpan)) {
    const spanCenter = gameState.bridgeCrossover
      ? gameState.bridgeCrossover.hi
      : Math.floor((track.bridgeSpan.start + track.bridgeSpan.end) / 2);
    const spanRadius = gameState.bridgeCrossover ? 280 : Math.floor((track.bridgeSpan.end - track.bridgeSpan.start) / 2) + 140;

    const shadowPts = [];
    for (let i = spanCenter - spanRadius; i <= spanCenter + spanRadius; i += 2) {
      const idx = ((i % totalSegments) + totalSegments) % totalSegments;
      const hRatio = (trackGeometry.elevations[idx] || 0) / track.bridgeHeight;
      if (hRatio > 0.08) {
        const q = getPt(idx);
        shadowPts.push({ sp: toScreen(q[0], q[1]), hRatio });
      }
    }
    if (shadowPts.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let j = 0; j < shadowPts.length - 1; j++) {
        const a = shadowPts[j];
        const b = shadowPts[j + 1];
        ctx.strokeStyle = 'rgba(0,0,0,' + (0.38 * a.hRatio) + ')';
        ctx.lineWidth = 2.4 * halfWidth * mapZoom;
        ctx.beginPath();
        ctx.moveTo(a.sp[0] + 24 * a.hRatio, a.sp[1] + 20 * a.hRatio);
        ctx.lineTo(b.sp[0] + 24 * b.hRatio, b.sp[1] + 20 * b.hRatio);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Tablero elevado del puente con paralaje cenital
  if (track.bridgeHeight && (gameState.bridgeCrossover || track.bridgeSpan)) {
    const spanCenter = gameState.bridgeCrossover
      ? gameState.bridgeCrossover.hi
      : Math.floor((track.bridgeSpan.start + track.bridgeSpan.end) / 2);
    const spanRadius = gameState.bridgeCrossover ? 260 : Math.floor((track.bridgeSpan.end - track.bridgeSpan.start) / 2) + 120;

    const deckPts = [];
    for (let i = spanCenter - spanRadius; i <= spanCenter + spanRadius; i += 2) {
      const idx = ((i % totalSegments) + totalSegments) % totalSegments;
      const hRatio = (trackGeometry.elevations[idx] || 0) / track.bridgeHeight;
      if (hRatio > 0.05) {
        const q = getPt(idx);
        const sp = toScreen(q[0], q[1]);
        const lift = 1 + 0.24 * hRatio;
        deckPts.push({
          x: camScreenX + (sp[0] - camScreenX) * lift - 6 * hRatio,
          y: camScreenY + (sp[1] - camScreenY) * lift - 10 * hRatio,
          w: halfWidth * mapZoom * lift
        });
      }
    }
    if (deckPts.length > 1) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (let j = 0; j < deckPts.length - 1; j++) {
        const p1 = deckPts[j];
        const p2 = deckPts[j + 1];
        ctx.strokeStyle = '#d4d8e0';
        ctx.lineWidth = p1.w * 2.55;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      for (let j = 0; j < deckPts.length - 1; j++) {
        const p1 = deckPts[j];
        const p2 = deckPts[j + 1];
        ctx.strokeStyle = j % 2 ? curbColors[0] : curbColors[1];
        ctx.lineWidth = p1.w * 2.25;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.lineCap = 'round';
      for (let j = 0; j < deckPts.length - 1; j++) {
        const p1 = deckPts[j];
        const p2 = deckPts[j + 1];
        ctx.strokeStyle = shadeHex(roadColors[0], 1.15);
        ctx.lineWidth = p1.w * 1.95;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Túnel en vista cenital
  if (track.tunnelRange) {
    const [tStart, tEnd] = track.tunnelRange;
    ctx.save();
    ctx.translate(camScreenX, camScreenY);
    ctx.rotate(rotAngle);
    ctx.scale(mapZoom, mapZoom);
    ctx.translate(-carX, -carY);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let started = false;
    for (let i = r0; i <= r1; i++) {
      const idx = ((i % totalSegments) + totalSegments) % totalSegments;
      if (idx >= tStart && idx <= tEnd) {
        const pt = getPt(i);
        if (!started) { ctx.moveTo(pt[0], pt[1]); started = true; }
        else ctx.lineTo(pt[0], pt[1]);
      } else {
        started = false;
      }
    }
    ctx.lineWidth = 2.55 * halfWidth;
    ctx.strokeStyle = 'rgba(20, 26, 38, 0.78)';
    ctx.stroke();
    ctx.lineWidth = 0.25 * halfWidth;
    ctx.setLineDash([1.2, 2.2]);
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.75)';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Capa superior (encima del puente elevado)
  drawTopDownItems(true);
  drawTopDownCars(true);
  if (playerOnBridge) drawTopDownPlayer();

  // Indicador de altura cuando el jugador está sobre el tramo elevado del puente
  if (bridgeCenterInfo.hasBridge && bridgeCenterInfo.isOpenSpan) {
    const curElev = trackGeometry.elevations[segBase % totalSegments] || 0;
    const heightRatio = Math.max(0, Math.min(1, curElev / (track.bridgeHeight || 1)));

    // Sombra del auto sobre el tablero del puente: círculo oscuro desplazado
    const shadowOffsetX = 10 * heightRatio;
    const shadowOffsetY = 14 * heightRatio;
    ctx.save();
    ctx.globalAlpha = 0.35 * heightRatio;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(camScreenX + shadowOffsetX, camScreenY + shadowOffsetY, 10 * playerScale, 16 * playerScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Etiqueta de altura discreta en la esquina superior izquierda del auto
    const altitudeMeters = Math.round(curElev / 100);
    ctx.save();
    ctx.font = 'bold 9px "Courier New"';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(camScreenX - 18, camScreenY - 36, 36, 12);
    ctx.fillStyle = '#fff';
    ctx.fillText('+' + altitudeMeters + 'm', camScreenX, camScreenY - 27);
    ctx.textAlign = 'left';
    ctx.restore();
  }
}

export function renderChaseCamera(groundColors, roadColors, curbColors, timeOfDay, track, timeIndex, horizonY, groundElevation, lightGlowList) {
  const race = gameState.race;
  const totalSegments = gameState.totalSegments;
  const trackLength = gameState.trackLength;
  const pitEntry = gameState.pitEntrySegment;
  const camMode = gameState.cameraMode;
  const camDir = camMode === 1 ? -race.cameraDir : race.cameraDir;

  const camHeight = camMode === 4 ? 2400 : CAMERA_HEIGHT;
  const zOffset = camMode === 4 ? 1500 : 800;
  const baseIdx = Math.floor(race.pos / SEGMENT_LENGTH);
  const segSubOffset = race.pos % SEGMENT_LENGTH;
  const directionalOffset = camDir > 0 ? segSubOffset : SEGMENT_LENGTH - segSubOffset;
  const carElev = race.fallTimer > 0 ? race.fallZ : groundElevation;
  const camY = camHeight + carElev;

  let accumX = 0;
  let dx = camDir > 0
    ? -trackGeometry.curvatures[baseIdx % totalSegments] * (directionalOffset / SEGMENT_LENGTH)
    : trackGeometry.curvatures[baseIdx % totalSegments] * (directionalOffset / SEGMENT_LENGTH);

  const projectedSegs = [];
  const drawCount = track.bridgeHeight ? BRIDGE_DRAW_DISTANCE : BASE_DRAW_DISTANCE;
  const projScaleY = (CANVAS_HEIGHT - HORIZON_Y) / 1.1;

  for (let n = 0; n < drawCount; n++) {
    const sg = camDir > 0 ? (baseIdx + n) % totalSegments : (((baseIdx - n) % totalSegments) + totalSegments) % totalSegments;
    const z1 = n * SEGMENT_LENGTH - directionalOffset + zOffset;
    const z2 = z1 + SEGMENT_LENGTH;
    const s1 = CAMERA_DEPTH / z1;
    const s2 = CAMERA_DEPTH / z2;
    const cx = camDir * race.playerX * ROAD_HALF_WIDTH;
    const e1 = camDir > 0 ? trackGeometry.elevations[sg] : trackGeometry.elevations[(sg + 1) % totalSegments];
    const e2 = camDir > 0 ? trackGeometry.elevations[(sg + 1) % totalSegments] : trackGeometry.elevations[sg];

    projectedSegs.push({
      i: camDir > 0 ? baseIdx + n : sg,
      x1: CANVAS_WIDTH / 2 + (s1 * (accumX - cx) * CANVAS_WIDTH) / 2,
      y1: horizonY + s1 * (camY - e1) * projScaleY,
      w1: (s1 * ROAD_HALF_WIDTH * CANVAS_WIDTH) / 2,
      e1,
      s1,
      x2: CANVAS_WIDTH / 2 + (s2 * (accumX + dx - cx) * CANVAS_WIDTH) / 2,
      y2: horizonY + s2 * (camY - e2) * projScaleY,
      w2: (s2 * ROAD_HALF_WIDTH * CANVAS_WIDTH) / 2,
      e2,
      s2
    });
    accumX += dx;
    dx += camDir * trackGeometry.curvatures[sg];
  }

  // Agrupar rivales, ítems y peligros por segmento proyectado
  const rivalsBySlice = {};
  const itemsBySlice = {};
  const hazardsBySlice = {};
  const totalProgress = (race.lap - 1) * trackLength + race.pos;

  for (const rival of race.cars) {
    if (rival.out) continue;
    const diff = camDir * (rival.trackPos - totalProgress);
    if (diff <= 0) continue;
    const dz = (diff % trackLength) + directionalOffset;
    const slice = Math.floor(dz / SEGMENT_LENGTH);
    if (slice > 0 && slice < drawCount - 1) {
      (rivalsBySlice[slice] = rivalsBySlice[slice] || []).push({ rival, frac: (dz % SEGMENT_LENGTH) / SEGMENT_LENGTH });
    }
  }

  // Autos accidentados en pista (rival.out = true pero wreckTimer > 0)
  const wrecksBySlice = {};
  for (const rival of race.cars) {
    if (!rival.out || !(rival.wreckTimer > 0) || rival.trackPos === -1e9) continue;
    const diff = camDir * (rival.trackPos - totalProgress);
    if (diff <= 0) continue;
    const dz = (diff % trackLength) + directionalOffset;
    const slice = Math.floor(dz / SEGMENT_LENGTH);
    if (slice > 0 && slice < drawCount - 1) {
      (wrecksBySlice[slice] = wrecksBySlice[slice] || []).push({ rival, frac: (dz % SEGMENT_LENGTH) / SEGMENT_LENGTH });
    }
  }  for (const item of race.items) {
    if (item.collected) continue;
    const dz = (((item.z - race.pos) * camDir) % trackLength + trackLength) % trackLength + directionalOffset;
    const slice = Math.floor(dz / SEGMENT_LENGTH);
    if (slice > 0 && slice < drawCount - 1) {
      (itemsBySlice[slice] = itemsBySlice[slice] || []).push({ item, frac: (dz % SEGMENT_LENGTH) / SEGMENT_LENGTH });
    }
  }

  for (const hazard of race.hazards) {
    const dz = (((hazard.z - race.pos) * camDir) % trackLength + trackLength) % trackLength + directionalOffset;
    const slice = Math.floor(dz / SEGMENT_LENGTH);
    if (slice > 0 && slice < drawCount - 1) {
      (hazardsBySlice[slice] = hazardsBySlice[slice] || []).push({ hazard, frac: (dz % SEGMENT_LENGTH) / SEGMENT_LENGTH });
    }
  }

  if (race.safetyCarTimer > 0 && race.safetyCarAlpha > 0.01 && camDir > 0) {
    const dz = (((race.safetyCarPos - totalProgress) % trackLength) + trackLength) % trackLength + directionalOffset;
    const slice = Math.floor(dz / SEGMENT_LENGTH);
    if (slice > 0 && slice < drawCount - 1) {
      (rivalsBySlice[slice] = rivalsBySlice[slice] || []).push({
        rival: { x: race.safetyCarX, color: '#ff9d00', isSafetyCar: true, alpha: race.safetyCarAlpha },
        frac: (dz % SEGMENT_LENGTH) / SEGMENT_LENGTH
      });
    }
  }

  for (let n = drawCount - 1; n >= 0; n--) {
    const p = projectedSegs[n];
    const isAlt = Math.floor(p.i / 3) % 2;
    const segIdx = ((p.i % totalSegments) + totalSegments) % totalSegments;

    const bk1 = (trackGeometry.banking[segIdx] || 0) * 0.14;
    const bk2 = (trackGeometry.banking[(segIdx + 1) % totalSegments] || 0) * 0.14;
    const x1b = p.x1 + p.w1 * bk1;
    const x2b = p.x2 + p.w2 * bk2;

    const bridgeInfo = getBridgeSegmentInfo(segIdx, track);
    const onBridge = bridgeInfo.isOpenSpan && p.e1 > 200;
    const onRamp = !onBridge && bridgeInfo.hasBridge && (p.e1 > 40 || p.e2 > 40);

    const yGround1 = horizonY + p.s1 * camY * projScaleY;
    const yGround2 = horizonY + p.s2 * camY * projScaleY;
    const roadVisible = p.y1 > p.y2;
    const isBridgeSilhouette = (onBridge || (onRamp && p.e2 >= p.e1 - 15)) && p.e1 > 200;

    if (!roadVisible && !isBridgeSilhouette) {
      if ((onBridge || onRamp) && yGround1 > yGround2) {
        ctx.fillStyle = shadeHex(groundColors[isAlt ? 1 : 2], 0.8);
        ctx.fillRect(0, yGround2, CANVAS_WIDTH, yGround1 - yGround2 + 1);
      }
      continue;
    }

    // Suelo, mar bajo el puente o terraplén
    if (!onBridge && !onRamp) {
      ctx.fillStyle = groundColors[isAlt ? 1 : 2];
      ctx.fillRect(0, p.y2, CANVAS_WIDTH, p.y1 - p.y2 + 1);

      if (track.coastal && !isInTunnel(segIdx)) {
        const sand1 = p.x1 + camDir * p.w1 * 1.25;
        const sand2 = p.x2 + camDir * p.w2 * 1.25;
        const sea1 = p.x1 + camDir * p.w1 * 1.85;
        const sea2 = p.x2 + camDir * p.w2 * 1.85;
        const edgeX = camDir > 0 ? CANVAS_WIDTH : 0;

        drawPolygon([[sand1, p.y1], [sand2, p.y2], [sea2, p.y2], [sea1, p.y1]], isAlt ? '#e2c888' : '#d6ba78');
        drawPolygon([[sea1, p.y1], [sea2, p.y2], [edgeX, p.y2], [edgeX, p.y1]], shadeHex(isAlt ? '#1472b5' : '#1b86cf', [1, 0.72, 0.3][timeIndex]));
        drawPolygon(
          [[sea1, p.y1], [sea2, p.y2], [sea2 + camDir * p.w2 * 0.16, p.y2], [sea1 + camDir * p.w1 * 0.16, p.y1]],
          'rgba(235, 248, 255, 0.8)'
        );
      }
      if (p.e1 > 300 && !track.bridgeHeight) {
        ctx.fillStyle = 'rgba(6,10,22,' + Math.min(0.42, p.e1 / 11000) + ')';
        ctx.fillRect(0, p.y2, CANVAS_WIDTH, p.y1 - p.y2 + 1);
      }
    } else {
      const topMin = Math.min(p.y1, p.y2);
      if (yGround1 > topMin) {
        const gy2 = Math.max(topMin, yGround2);
        const gh = Math.max(0, yGround1 - gy2 + 1);

        // Si es puente costero (Pista 17 / 18), se ve el océano turquesa profundo debajo del puente
        if (onBridge && track.coastal) {
          ctx.fillStyle = shadeHex(isAlt ? '#1169a8' : '#167bc2', [1, 0.72, 0.32][timeIndex]);
          ctx.fillRect(0, gy2, CANVAS_WIDTH, gh);
        } else {
          ctx.fillStyle = shadeHex(groundColors[isAlt ? 1 : 2], onBridge ? 0.72 : 0.86);
          ctx.fillRect(0, gy2, CANVAS_WIDTH, gh);
        }

        // Camino inferior en puente tipo cruce en 8
        if (onBridge && !track.bridgeSpan && bridgeInfo.distFromCenter <= 10 && gh > 0) {
          if (bridgeInfo.distFromCenter >= 9) {
            ctx.fillStyle = isAlt ? curbColors[0] : curbColors[1];
            ctx.fillRect(0, gy2, CANVAS_WIDTH, gh);
          } else {
            ctx.fillStyle = roadColors[0];
            ctx.fillRect(0, gy2, CANVAS_WIDTH, gh);
            if (bridgeInfo.distFromCenter <= 1) {
              ctx.fillStyle = 'rgba(235,235,235,0.65)';
              for (let lx = 0; lx < CANVAS_WIDTH; lx += 28) ctx.fillRect(lx, gy2, 14, gh);
            }
          }
        }
      }

      if (onRamp) {
        if (yGround1 > p.y1 || yGround2 > p.y2) {
          const yg1 = Math.max(p.y1, yGround1);
          const yg2 = Math.max(p.y2, yGround2);
          drawPolygon([[p.x1 - p.w1 * 1.15, p.y1], [p.x2 - p.w2 * 1.15, p.y2], [p.x2 - p.w2 * 1.62, yg2], [p.x1 - p.w1 * 1.62, yg1]], isAlt ? '#767c8a' : '#616774');
          drawPolygon([[p.x1 + p.w1 * 1.15, p.y1], [p.x2 + p.w2 * 1.15, p.y2], [p.x2 + p.w2 * 1.62, yg2], [p.x1 + p.w1 * 1.62, yg1]], isAlt ? '#505662' : '#404550');
          drawPolygon([[p.x2 - p.w2 * 1.16, p.y2], [p.x2 + p.w2 * 1.16, p.y2], [p.x1 + p.w1 * 1.16, yg1], [p.x1 - p.w1 * 1.16, yg1]], '#383d46');

          if (p.i % 8 === 0) {
            const ribW = Math.max(1.5, p.w1 * 0.08);
            ctx.fillStyle = '#8e95a3';
            ctx.fillRect(p.x1 - p.w1 * 1.24 - ribW / 2, p.y1, ribW, yg1 - p.y1);
            ctx.fillStyle = '#606674';
            ctx.fillRect(p.x1 + p.w1 * 1.24 - ribW / 2, p.y1, ribW, yg1 - p.y1);
          }
        }
        const thick1 = p.s1 * 210 * projScaleY;
        const thick2 = p.s2 * 210 * projScaleY;
        drawPolygon([[p.x1 - p.w1 * 1.18, p.y1], [p.x2 - p.w2 * 1.18, p.y2], [p.x2 + p.w2 * 1.18, p.y2 + thick2], [p.x1 + p.w1 * 1.18, p.y1 + thick1]], '#484e5a');
        drawPolygon([[p.x1 - p.w1 * 1.18, p.y1 + thick1], [p.x2 - p.w2 * 1.18, p.y2 + thick2], [p.x2 + p.w2 * 1.18, p.y2 + thick2], [p.x1 + p.w1 * 1.18, p.y1 + thick1]], '#3a3f4a');
      } else {
        // Sombra sobre el agua/suelo, pilares con zapata y viga cajón del puente
        drawQuad(p.x1 + p.w1 * 0.45, yGround1, p.w1 * 1.25, p.x2 + p.w2 * 0.45, yGround2, p.w2 * 1.25, 'rgba(0,0,0,0.34)');
        const allowPillar = !gameState.bridgeCrossover || bridgeInfo.distFromCenter > 15;
        if (allowPillar && p.i % 16 === 0 && yGround1 > p.y1) {
          for (const sd of [-0.95, 0.95]) {
            const pw = Math.max(2, p.w1 * 0.14);
            ctx.fillStyle = '#5a5e68';
            ctx.fillRect(p.x1 + sd * p.w1 - pw / 2, p.y1, pw, yGround1 - p.y1);
            ctx.fillStyle = '#7b8290';
            ctx.fillRect(p.x1 + sd * p.w1 - pw * 0.72, yGround1 - Math.max(2, pw * 0.4), pw * 1.44, Math.max(2, pw * 0.4));
          }
        }
        const thick1 = p.s1 * 320 * projScaleY;
        const thick2 = p.s2 * 320 * projScaleY;
        drawPolygon([[p.x1 - p.w1 * 1.19, p.y1], [p.x2 - p.w2 * 1.19, p.y2], [p.x2 + p.w2 * 1.19, p.y2], [p.x1 + p.w1 * 1.19, p.y1]], '#383c46');
        drawPolygon([[p.x1 - p.w1 * 1.19, p.y1], [p.x2 - p.w2 * 1.19, p.y2], [p.x2 - p.w2 * 1.19, p.y2 + thick2], [p.x1 - p.w1 * 1.19, p.y1 + thick1]], '#4b515e');
        drawPolygon([[p.x1 + p.w1 * 1.19, p.y1], [p.x2 + p.w2 * 1.19, p.y2], [p.x2 + p.w2 * 1.19, p.y2 + thick2], [p.x1 + p.w1 * 1.19, p.y1 + thick1]], '#2b2f38');
        drawPolygon([[p.x1 - p.w1 * 1.19, p.y1 + thick1 * 0.35], [p.x2 - p.w2 * 1.19, p.y2 + thick2 * 0.35], [p.x2 + p.w2 * 1.19, p.y2 + thick2], [p.x1 + p.w1 * 1.19, p.y1 + thick1]], '#383c46');
        drawQuad(p.x1, p.y1 + thick1 * 0.25, p.w1 * 1.2, p.x2, p.y2 + thick2 * 0.25, p.w2 * 1.2, '#b8beca');
      }
    }

    // Calzada y pianitos
    if (roadVisible) {
      const zr = ((p.i - pitEntry) % totalSegments + totalSegments) % totalSegments;
      if (zr < 110 || (zr > 200 - 35 && zr < 200)) {
        drawQuad(x1b - camDir * p.w1 * 1.075, p.y1, p.w1 * 0.075, x2b - camDir * p.w2 * 1.075, p.y2, p.w2 * 0.075, isAlt ? curbColors[0] : curbColors[1]);
      } else {
        drawQuad(x1b, p.y1, p.w1 * 1.15, x2b, p.y2, p.w2 * 1.15, isAlt ? curbColors[0] : curbColors[1]);
      }
      drawQuad(x1b, p.y1, p.w1, x2b, p.y2, p.w2, roadColors[isAlt ? 0 : 1]);

      if (onRamp && p.e2 > p.e1 + 6 && p.i % 10 === 0) {
        drawQuad(x1b, p.y1, p.w1 * 0.24, x2b, p.y2, p.w2 * 0.04, 'rgba(255,212,0,0.48)');
      }

      // Zona de escape auxiliar — asfalto extendido al costado con líneas de frenado
      for (const aux of trackGeometry.auxExits) {
        const offAux = (segIdx - aux.start + totalSegments) % totalSegments;
        if (offAux >= 0 && offAux < aux.length) {
          const escapeDir = aux.side * camDir;
          const escapeStart = escapeDir > 0 ? p.x1 + p.w1 * 1.15 : p.x1 - p.w1 * 1.15;
          const escapeEnd   = escapeDir > 0 ? p.x2 + p.w2 * 1.15 : p.x2 - p.w2 * 1.15;
          const escapeWidth1 = p.w1 * 0.9;
          const escapeWidth2 = p.w2 * 0.9;
          const escapeEdge = escapeDir > 0 ? CANVAS_WIDTH : 0;
          const rampFraction = Math.min(1, offAux / 8, (aux.length - offAux) / 8);

          // Superficie de la zona de escape (asfalto gris más oscuro)
          drawPolygon([
            [escapeStart, p.y1],
            [escapeStart + escapeDir * escapeWidth1, p.y1],
            [escapeEnd   + escapeDir * escapeWidth2, p.y2],
            [escapeEnd,   p.y2]
          ], isAlt ? '#3a3c40' : '#44474c');

          // Líneas de frenado blancas diagonales (cada 6 segmentos)
          if (offAux % 6 === 0 && p.w1 > 3) {
            const lx1 = escapeStart + escapeDir * escapeWidth1 * 0.2;
            const lx2 = escapeEnd   + escapeDir * escapeWidth2 * 0.2;
            const lx3 = escapeStart + escapeDir * escapeWidth1 * 0.6;
            const lx4 = escapeEnd   + escapeDir * escapeWidth2 * 0.6;
            drawQuad(lx1, p.y1, p.w1 * 0.045, lx2, p.y2, p.w2 * 0.045, 'rgba(255,255,255,0.55)');
            drawQuad(lx3, p.y1, p.w1 * 0.045, lx4, p.y2, p.w2 * 0.045, 'rgba(255,255,255,0.55)');
          }

          // Borde de la zona de escape — línea amarilla
          if (p.w1 > 2) {
            drawQuad(escapeStart, p.y1, p.w1 * 0.04, escapeEnd, p.y2, p.w2 * 0.04, '#e8c832');
          }

          break; // un segmento solo puede estar en una zona de escape
        }
      }
    }

    // Muros laterales, postes y barandas (rompibles en el tramo abierto del puente)
    if ((onBridge || (onRamp && p.e1 > 100)) && p.w1 > 0.8) {
      const railH1 = p.s1 * (onBridge ? 560 : 400) * projScaleY;
      const railH2 = p.s2 * (onBridge ? 560 : 400) * projScaleY;
      const wallH1 = railH1 * 0.56;
      const wallH2 = railH2 * 0.56;
      const dmg = onBridge && race.brokenRails ? (race.brokenRails[segIdx] || {}) : {};
      const railCol = isAlt ? '#e8a200' : '#f4f4f6';
      const wallCol = isAlt ? '#677080' : '#535a68';
      const wallTopCol = isAlt ? '#828b9c' : '#6f7787';

      if (!dmg.left) {
        const lx1In = x1b - p.w1 * 1.15;
        const lx2In = x2b - p.w2 * 1.15;
        const lx1Out = x1b - p.w1 * 1.26;
        const lx2Out = x2b - p.w2 * 1.26;
        // Muro vertical sólido del piso hasta media altura + borde superior + pilastra frontal
        drawPolygon([[lx1Out, p.y1], [lx1Out, p.y1 - wallH1], [lx2Out, p.y2 - wallH2], [lx2Out, p.y2]], wallTopCol);
        drawPolygon([[lx1In, p.y1], [lx1In, p.y1 - wallH1], [lx2In, p.y2 - wallH2], [lx2In, p.y2]], wallCol);
        drawPolygon([[lx1Out, p.y1 - wallH1], [lx1In, p.y1 - wallH1], [lx2In, p.y2 - wallH2], [lx2Out, p.y2 - wallH2]], wallTopCol);
        if (segIdx % 2 === 0) {
          drawPolygon([[lx1Out, p.y1], [lx1In, p.y1], [lx1In, p.y1 - wallH1], [lx1Out, p.y1 - wallH1]], wallTopCol);
          const postW = Math.max(1.5, p.w1 * 0.05);
          ctx.fillStyle = '#a5adbd';
          ctx.fillRect(lx1In - postW, p.y1 - railH1, postW * 1.5, railH1);
        }
        // Baranda superior apoyada en los postes
        drawPolygon(
          [[lx1In, p.y1 - railH1], [lx1In, p.y1 - railH1 * 0.78], [lx2In, p.y2 - railH2 * 0.78], [lx2In, p.y2 - railH2]],
          railCol
        );
      }
      if (!dmg.right) {
        const rx1In = x1b + p.w1 * 1.15;
        const rx2In = x2b + p.w2 * 1.15;
        const rx1Out = x1b + p.w1 * 1.26;
        const rx2Out = x2b + p.w2 * 1.26;
        drawPolygon([[rx1Out, p.y1], [rx1Out, p.y1 - wallH1], [rx2Out, p.y2 - wallH2], [rx2Out, p.y2]], wallTopCol);
        drawPolygon([[rx1In, p.y1], [rx1In, p.y1 - wallH1], [rx2In, p.y2 - wallH2], [rx2In, p.y2]], wallCol);
        drawPolygon([[rx1In, p.y1 - wallH1], [rx1Out, p.y1 - wallH1], [rx2Out, p.y2 - wallH2], [rx2In, p.y2 - wallH2]], wallTopCol);
        if (segIdx % 2 === 0) {
          drawPolygon([[rx1In, p.y1], [rx1Out, p.y1], [rx1Out, p.y1 - wallH1], [rx1In, p.y1 - wallH1]], wallTopCol);
          const postW = Math.max(1.5, p.w1 * 0.05);
          ctx.fillStyle = '#8991a3';
          ctx.fillRect(rx1In - postW * 0.5, p.y1 - railH1, postW * 1.5, railH1);
        }
        drawPolygon(
          [[rx1In, p.y1 - railH1], [rx1In, p.y1 - railH1 * 0.78], [rx2In, p.y2 - railH2 * 0.78], [rx2In, p.y2 - railH2]],
          railCol
        );
      }
    }

    // Torres colgantes, pórticos y columnas intermedias del puente
    const isExtraArch = onBridge && track.bridgeSpan && bridgeInfo.distFromCenter > 20 && bridgeInfo.distFromCenter % 115 === 0;
    if (onBridge && (bridgeInfo.isCenterTower || bridgeInfo.isPortalTower || isExtraArch)) {
      const isMain = bridgeInfo.isCenterTower;
      drawBridgeSuspensionTower(
        p.x1 - p.w1 * 1.24,
        p.x1 + p.w1 * 1.24,
        p.y1,
        p.s1 * (isMain ? 5600 : 3200) * projScaleY,
        Math.max(2.5, p.w1 * (isMain ? 0.16 : 0.11)),
        isMain,
        curbColors[0]
      );
    }

    // Puente aéreo cruzando por encima (cruce en 8)
    if (gameState.bridgeCrossover && track.bridgeHeight) {
      const dl = ((p.i - gameState.bridgeCrossover.lo) % totalSegments + totalSegments) % totalSegments;
      const d2 = dl > totalSegments / 2 ? dl - totalSegments : dl;
      if (Math.abs(d2) <= 12) {
        const hiSegIdx = ((gameState.bridgeCrossover.hi % totalSegments) + totalSegments) % totalSegments;
        const hiElevation = trackGeometry.elevations[hiSegIdx] || track.bridgeHeight;
        // Altura visual encuadrada para que el puente siga visible al acercarse desde abajo
        const visualOverpassElev = Math.min(hiElevation, camHeight + 4400);
        const ya1 = horizonY + p.s1 * (camY - visualOverpassElev) * projScaleY;
        const ya2 = horizonY + p.s2 * (camY - visualOverpassElev) * projScaleY;
        const deckTop = Math.min(ya1, ya2);
        const deckH = Math.max(3, Math.abs(ya2 - ya1) + 3);
        const railH = Math.max(2, p.s1 * 260 * projScaleY);
        const girderH = Math.max(2, p.s1 * 180 * projScaleY);

        if (roadVisible && Math.abs(d2) <= 8) {
          drawQuad(p.x1, p.y1, p.w1 * 1.15, p.x2, p.y2, p.w2 * 1.15, 'rgba(0,0,0,0.34)');
        }
        ctx.fillStyle = '#3c3c46';
        ctx.fillRect(0, deckTop, CANVAS_WIDTH, deckH);
        ctx.fillStyle = Math.abs(d2) % 2 ? '#e8a200' : '#f4f4f6';
        ctx.fillRect(0, deckTop - railH, CANVAS_WIDTH, railH);
        ctx.fillStyle = '#b4b8c4';
        ctx.fillRect(0, deckTop + deckH, CANVAS_WIDTH, girderH);

        if (Math.abs(d2) === 10 || d2 === 0) {
          for (const sd of [-1.42, 1.42]) {
            const px = p.x1 + sd * p.w1;
            const pw = Math.max(2, p.w1 * 0.18);
            ctx.fillStyle = '#5a5e68';
            ctx.fillRect(px - pw / 2, deckTop + deckH + girderH, pw, Math.max(0, p.y1 - (deckTop + deckH + girderH)));
            ctx.fillStyle = '#7b8290';
            ctx.fillRect(px - pw * 0.72, p.y1 - Math.max(2, pw * 0.4), pw * 1.44, Math.max(2, pw * 0.4));
          }
        }
        if (d2 === 0) {
          const pH = Math.max(6, p.s1 * 2800 * projScaleY);
          const pw = Math.max(2, p.w1 * 0.16);
          const lx = p.x1 - p.w1 * 1.24;
          const rx = p.x1 + p.w1 * 1.24;
          drawBridgeSuspensionTower(lx, rx, deckTop, pH, pw, true, curbColors[0]);
        }
      }
    }

    if (!roadVisible) continue;

    // Túnel en vista principal (paredes verticales completas del piso al techo + columnas)
    if (track.tunnelRange) {
      const [tStart, tEnd] = track.tunnelRange;
      if (segIdx >= tStart && segIdx <= tEnd) {
        const isPortal = segIdx === tStart || segIdx === tEnd;
        const roofH1 = p.s1 * 2150 * projScaleY;
        const roofH2 = p.s2 * 2150 * projScaleY;
        const wallCol = isPortal ? '#9aa3b2' : (isAlt ? '#242934' : '#303645');
        const outerWallCol = isPortal ? '#747d8c' : '#181c24';
        const roofCol = isPortal ? '#7b8494' : (isAlt ? '#12151c' : '#181c26');

        const lx1In = x1b - p.w1 * 1.16;
        const lx2In = x2b - p.w2 * 1.16;
        const lx1Out = x1b - p.w1 * 1.42;
        const lx2Out = x2b - p.w2 * 1.42;
        const rx1In = x1b + p.w1 * 1.16;
        const rx2In = x2b + p.w2 * 1.16;
        const rx1Out = x1b + p.w1 * 1.42;
        const rx2Out = x2b + p.w2 * 1.42;

        // Paredes laterales completas (suelo -> techo)
        drawPolygon([[lx1Out, p.y1], [lx1Out, p.y1 - roofH1], [lx2Out, p.y2 - roofH2], [lx2Out, p.y2]], outerWallCol);
        drawPolygon([[lx1In, p.y1], [lx1In, p.y1 - roofH1], [lx2In, p.y2 - roofH2], [lx2In, p.y2]], wallCol);
        drawPolygon([[rx1Out, p.y1], [rx1Out, p.y1 - roofH1], [rx2Out, p.y2 - roofH2], [rx2Out, p.y2]], outerWallCol);
        drawPolygon([[rx1In, p.y1], [rx1In, p.y1 - roofH1], [rx2In, p.y2 - roofH2], [rx2In, p.y2]], wallCol);

        // Columnas/contrafuertes de hormigón entre el piso y el techo
        if (isPortal || segIdx % 4 === 0) {
          const pilCol = isPortal ? '#b6bfce' : '#404759';
          drawPolygon([[lx1Out, p.y1], [lx1In, p.y1], [lx1In, p.y1 - roofH1], [lx1Out, p.y1 - roofH1]], pilCol);
          drawPolygon([[rx1In, p.y1], [rx1Out, p.y1], [rx1Out, p.y1 - roofH1], [rx1In, p.y1 - roofH1]], pilCol);
        }

        // Techo apoyado sobre ambas paredes
        drawPolygon([[lx1Out, p.y1 - roofH1], [rx1Out, p.y1 - roofH1], [rx2Out, p.y2 - roofH2], [lx2Out, p.y2 - roofH2]], roofCol);

        if (isPortal) {
          drawPolygon([[lx1Out, p.y1 - roofH1 * 1.08], [rx1Out, p.y1 - roofH1 * 1.08], [rx2Out, p.y2 - roofH2 * 1.08], [lx2Out, p.y2 - roofH2 * 1.08]], '#aeb7c4');
          drawQuad(p.x1, p.y1 - roofH1 * 0.94, p.w1 * 0.72, p.x2, p.y2 - roofH2 * 0.94, p.w2 * 0.72, '#00e5ff');
        } else if (segIdx % 7 === 0) {
          drawQuad(p.x1, p.y1 - roofH1 * 0.96, p.w1 * 0.44, p.x2, p.y2 - roofH2 * 0.96, p.w2 * 0.44, '#b8f8ff');
          drawPolygon([[lx1In, p.y1 - roofH1 * 0.40], [lx1In, p.y1 - roofH1 * 0.48], [lx2In, p.y2 - roofH2 * 0.48], [lx2In, p.y2 - roofH2 * 0.40]], '#ffaa00');
          drawPolygon([[rx1In, p.y1 - roofH1 * 0.40], [rx1In, p.y1 - roofH1 * 0.48], [rx2In, p.y2 - roofH2 * 0.48], [rx2In, p.y2 - roofH2 * 0.40]], '#ffaa00');
        }
      }
    }

    if (race.wetness > 0.05) {
      drawQuad(p.x1, p.y1, p.w1 * 0.98, p.x2, p.y2, p.w2 * 0.98, hexToRgba(timeOfDay.sky[1], 0.1 * race.wetness));
      if (p.i % 11 < 3) {
        const puddleOff = (((p.i / 11) | 0) % 2 ? 0.28 : -0.28);
        drawQuad(p.x1 + p.w1 * puddleOff, p.y1, p.w1 * 0.3, p.x2 + p.w2 * puddleOff, p.y2, p.w2 * 0.3, hexToRgba(timeOfDay.sky[1], 0.32 * race.wetness));
      }
    }

    // Boxes y salidas secundarias
    const zPit = ((p.i - pitEntry) % totalSegments + totalSegments) % totalSegments;
    if (zPit < 200) {
      const rr1 = Math.min(1, zPit / 110, (200 - zPit) / 30);
      const rr2 = Math.min(1, (zPit + 1) / 110, (200 - zPit - 1) / 30);
      const a1 = 1 + 0.18 * rr1, a2 = 1 + 0.18 * rr2;
      const o1 = a1 + 0.85 * rr1, o2 = a2 + 0.85 * rr2;
      drawQuad(p.x1 + camDir * p.w1 * (a1 + o1) / 2, p.y1, p.w1 * (o1 - a1) / 2, p.x2 + camDir * p.w2 * (a2 + o2) / 2, p.y2, p.w2 * (o2 - a2) / 2, '#3a3a40');
      if (rr1 > 0.9) drawQuad(p.x1 + camDir * p.w1 * (a1 + 0.03), p.y1, p.w1 * 0.03, p.x2 + camDir * p.w2 * (a2 + 0.03), p.y2, p.w2 * 0.03, '#fff');
      if (zPit >= 136 && zPit <= 142 && zPit % 2 === 0) {
        drawQuad(p.x1 + camDir * p.w1 * (a1 + o1) / 2, p.y1, p.w1 * (o1 - a1) / 2, p.x2 + camDir * p.w2 * (a2 + o2) / 2, p.y2, p.w2 * (o2 - a2) / 2, '#ffd400');
      }
      if (zPit >= 95 && zPit <= 175) {
        drawQuad(p.x1 + camDir * p.w1 * 2.5, p.y1, p.w1 * 0.3, p.x2 + camDir * p.w2 * 2.5, p.y2, p.w2 * 0.3, ['#c33', '#36c', '#3a3', '#e90'][Math.floor(zPit / 6) % 4]);
      }
    } else {
      for (const aux of trackGeometry.auxExits) {
        const offAux = (p.i - aux.start + totalSegments) % totalSegments;
        if (offAux < aux.length) {
          const r1 = Math.min(1, offAux / 12);
          const r2 = Math.min(1, (offAux + 1) / 12);
          const in1 = 1 + 0.06 * r1, in2 = 1 + 0.06 * r2;
          const out1 = in1 + 0.92 * r1, out2 = in2 + 0.92 * r2;
          const sideSign = camDir * aux.side;
          drawQuad(p.x1 + sideSign * p.w1 * (in1 + out1) / 2, p.y1, p.w1 * (out1 - in1) / 2, p.x2 + sideSign * p.w2 * (in2 + out2) / 2, p.y2, p.w2 * (out2 - in2) / 2, '#3a3a40');
          if (offAux % 3 === 0) {
            drawQuad(p.x1 + sideSign * p.w1 * (in1 + 0.04), p.y1, p.w1 * 0.03, p.x2 + sideSign * p.w2 * (in2 + 0.04), p.y2, p.w2 * 0.03, '#ff9a1f');
          }
          if (offAux === 4 && p.w1 > 5) {
            const signX = p.x1 + sideSign * p.w1 * 1.48;
            ctx.fillStyle = '#ff9a1f';
            ctx.fillRect(signX - p.w1 * 0.14, p.y1 - p.w1 * 0.30, p.w1 * 0.28, p.w1 * 0.14);
            ctx.fillStyle = '#111';
            ctx.fillRect(signX - p.w1 * 0.02, p.y1 - p.w1 * 0.16, p.w1 * 0.04, p.w1 * 0.16);
          }
          break;
        }
      }
    }

    if (isAlt) {
      for (const laneX of [-0.33, 0.33]) {
        drawQuad(x1b + p.w1 * laneX, p.y1, p.w1 * 0.025, x2b + p.w2 * laneX, p.y2, p.w2 * 0.025, '#ddd');
      }
    }
    if (p.i % totalSegments < 3) {
      for (let j = 0; j < 8; j++) {
        const laneOff = (j + 0.5) / 4 - 1;
        drawQuad(x1b + p.w1 * laneOff, p.y1, p.w1 / 8, x2b + p.w2 * laneOff, p.y2, p.w2 / 8, (j + p.i) % 2 ? '#111' : '#fff');
      }
    }

    const props = trackGeometry.decorations[p.i % totalSegments];
    if (props) {
      for (const prop of props) {
        const unit = p.w1 * 0.15;
        if (unit < 1.1) continue;
        const dxProp = p.x1 + p.w1 * prop.x * camDir;
        if (dxProp < -60 || dxProp > CANVAS_WIDTH + 60) continue;
        drawTracksideProp(prop, dxProp, p.y1, unit, track.sceneryType, timeIndex);
      }
    }

    if (timeIndex === 2 && p.i % 4 === 0) {
      lightGlowList.push(p.x1 - p.w1 * 1.22, p.y1, Math.max(0.8, p.w1 * 0.016), p.x1 + p.w1 * 1.22, Math.min(1, p.w1 / 70));
    }

    if (hazardsBySlice[n]) {
      for (const { hazard, frac } of hazardsBySlice[n]) {
        const hx = x1b + (x2b - x1b) * frac + (p.w1 + (p.w2 - p.w1) * frac) * hazard.x * camDir;
        const hy = p.y1 + (p.y2 - p.y1) * frac;
        const hw = p.w1 + (p.w2 - p.w1) * frac;
        drawTrackHazard(hx, hy, hw, hazard);
      }
    }

    if (wrecksBySlice[n]) {
      for (const { rival, frac } of wrecksBySlice[n]) {
        const cx = x1b + (x2b - x1b) * frac + (p.w1 + (p.w2 - p.w1) * frac) * rival.x * camDir;
        const cy = p.y1 + (p.y2 - p.y1) * frac;
        const hw = p.w1 + (p.w2 - p.w1) * frac;
        drawWreckedCar(cx, cy, hw, rival, rival.wreckTimer);
      }
    }

    if (rivalsBySlice[n]) {
      for (const { rival, frac } of rivalsBySlice[n]) {
        const cx = x1b + (x2b - x1b) * frac + (p.w1 + (p.w2 - p.w1) * frac) * rival.x * camDir;
        const cy = p.y1 + (p.y2 - p.y1) * frac;
        const w = (p.w1 + (p.w2 - p.w1) * frac) * 0.32;
        if (rival.isSafetyCar) {
          ctx.globalAlpha = rival.alpha;
          drawSafetyCar(cx, cy, w * 1.12);
          ctx.globalAlpha = 1;
        } else {
          drawRivalCarSprite(cx, cy, w, rival.color, rival.drsActive);
          drawRivalHealthBar(cx, cy - w * 0.55, w * 0.8, rival.hp ?? RIVAL_MAX_HP);
        }
      }
    }

    if (itemsBySlice[n]) {
      for (const { item, frac } of itemsBySlice[n]) {
        const cx = x1b + (x2b - x1b) * frac + (p.w1 + (p.w2 - p.w1) * frac) * item.x * camDir;
        const cy = p.y1 + (p.y2 - p.y1) * frac;
        const r = (p.w1 + (p.w2 - p.w1) * frac) * 0.06;
        const yy = cy - r * 1.1;
        drawGroundShadow(cx, cy, r * 1.2, r * 0.38);

        if (item.type === 0) {
          ctx.fillStyle = '#ffd400';
          ctx.beginPath();
          ctx.arc(cx, yy, r, 0, 7);
          ctx.fill();
          ctx.fillStyle = '#b8860b';
          ctx.beginPath();
          ctx.arc(cx, yy, r * 0.55, 0, 7);
          ctx.fill();
        } else if (item.type === 1) {
          ctx.fillStyle = '#3ddc5a';
          ctx.fillRect(cx - r, yy - r, 2 * r, 2 * r);
          ctx.fillStyle = '#fff';
          ctx.fillRect(cx - r * 0.15, yy - r * 0.7, r * 0.3, r * 1.4);
          ctx.fillRect(cx - r * 0.7, yy - r * 0.15, r * 1.4, r * 0.3);
        } else {
          ctx.fillStyle = '#2fd0ff';
          ctx.beginPath();
          ctx.arc(cx, yy, r, 0, 7);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.moveTo(cx + r * 0.2, yy - r * 0.8);
          ctx.lineTo(cx - r * 0.5, yy + r * 0.1);
          ctx.lineTo(cx, yy + r * 0.1);
          ctx.lineTo(cx - r * 0.2, yy + r * 0.8);
          ctx.lineTo(cx + r * 0.5, yy - r * 0.1);
          ctx.lineTo(cx, yy - r * 0.1);
          ctx.fill();
        }
      }
    }
  }
}
