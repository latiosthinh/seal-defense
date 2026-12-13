import { G, aimPt, settings } from '../core/state.js';
import { DPR, S, VH, VW, ctx, cvs } from '../core/view.js';
import { clouds, motes } from './ambient.js';
import { drawCastleLive, drawFires, drawHero } from './castle.js';
import { drawDecals, drawIce } from './effects.js';
import { additive, blit, circle, glow, glowE, shadowAt } from './paint.js';
import { bg, castle, fg } from './scenery.js';
import { drawDying, drawEnemy, drawGolem } from './units.js';
import { shakeOff } from '../systems/fx.js';

export function render() {
  const [sx, sy] = shakeOff();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#b8a080'; ctx.fillRect(0, 0, cvs.width, cvs.height);
  blit(bg, sx, sy);
  ctx.setTransform(S * DPR, 0, 0, S * DPR, sx * S * DPR, sy * S * DPR);
  drawDecals(); drawFires(); ctx.globalAlpha = 1;
  for (const f of G.fx) f.draw(0); ctx.globalAlpha = 1;
  for (const w of G.walls) drawIce(w);
  const bodies = [...G.enemies.filter(e => !e.fly), ...G.allies, ...G.dying.filter(d => !d.fly)].sort((a, b) => a.y - b.y);
  for (const o of bodies) o.kind === 'golem' ? drawGolem(o) : o.dying ? drawDying(o) : drawEnemy(o);
  for (const d of G.dying) if (d.fly) drawDying(d);
  for (const e of G.enemies) if (e.fly) drawEnemy(e);
  for (const c of clouds) shadowAt(c.x, VH * c.y, 150 * c.s, 80 * c.s, 0.08);
  blit(castle, sx, sy);
  if (aimPt) { const t = G.t; additive(() => { glowE(aimPt.x, aimPt.y, 34, 17, '#e8c46a', 0.35); }); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#e8c46a'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 20; ctx.beginPath(); ctx.ellipse(aimPt.x, aimPt.y, 26, 13, 0, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
  drawCastleLive(); drawHero();
  additive(() => { for (const b of G.bolts) { glow(b.x, b.y, 12, b.col || '#3fd8c6', 0.8); glow(b.x, b.y, 4, '#ffffff', 1); } });
  for (const f of G.fx) f.draw(1);
  ctx.globalAlpha = 1;
  for (const p of G.parts) {
    const a = p.life / p.max;
    if (p.add) { ctx.globalCompositeOperation = 'lighter'; glow(p.x, p.y, p.size * 2.3 * (0.5 + a * 0.5), p.col, a); }
    else { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = p.grow ? a * 0.5 : a; ctx.fillStyle = p.col; circle(p.x, p.y, Math.max(0.5, p.grow ? p.size : p.size * (0.4 + a * 0.6))); }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  blit(fg, 0, 0);
  additive(() => { for (const m of motes) { const a = 0.35 + 0.45 * Math.max(0, Math.sin(m.ph * 2.3)); glow(m.x, m.y, 5, '#ff7a2a', a * 0.5); glow(m.x, m.y, 1.4, '#ffd9a0', a); } });
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const t of G.texts) {
    const pop = t.life > 0.75 ? 1 + (t.life - 0.75) * 3 : 1;
    ctx.globalAlpha = Math.min(1, t.life * 2.2); ctx.font = `900 ${Math.round(t.size * pop)}px Cinzel, serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6.5; ctx.strokeStyle = 'rgba(255,246,224,.9)'; ctx.strokeText(t.txt, t.x, t.y);
    ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(28,16,8,.92)'; ctx.strokeText(t.txt, t.x, t.y);
    ctx.fillStyle = t.col; ctx.fillText(t.txt, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  if (G.banner) {
    const b = G.banner, k = Math.min(1, (2.4 - b.t) * 4), a = Math.min(1, b.t * 1.5);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(VW / 2, VH * 0.36);
    additive(() => glowE(0, -10, 170, 46, '#ffb54a', 0.25 * a));
    ctx.globalAlpha = a; ctx.scale(0.7 + k * 0.3, 0.7 + k * 0.3);
    ctx.font = '900 40px Cinzel, serif'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(15,8,4,.9)'; ctx.strokeText(b.txt, 0, 0);
    const g = ctx.createLinearGradient(0, -40, 0, 4); g.addColorStop(0, '#fff6dc'); g.addColorStop(1, '#e6c25a'); ctx.fillStyle = g; ctx.fillText(b.txt, 0, 0);
    if (b.sub) { ctx.font = '700 17px "Alegreya Sans", sans-serif'; ctx.lineWidth = 4; ctx.strokeText(b.sub, 0, 30); ctx.fillStyle = '#ffb08a'; ctx.fillText(b.sub, 0, 30); }
    ctx.restore();
  }
  if (G.started && G.state === 'break' && !G.hold && G.wave > 0 && G.breakT < 2.6) {
    const s = 'Next wave in ' + Math.ceil(G.breakT);
    ctx.font = '700 16px "Alegreya Sans", sans-serif';
    const m = ctx.measureText ? ctx.measureText(s) : null;
    const w = (m && m.width) || s.length * 8;
    ctx.fillStyle = 'rgba(36,22,10,.78)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(VW / 2 - w / 2 - 10, VH * 0.5 - 15, w + 20, 24, 6); else ctx.rect(VW / 2 - w / 2 - 10, VH * 0.5 - 15, w + 20, 24);
    ctx.fill();
    ctx.fillStyle = '#ffe9b8'; ctx.fillText(s, VW / 2, VH * 0.5 + 2);
  }
  if (G.flash > 0 && !settings.calm) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,248,230,${Math.min(0.6, G.flash * 2)})`; ctx.fillRect(0, 0, cvs.width, cvs.height); }
}
