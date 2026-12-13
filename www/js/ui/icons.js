/* ---------------- spell bar and icons ---------------- */
import { ART, artOk } from '../render/art.js';
import { dk, lt, mixc } from '../render/paint.js';

export function drawIcon(c, a) {
  const d = c.getContext('2d'), s = 96; c.width = s; c.height = s; d.scale(s / 40, s / 40);
  d.lineCap = 'round'; d.lineJoin = 'round';
  const col = a.color, col2 = dk(col, 0.6), L = lt(col, 0.6), P = (pts, f) => { d.beginPath(); pts.forEach((p, i) => i ? d.lineTo(p[0], p[1]) : d.moveTo(p[0], p[1])); d.closePath(); f ? d.fill() : d.stroke(); };
  let g = d.createLinearGradient(5, 2, 35, 38); g.addColorStop(0, '#f6d888'); g.addColorStop(0.3, '#a06c2a'); g.addColorStop(0.6, '#e2b65c'); g.addColorStop(1, '#4a2e10');
  d.fillStyle = g; d.beginPath(); d.arc(20, 20, 19.6, 0, 6.283); d.fill();
  d.fillStyle = '#140d07'; d.beginPath(); d.arc(20, 20, 16.9, 0, 6.283); d.fill();
  g = d.createRadialGradient(20, 21, 1, 20, 20, 16.3); g.addColorStop(0, mixc(col, '#000000', 0.35)); g.addColorStop(0.55, mixc(col, '#000000', 0.78)); g.addColorStop(1, '#060508');
  d.fillStyle = g; d.beginPath(); d.arc(20, 20, 16.2, 0, 6.283); d.fill();
  d.fillStyle = '#fbe3a0'; for (let i = 0; i < 4; i++) { const an = i * 1.5708 + 0.7854; d.beginPath(); d.arc(20 + Math.cos(an) * 18.2, 20 + Math.sin(an) * 18.2, 0.9, 0, 6.283); d.fill(); }
  d.save(); d.beginPath(); d.arc(20, 20, 16.2, 0, 6.283); d.clip();
  d.shadowColor = col; d.shadowBlur = 6;
  d.fillStyle = L; d.strokeStyle = L; d.lineWidth = 2.4;
  switch (a.id) {
    case 'none': d.fillStyle = L; for (let i = 0; i < 3; i++) { d.beginPath(); d.arc(13 + i * 7, 20, 2.3, 0, 6.283); d.fill(); } break;
    case 'deafeningblast': P([[20, 6], [27, 17], [26, 25], [20, 32], [13, 26], [12, 18], [16, 21], [16, 13]], 1); d.fillStyle = col2; P([[20, 17], [23.5, 23], [20, 28], [16.5, 24]], 1); break;
    case 'tornado': for (let i = 0; i < 5; i++) { const w = 13 - i * 2.2, y = 10 + i * 5; d.beginPath(); d.ellipse(20 + (i % 2 ? 1.5 : -1.5), y, w, 2.2, 0, 0, 6.283); d.stroke(); } break;
    case 'forgespirit': d.fillRect(14, 8, 12, 9); d.fillRect(10, 18, 20, 13); d.fillRect(6, 18, 4, 10); d.fillRect(30, 18, 4, 10); d.fillStyle = col2; d.fillRect(16, 11, 3, 2.4); d.fillRect(21, 11, 3, 2.4); P([[20, 21], [22.5, 24.5], [20, 28], [17.5, 24.5]], 1); break;
    case 'sunstrike': d.beginPath(); d.arc(20, 20, 6.5, 0, 6.283); d.fill(); for (let i = 0; i < 8; i++) { const an = i * 0.785; d.beginPath(); d.moveTo(20 + Math.cos(an) * 9.5, 20 + Math.sin(an) * 9.5); d.lineTo(20 + Math.cos(an) * 14, 20 + Math.sin(an) * 14); d.stroke(); } break;
    case 'icewall': for (const [x, h] of [[11, 14], [20, 21], [29, 15]]) P([[x - 5, 31], [x - 3, 31 - h * 0.7], [x, 31 - h], [x + 3, 31 - h * 0.65], [x + 5, 31]], 1); break;
    case 'coldsnap': d.lineWidth = 2.8; for (const s of [-1, 1]) { d.beginPath(); d.moveTo(20 + s * 9, 32); d.quadraticCurveTo(20 + s * 12, 18, 20 + s * 2, 9); d.stroke(); } d.beginPath(); d.moveTo(20, 32); d.lineTo(20, 14); d.stroke(); d.beginPath(); d.ellipse(25, 14, 3.4, 1.8, -0.6, 0, 6.283); d.fill(); d.beginPath(); d.ellipse(15, 18, 3.4, 1.8, 0.6, 0, 6.283); d.fill(); break;
    case 'chaosmeteor': d.lineWidth = 2; for (const k of [0, 4, -4]) { d.beginPath(); d.moveTo(31 + k * 0.4, 7 + k); d.lineTo(21 + k * 0.4, 17 + k); d.stroke(); } d.beginPath(); d.arc(15, 24, 7.5, 0, 6.283); d.fill(); d.fillStyle = col2; d.beginPath(); d.arc(13, 26, 2, 0, 6.283); d.arc(17.5, 21.5, 1.4, 0, 6.283); d.fill(); break;
    case 'alacrity': d.beginPath(); d.arc(20, 20, 3.4, 0, 6.283); d.fill(); for (const r of [-0.7, 0.7]) { d.save(); d.translate(20, 20); d.rotate(r); d.beginPath(); d.ellipse(0, 0, 13, 5.2, 0, 0, 6.283); d.stroke(); d.restore(); } break;
    case 'emp': P([[23, 5], [11, 22], [19, 22], [15, 35], [29, 16], [21, 16], [26, 5]], 1); break;
    case 'ghostwalk': d.fillRect(17, 8, 6, 21); d.fillRect(10, 15.5, 20, 6); d.fillStyle = col2; d.fillRect(18.6, 9.6, 2.8, 17.8); d.fillRect(11.6, 17.1, 16.8, 2.8); break;
  }
  if (a.id !== 'none' && artOk('spell_' + a.id)) { d.shadowBlur = 0; d.drawImage(ART['spell_' + a.id], 3.8, 3.8, 32.4, 32.4); }
  d.restore();
  d.strokeStyle = 'rgba(0,0,0,.7)'; d.lineWidth = 1; d.beginPath(); d.arc(20, 20, 16.4, 0, 6.283); d.stroke();
  g = d.createLinearGradient(0, 4, 0, 19); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  d.fillStyle = g; d.beginPath(); d.ellipse(20, 11.5, 11, 6.5, 0, 0, 6.283); d.fill();
}
