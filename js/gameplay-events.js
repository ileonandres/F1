import { MAX_SPEED, SEGMENT_LENGTH, DRIVER_NAMES } from './config.js';
import { gameState, getMaxHp, showPopup, sendRadio, saveProgress } from './state.js';
import { soundEngine } from './audio.js';
import { emitSparks, emitTireSmoke } from './particles.js';

/**
 * Controla el minijuego de revoluciones durante las 5 luces rojas de la parrilla.
 */
export function updateLaunchControl(dt) {
  const race = gameState.race;
  const keys = gameState.keys;
  const revving = keys.arrowup || keys.w || keys.tt;

  if (revving) {
    race.launchRpm = Math.min(1, (race.launchRpm || 0) + dt * 0.88);
  } else {
    race.launchRpm = Math.max(0, (race.launchRpm || 0) - dt * 1.15);
  }
}

export function resolveLaunchStart() {
  const race = gameState.race;
  const rpm = race.launchRpm || 0;

  if (rpm >= 0.68 && rpm <= 0.88) {
    race.speed = MAX_SPEED * 0.36;
    race.nitro = Math.min(100, race.nitro + 18);
    race.banner = { timer: 2.2, text: '¡SALIDA COHETE!', sub: '+18% ERS · reacción perfecta', color: '#3ddc5a' };
    soundEngine.boost();
    emitSparks(12);
  } else if (rpm > 0.91) {
    race.speed = MAX_SPEED * 0.08;
    race.slideVel += (Math.random() < 0.5 ? -1 : 1) * 0.35;
    race.banner = { timer: 2.2, text: '¡PATINADA EN SALIDA!', sub: 'Demasiadas RPM al soltar embrague', color: '#ff6b5a' };
    emitTireSmoke(12);
    soundEngine.warn();
  }
}

/**
 * Genera manchas de aceite o escombros tras incidentes de rivales.
 */
export function spawnTrackHazard(trackPos, lateralX, type = 'oil') {
  const race = gameState.race;
  if (!race || race.isQualifying || race.hazards.length >= 8) return;

  const trackLength = gameState.trackLength;
  const wrappedZ = ((trackPos % trackLength) + trackLength) % trackLength;
  race.hazards.push({
    z: wrappedZ,
    x: Math.max(-0.85, Math.min(0.85, lateralX)),
    type,
    ttl: 38,
    cooldown: 0
  });
}

export function updateTrackHazards(dt) {
  const race = gameState.race;
  const trackLength = gameState.trackLength;
  const travelDir = Math.cos(race.headingOffset) >= 0 ? 1 : -1;

  for (const hazard of race.hazards) {
    hazard.ttl -= dt;
    if (hazard.cooldown > 0) hazard.cooldown -= dt;

    if (hazard.cooldown <= 0 && !race.isQualifying && race.fallTimer <= 0) {
      const dz = (((hazard.z - race.pos) * travelDir) % trackLength + trackLength) % trackLength;
      if (dz < SEGMENT_LENGTH * 2.2 && Math.abs(hazard.x - race.playerX) < 0.27) {
        hazard.cooldown = 3.0;
        if (hazard.type === 'oil') {
          const slideDir = race.playerX >= hazard.x ? 1 : -1;
          race.slideVel += slideDir * (0.48 + Math.random() * 0.25);
          showPopup('¡ACEITE EN PISTA!', '#ff9a1f');
          soundEngine.warn();
          emitTireSmoke(6);
        } else {
          const armorFactor = 1 - 0.1 * gameState.upgrades.arm;
          race.hp -= 8 * armorFactor;
          race.hitFlash = 0.6;
          race.speed *= 0.84;
          showPopup('¡ESCOMBROS! -8 VIDA', '#ff6b5a');
          soundEngine.crash();
          emitSparks(16);
          hazard.ttl = 0; // Los escombros se dispersan tras el impacto
        }
      }
    }
  }

  race.hazards = race.hazards.filter(hazard => hazard.ttl > 0);
}

