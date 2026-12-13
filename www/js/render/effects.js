import { G } from '../core/state.js';
import { rand } from '../core/util.js';
import { VH, ctx } from '../core/view.js';
import { E, additive, ell, glow, glowE, shadowAt } from './paint.js';

export function drawDecals() { for (const d of G.decals) glowE(d.x, d.y, d.r, d.r * 0.5, d.col, Math.min(1, d.t / d.max * 2) * 0.75); ctx.globalAlpha = 1; }
export function ringFx(x, y, R, col, dur) {
  const o = { t: dur };
  G.fx.push({ upd(dt) { o.t -= dt; return o.t > 0; }, draw(l) {
    if (!l) return; const k = 1 - o.t / dur;
    additive(() => { ctx.strokeStyle = col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 6 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(x, y, R * k, R * 0.5 * k, 0, 0, 6.283); ctx.stroke(); });
  } });
}


export function drawIce(w) {
  const n = Math.round((w.x2 - w.x1) / 17), fade = Math.min(1, w.life);
  ctx.save(); ctx.globalAlpha = fade;
  shadowAt((w.x1 + w.x2) / 2, w.y + 2, (w.x2 - w.x1) / 2 + 10, 9, 0.4 * fade);
  ctx.globalAlpha = fade;
  for (let i = 0; i < n; i++) {
    const x = w.x1 + i * 17 + 8, h = (20 + ((i * 37) % 14)) * w.rise, lean = ((i * 53) % 7 - 3) * 0.6;
    const g = ctx.createLinearGradient(x - 10, w.y - h, x + 10, w.y); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#bfe9ff'); g.addColorStop(1, '#3f9fd6');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 10, w.y); ctx.lineTo(x - 6 + lean, w.y - h * 0.7); ctx.lineTo(x + lean, w.y - h); ctx.lineTo(x + 7 + lean, w.y - h * 0.65); ctx.lineTo(x + 10, w.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(x - 4 + lean, w.y - h * 0.6); ctx.lineTo(x + lean, w.y - h * 0.94); ctx.lineTo(x + 1.5, w.y - h * 0.45); ctx.fill();
  }
  const dmg = 1 - w.hp / w.max;
  if (dmg > 0.3) { ctx.strokeStyle = 'rgba(30,70,100,.75)'; ctx.lineWidth = 1.2; for (let i = 0; i < dmg * 10; i++) { const x = w.x1 + ((i * 97) % (w.x2 - w.x1)); ctx.beginPath(); ctx.moveTo(x, w.y - 4); ctx.lineTo(x + 5, w.y - 12); ctx.lineTo(x + 2, w.y - 19); ctx.stroke(); } }
  ctx.restore();
  additive(() => {
    glowE((w.x1 + w.x2) / 2, w.y - 6, (w.x2 - w.x1) / 2 + 20, 22, '#9fdcff', 0.22 * fade);
    for (let i = 0; i < 5; i++) { const ph = G.t * 2 + i * 1.7, x = w.x1 + ((i * 71 + Math.floor(ph / 6.283) * 37) % (w.x2 - w.x1)); glow(x, w.y - 22, 6, '#ffffff', Math.max(0, Math.sin(ph)) * fade); }
    if (w.hit > 0) glowE((w.x1 + w.x2) / 2, w.y - 14, (w.x2 - w.x1) / 2, 18, '#ffffff', 0.3);
  });
  ctx.globalAlpha = 1;
}

