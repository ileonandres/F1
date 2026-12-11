import {
  SEGMENT_LENGTH,
  MAX_SPEED,
  TURBO_SPEED,
  RACE_LAPS,
  PIT_LANE_LENGTH,
  TIRE_COMPOUNDS,
  DRIVER_NAMES
} from './config.js';
import { getCategoryTracks } from './tracks.js';
import { gameState, getMaxHp, wrapAngle, showPopup, sendRadio, saveProgress } from './state.js';
import { trackGeometry, isInTunnel, getBridgeSegmentInfo } from './track-builder.js';
import { soundEngine } from './audio.js';
import {
  PARTICLE_KIND,
  emitSparks,
  emitTireSmoke,
  emitRainSpray,
  emitWaterSplash,
  emitNitroFlame,
  updateParticles
} from './particles.js';
import { updateRival, damageRival, handleRearCollision, handleHeadOnCollision } from './rivals.js';
import { finalizeRaceChampionship, finishQualifying } from './race-flow.js';
import {
  updateLaunchControl,
  resolveLaunchStart,
  updateTrackHazards,
  updateEngineerMissions
} from './gameplay-events.js';

export function getTireTempFactor() {
  const [minTemp, maxTemp] = gameState.activeTire.tempWindow;
  const temp = gameState.race.tireTemp;
  if (temp < minTemp) return 1 - 0.2 * Math.min(1, (minTemp - temp) / 30);
  if (temp > maxTemp) return 1 - 0.25 * Math.min(1, (temp - maxTemp) / 30);
  return 1;
}

export function triggerSpinOut(spinDir) {
  const race = gameState.race;
  const armorFactor = 1 - 0.1 * gameState.upgrades.arm;

  race.spinTimer = 1.7;
  race.headingOffset = 0;
  race.spinDir = spinDir;
  race.spinLoops = race.speed > MAX_SPEED * 0.7 ? 2 : 1;
  race.spinCooldown = 4;
  race.oversteerTimer = 0;
  race.hitFlash = 1;
  race.hp -= (8 + 10 * race.speed / MAX_SPEED) * armorFactor;
  race.tireWear = Math.min(1, race.tireWear + 0.08);

  soundEngine.crash();
  emitSparks(30);
  race.banner = { timer: 2.5, text: '¡TROMPO!', color: '#ff6b5a' };
}

function updateBridgeFall(dt) {
  const race = gameState.race;
  const track = getCategoryTracks(gameState.activeCategoryIndex)[gameState.trackIndex];
  const trackLength = gameState.trackLength;
  const armorFactor = 1 - 0.1 * gameState.upgrades.arm;

  race.fallTimer -= dt;
  race.fallVelY += 26000 * dt;
  race.fallZ = Math.max(0, race.fallZ - race.fallVelY * dt);
  race.pos += race.speed * Math.cos(race.headingOffset) * dt * 0.65;
  race.playerX += (race.playerX >= 0 ? 1 : -1) * dt * 0.4;
  race.spinAngle += (race.playerX >= 0 ? 1 : -1) * 7 * dt;
  race.totalTime += dt;
  race.lapTime += dt;

  if (race.fallZ <= 0 && !race.fallHit) {
    race.fallHit = true;
    if (track?.coastal) {
      emitWaterSplash(1.6);
      emitTireSmoke(8);
    } else {
      emitSparks(40);
      emitTireSmoke(14);
    }
    soundEngine.crash();
    race.hp -= Math.max(35, 55 * armorFactor);
  }

  if (race.fallTimer <= 0) {
    race.fallTimer = 0;
    race.fallVelY = 0;
    race.fallZ = 0;
    race.fallHit = false;
    race.spinAngle = 0;
    race.speed *= 0.25;
    race.playerX = Math.max(-0.7, Math.min(0.7, race.playerX * 0.3));
    race.hitFlash = 1.4;
    sendRadio('¡Caíste del puente! Vuelves a pista');
  }

  if (race.hp <= 0) {
    race.hp = 0;
    race.over = true;
    race.dnf = true;
    race.rewardCredits = 40;
    gameState.credits += 40;
    saveProgress();
    finalizeRaceChampionship((race.lap - 1) * trackLength + race.pos, true);
    soundEngine.crash();
  }
}

function updatePitStop(dt) {
  const race = gameState.race;
  const trackLength = gameState.trackLength;

  race.pitMinigamePhase = (race.pitMinigamePhase || 0) + dt * 1.7;
  if (race.pitHit && race.pitMinigamePhase < 0.25) race.pitHit = false;

  const indicator = Math.abs(((race.pitMinigamePhase % 2) + 2) % 2 - 1);
  if (race.pitHit && !race.pitJudged) {
    race.pitJudged = true;
    if (indicator > 0.38 && indicator < 0.62) {
      race.pitStopTimer = Math.min(race.pitStopTimer, 0.5);
      sendRadio('¡Parada perfecta!');
    } else {
      race.pitStopTimer += 0.8;
      sendRadio('Mala parada: +0.8 s');
    }
  }

  race.pitStopTimer -= dt;
  if (race.pitStopTimer <= 0) soundEngine.go();

  race.totalTime += dt;
  race.lapTime += dt;
  const totalProgress = (race.lap - 1) * trackLength + race.pos;
  for (const rival of race.cars) updateRival(rival, totalProgress, dt);
  race.speed = 0;
}

