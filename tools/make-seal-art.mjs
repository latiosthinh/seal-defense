// Draws the seal guide pictures into www/assets/seals/<seal>.svg: original
// line art for the twelve traditional seals and the clap that clears, as the
// camera sees you make them. Each picture is built from simple parts (palms,
// straight fingers, curled fingers, thumbs), drawn back to front.
//   node tools/make-seal-art.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'www/assets/seals');
fs.mkdirSync(out, { recursive: true });

const TONE = { a: ['#f4d5ae', '#d9ad7c'], b: ['#e2b483', '#bf8a57'] };   // skin, shade: front hand a, back hand b
const LINE = '#3a2416', OL = 2.6;
const f = n => +n.toFixed(1);
const P = pts => pts.map(([x, y]) => f(x) + ',' + f(y)).join(' ');

/* A transform for one hand: origin, rotation in degrees (0 = fingers up,
   90 = fingers to the right), and a mirror for the other hand. */
function frame(o, ang = 0, flip = false, s = 1) {
  const r = ang * Math.PI / 180, c = Math.cos(r), n = Math.sin(r);
  return ([x, y]) => { x *= s * (flip ? -1 : 1); y *= s; return [o[0] + x * c - y * n, o[1] + x * n + y * c]; };
}

/* parts: { k: 'palm', pts } a rounded filled shape, { k: 'line', pts, w } a
   finger or thumb, { k: 'crease', pts } a fine shade line. tone a or b. */
const palm = (T, pts, tone) => ({ k: 'palm', pts: pts.map(T), tone });
const line = (T, pts, w, tone, nail) => ({ k: 'line', pts: pts.map(T), w, tone, nail });
const crease = (T, pts, tone) => ({ k: 'crease', pts: pts.map(T), tone });

const BASE = [[-21, -34], [-7, -37], [7, -36], [20, -31]];   // finger roots: index, middle, ring, pinky
const LEN = [40, 46, 42, 32];
const W = 13;
const PALM = [[-25, 14], [-29, -10], [-27, -32], [-16, -40], [0, -42], [16, -40], [26, -32], [28, -6], [25, 14], [0, 20]];

/** An open hand. up: which of index..pinky are straight; thumb: out, side, in or none. */
function flat(o, ang, { flip = false, tone = 'a', up = [1, 1, 1, 1], thumb = 'out', s = 1, spread = 0.06, lens = LEN } = {}) {
  const T = frame(o, ang, flip, s), parts = [];
  if (thumb === 'out') parts.push(line(T, [[-22, 0], [-38, -16], [-48, -32]], W + 1, tone, true));
  if (thumb === 'side') parts.push(line(T, [[-24, -4], [-31, -24], [-32, -44]], W + 1, tone, true));
  parts.push(palm(T, PALM, tone));
  BASE.forEach(([x, y], i) => {
    if (!up[i]) return;
    const a = (i - 1.5) * spread, L = lens[i];
    parts.push(line(T, [[x, y + 6], [x + Math.sin(a) * L, y - Math.cos(a) * L]], W, tone, true));
  });
  BASE.forEach(([x, y], i) => { if (!up[i]) parts.push(line(T, [[x, y - 2], [x + 1, y + 10]], W + 1, tone)); });
  if (thumb === 'in') parts.push(line(T, [[-22, 4], [-12, -10], [6, -14]], W + 1, tone, true));
  parts.push(crease(T, [[-20, -22], [0, -18], [20, -16]], tone));
  return parts;
}

/** A fist seen from the front: the curled fingers in a row on top, thumb across. */
function fist(o, ang, { flip = false, tone = 'a', s = 1, thumb = true } = {}) {
  const T = frame(o, ang, flip, s), parts = [palm(T, [[-26, 18], [-29, -16], [-24, -30], [24, -30], [29, -16], [26, 18], [0, 22]], tone)];
  [-19, -6, 7, 19].forEach((x, i) => parts.push(line(T, [[x, -32], [x, -16 + (i === 3 ? -2 : 0)]], W + 1, tone, false)));
  if (thumb) parts.push(line(T, [[-28, 6], [-14, -6], [6, -8]], W + 1, tone, true));
  return parts;
}

/** Laced fingers seen from the front: each hand's fingers lie across the back
    of the other hand, alternating. rows: which rows to draw, top first. */
