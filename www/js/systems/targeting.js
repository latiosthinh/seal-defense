import { G } from '../core/state.js';
import { VH } from '../core/view.js';

export const live = () => G.enemies.filter(e => e.hp > 0 && e.y > -e.r);
export function frontmost() { let b = null; for (const e of G.enemies) if (e.hp > 0 && e.y > 0 && (!b || e.y > b.y)) b = e; return b; }
export function strongest() { let b = null; for (const e of G.enemies) if (e.hp > 0 && e.y > 0 && (!b || e.hp > b.hp)) b = e; return b; }
export function nearestTo(x, y, R) { let b = null, bd = R; for (const e of G.enemies) { if (e.hp <= 0) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } return b; }
export function densest(R) {
  const L = live(); let best = null, bs = -1;
  for (const a of L) {
    let s = 0, sx = 0, sy = 0, n = 0;
    for (const b of L) if (Math.hypot(a.x - b.x, a.y - b.y) < R) { s += 1 + b.max / 150; sx += b.x; sy += b.y; n++; }
    s += (a.y / VH) * 1.5;
    if (s > bs) { bs = s; best = { x: sx / n, y: sy / n }; }
  }
  return best;
}
