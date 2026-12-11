import {
  SEGMENT_LENGTH,
  MAX_SPEED,
  TIRE_COMPOUNDS,
  DRIVER_NAMES,
  POINTS_TABLE,
  RIVAL_MAX_HP
} from './config.js';
import { CATEGORIES, getCategoryTracks } from './tracks.js';
import { gameState, getMaxHp, saveProgress } from './state.js';
import { buildTrackGeometry } from './track-builder.js';
import { rebuildMinimap } from './minimap.js';
import { soundEngine } from './audio.js';
import { spawnGridRivals, getTrackRivalSkill } from './rivals.js';

export function generatePickups() {
  const pickups = [];
  for (let i = 0; i < 20; i++) {
    const roll = Math.random();
    pickups.push({
      z: SEGMENT_LENGTH * (90 + Math.random() * (gameState.totalSegments - 220)),
      x: Math.random() * 1.5 - 0.75,
      type: roll < 0.55 ? 0 : roll < 0.8 ? 1 : 2,
      collected: false
    });
  }
  return pickups;
}

function getBestLapKey(trackIndex) {
  return gameState.activeCategoryIndex === 0
    ? 'f1b' + trackIndex
    : 'f1b_c' + gameState.activeCategoryIndex + '_' + trackIndex;
}

export function loadBestLap(trackIndex) {
  try {
    const stored = localStorage.getItem(getBestLapKey(trackIndex));
    return stored ? +stored : null;
  } catch (err) {
    return null;
  }
}

export function switchCategory() {
  if (
    gameState.unlockedCategories <= 1 ||
    gameState.inPitMenu ||
    gameState.championship ||
    gameState.forcedTrackIndex != null
  ) {
    return;
  }
  gameState.activeCategoryIndex = (gameState.activeCategoryIndex + 1) % gameState.unlockedCategories;
  const catTracks = getCategoryTracks(gameState.activeCategoryIndex);
  gameState.trackIndex = 0;
  gameState.unlockedTracks = catTracks.length;
  gameState.bestLapsByTrack = Array(catTracks.length).fill(null);
  gameState.bestLap = loadBestLap(0);
  gameState.gameMode = 0;
  loadTrack(0);
}

export function loadTrack(trackIndex) {
  gameState.bestLapsByTrack[gameState.trackIndex] = gameState.bestLap;
  gameState.trackIndex = trackIndex;
  gameState.bestLap =
    gameState.bestLapsByTrack[trackIndex] != null
      ? gameState.bestLapsByTrack[trackIndex]
      : loadBestLap(trackIndex);

  buildTrackGeometry(trackIndex);
  rebuildMinimap();
}

export function switchTrack(direction = 1) {
  if (
    gameState.unlockedTracks > 1 &&
    !gameState.inPitMenu &&
    !gameState.championship &&
    gameState.forcedTrackIndex == null
  ) {
    const nextIdx = (gameState.trackIndex + direction + gameState.unlockedTracks) % gameState.unlockedTracks;
    loadTrack(nextIdx);
  }
}

export function selectTire(tireIndex) {
  const race = gameState.race;
  gameState.selectedTireIdx = tireIndex;
  gameState.activeTire = TIRE_COMPOUNDS[tireIndex];

  if (gameState.inPitMenu) {
    gameState.inPitMenu = false;
    race.tireWear = 0;
    race.puncture = false;
    race.tireTemp = 55;
    race.pitStopTimer = 2.6;
    race.pitMinigamePhase = 0;
    race.pitHit = false;
    race.pitJudged = false;
    race.inPit = true;
    race.hp = Math.min(getMaxHp(), race.hp + 35);
  } else {
    race.hp = getMaxHp();
    gameState.forcedTrackIndex = null;
    try {
      localStorage.removeItem('f1force');
    } catch (err) {}
    race.qualiCars = race.cars;
    race.cars = [];
    race.items = [];
    race.hazards = [];
    race.nitro = 100;
    gameState.askingQuali = true;
  }
  gameState.inMenu = false;
}

export function getChampionshipStandings() {
  const ch = gameState.championship;
  const rows = [{ name: 'TÚ', points: ch.playerPoints, isPlayer: true }];
  DRIVER_NAMES.forEach((name, idx) => rows.push({ name, points: ch.rivalPoints[idx] || 0, isPlayer: false }));
  return rows.sort((a, b) => b.points - a.points || (a.isPlayer ? -1 : b.isPlayer ? 1 : 0));
}

