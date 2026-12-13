// Checks www/seal-core.js: decoding the detector's raw output, reading a seal
// from the boxes, the hold-to-confirm tracker, and that the seal list and the
// game's skill table agree and avoid look-alike traps.
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { fileURLToPath } from 'url';
import { SEALS, CAST_SEAL, RELEASE, CLASS_IDS, LOOKALIKES, letterbox, toInput, decodeDetections, readSeal, SealTracker, nameOf } from '../www/seal-core.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0, runs = 0;
const check = (ok, what) => { runs++; if (!ok) { fails++; if (fails < 25) console.log('FAIL', what); } };
const near = (a, b, e = 1e-3) => Math.abs(a - b) < e;

/* ---- the seal list ---- */
const CHART = ['rat', 'ox', 'tiger', 'hare', 'dragon', 'snake', 'horse', 'ram', 'monkey', 'bird', 'dog', 'boar'];
check(SEALS.map(s => s.id).join() === CHART.join(), 'twelve seals in chart order');
check(SEALS.every((s, i) => s.cls === i && CLASS_IDS[i] === s.id), 'class numbers follow the detector labels');
check(CLASS_IDS[12] === RELEASE && CLASS_IDS.length === 16, 'class 12 is the clap, 13 to 15 are not seals');
check(new Set(SEALS.map(s => s.key)).size === 12 && SEALS.map(s => s.key).join('') === 'qwerasdfzxcv', 'keys follow the chart grid');
check(CAST_SEAL === 'tiger' && SEALS.some(s => s.id === CAST_SEAL), 'Tiger casts');
check(SEALS.every(s => s.how && s.kanji && s.name), 'every seal has a name, kanji and how-to');

/* ---- the game's seals and skills agree with the core and avoid traps ---- */
const html = fs.readFileSync(path.join(root, 'www/index.html'), 'utf8');
const sealsSrc = html.slice(html.indexOf('const SEALS = ['), html.indexOf('const SEAL = '));
const ablSrc = html.slice(html.indexOf('const ABIL = ['), html.indexOf('const SEQ = '));
const sb = {}; vm.createContext(sb); vm.runInContext(sealsSrc.replace('const SEALS', 'this.SEALS') + ablSrc.replace('const ABIL', 'this.ABIL'), sb);
check(sb.SEALS.map(s => s.id + s.key).join() === SEALS.map(s => s.id + s.key).join(), 'game and core list the same seals and keys');
check(sb.SEALS.filter(s => s.cast).map(s => s.id).join() === CAST_SEAL, 'game marks only Tiger as cast');
const steps = new Set(SEALS.map(s => s.id).filter(s => s !== CAST_SEAL));
const seqs = sb.ABIL.map(a => a.seq.join(' '));
check(sb.ABIL.length === 10 && new Set(seqs).size === 10, 'ten skills, each a different order');
check(sb.ABIL.every(a => a.seq.length === 3 && a.seq.every(s => steps.has(s))), 'each skill is three seals, none of them Tiger');
check([...steps].every(s => sb.ABIL.some(a => a.seq.includes(s))), 'every seal is used by some skill');
check(sb.ABIL.every(a => a.seq[2] !== 'ram'), 'no skill ends on Ram, which looks like Tiger');
for (const a of sb.ABIL) for (let i = 0; i < 2; i++) {
  const p = [a.seq[i], a.seq[i + 1]].sort().join();
  check(!LOOKALIKES.some(l => l.slice().sort().join() === p), a.id + ' has look-alike seals next to each other');
}
// no two skills differ only by swapping one seal for its look-alike
const look = new Map(); for (const [x, y] of LOOKALIKES) { look.set(x + y, 1); look.set(y + x, 1); }
for (const a of sb.ABIL) for (const b of sb.ABIL) if (a !== b) {
  const diff = a.seq.map((s, i) => [s, b.seq[i]]).filter(([x, y]) => x !== y);
  check(!(diff.length === 1 && look.has(diff[0][0] + diff[0][1])), a.id + ' and ' + b.id + ' differ only by look-alike seals');
}

/* ---- letterbox and input ---- */
let lb = letterbox(640, 480);
check(near(lb.ratio, 0.65) && lb.w === 416 && lb.h === 312, '640x480 fits as 416x312');
lb = letterbox(480, 640);
check(lb.h === 416 && lb.w === 312, 'portrait fits by height');
const px = new Uint8ClampedArray(4 * 4); px.set([10, 20, 30, 255, 1, 2, 3, 255, 0, 0, 0, 255, 200, 100, 50, 255]);
const inp = toInput(px, 2);
check([...inp].join() === '30,3,0,50,20,2,0,100,10,1,0,200', 'input is planar BGR');

