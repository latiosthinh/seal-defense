/* ---------------- spells ---------------- */
import { sfx } from '../audio.js';
import { emit } from '../core/events.js';
import { G, settings } from '../core/state.js';
import { clamp, rand } from '../core/util.js';
import { HX, HY, VH, VW, ctx, wallY } from '../core/view.js';
import { AMAP } from '../data/abilities.js';
import { softArt } from '../render/art.js';
import { drawBolt, drawMeteor, drawRoot, drawSun, drawTornado, ringFx } from '../render/effects.js';
import { hurt } from './enemies.js';
import { addText, burst, decal, hitstop, part, shake } from './fx.js';
import { densest, frontmost, nearestTo, strongest } from './targeting.js';

export const SPELL = {
  coldsnap(t) {
    const c = t || densest(110); if (!c) return false;
    const z = { x: c.x, y: c.y, R: 115, life: 4, max: 4, got: new Set(), vines: Array.from({ length: 16 }, () => ({ a: rand(0, 6.283), d: rand(0.25, 1), s: rand(0.7, 1.2), w: rand(-1, 1) })) };
    G.fx.push({ upd(dt) {
      z.life -= dt;
      for (const e of G.enemies) if (!e.fly && e.hp > 0 && !z.got.has(e) && Math.hypot(e.x - z.x, e.y - z.y) < z.R + e.r * 0.5) {
        z.got.add(e); e.root = Math.max(e.root, Math.min(4, z.life + 0.5)); e.rdps = 7 * G.mods.dmg;
      }
      return z.life > 0;
    }, draw(l) { if (!l) drawRoot(z); } });
    sfx('ice'); return true;
  },
  tornado(t) {
    const c = t || densest(80); if (!c) return false;
    const tor = { x: c.x, y: HY() - 40, vy: -95, life: 5, r: 46, ph: 0 };
    G.fx.push({ upd(dt) {
      tor.life -= dt; tor.ph += dt * 12; tor.y += tor.vy * dt;
      const n = nearestTo(tor.x, tor.y, 150); if (n) tor.x += clamp(n.x - tor.x, -70, 70) * dt;
      for (const e of G.enemies) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - tor.x, e.y - tor.y) < tor.r + e.r) {
          if (e.type === 'boss') { e.slow = Math.max(e.slow, 0.4); hurt(e, 30 * G.mods.dmg * dt, { dot: 1 }); continue; }
          e.lift = 0.15; e.x += (tor.x + Math.sin(tor.ph + e.ph) * 16 - e.x) * Math.min(1, dt * 6);
          e.y = Math.max(-30, e.y + tor.vy * dt + (tor.y - e.y) * Math.min(1, dt * 3));
          hurt(e, 22 * G.mods.dmg * dt, { dot: 1, col: '#e4f6fa' });
        }
      }
      if (Math.random() < 0.8) part(tor.x + rand(-24, 24), tor.y + rand(-10, 20), rand(-50, 50), rand(-70, -10), 0.6, '#e1eef2', rand(2, 4));
      return tor.life > 0 && tor.y > -90;
    }, draw(l) { if (l) drawTornado(tor); } });
    sfx('whoosh'); return true;
  },
  forgespirit() {
    const hp = 420 * G.mods.spirit;
    G.allies.push({ kind: 'golem', x: HX + rand(-30, 30), y: wallY - 70, r: 20, hp, max: hp, life: 22 * G.mods.spirit, atk: 0.4, rise: 0, hit: 0, swing: 0, walk: 0, face: 1 });
    burst(HX, wallY - 70, '#ff8a3a', 34, 150); shake(6); sfx('golem'); return true;
  },
  sunstrike(t) {
    const e = t ? null : strongest(); if (!t && !e) return false;
    const lead = e && !(e.stun > 0 || e.root > 0) ? e.spd * 1.1 : 0;
    const p = t ? { x: t.x, y: t.y } : { x: e.x, y: Math.min(e.y + lead, wallY - 14) };
    p.t = 1.1; p.beam = 0;
    G.fx.push({ upd(dt) {
      if (p.t > 0) {
        p.t -= dt;
        if (p.t <= 0) {
          p.beam = 0.7;
          for (const m of G.enemies) if (Math.hypot(m.x - p.x, m.y - p.y) < 40 + m.r) { hurt(m, 260 * G.mods.dmg, { col: '#ffe27a' }); m.burn = 2; m.bdps = 12; }
          shake(7); hitstop(0.06); burst(p.x, p.y, '#ffe27a', 44, 230, true); decal(p.x, p.y, 46, '#1a0f08', 8); ringFx(p.x, p.y, 90, '#ffd84a', 0.45); sfx('beam');
        }
        return true;
      }
      p.beam -= dt; return p.beam > 0;
    }, draw(l) { drawSun(p, l); } });
    sfx('charge'); return true;
  },
  icewall() {
    const y = wallY - 120;
    G.walls.push({ kind: 'ice', x1: 46, x2: 354, y, hp: 380, max: 380, life: 12, rise: 0, hit: 0 });
    for (const e of G.enemies) if (!e.fly && Math.abs(e.y - y) < e.r + 16) { e.stun = Math.max(e.stun, 2); e.slow = 3; hurt(e, 30 * G.mods.dmg, { col: '#bfeaff' }); }
    for (let i = 0; i < 60; i++) part(rand(46, 354), y - rand(0, 10), rand(-30, 30), rand(-150, -40), 0.7, '#dff6ff', rand(2, 4), 320);
    shake(3); sfx('ice'); return true;
  },
  alacrity() {
    G.alacrity = 9;
    addText(HX, wallY - 50, 'Alacrity', '#e8aaff', 20);
    burst(HX, wallY - 70, '#d17af0', 34, 170, true); ringFx(HX, wallY - 60, 120, '#e8aaff', 0.5);
    shake(2); sfx('charge'); return true;
  },
  chaosmeteor(t) {
    const c = t || densest(75); if (!c) return false;
    const m = { x: c.x, y: c.y, t: 1.0, T: 1.0, done: false, crater: 0 };
    G.fx.push({ upd(dt) {
      if (!m.done) {
        m.t -= dt; const k = 1 - Math.max(0, m.t) / m.T;
        const mx = m.x + 170 * (1 - k), my = m.y - VH * 0.85 * (1 - k);
        part(mx + rand(-7, 7), my + rand(-7, 7), rand(-25, 25), rand(-40, 0), 0.5, Math.random() < 0.5 ? '#ff7a2a' : '#ffcf5a', rand(4, 10), 0, true);
        if (m.t <= 0) {
          m.done = true; m.crater = 3; const D = G.mods.dmg;
          for (const e of G.enemies) {
            const d = Math.hypot(e.x - m.x, e.y - m.y);
            if (d < 80 + e.r) { hurt(e, 190 * D, { col: '#ff9a5a' }); e.stun = Math.max(e.stun, 1.1); const q = d || 1; e.kx += (e.x - m.x) / q * 170; e.ky += (e.y - m.y) / q * 170; }
          }
          shake(13); hitstop(0.12); G.flash = settings.calm ? 0.06 : 0.22; burst(m.x, m.y, '#ff7a2a', 80, 330, true); burst(m.x, m.y, '#5a4a3a', 34, 220); decal(m.x, m.y, 74, '#140a05', 10); ringFx(m.x, m.y, 150, '#ffb06a', 0.5);
          for (let i = 0; i < 16; i++) part(m.x + rand(-40, 40), m.y + rand(-16, 10), rand(-20, 20), rand(-50, -15), rand(1, 1.8), i % 2 ? '#4a3a2e' : '#6a5a4a', rand(5, 9), 0, false, 14);
          sfx('boom');
        }
        return true;
      }
      m.crater -= dt;
      for (const e of G.enemies) if (Math.hypot(e.x - m.x, e.y - m.y) < 54) hurt(e, 18 * G.mods.dmg * dt, { dot: 1, col: '#ff9a5a' });
      if (Math.random() < 0.3) part(m.x + rand(-30, 30), m.y + rand(-14, 14), 0, rand(-30, -10), 0.8, '#ff8a3a', 2.5, 0, true);
      return m.crater > 0;
    }, draw(l) { drawMeteor(m, l); } });
    sfx('fall'); return true;
  },
  deafeningblast(t) {
    const e = t || frontmost(); if (!e) return false;
    const hx = HX + 13, hy = HY() - 52, ang = Math.atan2(e.y - hy, e.x - hx), R = 260, half = 0.42, D = G.mods.dmg;
    for (const m of G.enemies) {
      const dx = m.x - hx, dy = m.y - hy, d = Math.hypot(dx, dy); if (d > R + m.r) continue;
      let da = Math.atan2(dy, dx) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) < half + m.r / Math.max(d, 1)) {
        hurt(m, 55 * D, { col: '#ffc98a' }); m.burn = 2; m.bdps = 8 * D; m.stun = Math.max(m.stun, 0.8);
        m.kx += Math.cos(ang) * 220; m.ky += Math.sin(ang) * 220;
      }
    }
    for (let i = 0; i < 110; i++) { const a = ang + rand(-half, half), s = rand(160, 460); part(hx, hy, Math.cos(a) * s, Math.sin(a) * s, rand(0.35, 0.7), i % 3 ? '#ff8a2a' : '#ffd75a', rand(3, 8), 0, true); }
    const c = { life: 0.35 };
    G.fx.push({ upd(dt) { c.life -= dt; return c.life > 0; }, draw(l) {
      if (!l) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = c.life / 0.35 * 0.55;
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, R); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.4, '#ff8a2a'); g.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.arc(hx, hy, R, ang - half, ang + half); ctx.closePath(); ctx.fill(); ctx.restore();
    } });
    shake(4); sfx('fire'); return true;
  },
  emp(t) {
    let cur = t ? nearestTo(t.x, t.y, 220) : frontmost(); if (!cur) return false;
    const pts = [{ x: HX + 13, y: HY() - 54 }], hit = new Set(); let dmg = 80 * G.mods.dmg;
    for (let i = 0; i < 7 && cur; i++) {
      hit.add(cur); const p = { x: cur.x, y: cur.y - (cur.fly ? 14 : 0) }; pts.push(p);
      cur.stun = Math.max(cur.stun, 0.35); hurt(cur, dmg, { col: '#d9c2ff' }); if (!cur.fly) decal(p.x, p.y + cur.r * 0.7, 16, '#1a1030', 4); burst(p.x, p.y, '#c9a8ff', 8, 120, true); dmg *= 0.85;
      let nx = null, nd = 150;
      for (const e of G.enemies) if (e.hp > 0 && !hit.has(e)) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < nd) { nd = d; nx = e; } }
      cur = nx;
    }
    const L = { pts, life: 0.4 };
    G.fx.push({ upd(dt) { L.life -= dt; return L.life > 0; }, draw(l) { if (l) drawBolt(L); } });
    G.flash = Math.max(G.flash, settings.calm ? 0.02 : 0.08); sfx('zap'); return true;
  },
  ghostwalk() {
    const h = Math.round(G.wallMax * 0.25); G.wall = Math.min(G.wallMax, G.wall + h); G.ward = 5;
    addText(HX, wallY - 50, 'Ancient +' + h, '#a8e8d8', 20);
    for (let i = 0; i < 60; i++) part(rand(8, VW - 8), wallY + rand(-6, 40), rand(-10, 10), rand(-100, -30), 1, '#bfe8e8', rand(2, 4), 0, true);
    sfx('chime'); return true;
  }
};

