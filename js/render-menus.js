import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  RACE_LAPS,
  TIRE_COMPOUNDS,
  TIMES_OF_DAY,
  UPGRADES,
  UPGRADE_COSTS,
  DRIVER_NAMES
} from './config.js';
import { CATEGORIES, getCategoryTracks, getChampionshipLengthsForCategory } from './tracks.js';
import { ctx, gameState, formatLapTime } from './state.js';
import { minimapCanvas } from './minimap.js';
import { soundEngine } from './audio.js';
import { getChampionshipStandings } from './race-flow.js';

function drawQualiPrompt() {
  const totalCars = gameState.race.cars.length + 1;
  ctx.fillStyle = 'rgba(0,0,0,.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px "Courier New"';
  ctx.fillText('CLASIFICACIÓN', CANVAS_WIDTH / 2, 70);
  ctx.font = '12px "Courier New"';
  ctx.fillStyle = '#bbb';
  ctx.fillText('Una vuelta cronometrada define tu lugar en la parrilla.', CANVAS_WIDTH / 2, 94);
  ctx.fillText('Si la saltas, largas último (puesto ' + totalCars + ').', CANVAS_WIDTH / 2, 110);

  ctx.fillStyle = 'rgba(61,220,90,.2)';
  ctx.fillRect(40, 140, 190, 90);
  ctx.strokeStyle = '#3ddc5a';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 140, 190, 90);
  ctx.fillStyle = '#3ddc5a';
  ctx.font = 'bold 15px "Courier New"';
  ctx.fillText('HACER LA VUELTA', 135, 175);
  ctx.font = '11px "Courier New"';
  ctx.fillStyle = '#ddd';
  ctx.fillText('Enter / Q / toca aquí', 135, 200);

  ctx.fillStyle = 'rgba(255,90,70,.18)';
  ctx.fillRect(250, 140, 190, 90);
  ctx.strokeStyle = '#ff6b5a';
  ctx.strokeRect(250, 140, 190, 90);
  ctx.fillStyle = '#ff6b5a';
  ctx.font = 'bold 15px "Courier New"';
  ctx.fillText('SALTAR', 345, 175);
  ctx.font = '11px "Courier New"';
  ctx.fillStyle = '#ddd';
  ctx.fillText('Esc / N / toca aquí', 345, 200);
  ctx.textAlign = 'left';
}

