/* ---------------- scenery caches: ground, castle, foreground ---------------- */
import { DPR, HZ, S, VH, VW, cvs, roadW, roadX, wallY } from '../core/view.js';
import { PF } from './paint.js';

export let bg = null, castle = null, fg = null, cracks = [];
export function newLayer() { const c = document.createElement('canvas'); c.width = Math.max(1, cvs.width); c.height = Math.max(1, cvs.height); const x = c.getContext('2d'); x.setTransform(S * DPR, 0, 0, S * DPR, 0, 0); return [c, x]; }

export let fires = [];
export function rock(b, x, y, s, R, col) {
  col = col || '#b0a084';
  b.fillStyle = 'rgba(120,90,50,.35)'; b.beginPath(); b.ellipse(x + s * 0.2, y + s * 0.32, s * 1.15, s * 0.36, 0, 0, 6.283); b.fill();
  const n = 7, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * 0.4, r = s * (0.72 + R() * 0.34); pts.push([x + Math.cos(a) * r, y + Math.min(0.3, Math.sin(a)) * r * 0.75]); }
  PF(b, pts, col);
  b.strokeStyle = 'rgba(255,240,210,.25)'; b.lineWidth = 0.8; b.beginPath(); b.moveTo(pts[3][0], pts[3][1]); for (let i = 4; i < 7; i++) b.lineTo(pts[i][0], pts[i][1]); b.stroke();
  if (R() < 0.5) { b.fillStyle = 'rgba(140,130,80,.5)'; b.beginPath(); b.ellipse(x - s * 0.2, y - s * 0.35, s * 0.45, s * 0.14, -0.2, 0, 6.283); b.fill(); }
}
export function deadTree(b, x, y, s, R) {
  b.strokeStyle = '#6a5238'; b.lineCap = 'round';
  const br = (x, y, a, len, w, d) => {
    const x2 = x + Math.sin(a) * len, y2 = y - Math.cos(a) * len;
    b.lineWidth = w; b.beginPath(); b.moveTo(x, y); b.quadraticCurveTo(x + Math.sin(a + 0.25) * len * 0.55, y - Math.cos(a + 0.25) * len * 0.55, x2, y2); b.stroke();
    if (d > 0) { br(x2, y2, a - 0.45 - R() * 0.35, len * 0.7, w * 0.62, d - 1); br(x2, y2, a + 0.35 + R() * 0.35, len * 0.64, w * 0.58, d - 1); }
  };
  br(x, y, (R() - 0.5) * 0.3, s, s * 0.13, 4);
  b.fillStyle = '#6a5238'; b.beginPath(); b.ellipse(x, y, s * 0.16, s * 0.05, 0, 0, 6.283); b.fill();
}
export function skull(b, x, y, s) {
  b.fillStyle = '#e8dcc0'; b.beginPath(); b.arc(x, y, s, 0, 6.283); b.fill(); b.fillRect(x - s * 0.55, y + s * 0.5, s * 1.1, s * 0.6);
  b.fillStyle = '#8a7450'; b.beginPath(); b.arc(x - s * 0.38, y + s * 0.05, s * 0.28, 0, 6.283); b.arc(x + s * 0.38, y + s * 0.05, s * 0.28, 0, 6.283); b.fill();
}
export function stuck(b, x, y, a, len, sword) {
  const x2 = x + Math.sin(a) * len, y2 = y - Math.cos(a) * len;
  b.fillStyle = 'rgba(120,90,50,.35)'; b.beginPath(); b.ellipse(x + len * 0.3, y + 1, len * 0.4, 1.5, 0, 0, 6.283); b.fill();
  b.lineCap = 'round';
  if (sword) {
    b.strokeStyle = '#b0a084'; b.lineWidth = 2.2; b.beginPath(); b.moveTo(x, y); b.lineTo(x2, y2); b.stroke();
    b.strokeStyle = '#6a5238'; b.lineWidth = 1.6; b.beginPath(); b.moveTo(x2 - Math.cos(a) * 4, y2 - Math.sin(a) * 4); b.lineTo(x2 + Math.cos(a) * 4, y2 + Math.sin(a) * 4); b.stroke();
  } else {
    b.strokeStyle = '#6a5238'; b.lineWidth = 1.4; b.beginPath(); b.moveTo(x, y); b.lineTo(x2, y2); b.stroke();
    b.fillStyle = '#c2b08c'; b.beginPath(); b.moveTo(x2 - Math.cos(a) * 1.8, y2 - Math.sin(a) * 1.8); b.lineTo(x2 + Math.sin(a) * 6, y2 - Math.cos(a) * 6); b.lineTo(x2 + Math.cos(a) * 1.8, y2 + Math.sin(a) * 1.8); b.fill();
  }
}
export function buildBg() {
  const [cv, b] = newLayer(); bg = cv; fires = [];
  let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  b.fillStyle = '#e8d4ac'; b.fillRect(0, 0, VW, HZ + 2);
  let g = b.createLinearGradient(0, HZ, 0, VH); g.addColorStop(0, '#c9b086'); g.addColorStop(0.12, '#bfa478'); g.addColorStop(0.5, '#a68c62'); g.addColorStop(1, '#8f7a56');
  b.fillStyle = g; b.fillRect(0, HZ, VW, VH - HZ);
  for (let i = 0; i < 34; i++) { b.globalAlpha = 0.22 + R() * 0.15; b.fillStyle = ['#b09a6c', '#8a7450', '#c2a878', '#9c865c'][i % 4]; b.beginPath(); b.ellipse(R() * VW, HZ + R() * (VH - HZ), 30 + R() * 60, 10 + R() * 20, 0, 0, 6.283); b.fill(); }
  for (let i = 0; i < 1400; i++) { b.globalAlpha = 0.18 + R() * 0.25; b.fillStyle = ['#d8c29a', '#8a7450', '#c2a878', '#e0cba4'][(R() * 4) | 0]; b.beginPath(); b.ellipse(R() * VW, HZ + R() * (VH - HZ), 1 + R() * 3.5, 0.6 + R() * 1.4, 0, 0, 6.283); b.fill(); }
  b.globalAlpha = 1;
  b.beginPath();
  for (let y = HZ - 4; y <= VH + 10; y += 8) b.lineTo(roadX(y) - roadW(y), y);
  for (let y = VH + 10; y >= HZ - 4; y -= 8) b.lineTo(roadX(y) + roadW(y), y);
  b.closePath(); b.fillStyle = '#d8c29a'; b.fill(); b.lineWidth = 7; b.strokeStyle = 'rgba(120,90,50,.4)'; b.stroke();
  b.save(); b.clip();
  const stones = ['#e2d2ae', '#cbb68e', '#d4c09a', '#c2ab80', '#dcc7a0'];
  for (let y = HZ; y < VH + 8;) {
    const h = 2.5 + (y - HZ) / (VH - HZ) * 7.5, x0 = roadX(y) - roadW(y) - 6, x1 = roadX(y) + roadW(y) + 6;
    for (let x = x0 + R() * h; x < x1;) {
      const w = h * (1.3 + R() * 0.9);
      if (R() < 0.9) {
        b.fillStyle = stones[(R() * stones.length) | 0]; b.beginPath(); b.ellipse(x + w / 2, y, w * 0.46, h * 0.44, 0, 0, 6.283); b.fill();
        b.fillStyle = 'rgba(255,240,210,.18)'; b.beginPath(); b.ellipse(x + w * 0.42, y - h * 0.15, w * 0.3, h * 0.16, 0, 0, 6.283); b.fill();
        b.fillStyle = 'rgba(120,90,50,.22)'; b.beginPath(); b.ellipse(x + w * 0.55, y + h * 0.26, w * 0.34, h * 0.12, 0, 0, 6.283); b.fill();
      }
      x += w;
    }
    y += h * 0.92;
  }
  for (let i = 0; i < 5; i++) {
    const y = HZ + 60 + R() * (wallY - HZ - 140), x = roadX(y) + (R() - 0.5) * roadW(y), w = 10 + R() * 14;
    b.fillStyle = '#a8906a'; b.beginPath(); b.ellipse(x, y, w, w * 0.32, 0, 0, 6.283); b.fill();
    b.fillStyle = 'rgba(255,230,190,.3)'; b.beginPath(); b.ellipse(x - w * 0.2, y - w * 0.06, w * 0.5, w * 0.08, 0, 0, 6.283); b.fill();
  }
  b.restore();
  const tuft = (x, y, lean, col) => { b.strokeStyle = col; b.lineWidth = 1.2; b.beginPath(); for (let k = -1; k <= 1; k++) { b.moveTo(x + k * 1.8, y); b.lineTo(x + k * 2.6 + lean, y - 4 - R() * 5); } b.stroke(); };
  const grass = ['#8a8a4e', '#6e6a3c', '#a89a5c', '#5c5632'];
  for (let y = HZ; y < VH; y += 5) for (const s of [-1, 1]) tuft(roadX(y) + s * (roadW(y) + R() * 4), y, s * -2, grass[(R() * 4) | 0]);
  for (let i = 0; i < 320; i++) { const x = R() * VW, y = HZ + R() * (VH - HZ); if (Math.abs(x - roadX(y)) < roadW(y) + 4) continue; tuft(x, y, R() * 2 - 1, grass[(R() * 4) | 0]); }
  for (let i = 0; i < 6; i++) {
    const x = R() * VW, y = HZ + 50 + R() * (wallY - HZ - 120); if (Math.abs(x - roadX(y)) < roadW(y) + 14) continue; const w = 12 + R() * 16;
    b.fillStyle = '#b0a084'; b.beginPath(); b.ellipse(x, y, w, w * 0.3, 0, 0, 6.283); b.fill();
    b.fillStyle = 'rgba(255,230,190,.22)'; b.beginPath(); b.ellipse(x - w * 0.25, y - w * 0.05, w * 0.45, w * 0.07, 0, 0, 6.283); b.fill();
  }
  for (const [kx, ky, s] of [[0.04, 0.12, 30], [0.97, 0.08, 34], [0.07, 0.42, 26], [0.95, 0.5, 28]]) { const y = HZ + (wallY - HZ) * ky; deadTree(b, VW * kx, y, s, R); }
  for (let i = 0; i < 16; i++) {
    const x = R() * VW, y = HZ + 16 + R() * (wallY - HZ - 60); if (Math.abs(x - roadX(y)) < roadW(y) + 10) continue;
    rock(b, x, y, 4 + R() * 7 * (0.4 + (y - HZ) / (wallY - HZ)), R);
  }
  for (let i = 0; i < 12; i++) {
    const x = R() * VW, y = HZ + 30 + R() * (wallY - HZ - 80); if (Math.abs(x - roadX(y)) < roadW(y) + 6) continue;
    if (i % 3 === 0) skull(b, x, y, 1.6 + R()); else stuck(b, x, y, (R() - 0.5) * 0.9, 9 + R() * 8, i % 3 === 1);
  }
  for (const [kx, ky] of [[0.13, 0.3], [0.86, 0.36], [0.2, 0.66]]) {
    const x = VW * kx, y = HZ + (wallY - HZ) * ky; if (y > wallY - 50) continue;
    b.fillStyle = 'rgba(0,0,0,.5)'; b.beginPath(); b.ellipse(x, y + 2, 14, 4.5, 0, 0, 6.283); b.fill();
    for (let k = 0; k < 4; k++) { b.strokeStyle = '#1a120c'; b.lineWidth = 2.4; b.beginPath(); const a = k * 0.8 - 1.2; b.moveTo(x - Math.cos(a) * 9, y + 2 + Math.sin(a) * 2); b.lineTo(x + Math.cos(a) * 9, y + 1 - Math.sin(a) * 2); b.stroke(); }
    b.fillStyle = 'rgba(255,110,40,.55)'; for (let k = 0; k < 9; k++) { b.beginPath(); b.arc(x + (R() - 0.5) * 18, y + 1 + (R() - 0.5) * 5, 0.8, 0, 6.283); b.fill(); }
    fires.push({ x, y, s: 0.8 + R() * 0.4 });
  }
  g = b.createLinearGradient(0, HZ, 0, HZ + 110); g.addColorStop(0, 'rgba(230,180,120,.35)'); g.addColorStop(1, 'rgba(230,180,120,0)');
  b.fillStyle = g; b.fillRect(0, HZ, VW, 110);
  cracks = [];
  for (let i = 0; i < 12; i++) { const x = 44 + R() * 312, pts = [[x, wallY + 2]]; let cx = x, cy = wallY + 2; for (let k = 0; k < 4; k++) { cx += (R() - 0.5) * 14; cy += 6 + R() * 8; pts.push([cx, cy]); } cracks.push(pts); }
}
export function merlon(c, x, y, w, h) {
  PF(c, [[x, y], [x, y - h], [x + w, y - h], [x + w, y]], '#b8a080');
  c.fillStyle = '#d8c29a'; c.fillRect(x, y - h - 2, w, 3); c.fillStyle = 'rgba(120,90,50,.3)'; c.fillRect(x + w - 3, y - h, 3, h);
}
export function tower(c, cx, y) {
  const w = 40, top = y - 50;
  let g = c.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, '#a08a68'); g.addColorStop(0.4, '#c2ab8c'); g.addColorStop(1, '#8a7258');
  c.fillStyle = g; c.fillRect(cx - w / 2, top, w, VH - top + 4);
  c.strokeStyle = 'rgba(120,90,50,.45)'; c.lineWidth = 1;
  for (let yy = top + 8, r = 0; yy < VH; yy += 11, r++) { c.beginPath(); c.moveTo(cx - w / 2, yy); c.lineTo(cx + w / 2, yy); c.stroke(); for (let x = cx - w / 2 + (r % 2) * 7; x < cx + w / 2; x += 14) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x, yy + 11); c.stroke(); } }
  c.fillStyle = '#d8c29a'; c.fillRect(cx - w / 2 - 4, top - 6, w + 8, 7); c.fillStyle = 'rgba(120,90,50,.35)'; c.fillRect(cx - w / 2 - 4, top, w + 8, 2);
  g = c.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, '#7a3a28'); g.addColorStop(0.38, '#b85a38'); g.addColorStop(1, '#6a2e1e');
  c.fillStyle = g; c.beginPath(); c.moveTo(cx - w / 2 - 7, top - 6); c.lineTo(cx, top - 66); c.lineTo(cx + w / 2 + 7, top - 6); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(120,60,30,.45)'; c.lineWidth = 0.8; for (let k = 1; k < 6; k++) { const yy = top - 6 - k * 10, hw = (w / 2 + 7) * (1 - k / 6.3); c.beginPath(); c.moveTo(cx - hw, yy); c.lineTo(cx + hw, yy); c.stroke(); }
  c.strokeStyle = '#c9a24b'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx, top - 66); c.lineTo(cx, top - 86); c.stroke();
  c.fillStyle = '#6a4a2c'; c.fillRect(cx - 2.5, top + 14, 5, 15);
}
export function buildCastle() {
  const [cv, c] = newLayer(); castle = cv;
  let sd = 5; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const y = wallY, H = VH - y + 4;
  c.fillStyle = '#8a7258'; c.fillRect(0, y, VW, H);
  const tones = ['#c2ab8c', '#b8a080', '#cdb694', '#ac9474', '#c6b08e', '#b39a78'];
  for (let r = 0; y + 5 + r * 12 < VH + 12; r++) {
    const yy = y + 5 + r * 12; let x = (r % 2) ? -12 : 0;
    while (x < VW) {
      const w = 20 + R() * 12;
      c.fillStyle = tones[(R() * tones.length) | 0]; c.fillRect(x + 1, yy + 1, w - 2, 10);
      c.fillStyle = 'rgba(255,240,210,.16)'; c.fillRect(x + 1, yy + 1, w - 2, 1.5);
      c.fillStyle = 'rgba(120,90,50,.28)'; c.fillRect(x + 1, yy + 9, w - 2, 2);
      if (R() < 0.18) { c.fillStyle = 'rgba(120,110,60,.7)'; c.beginPath(); c.ellipse(x + R() * w, yy + 2, 4 + R() * 6, 1.6 + R() * 1.4, 0, 0, 6.283); c.fill(); }
      x += w;
    }
  }
  let g = c.createLinearGradient(0, y, 0, VH); g.addColorStop(0, 'rgba(120,90,50,0)'); g.addColorStop(1, 'rgba(120,90,50,.3)'); c.fillStyle = g; c.fillRect(0, y, VW, H);
  const gx = 200, gt = y + 18;
  c.fillStyle = '#c2ab8c'; c.beginPath(); c.moveTo(gx - 31, VH + 4); c.lineTo(gx - 31, gt + 14); c.arc(gx, gt + 14, 31, Math.PI, 0); c.lineTo(gx + 31, VH + 4); c.closePath(); c.fill();
  c.strokeStyle = '#8a7258'; c.lineWidth = 1; for (let k = 0; k <= 8; k++) { const a = Math.PI + k / 8 * Math.PI; c.beginPath(); c.moveTo(gx + Math.cos(a) * 24, gt + 14 + Math.sin(a) * 24); c.lineTo(gx + Math.cos(a) * 31, gt + 14 + Math.sin(a) * 31); c.stroke(); }
  g = c.createLinearGradient(gx - 24, 0, gx + 24, 0); g.addColorStop(0, '#5a3a1c'); g.addColorStop(0.45, '#8a6238'); g.addColorStop(1, '#4e3418');
  c.fillStyle = g; c.beginPath(); c.moveTo(gx - 24, VH + 4); c.lineTo(gx - 24, gt + 15); c.arc(gx, gt + 15, 24, Math.PI, 0); c.lineTo(gx + 24, VH + 4); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(120,90,50,.5)'; c.lineWidth = 1.1; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(gx + k * 9, gt + 2); c.lineTo(gx + k * 9, VH + 4); c.stroke(); }
  c.fillStyle = '#6a4a2c'; for (const by of [gt + 22, gt + 40]) { c.fillRect(gx - 24, by, 48, 4); c.fillStyle = '#c9a24b'; for (let k = -2; k <= 2; k++) { c.beginPath(); c.arc(gx + k * 9, by + 2, 0.9, 0, 6.283); c.fill(); } c.fillStyle = '#6a4a2c'; }
  g = c.createLinearGradient(0, y - 8, 0, y + 6); g.addColorStop(0, '#e2d2ae'); g.addColorStop(1, '#b8a080');
  c.fillStyle = g; c.fillRect(-4, y - 4, VW + 8, 10);
  for (let x = 40; x < 360; x += 32) { if (x > 148 && x < 234) continue; merlon(c, x, y - 2, 20, 15); }
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(200, y + 12, 49, 13, 0, 0, 6.283); c.fill();
  c.fillStyle = '#3e3d44'; c.beginPath(); c.ellipse(200, y + 7, 47, 12, 0, 0, 6.283); c.fill();
  g = c.createLinearGradient(0, y - 10, 0, y + 12); g.addColorStop(0, '#77757d'); g.addColorStop(1, '#4c4b52');
  c.fillStyle = g; c.beginPath(); c.ellipse(200, y + 2, 47, 12, 0, 0, 6.283); c.fill();
  c.strokeStyle = '#2a292f'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(200, y + 2, 40, 9.8, 0, 0, 6.283); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(200, y + 1.5, 44, 11, 0, 3.4, 6.0); c.stroke();
  tower(c, 18, y); tower(c, 382, y);
}
export function buildFg() {
  const [cv, f] = newLayer(); fg = cv;
  let sd = 23; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  let g = f.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, '#e8d4ac'); g.addColorStop(0.55, '#f0dcb4'); g.addColorStop(0.85, '#e8c498'); g.addColorStop(1, '#d8a878');
  f.fillStyle = g; f.fillRect(0, 0, VW, HZ);
  g = f.createRadialGradient(322, 18, 0, 322, 18, 40); g.addColorStop(0, 'rgba(255,240,200,.55)'); g.addColorStop(1, 'rgba(255,240,200,0)'); f.fillStyle = g; f.fillRect(270, 0, 110, 60);
  f.fillStyle = '#fff2c8'; f.beginPath(); f.arc(322, 18, 8.5, 0, 6.283); f.fill();
  f.fillStyle = 'rgba(220,180,120,.35)'; f.beginPath(); f.arc(319, 16, 2, 0, 6.283); f.arc(325, 21, 1.4, 0, 6.283); f.fill();
  f.fillStyle = '#c2a87e';
  f.beginPath(); f.moveTo(0, HZ);
  for (let x = 0; x <= VW; x += 16) f.lineTo(x, HZ - 8 - Math.abs(Math.sin(x * 0.031 + 1) * 10) - R() * 4);
  f.lineTo(VW, HZ); f.closePath(); f.fill();
  f.fillStyle = '#a88a62';
  for (const [x, w, h] of [[52, 10, 26], [64, 22, 16], [88, 9, 30], [100, 14, 12], [262, 8, 18], [272, 18, 10]]) {
    f.fillRect(x, HZ - h, w, h);
    for (let k = 0; k < w; k += 4) if ((k / 4) % 2 === 0) f.fillRect(x + k, HZ - h - 3, 2.5, 3);
  }
  f.fillStyle = 'rgba(200,90,40,.7)'; for (const [x, yy] of [[56, 14], [91, 20], [266, 10], [70, 9]]) f.fillRect(x, HZ - yy, 1.4, 2);
  for (let i = 0; i < 22; i++) {
    const x = R() * VW, yy = R() * HZ * 0.7, s = 10 + R() * 22;
    f.fillStyle = 'rgba(200,150,90,.25)'; f.beginPath(); f.ellipse(x, yy + s * 0.25, s * 1.3, s * 0.3, 0, 0, 6.283); f.fill();
    f.fillStyle = 'rgba(190,150,100,.5)'; f.beginPath(); f.ellipse(x, yy, s * 1.4, s * 0.38, 0, 0, 6.283); f.fill();
  }
  g = f.createLinearGradient(0, HZ - 8, 0, HZ + 26); g.addColorStop(0, 'rgba(230,180,120,.55)'); g.addColorStop(1, 'rgba(230,180,120,0)');
  f.fillStyle = g; f.fillRect(0, HZ - 8, VW, 34);
  g = f.createRadialGradient(VW / 2, VH * 0.55, Math.min(VW, VH) * 0.42, VW / 2, VH * 0.55, Math.max(VW, VH) * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(110,70,30,.32)'); f.fillStyle = g; f.fillRect(0, 0, VW, VH);
}
