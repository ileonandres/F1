import { CANVAS_WIDTH, SEGMENT_LENGTH } from './config.js';
import { getCategoryTracks } from './tracks.js';
import { gameState } from './state.js';
import { trackGeometry } from './track-builder.js';

export const MINIMAP_WIDTH = 112;
export const MINIMAP_HEIGHT = 96;
export const minimapCanvas = document.createElement('canvas');
minimapCanvas.width = MINIMAP_WIDTH;
minimapCanvas.height = MINIMAP_HEIGHT;

let minX = 0;
let maxX = 1;
let minY = 0;
let maxY = 1;
let mapScale = 1;
let offsetX = 0;
let offsetY = 0;

export function projectToMinimap(segmentIndex) {
  const totalSegments = gameState.totalSegments;
  const wrapped = ((segmentIndex % totalSegments) + totalSegments) % totalSegments;
  return [
    offsetX + (trackGeometry.centerX[wrapped] - minX) * mapScale,
    offsetY + (trackGeometry.centerY[wrapped] - minY) * mapScale
  ];
}

export function rebuildMinimap() {
  const totalSegments = gameState.totalSegments;
  const { centerX, centerY, curvatures, drsZones, pitExits } = trackGeometry;
  const track = getCategoryTracks(gameState.activeCategoryIndex)[gameState.trackIndex];

  minX = Infinity;
  maxX = -Infinity;
  minY = Infinity;
  maxY = -Infinity;
  for (let i = 0; i < centerX.length; i++) {
    if (centerX[i] < minX) minX = centerX[i];
    if (centerX[i] > maxX) maxX = centerX[i];
    if (centerY[i] < minY) minY = centerY[i];
    if (centerY[i] > maxY) maxY = centerY[i];
  }
  mapScale = Math.min((MINIMAP_WIDTH - 12) / (maxX - minX), (MINIMAP_HEIGHT - 12) / (maxY - minY));
  offsetX = (MINIMAP_WIDTH - (maxX - minX) * mapScale) / 2;
  offsetY = (MINIMAP_HEIGHT - (maxY - minY) * mapScale) / 2;

  const mapCtx = minimapCanvas.getContext('2d');
  mapCtx.clearRect(0, 0, MINIMAP_WIDTH, MINIMAP_HEIGHT);
  mapCtx.lineCap = 'round';
  mapCtx.lineJoin = 'round';

  // Contorno negro
  mapCtx.beginPath();
  for (let i = 0; i <= totalSegments; i += 4) {
    const [px, py] = projectToMinimap(i);
    i === 0 ? mapCtx.moveTo(px, py) : mapCtx.lineTo(px, py);
  }
  mapCtx.lineWidth = 7;
  mapCtx.strokeStyle = '#000';
  mapCtx.stroke();

  // Color por intensidad de curva
  for (let i = 0; i < totalSegments; i += 4) {
    const curvature = Math.abs(curvatures[i]);
    const [x1, y1] = projectToMinimap(i);
    const [x2, y2] = projectToMinimap(i + 4);
    mapCtx.beginPath();
    mapCtx.moveTo(x1, y1);
    mapCtx.lineTo(x2, y2);
    mapCtx.lineWidth = 4;
    mapCtx.strokeStyle =
      curvature < 1 ? '#3ddc5a' :
      curvature < 2.8 ? '#ffe14a' :
      curvature < 4.2 ? '#ff9a1f' : '#ff3b30';
    mapCtx.stroke();
  }

  // Resaltado de túnel en cian
  if (track?.tunnelRange) {
    const [tStart, tEnd] = track.tunnelRange;
    mapCtx.save();
    mapCtx.strokeStyle = '#00e5ff';
    mapCtx.lineWidth = 7;
    mapCtx.globalAlpha = 0.65;
    mapCtx.beginPath();
    for (let i = tStart; i <= tEnd; i += 4) {
      const [px, py] = projectToMinimap(i);
      i === tStart ? mapCtx.moveTo(px, py) : mapCtx.lineTo(px, py);
    }
    mapCtx.stroke();
    mapCtx.restore();
  }

  // Resaltado de puente (cruce o viaducto costero)
  if (gameState.bridgeCrossover) {
    drawMinimapBridgeHighlight(mapCtx, gameState.bridgeCrossover.hi - 90, gameState.bridgeCrossover.hi + 90, gameState.bridgeCrossover.hi);
  } else if (track?.bridgeSpan) {
    const { start, end } = track.bridgeSpan;
    drawMinimapBridgeHighlight(mapCtx, start, end, Math.floor((start + end) / 2));
  }

  // Marcadores de salidas secundarias a boxes
  for (const exit of pitExits) {
    const [sx, sy] = projectToMinimap(exit.start + 12);
    mapCtx.fillStyle = '#ff9a1f';
    mapCtx.fillRect(sx - 2, sy - 2, 4, 4);
  }

  // Línea de meta
  const [startX, startY] = projectToMinimap(0);
  const [nextX, nextY] = projectToMinimap(3);
  const startAngle = Math.atan2(nextY - startY, nextX - startX) + Math.PI / 2;
  mapCtx.strokeStyle = '#fff';
  mapCtx.lineWidth = 2;
  mapCtx.beginPath();
  mapCtx.moveTo(startX - Math.cos(startAngle) * 4, startY - Math.sin(startAngle) * 4);
  mapCtx.lineTo(startX + Math.cos(startAngle) * 4, startY + Math.sin(startAngle) * 4);
  mapCtx.stroke();

  // Zonas DRS
  mapCtx.strokeStyle = '#00ff88';
  mapCtx.lineWidth = 1.3;
  drsZones.forEach(zone => {
    mapCtx.beginPath();
    for (let i = zone[0]; i <= zone[1]; i += 4) {
      const [px, py] = projectToMinimap(i);
      i === zone[0] ? mapCtx.moveTo(px, py) : mapCtx.lineTo(px, py);
    }
    mapCtx.stroke();
  });
}

