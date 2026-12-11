import { TIRE_COMPOUNDS, UPGRADES, UPGRADE_COSTS } from './config.js';
import { TRACKS } from './tracks.js';

export const canvas = document.getElementById('c');
export const ctx = canvas.getContext('2d');

export const gameState = {
  totalSegments: 2200,
  trackLength: 2200 * 200,
  pitEntrySegment: 2200 - 140,
  mapMetersPerSeg: 1,
  bridgeCrossover: null,
  keys: {},
  race: null,
  bgScroll: 0,
  bestLap: null,
  inMenu: true,
  selectedTireIdx: 3,
  raceNumber: 0,
  activeTire: TIRE_COMPOUNDS[3],
  trackIndex: 0,
  unlockedTracks: TRACKS.length,
  unlockedCategories: 1,
  activeCategoryIndex: 0,
  championCeremonyDone: false,
  bestLapsByTrack: Array(TRACKS.length).fill(null),
  inPitMenu: false,
  inShop: false,
  menuStage: 0,
  gameMode: 0,
  showingStandings: false,
  showingQualiGrid: false,
  paused: false,
  askingQuali: false,
  lightsOn: true,
  cameraMode: 0,
  showConstellations: true,
  forcedTrackIndex: null,
  championship: null,
  shopSelection: 0,
  credits: 400,
  upgrades: { eng: 0, wing: 0, brk: 0, arm: 0, sus: 0 },
  nightSkyCache: null,
  shadowConfig: null,
  car3dPitchFactor: 0.32,
  freeViewTexture: null,
  freeViewBuffer: null,
  cameraPitch: 0
};

try {
  const savedCredits = localStorage.getItem('f1cr');
  if (savedCredits !== null) gameState.credits = +savedCredits;
  const savedUpgrades = localStorage.getItem('f1up');
  if (savedUpgrades) Object.assign(gameState.upgrades, JSON.parse(savedUpgrades));
  const savedCategory = localStorage.getItem('f1cat');
  if (savedCategory !== null) gameState.unlockedCategories = Math.max(1, +savedCategory);
} catch (err) {}

export const getMaxHp = () => 100 + 30 * gameState.upgrades.arm;

export const wrapAngle = angle =>
  ((angle + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

export const formatLapTime = seconds =>
  seconds == null
    ? '--:--.-'
    : (seconds / 60 | 0) + ':' + (seconds % 60 < 10 ? '0' : '') + (seconds % 60).toFixed(1);

export const shadeHex = (hexColor, factor) =>
  '#' + [1, 3, 5]
    .map(offset => Math.min(255, Math.round(parseInt(hexColor.substr(offset, 2), 16) * factor))
      .toString(16)
      .padStart(2, '0'))
    .join('');

export const hexToRgba = (hexColor, alpha) =>
  'rgba(' +
  parseInt(hexColor.substr(1, 2), 16) + ',' +
  parseInt(hexColor.substr(3, 2), 16) + ',' +
  parseInt(hexColor.substr(5, 2), 16) + ',' +
  alpha + ')';

export const lerpHex = (hexA, hexB, t) => {
  const k = Math.max(0, Math.min(1, t));
  return '#' + [1, 3, 5].map(off => {
    const a = parseInt(hexA.substr(off, 2), 16);
    const b = parseInt(hexB.substr(off, 2), 16);
    return Math.round(a + (b - a) * k).toString(16).padStart(2, '0');
  }).join('');
};

export function showPopup(text, color) {
  if (gameState.race) gameState.race.popup = { timer: 1.2, text, color };
}

export function sendRadio(message) {
  if (gameState.race) gameState.race.radioMsg = { timer: 4.5, text: message };
}

export function saveProgress() {
  try {
    localStorage.setItem('f1cr', gameState.credits);
    localStorage.setItem('f1up', JSON.stringify(gameState.upgrades));
    localStorage.setItem('f1cat', gameState.unlockedCategories);
  } catch (err) {}
}

export function buyUpgrade(upgradeIdx) {
  const upgrade = UPGRADES[upgradeIdx];
  const currentLevel = gameState.upgrades[upgrade.key];
  if (currentLevel < 3 && gameState.credits >= UPGRADE_COSTS[currentLevel]) {
    gameState.credits -= UPGRADE_COSTS[currentLevel];
    gameState.upgrades[upgrade.key]++;
    saveProgress();
  }
}