/* ---- decoding raw output ---- */
const SIZE = 416, NC = 16, DIM = 5 + NC, N = 52 * 52 + 26 * 26 + 13 * 13;
const raw = () => new Float32Array(N * DIM);
// put a box at grid cell (gx, gy) of the stride-s level
function put(out, s, gx, gy, { w = 160, h = 120, obj = 0.9, cls = 0, p = 0.95, dx = 0.5, dy = 0.5 } = {}) {
  let a = 0;
  for (const t of [8, 16, 32]) { if (t === s) break; a += (SIZE / t) ** 2; }
  a += gy * (SIZE / s) + gx;
  const o = a * DIM;
  out[o] = dx; out[o + 1] = dy; out[o + 2] = Math.log(w / s); out[o + 3] = Math.log(h / s); out[o + 4] = obj;
  for (let c = 0; c < NC; c++) out[o + 5 + c] = c === cls ? p : 0.01;
  return { cx: (gx + dx) * s, cy: (gy + dy) * s };
}
let out = raw();
check(decodeDetections(out).length === 0, 'empty output gives no boxes');
let c = put(out, 16, 10, 8, { cls: 5 });
let d = decodeDetections(out, { ratio: 0.65, width: 640, height: 480 });
check(d.length === 1 && d[0].cls === 5 && near(d[0].score, 0.855), 'one box decodes with class and score');
check(near(d[0].box[0], (c.cx - 80) / 0.65) && near(d[0].box[3], (c.cy + 60) / 0.65), 'box is scaled back to frame pixels');
check(d[0].scores.length === NC && near(d[0].scores[5], 0.855) && near(d[0].scores[0], 0.009), 'per-class scores kept');
// a neighbour cell with the same box is suppressed; a far one is kept
put(out, 16, 11, 8, { cls: 5, p: 0.9, dx: 0.4 });
put(out, 32, 1, 1, { cls: 9, w: 60, h: 60, p: 0.8 });
d = decodeDetections(out);
check(d.length === 2 && d[0].cls === 5 && d[1].cls === 9, 'overlapping boxes merge, separate ones stay: ' + d.map(x => x.cls));
check(d[0].score >= d[1].score, 'best box first');
// low scores are dropped
out = raw(); put(out, 8, 20, 20, { obj: 0.2, p: 0.4 });
check(decodeDetections(out).length === 0, 'scores at or under 0.1 dropped');
// boxes are clipped to the frame
out = raw(); put(out, 32, 0, 0, { w: 200, h: 200 });
d = decodeDetections(out, { width: 300, height: 300 });
check(d[0].box[0] === 0 && d[0].box[1] === 0, 'clipped at the top left');
let threw = false; try { decodeDetections(new Float32Array(10)); } catch (e) { threw = true; }
check(threw, 'wrong output size throws');

/* ---- reading a seal ---- */
const det = (cls, score) => { const scores = Array(NC).fill(0.01); scores[cls] = score; return { box: [0, 0, 10, 10], score, cls, scores }; };
check(readSeal([]).seal === 'none', 'nothing found');
for (const s of SEALS) {
  const r = readSeal([det(s.cls, 0.8)]);
  check(r.seal === s.id && near(r.scores[s.id], 0.8), s.name + ' read');
}
let r = readSeal([det(7, 0.45)]);
check(r.seal === 'unsure' && r.guess === 'ram' && /Ram/.test(r.why), 'a weak Ram is unsure');
check(readSeal([det(12, 0.9)]).seal === RELEASE, 'clap is release');
check(readSeal([det(13, 0.9)]).seal === 'unknown' && readSeal([det(14, 0.9)]).seal === 'unknown', 'other classes are not seals');
check(readSeal([det(0, 0.65)], { minScore: 0.7 }).seal === 'unsure', 'threshold is adjustable');
check(nameOf('boar') === 'Boar' && nameOf(RELEASE) === 'Clap', 'names');

/* ---- hold-to-confirm ---- */
const run = (tr, frames) => { const fired = []; let last; for (const [seal, t] of frames) { last = tr.push(seal, t); if (last.fired) fired.push(last.fired + '@' + t); } return { fired, last }; };
const hold = (seal, t0, ms, every = 100) => { const f = []; for (let t = t0; t <= t0 + ms; t += every) f.push([seal, t]); return f; };
let tr = new SealTracker();
let res = run(tr, hold('dog', 0, 300));
check(res.fired.length === 0 && near(res.last.progress, 300 / 350), 'a hold under 350 ms does not fire yet');
res = run(tr, hold('dog', 400, 100));
check(res.fired.join() === 'dog@400', 'held 350 ms fires once');
res = run(tr, hold('dog', 500, 2000));
check(res.fired.length === 0, 'holding on does not fire again');
tr = new SealTracker();
res = run(tr, [...hold('dog', 0, 400), ['none', 500], ...hold('dog', 600, 400)]);
check(res.fired.join() === 'dog@400', 'one missed frame does not repeat the seal');
tr = new SealTracker();
res = run(tr, [...hold('dog', 0, 400), ...hold('none', 500, 500), ...hold('dog', 1100, 400)]);
check(res.fired.join() === 'dog@400,dog@1500', 'dropping hands lets the same seal count again');
tr = new SealTracker();
res = run(tr, [...hold('dog', 0, 400), ...hold('hare', 500, 400)]);
check(res.fired.join() === 'dog@400,hare@900', 'a new seal fires after its own hold');
tr = new SealTracker();
res = run(tr, hold('tiger', 0, 500));
check(res.fired.length === 0, 'Tiger needs a longer hold');
res = run(tr, hold('tiger', 600, 100));
check(res.fired.join() === 'tiger@600', 'Tiger fires after 550 ms');
tr = new SealTracker();
res = run(tr, hold(RELEASE, 0, 800));
check(res.fired.length === 0, 'a short clap does not clear');
res = run(tr, hold(RELEASE, 900, 100));
check(res.fired.join() === RELEASE + '@900', 'a held clap clears');
tr = new SealTracker();
res = run(tr, [...hold('dog', 0, 200), ...hold('unsure', 300, 600), ...hold('dog', 1000, 200)]);
check(res.fired.length === 0, 'unsure frames break a hold');
tr = new SealTracker();
res = run(tr, [['dog', 0], ['boar', 100], ['dog', 200], ['boar', 300], ['dog', 400], ['boar', 500]]);
check(res.fired.length === 0, 'flicking between two seals fires neither');

console.log(fails ? `${fails} of ${runs} failed` : `seal rules: all ${runs} passed`);
process.exit(fails ? 1 : 0);
