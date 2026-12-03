import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  HORIZON_Y,
  MAX_SPEED,
  RACE_LAPS,
  DRIVER_NAMES
} from './config.js';
import { ctx, gameState, getMaxHp, formatLapTime } from './state.js';
import { drawHudMinimap } from './minimap.js';

function drawTelemetryTower() {
  const race = gameState.race;
  const trackLength = gameState.trackLength;
  const totalProgress = (race.lap - 1) * trackLength + race.pos;

  const standings = race.cars
    .map((rival, idx) => ({ name: DRIVER_NAMES[idx] || ('Piloto ' + (idx + 1)), progress: rival.trackPos, out: rival.out }))
    .filter(entry => !entry.out);

  standings.push({ name: 'TÚ', progress: totalProgress, isPlayer: true });
  standings.sort((a, b) => b.progress - a.progress);

  const playerIdx = standings.findIndex(entry => entry.isPlayer);
  const sliceStart = Math.max(0, Math.min(standings.length - 5, playerIdx - 2));
  const visibleRows = standings.slice(sliceStart, sliceStart + 5);
  if (sliceStart > 0) visibleRows.unshift(standings[0]);

  const boxX = CANVAS_WIDTH - 118;
  const boxY = 124;
  const gapRefSpeed = MAX_SPEED * 0.65;

  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.fillRect(boxX, boxY, 112, visibleRows.length * 11 + 5);
  ctx.font = '9px "Courier New"';

  visibleRows.forEach((row, idx) => {
    const pos = standings.indexOf(row) + 1;
    const y = boxY + 11 + idx * 11;
    ctx.fillStyle = row.isPlayer ? '#ffd400' : '#fff';
    ctx.textAlign = 'left';
    ctx.fillText(pos + ' ' + row.name, boxX + 3, y);
    if (!row.isPlayer) {
      const secGap = (row.progress - totalProgress) / gapRefSpeed;
      ctx.textAlign = 'right';
      ctx.fillText((secGap > 0 ? '-' : '+') + Math.abs(secGap).toFixed(1), boxX + 109, y);
    }
  });
  ctx.textAlign = 'left';
}

export function drawWeatherAndSpeedEffects(isChaseCam) {
  const race = gameState.race;

  if (race.wetness > 0.02) {
    const w = race.wetness;
    const nowSec = performance.now() / 1000;
    const speedFactor = Math.min(1, Math.abs(race.speed) / MAX_SPEED);
    const wind = 0.2 + race.visualRoll * 0.9;

    ctx.fillStyle = 'rgba(50,60,80,' + (0.3 * w) + ')';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.lineCap = 'round';

    for (let layer = 0; layer < 3; layer++) {
      const dropCount = Math.round(38 * w * (1 + layer * 0.35));
      const dropSpeed = 480 + layer * 320;
      const dropLen = 6 + layer * 7;
      ctx.strokeStyle = 'rgba(205,225,255,' + ((0.2 + 0.16 * layer) * w) + ')';
      ctx.lineWidth = 0.6 + layer * 0.5;
      ctx.beginPath();
      for (let i = 0; i < dropCount; i++) {
        const rx = ((i * 97.3 + layer * 53 + nowSec * wind * 60 * (1 + layer)) % (CANVAS_WIDTH + 40) + CANVAS_WIDTH + 40) % (CANVAS_WIDTH + 40) - 20;
        const ry = ((i * 37.7 + layer * 19 + nowSec * dropSpeed) % (CANVAS_HEIGHT + 30)) - 15;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - wind * dropLen, ry + dropLen);
      }
      ctx.stroke();
    }

    if (speedFactor > 0.35) {
      ctx.strokeStyle = 'rgba(215,232,255,' + (0.22 * w * speedFactor) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 26; i++) {
        const ang = Math.PI * (0.08 + 0.84 * ((i * 0.618) % 1));
        const t0 = (nowSec * (1 + speedFactor) + i * 0.37) % 1;
        const dist = 24 + t0 * t0 * 360;
        const len = 5 + t0 * 34 * speedFactor;
        const cx0 = CANVAS_WIDTH / 2 + Math.cos(ang) * dist * 1.5;
        const cy0 = HORIZON_Y + 8 + Math.sin(ang) * dist;
        ctx.moveTo(cx0, cy0);
        ctx.lineTo(cx0 + Math.cos(ang) * len * 1.5, cy0 + Math.sin(ang) * len);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';

    if (race.lightningFlash > 0) {
      ctx.fillStyle = 'rgba(230,240,255,' + (0.5 * race.lightningFlash) + ')';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  }

  if (Math.abs(race.speed) > MAX_SPEED * 0.7 && isChaseCam) {
    const alpha = Math.min(0.35, (Math.abs(race.speed) / MAX_SPEED - 0.7) * 1.1 + (race.turboActive ? 0.12 : 0));
    ctx.strokeStyle = 'rgba(255,255,255,' + alpha + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const t0 = (performance.now() / 170 + i * 0.37) % 1;
      const yy = HORIZON_Y + 14 + t0 * t0 * 175;
      const xx = CANVAS_WIDTH / 2 + side * (45 + t0 * t0 * 240 + ((i * 13) % 60));
      ctx.moveTo(xx, yy);
      ctx.lineTo(xx + side * 16 * t0, yy + 26 * t0);
    }
    ctx.stroke();
  }
}