export function drawTornado(t) {
  const a = Math.min(1, t.life);
  shadowAt(t.x, t.y + 22, 36, 11, 0.45 * a);
  additive(() => glowE(t.x, t.y + 18, 44, 14, '#c8b48c', 0.35 * a));
  for (let i = 0; i < 16; i++) {
    const k = i / 15, y = t.y + 20 - k * 112, w = 7 + k * 50, off = Math.sin(t.ph * 0.8 + i * 0.6) * (5 + k * 12);
    ctx.globalAlpha = a * (0.85 - k * 0.4); ctx.strokeStyle = i % 2 ? '#eef7fa' : '#b4c8cf'; ctx.lineWidth = 5.5 - k * 2.8;
    ctx.beginPath(); ctx.ellipse(t.x + off, y, w, 5 + k * 7, 0, t.ph + i * 0.9, t.ph + i * 0.9 + 4.2); ctx.stroke();
  }
  ctx.fillStyle = '#6b5a44';
  for (let i = 0; i < 10; i++) { const an = t.ph * 0.9 + i * 0.63, h = (i * 13) % 96, rr = 10 + h * 0.45; ctx.globalAlpha = a * (Math.sin(an) > 0 ? 1 : 0.45); ctx.fillRect(t.x + Math.cos(an) * rr - 1.6, t.y + 12 - h + Math.sin(an) * 4 - 1.6, 3.2, 3.2); }
  ctx.globalAlpha = 1;
}

export function drawSun(p, l) {
  if (!l && p.t > 0) {
    const k = 1 - p.t / 1.1;
    additive(() => glowE(p.x, p.y, 48, 24, '#ffd84a', 0.25 + k * 0.4));
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, 0.5); ctx.rotate(G.t * 1.5);
    ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 2.4; ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(0, 0, 40, 0, 6.283); ctx.stroke(); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 33, 0, 6.283); ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = i * 0.5236; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 33, Math.sin(a) * 33); ctx.lineTo(Math.cos(a + 0.15) * 40, Math.sin(a + 0.15) * 40); ctx.stroke(); }
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 40 * k, 0, 6.283); ctx.stroke();
    ctx.restore();
    additive(() => { ctx.globalAlpha = k * 0.4; ctx.fillStyle = '#ffe680'; ctx.fillRect(p.x - 1.5, 0, 3, p.y); });
  }
  if (l && p.beam > 0) {
    const k = p.beam / 0.7, w = 48 * k;
    additive(() => {
      const g = ctx.createLinearGradient(p.x - w, 0, p.x + w, 0);
      g.addColorStop(0, 'rgba(255,190,40,0)'); g.addColorStop(0.3, 'rgba(255,205,60,.6)'); g.addColorStop(0.5, 'rgba(255,252,230,1)'); g.addColorStop(0.7, 'rgba(255,205,60,.6)'); g.addColorStop(1, 'rgba(255,190,40,0)');
      ctx.fillStyle = g; ctx.fillRect(p.x - w, 0, w * 2, p.y);
      glowE(p.x, p.y, 90 * k + 20, 40 * k + 10, '#ffc93a', 0.9); glow(p.x, p.y, 30, '#fffbe0', k);
      for (let i = 0; i < 10; i++) { const a = i * 0.628 + G.t; ctx.strokeStyle = '#ffe680'; ctx.globalAlpha = k * 0.6; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 10); ctx.lineTo(p.x + Math.cos(a) * (60 + 40 * (1 - k)), p.y + Math.sin(a) * (30 + 20 * (1 - k))); ctx.stroke(); }
    });
  }
}

export function drawMeteor(m, l) {
  if (!l) {
    if (!m.done) {
      const k = 1 - Math.max(0, m.t) / m.T;
      shadowAt(m.x, m.y, 20 + k * 52, 8 + k * 24, 0.25 + k * 0.4);
      additive(() => { ctx.strokeStyle = '#ff5b3a'; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(G.t * 20); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(m.x, m.y, 80, 38, 0, 0, 6.283); ctx.stroke(); });
    } else if (m.crater > 0) {
      const a = Math.min(1, m.crater);
      ctx.globalAlpha = a; ctx.fillStyle = '#3a2a1c'; ell(m.x, m.y, 56, 26); ctx.fillStyle = '#21160d'; ell(m.x, m.y + 2, 40, 17);
      ctx.fillStyle = '#6a5a48'; for (let i = 0; i < 9; i++) { const an = i * 0.7; ctx.fillRect(m.x + Math.cos(an) * 58 - 2, m.y + Math.sin(an) * 27 - 2, 4, 3); }
      additive(() => { glowE(m.x, m.y, 52, 24, '#ff6a20', a * (0.5 + 0.15 * Math.sin(G.t * 9))); glowE(m.x, m.y + 2, 24, 10, '#ffd75a', a * 0.5); });
      ctx.globalAlpha = 1;
    }
  } else if (!m.done) {
    const k = 1 - Math.max(0, m.t) / m.T, x = m.x + 170 * (1 - k), y = m.y - VH * 0.85 * (1 - k), r = 12 + k * 8;
    additive(() => { for (let i = 1; i <= 5; i++) glow(x + i * 14, y - i * VH * 0.07, r * (2.6 - i * 0.35), '#ff6a20', 0.5 - i * 0.07); glow(x, y, r * 3.2, '#ff7a2a', 0.9); glow(x, y, r * 1.6, '#fff2b0', 0.9); });
    ctx.globalAlpha = 1;
    E(ctx, x, y, r, r, '#5a3d2c'); ctx.fillStyle = '#3a2618'; ell(x + r * 0.3, y + r * 0.2, r * 0.25, r * 0.2); ell(x - r * 0.35, y + r * 0.35, r * 0.18, r * 0.14);
    additive(() => glowE(x - r * 0.3, y + r * 0.4, r * 0.8, r * 0.5, '#ff8a2a', 0.8));
  }
  ctx.globalAlpha = 1;
}