function drawQualiGrid() {
  const race = gameState.race;
  const totalCars = race.qualiGrid ? race.qualiGrid.length : race.cars.length + 1;

  ctx.fillStyle = 'rgba(0,0,0,.9)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px "Courier New"';
  ctx.fillText('CLASIFICACIÓN', CANVAS_WIDTH / 2, 24);
  ctx.font = '12px "Courier New"';
  ctx.fillStyle = '#ffd400';
  ctx.fillText('Tu tiempo: ' + (race.lapTime > 900 ? 'sin tiempo' : formatLapTime(race.lapTime)) + ' · sales ' + (race.playerGridPos + 1) + 'º de ' + totalCars, CANVAS_WIDTH / 2, 42);

  race.qualiGrid.slice(0, 10).forEach((row, idx) => {
    const y = 62 + idx * 18;
    const isMe = row.id < 0;
    ctx.fillStyle = isMe ? 'rgba(255,215,0,.22)' : (idx % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)');
    ctx.fillRect(100, y - 12, 280, 16);
    ctx.textAlign = 'left';
    ctx.fillStyle = isMe ? '#ffd400' : '#fff';
    ctx.fillText((idx + 1) + '. ' + (isMe ? 'TÚ' : (DRIVER_NAMES[row.id] || ('Piloto ' + (row.id + 1)))), 110, y);
    ctx.textAlign = 'right';
    ctx.fillText(row.time > 900 ? '--' : formatLapTime(row.time), 370, y);
  });

  if (race.playerGridPos >= 10) {
    const y = 62 + 10 * 18;
    ctx.fillStyle = 'rgba(255,215,0,.22)';
    ctx.fillRect(100, y - 12, 280, 16);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd400';
    ctx.fillText((race.playerGridPos + 1) + '. TÚ', 110, y);
    ctx.textAlign = 'right';
    ctx.fillText(race.lapTime > 900 ? '--' : formatLapTime(race.lapTime), 370, y);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ccc';
  ctx.fillText('Enter / toca: ir a la parrilla de salida', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 10);
  ctx.textAlign = 'left';
}

function drawTireSelectMenu() {
  const race = gameState.race;
  ctx.fillStyle = 'rgba(0,0,0,.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px "Courier New"';
  ctx.fillText(
    gameState.inPitMenu
      ? 'BOXES · VUELTA ' + race.lap + '/' + RACE_LAPS
      : 'CARRERA ' + gameState.raceNumber + ' · ' + TIMES_OF_DAY[(gameState.raceNumber - 1) % 3].name.toUpperCase() + (race.rain ? ' · LLUVIA' : ''),
    CANVAS_WIDTH / 2,
    34
  );

  ctx.font = '12px "Courier New"';
  ctx.fillText(
    gameState.inPitMenu
      ? 'Neumáticos nuevos + reparación · parada de 2 s · 1-6, Enter o toca'
      : 'Elige neumáticos: 1-6 o ← → + Enter, o toca uno',
    CANVAS_WIDTH / 2,
    52
  );

  const rainLikely = race.weatherChanges ? race.forecastRoll < 0.8 : race.forecastRoll < 0.2;
  if (race.rain) {
    ctx.fillStyle = '#7fc0ff';
    ctx.fillText('Pista MOJADA: los de lluvia agarran más' + (rainLikely ? ' · ¿parará?' : ''), CANVAS_WIDTH / 2, 66);
  } else if (rainLikely) {
    ctx.fillStyle = '#ffe08a';
    ctx.fillText('Pronóstico: puede llover durante la carrera', CANVAS_WIDTH / 2, 66);
  }

  const statLabels = ['Velocidad', 'Agarre', 'Duración'];
  TIRE_COMPOUNDS.forEach((tire, idx) => {
    const cx = 40 + idx * 80;
    const y = 72;
    ctx.fillStyle = idx === gameState.selectedTireIdx ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.06)';
    ctx.fillRect(cx - 38, y, 76, 178);
    ctx.strokeStyle = idx === gameState.selectedTireIdx ? tire.color : '#444';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 38, y, 76, 178);

    ctx.fillStyle = tire.color;
    ctx.beginPath();
    ctx.arc(cx, y + 30, 16, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(cx, y + 30, 6, 0, 7);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px "Courier New"';
    ctx.fillText(tire.name, cx, y + 64);

    tire.statBars.forEach((val, j) => {
      const yy = y + 86 + j * 26;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#bbb';
      ctx.font = '10px "Courier New"';
      ctx.fillText(statLabels[j], cx - 32, yy);
      ctx.fillStyle = '#333';
      ctx.fillRect(cx - 32, yy + 4, 64, 6);
      ctx.fillStyle = tire.color;
      ctx.fillRect(cx - 32, yy + 4, 64 * val, 6);
    });

    ctx.textAlign = 'center';
    ctx.font = '8px "Courier New"';
    ctx.fillStyle = '#9ab';
    ctx.fillText('Temp ' + tire.tempWindow[0] + '-' + tire.tempWindow[1] + '°', cx, y + 158);
    ctx.fillText(tire.weatherNote, cx, y + 170);
  });

  ctx.font = '12px "Courier New"';
  if (gameState.inPitMenu) {
    ctx.fillStyle = '#ffd400';
    ctx.fillText('Los rivales siguen corriendo mientras paras', CANVAS_WIDTH / 2, 266);
    ctx.fillStyle = 'rgba(255,59,48,.2)';
    ctx.fillRect(CANVAS_WIDTH / 2 - 125, 274, 250, 20);
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(CANVAS_WIDTH / 2 - 125, 274, 250, 20);
    ctx.fillStyle = '#ff9a8a';
    ctx.font = 'bold 11px "Courier New"';
    ctx.fillText('[R] RETIRAR AUTO (ABANDONAR)', CANVAS_WIDTH / 2, 288);
    ctx.textAlign = 'left';
    return;
  }

  const catTracks = getCategoryTracks(gameState.activeCategoryIndex);
  ctx.fillStyle = '#ffd400';
  ctx.fillText('PISTA ' + (gameState.trackIndex + 1) + '/' + catTracks.length + ': ' + catTracks[gameState.trackIndex].name.toUpperCase(), CANVAS_WIDTH / 2, 274);
  ctx.fillStyle = '#bbb';
  ctx.fillText('Mejor vuelta: ' + formatLapTime(gameState.bestLap) + '  ·  Esc / toca aquí: cambiar pista', CANVAS_WIDTH / 2, 291);

  ctx.strokeStyle = '#ffd400';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(CANVAS_WIDTH - 100, 8, 92, 20);
  ctx.fillStyle = '#ffd400';
  ctx.font = 'bold 11px "Courier New"';
  ctx.fillText('MEJORAS (U)', CANVAS_WIDTH - 54, 22);
  ctx.textAlign = 'left';
  ctx.fillText('CR ' + gameState.credits, 8, 22);
}