export function procSonic(n) {
  const e = frontmost(); if (!e) return;
  for (const m of G.enemies) if (m.hp > 0 && Math.abs(m.x - e.x) < 130 && Math.abs(m.y - e.y) < 90) {
    hurt(m, 40 * n * G.mods.dmg, { col: '#ff8a7a' }); m.ky += 90 * n;
  }
  burst(e.x, e.y, '#ff5a4a', 22, 220, true); ringFx(e.x, e.y, 130, '#ff6a5a', 0.35); sfx('fire');
}
export function spellSplash(id) {
  const img = softArt('act_' + id);
  if (!img) return;
  const w = 300, h = w * img.height / img.width;
  const s = { t: 0, max: 0.8 };
  G.fx.push({
    upd(dt) { s.t += dt; return s.t < s.max; },
    draw(l) {
      if (!l) return;
      const k = s.t / s.max;
      ctx.save();
      ctx.globalAlpha = Math.sin(Math.min(1, k * 1.5) * Math.PI) * 0.45;
      ctx.translate(VW / 2, VH * 0.2 - k * 14);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  });
}
export function castAbility(id, opts) {
  opts = opts || {};
  const a = AMAP[id]; if (!a) return { ok: false, reason: 'unknown' };
  if (!G || !G.started || G.state === 'over' || G.paused || G.hold) return { ok: false, reason: 'not-playing' };
  if (G.cds[id] > 0) { emit('fx', { el: 'skill', id, cls: 'no' }); sfx('no'); return { ok: false, reason: 'cooldown' }; }
  if (!SPELL[id](opts.target || null)) { emit('toast', 'No target yet'); emit('fx', { el: 'skill', id, cls: 'no' }); return { ok: false, reason: 'no-target' }; }
  G.cds[id] = a.cd * G.mods.cd; G.cast = 0.45; G.castCol = a.color; emit('fx', { el: 'skill', id, cls: 'cast' });
  spellSplash(id);
  if (G.mods.sonic > 0) procSonic(G.mods.sonic);
  return { ok: true };
}
