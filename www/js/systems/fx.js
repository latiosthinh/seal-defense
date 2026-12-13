/* ---------------- helpers ---------------- */
import { G, settings } from '../core/state.js';
import { rand } from '../core/util.js';
import { updAmbient } from '../render/ambient.js';

export function part(x, y, vx, vy, life, col, size, grav, add, grow) {
  if (G.parts.length > 900) G.parts.shift();
  G.parts.push({ x, y, vx, vy, life, max: life, col, size, grav: grav || 0, add: !!add, grow: grow || 0 });
}
export function burst(x, y, col, n, spd, add) {
  for (let i = 0; i < n; i++) { const a = rand(0, 6.283), s = rand(spd * 0.2, spd); part(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.3, 0.8), col, rand(2, 5), 120, add); }
}
export function addText(x, y, txt, col, size) { G.texts.push({ x, y, txt: String(txt), col, size: size || 14, life: 0.9 }); }

export function shake(m) { G.trauma = Math.min(1, G.trauma + m / 18); }
export function hitstop(t) { if (!settings.calm) G.stop = Math.max(G.stop, t); }
export function shakeOff() { const q = settings.calm ? 0 : G.trauma * G.trauma, t = G.t * 37; return [q * 12 * (Math.sin(t) * 0.6 + Math.sin(t * 2.3 + 1) * 0.4), q * 8 * (Math.sin(t * 1.7 + 2) * 0.6 + Math.sin(t * 3.1) * 0.4)]; }

export function banner(txt, sub) { G.banner = { txt, sub: sub || '', t: 2.4 }; }

export function decal(x, y, r, col, life) { if (G.decals.length > 50) G.decals.shift(); G.decals.push({ x, y, r, col, t: life, max: life }); }

/* ---------------- update loop ---------------- */
export function updFx(dt) {
  G.fx = G.fx.filter(f => f.upd(dt));
  for (const p of G.parts) { p.life -= dt; p.size += p.grow * dt; p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98; p.vy *= 0.98; }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const t of G.texts) { t.life -= dt; t.y -= 32 * dt; }
  G.texts = G.texts.filter(t => t.life > 0);
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  G.trauma = Math.max(0, G.trauma - dt * 1.2); G.flash = Math.max(0, G.flash - dt);
  for (const d of G.dying) d.t -= dt; G.dying = G.dying.filter(d => d.t > 0);
  for (const d of G.decals) d.t -= dt; G.decals = G.decals.filter(d => d.t > 0);
  updAmbient(dt);
}