function drawTrackSelectMenu() {
  ctx.fillStyle = 'rgba(0,0,0,.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px "Courier New"';
  ctx.fillText('ELIGE PISTA', CANVAS_WIDTH / 2, 22);

  const catTracks = getCategoryTracks(gameState.activeCategoryIndex);
  const track = catTracks[gameState.trackIndex];
  ctx.fillStyle = 'rgba(255,255,255,.07)';
  ctx.fillRect(CANVAS_WIDTH / 2 - 105, 30, 210, 168);
  ctx.drawImage(minimapCanvas, CANVAS_WIDTH / 2 - 100, 33, 200, 162);

  if (gameState.unlockedTracks > 1 && !gameState.championship && gameState.forcedTrackIndex == null) {
    ctx.fillStyle = '#ffd400';
    ctx.beginPath();
    ctx.moveTo(40, 118);
    ctx.lineTo(64, 100);
    ctx.lineTo(64, 136);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(440, 118);
    ctx.lineTo(416, 100);
    ctx.lineTo(416, 136);
    ctx.fill();
  }

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px "Courier New"';
  ctx.fillText('P' + (gameState.trackIndex + 1) + ' · ' + track.name.toUpperCase(), CANVAS_WIDTH / 2, 217);

  const curveLabel =
    track.maxCurvature < 3 ? 'curvas suaves' :
    track.maxCurvature < 5 ? 'curvas medias' :
    track.maxCurvature < 6 ? 'curvas fuertes' : 'curvas muy cerradas';

  ctx.font = '10px "Courier New"';
  ctx.fillStyle = '#bbb';
  ctx.fillText(
    (track.inspiration ? 'tipo ' + track.inspiration + ' · ' : '') +
    (track.lengthSegments / 1000).toFixed(1) + ' km · ' +
    curveLabel + ' · rivales ' +
    (track.rivalSkill > 1 ? '+' + Math.round((track.rivalSkill - 1) * 100) + '%' : 'normales') +
    ' · mejor ' + formatLapTime(gameState.bestLap),
    CANVAS_WIDTH / 2,
    232
  );

  // Grilla ordenada en 2 filas de hasta 10 pistas para que entren todas cómodamente
  const cols = 10;
  const cellW = 26;
  const cellH = 14;
  const gridStartX = CANVAS_WIDTH / 2 - (cols * cellW) / 2;
  for (let i = 0; i < catTracks.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const bx = gridStartX + col * cellW;
    const by = 240 + row * 17;
    ctx.fillStyle = i === gameState.trackIndex ? '#ffd400' : i < gameState.unlockedTracks ? '#555' : '#222';
    ctx.fillRect(bx, by, 22, cellH);
    ctx.fillStyle = i === gameState.trackIndex ? '#000' : i < gameState.unlockedTracks ? '#fff' : '#666';
    ctx.font = 'bold 10px "Courier New"';
    ctx.fillText(i < gameState.unlockedTracks ? String(i + 1) : 'x', bx + 11, by + 11);
  }

  ctx.font = '10px "Courier New"';
  ctx.fillStyle = '#8c9';
  if (gameState.forcedTrackIndex != null) {
    ctx.fillStyle = '#ffd400';
    ctx.fillText('¡PISTA NUEVA! Debes correrla ahora', CANVAS_WIDTH / 2, 285);
  } else if (gameState.unlockedTracks < catTracks.length) {
    ctx.fillText('Top 3 en la pista ' + gameState.unlockedTracks + ' desbloquea la ' + (gameState.unlockedTracks + 1), CANVAS_WIDTH / 2, 285);
  }

  ctx.fillStyle = '#ccc';
  ctx.fillText('Enter: continuar · ←/→ o 1-9: cambiar pista · C: modo · U: mejoras', CANVAS_WIDTH / 2, 296);

  ctx.strokeStyle = '#ffd400';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(CANVAS_WIDTH - 100, 8, 92, 20);
  ctx.fillStyle = '#ffd400';
  ctx.font = 'bold 11px "Courier New"';
  ctx.fillText('MEJORAS (U)', CANVAS_WIDTH - 54, 22);

  ctx.textAlign = 'left';
  ctx.fillText('CR ' + gameState.credits, 8, 22);
  ctx.font = '10px "Courier New"';
  ctx.fillStyle = '#ccc';
  ctx.fillText('SONIDO: ' + (soundEngine.enabled ? 'SÍ' : 'NO') + ' (M)', 8, 38);
  ctx.fillText('MODO (C):', 8, 54);
  ctx.fillStyle = '#ffd400';

  const activeCat = CATEGORIES[gameState.activeCategoryIndex] || CATEGORIES[0];
  ctx.fillStyle = activeCat.color;
  ctx.fillRect(8, 108, 6, 12);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px "Courier New"';
  ctx.fillText('CAT: ' + activeCat.name.toUpperCase(), 18, 118);

  if (gameState.unlockedCategories > 1) {
    const otherCatIdx = (gameState.activeCategoryIndex + 1) % gameState.unlockedCategories;
    const otherCat = CATEGORIES[otherCatIdx];
    ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
    ctx.fillRect(CANVAS_WIDTH - 134, 34, 126, 28);
    ctx.strokeStyle = otherCat.color;
    ctx.lineWidth = 1;
    ctx.strokeRect(CANVAS_WIDTH - 134, 34, 126, 28);
    ctx.fillStyle = otherCat.color;
    ctx.font = 'bold 9px "Courier New"';
    ctx.fillText('★ ' + otherCat.name.toUpperCase(), CANVAS_WIDTH - 128, 46);
    ctx.fillStyle = '#cde';
    ctx.font = '8px "Courier New"';
    ctx.fillText('Tab / toca para cambiar', CANVAS_WIDTH - 128, 57);
  }

  if (gameState.championship) {
    ctx.fillText('CAMPEONATO', 8, 66);
    ctx.fillText('Ronda ' + (gameState.championship.round + 1) + '/' + gameState.championship.length, 8, 78);
    ctx.fillText('Puntos: ' + gameState.championship.playerPoints, 8, 90);
    ctx.fillStyle = '#ff9a8a';
    ctx.fillText('Esc: abandonar', 8, 102);
  } else {
    const catLengths = getChampionshipLengthsForCategory(gameState.activeCategoryIndex);
    const modeLen = catLengths[gameState.gameMode - 1];
    const modeLabel =
      gameState.gameMode === 0
        ? 'RÁPIDA'
        : modeLen === catTracks.length
          ? 'CAMP. TODAS (' + catTracks.length + ')'
          : 'CAMP. ' + modeLen + ' RONDAS';
    ctx.fillText(modeLabel, 8, 66);
  }
}

