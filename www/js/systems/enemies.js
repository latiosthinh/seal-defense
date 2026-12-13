/* ---------------- enemies and waves ---------------- */
import { sfx } from '../audio.js';
import { G } from '../core/state.js';
import { clamp, rand } from '../core/util.js';
import { HZ, VW, roadX, wallY } from '../core/view.js';
import { SPLAT, TYPES } from '../data/enemies.js';
import { unitImg } from '../render/art.js';
import { addText, burst, decal, hitstop, part, shake } from './fx.js';
import { gameOver } from './waves.js';

export function spawn(type) {
  const T = TYPES[type], w1 = G.wave - 1, m = 1 + w1 * 0.22 + w1 * w1 * 0.016;
  const hp = Math.round(T.hp * m * (type === 'boss' ? 1 + G.wave * 0.05 : 1));
  G.enemies.push({
    type, x: roadX(HZ) + rand(-26, 26), y: HZ - T.r - 4, hp, max: hp, spd: T.spd * (1 + G.wave * 0.012) * rand(0.82, 1.18),
    dmg: T.dmg * (1 + w1 * 0.09), r: T.r, fly: !!T.fly, score: T.score, col: T.col, lane: rand(-22, 22),
    atk: rand(0.2, 0.8), root: 0, rdps: 0, stun: G.mods.ravage ? 1.5 : 0, slow: 0, burn: 0, bdps: 0, flash: 0, kx: 0, ky: 0,
    ph: rand(0, 6.28), lift: 0, hit: 0, dot: 0, moving: true, eng: false, sq: 0
  });
}

export function hurt(e, d, o) {
  if (e.hp <= 0) return;
  o = o || {};
  e.hp -= d;
  if (o.dot) { e.dot += d; if (e.dot >= 12) { addText(e.x + rand(-6, 6), e.y - e.r - 4, Math.round(e.dot), o.col || '#fff', 12); e.dot = 0; } }
  else { e.flash = 0.1; e.sq = 0.18; addText(e.x + rand(-6, 6), e.y - e.r - 6, Math.round(d), o.col || '#fff', d >= 100 ? 19 : 14); }
  if (e.hp <= 0) kill(e);
}
export function kill(e) {
  G.score += Math.round(e.score * (1 + G.wave * 0.1)); G.kills++;
  burst(e.x, e.y, e.col, e.type === 'boss' ? 70 : 14, e.type === 'boss' ? 260 : 140);
  burst(e.x, e.y, '#2a2018', 6, 80);
  G.dying.push({ type: e.type, s: unitImg(e.type), dying: 1, x: e.x, y: e.y, t: 0.45, max: 0.45, dir: Math.random() < 0.5 ? -1 : 1, lift: e.fly ? 16 : 0, fly: e.fly });
  if (!e.fly) decal(e.x, e.y + e.r * 0.8, e.r * 1.4, SPLAT[e.type], 6);
  if (e.type === 'brute') hitstop(0.05);
  if (e.type === 'boss') { shake(14); hitstop(0.12); G.flash = 0.2; sfx('boom'); addText(e.x, e.y - 40, 'Thunder Lizard slain', '#ffd84a', 20); }
}
export function strike(e, t) {
  e.hit = 0.22;
  if (t === 'wall') {
    G.wall -= e.dmg * (G.ward > 0 ? 0.5 : 1); G.wallHit = 0.2;
    shake(e.type === 'boss' ? 9 : e.type === 'brute' ? 4 : 2);
    burst(e.x, wallY - 4, '#a89a88', 5, 70); sfx('thud');
    if (G.wall <= 0) { G.wall = 0; gameOver(); }
  } else {
    t.hp -= e.dmg; t.hit = 0.15;
    burst(e.x, e.y + e.r, t.kind === 'ice' ? '#cfefff' : '#b8a07a', 4, 60);
  }
}
export function updEnemies(dt) {
  for (const e of G.enemies) {
    if (e.hp <= 0) continue;
    e.ph += dt * (e.fly ? 9 : 5 + e.spd * 0.07); e.flash -= dt; e.hit -= dt; e.sq -= dt;
    if (e.burn > 0) {
      e.burn -= dt; hurt(e, e.bdps * dt, { dot: 1, col: '#ffb35a' }); if (e.hp <= 0) continue;
      if (Math.random() < dt * 12) part(e.x + rand(-e.r, e.r) * 0.6, e.y - rand(0, e.r), rand(-10, 10), rand(-50, -20), 0.5, '#ff9a3a', 3, 0, true);
    }
    if (e.root > 0) { e.root -= dt; if (e.rdps) hurt(e, e.rdps * dt, { dot: 1, col: '#a6e88a' }); if (e.hp <= 0) continue; }
    e.stun -= dt; e.slow -= dt;
    if (e.kx || e.ky) {
      e.x += e.kx * dt; e.y += e.ky * dt; const k = Math.pow(0.004, dt); e.kx *= k; e.ky *= k;
      if (Math.abs(e.kx) + Math.abs(e.ky) < 3) e.kx = e.ky = 0;
      e.x = clamp(e.x, 36, VW - 36); e.y = Math.min(e.y, wallY - e.r);
    }
    if (e.lift > 0) { e.lift -= dt; e.moving = false; continue; }
    const held = e.stun > 0 || (!e.fly && e.root > 0);
    let tgt = null;
    if (!e.fly) {
      for (const w of G.walls) if (w.hp > 0 && e.x > w.x1 - e.r && e.x < w.x2 + e.r && e.y < w.y && e.y + e.r >= w.y - 26) { tgt = w; break; }
      if (!tgt) for (const a of G.allies) if (a.hp > 0 && a.rise >= 1 && Math.hypot(a.x - e.x, a.y - e.y) < a.r + e.r + 4) { tgt = a; break; }
    }
    if (!tgt && e.y + e.r >= wallY - 2) tgt = 'wall';
    e.moving = false; e.eng = !!tgt;
    if (held) continue;
    if (tgt) {
      e.atk -= dt;
      if (e.atk <= 0) { e.atk = e.type === 'boss' ? 1.4 : 1.0; strike(e, tgt); }
    } else {
      const sp = e.spd * (e.slow > 0 ? 0.45 : 1);
      e.y += sp * dt; e.moving = true;
      e.x += (roadX(e.y) + (e.lane || 0) - e.x) * Math.min(1, dt * 1.8);
      if (e.fly) e.x += Math.sin(e.ph * 0.3) * 26 * dt;
      e.x = clamp(e.x, 36, VW - 36);
    }
  }
  G.enemies = G.enemies.filter(e => e.hp > 0);
}