function drawMinimapBridgeHighlight(mapCtx, startSeg, endSeg, centerSeg) {
  mapCtx.save();
  mapCtx.strokeStyle = '#ffd400';
  mapCtx.lineWidth = 5;
  mapCtx.beginPath();
  for (let i = startSeg; i <= endSeg; i += 10) {
    const [px, py] = projectToMinimap(i);
    i === startSeg ? mapCtx.moveTo(px, py) : mapCtx.lineTo(px, py);
  }
  mapCtx.stroke();
  const [bx, by] = projectToMinimap(centerSeg);
  mapCtx.strokeStyle = '#fff';
  mapCtx.lineWidth = 1.5;
  mapCtx.strokeRect(bx - 4, by - 4, 8, 8);
  mapCtx.restore();
}

export function drawHudMinimap(canvasCtx) {
  const race = gameState.race;
  const totalSegments = gameState.totalSegments;
  const trackLength = gameState.trackLength;
  const originX = CANVAS_WIDTH - MINIMAP_WIDTH - 6;
  const originY = 24;

  canvasCtx.fillStyle = 'rgba(0,0,0,.6)';
  canvasCtx.fillRect(originX, originY, MINIMAP_WIDTH, MINIMAP_HEIGHT);
  canvasCtx.drawImage(minimapCanvas, originX, originY);

  for (const rival of race.cars) {
    if (rival.out) continue;
    const [rx, ry] = projectToMinimap(Math.floor((rival.trackPos % trackLength) / SEGMENT_LENGTH));
    canvasCtx.fillStyle = rival.color;
    canvasCtx.fillRect(originX + rx - 1.5, originY + ry - 1.5, 3, 3);
  }

  const segFloat = race.pos / SEGMENT_LENGTH;
  const segBase = Math.floor(segFloat);
  const segFrac = segFloat - segBase;
  const [xA, yA] = projectToMinimap(segBase);
  const [xB, yB] = projectToMinimap(segBase + 1);
  const playerX = originX + xA + (xB - xA) * segFrac;
  const playerY = originY + yA + (yB - yA) * segFrac;
  const arrowAngle = Math.atan2(yB - yA, xB - xA) + (race.headingOffset || 0);

  canvasCtx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.25 * Math.sin(performance.now() / 150)) + ')';
  canvasCtx.beginPath();
  canvasCtx.arc(playerX, playerY, 7, 0, 7);
  canvasCtx.fill();

  canvasCtx.save();
  canvasCtx.translate(playerX, playerY);
  canvasCtx.rotate(arrowAngle);
  canvasCtx.fillStyle = '#fff';
  canvasCtx.strokeStyle = '#e10600';
  canvasCtx.lineWidth = 1.5;
  canvasCtx.beginPath();
  canvasCtx.moveTo(6, 0);
  canvasCtx.lineTo(-4, -4);
  canvasCtx.lineTo(-2, 0);
  canvasCtx.lineTo(-4, 4);
  canvasCtx.closePath();
  canvasCtx.fill();
  canvasCtx.stroke();
  canvasCtx.restore();

  canvasCtx.fillStyle = '#fff';
  canvasCtx.font = '9px "Courier New"';
  canvasCtx.fillText('Vuelta ' + (((segFloat / totalSegments) * 100) | 0) + '%', originX + 4, originY + MINIMAP_HEIGHT - 3);
}