function drawChampionshipTrophy(cx, cy, now) {
  const shimmer = 0.5 + 0.5 * Math.sin(now / 260);
  // Asas laterales
  ctx.strokeStyle = '#f2b705';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx - 17, cy - 16, 8, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 17, cy - 16, 8, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  // Copa dorada
  const cupGrad = ctx.createLinearGradient(cx - 18, cy - 30, cx + 18, cy);
  cupGrad.addColorStop(0, '#ffe875');
  cupGrad.addColorStop(0.45, '#ffd400');
  cupGrad.addColorStop(1, '#c88a00');
  ctx.fillStyle = cupGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy - 28);
  ctx.lineTo(cx + 18, cy - 28);
  ctx.lineTo(cx + 12, cy - 4);
  ctx.lineTo(cx - 12, cy - 4);
  ctx.closePath();
  ctx.fill();

  // Brillo animado sobre la copa
  ctx.fillStyle = 'rgba(255,255,255,' + (0.2 + 0.35 * shimmer) + ')';
  ctx.fillRect(cx - 9 + shimmer * 6, cy - 26, 4, 18);

  // Borde superior y tallo
  ctx.fillStyle = '#fff3b0';
  ctx.fillRect(cx - 20, cy - 31, 40, 4);
  ctx.fillStyle = '#e0a400';
  ctx.fillRect(cx - 4, cy - 4, 8, 12);
  ctx.fillRect(cx - 10, cy + 6, 20, 4);

  // Pedestal oscuro con placa dorada
  ctx.fillStyle = '#241b16';
  ctx.fillRect(cx - 16, cy + 10, 32, 13);
  ctx.fillStyle = '#ffd400';
  ctx.fillRect(cx - 10, cy + 13, 20, 7);
  ctx.fillStyle = '#111';
  ctx.font = 'bold 7px "Courier New"';
  ctx.textAlign = 'center';
  ctx.fillText('1º', cx, cy + 19);
}

