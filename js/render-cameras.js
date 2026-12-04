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
import { TRACKS } from './tracks.js';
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
  drawTrackHazard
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
  const track = TRACKS[gameState.trackIndex];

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
  const travelDir = Math.cos(race.headingOffset) >= 0 ? 1 : -1;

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

  const project3D = (wx, wy, wz) => {
    const dx = wx - camX;
    const dy = wy - camY;
    const depthZ = dx * fwdX + dy * fwdY;
    if (depthZ < 0.7) return null;
    return {
      sx: CANVAS_WIDTH / 2 + (focalLength * (dx * rightX + dy * rightY)) / depthZ,
      sy: HORIZON_Y + (focalLength * (effectiveCamHeight - wz)) / depthZ,
      w: (focalLength * roadHalfWidth) / depthZ,
      zc: depthZ
    };
  };

  // Renderizado 3D del puente (tanto cruce como viaducto costero)
  if (track.bridgeHeight) {
    const bridgeSegs = [];
    const scanStart = Math.floor(curSegFloat) - 60;
    const scanEnd = Math.floor(curSegFloat) + 280;

    for (let i = scanStart; i <= scanEnd; i++) {
      const idx1 = ((i % totalSegments) + totalSegments) % totalSegments;
      const idx2 = (((i + 1) % totalSegments) + totalSegments) % totalSegments;
      const info1 = getBridgeSegmentInfo(idx1, track);
      if (!info1.isOpenSpan && !info1.isRamp) continue;

      const h1 = trackGeometry.elevations[idx1] || 0;
      const h2 = trackGeometry.elevations[idx2] || 0;
      if (h1 <= 20 && h2 <= 20) continue;

      const pos1 = sampleTrackAt(i, 0);
      const pos2 = sampleTrackAt(i + 1, 0);
      const deck1 = project3D(pos1[0], pos1[1], h1 * heightScale);
      const deck2 = project3D(pos2[0], pos2[1], h2 * heightScale);
      const ground1 = project3D(pos1[0], pos1[1], 0);
      const ground2 = project3D(pos2[0], pos2[1], 0);

      if (deck1 && deck2 && ground1 && ground2) {
        bridgeSegs.push({
          idx1,
          deck1,
          deck2,
          ground1,
          ground2,
          z: (deck1.zc + deck2.zc) * 0.5,
          h1,
          info: info1
        });
      }
    }

    bridgeSegs.sort((a, b) => b.z - a.z);
    const brokenRails = race.brokenRails || {};

    for (const seg of bridgeSegs) {
      const { idx1, deck1, deck2, ground1, ground2, z, h1, info } = seg;
      const isAlt = Math.floor(idx1 / 3) % 2;
      const fadeAlpha = z > 600 ? Math.max(0, 1 - (z - 600) / 300) : 1;
      if (fadeAlpha <= 0.02) continue;

      ctx.save();

      // Sombra bajo el puente: semitransparente siempre
      drawQuad(
        ground1.sx + ground1.w * 0.4, ground1.sy, ground1.w * 1.2,
        ground2.sx + ground2.w * 0.4, ground2.sy, ground2.w * 1.2,
        'rgba(0,0,0,0.34)'
      );

      if (!info.isOpenSpan) {
        drawPolygon([
          [deck1.sx - deck1.w * 1.15, deck1.sy],
          [deck2.sx - deck2.w * 1.15, deck2.sy],
          [deck2.sx - deck2.w * 1.62, ground2.sy],
          [deck1.sx - deck1.w * 1.62, ground1.sy]
        ], isAlt ? '#6a707c' : '#585e6a');
        drawPolygon([
          [deck1.sx + deck1.w * 1.15, deck1.sy],
          [deck2.sx + deck2.w * 1.15, deck2.sy],
          [deck2.sx + deck2.w * 1.62, ground2.sy],
          [deck1.sx + deck1.w * 1.62, ground1.sy]
        ], isAlt ? '#4c525c' : '#3e434d');
        drawPolygon([
          [deck1.sx - deck1.w * 1.15, deck1.sy],
          [deck1.sx + deck1.w * 1.15, deck1.sy],
          [deck1.sx + deck1.w * 1.15, ground1.sy],
          [deck1.sx - deck1.w * 1.15, ground1.sy]
        ], '#383d46');
      } else if (h1 > 220) {
        // Fondo sólido que tapa el horizonte entre el tablero y el suelo
        drawPolygon([
          [deck1.sx - deck1.w * 1.18, deck1.sy],
          [deck2.sx - deck2.w * 1.18, deck2.sy],
          [deck2.sx + deck2.w * 1.18, deck2.sy],
          [deck1.sx + deck1.w * 1.18, deck1.sy],
          [deck1.sx + deck1.w * 1.18, ground1.sy],
          [deck2.sx + deck2.w * 1.18, ground2.sy],
          [deck2.sx - deck2.w * 1.18, ground2.sy],
          [deck1.sx - deck1.w * 1.18, ground1.sy]
        ], '#3a3e48');

        // Pilares cada 18 segmentos encima del fondo
        if (idx1 % 18 === 0) {
          for (const sideDir of [-0.95, 0.95]) {
            const pillarW = Math.max(2.5, deck1.w * 0.16);
            const pillarH = Math.max(0, ground1.sy - deck1.sy);
            ctx.fillStyle = '#525660';
            ctx.fillRect(deck1.sx + sideDir * deck1.w - pillarW / 2, deck1.sy, pillarW, pillarH);
            ctx.fillStyle = '#707684';
            ctx.fillRect(deck1.sx + sideDir * deck1.w - pillarW * 0.75, ground1.sy - Math.max(2, pillarW * 0.45), pillarW * 1.5, Math.max(2, pillarW * 0.45));
          }
        }
      }

      const thick1 = Math.max(3, deck1.w * 0.28);
      const thick2 = Math.max(3, deck2.w * 0.28);
      drawPolygon([
        [deck1.sx - deck1.w * 1.18, deck1.sy],
        [deck2.sx - deck2.w * 1.18, deck2.sy],
        [deck2.sx + deck2.w * 1.18, deck2.sy],
        [deck1.sx + deck1.w * 1.18, deck1.sy]
      ], '#343842');
      drawPolygon([
        [deck1.sx - deck1.w * 1.18, deck1.sy],
        [deck2.sx - deck2.w * 1.18, deck2.sy],
        [deck2.sx - deck2.w * 1.18, deck2.sy + thick2],
        [deck1.sx - deck1.w * 1.18, deck1.sy + thick1]
      ], '#464c58');
      drawPolygon([
        [deck1.sx + deck1.w * 1.18, deck1.sy],
        [deck2.sx + deck2.w * 1.18, deck2.sy],
        [deck2.sx + deck2.w * 1.18, deck2.sy + thick2],
        [deck1.sx + deck1.w * 1.18, deck1.sy + thick1]
      ], '#2b2f38');
      drawPolygon([
        [deck1.sx - deck1.w * 1.18, deck1.sy + thick1 * 0.45],
        [deck2.sx - deck2.w * 1.18, deck2.sy + thick2 * 0.45],
        [deck2.sx + deck2.w * 1.18, deck2.sy + thick2],
        [deck1.sx + deck1.w * 1.18, deck1.sy + thick1]
      ], '#343842');

      drawQuad(deck1.sx, deck1.sy, deck1.w * 1.15, deck2.sx, deck2.sy, deck2.w * 1.15, isAlt ? curbColors[0] : curbColors[1]);
      drawQuad(deck1.sx, deck1.sy, deck1.w, deck2.sx, deck2.sy, deck2.w, roadColors[isAlt ? 0 : 1]);
      if (isAlt) {
        drawQuad(deck1.sx, deck1.sy, deck1.w * 0.03, deck2.sx, deck2.sy, deck2.w * 0.03, 'rgba(235,235,235,0.75)');
      }

      if (h1 > 100) {
        const railH1 = deck1.w * 0.34;
        const railH2 = deck2.w * 0.34;
        const railCol = isAlt ? '#e8a200' : '#f4f4f6';
        const dmg = info.isOpenSpan ? (brokenRails[idx1] || {}) : {};
        if (!dmg.left) drawQuad(deck1.sx - deck1.w * 1.16, deck1.sy - railH1, deck1.w * 0.035, deck2.sx - deck2.w * 1.16, deck2.sy - railH2, deck2.w * 0.035, railCol);
        if (!dmg.right) drawQuad(deck1.sx + deck1.w * 1.16, deck1.sy - railH1, deck1.w * 0.035, deck2.sx + deck2.w * 1.16, deck2.sy - railH2, deck2.w * 0.035, railCol);
      }

      if (info.isCenterTower || info.isPortalTower) {
        const isMain = info.isCenterTower;
        drawBridgeSuspensionTower(
          deck1.sx - deck1.w * 1.24,
          deck1.sx + deck1.w * 1.24,
          deck1.sy,
          deck1.w * (isMain ? 2.8 : 1.7),
          Math.max(2.5, deck1.w * (isMain ? 0.16 : 0.12)),
          isMain,
          curbColors[0]
        );
      }
      ctx.restore();
    }
  }

  // Túnel iluminado 3D
  if (track.tunnelRange) {
    const [tStart, tEnd] = track.tunnelRange;
    const tunnelSegs = [];
    const scanStart = Math.floor(curSegFloat) - 40;
    const scanEnd = Math.floor(curSegFloat) + 220;

    for (let i = scanStart; i <= scanEnd; i++) {
      const segIdx = ((i % totalSegments) + totalSegments) % totalSegments;
      if (segIdx < tStart || segIdx >= tEnd) continue;
      const p1 = sampleTrackAt(i, 0);
      const p2 = sampleTrackAt(i + 1, 0);
      const proj1 = project3D(p1[0], p1[1], getInterpolatedElevation(i, heightScale));
      const proj2 = project3D(p2[0], p2[1], getInterpolatedElevation(i + 1, heightScale));
      if (proj1 && proj2) {
        tunnelSegs.push({
          segIdx,
          proj1,
          proj2,
          z: (proj1.zc + proj2.zc) * 0.5,
          isPortal: segIdx === tStart || segIdx === tEnd - 1
        });
      }
    }

    tunnelSegs.sort((a, b) => b.z - a.z);
    for (const seg of tunnelSegs) {
      const { segIdx, proj1, proj2, isPortal } = seg;
      const isAlt = Math.floor(segIdx / 3) % 2;
      const h1 = proj1.w * 1.45;
      const h2 = proj2.w * 1.45;
      const wallCol = isPortal ? '#8d96a6' : (isAlt ? '#222630' : '#2b303c');
      const roofCol = isPortal ? '#747d8c' : (isAlt ? '#151820' : '#1b1f29');

      drawQuad(proj1.sx - proj1.w * 1.25, proj1.sy, proj1.w * 0.14, proj2.sx - proj2.w * 1.25, proj2.sy, proj2.w * 0.14, wallCol);
      drawQuad(proj1.sx - proj1.w * 1.25, proj1.sy - h1, proj1.w * 0.14, proj2.sx - proj2.w * 1.25, proj2.sy - h2, proj2.w * 0.14, wallCol);
      drawQuad(proj1.sx + proj1.w * 1.25, proj1.sy, proj1.w * 0.14, proj2.sx + proj2.w * 1.25, proj2.sy, proj2.w * 0.14, wallCol);
      drawQuad(proj1.sx + proj1.w * 1.25, proj1.sy - h1, proj1.w * 0.14, proj2.sx + proj2.w * 1.25, proj2.sy - h2, proj2.w * 0.14, wallCol);
      drawQuad(proj1.sx, proj1.sy - h1, proj1.w * 1.38, proj2.sx, proj2.sy - h2, proj2.w * 1.38, roofCol);

      if (segIdx % 8 === 0) {
        drawQuad(proj1.sx, proj1.sy - h1 * 0.96, proj1.w * 0.42, proj2.sx, proj2.sy - h2 * 0.96, proj2.w * 0.42, '#9ef6ff');
        drawQuad(proj1.sx - proj1.w * 1.18, proj1.sy - h1 * 0.45, proj1.w * 0.04, proj2.sx - proj2.w * 1.18, proj2.sy - h2 * 0.45, proj2.w * 0.04, '#ffaa00');
        drawQuad(proj1.sx + proj1.w * 1.18, proj1.sy - h1 * 0.45, proj1.w * 0.04, proj2.sx + proj2.w * 1.18, proj2.sy - h2 * 0.45, proj2.w * 0.04, '#ffaa00');
      }
    }
  }

  const renderables = [];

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
    if (rival.out || travelDir * (rival.trackPos - totalProgress) <= 0) continue;
    let relSeg = (((rival.trackPos - totalProgress) / SEGMENT_LENGTH) % totalSegments + totalSegments) % totalSegments;
    if (relSeg > totalSegments / 2) relSeg -= totalSegments;
    if (Math.abs(relSeg) > 170) continue;
    const rSeg = curSegFloat + relSeg;
    const pt = sampleTrackAt(rSeg, rival.x);
    const proj = project3D(pt[0], pt[1], getInterpolatedElevation(rSeg, heightScale));
    if (!proj) continue;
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
    renderables.push({
      z: playerProj.zc,
      draw: () => {
        if (!(race.hitFlash <= 0 || race.spinTimer > 0 || ((race.hitFlash * 12) | 0) % 2)) return;
        const sc = (followDist / playerProj.zc) * carScaleBase;
        gameState.car3dPitchFactor = 0.38;
        ctx.save();
        ctx.translate(playerProj.sx, playerProj.sy);
        ctx.scale(sc, sc);
        drawCar3D(0, 0, wrapAngle(carHeading - camHeading) + race.visualRoll * 2.2 + race.spinAngle, race.drsActive);
        ctx.restore();
        gameState.car3dPitchFactor = 0.32;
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
      drawPolygon([[sx1, yFar + o1 - 8], [sx2, yFar + o2 - 8], [sx2, yFar + o2 - 5], [sx1, yFar + o1 - 5]], railColor);
      if (info.isCenterTower || info.isPortalTower) {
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
  drawList.push({
    d: dPlayer,
    draw: () => {
      const sc = Math.min(1.15, (0.62 * centerDist) / dPlayer);
      ctx.save();
      ctx.translate(CANVAS_WIDTH / 2, yAt(dPlayer) - elevShift);
      ctx.scale(sc, sc);
      drawCar3D(0, 0, Math.PI / 2 + race.headingOffset + race.visualRoll * 2.2 + race.spinAngle, race.drsActive);
      ctx.restore();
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

  // Sombra proyectada del puente sobre el suelo/mar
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
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      for (let j = 0; j < deckPts.length - 1; j++) {
        const p1 = deckPts[j];
        const p2 = deckPts[j + 1];
        ctx.strokeStyle = '#d4d8e0';
        ctx.lineWidth = p1.w * 2.55;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        ctx.strokeStyle = j % 2 ? curbColors[0] : curbColors[1];
        ctx.lineWidth = p1.w * 2.25;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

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

  // Línea de meta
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

  // Decoración lateral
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

  for (const item of race.items) {
    if (item.collected) continue;
    let rel = ((item.z / SEGMENT_LENGTH - segFloat) % totalSegments + totalSegments) % totalSegments;
    if (rel > totalSegments / 2) rel -= totalSegments;
    if (rel < -60 || rel > 150) continue;
    const q = atSeg(segFloat + rel, item.x);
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

  for (const rival of race.cars) {
    if (rival.out) continue;
    let rel = (((rival.trackPos - totalProgress) / SEGMENT_LENGTH) % totalSegments + totalSegments) % totalSegments;
    if (rel > totalSegments / 2) rel -= totalSegments;
    if (rel < -60 || rel > 150) continue;
    const q = atSeg(segFloat + rel, rival.x);
    const p2 = toScreen(q[0], q[1]);
    drawTopDownCar(p2[0], p2[1], q[2] + rotAngle + Math.PI / 2, rival.color, 0.9);
  }

  if (race.safetyCarTimer > 0 && race.safetyCarAlpha > 0.01) {
    let rel = ((((race.safetyCarPos - totalProgress) / SEGMENT_LENGTH) % totalSegments) + totalSegments) % totalSegments;
    if (rel > totalSegments / 2) rel -= totalSegments;
    if (rel > -60 && rel < 150) {
      const q = atSeg(segFloat + rel, race.safetyCarX);
      const p2 = toScreen(q[0], q[1]);
      ctx.globalAlpha = race.safetyCarAlpha;
      drawTopDownCar(p2[0], p2[1], q[2] + rotAngle + Math.PI / 2, '#ff9d00', 1.05);
      ctx.globalAlpha = 1;
    }
  }

  if (timeOfDay.hasHeadlights && gameState.lightsOn) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createLinearGradient(0, camScreenY - 10, 0, camScreenY - 125);
    gl.addColorStop(0, 'rgba(255,235,170,.3)');
    gl.addColorStop(1, 'rgba(255,235,170,0)');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.moveTo(camScreenX - 7, camScreenY - 20);
    ctx.lineTo(camScreenX - 48, camScreenY - 125);
    ctx.lineTo(camScreenX + 48, camScreenY - 125);
    ctx.lineTo(camScreenX + 7, camScreenY - 20);
    ctx.fill();
    ctx.restore();
  }

  const curElev = trackGeometry.elevations[segBase % totalSegments] || 0;
  const playerScale =
    race.fallTimer > 0
      ? Math.max(0.55, 0.55 + 0.45 * (race.fallZ / (track.bridgeHeight || 6000)))
      : (track.bridgeHeight && curElev > 300 ? 1 + 0.14 * (curElev / track.bridgeHeight) : 1);

  if (race.hitFlash <= 0 || race.spinTimer > 0 || ((race.hitFlash * 12) | 0) % 2) {
    drawTopDownCar(
      camScreenX,
      camScreenY,
      race.spinAngle + race.visualRoll * 0.8,
      race.drsActive ? '#18c070' : '#e10600',
      playerScale
    );
  }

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

  for (const item of race.items) {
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
        // Fondo sólido que tapa el horizonte en toda la banda del puente antes de dibujar columnas
        if (yGround1 > p.y1) {
          ctx.fillStyle = '#3a3e48';
          ctx.fillRect(p.x1 - p.w1 * 1.19, p.y1, (p.w1 * 2.38), yGround1 - p.y1);
        }
        // Sombra sobre el agua/suelo, pilares con zapata y viga cajón del puente
        drawQuad(p.x1 + p.w1 * 0.45, yGround1, p.w1 * 1.25, p.x2 + p.w2 * 0.45, yGround2, p.w2 * 1.25, 'rgba(0,0,0,0.34)');
        if (p.i % 16 === 0 && yGround1 > p.y1) {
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
    }

    // Barandas (rompibles en el tramo abierto del puente)
    if ((onBridge || (onRamp && p.e1 > 100)) && p.w1 > 0.8) {
      const railH1 = p.s1 * (onBridge ? 520 : 380) * projScaleY;
      const railH2 = p.s2 * (onBridge ? 520 : 380) * projScaleY;
      const dmg = onBridge && race.brokenRails ? (race.brokenRails[segIdx] || {}) : {};
      const railCol = isAlt ? '#e8a200' : '#f4f4f6';

      if (!dmg.left) {
        drawQuad(p.x1 - p.w1 * 1.17, p.y1, p.w1 * 0.035, p.x2 - p.w2 * 1.17, p.y2, p.w2 * 0.035, '#8c929e');
        drawQuad(p.x1 - p.w1 * 1.17, p.y1 - railH1, p.w1 * 0.045, p.x2 - p.w2 * 1.17, p.y2 - railH2, p.w2 * 0.045, railCol);
      }
      if (!dmg.right) {
        drawQuad(p.x1 + p.w1 * 1.17, p.y1, p.w1 * 0.035, p.x2 + p.w2 * 1.17, p.y2, p.w2 * 0.035, '#8c929e');
        drawQuad(p.x1 + p.w1 * 1.17, p.y1 - railH1, p.w1 * 0.045, p.x2 + p.w2 * 1.17, p.y2 - railH2, p.w2 * 0.045, railCol);
      }
    }

    // Torres colgantes y pórticos del puente
    if (onBridge && (bridgeInfo.isCenterTower || bridgeInfo.isPortalTower)) {
      const isMain = bridgeInfo.isCenterTower;
      drawBridgeSuspensionTower(
        p.x1 - p.w1 * 1.24,
        p.x1 + p.w1 * 1.24,
        p.y1,
        p.s1 * (isMain ? 5600 : 3200) * projScaleY,
        Math.max(2, p.w1 * (isMain ? 0.16 : 0.11)),
        isMain,
        curbColors[0]
      );
    }

    // Puente aéreo cruzando por encima (cruce en 8)
    if (gameState.bridgeCrossover && track.bridgeHeight) {
      const dl = ((p.i - gameState.bridgeCrossover.lo) % totalSegments + totalSegments) % totalSegments;
      const d2 = dl > totalSegments / 2 ? dl - totalSegments : dl;
      if (Math.abs(d2) <= 12) {
        const B = track.bridgeHeight;
        const ya1 = horizonY + p.s1 * (camY - (p.e1 + B)) * projScaleY;
        const ya2 = horizonY + p.s2 * (camY - (p.e2 + B)) * projScaleY;
        const deckTop = Math.min(ya1, ya2);
        const deckH = Math.max(3, Math.abs(ya2 - ya1) + 3);
        if (roadVisible && Math.abs(d2) <= 8) {
          drawQuad(p.x1, p.y1, p.w1 * 1.15, p.x2, p.y2, p.w2 * 1.15, 'rgba(0,0,0,0.34)');
        }
        ctx.fillStyle = '#3c3c46';
        ctx.fillRect(0, deckTop, CANVAS_WIDTH, deckH);
        ctx.fillStyle = '#e8a200';
        ctx.fillRect(0, deckTop - Math.max(2, p.s1 * 220 * projScaleY), CANVAS_WIDTH, Math.max(2, p.s1 * 220 * projScaleY));
        ctx.fillStyle = '#b4b8c4';
        ctx.fillRect(0, deckTop + deckH, CANVAS_WIDTH, Math.max(1.5, p.s1 * 110 * projScaleY));
        if (Math.abs(d2) === 10 || d2 === 0) {
          for (const sd of [-1.45, 1.45]) {
            ctx.fillStyle = '#6a6a74';
            ctx.fillRect(p.x1 + sd * p.w1 - p.w1 * 0.09, deckTop + deckH, p.w1 * 0.18, Math.max(0, p.y1 - (deckTop + deckH)));
          }
        }
        if (d2 === 0) {
          const pH = Math.max(6, p.s1 * 4800 * projScaleY);
          const pw = Math.max(2, p.w1 * 0.15);
          ctx.fillStyle = '#d44028';
          ctx.fillRect(p.x1 - p.w1 * 1.2 - pw / 2, deckTop - pH, pw, pH);
          ctx.fillRect(p.x1 + p.w1 * 1.2 - pw / 2, deckTop - pH, pw, pH);
        }
      }
    }

    if (!roadVisible) continue;

    // Túnel en vista principal
    if (track.tunnelRange) {
      const [tStart, tEnd] = track.tunnelRange;
      if (segIdx >= tStart && segIdx <= tEnd) {
        const isPortal = segIdx === tStart || segIdx === tEnd;
        const roofH1 = p.s1 * 2150 * projScaleY;
        const roofH2 = p.s2 * 2150 * projScaleY;
        const wallCol = isPortal ? '#9aa3b2' : (isAlt ? '#222630' : '#2c313d');
        const roofCol = isPortal ? '#7b8494' : (isAlt ? '#12151c' : '#181c26');

        drawQuad(p.x1 - p.w1 * 1.24, p.y1 - roofH1 * 0.5, p.w1 * 0.14, p.x2 - p.w2 * 1.24, p.y2 - roofH2 * 0.5, p.w2 * 0.14, wallCol);
        drawQuad(p.x1 + p.w1 * 1.24, p.y1 - roofH1 * 0.5, p.w1 * 0.14, p.x2 + p.w2 * 1.24, p.y2 - roofH2 * 0.5, p.w2 * 0.14, wallCol);
        drawQuad(p.x1, p.y1 - roofH1, p.w1 * 1.38, p.x2, p.y2 - roofH2, p.w2 * 1.38, roofCol);

        if (isPortal) {
          drawQuad(p.x1, p.y1 - roofH1 * 1.08, p.w1 * 1.44, p.x2, p.y2 - roofH2 * 1.08, p.w2 * 1.44, '#aeb7c4');
          drawQuad(p.x1, p.y1 - roofH1 * 0.94, p.w1 * 0.72, p.x2, p.y2 - roofH2 * 0.94, p.w2 * 0.72, '#00e5ff');
        } else if (segIdx % 7 === 0) {
          drawQuad(p.x1, p.y1 - roofH1 * 0.96, p.w1 * 0.44, p.x2, p.y2 - roofH2 * 0.96, p.w2 * 0.44, '#b8f8ff');
          drawQuad(p.x1 - p.w1 * 1.15, p.y1 - roofH1 * 0.42, p.w1 * 0.04, p.x2 - p.w2 * 1.15, p.y2 - roofH2 * 0.42, p.w2 * 0.04, '#ffaa00');
          drawQuad(p.x1 + p.w1 * 1.15, p.y1 - roofH1 * 0.42, p.w1 * 0.04, p.x2 + p.w2 * 1.15, p.y2 - roofH2 * 0.42, p.w2 * 0.04, '#ffaa00');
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
      for (const exit of trackGeometry.pitExits) {
        const offExit = (p.i - exit.start + totalSegments) % totalSegments;
        if (offExit < exit.length) {
          const r1 = Math.min(1, offExit / 14);
          const r2 = Math.min(1, (offExit + 1) / 14);
          const in1 = 1 + 0.06 * r1, in2 = 1 + 0.06 * r2;
          const out1 = in1 + 0.95 * r1, out2 = in2 + 0.95 * r2;
          drawQuad(p.x1 + camDir * p.w1 * (in1 + out1) / 2, p.y1, p.w1 * (out1 - in1) / 2, p.x2 + camDir * p.w2 * (in2 + out2) / 2, p.y2, p.w2 * (out2 - in2) / 2, '#3a3a40');
          if (offExit % 3 === 0) {
            drawQuad(p.x1 + camDir * p.w1 * (in1 + 0.04), p.y1, p.w1 * 0.03, p.x2 + camDir * p.w2 * (in2 + 0.04), p.y2, p.w2 * 0.03, '#ffd400');
          }
          if (offExit === 4 && p.w1 > 5) {
            const signX = p.x1 + camDir * p.w1 * 1.5;
            ctx.fillStyle = '#ff9a1f';
            ctx.fillRect(signX - p.w1 * 0.16, p.y1 - p.w1 * 0.32, p.w1 * 0.32, p.w1 * 0.16);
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
