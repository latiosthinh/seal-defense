/* ---------------- hero, bolts, golems, ice walls ---------------- */
import { sfx } from '../audio.js';
import { G } from '../core/state.js';
import { rand } from '../core/util.js';
import { HX, HY } from '../core/view.js';
import { ORBS } from '../data/abilities.js';
import { hurt } from './enemies.js';
import { burst, part } from './fx.js';
import { frontmost } from './targeting.js';

export const orbCount = id => G.orbs.reduce((n, o) => n + (o === id), 0);
export function boltCol() { let b = null, n = 0; for (const o of ORBS) { const k = orbCount(o.id); if (k > n) { n = k; b = o; } } return b ? b.bolt : '#7ff2e2'; }
export function updHero(dt) {
  G.cast = Math.max(0, G.cast - dt); G.ward -= dt; G.wallHit -= dt; G.alacrity = Math.max(0, G.alacrity - dt);
  G.orbPop = G.orbPop.map(v => Math.max(0, v - dt));
  const nq = orbCount('quas');
  if (nq && G.wall > 0 && G.wall < G.wallMax) G.wall = Math.min(G.wallMax, G.wall + 0.5 * nq * dt);
  const haste = 1 + 0.12 * orbCount('wex') + (G.alacrity > 0 ? 0.8 : 0);
  G.autoT -= dt * G.mods.rate * haste;
  if (G.autoT <= 0) {
    const t = frontmost();
    if (t) {
      G.autoT = 0.62;
      const dmg = (10 + G.wave * 1.6) * G.mods.auto * (1 + 0.12 * orbCount('exort')) * (G.alacrity > 0 ? 1.5 : 1);
      for (let i = 0; i < 1 + G.mods.multishot; i++) G.bolts.push({ x: HX + 17 + i * 11, y: HY() - 90, t, dmg, slow: 0.35 * nq, col: boltCol(), life: 2 });
      sfx('pew');
    }
    else G.autoT = 0.1;
  }
  for (const b of G.bolts) {
    b.life -= dt;
    if (b.t.hp > 0) { const dx = b.t.x - b.x, dy = (b.t.y - (b.t.fly ? 14 : 0)) - b.y, d = Math.hypot(dx, dy) || 1; b.vx = dx / d * 560; b.vy = dy / d * 560; if (d < b.t.r + 4) { hurt(b.t, b.dmg); if (b.slow) b.t.slow = Math.max(b.t.slow, b.slow); burst(b.x, b.y, b.col, 5, 80, true); sfx('hit'); b.life = 0; } }
    else if (b.vx === undefined) b.life = 0;
    b.x += (b.vx || 0) * dt; b.y += (b.vy || 0) * dt;
    if (Math.random() < 0.6) part(b.x, b.y, rand(-15, 15), rand(-15, 15), 0.25, b.col, 2.5, 0, true);
  }
  G.bolts = G.bolts.filter(b => b.life > 0 && b.y > -20);
}