function weave(cx, cy, { rows = 4, gap = 12, reach = 30, len = 34 } = {}) {
  const parts = [];
  // palms on both sides
  parts.push(palm(frame([cx - 26, cy], -90), [[-20, 18], [-24, -10], [-20, -26], [20, -26], [24, -10], [20, 18], [0, 22]], 'b'));
  parts.push(palm(frame([cx + 26, cy], 90), [[-20, 18], [-24, -10], [-20, -26], [20, -26], [24, -10], [20, 18], [0, 22]], 'a'));
  const y0 = cy - (rows - 1) * gap / 2;
  for (let i = 0; i < rows; i++) {
    const y = y0 + i * gap;
    // b's finger from the left, then a's from the right on top, offset by half a row
    parts.push(line(frame([0, 0]), [[cx - reach, y - gap / 4], [cx - reach + len, y - gap / 4 + 2]], W - 1, 'b', true));
    parts.push(line(frame([0, 0]), [[cx + reach, y + gap / 4], [cx + reach - len, y + gap / 4 + 2]], W - 1, 'a', true));
  }
  return parts;
}

const I = frame([0, 0]);
const SEAL = {
  // Rat: one hand's index and middle up, the other hand closed around them
  rat: () => [
    ...flat([100, 132], 0, { tone: 'b', up: [1, 1, 0, 0], thumb: 'in', lens: [52, 58, 42, 32], spread: 0.02 }),
    ...fist([102, 104], 90, { tone: 'a', s: 0.95 }),
    line(I, [[76, 82], [80, 108]], W + 1, 'a', true)
  ],
  // Ox: both hands flat and level, crossed, thumbs up like horns
  ox: () => [
    ...flat([140, 120], -72, { tone: 'b', thumb: 'none', spread: 0.03, lens: [52, 60, 56, 44] }),
    line(I, [[150, 110], [160, 86], [156, 66]], W + 1, 'b', true),
    ...flat([62, 92], 104, { tone: 'a', thumb: 'none', spread: 0.03 }),
    line(I, [[52, 84], [44, 60], [50, 42]], W + 1, 'a', true)
  ],
  // Tiger: fingers laced, both index and middle fingers pressed together, up
  tiger: () => [
    ...weave(100, 132, { rows: 3 }),
    line(I, [[94, 116], [92, 46]], W, 'b', true), line(I, [[106, 116], [108, 46]], W, 'b', true),
    line(I, [[90, 118], [90, 40]], W, 'a', true), line(I, [[103, 118], [103, 34]], W, 'a', true),
    line(I, [[70, 140], [96, 122]], W + 1, 'b', true), line(I, [[130, 142], [104, 126]], W + 1, 'a', true)
  ],
  // Hare: one hand points two fingers into the other, which keeps its pinky out
  hare: () => [
    ...flat([60, 112], 90, { tone: 'b', up: [1, 1, 0, 0], thumb: 'side', lens: [62, 66, 40, 30], spread: 0 }),
    ...fist([140, 112], -90, { tone: 'a', thumb: false }),
    line(I, [[150, 128], [158, 150], [160, 170]], W, 'a', true),
    line(I, [[124, 92], [148, 94]], W + 1, 'a', true)
  ],
  // Dragon: fingers laced, pinkies down with tips touching, thumbs crossed on top
  dragon: () => [
    ...weave(100, 104, { rows: 3 }),
    line(I, [[84, 118], [98, 158]], W - 1, 'b', true), line(I, [[116, 118], [102, 158]], W - 1, 'a', true),
    line(I, [[78, 88], [118, 58]], W + 1, 'b', true), line(I, [[122, 88], [82, 58]], W + 1, 'a', true)
  ],
  // Snake: hands clasped upright, fingers laced, one thumb over the other
  snake: () => [
    ...weave(100, 116, { rows: 4 }),
    line(I, [[80, 92], [104, 60]], W + 1, 'b', true), line(I, [[118, 94], [96, 62]], W + 1, 'a', true)
  ],
  // Horse: index tips meet above, thumbs meet below, a triangle between
  horse: () => [
    ...weave(100, 140, { rows: 3 }),
    line(I, [[72, 124], [97, 50]], W, 'b', true), line(I, [[128, 124], [103, 50]], W, 'a', true),
    line(I, [[66, 128], [98, 116]], W + 1, 'b', true), line(I, [[134, 128], [102, 116]], W + 1, 'a', true)
  ],
  // Ram: index and middle up on both hands, one pair in front, the rest folded over
  ram: () => [
    ...flat([114, 112], 0, { tone: 'b', up: [1, 1, 0, 0], thumb: 'none', lens: [44, 48, 40, 30], spread: 0.02 }),
    ...flat([94, 134], 0, { tone: 'a', up: [1, 1, 0, 0], thumb: 'in', lens: [56, 62, 40, 30], spread: 0.02 }),
    line(I, [[108, 104], [132, 98]], W, 'a', true), line(I, [[110, 116], [134, 112]], W, 'a', true)
  ],
  // Monkey: palms pressed together and level, one pinky slipped between thumb and index
  monkey: () => [
    ...flat([150, 112], -90, { tone: 'b', thumb: 'none', spread: 0.02 }),
    ...flat([52, 96], 90, { tone: 'a', thumb: 'side', spread: 0.02 }),
    line(I, [[118, 104], [104, 74]], W - 1, 'b', true)
  ],
  // Bird: middle and pinky tips touch, index and ring cross, thumbs make a triangle
  bird: () => [
    ...flat([58, 132], 34, { tone: 'b', up: [1, 1, 1, 1], thumb: 'none', spread: 0.02, lens: [56, 66, 56, 44] }),
    ...flat([142, 132], -34, { tone: 'a', up: [1, 1, 1, 1], thumb: 'none', spread: 0.02, lens: [56, 66, 56, 44], flip: true }),
    line(I, [[66, 150], [98, 148]], W + 1, 'b', true), line(I, [[134, 150], [102, 148]], W + 1, 'a', true)
  ],
  // Dog: one hand flat on top of the other fist
  dog: () => [
    ...fist([108, 140], 0, { tone: 'b' }),
    ...flat([60, 96], 90, { tone: 'a', thumb: 'side', spread: 0.02 })
  ],
  // Boar: palms together, fingers half curled, knuckles pointing down
  boar: () => [
    ...fist([80, 104], 180, { tone: 'b', thumb: false, flip: true }),
    ...fist([120, 104], 180, { tone: 'a', thumb: false }),
    line(I, [[94, 76], [96, 104]], W + 1, 'b', true), line(I, [[106, 76], [104, 104]], W + 1, 'a', true)
  ],
  // the clap that clears: palms flat together, fingers up
  release: () => [
    ...flat([88, 132], 4, { tone: 'b', thumb: 'side', spread: 0.02, flip: true }),
    ...flat([112, 132], -4, { tone: 'a', thumb: 'side', spread: 0.02 })
  ]
};

