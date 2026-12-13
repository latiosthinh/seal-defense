/* ---------------- art: colours, glows, cached sprites ---------------- */
import { DPR, S, ctx } from '../core/view.js';

export function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }
export function ell(x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.283); ctx.fill(); }
export const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export function mixc(h, o, t) { const a = rgb(h), b = rgb(o); return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')'; }
export const lt = (h, t) => mixc(h, '#ffffff', t), dk = (h, t) => mixc(h, '#000000', t);
export const HEX = /^#[0-9a-f]{6}$/i;
export const GC = new Map();
export function glowTex(col) {
  let c = GC.get(col); if (c) return c;
  const key = col;
  if (!HEX.test(col)) { console.error('glow colour must be #rrggbb: ' + col); col = '#ffffff'; }
  c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), v = rgb(col).join(','), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${v},1)`); gr.addColorStop(0.2, `rgba(${v},.8)`); gr.addColorStop(0.5, `rgba(${v},.26)`); gr.addColorStop(1, `rgba(${v},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); GC.set(key, c); return c;
}
export function glow(x, y, r, col, a) { if (!(a > 0) || !(r > 0)) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glowTex(col), x - r, y - r, r * 2, r * 2); }
export function glowE(x, y, rx, ry, col, a) { if (!(a > 0) || !(rx > 0) || !(ry > 0)) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glowTex(col), x - rx, y - ry, rx * 2, ry * 2); }
export function additive(f) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; f(); ctx.restore(); }
export function shadowAt(x, y, rx, ry, a) { glowE(x, y, rx, ry, '#000000', a); ctx.globalAlpha = 1; }
export function blit(c, sx, sy) { if (!c) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(c, sx * S * DPR, sy * S * DPR); ctx.restore(); }

/* shaded shapes, used when sprites and scenery are drawn into their caches */
export function E(c, x, y, rx, ry, col, rot) {
  const g = c.createRadialGradient(x - rx * 0.35, y - ry * 0.4, 0, x, y, Math.max(rx, ry) * 1.1);
  g.addColorStop(0, lt(col, 0.35)); g.addColorStop(0.55, col); g.addColorStop(1, dk(col, 0.45));
  c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 6.283); c.fill();
}
export function G2(c, col, x0, y0, x1, y1, k) {
  k = k == null ? 1 : k; const g = c.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, lt(col, 0.24 * k)); g.addColorStop(0.45, col); g.addColorStop(1, dk(col, 0.58 * k)); c.fillStyle = g; c.fill();
}
export function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
export function PF(c, pts, col, k) {
  poly(c, pts); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  G2(c, col, x0, y0, x1, y1 + 0.001, k);
}