export function finalizeRaceChampionship(totalProgress, isDnf) {
  const race = gameState.race;
  const ch = gameState.championship;
  if (!ch || race.championshipDone) return;
  race.championshipDone = true;

  const standings = race.cars.map((rival, idx) => ({ id: idx, progress: rival.trackPos }));
  standings.push({ id: -1, progress: isDnf ? -1e12 : totalProgress });
  standings.sort((a, b) => b.progress - a.progress);

  let playerPointsEarned = 0;
  standings.forEach((entry, rank) => {
    const pts = POINTS_TABLE[rank] || 0;
    if (entry.id < 0) {
      playerPointsEarned = isDnf ? 0 : pts;
      ch.playerPoints += playerPointsEarned;
    } else {
      ch.rivalPoints[entry.id] = (ch.rivalPoints[entry.id] || 0) + pts;
    }
  });

  race.championshipPointsEarned = playerPointsEarned;
  ch.round++;

  if (ch.round >= ch.length) {
    ch.finished = true;
    const rank = getChampionshipStandings().findIndex(row => row.isPlayer) + 1;
    ch.rank = rank;
    const bonus = [1000, 600, 400][rank - 1] || 0;
    if (bonus) {
      gameState.credits += bonus;
      saveProgress();
    }
    ch.bonus = bonus;

    if (rank === 1 && gameState.unlockedCategories < CATEGORIES.length) {
      gameState.unlockedCategories++;
      ch.unlockedCategory = CATEGORIES[gameState.unlockedCategories - 1];
      saveProgress();
    }
  }
}

export function retireInPits() {
  const race = gameState.race;
  if (!race || race.over) return;

  const totalProgress = (race.lap - 1) * gameState.trackLength + race.pos;
  race.speed = 0;
  race.over = true;
  race.dnf = true;
  race.retired = true;
  race.rewardCredits = 25;
  gameState.credits += 25;
  saveProgress();

  gameState.inMenu = false;
  gameState.inPitMenu = false;
  finalizeRaceChampionship(totalProgress, true);
  soundEngine.beep(320, 0.2, 'sawtooth', 0.14);
}

export function startQualifying() {
  gameState.askingQuali = false;
  gameState.race.isQualifying = true;
  soundEngine.go();
}

export function skipQualifying() {
  gameState.askingQuali = false;
  gameState.race.isQualifying = true;
  gameState.race.lapTime = 999;
  finishQualifying();
}

export function finishQualifying() {
  const race = gameState.race;
  const trackLength = gameState.trackLength;
  const skill = getTrackRivalSkill();

  const gridRows = race.qualiCars.map((rival, idx) => {
    const baseTime = trackLength / (rival.baseSpeed * skill * (race.rain ? 0.92 : 1));
    return { id: idx, time: baseTime + 2.5 + (Math.random() - 0.5) * 0.03 * baseTime };
  });
  gridRows.push({ id: -1, time: race.lapTime });
  gridRows.sort((a, b) => a.time - b.time);

  race.qualiGrid = gridRows;
  race.playerGridPos = gridRows.findIndex(row => row.id < 0);
  gameState.showingQualiGrid = true;
  soundEngine.fin();
}

