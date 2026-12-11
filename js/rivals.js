import {
  SEGMENT_LENGTH,
  MAX_SPEED,
  TIRE_COMPOUNDS,
  DRIVER_NAMES,
  TEAM_COLORS,
  RIVAL_MAX_HP
} from './config.js';
import { getCategoryTracks } from './tracks.js';
import { gameState, showPopup, sendRadio } from './state.js';
import { trackGeometry } from './track-builder.js';
import { soundEngine } from './audio.js';
import { emitSparks } from './particles.js';
import { spawnTrackHazard } from './gameplay-events.js';

export const getTrackRivalSkill = () =>
  1 + (getCategoryTracks(gameState.activeCategoryIndex)[gameState.trackIndex].rivalSkill - 1) * 0.6;

export function spawnGridRivals() {
  const rivals = [];
  for (let i = 0; i < DRIVER_NAMES.length; i++) {
    rivals.push({
      trackPos: SEGMENT_LENGTH * (10 + i * 7),
      x: i % 2 ? 0.45 : -0.45,
      baseSpeed: MAX_SPEED * (0.6 + Math.random() * 0.16),
      color: TEAM_COLORS[i % TEAM_COLORS.length],
      tireIdx: 1 + (i % 4),
      wear: 0,
      hp: RIVAL_MAX_HP,
      pitTimer: 0,
      pitCooldown: 0,
      drsActive: false
    });
  }
  return rivals;
}

export function computeRivalTargetSpeed(rival, playerProgress) {
  const race = gameState.race;
  const totalSegments = gameState.totalSegments;
  const trackLength = gameState.trackLength;
  const tire = TIRE_COMPOUNDS[rival.tireIdx ?? 3];
  const wear = rival.wear || 0;

  const tireSpeed = race.rain ? tire.wetSpeed : tire.drySpeed;
  const tireGrip = (race.rain ? tire.wetGrip : tire.dryGrip) * (1 - 0.35 * Math.pow(wear, 1.5));
  const wearPenalty = 1 - 0.18 * wear * wear;
  const rainPenalty = race.wetness > 0.25 ? (rival.tireIdx === 5 ? 0.96 : 0.78 + 0.18 * tire.wetGrip) : 1;

  const segIdx = Math.floor((((rival.trackPos % trackLength) + trackLength) % trackLength) / SEGMENT_LENGTH) % totalSegments;
  const curvature = Math.min(5, Math.abs(trackGeometry.curvatures[segIdx] || 0));
  const cornerFactor = Math.max(0.45, 1 - (0.045 / Math.max(0.42, tireGrip)) * curvature);

  const hp = rival.hp ?? RIVAL_MAX_HP;
  const damageFactor = hp < 40 ? 0.86 + 0.14 * (hp / 40) : 1;
  const drsBoost = rival.drsActive ? 1.09 : 1;

  let targetSpeed =
    rival.baseSpeed *
    getTrackRivalSkill() *
    tireSpeed *
    wearPenalty *
    rainPenalty *
    damageFactor *
    drsBoost *
    1.06 *
    cornerFactor;

  if (race.safetyCarTimer > 0) {
    const gapFactor = rival.scTargetPos === undefined ? 0 : (rival.scTargetPos - rival.trackPos) / (20 * SEGMENT_LENGTH);
    targetSpeed = Math.min(MAX_SPEED * 0.82, MAX_SPEED * 0.62 * (1 + Math.max(-0.22, Math.min(0.45, gapFactor))));
    if (rival.trackPos < playerProgress) {
      const gapSegs = (playerProgress - rival.trackPos) / SEGMENT_LENGTH;
      targetSpeed = Math.min(targetSpeed, Math.max(0, race.speed) * Math.min(1.5, Math.max(0.4, (gapSegs - 2) / 6)));
    }
  }

  return targetSpeed;
}