function draw(p) {
  const [skin, shade] = TONE[p.tone];
  if (p.k === 'crease') return `<polyline points="${P(p.pts)}" fill="none" stroke="${shade}" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>`;
  if (p.k === 'palm') return `<polygon points="${P(p.pts)}" fill="${LINE}" stroke="${LINE}" stroke-width="${8 + OL * 2}" stroke-linejoin="round"/>`
    + `<polygon points="${P(p.pts)}" fill="${skin}" stroke="${skin}" stroke-width="8" stroke-linejoin="round"/>`;
  let s = `<polyline points="${P(p.pts)}" fill="none" stroke="${LINE}" stroke-width="${f(p.w + OL * 2)}" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<polyline points="${P(p.pts)}" fill="none" stroke="${skin}" stroke-width="${f(p.w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (p.nail) {
    // a nail just short of the tip
    const [a, b] = p.pts.slice(-2), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const n0 = [b[0] - ux * p.w * 0.75, b[1] - uy * p.w * 0.75], n1 = [b[0] - ux * p.w * 0.2, b[1] - uy * p.w * 0.2];
    s += `<line x1="${f(n0[0])}" y1="${f(n0[1])}" x2="${f(n1[0])}" y2="${f(n1[1])}" stroke="${shade}" stroke-width="${f(p.w * 0.42)}" stroke-linecap="round" opacity=".75"/>`;
  }
  return s;
}

function svg(id) {
  const parts = SEAL[id]();
  // fit the view to the drawing, square, with a margin
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of parts) {
    const r = (p.k === 'palm' ? 4 : p.k === 'line' ? p.w / 2 : 1) + OL;
    for (const [x, y] of p.pts) { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); }
  }
  const side = Math.max(x1 - x0, y1 - y0) + 16, vx = (x0 + x1 - side) / 2, vy = (y0 + y1 - side) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(vx)} ${f(vy)} ${f(side)} ${f(side)}" role="img" aria-label="${id} seal">${parts.map(draw).join('')}</svg>\n`;
}

const only = process.argv.slice(2);
for (const id of Object.keys(SEAL)) {
  if (only.length && !only.includes(id)) continue;
  fs.writeFileSync(path.join(out, id + '.svg'), svg(id));
  console.log('assets/seals/' + id + '.svg');
}
export { SEAL };
