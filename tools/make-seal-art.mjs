// Draws the seal guide pictures into www/assets/seals/<seal>.svg from the same
// made-up hands the tests use, so each picture shows exactly the shape the
// recognizer looks for. The pictures are original line art, drawn here.
//   node tools/make-seal-art.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { sealHands } from './seal-hands.mjs';
import { fingersUp } from '../www/seal-core.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'www/assets/seals');
fs.mkdirSync(out, { recursive: true });

const SKIN = [['#f4d5ae', '#d9ad7c'], ['#e9c08f', '#c99662']];   // light, shade for hand A and B
const LINE = '#3a2416';
const CHAINS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const WIDTH = [0.25, 0.23, 0.24, 0.23, 0.2];            // finger thickness in palm lengths, thumb first
const f = n => +n.toFixed(2);
const pts = (lm, ids) => ids.map(i => `${f(lm[i].x)},${f(lm[i].y)}`).join(' ');

function hand(lm, k) {
  const size = Math.hypot(lm[9].x - lm[0].x, lm[9].y - lm[0].y), ol = size * 0.045;
  const up = fingersUp(lm), [skin, shade] = SKIN[k];
  const d9 = i => Math.hypot(lm[i].x - lm[9].x, lm[i].y - lm[9].y), thumbIn = d9(4) < d9(2) * 0.8;
  const palm = [0, 1, 2, 5, 9, 13, 17];
  const line = (ids, w, col) => `<polyline points="${pts(lm, ids)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const poly = (ids, w, col) => `<polygon points="${pts(lm, ids)}" fill="${col}" stroke="${col}" stroke-width="${f(w)}" stroke-linejoin="round"/>`;
  // silhouette: palm, straight fingers, spread thumb (outline first, then skin)
  const base = [[palm, 'p', size * 0.34]];
  CHAINS.forEach((c, i) => {
    if (i === 0 ? !thumbIn : up[i - 1]) base.push([c, 'l', size * WIDTH[i]]);
  });
  // folded fingers and a tucked thumb sit on top with their own outline
  const folded = [];
  CHAINS.forEach((c, i) => { if (i > 0 && !up[i - 1]) folded.push([c, size * WIDTH[i] * 1.12]); });
  if (thumbIn) folded.push([CHAINS[0].slice(1), size * WIDTH[0] * 1.05]);
  let s = '<g>';
  for (const [ids, kind, w] of base) s += kind === 'p' ? poly(ids, w + 2 * ol, LINE) : line(ids, w + 2 * ol, LINE);
  for (const [ids, kind, w] of base) s += kind === 'p' ? poly(ids, w, skin) : line(ids, w, skin);
  // a soft shade across the palm and knuckle creases on straight fingers
  s += `<polyline points="${pts(lm, [5, 9, 13, 17])}" fill="none" stroke="${shade}" stroke-width="${f(size * 0.05)}" stroke-linecap="round" opacity=".7"/>`;
  CHAINS.slice(1).forEach((c, i) => {
    if (!up[i]) return;
    for (const j of [c[1], c[2]]) {
      const a = lm[j], b = lm[j + 1], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, hw = size * WIDTH[i + 1] * 0.28;
      s += `<line x1="${f(a.x - nx * hw)}" y1="${f(a.y - ny * hw)}" x2="${f(a.x + nx * hw)}" y2="${f(a.y + ny * hw)}" stroke="${shade}" stroke-width="${f(size * 0.035)}" stroke-linecap="round"/>`;
    }
  });
  for (const [ids, w] of folded) s += line(ids, w + 2 * ol, LINE) + line(ids, w, skin) + line(ids.slice(-2), w * 0.55, shade);
  return s + '</g>';
}

function svg(seal) {
  const hands = sealHands(seal, { size: 100, at: [0, 0] });
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const h of hands) for (const p of h) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const pad = 32, w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2, side = Math.max(w, h);
  const vx = (x0 + x1) / 2 - side / 2, vy = (y0 + y1) / 2 - side / 2;
  // the hand further from the viewer is drawn first: B, then A
  const body = hands.map((lm, k) => hand(lm, k)).reverse().join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(vx)} ${f(vy)} ${f(side)} ${f(side)}" role="img" aria-label="${seal} seal">${body}</svg>\n`;
}

for (const seal of ['snake', 'bird', 'ram', 'dog', 'ox', 'tiger', 'release']) {
  fs.writeFileSync(path.join(out, seal + '.svg'), svg(seal));
  console.log('assets/seals/' + seal + '.svg');
}