export function drawRaceHud(timeIndex) {
  const race = gameState.race;
  const tire = gameState.activeTire;

  // Barra superior
  ctx.fillStyle = 'rgba(0,0,0,.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 20);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px "Courier New"';
  ctx.fillText(race.isQualifying ? 'CLASIFICACIÓN' : 'POS ' + race.place + '/' + (race.cars.length + 1), 6, 14);
  if (!race.isQualifying) ctx.fillText('VUELTA ' + race.lap + '/' + RACE_LAPS, 80, 14);
  ctx.fillText(formatLapTime(race.lapTime), 170, 14);
  ctx.fillStyle = '#ffd400';
  ctx.fillText('MEJOR ' + formatLapTime(gameState.bestLap), 240, 14);

  if (race.lapTimes.length) {
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(4, 24, 92, 6 + race.lapTimes.length * 12);
    ctx.font = '10px "Courier New"';
    race.lapTimes.forEach((lapT, idx) => {
      ctx.fillStyle = lapT === gameState.bestLap ? '#ffd400' : '#fff';
      ctx.fillText('V' + (idx + 1) + ' ' + formatLapTime(lapT), 8, 36 + idx * 12);
    });
  }

  // Velocímetro y estado de neumáticos
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px "Courier New"';
  ctx.fillText((race.speed < -20 ? 'R ' : '') + ((Math.abs(race.speed) / MAX_SPEED) * 330 | 0) + ' km/h', 8, CANVAS_HEIGHT - 8);

  ctx.fillStyle = tire.color;
  ctx.beginPath();
  ctx.arc(14, CANVAS_HEIGHT - 44, 7, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(14, CANVAS_HEIGHT - 44, 3, 0, 7);
  ctx.fill();

  ctx.fillStyle = '#000';
  ctx.fillRect(26, CANVAS_HEIGHT - 48, 64, 8);
  ctx.fillStyle = race.puncture ? '#ff3b30' : race.tireWear < 0.6 ? '#3ddc5a' : race.tireWear < 0.85 ? '#ffd400' : '#ff3b30';
  ctx.fillRect(27, CANVAS_HEIGHT - 47, 62 * (1 - race.tireWear), 6);

  ctx.fillStyle = '#fff';
  ctx.font = '10px "Courier New"';
  ctx.fillText(race.puncture ? '¡PINCHAZO!' : tire.name, 26, CANVAS_HEIGHT - 51);

  const wearAvg = race.wearRateAvg || 0;
  const wearLabel = wearAvg < 0.7 ? 'BAJO' : wearAvg < 1.5 ? 'MEDIO' : 'ALTO';
  ctx.fillStyle = wearAvg < 0.7 ? '#3ddc5a' : wearAvg < 1.5 ? '#ffd400' : '#ff3b30';
  ctx.font = '9px "Courier New"';
  ctx.fillText('Desgaste ' + wearLabel, 26, CANVAS_HEIGHT - 36);

  if (race.drsAvailable || race.drsActive) {
    ctx.fillStyle = race.drsActive ? '#00c060' : 'rgba(0,0,0,.6)';
    ctx.fillRect(8, CANVAS_HEIGHT - 78, 40, 14);
    ctx.strokeStyle = race.drsActive ? '#9dffc2' : '#ffd400';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(8, CANVAS_HEIGHT - 78, 40, 14);
    ctx.fillStyle = race.drsActive ? '#fff' : '#ffd400';
    ctx.font = 'bold 11px "Courier New"';
    ctx.fillText('DRS', 17, CANVAS_HEIGHT - 67);
  }

  // Temperatura de neumáticos
  const [tMin, tMax] = tire.tempWindow;
  const barX = 100;
  const barW = 104;
  const mapTempX = v => barX + barW * Math.max(0, Math.min(1, (v - 40) / 100));
  ctx.fillStyle = '#000';
  ctx.fillRect(barX - 1, CANVAS_HEIGHT - 49, barW + 2, 10);
  ctx.fillStyle = '#1f6f3a';
  ctx.fillRect(mapTempX(tMin), CANVAS_HEIGHT - 48, mapTempX(tMax) - mapTempX(tMin), 8);
  const temp = race.tireTemp;
  const tempOk = temp >= tMin && temp <= tMax;
  ctx.fillStyle = temp < tMin ? '#4ab3ff' : tempOk ? '#fff' : '#ff3b30';
  ctx.fillRect(mapTempX(temp) - 1.5, CANVAS_HEIGHT - 51, 3, 14);
  ctx.fillStyle = '#fff';
  ctx.font = '10px "Courier New"';
  ctx.fillText('TEMP ' + Math.round(temp) + '°' + (tempOk ? ' OK' : temp < tMin ? ' FRÍO' : ' CALIENTE'), barX, CANVAS_HEIGHT - 54);

  // Vida y Nitro/ERS
  const maxHp = getMaxHp();
  const hpFrac = Math.max(0, race.hp / maxHp);
  ctx.fillStyle = '#000';
  ctx.fillRect(CANVAS_WIDTH - 112, CANVAS_HEIGHT - 20, 104, 10);
  ctx.fillStyle = hpFrac > 0.6 ? '#3ddc5a' : hpFrac > 0.3 ? '#ffd400' : '#ff3b30';
  ctx.fillRect(CANVAS_WIDTH - 111, CANVAS_HEIGHT - 19, 102 * hpFrac, 8);
  ctx.fillStyle = '#fff';
  ctx.font = '10px "Courier New"';
  ctx.fillText('VIDA ' + Math.ceil(race.hp), CANVAS_WIDTH - 112, CANVAS_HEIGHT - 24);

  if (timeIndex === 2) {
    ctx.fillStyle = '#cfe';
    ctx.font = '9px "Courier New"';
    ctx.fillText('LUCES (L): ' + (gameState.lightsOn ? 'ON' : 'OFF'), CANVAS_WIDTH - 112, CANVAS_HEIGHT - 58);
  }

  ctx.fillStyle = '#000';
  ctx.fillRect(CANVAS_WIDTH - 112, CANVAS_HEIGHT - 38, 104, 8);
  ctx.fillStyle = race.inSlipstream ? '#70ffaa' : '#2fd0ff';
  ctx.fillRect(CANVAS_WIDTH - 111, CANVAS_HEIGHT - 37, (102 * race.nitro) / 100, 6);
  ctx.fillStyle = '#fff';
  ctx.font = '10px "Courier New"';
  ctx.fillText(race.inSlipstream ? 'NITRO +ERS' : 'NITRO', CANVAS_WIDTH - 112, CANVAS_HEIGHT - 42);

  // Alertas dinámicas
  if (race.inSlipstream) {
    ctx.fillStyle = '#9dffc2';
    ctx.font = 'bold 12px "Courier New"';
    ctx.fillText('REBUFO >>', CANVAS_WIDTH / 2 - 40, CANVAS_HEIGHT - 60);
  }
  if (race.oversteer > 3.4 && !(race.spinTimer > 0) && ((performance.now() / 150) | 0) % 2) {
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 12px "Courier New"';
    ctx.textAlign = 'center';
    ctx.fillText('¡SOBREVIRAJE!', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 104);
    ctx.textAlign = 'left';
  }
  if (Math.cos(race.headingOffset) < -0.3 && Math.abs(race.speed) > 1500 && ((performance.now() / 250) | 0) % 2) {
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 13px "Courier New"';
    ctx.textAlign = 'center';
    ctx.fillText('¡SENTIDO CONTRARIO!', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 120);
    ctx.textAlign = 'left';
  }
  if (Math.abs(race.slideVel) > 0.15) {
    ctx.fillStyle = '#ff6b5a';
    ctx.font = 'bold 13px "Courier New"';
    ctx.fillText('¡DESLIZANDO!', CANVAS_WIDTH / 2 - 46, CANVAS_HEIGHT - 76);
  }
  if (race.popup.timer > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = race.popup.color;
    ctx.font = 'bold 14px "Courier New"';
    ctx.fillText(race.popup.text, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 90 - (1.2 - race.popup.timer) * 14);
    ctx.textAlign = 'left';
  }

  // Misión dinámica del ingeniero
  if (race.mission && race.banner.timer <= 0 && !gameState.inMenu && !race.over) {
    const m = race.mission;
    const boxW = 200;
    const boxX = CANVAS_WIDTH / 2 - boxW / 2;
    ctx.fillStyle = 'rgba(8, 14, 26, 0.78)';
    ctx.fillRect(boxX, 23, boxW, 24);
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX, 23, boxW, 24);
    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 9px "Courier New"';
    ctx.textAlign = 'center';
    ctx.fillText(m.label + ' (' + Math.ceil(m.timer) + 's)', CANVAS_WIDTH / 2, 34);
    const prog = m.type === 'overtake' ? 1 - m.timer / m.maxTime : Math.min(1, m.progress / m.goal);
    ctx.fillStyle = '#1e2a38';
    ctx.fillRect(boxX + 8, 38, boxW - 16, 4);
    ctx.fillStyle = m.type === 'overtake' ? '#ffd400' : '#3ddc5a';
    ctx.fillRect(boxX + 8, 38, (boxW - 16) * prog, 4);
    ctx.textAlign = 'left';
  }

  if (race.banner.timer > 0) {
    ctx.fillStyle = 'rgba(0,0,0,.7)';
    ctx.fillRect(CANVAS_WIDTH / 2 - 140, 26, 280, race.banner.sub ? 34 : 22);
    ctx.textAlign = 'center';
    ctx.fillStyle = race.banner.color;
    ctx.font = 'bold 14px "Courier New"';
    ctx.fillText(race.banner.text, CANVAS_WIDTH / 2, 42);
    if (race.banner.sub) {
      ctx.font = '10px "Courier New"';
      ctx.fillStyle = '#fff';
      ctx.fillText(race.banner.sub, CANVAS_WIDTH / 2, 54);
    }
    ctx.textAlign = 'left';
  }

  if (race.safetyCarTimer > 0 && race.banner.timer <= 0) {
    ctx.fillStyle = '#ffd400';
    ctx.fillRect(CANVAS_WIDTH / 2 - 58, 22, 116, 15);
    ctx.fillStyle = '#000';
    ctx.font = 'bold 11px "Courier New"';
    ctx.textAlign = 'center';
    ctx.fillText('SC · ' + Math.ceil(race.safetyCarTimer) + 's', CANVAS_WIDTH / 2, 33);
    ctx.textAlign = 'left';
  }

  if (race.rain) {
    ctx.fillStyle = '#7fc0ff';
    ctx.font = 'bold 12px "Courier New"';
    ctx.fillText('LLUVIA', 350, 14);
  }
  if (race.tireWear > 0.75 && !race.inPit && ((performance.now() / 300) | 0) % 2) {
    ctx.fillStyle = '#ffd400';
    ctx.font = 'bold 13px "Courier New"';
    ctx.fillText('NEUMÁTICOS GASTADOS · BOXES ->', 100, CANVAS_HEIGHT - 64);
  }
  if (race.inPit) {
    ctx.fillStyle = '#3ddc5a';
    ctx.font = 'bold 14px "Courier New"';
    ctx.fillText('EN BOXES (60 km/h)', 140, 44);
  }

  // Minijuego de parada en boxes
  if (race.pitStopTimer > 0) {
    ctx.fillStyle = 'rgba(0,0,0,.75)';
    ctx.fillRect(CANVAS_WIDTH / 2 - 125, CANVAS_HEIGHT / 2 - 52, 250, 104);
    ctx.strokeStyle = '#ffd400';
    ctx.lineWidth = 2;
    ctx.strokeRect(CANVAS_WIDTH / 2 - 125, CANVAS_HEIGHT / 2 - 52, 250, 104);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd400';
    ctx.font = 'bold 15px "Courier New"';
    ctx.fillText('CAMBIANDO NEUMÁTICOS...', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 30);
    ctx.font = '12px "Courier New"';
    ctx.fillStyle = '#fff';
    ctx.fillText(race.pitStopTimer.toFixed(1) + ' s', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 12);

    const bx = CANVAS_WIDTH / 2 - 90;
    const bw = 180;
    const by = CANVAS_HEIGHT / 2 + 2;
    ctx.fillStyle = '#333';
    ctx.fillRect(bx, by, bw, 14);
    ctx.fillStyle = '#3ddc5a';
    ctx.fillRect(bx + bw * 0.38, by, bw * 0.24, 14);
    const needle = Math.abs((((race.pitMinigamePhase || 0) % 2) + 2) % 2 - 1);
    ctx.fillStyle = race.pitJudged ? '#fff' : '#ffd400';
    ctx.fillRect(bx + bw * needle - 2, by - 3, 4, 20);
    ctx.font = '10px "Courier New"';
    ctx.fillStyle = '#ccc';
    ctx.fillText(race.pitJudged ? 'listo' : 'Espacio o toca en la zona verde', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 34);
    ctx.textAlign = 'left';
  }

  if (race.recordFlash > 0) {
    ctx.fillStyle = '#ffd400';
    ctx.font = 'bold 16px "Courier New"';
    ctx.fillText('¡NUEVO RÉCORD!', CANVAS_WIDTH / 2 - 70, 56);
  }

  const showRaceWidgets =
    !gameState.inMenu &&
    !gameState.inShop &&
    !gameState.showingStandings &&
    !gameState.showingQualiGrid &&
    !gameState.askingQuali &&
    !race.over;

  if (showRaceWidgets) {
    drawHudMinimap(ctx);
    if (!race.isQualifying) drawTelemetryTower();
  }

  if (race.radioMsg.timer > 0 && showRaceWidgets) {
    const rx = 6;
    const ry = 24 + (race.lapTimes.length ? 10 + race.lapTimes.length * 12 : 0);
    const rw = 244;
    ctx.fillStyle = 'rgba(0,0,0,.7)';
    ctx.fillRect(rx, ry, rw, 28);
    ctx.fillStyle = '#3ddc5a';
    ctx.fillRect(rx, ry, 3, 28);
    ctx.font = 'bold 9px "Courier New"';
    ctx.fillText('INGENIERO · RADIO', rx + 8, ry + 11);
    ctx.fillStyle = '#fff';
    ctx.font = '10px "Courier New"';
    ctx.fillText(race.radioMsg.text, rx + 8, ry + 23);
  }

  // Semáforo de salida + medidor de Launch Control
  if (race.countdown > 0) {
    const lit = Math.min(5, Math.floor((race.countdownDuration - race.countdown) / 0.5));
    ctx.fillStyle = 'rgba(0,0,0,.72)';
    ctx.fillRect(CANVAS_WIDTH / 2 - 115, 44, 230, 74);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < lit ? '#ff2a1f' : '#2a1a1a';
      ctx.beginPath();
      ctx.arc(CANVAS_WIDTH / 2 - 80 + i * 40, 66, 13, 0, 7);
      ctx.fill();
    }

    const rpm = race.launchRpm || 0;
    const barW = 190;
    const barX = CANVAS_WIDTH / 2 - barW / 2;
    const barY = 90;
    ctx.fillStyle = '#222';
    ctx.fillRect(barX, barY, barW, 10);
    ctx.fillStyle = 'rgba(61, 220, 90, 0.45)';
    ctx.fillRect(barX + barW * 0.68, barY, barW * 0.20, 10);
    ctx.fillStyle = rpm > 0.91 ? '#ff3b30' : rpm >= 0.68 ? '#3ddc5a' : '#ffd400';
    ctx.fillRect(barX, barY, barW * rpm, 10);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ddd';
    ctx.font = '9px "Courier New"';
    ctx.fillText('Mantén ↑ en zona verde para SALIDA COHETE', CANVAS_WIDTH / 2, 112);
    ctx.textAlign = 'left';
  }
}
