/* Sizing and the frame loop. */
import { G, newGame } from './core/state.js';
import { cvs, fitView, wallY } from './core/view.js';
import { render } from './render/frame.js';
import { buildBg, buildCastle, buildFg } from './render/scenery.js';
import { updFx } from './systems/fx.js';
import { update } from './systems/waves.js';
import { syncUI } from './ui/hud.js';

export function resize() {
  if (!fitView()) return;
  buildBg(); buildCastle(); buildFg();
  if (G) { for (const w of G.walls) w.y = wallY - 120; for (const e of G.enemies) e.y = Math.min(e.y, wallY - e.r); }
}

let last = 0;
export function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  try {
    if (G.started && !G.paused && !G.hold && G.state !== 'over') { let d = dt; if (G.stop > 0) { G.stop -= dt; d = dt * 0.05; } update(d); }
    else if (G.state === 'over' || G.hold) { G.t += dt; updFx(dt); }
    else G.t += dt;
    render(); syncUI();
  } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}

export function startLoop() {
  newGame();
  new ResizeObserver(resize).observe(cvs.parentElement);
  resize();
  last = performance.now();
  requestAnimationFrame(frame);
}