function drawChampionCeremony() {
  const ch = gameState.championship;
  const now = performance.now();
  const rows = getChampionshipStandings();
  const top3 = rows.slice(0, 3);

  // Fondo ceremonial con foco dorado
  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bgGrad.addColorStop(0, '#090c1a');
  bgGrad.addColorStop(1, '#1a122e');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const glow = ctx.createRadialGradient(CANVAS_WIDTH / 2, 92, 6, CANVAS_WIDTH / 2, 92, 145);
  glow.addColorStop(0, 'rgba(255, 212, 0, 0.34)');
  glow.addColorStop(0.55, 'rgba(255, 160, 0, 0.12)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Fuegos artificiales suaves a los costados
  for (let fw = 0; fw < 2; fw++) {
    const phase = ((now / 1400) + fw * 0.5) % 1;
    const fx = fw === 0 ? 74 : CANVAS_WIDTH - 74;
    const fy = 66 + fw * 14;
    const radius = 8 + phase * 34;
    const alpha = Math.max(0, 1 - phase);
    for (let ray = 0; ray < 10; ray++) {
      const ang = (ray / 10) * Math.PI * 2 + fw;
      ctx.fillStyle = fw === 0 ? 'rgba(255,212,0,' + alpha + ')' : 'rgba(0,229,255,' + alpha + ')';
      ctx.fillRect(fx + Math.cos(ang) * radius, fy + Math.sin(ang) * radius, 2.5, 2.5);
    }
  }

  // Confeti animado cayendo
  const confettiColors = ['#ffd400', '#00e5ff', '#ff2fb0', '#3ddc5a', '#ffffff', '#ff6a00'];
  for (let i = 0; i < 42; i++) {
    const cx = ((i * 59 + Math.sin(now / 500 + i) * 18) % CANVAS_WIDTH + CANVAS_WIDTH) % CANVAS_WIDTH;
    const cy = ((i * 37 + (now / 18) * (0.7 + (i % 4) * 0.25)) % (CANVAS_HEIGHT + 20)) - 10;
    ctx.fillStyle = confettiColors[i % confettiColors.length];
    ctx.fillRect(cx, cy, (i % 2) ? 4 : 3, (i % 3) ? 3 : 5);
  }

  // Título principal
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.font = 'bold 21px "Courier New"';
  ctx.fillText('¡CAMPEÓN DEL MUNDO!', CANVAS_WIDTH / 2 + 1, 29);
  ctx.fillStyle = '#ffd400';
  ctx.fillText('¡CAMPEÓN DEL MUNDO!', CANVAS_WIDTH / 2, 28);

  ctx.font = '11px "Courier New"';
  ctx.fillStyle = '#e8ecf4';
  ctx.fillText(
    'Campeonato de ' + ch.length + ' rondas · ' + ch.playerPoints + ' pts' +
    (ch.bonus ? ' · Bono +' + ch.bonus + ' cr' : ''),
    CANVAS_WIDTH / 2,
    46
  );

  // Trofeo central
  drawChampionshipTrophy(CANVAS_WIDTH / 2, 106, now);

  // Podio Top 3
  const podiumSlots = [
    { idx: 1, x: 112, topY: 162, h: 42, color: '#cfd6e0', label: '2º' },
    { idx: 0, x: 240, topY: 146, h: 58, color: '#ffd400', label: '1º' },
    { idx: 2, x: 368, topY: 170, h: 34, color: '#d48746', label: '3º' }
  ];
  for (const slot of podiumSlots) {
    const entry = top3[slot.idx];
    if (!entry) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(slot.x - 58, slot.topY, 116, slot.h);
    ctx.fillStyle = slot.color;
    ctx.fillRect(slot.x - 58, slot.topY, 116, 4);

    ctx.fillStyle = entry.isPlayer ? '#ffd400' : '#ffffff';
    ctx.font = 'bold 11px "Courier New"';
    ctx.fillText(slot.label + ' ' + entry.name.slice(0, 14), slot.x, slot.topY + 18);
    ctx.fillStyle = '#bbb';
    ctx.font = '10px "Courier New"';
    ctx.fillText(entry.points + ' pts', slot.x, slot.topY + 31);
  }

  // Cartel de desbloqueo de la siguiente categoría
  const unlockedCat = ch.unlockedCategory ||
    (gameState.unlockedCategories > 1 && gameState.activeCategoryIndex === 0 ? CATEGORIES[1] : null);
  if (unlockedCat) {
    const boxY = 216;
    const isNewUnlock = !!ch.unlockedCategory;
    ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
    ctx.fillRect(38, boxY, CANVAS_WIDTH - 76, 44);
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(38, boxY, CANVAS_WIDTH - 76, 44);

    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 12px "Courier New"';
    ctx.fillText(
      isNewUnlock
        ? '★ NUEVA CATEGORÍA DESBLOQUEADA: ' + unlockedCat.name.toUpperCase() + ' ★'
        : '★ CATEGORÍA DISPONIBLE: ' + unlockedCat.name.toUpperCase() + ' ★',
      CANVAS_WIDTH / 2, boxY + 18
    );
    ctx.fillStyle = '#dffaff';
    ctx.font = '10px "Courier New"';
    ctx.fillText('Seleccionable desde el menú principal con la tecla C', CANVAS_WIDTH / 2, boxY + 34);
  }

  ctx.fillStyle = '#ffd400';
  ctx.font = 'bold 11px "Courier New"';
  ctx.fillText('Enter / toca: ver tabla final de posiciones', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 12);
  ctx.textAlign = 'left';
}

function drawChampionshipStandings() {
  const race = gameState.race;
  const ch = gameState.championship;

  if (ch.finished && ch.rank === 1 && !gameState.championCeremonyDone) {
    drawChampionCeremony();
    return;
  }

  ctx.fillStyle = 'rgba(0,0,0,.92)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = ch.finished ? '#ffd400' : '#fff';
  ctx.font = 'bold 17px "Courier New"';
  ctx.fillText(
    ch.finished
      ? (ch.rank === 1 ? '¡CAMPEÓN!' : 'CAMPEONATO TERMINADO · puesto ' + ch.rank)
      : 'CLASIFICACIÓN · Ronda ' + ch.round + '/' + ch.length,
    CANVAS_WIDTH / 2,
    24
  );

  ctx.font = '11px "Courier New"';
  ctx.fillStyle = '#bbb';
  ctx.fillText(
    'Esta carrera: ' + (race.dnf ? 'abandono' : 'puesto ' + race.place) +
    ' · +' + (race.championshipPointsEarned || 0) + ' pts' +
    (ch.finished && ch.bonus ? ' · bono +' + ch.bonus + ' cr' : ''),
    CANVAS_WIDTH / 2,
    40
  );

  const rows = getChampionshipStandings();
  const myIndex = rows.findIndex(r => r.isPlayer);

  ctx.font = '12px "Courier New"';
  rows.slice(0, 12).forEach((row, idx) => {
    const y = 60 + idx * 18;
    ctx.fillStyle = row.isPlayer ? 'rgba(255,215,0,.22)' : (idx % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)');
    ctx.fillRect(110, y - 12, 260, 16);
    ctx.textAlign = 'left';
    ctx.fillStyle = row.isPlayer ? '#ffd400' : '#fff';
    ctx.fillText((idx + 1) + '. ' + row.name, 120, y);
    ctx.textAlign = 'right';
    ctx.fillText(row.points + ' pts', 360, y);
  });

  if (myIndex >= 12) {
    const y = 60 + 12 * 18;
    ctx.fillStyle = 'rgba(255,215,0,.22)';
    ctx.fillRect(110, y - 12, 260, 16);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd400';
    ctx.fillText((myIndex + 1) + '. TÚ', 120, y);
    ctx.textAlign = 'right';
    ctx.fillText(rows[myIndex].points + ' pts', 360, y);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ccc';
  ctx.fillText('Enter / toca para continuar', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 8);
  ctx.textAlign = 'left';
}

function drawUpgradeShop() {
  ctx.fillStyle = 'rgba(0,0,0,.9)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px "Courier New"';
  ctx.fillText('MEJORAS DEL AUTO', CANVAS_WIDTH / 2, 24);
  ctx.font = '12px "Courier New"';
  ctx.fillStyle = '#ffd400';
  ctx.fillText('Créditos: ' + gameState.credits, CANVAS_WIDTH / 2, 41);

  UPGRADES.forEach((upg, idx) => {
    const y = 50 + idx * 40;
    const level = gameState.upgrades[upg.key];
    ctx.fillStyle = idx === gameState.shopSelection ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.06)';
    ctx.fillRect(24, y, 432, 36);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px "Courier New"';
    ctx.fillText(upg.name, 34, y + 15);
    ctx.font = '10px "Courier New"';
    ctx.fillStyle = '#aab';
    ctx.fillText(upg.description, 34, y + 29);

    for (let bar = 0; bar < 3; bar++) {
      ctx.fillStyle = bar < level ? '#3ddc5a' : '#333';
      ctx.fillRect(300 + bar * 22, y + 8, 18, 8);
    }

    ctx.textAlign = 'right';
    ctx.font = 'bold 12px "Courier New"';
    ctx.fillStyle = level >= 3 ? '#3ddc5a' : gameState.credits >= UPGRADE_COSTS[level] ? '#ffd400' : '#ff6b5a';
    ctx.fillText(level >= 3 ? 'MAX' : UPGRADE_COSTS[level] + ' cr', 446, y + 27);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#bbb';
  ctx.font = '10px "Courier New"';
  ctx.fillText('↑/↓ elegir · Enter o toca para comprar · U/Esc o toca abajo para volver', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 8);
  ctx.textAlign = 'left';
}

export function drawMenuAndOverlays() {
  const race = gameState.race;

  if (gameState.paused && !gameState.inMenu && !gameState.inShop && !gameState.showingStandings && !gameState.showingQualiGrid && !gameState.askingQuali && !race.over) {
    ctx.fillStyle = 'rgba(0,0,0,.65)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px "Courier New"';
    ctx.fillText('PAUSA', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 4);
    ctx.font = '12px "Courier New"';
    ctx.fillStyle = '#ccc';
    ctx.fillText('P para seguir · Enter para reiniciar', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
    ctx.textAlign = 'left';
  }

  if (gameState.askingQuali) drawQualiPrompt();
  else if (gameState.showingQualiGrid) drawQualiGrid();
  else if (gameState.showingStandings && gameState.championship) drawChampionshipStandings();
  else if (gameState.inShop) drawUpgradeShop();
  else if (gameState.inMenu) (gameState.menuStage || gameState.inPitMenu) ? drawTireSelectMenu() : drawTrackSelectMenu();

  if (race.over && !gameState.showingStandings) {
    ctx.fillStyle = 'rgba(0,0,0,.78)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = race.dnf ? '#ff3b30' : '#fff';
    ctx.font = 'bold 22px "Courier New"';
    ctx.fillText(
      race.retired
        ? 'RETIRO EN BOXES'
        : race.dnf
          ? 'ABANDONO · AUTO DESTRUIDO'
          : 'META · PUESTO ' + race.place + '/' + (race.cars.length + 1),
      CANVAS_WIDTH / 2,
      56
    );
    ctx.fillStyle = '#fff';
    ctx.font = '13px "Courier New"';
    ctx.fillText('Tiempo total: ' + formatLapTime(race.totalTime) + '  ·  Mejor vuelta: ' + formatLapTime(gameState.bestLap), CANVAS_WIDTH / 2, 82);
    ctx.fillStyle = '#ffd400';
    ctx.fillText(
      'Premio: +' + race.rewardCredits + ' cr (total ' + gameState.credits + ' cr)' +
      (gameState.championship ? ' · +' + (race.championshipPointsEarned || 0) + ' pts' : ''),
      CANVAS_WIDTH / 2,
      102
    );

    if (race.newUnlock) {
      const catTracks = getCategoryTracks(gameState.activeCategoryIndex);
      ctx.fillStyle = '#3ddc5a';
      ctx.font = 'bold 12px "Courier New"';
      ctx.fillText('¡NUEVA PISTA DESBLOQUEADA: ' + catTracks[gameState.unlockedTracks - 1].name.toUpperCase() + '!', CANVAS_WIDTH / 2, 120);
    }

    ctx.font = '12px "Courier New"';
    race.lapTimes.forEach((lapT, idx) => {
      ctx.fillStyle = lapT === gameState.bestLap ? '#ffd400' : '#ccc';
      ctx.fillText('Vuelta ' + (idx + 1) + ': ' + formatLapTime(lapT), CANVAS_WIDTH / 2, 144 + idx * 17);
    });

    ctx.fillStyle = '#fff';
    ctx.fillText(gameState.championship ? 'Enter o toca: ver clasificación' : 'Enter o toca: siguiente carrera', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 14);
    ctx.textAlign = 'left';
  }
}
