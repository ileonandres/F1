import { snd } from './audio.js';
import { init, step } from './physics.js';
import { draw } from './renderer.js';
import { setupInput } from './input.js';

setupInput();
init();

let t0 = performance.now();
(function loop(t) {
  step(Math.min(0.05, (t - t0) / 1000));
  t0 = t;
  snd.update();
  draw();
  requestAnimationFrame(loop);
})(t0);
