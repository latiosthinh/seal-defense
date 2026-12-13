/* ---------------- unit sprites: cut-out art from the design pack ---------------- */
import { G } from '../core/state.js';
import { backOut } from '../core/util.js';
import { ctx } from '../core/view.js';
import { DS, TYPES } from '../data/enemies.js';
import { unitImg } from './art.js';
import { additive, ell, glow, glowE, shadowAt } from './paint.js';


export function drawUnit(img, type, x, y, r, opt) {
  opt = opt || {};
  shadowAt(x, y + r * 0.95, r * (opt.fly ? 0.8 : 1.2) * (opt.scale || 1), r * (opt.fly ? 0.3 : 0.42) * (opt.scale || 1), opt.fly ? 0.35 : 0.55);
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(x, y - (opt.lift || 0));
  if (opt.spin) ctx.rotate(opt.spin);
  if (opt.lean) ctx.rotate(opt.lean);
  const sc = (opt.scale || 1) * (DS[type] || 1.2);
  ctx.translate(0, r * 0.9); ctx.scale(sc, sc); ctx.translate(0, -r * 0.9);
  if (opt.squash) { const k = backOut(1 - opt.squash / 0.18); ctx.scale(1.25 - 0.25 * k, 0.78 + 0.22 * k); }
  const dx = opt.lunge || 0, dy = -(opt.bob || 0);
  const put = () => {
    if (img) {
      const w = r * 3.9, h = w * img.naturalHeight / img.naturalWidth;
      ctx.drawImage(img, -w / 2 + dx, -h * 0.88 + r * 0.5 + dy, w, h);
    } else {
      ctx.fillStyle = (TYPES[type] && TYPES[type].col) || '#8a7a5a';
      ctx.strokeStyle = '#0d0907'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(dx, -r * 0.35 + dy, r * 0.95, r * 1.15, 0, 0, 6.283); ctx.fill(); ctx.stroke();
    }
  };
  put();
  if (opt.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, opt.flash * 9); put(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  ctx.restore();
}



export function drawEnemy(e) {
  const r = e.r, lift = e.fly ? 16 + Math.sin(e.ph * 0.5) * 3 : 0;
  if (e.type === 'boss') additive(() => glowE(e.x, e.y + r * 0.6, r * 2.2, r * 1.1, '#ff3a1a', 0.3 + Math.sin(G.t * 4) * 0.08));
  drawUnit(unitImg(e.type), e.type, e.x, e.y, r, {
    fly: e.fly, lift, spin: e.lift > 0 ? Math.sin(e.ph * 2) * 0.8 : 0,
    squash: e.sq > 0 ? e.sq : 0,
    lean: e.moving ? Math.sin(e.ph) * 0.075 : (e.eng ? 0.1 : 0),
    lunge: e.eng ? r * 0.22 * Math.max(0, 1 - e.atk) : 0,
    bob: e.moving ? Math.abs(Math.sin(e.ph)) * r * 0.12 : 0,
    flash: e.flash
  });
  if (e.slow > 0 || (e.stun > 0 && e.root <= 0)) additive(() => glow(e.x, e.y - lift, r * 1.5, '#7fd6ff', 0.4));
  if (e.burn > 0) additive(() => glow(e.x, e.y - lift - r * 0.3, r * 1.3, '#ff7a2a', 0.35));
  if (e.stun > 0) additive(() => { for (let i = 0; i < 3; i++) { const a = G.t * 5 + i * 2.09; glow(e.x + Math.cos(a) * r * 0.75, e.y - lift - r * 1.25 + Math.sin(a) * 3, 3.5, '#ffe66a', 1); } });
  ctx.globalAlpha = 1;
  if (e.root > 0) {
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + 0.4, bx = e.x + Math.cos(a) * r * 1.15, by = e.y + r * 0.85, mx = e.x + Math.cos(a + 1.1) * r * 1.2, ex = e.x + Math.cos(a + 2.1) * r * 0.55, ey = e.y - r * 0.35;
      for (const [w, col] of [[3.2, '#2a5c8a'], [1.4, '#8fd8ff']]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(mx, e.y + r * 0.2, ex, ey); ctx.stroke(); }
    }
    ctx.fillStyle = '#bfe9ff'; ell(e.x - r * 0.6, e.y + r * 0.1, 3, 1.7); ell(e.x + r * 0.55, e.y - r * 0.2, 3, 1.7);
  }
  if (e.hp < e.max) {
    const boss = e.type === 'boss', w = boss ? 70 : Math.max(20, r * 2), h = boss ? 6 : 3.5, y = e.y - lift - r * (boss ? 2.4 : 1.55) - 6;
    ctx.fillStyle = 'rgba(15,10,8,.75)'; ctx.fillRect(e.x - w / 2 - 1.5, y - 1.5, w + 3, h + 3);
    ctx.fillStyle = boss ? '#ff6a3a' : '#e5484d'; ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.max), h);
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.max), h * 0.4);
  }
}
export function drawDying(d) {
  const k = d.t / d.max, ds = DS[d.type] || 1.2;
  ctx.save(); ctx.globalAlpha = k; ctx.translate(d.x, d.y - d.lift * k + (1 - k) * 5); ctx.rotate((1 - k) * d.dir * 1.1); ctx.scale(ds + (1 - k) * 0.2, ds * (0.45 + 0.55 * k));
  if (d.s && d.s.naturalWidth) {
    const r = (TYPES[d.type] || {}).r || 12, w = r * 3.9, h = w * d.s.naturalHeight / d.s.naturalWidth;
    ctx.drawImage(d.s, -w / 2, -h * 0.88 + r * 0.5, w, h);
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
export function drawGolem(a) {
  const k = a.rise;
  drawUnit(unitImg('golem'), 'golem', a.x, a.y + (1 - k) * 26, 20, {
    scale: k, flash: a.hit, squash: a.swing > 0 ? 0.12 : 0,
    lunge: a.eng && a.atk < 0.35 ? 6 : 0, bob: a.moving ? Math.sin(a.walk * 6) * 2 : 0
  });
  additive(() => glow(a.x, a.y - 6, 22, '#ff9a4a', 0.18 + Math.sin(G.t * 3) * 0.06));
  ctx.globalAlpha = 1;
  const w = 36; ctx.fillStyle = 'rgba(15,10,8,.75)'; ctx.fillRect(a.x - w / 2 - 1, a.y - 44, w + 2, 5);
  ctx.fillStyle = '#d8bd8a'; ctx.fillRect(a.x - w / 2, a.y - 43, w * Math.max(0, a.hp / a.max), 3);
}
