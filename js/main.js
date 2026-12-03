import { soundEngine } from './audio.js';
import { initSession } from './race-flow.js';
import { stepSimulation } from './physics.js';
import { drawFrame } from './renderer.js';
import { setupInput } from './input.js';

setupInput();
initSession();

let lastTimestamp = performance.now();
(function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;

  stepSimulation(dt);
  soundEngine.update();
  drawFrame();

  requestAnimationFrame(gameLoop);
})(lastTimestamp);
