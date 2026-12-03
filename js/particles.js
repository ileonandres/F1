import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { gameState } from './state.js';

export const PARTICLE_KIND = {
  SPARK: 0,
  DIRT: 1,
  SPRAY: 2,
  SMOKE: 3,
  WATER_SPLASH: 4,
  NITRO_FLAME: 5
};

export function emitSparks(count, kind = PARTICLE_KIND.SPARK) {
  const race = gameState.race;
  const isDirt = kind === PARTICLE_KIND.DIRT;
  for (let i = 0; i < count; i++) {
    race.particles.push({
      x: CANVAS_WIDTH / 2 + (Math.random() - 0.5) * 50,
      y: CANVAS_HEIGHT - 26 + Math.random() * 10,
      vx: (Math.random() - 0.5) * (isDirt ? 120 : 260),
      vy: -(isDirt ? 30 : 60) - Math.random() * (isDirt ? 70 : 180),
      life: 0.4 + Math.random() * 0.5,
      kind
    });
  }
}

export function emitTireSmoke(count) {
  const race = gameState.race;
  for (let i = 0; i < count; i++) {
    race.particles.push({
      x: CANVAS_WIDTH / 2 + (Math.random() - 0.5) * 44,
      y: CANVAS_HEIGHT - 24,
      vx: (Math.random() - 0.5) * 60,
      vy: -(15 + Math.random() * 30),
      life: 0.5 + Math.random() * 0.5,
      kind: PARTICLE_KIND.SMOKE
    });
  }
}

export function emitRainSpray(count) {
  const race = gameState.race;
  for (let i = 0; i < count; i++) {
    const side = Math.random() < 0.5 ? -1 : 1;
    race.particles.push({
      x: CANVAS_WIDTH / 2 + side * (18 + Math.random() * 26),
      y: CANVAS_HEIGHT - 24 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 90,
      vy: -(40 + Math.random() * 90),
      life: 0.35 + Math.random() * 0.35,
      kind: PARTICLE_KIND.SPRAY
    });
  }
}

export function emitWaterSplash(intensity) {
  const race = gameState.race;
  const count = Math.min(14, Math.max(3, Math.round(intensity * 10)));
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    race.particles.push({
      x: CANVAS_WIDTH / 2 + side * (22 + Math.random() * 45),
      y: CANVAS_HEIGHT - 24 + (Math.random() - 0.5) * 10,
      vx: side * (70 + Math.random() * 150) * intensity,
      vy: -(90 + Math.random() * 190) * intensity,
      life: 0.45 + Math.random() * 0.45,
      kind: PARTICLE_KIND.WATER_SPLASH
    });
  }
}

export function emitNitroFlame(count = 2) {
  const race = gameState.race;
  for (let i = 0; i < count; i++) {
    race.particles.push({
      x: CANVAS_WIDTH / 2 + (Math.random() - 0.5) * 12,
      y: CANVAS_HEIGHT - 24,
      vx: (Math.random() - 0.5) * 35,
      vy: 45 + Math.random() * 40,
      life: 0.18 + Math.random() * 0.14,
      kind: PARTICLE_KIND.NITRO_FLAME
    });
  }
}

export function updateParticles(dt) {
  const race = gameState.race;
  for (const particle of race.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    const gravity =
      particle.kind === PARTICLE_KIND.SPRAY ? 260 :
      particle.kind === PARTICLE_KIND.NITRO_FLAME ? 80 :
      particle.kind ? -20 : 500;
    particle.vy += gravity * dt;
  }
  race.particles = race.particles.filter(particle => particle.life > 0);
}

export function drawParticles(canvasCtx) {
  const race = gameState.race;
  for (const particle of race.particles) {
    if (particle.kind === PARTICLE_KIND.SPRAY) {
      canvasCtx.fillStyle = 'rgba(210,228,255,' + (0.5 * particle.life) + ')';
      canvasCtx.beginPath();
      canvasCtx.arc(particle.x, particle.y, 1.2 + (0.7 - particle.life) * 2, 0, 7);
      canvasCtx.fill();
    } else if (particle.kind === PARTICLE_KIND.SMOKE) {
      canvasCtx.fillStyle = 'rgba(235,235,235,' + (0.3 * particle.life) + ')';
      canvasCtx.beginPath();
      canvasCtx.arc(particle.x, particle.y, 3 + (1 - particle.life) * 7, 0, 7);
      canvasCtx.fill();
    } else if (particle.kind === PARTICLE_KIND.WATER_SPLASH) {
      canvasCtx.fillStyle = 'rgba(130,210,255,' + Math.min(0.85, 0.9 * particle.life) + ')';
      canvasCtx.beginPath();
      canvasCtx.arc(particle.x, particle.y, 2.2 + (0.9 - particle.life) * 4, 0, 7);
      canvasCtx.fill();
    } else if (particle.kind === PARTICLE_KIND.NITRO_FLAME) {
      canvasCtx.fillStyle = 'rgba(65,225,255,' + Math.min(0.95, particle.life * 4.5) + ')';
      canvasCtx.beginPath();
      canvasCtx.arc(particle.x, particle.y, 2.5 + (0.32 - particle.life) * 10, 0, 7);
      canvasCtx.fill();
    } else if (particle.kind === PARTICLE_KIND.DIRT) {
      canvasCtx.fillStyle = 'rgba(160,130,90,' + (0.55 * particle.life) + ')';
      canvasCtx.beginPath();
      canvasCtx.arc(particle.x, particle.y, 3 + (0.9 - particle.life) * 5, 0, 7);
      canvasCtx.fill();
    } else {
      canvasCtx.fillStyle = 'rgba(255,' + (150 + particle.life * 150 | 0) + ',40,' + Math.min(1, particle.life * 2) + ')';
      canvasCtx.fillRect(particle.x, particle.y, 2, 2);
    }
  }
}