export function drawRoot(z) {
  const k = Math.min(1, (z.max - z.life) * 3), fade = Math.min(1, z.life);
  ctx.save(); ctx.globalAlpha = fade * 0.6;
  ctx.fillStyle = '#1c3a52'; ell(z.x, z.y, z.R * k, z.R * 0.5 * k);
  ctx.globalAlpha = fade; ctx.lineCap = 'round';
  for (const v of z.vines) {
    const sx = z.x + Math.cos(v.a) * z.R * k, sy = z.y + Math.sin(v.a) * z.R * 0.5 * k, ex = z.x + Math.cos(v.a) * z.R * v.d * k * 0.6, ey = z.y + Math.sin(v.a) * z.R * 0.5 * v.d * k * 0.6;
    const mx = (sx + ex) / 2 + v.w * 16, my = (sy + ey) / 2 - 14 * v.s;
    for (const [w, col] of [[4.2, '#2a5c8a'], [1.8, '#8fd8ff']]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, ex, ey - 4); ctx.stroke(); }
    ctx.fillStyle = '#e8f7ff'; ctx.beginPath(); ctx.moveTo(mx, my + 3); ctx.lineTo(mx + 3, my - 2); ctx.lineTo(mx - 1, my + 1); ctx.fill();
    ctx.fillStyle = '#bfe9ff'; ctx.beginPath(); ctx.ellipse(ex + v.w * 4, ey - 7, 3.4, 1.9, v.w, 0, 6.283); ctx.fill();
  }
  ctx.restore();
  additive(() => glowE(z.x, z.y, z.R * k, z.R * 0.5 * k, '#7fb6e8', 0.22 * fade));
  ctx.globalAlpha = 1;
}

export function drawBolt(L) {
  const path = [];
  for (let i = 0; i < L.pts.length - 1; i++) {
    const a = L.pts[i], b = L.pts[i + 1], n = 7;
    for (let j = 0; j < n; j++) { const k = j / n; path.push([a.x + (b.x - a.x) * k + (j ? rand(-10, 10) : 0), a.y + (b.y - a.y) * k + (j ? rand(-10, 10) : 0)]); }
  }
  const last = L.pts[L.pts.length - 1]; path.push([last.x, last.y]);
  additive(() => {
    const al = Math.min(1, L.life / 0.25); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [w, c] of [[11, '#5a3aa8'], [5, '#b99bff'], [1.8, '#ffffff']]) {
      ctx.globalAlpha = al * (w > 10 ? 0.5 : 1); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); path.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    }
    ctx.strokeStyle = '#d9c9ff'; ctx.lineWidth = 1.2; ctx.globalAlpha = al * 0.8;
    for (let i = 2; i < path.length; i += 3) { const p = path[i]; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + rand(-18, 18), p[1] + rand(-18, 18)); ctx.stroke(); }
    for (const p of L.pts.slice(1)) glow(p.x, p.y, 22, '#b99bff', al * 0.8);
  });
  ctx.globalAlpha = 1;
}