/**
 * Misiones dinámicas del ingeniero durante la carrera para dar objetivos cortos emocionantes.
 */
export function updateEngineerMissions(dt) {
  const race = gameState.race;
  if (!race || race.isQualifying || race.over || race.countdown > 0) return;

  if (race.missionCooldown === undefined) race.missionCooldown = 10;

  if (!race.mission) {
    race.missionCooldown -= dt;
    if (race.missionCooldown <= 0 && race.safetyCarTimer <= 0) {
      assignNewMission(race);
    }
    return;
  }

  const mission = race.mission;
  mission.timer -= dt;

  const totalProgress = (race.lap - 1) * gameState.trackLength + race.pos;

  if (mission.type === 'overtake') {
    const targetRival = race.cars[mission.rivalIndex];
    if (!targetRival || targetRival.out || totalProgress > targetRival.trackPos) {
      completeMission(race, mission);
      return;
    }
  } else if (mission.type === 'slipstream') {
    if (race.inSlipstream) mission.progress += dt;
    if (mission.progress >= mission.goal) {
      completeMission(race, mission);
      return;
    }
  } else if (mission.type === 'clean_pace') {
    const fastEnough = race.speed > MAX_SPEED * 0.72 && Math.abs(race.playerX) <= 1.02 && race.hitFlash <= 0;
    if (fastEnough) mission.progress += dt;
    if (mission.progress >= mission.goal) {
      completeMission(race, mission);
      return;
    }
  }

  if (mission.timer <= 0) {
    showPopup('Objetivo vencido', '#aaa');
    race.mission = null;
    race.missionCooldown = 20 + Math.random() * 14;
  }
}

function assignNewMission(race) {
  const totalProgress = (race.lap - 1) * gameState.trackLength + race.pos;
  const rivalsAhead = race.cars
    .map((rival, index) => ({ rival, index, gap: rival.trackPos - totalProgress }))
    .filter(entry => !entry.rival.out && entry.gap > SEGMENT_LENGTH * 3 && entry.gap < SEGMENT_LENGTH * 95)
    .sort((a, b) => a.gap - b.gap);

  const roll = Math.random();

  if (rivalsAhead.length > 0 && roll < 0.5) {
    const target = rivalsAhead[Math.min(rivalsAhead.length - 1, Math.floor(Math.random() * 2))];
    const rivalName = DRIVER_NAMES[target.index] || 'Rival';
    race.mission = {
      type: 'overtake',
      label: 'DUELO: Pasa a ' + rivalName,
      rivalIndex: target.index,
      timer: 28,
      maxTime: 28,
      progress: 0,
      goal: 1,
      rewardCredits: 120,
      rewardNitro: 25
    };
    sendRadio('Objetivo: supera a ' + rivalName + ' (+120 cr)');
  } else if (roll < 0.78) {
    race.mission = {
      type: 'slipstream',
      label: 'REBUFO: Aguanta 2.5s detrás de un rival',
      timer: 24,
      maxTime: 24,
      progress: 0,
      goal: 2.5,
      rewardCredits: 90,
      rewardNitro: 30
    };
    sendRadio('Misión: usa el rebufo 2.5s (+90 cr)');
  } else {
    race.mission = {
      type: 'clean_pace',
      label: 'RITMO PURO: 10s a fondo sin salirte',
      timer: 20,
      maxTime: 20,
      progress: 0,
      goal: 10,
      rewardCredits: 100,
      rewardNitro: 20
    };
    sendRadio('Misión: mantén ritmo limpio 10s (+100 cr)');
  }
}

function completeMission(race, mission) {
  gameState.credits += mission.rewardCredits;
  race.nitro = Math.min(100, race.nitro + mission.rewardNitro);
  saveProgress();
  showPopup('¡MISIÓN! +' + mission.rewardCredits + ' cr', '#3ddc5a');
  sendRadio('¡Bien hecho! +' + mission.rewardCredits + ' cr y +' + mission.rewardNitro + '% nitro');
  soundEngine.coin();
  race.mission = null;
  race.missionCooldown = 24 + Math.random() * 14;
}