export function updateRival(rival, playerProgress, dt) {
  const race = gameState.race;
  const totalSegments = gameState.totalSegments;
  const trackLength = gameState.trackLength;

  // Auto accidentado en pista: la grúa lo lleva lentamente hacia el costado
  if (rival.out) {
    if (rival.wreckTimer > 0) {
      rival.wreckTimer -= dt;

      // A partir de los 20s restantes la grúa empieza a moverse hacia el borde
      if (rival.wreckTimer < 20) {
        const exitDirection = rival.wreckAngle >= 0 ? 1 : -1;
        rival.x = (rival.x || 0) + exitDirection * 0.4 * dt;
      }
    }
    return;
  }

  if (rival.pitTimer > 0) {
    rival.pitTimer -= dt;
    rival.currentSpeed = 0;
    if (rival.pitTimer <= 0) {
      rival.pitTimer = 0;
      rival.wear = 0;
      rival.puncture = false;
      rival.hp = Math.min(RIVAL_MAX_HP, (rival.hp ?? RIVAL_MAX_HP) + 40);
      rival.tireIdx = race.rain ? 5 : (2 + Math.floor(Math.random() * 2));
    }
    return;
  }

  if (rival.slowTimer > 0) rival.slowTimer -= dt;

  const segIdx = Math.floor((((rival.trackPos % trackLength) + trackLength) % trackLength) / SEGMENT_LENGTH) % totalSegments;
  const inDrsZone = !race.isQualifying && !race.rain && race.safetyCarTimer <= 0 && race.lap >= 2 &&
    trackGeometry.drsZones.some(zone => segIdx >= zone[0] && segIdx <= zone[1]);
  rival.drsActive = inDrsZone && ((Math.floor(rival.trackPos / 3000) + race.cars.indexOf(rival)) % 3 === 0);

  const targetSpeed = rival.retiringAux
    ? Math.min(computeRivalTargetSpeed(rival, playerProgress), MAX_SPEED * 0.45)
    : computeRivalTargetSpeed(rival, playerProgress) * (rival.slowTimer > 0 ? 0.6 : 1);
  if (rival.currentSpeed === undefined) rival.currentSpeed = targetSpeed;

  rival.currentSpeed += Math.max(
    -MAX_SPEED * 1.2 * dt,
    Math.min((MAX_SPEED / 3.9) * (rival.accelFactor || 1) * dt, targetSpeed - rival.currentSpeed)
  );
  rival.trackPos += rival.currentSpeed * dt;

  // Accidente leve: el auto sigue despacio y sale por la próxima salida auxiliar sin SC ni grúa
  if (rival.retiringAux && !race.isQualifying) {
    for (const aux of trackGeometry.auxExits) {
      const offAux = (segIdx - aux.start + totalSegments) % totalSegments;
      if (offAux >= 4 && offAux < aux.length) {
        rival.x += (aux.side * 1.65 - rival.x) * Math.min(1, dt * 3.2);
        if (Math.abs(rival.x) > 1.35) {
          rival.out = true;
          rival.trackPos = -1e9;
          rival.retiringAux = false;
          const driverName = DRIVER_NAMES[race.cars.indexOf(rival)] || 'Un rival';
          showPopup(driverName + ' salió por escape auxiliar', '#ffd400');
        }
        return;
      }
    }
  }

  if (!race.isQualifying) {
    const tire = TIRE_COMPOUNDS[rival.tireIdx ?? 3];
    const curvature = Math.abs(trackGeometry.curvatures[segIdx] || 0);
    const speedRatio = Math.abs(rival.currentSpeed || 0) / MAX_SPEED;

    rival.wear = Math.min(
      1,
      (rival.wear || 0) + (race.rain ? tire.wetWearRate : tire.dryWearRate) * (1 + 0.35 * curvature) * Math.max(0.2, speedRatio) * dt
    );

    // Pequeños errores ocasionales en curvas cerradas (dejan escombros o aceite)
    if (curvature > 4.2 && speedRatio > 0.62 && Math.random() < 0.008 * dt * 60 && !(rival.slowTimer > 0)) {
      rival.slowTimer = 1.2;
      spawnTrackHazard(rival.trackPos, rival.x, Math.random() < 0.65 ? 'oil' : 'debris');
    }

    // Pinchazo: si el desgaste llega a 98% y no está en boxes ni ya pinchado
    if (rival.wear >= 0.98 && !rival.puncture && !rival.pitTimer) {
      rival.puncture = true;
      rival.slowTimer = 1.5;
      spawnTrackHazard(rival.trackPos, rival.x, 'debris');
      const rivalName = DRIVER_NAMES[race.cars.indexOf(rival)] || 'Un rival';
      showPopup(rivalName + ' pinchó', '#ff9d5c');
      sendRadio(rivalName + ' tiene pinchazo');
    }

    // Con pinchazo la velocidad máxima queda limitada al 55%
    if (rival.puncture) {
      rival.currentSpeed = Math.min(rival.currentSpeed, MAX_SPEED * 0.55);
    }

    if (!(race.safetyCarTimer > 0) && segIdx >= gameState.pitEntrySegment && segIdx <= gameState.pitEntrySegment + 35 && !rival.pitCooldown) {
      const hp = rival.hp ?? RIVAL_MAX_HP;
      const needsPit =
        rival.wear > 0.72 ||
        hp < 35 ||
        (race.rain && rival.tireIdx !== 5 && Math.random() < 0.7) ||
        (!race.rain && race.wetness < 0.25 && rival.tireIdx === 5 && Math.random() < 0.75);

      if (needsPit) {
        rival.pitTimer = 2.6 + Math.random() * 1.1;
        rival.pitCooldown = 15;
        rival.currentSpeed = 0;
        rival.x = 1.25;
      }
    }
    if (rival.pitCooldown > 0) rival.pitCooldown -= dt;
  }
}