export function stepSimulation(dt) {
  const race = gameState.race;
  const keys = gameState.keys;
  const totalSegments = gameState.totalSegments;
  const trackLength = gameState.trackLength;
  const pitEntry = gameState.pitEntrySegment;
  const tire = gameState.activeTire;
  const upgrades = gameState.upgrades;
  const track = getCategoryTracks(gameState.activeCategoryIndex)[gameState.trackIndex];

  if (race.over || gameState.inMenu || gameState.showingQualiGrid || gameState.askingQuali || gameState.paused) {
    return;
  }

  // 1. Semáforo de salida + Launch Control
  if (race.countdown > 0) {
    race.countdown -= dt;
    updateLaunchControl(dt);

    const litLights = Math.min(5, Math.floor((race.countdownDuration - race.countdown) / 0.5));
    if (litLights > (race.litLightsPrev || 0)) {
      race.litLightsPrev = litLights;
      soundEngine.beep(600, 0.08, 'square', 0.12);
    }
    if (race.countdown <= 0) {
      race.countdown = 0;
      soundEngine.go();
      resolveLaunchStart();
    }
    return;
  }

  // 2. Caída desde puente elevado
  if (race.fallTimer > 0) {
    updateBridgeFall(dt);
    return;
  }

  // 3. Parada en boxes
  if (race.pitStopTimer > 0) {
    updatePitStop(dt);
    return;
  }

  // 4. Nitro / ERS y velocidad máxima
  const wantsTurbo = keys[' '] || keys.tt;
  const turboActive = wantsTurbo && race.nitro > 0;
  const nitroRegen = race.inSlipstream ? 19 : 7;
  race.nitro = Math.max(0, Math.min(100, race.nitro + (turboActive ? -28 : nitroRegen) * dt));
  race.turboActive = turboActive;
  if (turboActive && Math.random() < 0.75) emitNitroFlame(1);

  const punctureCap = race.puncture ? 0.58 : 1;
  let topSpeed =
    (turboActive ? TURBO_SPEED : MAX_SPEED) *
    (race.rain ? tire.wetSpeed : tire.drySpeed) *
    (1 - 0.18 * race.tireWear * race.tireWear) *
    (0.9 + 0.1 * getTireTempFactor()) *
    (1 + 0.04 * upgrades.eng - 0.012 * upgrades.wing) *
    (0.8 + 0.2 * Math.min(1, (race.hp / getMaxHp()) * 2)) *
    (race.inSlipstream ? 1.07 : 1) *
    (race.drsActive ? 1.12 : 1) *
    punctureCap;

  const currentSeg = Math.floor(race.pos / SEGMENT_LENGTH) % totalSegments;
  const nextSeg = (currentSeg + 1) % totalSegments;
  const slope = Math.max(-0.12, Math.min(0.12, (trackGeometry.elevations[nextSeg] - trackGeometry.elevations[currentSeg]) / SEGMENT_LENGTH));
  const headingDir = Math.cos(race.headingOffset) >= 0 ? 1 : -1;
  const directedSlope = slope * headingDir;

  let scLimit = Infinity;
  let scCloseBehind = false;
  if (race.safetyCarTimer > 0) {
    const tp0 = (race.lap - 1) * trackLength + race.pos;
    let minGap = race.safetyCarAge >= 4 ? race.safetyCarPos - tp0 : 1e9;
    for (const rival of race.cars) {
      if (!rival.out) {
        const dd = rival.trackPos - tp0;
        if (dd > 0 && dd < minGap) minGap = dd;
      }
    }
    const gapSegs = Math.max(0, minGap / SEGMENT_LENGTH);
    scCloseBehind = race.safetyCarAge >= 4 && gapSegs <= 6;
    scLimit =
      race.safetyCarAge < 4
        ? MAX_SPEED * 0.66
        : gapSegs <= 5
          ? MAX_SPEED * 0.61
          : MAX_SPEED * (0.62 + 0.18 * Math.max(0, Math.min(1, (gapSegs - 6) / 30)));
    topSpeed = Math.min(topSpeed, scLimit);
  }

  // Ajuste suave por pendiente (subida frena un poco, bajada permite pasar levemente sin adelantar bajo SC)
  const slopeTopFactor = 1 - Math.max(scCloseBehind ? 0 : -0.04, Math.min(0.06, directedSlope * 0.45));
  topSpeed *= slopeTopFactor;
  if (race.safetyCarTimer > 0 && !race.puncture) {
    const scFloor = scCloseBehind ? MAX_SPEED * 0.61 : MAX_SPEED * 0.62;
    topSpeed = Math.max(scFloor, Math.min(topSpeed, MAX_SPEED * 0.84));
  }

  // 5. Aceleración y frenado
  const isSpinLocked = race.spinTimer > 0;
  const accelerating = !isSpinLocked && (keys.arrowup || keys.w || keys.tl || keys.tr || keys.tt);
  const braking = isSpinLocked || keys.arrowdown || keys.s;

  const accelDelta = accelerating
    ? (race.speed < topSpeed
      ? (MAX_SPEED / 3.5) * (race.rain ? tire.wetSpeed : tire.drySpeed) * (1 + 0.08 * upgrades.eng)
      : 0)
    : braking
      ? (race.speed > 0 ? (-MAX_SPEED / 1.5) * (1 + 0.25 * upgrades.brk) : -MAX_SPEED / 3.5)
      : (race.speed > 0 ? -MAX_SPEED / 6 : MAX_SPEED / 6);

  race.speed += accelDelta * dt;

  // 6. Carril de boxes y salidas secundarias
  const pitOffset = (currentSeg - pitEntry + totalSegments) % totalSegments;
  const inPitWindow = pitOffset < PIT_LANE_LENGTH;
  const pitRamp = Math.min(1, pitOffset / 110, (PIT_LANE_LENGTH - pitOffset) / 30);
  const insidePitLane =
    inPitWindow &&
    race.cameraDir > 0 &&
    race.playerX > 0.97 + 0.18 * pitRamp &&
    race.playerX < 1.05 + 1.03 * pitRamp;

  if (!inPitWindow) race.pitDone = false;
  if (!inPitWindow || race.playerX < 0.92) race.inPit = false;
  else if (insidePitLane && pitOffset < 138 && !race.pitDone) race.inPit = true;

  // Detectar si el jugador está en una zona de escape auxiliar
  const inAuxEscape = !race.inPit && trackGeometry.auxExits.some(aux => {
    const offAux = (currentSeg - aux.start + totalSegments) % totalSegments;
    return offAux < aux.length && Math.abs(race.playerX) > 1.1 && Math.sign(race.playerX) === aux.side;
  });

  if (race.inPit) {
    if (race.speed > MAX_SPEED * 0.35) race.speed -= MAX_SPEED * 1.4 * dt;
  } else if (inAuxEscape) {
    // En zona de escape: frena progresivamente pero sin dañar el auto
    if (race.speed > MAX_SPEED * 0.15) race.speed -= MAX_SPEED * 0.5 * dt;
  } else if (!insidePitLane && Math.abs(race.playerX) > 1.12 && race.speed > MAX_SPEED / 4) {
    const offRatio = Math.min(1, (Math.abs(race.playerX) - 1.12) / 0.45);
    race.speed -= MAX_SPEED * 0.7 * offRatio * (1 - 0.15 * upgrades.sus) * dt;
  }

  if (race.speed > topSpeed) {
    const decelRate = race.safetyCarTimer > 0 ? 0.24 : 0.32;
    race.speed = Math.max(topSpeed, race.speed - MAX_SPEED * decelRate * dt);
  }
  if (braking && !isSpinLocked && race.speed <= 60) race.stopHoldTime = (race.stopHoldTime || 0) + dt;
  else if (!braking || race.speed > 200) race.stopHoldTime = 0;

  race.speed = Math.max((race.stopHoldTime > 0.35 || race.speed < -1) ? -MAX_SPEED * 0.2 : 0, race.speed);
  if (isSpinLocked && race.speed < 0) race.speed = 0;

  // 7. Desgaste, temperatura y agarre de neumáticos
  const speedRatio = Math.abs(race.speed) / MAX_SPEED;
  const isOffTrack = Math.abs(race.playerX) > 1;
  const moveFactor = Math.min(1, Math.abs(race.speed) / 1500);
  const lateralStep = dt * 2 * Math.max(speedRatio, isOffTrack ? 0.42 : 0) * moveFactor;
  const curvature = trackGeometry.curvatures[currentSeg];
  const tempFactor = getTireTempFactor();

  const wearIntensity =
    2.2 *
    moveFactor *
    (0.12 * speedRatio +
      0.2 * Math.min(6, race.oversteer) +
      (braking && !isSpinLocked && speedRatio > 0.15 ? speedRatio * speedRatio : 0) +
      (accelerating ? (speedRatio < 0.35 ? 0.25 * (1 - speedRatio / 0.35) : 0.08 * speedRatio) : 0) +
      Math.abs(Math.sin(race.headingOffset)) * 1.6 * speedRatio +
      ((keys.shift || keys.z || keys.hb) && !isSpinLocked ? 0.6 * speedRatio : 0) +
      (isSpinLocked ? speedRatio : 0) +
      (isOffTrack ? 0.25 * speedRatio : 0) +
      (race.turboActive ? 0.15 : 0));

  race.wearRateAvg = (race.wearRateAvg || 0) + (wearIntensity - (race.wearRateAvg || 0)) * Math.min(1, dt * 2);
  race.tireWear = Math.min(
    1,
    race.tireWear +
      (race.rain ? tire.wetWearRate : tire.dryWearRate) *
        (1 - 0.1 * upgrades.sus) *
        (1 + Math.max(0, race.tireTemp - tire.tempWindow[1]) / 25) *
        dt *
        wearIntensity
  );

  if (race.tireWear >= 0.98 && !race.puncture && !race.isQualifying) {
    race.puncture = true;
    race.hitFlash = 1.2;
    race.visualRoll += (Math.random() < 0.5 ? 1 : -1) * 0.35;
    emitTireSmoke(18);
    emitSparks(12);
    race.banner = { timer: 3.2, text: '¡PINCHAZO!', sub: 'Velocidad limitada · entra a boxes', color: '#ff3b30' };
    sendRadio('¡Neumático pinchado! Entra a boxes ahora');
    soundEngine.blowout();
  }

  const grip =
    (race.rain ? tire.wetGrip : tire.dryGrip) *
    (1 - 0.35 * Math.pow(race.tireWear, 1.5)) *
    (1 + 0.07 * upgrades.wing) *
    tempFactor *
    (race.puncture ? 0.72 : 1);

  const banking = trackGeometry.banking[currentSeg] || 0;
  const bankingSupport = 1 + Math.abs(banking) * 0.35;

  // 8. Agua costera (moja y frena el auto)
  const inCoastalWater = Boolean(track?.coastal && !isInTunnel(currentSeg) && Math.abs(race.playerX) > 1.75);
  if (inCoastalWater) {
    race.wetness = Math.min(1, race.wetness + dt * 1.4);
    race.soakedTimer = 3.0;
    if (Math.abs(race.speed) > 250) {
      race.speed -= MAX_SPEED * 1.25 * dt;
      if (Math.random() < 0.85) emitWaterSplash(Math.min(1.5, 0.5 + speedRatio));
      if (!race.waterWarnTimer || race.waterWarnTimer <= 0) {
        race.waterWarnTimer = 4.0;
        sendRadio('¡Cuidado con el agua! Te moja y te frena');
      }
    }
  }
  if (race.waterWarnTimer > 0) race.waterWarnTimer -= dt;
  if (race.soakedTimer > 0) {
    race.soakedTimer -= dt;
    race.wetness = Math.max(race.wetness, race.rain ? 1 : 0.65);
  }

  // 9. Dirección, freno de mano y cámara libre
  const steerInput = isSpinLocked
    ? 0
    : ((keys.arrowright || keys.d || keys.tr) ? 1 : 0) - ((keys.arrowleft || keys.a || keys.tl) ? 1 : 0);

  const camDir = race.cameraDir;
  const camBaseAngle = camDir < 0 ? Math.PI : 0;
  const relHeading0 = wrapAngle(race.headingOffset - camBaseAngle);
  const handbrake = !isSpinLocked && (keys.shift || keys.z || keys.hb);
  const freeSteering = !isSpinLocked && (handbrake || Math.abs(relHeading0) > 0.9);

  let relHeading = relHeading0;
  if (freeSteering) {
    relHeading += steerInput * (0.9 + 1.7 * Math.min(1, speedRatio * 2.5)) * dt;
    if (handbrake && speedRatio > 0.2) race.speed *= 1 - 0.3 * dt;
  } else {
    relHeading *= Math.max(0, 1 - 5 * dt);
  }
  race.headingOffset = wrapAngle(relHeading + camBaseAngle);

  const targetCamHeading =
    Math.atan2(
      trackGeometry.centerY[nextSeg] - trackGeometry.centerY[currentSeg],
      trackGeometry.centerX[nextSeg] - trackGeometry.centerX[currentSeg]
    ) + race.headingOffset;

  if (race.camHeading === undefined) race.camHeading = targetCamHeading;
  race.camHeading += wrapAngle(targetCamHeading - race.camHeading) * Math.min(1, dt * 3.5);

  if (race.flipTimer > 0) {
    race.flipTimer -= dt;
    gameState.bgScroll += (960 * dt) / 0.5;
    if (!race.flipped && race.flipTimer <= 0.25) {
      race.cameraDir = race.flipTarget;
      race.flipped = true;
    }
  } else if (
    !isSpinLocked &&
    ((camDir > 0 && Math.abs(wrapAngle(race.headingOffset)) > 2.0) ||
      (camDir < 0 && Math.abs(wrapAngle(race.headingOffset)) < 1.1))
  ) {
    race.flipTimer = 0.5;
    race.flipTarget = -camDir;
    race.flipped = false;
  }

  const punctureWobble = race.puncture ? Math.sin(race.totalTime * 16) * 0.22 * speedRatio * dt : 0;
  race.playerX +=
    (freeSteering ? 0 : camDir * steerInput * lateralStep * 1.2 * (0.7 + 0.3 * grip) * (isOffTrack ? 1.7 : 1)) -
    (lateralStep * speedRatio * curvature * 0.25) / (grip * bankingSupport) +
    (race.speed * Math.sin(race.headingOffset) * dt) / 2000 +
    (isSpinLocked ? race.spinDir * 0.45 * speedRatio * dt : 0) +
    punctureWobble;
  race.playerX = Math.max(-2.2, Math.min(2.2, race.playerX));

  // 10. Barandas rompibles y caída del puente (cualquier puente: Pista 11, Pista 17, Pista 18)
  const bridgeInfo = getBridgeSegmentInfo(currentSeg, track);
  const curElevation = trackGeometry.elevations[currentSeg] || 0;
  if (bridgeInfo.isOpenSpan && curElevation > 220 && Math.abs(race.playerX) > 1.18) {
    const side = race.playerX < 0 ? 'left' : 'right';
    if (!race.brokenRails) race.brokenRails = {};
    for (let offset = -5; offset <= 7; offset++) {
      const segIdx = ((currentSeg + offset) % totalSegments + totalSegments) % totalSegments;
      if (!race.brokenRails[segIdx]) race.brokenRails[segIdx] = {};
      race.brokenRails[segIdx][side] = true;
    }
    soundEngine.crash();
    emitSparks(38);
    race.hp -= 12 * (1 - 0.1 * upgrades.arm);
    race.fallTimer = 1.35;
    race.fallVelY = 0;
    race.fallZ = curElevation;
    race.fallHit = false;
    race.banner = { timer: 2.2, text: '¡CAÍDA DEL PUENTE!', color: '#ff3b30' };
    soundEngine.warn();
    return;
  }

  race.visualRoll +=
    (Math.max(-0.22, Math.min(0.22, steerInput * 0.12 + camDir * curvature * 0.022 * speedRatio + race.slideVel * 0.12)) -
      race.visualRoll) *
    Math.min(1, dt * 8);

  // 11. Sobreviraje, trompos y temperatura
  race.oversteer = (Math.abs(curvature) * speedRatio * speedRatio) / grip + Math.abs(race.slideVel) * 2.5;
  const thermalLoad =
    race.oversteer * 0.18 +
    Math.abs(Math.sin(race.headingOffset)) * 0.8 +
    (braking ? 0.9 * speedRatio : 0) +
    (accelerating ? 0.08 : 0);
  const targetTireTemp =
    (race.rain ? 20 : 32) +
    26 +
    66 * Math.min(1.5, thermalLoad + 0.32 * speedRatio) -
    22 * race.wetness +
    (tire.name === 'LLUVIA' && !race.rain ? 18 : 0);

  race.tireTemp += (targetTireTemp - race.tireTemp) * Math.min(1, dt * 0.25);
  race.spinCooldown = Math.max(0, race.spinCooldown - dt);

  if (isSpinLocked) {
    race.spinTimer -= dt;
    const progress = 1 - Math.max(0, race.spinTimer) / 1.7;
    race.spinAngle = race.spinDir * 6.2832 * race.spinLoops * (1 - Math.pow(1 - progress, 2));
  } else {
    race.spinAngle = 0;
    if (race.oversteer > 4.6 && race.speed > MAX_SPEED * 0.35 && race.spinCooldown <= 0 && Math.abs(race.headingOffset) < 0.5) {
      race.oversteerTimer += dt;
    } else {
      race.oversteerTimer = Math.max(0, race.oversteerTimer - dt * 1.5);
    }
    if (race.oversteerTimer > 0.7) triggerSpinOut(curvature >= 0 ? 1 : -1);
  }

  const wetMismatch = race.rain && tire.name !== 'LLUVIA' ? 1 - tire.wetGrip : 0;
  if (wetMismatch > 0 && speedRatio > 0.3 && !race.inPit && (race.oversteer > 1.5 || (braking && speedRatio > 0.5) || Math.abs(steerInput) > 0)) {
    race.skidTimer -= dt * (1 + Math.abs(curvature) * 0.35 + (braking ? 1 : 0));
    if (race.skidTimer <= 0) {
      race.skidTimer = 1 + Math.random() * 1.6;
      race.slideVel += (Math.random() < 0.5 ? -1 : 1) * (0.25 + wetMismatch * 0.8) * (0.6 + Math.random() * 0.6);
    }
  }

  race.playerX = Math.max(-2.2, Math.min(2.2, race.playerX + race.slideVel * dt));
  race.slideVel *= Math.max(0, 1 - 3 * dt);
  if (Math.abs(race.slideVel) > 0.12) race.speed *= 1 - 0.25 * dt;

  // 12. Guiado automático al centro del carril de boxes y activación del pit stop
  if (race.inPit && pitOffset > 80 && pitOffset < 138) {
    race.playerX += (0.55 - race.playerX) * Math.min(1, dt * 5);
  }
  if (race.inPit && !race.pitDone && pitOffset >= 128 && pitOffset <= 158 && !race.isQualifying) {
    race.pitDone = true;
    race.speed = 0;
    gameState.inMenu = true;
    gameState.inPitMenu = true;
    soundEngine.pit();
    gameState.selectedTireIdx = TIRE_COMPOUNDS.indexOf(tire);
  }

  // 13. Avance longitudinal y pendiente
  gameState.bgScroll -= trackGeometry.rawAngles[currentSeg] * ((race.speed * Math.cos(race.headingOffset) * dt) / SEGMENT_LENGTH) * 305.58;
  if (Math.abs(race.speed) > 300 && race.speed < topSpeed) {
    race.speed -= directedSlope * MAX_SPEED * 0.55 * dt;
  }

  race.pos += race.speed * Math.cos(race.headingOffset) * dt;
  if (race.speed * Math.cos(race.headingOffset) < 0 && race.pos < SEGMENT_LENGTH * 1.5) {
    race.pos = SEGMENT_LENGTH * 1.5;
    race.speed = 0;
  }

  race.totalTime += dt;
  race.lapTime += dt;
  race.score += (race.speed * dt) / 1000;
  race.hitFlash = Math.max(0, race.hitFlash - dt);
  race.recordFlash = Math.max(0, race.recordFlash - dt);

  // 14. Paso por meta / vueltas
  if (race.pos >= trackLength) {
    if (race.isQualifying) {
      finishQualifying();
      return;
    }
    race.pos -= trackLength;
    race.lap++;
    race.lapTimes.push(race.lapTime);
    soundEngine.lap();
    race.items.forEach(item => { item.collected = false; });

    if (gameState.bestLap === null || race.lapTime < gameState.bestLap) {
      gameState.bestLap = race.lapTime;
      race.recordFlash = 2.5;
      try {
        localStorage.setItem('f1b' + gameState.trackIndex, gameState.bestLap);
      } catch (err) {}
    }
    race.lapTime = 0;
  }

  // 15. Rivales, adelantamientos, rebufo y colisiones
  const totalProgress = (race.lap - 1) * trackLength + race.pos;
  let carsAhead = 0;
  let slipstreamFound = false;

  for (const rival of race.cars) {
    updateRival(rival, totalProgress, dt);

    if (rival.baseX !== undefined && !(rival.pitTimer > 0) && !rival.out && !rival.retiringAux) {
      const weaveX = rival.baseX + Math.sin(rival.trackPos / 5000 + rival.weavePhase) * 0.32 + (rival.avoidOffset || 0);
      const distBehindPlayer = totalProgress - rival.trackPos;
      let targetAvoid = 0;
      if (distBehindPlayer > 0 && distBehindPlayer < 18 * SEGMENT_LENGTH && Math.abs(weaveX - race.playerX) < 0.55 && race.cameraDir > 0) {
        targetAvoid = (weaveX >= race.playerX ? 1 : -1) * 0.7;
        if (distBehindPlayer < 6 * SEGMENT_LENGTH && Math.abs(rival.x - race.playerX) < 0.3) {
          rival.currentSpeed = Math.min(rival.currentSpeed, Math.max(0, race.speed) * 1.03);
        }
      }
      rival.avoidOffset = (rival.avoidOffset || 0) + (targetAvoid - (rival.avoidOffset || 0)) * Math.min(1, dt * 3);
      rival.x = Math.max(-0.92, Math.min(0.92, rival.baseX + Math.sin(rival.trackPos / 5000 + rival.weavePhase) * 0.32 + rival.avoidOffset));
    }

    const gap = rival.trackPos - totalProgress;
    const prevGap = rival.prevGap;
    if (prevGap !== undefined && !race.isQualifying && !(race.safetyCarTimer > 0)) {
      const rivalName = DRIVER_NAMES[race.cars.indexOf(rival)] || 'Rival';
      if (prevGap > 0 && gap <= 0 && gap > -6 * SEGMENT_LENGTH) showPopup('Pasaste a ' + rivalName + '!', '#9f9');
      else if (prevGap <= 0 && gap > 0 && gap < 6 * SEGMENT_LENGTH) showPopup(rivalName + ' te pasa', '#f99');
    }
    rival.prevGap = gap;

    if (gap > 0) {
      carsAhead++;
      const modGap = gap % trackLength;
      if (modGap > SEGMENT_LENGTH * 1.6 && modGap < SEGMENT_LENGTH * 14 && Math.abs(rival.x - race.playerX) < 0.3) {
        slipstreamFound = true;
      }
      if (modGap < SEGMENT_LENGTH * 1.6 && Math.abs(rival.x - race.playerX) < 0.28 && race.hitFlash <= 0) {
        if (prevGap !== undefined && prevGap <= SEGMENT_LENGTH * 0.3) {
          handleRearCollision(rival);
        } else {
          race.hitFlash = 1;
          soundEngine.crash();
          emitSparks(24);
          const preSpeed = race.speed;
          rival.currentSpeed *= 0.6;
          rival.slowTimer = 1.5;
          race.hp -= (6 + (22 * race.speed) / MAX_SPEED) * (1 - 0.1 * upgrades.arm);
          damageRival(rival, 12 + (28 * Math.abs(race.speed)) / MAX_SPEED);
          race.speed = Math.min(race.speed, rival.baseSpeed * 0.5);
          race.playerX += (race.playerX >= rival.x ? 1 : -1) * 0.35;
          if (preSpeed > MAX_SPEED * 0.65 && preSpeed > rival.baseSpeed * 1.7 && Math.random() < 0.45 && !isSpinLocked) {
            triggerSpinOut(race.playerX >= rival.x ? 1 : -1);
            race.speed = Math.min(race.speed, preSpeed * 0.6);
          }
        }
      }
    } else if (
      Math.cos(race.headingOffset) < 0 &&
      gap > -SEGMENT_LENGTH * 1.6 &&
      Math.abs(rival.x - race.playerX) < 0.28 &&
      race.hitFlash <= 0 &&
      !rival.out &&
      Math.abs(race.speed) > 200
    ) {
      handleHeadOnCollision(rival);
    }
  }
  race.place = carsAhead + 1;
  race.inSlipstream = slipstreamFound;

  // 16. Peligros dinámicos en pista y misiones de radio
  updateTrackHazards(dt);
  updateEngineerMissions(dt);

  // 17. Clima dinámico (lluvia y relámpagos)
  if (race.weatherChanges && !race.isQualifying && race.totalTime > race.weatherChangeTime) {
    race.rain = !race.rain;
    if (race.rain && !race.rainFinished) {
      race.rainFinished = true;
      race.weatherChangeTime = race.totalTime + 30 + Math.random() * 25;
    } else {
      race.weatherChanges = false;
    }
    soundEngine.warn();
    sendRadio(race.rain ? 'Llueve: pon neumáticos lluvia' : 'Para de llover: usa slicks');
    race.banner = {
      timer: 4,
      text: race.rain ? '¡EMPIEZA A LLOVER!' : '¡PARA LA LLUVIA!',
      color: race.rain ? '#7fc0ff' : '#ffd400'
    };
  }
  race.wetness += ((race.rain ? 1 : 0) - race.wetness) * Math.min(1, dt * 0.4);
  const rainBase = race.rainLevel ?? (race.rain ? 1 : 0);
  race.rainLevel = rainBase + ((race.rain ? 1 : 0) - rainBase) * Math.min(1, dt * 0.55);
  if (race.banner.timer > 0) race.banner.timer -= dt;

  // 18. Sistema DRS
  const segIdx = Math.floor(race.pos / SEGMENT_LENGTH) % totalSegments;
  const inDrsZone = trackGeometry.drsZones.some(zone => segIdx >= zone[0] && segIdx <= zone[1]);
  let carWithinDrsRange = false;
  if (!race.isQualifying && race.cars.length) {
    const drsRangeLimit = Math.max(Math.abs(race.speed), MAX_SPEED * 0.35);
    for (const rival of race.cars) {
      const gap = rival.trackPos - totalProgress;
      if (gap > 0 && gap < drsRangeLimit) {
        carWithinDrsRange = true;
        break;
      }
    }
  }

  const drsAllowed =
    !race.isQualifying &&
    race.lap >= 2 &&
    race.cameraDir > 0 &&
    inDrsZone &&
    !race.rain &&
    !(race.safetyCarTimer > 0) &&
    Math.abs(race.headingOffset) < 0.3 &&
    race.countdown <= 0 &&
    !(race.spinTimer > 0);

  if (!drsAllowed || braking) race.drsActive = false;
  race.drsAvailable = drsAllowed && carWithinDrsRange;

  if (race.drsRequested) {
    race.drsRequested = false;
    if (race.drsAvailable && !race.drsActive) {
      race.drsActive = true;
      soundEngine.beep(1000, 0.08, 'square', 0.1);
    }
  }
  if (race.drsAvailable && !race.drsNotified) {
    race.drsNotified = true;
    sendRadio('DRS disponible: pulsa E');
  }
  if (!inDrsZone) race.drsNotified = false;

  // 19. Partículas ambientales
  updateParticles(dt);
  if (Math.abs(race.playerX) > 1 && Math.abs(race.speed) > MAX_SPEED * 0.2 && Math.random() < 0.7) {
    emitSparks(2, PARTICLE_KIND.DIRT);
  }
  if (race.wetness > 0.3 && Math.abs(race.speed) > MAX_SPEED * 0.25) {
    emitRainSpray(Math.abs(race.speed) > MAX_SPEED * 0.7 ? 3 : 1);
  }
  if (Math.abs(Math.sin(race.headingOffset)) > 0.25 && Math.abs(race.speed) > MAX_SPEED * 0.2) {
    emitTireSmoke(2);
  }
  if (race.wetness > 0.7) {
    race.lightningTimer = (race.lightningTimer === undefined ? 8 + Math.random() * 20 : race.lightningTimer) - dt;
    if (race.lightningTimer <= 0) {
      race.lightningTimer = 15 + Math.random() * 30;
      race.lightningFlash = 1;
      setTimeout(() => soundEngine.noise(1.4, 0.4, 180), 500 + Math.random() * 700);
    }
  }
  race.lightningFlash = Math.max(0, (race.lightningFlash || 0) - dt * 3);

  // 20. Mensajes de radio del ingeniero
  if (race.radioMsg.timer > 0) race.radioMsg.timer -= dt;
  if (!race.isQualifying) {
    const flags = race.radioFlags;
    if (race.tireWear > 0.7 && !flags.wearWarn) { flags.wearWarn = true; sendRadio('Neumáticos al 70%: ¿boxes?'); }
    if (race.hp < getMaxHp() * 0.4 && !flags.hpWarn) { flags.hpWarn = true; sendRadio('Daños altos: boxes repara'); }
    if (race.lap === RACE_LAPS && !flags.lastLap) { flags.lastLap = true; sendRadio('¡Última vuelta! ¡A fondo!'); }
    if (race.totalTime > 8 && race.totalTime < 30 && !flags.forecast && (race.weatherChanges ? race.forecastRoll < 0.8 : race.forecastRoll < 0.2)) {
      flags.forecast = true;
      sendRadio(race.rain ? 'Podría parar la lluvia' : 'Pronostican lluvia pronto');
    }
    if (race.nitro >= 99 && !flags.nitroFull && race.totalTime > 5) { flags.nitroFull = true; sendRadio('Nitro al máximo'); }
    if (!flags.hotTires && race.tireTemp > tire.tempWindow[1] + 8 && race.totalTime > 10) { flags.hotTires = true; sendRadio('Neumáticos sobrecalentados'); }
    if (!flags.coldTires && race.tireTemp < tire.tempWindow[0] - 12 && race.totalTime > 25) { flags.coldTires = true; sendRadio('Neumáticos fríos: caldea'); }
    if ((race.wearRateAvg || 0) > 2.4) race.highWearTime = (race.highWearTime || 0) + dt;
    else race.highWearTime = 0;
    if (race.highWearTime > 4 && !flags.careTires) { flags.careTires = true; sendRadio('Cuida los neumáticos: suaviza'); }
  }

  // 21. Safety Car
  if (!race.isQualifying && race.scPlanned && !race.scTriggered && race.totalTime > race.scTriggerTime) {
    race.scTriggered = true;
    const victimIdx = Math.floor(Math.random() * race.cars.length);
    const victim = race.cars[victimIdx];
    victim.out = true;
    victim.wreckTimer = 28;
    victim.wreckAngle = (Math.random() < 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.7);
    if (victim.trackPos < totalProgress) {
      victim.trackPos = totalProgress + SEGMENT_LENGTH * 26;
    }

    race.safetyCarTimer = 20 + Math.random() * 5;
    race.radioFlags.scFollow = false;
    race.safetyCarAge = 0;
    race.safetyCarSide = Math.random() < 0.5 ? -1 : 1;
    race.safetyCarSeen = false;
    race.safetyCarAlpha = 0;
    race.safetyCarX = 2.4;
    race.banner = {
      timer: 5,
      text: '¡SAFETY CAR!',
      sub: 'Grúa retirando a ' + DRIVER_NAMES[victimIdx] + ' · límite 205 km/h',
      color: '#ffd400'
    };
    soundEngine.warn();
  }

  if (race.safetyCarTimer > 0) {
    race.safetyCarTimer -= dt;
    race.safetyCarAge += dt;
    const leaderPos = Math.max(totalProgress, ...race.cars.map(o => o.trackPos));
    const appear = Math.min(1, Math.max(0, (race.safetyCarAge - 4) / 1.6));
    const exit = Math.min(1, Math.max(0, race.safetyCarTimer / 2));
    const join = Math.min(1, Math.max(0, (race.safetyCarAge - 4) / 2.5));

    race.safetyCarAlpha = appear * exit;
    race.safetyCarX = race.safetyCarSide * 2.4 * ((1 - join) + (1 - exit));

    if (race.safetyCarAge >= 4) {
      if (!race.safetyCarSeen) {
        race.safetyCarSeen = true;
        race.safetyCarPos = leaderPos + 30 * SEGMENT_LENGTH;
        sendRadio('Safety car en pista');
      } else {
        race.safetyCarPos += MAX_SPEED * 0.62 * dt;
      }
      const carsAheadSc = race.cars.filter(o => !o.out && o.trackPos > totalProgress).sort((a, b) => b.trackPos - a.trackPos);
      const carsBehindSc = race.cars.filter(o => !o.out && o.trackPos <= totalProgress).sort((a, b) => b.trackPos - a.trackPos);
      carsAheadSc.forEach((o, i) => { o.scTargetPos = race.safetyCarPos - (6 + 2.6 * i) * SEGMENT_LENGTH; });
      carsBehindSc.forEach((o, i) => { o.scTargetPos = totalProgress - (5 + 2.6 * i) * SEGMENT_LENGTH; });

      if ((race.safetyCarPos - totalProgress) / SEGMENT_LENGTH > 45 && !race.radioFlags.scFollow) {
        race.radioFlags.scFollow = true;
        sendRadio('Acércate al safety car');
      }
    }

    if (race.safetyCarTimer <= 0) {
      race.safetyCarTimer = 0;
      race.scLastEndTime = race.totalTime;
      race.cars.forEach(o => { o.scTargetPos = undefined; });
      race.banner = { timer: 3.5, text: 'BANDERA VERDE', sub: '¡A correr!', color: '#3ddc5a' };
      soundEngine.go();
    }
  }

  // 22. Ítems coleccionables en pista
  const travelDir = Math.cos(race.headingOffset) >= 0 ? 1 : -1;
  for (const item of race.items) {
    if (item.collected) continue;
    const dz = (((item.z - race.pos) * travelDir) % trackLength + trackLength) % trackLength;
    if (dz < SEGMENT_LENGTH * 4 && Math.abs(item.x - race.playerX) < 0.3) {
      item.collected = true;
      if (item.type === 0) {
        gameState.credits += 25;
        saveProgress();
        showPopup('+25 cr', '#ffd400');
        soundEngine.coin();
      } else if (item.type === 1) {
        race.hp = Math.min(getMaxHp(), race.hp + 20);
        showPopup('+20 vida', '#3ddc5a');
        soundEngine.fix();
      } else {
        race.nitro = Math.min(100, race.nitro + 50);
        showPopup('+50 nitro', '#2fd0ff');
        soundEngine.nitro();
      }
    }
  }

  // 23. Fin de carrera por daño o bandera a cuadros
  if (race.popup.timer > 0) race.popup.timer -= dt;
  if (race.hp <= 0) {
    race.hp = 0;
    race.over = true;
    race.dnf = true;
    race.rewardCredits = 40;
    gameState.credits += 40;
    saveProgress();
    finalizeRaceChampionship(totalProgress, true);
    soundEngine.crash();
  }

  if (race.lap > RACE_LAPS) {
    race.lap = RACE_LAPS;
    race.over = true;
    race.rewardCredits = [600, 450, 350][race.place - 1] || (race.place <= 10 ? 200 : 100);
    gameState.credits += race.rewardCredits;
    saveProgress();
    finalizeRaceChampionship(totalProgress, false);
    soundEngine.fin();

    const catTracks = getCategoryTracks(gameState.activeCategoryIndex);
    if (race.place <= 3 && gameState.trackIndex + 1 === gameState.unlockedTracks && gameState.unlockedTracks < catTracks.length) {
      gameState.unlockedTracks++;
      race.newUnlock = true;
      if (!gameState.championship) {
        gameState.forcedTrackIndex = gameState.unlockedTracks - 1;
        try {
          localStorage.setItem('f1force', gameState.forcedTrackIndex);
        } catch (err) {}
      }
      try {
        localStorage.setItem('f1n', gameState.unlockedTracks);
      } catch (err) {}
    }
  }
}
