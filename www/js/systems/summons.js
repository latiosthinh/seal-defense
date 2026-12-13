import { sfx } from '../audio.js';
import { G } from '../core/state.js';
import { clamp, rand } from '../core/util.js';
import { HX, wallY } from '../core/view.js';
import { ringFx } from '../render/effects.js';
import { hurt } from './enemies.js';
import { burst, part, shake } from './fx.js';

export function updAllies(dt) {
  for (const a of G.allies) {
    a.life -= dt; a.hit -= dt; a.swing -= dt; a.rise = Math.min(1, a.rise + dt * 1.8); a.moving = false; a.eng = false;
    if (a.rise < 1) continue;
    let best = null, bd = 1e9;
    for (const e of G.enemies) if (!e.fly && e.hp > 0 && e.lift <= 0) { const d = Math.hypot(e.x - a.x, e.y - a.y); if (d < bd) { bd = d; best = e; } }
    a.atk -= dt;
    if (best) {
      if (bd > a.r + best.r + 8) {
        a.x += (best.x - a.x) / bd * 48 * dt; a.y += (best.y - a.y) / bd * 48 * dt;
        a.y = clamp(a.y, 70, wallY - a.r - 6); a.walk += dt; a.moving = true; a.face = Math.sign(best.x - a.x) || a.face;
      } else {
        a.eng = true;
        if (a.atk > 0) continue;
        a.atk = 0.9; a.swing = 0.3;
        const ix = (a.x + best.x) / 2, iy = (a.y + best.y) / 2;
        for (const e of G.enemies) if (!e.fly && e.hp > 0 && Math.hypot(e.x - ix, e.y - iy) < 46 + e.r) {
          hurt(e, 42 * G.mods.dmg, { col: '#e8d2a2' });
          const d = Math.hypot(e.x - a.x, e.y - a.y) || 1; e.kx += (e.x - a.x) / d * 110; e.ky += (e.y - a.y) / d * 110;
        }
        burst(ix, iy, '#c9b48a', 12, 130); ringFx(ix, iy, 50, '#e8d2a2', 0.3); shake(3); sfx('thud');
      }
    } else {
      const px = HX, py = wallY - 80, d = Math.hypot(px - a.x, py - a.y);
      if (d > 4) { a.x += (px - a.x) / d * 40 * dt; a.y += (py - a.y) / d * 40 * dt; a.walk += dt; a.moving = true; }
    }
  }
  for (const a of G.allies) if (a.hp <= 0 || a.life <= 0) { burst(a.x, a.y, '#8f7d60', 34, 170); burst(a.x, a.y, '#6a8a4a', 10, 120); a.dead = 1; sfx('thud'); }
  G.allies = G.allies.filter(a => !a.dead);
}
export function updWalls(dt) {
  for (const w of G.walls) {
    w.life -= dt; w.hit -= dt; w.rise = Math.min(1, w.rise + dt * 3);
    for (const e of G.enemies) if (!e.fly && e.y < w.y && w.y - e.y < 70 && e.x > w.x1 && e.x < w.x2) e.slow = Math.max(e.slow, 0.3);
    if (w.hp <= 0 || w.life <= 0) {
      for (let i = 0; i < 46; i++) part(rand(w.x1, w.x2), w.y - rand(0, 26), rand(-60, 60), rand(-140, -20), 0.8, i % 2 ? '#cfefff' : '#8fd8ff', rand(2, 4), 320);
      w.dead = 1; sfx('shatter');
    }
  }
  G.walls = G.walls.filter(w => !w.dead);
}