export function damageRival(rival, damageAmount) {
  if (!rival || rival.out) return;
  const remainingHp = Math.max(0, (rival.hp ?? RIVAL_MAX_HP) - damageAmount);
  rival.hp = remainingHp;

  if (remainingHp <= 0) {
    spawnTrackHazard(rival.trackPos, rival.x, 'debris');
    rival.out = true;
    // El auto queda en pista visible con grúa durante 28 segundos antes de desaparecer
    rival.wreckTimer = 28;
    rival.wreckAngle = (Math.random() < 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.7);

    const race = gameState.race;
    const rivalIndex = race.cars.indexOf(rival);
    const driverName = DRIVER_NAMES[rivalIndex] || 'Un rival';
    showPopup(driverName + ' abandonó por daños', '#ff9d5c');
    sendRadio(driverName + ' fuera de carrera por choque');

    // Si el Safety Car no se usó todavía, o pasaron más de 60s desde el último, el accidente lo dispara
    const timeSinceLastSc = race.totalTime - (race.scLastEndTime || 0);
    const canTriggerSc = !race.scTriggered || timeSinceLastSc > 60;
    if (race && canTriggerSc && !race.isQualifying) {
      race.scTriggered = true;
      setTimeout(() => {
        if (!race.over && race.safetyCarTimer <= 0) {
          race.safetyCarTimer = 18 + Math.random() * 5;
          race.radioFlags.scFollow = false;
          race.safetyCarAge = 0;
          race.safetyCarSide = Math.random() < 0.5 ? -1 : 1;
          race.safetyCarSeen = false;
          race.safetyCarAlpha = 0;
          race.safetyCarX = 2.4;
          race.banner = {
            timer: 5,
            text: '¡SAFETY CAR!',
            sub: 'Grúa retirando a ' + driverName + ' · límite 205 km/h',
            color: '#ffd400'
          };
          soundEngine.warn();
        }
      }, 1200);
    }
  } else if (remainingHp < 42 && !rival.retiringAux) {
    rival.retiringAux = true;
    const race = gameState.race;
    const rivalIndex = race.cars.indexOf(rival);
    const driverName = DRIVER_NAMES[rivalIndex] || 'Un rival';
    showPopup(driverName + ' dañado: va a salida auxiliar', '#ffd400');
  }
}

export function handleRearCollision(rival) {
  const race = gameState.race;
  const armorFactor = 1 - 0.1 * gameState.upgrades.arm;
  const speedDelta = Math.max(0, ((rival.currentSpeed || 0) - Math.abs(race.speed)) / MAX_SPEED);

  race.hitFlash = 1;
  soundEngine.crash();
  emitSparks(16);
  race.hp -= (3 + 14 * speedDelta) * armorFactor;
  damageRival(rival, 14 + 24 * speedDelta);

  race.playerX += (race.playerX >= rival.x ? 1 : -1) * 0.2;
  rival.currentSpeed *= 0.45;
  rival.slowTimer = 2.5;
  rival.x += (rival.x >= race.playerX ? 1 : -1) * 0.2;

  if (!rival.out) {
    const rivalName = DRIVER_NAMES[race.cars.indexOf(rival)] || 'Un rival';
    showPopup(rivalName + ' te chocó y se dañó', '#f99');
  }
}

export function handleHeadOnCollision(rival) {
  const race = gameState.race;
  const armorFactor = 1 - 0.1 * gameState.upgrades.arm;
  const combinedSpeed = (Math.abs(race.speed) + rival.baseSpeed) / MAX_SPEED;

  rival.currentSpeed *= 0.4;
  rival.slowTimer = 2.5;
  race.hitFlash = 1;
  soundEngine.crash();
  emitSparks(30);
  race.hp -= (10 + 24 * combinedSpeed) * armorFactor;
  damageRival(rival, 28 + 38 * combinedSpeed);
  race.speed = 0;
  race.playerX += (race.playerX >= rival.x ? 1 : -1) * 0.4;
}
