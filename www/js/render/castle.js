/* ---------------- live drawing ---------------- */
import { G } from '../core/state.js';
import { HX, VH, VW, ctx, wallY } from '../core/view.js';
import { ORB } from '../data/abilities.js';
import { SEAL } from '../data/seals.js';
import { softArt } from './art.js';
import { additive, circle, dk, glow, glowE, lt, shadowAt } from './paint.js';
import { cracks, fires } from './scenery.js';

export function flame(x, y, s, t, seed) {
  for (const [col, k] of [['#b8361a', 1], ['#ff7a2a', 0.72], ['#ffd27a', 0.42]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 5 * s * k, y);
    for (let i = 0; i <= 4; i++) { const px = x + (-5 + i * 2.5) * s * k, h = (i % 2 ? 7 : 13) * s * k * (1 + Math.sin(t * 13 + i * 2.1 + seed) * 0.22); ctx.quadraticCurveTo(px - 1.2 * s * k, y - h * 0.5, px, y - h); }
    ctx.lineTo(x + 5 * s * k, y); ctx.closePath(); ctx.fill();
  }
}
export function drawFires() {
  const t = G.t;
  for (const [i, f] of fires.entries()) {
    additive(() => { glowE(f.x, f.y - 4, 40 * f.s, 24 * f.s, '#ff6a20', 0.28 + Math.sin(t * 9 + i) * 0.05); });
    ctx.globalAlpha = 1; flame(f.x, f.y + 1, f.s * 0.9, t, i * 3);
  }
}
export function drawCastleLive() {
  const y = wallY, t = G.t;
  for (const cx of [18, 382]) {
    const top = y - 50, py = top - 84, d = cx < 200 ? 1 : -1;
    ctx.fillStyle = '#2e7d46'; ctx.beginPath(); ctx.moveTo(cx, py);
    for (let i = 0; i <= 6; i++) ctx.lineTo(cx + d * i * 3.4, py + Math.sin(t * 4 + i * 0.9) * 1.8 * (i / 6));
    ctx.lineTo(cx + d * 22, py + 14); ctx.lineTo(cx + d * 16, py + 11); ctx.lineTo(cx + d * 18, py + 18);
    for (let i = 5; i >= 0; i--) ctx.lineTo(cx + d * i * 3.4, py + 16 + Math.sin(t * 4 + i * 0.9) * 1.8 * (i / 6));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9a24b'; ctx.fillRect(cx + (d > 0 ? 2 : -18), py + 6, 16, 1.6);
    additive(() => glow(cx, top + 21, 10, '#ff9a40', 0.55 + Math.sin(t * 7 + cx) * 0.12));
  }
  for (const tx of [152, 248]) {
    ctx.fillStyle = '#1e1d22'; ctx.fillRect(tx - 1.4, y - 14, 2.8, 12);
    ctx.fillStyle = '#34333a'; ctx.beginPath(); ctx.moveTo(tx - 6, y - 17); ctx.lineTo(tx + 6, y - 17); ctx.lineTo(tx + 3.5, y - 12); ctx.lineTo(tx - 3.5, y - 12); ctx.closePath(); ctx.fill();
    const fl = 1 + Math.sin(t * 17 + tx) * 0.12 + Math.sin(t * 29 + tx * 2) * 0.08;
    additive(() => { glow(tx, y - 22, 46 * fl, '#ff7a2a', 0.22); glow(tx, y - 22, 12 * fl, '#ffb54a', 0.6); });
    ctx.globalAlpha = 1; flame(tx, y - 16, 0.75, t, tx);
  }
  const k = Math.floor((1 - G.wall / G.wallMax) * cracks.length);
  ctx.lineCap = 'round';
  for (let i = 0; i < k; i++) {
    for (const [w, col] of [[2.6, 'rgba(90,55,30,.8)'], [0.9, 'rgba(255,200,140,.3)']]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); cracks[i].forEach((p, j) => j ? ctx.lineTo(p[0] + (w < 1 ? 1 : 0), p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
  }
  const sg = [[200, y + 10], [194, y + 19], [206, y + 19]];
  sg.forEach(([sx, sy], i) => { const o = !G.spent && SEAL[G.seals[i]]; additive(() => glow(sx, sy, o ? 7 : 4, o ? o.color : '#b48cff', o ? 0.85 : 0.25)); });
  ctx.globalAlpha = 1;
  if (G.wallHit > 0) { ctx.fillStyle = `rgba(200,40,30,${Math.min(0.5, G.wallHit * 1.4)})`; ctx.fillRect(0, y - 18, VW, VH - y + 18); }
  if (G.ward > 0) {
    const a = Math.min(1, G.ward) * (0.55 + 0.2 * Math.sin(t * 8));
    additive(() => {
      ctx.strokeStyle = '#8cf0c0'; ctx.globalAlpha = a; ctx.lineWidth = 2.5;
      ctx.beginPath(); for (let x = 0; x <= VW; x += 10) ctx.lineTo(x, y - 24 + Math.sin(x / 18 + t * 4) * 2.5); ctx.stroke();
      for (let i = 0; i < 8; i++) glowE(25 + i * 50, y - 12, 30, 16, '#5fe0a0', a * 0.25);
    });
  }
  additive(() => glow(HX, y - 10, 70, G.castCol, G.cast > 0 ? 0.35 : 0.1));
  ctx.globalAlpha = 1;
}
export function drawOrb(x, y, r, col, a) {
  additive(() => { glow(x, y, r * 3.4, col, 0.55 * a); glow(x, y, r * 1.2, '#ffffff', 0.35 * a); });
  ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r);
  g.addColorStop(0, lt(col, 0.75)); g.addColorStop(0.55, col); g.addColorStop(1, dk(col, 0.5));
  ctx.fillStyle = g; circle(x, y, r);
  ctx.fillStyle = 'rgba(255,255,255,.85)'; circle(x - r * 0.35, y - r * 0.38, r * 0.25);
  ctx.globalAlpha = 1;
}
export function drawHero() {
  const x = HX, y = wallY - 1, col = G.castCol, cast = G.cast > 0, t = G.t, bob = Math.sin(t * 2.2) * 1;
  ctx.save(); ctx.translate(x, y + 2); ctx.scale(1, 0.34); ctx.rotate(t * 0.5);
  ctx.strokeStyle = cast ? col : '#b48cff'; ctx.globalAlpha = cast ? 0.9 : 0.4; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.283); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 24, 0, 6.283); ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = i * 0.5236; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.lineTo(Math.cos(a + 0.12) * 30, Math.sin(a + 0.12) * 30); ctx.stroke(); }
  ctx.restore(); ctx.globalAlpha = 1;
  shadowAt(x, y + 1, 22, 6, 0.55);
  const img = softArt('hero_cut');
  const h = 158, w = img ? h * img.width / img.height : 100;
  if (img) {
    ctx.save();
    ctx.translate(x, y + bob * 0.6);
    ctx.drawImage(img, -w / 2, -h + 9, w, h);
    ctx.restore();
    additive(() => glow(x, y - h * 0.5, h * 0.72, '#b48cff', 0.13 + Math.sin(t * 2) * 0.05));
  }
  const gx = x + w * 0.3, gy = y - h * 0.92 + bob * 0.6;
  additive(() => { glow(gx, gy, cast ? 34 : 15 + Math.sin(t * 4) * 2, col, cast ? 0.9 : 0.6); glow(gx, gy, 5, '#ffffff', 0.8); });
  ctx.globalAlpha = 1;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(gx, gy - 5); ctx.lineTo(gx + 3.4, gy); ctx.lineTo(gx, gy + 5); ctx.lineTo(gx - 3.4, gy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(gx, gy - 5); ctx.lineTo(gx - 3.4, gy); ctx.lineTo(gx - 0.6, gy - 0.4); ctx.closePath(); ctx.fill();
  if (cast) additive(() => glow(x, y - h * 0.78, 20, col, 0.8));
  const oc = { x: x - 5, y: y + bob - 100 };
  for (let i = 0; i < 3; i++) {
    const a = t * 1.5 + i * 2.094, ox = oc.x + Math.cos(a) * 19, oy = oc.y + Math.sin(a) * 6, front = Math.sin(a) > 0, o = G.orbs[i];
    const pop = G.orbPop[i] > 0 ? 1 + G.orbPop[i] * 2.2 : 1, r = (front ? 5.2 : 4.4) * pop;
    if (o) drawOrb(ox, oy, r, ORB[o].color, front ? 1 : 0.8);
    else { ctx.strokeStyle = 'rgba(180,140,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ox, oy, r * 0.8, 0, 6.283); ctx.stroke(); }
  }
  if (cast) { const k = 1 - G.cast / 0.45; additive(() => { ctx.strokeStyle = col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(gx, gy, 8 + k * 46, 0, 6.283); ctx.stroke(); }); }
}
