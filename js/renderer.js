import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  HORIZON_Y,
  SEGMENT_LENGTH,
  TIMES_OF_DAY
} from './config.js';
import { getCategoryTracks } from './tracks.js';
import { ctx, gameState, wrapAngle, shadeHex, lerpHex, getMaxHp } from './state.js';
import { trackGeometry, getTrackTangent, isInTunnel } from './track-builder.js';
import { drawNightSky } from './sky.js';
import { drawParticles } from './particles.js';
import { drawDirectionalSky, drawHorizonLandscape, drawCar3D } from './render-sprites.js';
import {
  renderChaseCamera,
  renderFree3DCamera,
  renderSideCamera,
  renderTopDownCamera
} from './render-cameras.js';
import { drawWeatherAndSpeedEffects, drawRaceHud } from './render-hud.js';
import { drawMenuAndOverlays } from './render-menus.js';

function getAbsoluteCameraBgScroll() {
  const race = gameState.race;
  const tangent = getTrackTangent(race.pos);
  const camAngle = race.camHeading === undefined ? tangent + race.headingOffset : race.camHeading;
  return -camAngle * 305.58;
}

export function drawFrame() {
  const race = gameState.race;
  const keys = gameState.keys;
  const totalSegments = gameState.totalSegments;
  const camMode = gameState.cameraMode;
  const savedBgScroll = gameState.bgScroll;

  if (camMode === 5) gameState.bgScroll = getAbsoluteCameraBgScroll();
  else gameState.bgScroll += [0, 960, 480, 0, 0][camMode];

  const bgScroll = gameState.bgScroll;
  const isChaseCam = camMode < 2 || camMode === 4;
  const timeIndex = (gameState.raceNumber - 1) % 3;
  const baseTimeOfDay = TIMES_OF_DAY[timeIndex];
  const rainSky = Math.max(0, Math.min(1, race.rainLevel ?? (race.rain ? 1 : 0)));
  const stormSkyPalette = [['#1e232c', '#3c434f'], ['#1a1e28', '#343946'], ['#05070c', '#131722']][timeIndex];
  const timeOfDay = rainSky > 0.01
    ? {
        ...baseTimeOfDay,
        sky: [
          lerpHex(baseTimeOfDay.sky[0], stormSkyPalette[0], rainSky),
          lerpHex(baseTimeOfDay.sky[1], stormSkyPalette[1], rainSky)
        ]
      }
    : baseTimeOfDay;
  const track = getCategoryTracks(gameState.activeCategoryIndex)[gameState.trackIndex];

  const groundColors = track.groundColors.map(col => shadeHex(col, [1, 0.8, 0.35][timeIndex]));
  const roadColors = track.roadColors.map(col => shadeHex(col, [1, 0.85, 0.6][timeIndex]));
  const mountainColor = shadeHex(track.mountainColor, [1, 0.8, 0.35][timeIndex]);
  const curbColors = track.curbColors;

  // Iluminación direccional y sombras dinámicas
  const sunRawX = (((700 + bgScroll) % 1920) + 1920) % 1920 - 200;
  let sunDeltaX = sunRawX - CANVAS_WIDTH / 2;
  sunDeltaX = ((sunDeltaX % 1920) + 1920 + 960) % 1920 - 960;
  const sunAngle = (sunDeltaX / 1920) * 2 * Math.PI;
  const [shadowDist, shadowAlpha, shadowSoft] = [[8, 0.32, 0], [26, 0.34, 0], [20, 0.72, 0]][timeIndex];

  gameState.shadowConfig = {
    dx: -Math.sin(sunAngle) * shadowDist * 2.2,
    dy: Math.cos(sunAngle) * shadowDist * 0.8,
    a: shadowAlpha * (1 - 0.8 * race.wetness),
    r: 1 + shadowDist / 40,
    pa: shadowSoft * (1 - 0.8 * race.wetness),
    pc: timeIndex === 1 ? '255,190,120' : '170,190,255'
  };

  // Cabeceo suave de cámara según pendiente
  const camDir = camMode === 1 ? -race.cameraDir : race.cameraDir;
  const baseIdx = Math.floor(race.pos / SEGMENT_LENGTH);
  const segSubOffset = race.pos % SEGMENT_LENGTH;
  const groundElev =
    (trackGeometry.elevations[baseIdx % totalSegments] || 0) +
    ((trackGeometry.elevations[(baseIdx + 1) % totalSegments] || 0) -
      (trackGeometry.elevations[baseIdx % totalSegments] || 0)) *
      (segSubOffset / SEGMENT_LENGTH);

  const elevAhead = trackGeometry.elevations[(baseIdx + camDir * 6 + totalSegments) % totalSegments] ?? groundElev;
  const elevBehind = trackGeometry.elevations[(baseIdx - camDir * 4 + totalSegments) % totalSegments] ?? groundElev;
  const rawSlope = (elevAhead - elevBehind) / (10 * SEGMENT_LENGTH);
  gameState.cameraPitch = (gameState.cameraPitch || 0) + (Math.max(-0.35, Math.min(0.35, rawSlope)) - (gameState.cameraPitch || 0)) * 0.15;

  const pitchPx = isChaseCam ? gameState.cameraPitch * (gameState.cameraPitch > 0 ? 10 : 52) : 0;
  const horizonY = HORIZON_Y + pitchPx;
  const sunPosY = timeOfDay.celestialBody.y + pitchPx * 0.6;

  // 1. Cielo, estrellas, sol/luna y paisaje lejano
  drawDirectionalSky(timeOfDay, timeIndex, horizonY, sunPosY, sunDeltaX, rainSky, bgScroll);
  if (timeOfDay.hasStars) drawNightSky();
  ctx.save();
  ctx.globalAlpha = Math.max(0.1, 1 - 0.88 * rainSky);
  ctx.fillStyle = timeOfDay.celestialBody.color;
  ctx.beginPath();
  ctx.arc(CANVAS_WIDTH / 2 + sunDeltaX, sunPosY, timeOfDay.celestialBody.radius, 0, 7);
  ctx.fill();
  ctx.restore();
  drawHorizonLandscape(bgScroll, horizonY, mountainColor, timeIndex, track);

  ctx.fillStyle = groundColors[0];
  ctx.fillRect(0, horizonY, CANVAS_WIDTH, CANVAS_HEIGHT - horizonY);

  // 2. Cámara activa
  const nightLights = [];
  if (camMode === 2) renderSideCamera(groundColors, roadColors, curbColors, timeOfDay, track, timeIndex);
  else if (camMode === 3) renderTopDownCamera(groundColors, roadColors, curbColors, timeOfDay, track);
  else if (camMode === 5) renderFree3DCamera(groundColors, roadColors, curbColors, track, timeIndex);
  else renderChaseCamera(groundColors, roadColors, curbColors, timeOfDay, track, timeIndex, horizonY, groundElev, nightLights);

  // 3. Niebla de horizonte y oscuridad de túnel
  if (camMode !== 3) {
    const hex = timeOfDay.sky[1];
    const r = parseInt(hex.substr(1, 2), 16);
    const g = parseInt(hex.substr(3, 2), 16);
    const b = parseInt(hex.substr(5, 2), 16);
    const fogH = 28 + 60 * race.wetness;
    const fogGrad = ctx.createLinearGradient(0, horizonY, 0, horizonY + fogH);
    fogGrad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',' + (0.22 + 0.55 * race.wetness).toFixed(2) + ')');
    fogGrad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, horizonY, CANVAS_WIDTH, fogH);
  }

  const playerInTunnel = isInTunnel(Math.floor(race.pos / SEGMENT_LENGTH));
  if (timeOfDay.tint) {
    ctx.fillStyle = timeOfDay.tint;
    ctx.fillRect(0, camMode === 3 ? 0 : horizonY, CANVAS_WIDTH, camMode === 3 ? CANVAS_HEIGHT : CANVAS_HEIGHT - horizonY);
  }
  if (playerInTunnel && camMode !== 3) {
    ctx.fillStyle = 'rgba(4, 10, 24, 0.48)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  // Faroles de pista de noche
  if (nightLights.length) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const baseAlpha = 0.2 + 0.2 * race.wetness;
    for (let i = 0; i < nightLights.length; i += 5) {
      const ly = nightLights[i + 1];
      const rad = nightLights[i + 2];
      const alpha = baseAlpha * nightLights[i + 4];
      for (const lx of [nightLights[i], nightLights[i + 3]]) {
        ctx.fillStyle = 'rgba(255,240,200,' + (alpha * 0.35) + ')';
        ctx.beginPath();
        ctx.arc(lx, ly - rad, rad * 3, 0, 7);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,246,220,' + alpha + ')';
        ctx.beginPath();
        ctx.arc(lx, ly - rad, rad, 0, 7);
        ctx.fill();
        if (race.wetness > 0.2) {
          ctx.fillStyle = 'rgba(255,240,200,' + (alpha * 0.3) + ')';
          ctx.fillRect(lx - rad * 0.45, ly, rad * 0.9, rad * 6 * race.wetness);
        }
      }
    }
    ctx.restore();
  }

  const lightsActive = (timeOfDay.hasHeadlights && gameState.lightsOn) || playerInTunnel;
  if (lightsActive && (camMode === 0 || camMode === 4)) {
    const carCenterY = camMode === 4 ? CANVAS_HEIGHT - 56 : CANVAS_HEIGHT - 31;
    const nearReachY = camMode === 4 ? HORIZON_Y + 55 : HORIZON_Y + 42;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Luz ambiental muy suave alrededor del auto y el asfalto cercano
    const nearPool = ctx.createRadialGradient(
      CANVAS_WIDTH / 2, carCenterY - 12, 6,
      CANVAS_WIDTH / 2, carCenterY - 22, 115
    );
    nearPool.addColorStop(0, 'rgba(235, 244, 255, 0.16)');
    nearPool.addColorStop(0.5, 'rgba(220, 236, 255, 0.07)');
    nearPool.addColorStop(1, 'rgba(220, 236, 255, 0)');
    ctx.fillStyle = nearPool;
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH / 2, carCenterY - 22, 115, 0, Math.PI * 2);
    ctx.fill();

    // Dos haces delanteros muy tenues sobre el suelo cercano sin tapar lo que viene adelante
    const beamGrad = ctx.createLinearGradient(0, carCenterY - 8, 0, nearReachY);
    beamGrad.addColorStop(0, 'rgba(245, 248, 255, 0.13)');
    beamGrad.addColorStop(0.65, 'rgba(230, 242, 255, 0.04)');
    beamGrad.addColorStop(1, 'rgba(230, 242, 255, 0)');
    ctx.fillStyle = beamGrad;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(CANVAS_WIDTH / 2 + side * 8, carCenterY - 10);
      ctx.lineTo(CANVAS_WIDTH / 2 + side * 20, carCenterY - 10);
      ctx.lineTo(CANVAS_WIDTH / 2 + side * 66, nearReachY);
      ctx.lineTo(CANVAS_WIDTH / 2 + side * 6, nearReachY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Clima, chispas y auto del jugador en vista persecución
  drawWeatherAndSpeedEffects(isChaseCam);
  drawParticles(ctx);

  const steerTilt = ((keys.arrowright || keys.d || keys.tr) ? 1 : 0) - ((keys.arrowleft || keys.a || keys.tl) ? 1 : 0);
  if (isChaseCam && (race.hitFlash <= 0 || race.spinTimer > 0 || ((race.hitFlash * 12) | 0) % 2)) {
    const relHeading = wrapAngle(race.headingOffset - (race.cameraDir < 0 ? Math.PI : 0));
    const yaw =
      race.visualRoll * 2.2 +
      race.spinAngle +
      (camMode === 1 ? wrapAngle(relHeading + Math.PI) : relHeading) +
      (race.oversteer > 3.4 && !(race.spinTimer > 0) ? Math.sin(performance.now() / 40) * 0.07 : 0);
    const pitchTilt = (gameState.cameraPitch || 0) * 0.45;

    if (camMode === 4) {
      gameState.car3dPitchFactor = 0.44 - pitchTilt;
      ctx.save();
      ctx.translate(CANVAS_WIDTH / 2 + steerTilt * 5, CANVAS_HEIGHT - 56 - pitchTilt * 14);
      ctx.scale(0.45, 0.45);
      drawCar3D(0, 0, yaw, race.drsActive);
      ctx.restore();
      gameState.car3dPitchFactor = 0.32;
    } else {
      gameState.car3dPitchFactor = 0.32 - pitchTilt;
      drawCar3D(
        CANVAS_WIDTH / 2 + steerTilt * 5,
        CANVAS_HEIGHT - 31 - pitchTilt * 14 + (race.speed > 0 ? Math.sin(race.pos / 40) * 1.5 : 0),
        yaw,
        race.drsActive
      );
      gameState.car3dPitchFactor = 0.32;
    }

    // Realce sutil sobre el propio auto + piloto trasero rojo en noche/túnel/lluvia
    if (lightsActive || race.wetness > 0.35) {
      const carX = CANVAS_WIDTH / 2 + steerTilt * 5;
      const carY = camMode === 4 ? CANVAS_HEIGHT - 56 - pitchTilt * 14 : CANVAS_HEIGHT - 31 - pitchTilt * 14;
      const carScale = camMode === 4 ? 0.55 : 1;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (lightsActive) {
        const carGlow = ctx.createRadialGradient(carX, carY - 6 * carScale, 2, carX, carY - 6 * carScale, 42 * carScale);
        carGlow.addColorStop(0, 'rgba(245, 250, 255, 0.14)');
        carGlow.addColorStop(1, 'rgba(245, 250, 255, 0)');
        ctx.fillStyle = carGlow;
        ctx.beginPath();
        ctx.arc(carX, carY - 6 * carScale, 42 * carScale, 0, Math.PI * 2);
        ctx.fill();
      }
      if (race.cameraDir > 0) {
        const tailGlow = ctx.createRadialGradient(carX, carY + 3 * carScale, 1, carX, carY + 3 * carScale, 10 * carScale);
        tailGlow.addColorStop(0, 'rgba(255, 45, 45, 0.55)');
        tailGlow.addColorStop(1, 'rgba(255, 45, 45, 0)');
        ctx.fillStyle = tailGlow;
        ctx.beginPath();
        ctx.arc(carX, carY + 3 * carScale, 10 * carScale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  if (race.hp < getMaxHp() * 0.35) {
    for (let i = 0; i < 4; i++) {
      const ph = (performance.now() / 400 + i * 0.25) % 1;
      ctx.fillStyle = 'rgba(120,120,120,' + (0.5 * (1 - ph)) + ')';
      ctx.beginPath();
      ctx.arc(CANVAS_WIDTH / 2 + (i - 1.5) * 10 + Math.sin(ph * 6 + i) * 4, CANVAS_HEIGHT - 45 - ph * 40, 5 + ph * 7, 0, 7);
      ctx.fill();
    }
  }

  if (race.flipTimer > 0 && isChaseCam) {
    const fade = Math.sin(Math.PI * (1 - race.flipTimer / 0.5)) * 0.85;
    ctx.fillStyle = 'rgba(0,0,0,' + fade + ')';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.strokeStyle = 'rgba(255,255,255,' + (fade * 0.35) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
      const yy = (i * 43 + performance.now() / 3) % CANVAS_HEIGHT;
      ctx.moveTo(0, yy);
      ctx.lineTo(CANVAS_WIDTH, yy);
    }
    ctx.stroke();
  }

  // 5. HUD y menús superpuestos
  drawRaceHud(timeIndex);
  drawMenuAndOverlays();

  gameState.bgScroll = savedBgScroll;
}
