import { CANVAS_WIDTH, CANVAS_HEIGHT, DRIVER_NAMES, CAMERA_NAMES } from './config.js';
import { getChampionshipLengthsForCategory } from './tracks.js';
import { canvas, gameState, buyUpgrade, showPopup } from './state.js';
import { soundEngine } from './audio.js';
import {
  initSession,
  switchTrack,
  switchCategory,
  selectTire,
  startQualifying,
  skipQualifying,
  startRaceFromGrid,
  retireInPits
} from './race-flow.js';

function cycleCameraMode() {
  gameState.cameraMode = (gameState.cameraMode + 1) % CAMERA_NAMES.length;
  showPopup('Cámara: ' + CAMERA_NAMES[gameState.cameraMode], '#00e5ff');
}

function startChampionshipOrEnterTireMenu() {
  if (gameState.gameMode > 0 && !gameState.championship) {
    const catLengths = getChampionshipLengthsForCategory(gameState.activeCategoryIndex);
    gameState.championship = {
      length: catLengths[gameState.gameMode - 1],
      round: 0,
      playerPoints: 0,
      rivalPoints: Array(DRIVER_NAMES.length).fill(0)
    };
    gameState.trackIndex = 0;
  }
  gameState.menuStage = 1;
}

export function setupInput() {
  const clearKeys = () => {
    for (const k of Object.keys(gameState.keys)) gameState.keys[k] = 0;
  };
  window.addEventListener('blur', clearKeys);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearKeys();
  });

  window.onkeydown = event => {
    const race = gameState.race;
    const keys = gameState.keys;
    soundEngine.init();

    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright') {
      event.preventDefault();
    }

    if (key === ' ' && race.pitStopTimer > 0) {
      race.pitHit = true;
      return;
    }

    keys[key] = 1;

    if (key === 'm') {
      soundEngine.enabled = !soundEngine.enabled;
      return;
    }

    const inActiveRace =
      !gameState.inMenu &&
      !gameState.inShop &&
      !gameState.showingStandings &&
      !gameState.showingQualiGrid &&
      !gameState.askingQuali &&
      !race.over;

    if (key === 'n' && inActiveRace) {
      soundEngine.musicEnabled = !soundEngine.musicEnabled;
      showPopup('Música: ' + (soundEngine.musicEnabled ? 'SÍ' : 'NO'), '#00e5ff');
      return;
    }

    if (key === 'p' && inActiveRace) {
      gameState.paused = !gameState.paused;
      return;
    }
    if (key === 'l' && inActiveRace) {
      gameState.lightsOn = !gameState.lightsOn;
      return;
    }
    if (key === 'v' && inActiveRace) {
      cycleCameraMode();
      return;
    }
    if (key === 'k' && inActiveRace) {
      gameState.showConstellations = !gameState.showConstellations;
      return;
    }
    if (key === 'e' && inActiveRace) {
      race.drsRequested = true;
      return;
    }

    if (gameState.askingQuali) {
      if (key === 'enter' || key === 'q') startQualifying();
      if (key === 'escape' || key === 'n') skipQualifying();
      return;
    }
    if (gameState.showingQualiGrid) {
      if (key === 'enter') startRaceFromGrid();
      return;
    }
    if (gameState.showingStandings) {
      if (key === 'enter') {
        if (gameState.championship.finished && gameState.championship.rank === 1 && !gameState.championCeremonyDone) {
          gameState.championCeremonyDone = true;
          return;
        }
        if (gameState.championship.finished) gameState.championship = null;
        initSession();
      }
      return;
    }
    if (gameState.inShop) {
      if (key === 'arrowup' || key === 'w') gameState.shopSelection = (gameState.shopSelection + 4) % 5;
      if (key === 'arrowdown' || key === 's') gameState.shopSelection = (gameState.shopSelection + 1) % 5;
      if (key === 'enter') buyUpgrade(gameState.shopSelection);
      if (key === 'u' || key === 'escape') gameState.inShop = false;
      return;
    }

    if (gameState.inMenu) {
      if (key === 'u' && !gameState.inPitMenu) {
        gameState.inShop = true;
        return;
      }
      if (key === 'c' && !gameState.inPitMenu && !gameState.championship) {
        const modeCount = getChampionshipLengthsForCategory(gameState.activeCategoryIndex).length + 1;
        gameState.gameMode = (gameState.gameMode + 1) % modeCount;
        return;
      }
      if (key === 'tab' && !gameState.inPitMenu && !gameState.menuStage) {
        event.preventDefault();
        switchCategory();
        return;
      }
      if (gameState.menuStage && !gameState.inPitMenu) {
        if (key === 'escape' || key === 'backspace') {
          gameState.menuStage = 0;
          return;
        }
        if (key === 'arrowleft' || key === 'a') gameState.selectedTireIdx = (gameState.selectedTireIdx + 5) % 6;
        if (key === 'arrowright' || key === 'd') gameState.selectedTireIdx = (gameState.selectedTireIdx + 1) % 6;
        if ('123456'.includes(key)) selectTire(+key - 1);
        if (key === 'enter') selectTire(gameState.selectedTireIdx);
        return;
      }
      if (gameState.inPitMenu) {
        if (key === 'arrowleft' || key === 'a') gameState.selectedTireIdx = (gameState.selectedTireIdx + 5) % 6;
        if (key === 'arrowright' || key === 'd') gameState.selectedTireIdx = (gameState.selectedTireIdx + 1) % 6;
        if ('123456'.includes(key)) selectTire(+key - 1);
        if (key === 'enter') selectTire(gameState.selectedTireIdx);
        if (key === 'r') retireInPits();
        return;
      }
      if (key === 'escape' && gameState.championship) {
        gameState.championship = null;
        return;
      }
      if (key === 'arrowleft' || key === 'a') switchTrack(-1);
      if (key === 'arrowright' || key === 'd') switchTrack(1);
      if (key === 'enter') {
        startChampionshipOrEnterTireMenu();
        return;
      }
      if ('123456789'.includes(key) && +key <= gameState.unlockedTracks && !gameState.championship && gameState.forcedTrackIndex == null) {
        switchTrack(+key - 1 - gameState.trackIndex);
        return;
      }
    }

    if (key === 'enter' && race.over) {
      if (gameState.championship) {
        gameState.championCeremonyDone = false;
        gameState.showingStandings = true;
        if (gameState.championship.finished && gameState.championship.rank === 1) soundEngine.champion();
      } else {
        initSession();
      }
    }
    if (key === 'enter' && gameState.paused) {
      gameState.paused = false;
      initSession();
    }
  };

  window.onkeyup = event => {
    gameState.keys[event.key.toLowerCase()] = 0;
  };

  const getCanvasCoords = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return [
      ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT
    ];
  };

  // Maneja toques de celular y clics de mouse en menús y botones del HUD
  const handlePointerTap = (tx, ty) => {
    const race = gameState.race;

    if (gameState.askingQuali) {
      if (ty > 120 && ty < 250) {
        if (tx < CANVAS_WIDTH / 2) startQualifying();
        else skipQualifying();
      }
      return true;
    }
    if (gameState.showingQualiGrid) {
      startRaceFromGrid();
      return true;
    }
    if (gameState.showingStandings) {
      if (gameState.championship.finished && gameState.championship.rank === 1 && !gameState.championCeremonyDone) {
        gameState.championCeremonyDone = true;
        return true;
      }
      if (gameState.championship.finished) gameState.championship = null;
      initSession();
      return true;
    }
    if (gameState.inShop) {
      if (ty > CANVAS_HEIGHT - 24) {
        gameState.inShop = false;
        return true;
      }
      const idx = Math.floor((ty - 50) / 40);
      if (idx >= 0 && idx < 5) {
        gameState.shopSelection = idx;
        buyUpgrade(idx);
      }
      return true;
    }
    if (gameState.inMenu) {
      if (!gameState.inPitMenu && tx > CANVAS_WIDTH - 108 && ty < 34) {
        gameState.inShop = true;
        return true;
      }
      if (gameState.menuStage && !gameState.inPitMenu) {
        if (ty > 276) {
          gameState.menuStage = 0;
          return true;
        }
        if (ty > 70 && ty < 252) selectTire(Math.min(5, Math.max(0, Math.floor(tx / 80))));
        return true;
      }
      if (gameState.inPitMenu) {
        if (ty >= 256) {
          retireInPits();
          return true;
        }
        if (ty > 70 && ty < 252) selectTire(Math.min(5, Math.max(0, Math.floor(tx / 80))));
        return true;
      }
      if (tx < 120 && ty > 28 && ty < 44) {
        soundEngine.enabled = !soundEngine.enabled;
        return true;
      }
      if (!gameState.inPitMenu && !gameState.menuStage && gameState.unlockedCategories > 1 && tx > CANVAS_WIDTH - 140 && ty >= 32 && ty <= 66) {
        switchCategory();
        return true;
      }
      if (tx < 120 && ty > 44 && ty < 110) {
        if (gameState.championship) gameState.championship = null;
        else {
          const modeCount = getChampionshipLengthsForCategory(gameState.activeCategoryIndex).length + 1;
          gameState.gameMode = (gameState.gameMode + 1) % modeCount;
        }
        return true;
      }

      // Grilla táctil de pistas (2 filas de hasta 10)
      if (ty >= 238 && ty <= 274) {
        const cols = 10;
        const cellW = 26;
        const gridStartX = CANVAS_WIDTH / 2 - (cols * cellW) / 2;
        const col = Math.floor((tx - gridStartX) / cellW);
        const row = ty >= 256 ? 1 : 0;
        const pickedIdx = row * cols + col;
        if (col >= 0 && col < cols && pickedIdx < gameState.unlockedTracks && !gameState.championship && gameState.forcedTrackIndex == null) {
          switchTrack(pickedIdx - gameState.trackIndex);
        }
        return true;
      }

      if (ty > 85 && ty < 155 && tx < 90) {
        switchTrack(-1);
        return true;
      }
      if (ty > 85 && ty < 155 && tx > 390) {
        switchTrack(1);
        return true;
      }
      if (ty > 28 && ty < 220) {
        startChampionshipOrEnterTireMenu();
        return true;
      }
      return true;
    }

    if (gameState.paused) {
      gameState.paused = false;
      if (ty > CANVAS_HEIGHT * 0.6) initSession();
      return true;
    }
    if (race.pitStopTimer > 0) {
      race.pitHit = true;
      return true;
    }
    if (race.over) {
      if (gameState.championship) {
        gameState.championCeremonyDone = false;
        gameState.showingStandings = true;
        if (gameState.championship.finished && gameState.championship.rank === 1) soundEngine.champion();
      } else {
        initSession();
      }
      return true;
    }
    if (ty < 24 && tx > 180 && tx < 330) {
      cycleCameraMode();
      return true;
    }
    if (ty < 24 && tx < 90) {
      race.drsRequested = true;
      return true;
    }
    if (ty < 24 && tx > CANVAS_WIDTH - 46) {
      gameState.paused = !gameState.paused;
      return true;
    }
    return false;
  };

  canvas.addEventListener('mousedown', event => {
    soundEngine.init();
    const [tx, ty] = getCanvasCoords(event.clientX, event.clientY);
    handlePointerTap(tx, ty);
  });

  const handleTouch = event => {
    const keys = gameState.keys;
    soundEngine.init();
    event.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const touches = [...event.touches];

    if (event.type === 'touchstart' && touches.length === 1) {
      const [tx, ty] = getCanvasCoords(touches[0].clientX, touches[0].clientY);
      if (handlePointerTap(tx, ty)) return;
    }

    // Layout táctil:
    // ┌─────────────────────────────┐
    // │      ZONA SUPERIOR          │  → acelerar (tt)
    // │        (50% alto)           │
    // ├─────────────┬───────────────┤
    // │ IZQUIERDA   │   DERECHA     │  → girar
    // │  (mitad inf)│  (mitad inf)  │
    // └─────────────┴───────────────┘
    // Dos dedos en zona inferior = freno de mano (hb)

    keys.tl = keys.tr = keys.tt = keys.hb = 0;

    const bottomTouches = touches.filter(t => {
      const fy = (t.clientY - rect.top) / rect.height;
      return fy >= 0.5;
    });
    const topTouches = touches.filter(t => {
      const fy = (t.clientY - rect.top) / rect.height;
      return fy < 0.5;
    });

    if (topTouches.length >= 1) keys.tt = 1;
    if (bottomTouches.length >= 2) keys.hb = 1;

    bottomTouches.forEach(touch => {
      const fx = (touch.clientX - rect.left) / rect.width;
      if (fx < 0.5) keys.tl = 1;
      else keys.tr = 1;
    });
  };

  ['touchstart', 'touchmove', 'touchend'].forEach(ev =>
    canvas.addEventListener(ev, handleTouch, { passive: false })
  );
}