export function startRaceFromGrid() {
  const race = gameState.race;
  const grid = race.qualiGrid;
  const playerGridPos = race.playerGridPos;

  race.cars = race.qualiCars;
  grid.forEach((entry, slot) => {
    if (entry.id >= 0) {
      const rival = race.cars[entry.id];
      rival.trackPos = (playerGridPos - slot) * 7 * SEGMENT_LENGTH;
      rival.x = slot % 2 ? 0.45 : -0.45;
      rival.baseX = rival.x;
      rival.weavePhase = entry.id * 1.7;
      rival.currentSpeed = 0;
      rival.accelFactor = 0.9 + Math.random() * 0.15;
      rival.wear = 0;
      rival.hp = RIVAL_MAX_HP;
      rival.pitTimer = 0;
      rival.pitCooldown = 0;
      rival.tireIdx = 1 + (entry.id % 4);
      rival.drsActive = false;
    }
  });

  const countdownDuration = 3 + Math.random() * 0.8;
  Object.assign(race, {
    camHeading: undefined,
    cameraDir: 1,
    flipTimer: 0,
    flipped: true,
    headingOffset: 0,
    drsActive: false,
    countdown: countdownDuration,
    countdownDuration,
    litLightsPrev: 0,
    launchRpm: 0,
    particles: [],
    isQualifying: false,
    pos: 0,
    speed: 0,
    playerX: 0,
    lap: 1,
    lapTime: 0,
    totalTime: 0,
    lapTimes: [],
    tireWear: 0,
    puncture: false,
    hitFlash: 0,
    visualRoll: 0,
    slideVel: 0,
    spinTimer: 0,
    spinAngle: 0,
    spinCooldown: 0,
    oversteerTimer: 0,
    nitro: 50,
    inSlipstream: false,
    tireTemp: 72,
    pitStopTimer: 0,
    radioFlags: {},
    radioMsg: { timer: 0, text: '' },
    items: generatePickups(),
    hazards: [],
    mission: null,
    missionCooldown: 10,
    score: 0,
    fallTimer: 0,
    fallVelY: 0,
    fallZ: 0,
    brokenRails: {}
  });

  gameState.showingQualiGrid = false;
  gameState.askingQuali = false;
}

export function initSession() {
  gameState.raceNumber++;
  gameState.nightSkyCache = null;
  gameState.inMenu = true;
  gameState.inPitMenu = false;
  gameState.menuStage = 0;
  gameState.showingStandings = false;
  gameState.showingQualiGrid = false;
  gameState.askingQuali = false;

  const catTracks = getCategoryTracks(gameState.activeCategoryIndex);
  if (gameState.championship) {
    gameState.trackIndex = Math.min(gameState.championship.round, catTracks.length - 1);
  } else if (gameState.forcedTrackIndex != null) {
    gameState.trackIndex = gameState.forcedTrackIndex;
  }

  loadTrack(gameState.trackIndex);

  gameState.race = {
    cameraDir: 1,
    flipTimer: 0,
    flipTarget: 1,
    flipped: true,
    drsActive: false,
    drsAvailable: false,
    drsRequested: false,
    wearRateAvg: 0,
    headingOffset: 0,
    particles: [],
    countdown: 0,
    countdownDuration: 0,
    launchRpm: 0,
    tireTemp: 60,
    radioFlags: {},
    radioMsg: { timer: 0, text: '' },
    spinTimer: 0,
    spinDir: 1,
    spinLoops: 1,
    spinAngle: 0,
    oversteerTimer: 0,
    spinCooldown: 0,
    oversteer: 0,
    isQualifying: false,
    scPlanned: Math.random() < 0.30,
    scTriggerTime: 25 + Math.random() * 100,
    scTriggered: false,
    scLastEndTime: 0,
    safetyCarTimer: 0,
    safetyCarPos: 0,
    safetyCarAge: 0,
    safetyCarAlpha: 0,
    safetyCarX: 2.4,
    safetyCarSide: 1,
    safetyCarSeen: false,
    nitro: 50,
    items: generatePickups(),
    hazards: [],
    mission: null,
    missionCooldown: 10,
    popup: { timer: 0, text: '', color: '#fff' },
    inSlipstream: false,
    visualRoll: 0,
    hp: getMaxHp(),
    rain: false,
    rainLevel: 0,
    wetness: 0,
    soakedTimer: 0,
    waterWarnTimer: 0,
    slideVel: 0,
    skidTimer: 2,
    banner: { timer: 0, text: '', sub: '', color: '#fff' },
    weatherChanges: gameState.raceNumber > 1 && Math.random() < 0.32,
    weatherChangeTime: 40 + Math.random() * 65,
    rainFinished: false,
    forecastRoll: Math.random(),
    lapTimes: [],
    inPit: false,
    pitStopTimer: 0,
    tireWear: 0,
    puncture: false,
    pos: 0,
    speed: 0,
    playerX: 0,
    totalTime: 0,
    lap: 1,
    lapTime: 0,
    score: 0,
    hitFlash: 0,
    over: false,
    recordFlash: 0,
    place: 20,
    fallTimer: 0,
    fallVelY: 0,
    fallZ: 0,
    brokenRails: {},
    cars: spawnGridRivals()
  };
}
