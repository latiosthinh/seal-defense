/* Hand seal recognition for Spellwall. Pure functions, no camera, so they can
   be tested in Node.

   The camera picture goes through a small image detector (YOLOX-Nano, trained
   by Kazuhito Takahashi on photos of the twelve traditional seals, MIT
   license: see www/models/README.md). Seals hide most fingers inside the other
   hand, so reading them from the whole picture works far better than reading
   finger joints. This file turns the detector's raw output into seals:

     decodeDetections()  raw output -> boxes with a class and a score
     readSeal()          boxes -> the seal you are making, and how sure it is
     SealTracker         hold-to-confirm, so a seal counts once per hold */

/** The twelve seals, in the zodiac order of the classic chart.
    cls is the detector's class number for the seal. key is the keyboard key:
    the 4 x 3 grid Q W E R / A S D F / Z X C V follows the chart. */
export const SEALS = [
  { id: 'rat', name: 'Rat', kanji: '子', cls: 0, key: 'q', how: 'Two fingers of one hand point up, and the other hand closes around them.' },
  { id: 'ox', name: 'Ox', kanji: '丑', cls: 1, key: 'w', how: 'Both hands flat and level, crossed over each other, thumbs left out like horns.' },
  { id: 'tiger', name: 'Tiger', kanji: '寅', cls: 2, key: 'e', how: 'Fingers laced, both index and middle fingers pressed together pointing up. This seal casts.' },
  { id: 'hare', name: 'Hare', kanji: '卯', cls: 3, key: 'r', how: 'One hand points two fingers into the other, which holds them with its pinky out.' },
  { id: 'dragon', name: 'Dragon', kanji: '辰', cls: 4, key: 'a', how: 'Fingers laced, pinkies pointing down with tips touching, thumbs crossed on top.' },
  { id: 'snake', name: 'Snake', kanji: '巳', cls: 5, key: 's', how: 'Hands clasped with fingers laced, upright, one thumb over the other.' },
  { id: 'horse', name: 'Horse', kanji: '午', cls: 6, key: 'd', how: 'Index fingertips touch at the top and thumbs touch below, making a triangle.' },
  { id: 'ram', name: 'Ram', kanji: '未', cls: 7, key: 'f', how: 'Index and middle fingers of both hands up, one pair in front of the other, the rest folded.' },
  { id: 'monkey', name: 'Monkey', kanji: '申', cls: 8, key: 'z', how: 'Palms pressed together and level, one pinky slipped between the other thumb and index.' },
  { id: 'bird', name: 'Bird', kanji: '酉', cls: 9, key: 'x', how: 'Middle and pinky tips touch, index and ring fingers cross, thumbs touch to make a triangle.' },
  { id: 'dog', name: 'Dog', kanji: '戌', cls: 10, key: 'c', how: 'One hand flat on top of the other fist.' },
  { id: 'boar', name: 'Boar', kanji: '亥', cls: 11, key: 'v', how: 'Palms together, fingers half curled, knuckles pointing down.' }
];
export const CAST_SEAL = 'tiger';
/** Palms flat together, fingers up (a prayer clap), held a little longer, clears the sequence. */
export const RELEASE = 'release';
/** The detector's other classes: 12 hands clapped together, 13 unknown, 14 Mizunoe. */
export const CLASS_IDS = [...SEALS.map(s => s.id), RELEASE, 'unknown', 'unknown', 'unknown'];

/** Pairs that are easy to mix up, from the detector author's notes (Rat and Boar)
    and from the shapes themselves. The guide and practice mode point these out. */
export const LOOKALIKES = [['rat', 'boar'], ['tiger', 'ram'], ['snake', 'dragon'], ['monkey', 'boar']];

export const INPUT_SIZE = 416;
const STRIDES = [8, 16, 32];

/** Where a w x h frame goes in the square model input: scaled to fit, top-left aligned. */
export function letterbox(w, h, size = INPUT_SIZE) {
  const ratio = Math.min(size / w, size / h);
  return { ratio, w: Math.round(w * ratio), h: Math.round(h * ratio) };
}

/**
 * RGBA pixels of the letterboxed square (size x size, grey 114 outside the
 * picture) to the model's input: planar BGR, 0..255, as float.
 */
export function toInput(rgba, size = INPUT_SIZE, out = new Float32Array(3 * size * size)) {
  const n = size * size;
  for (let i = 0; i < n; i++) {
    const k = i * 4;
    out[i] = rgba[k + 2];         // B
    out[n + i] = rgba[k + 1];     // G
    out[2 * n + i] = rgba[k];     // R
  }
  return out;
}

const iou = (a, b) => {
  const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]) + 1);
  const h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]) + 1);
  const i = w * h, ua = (a[2] - a[0] + 1) * (a[3] - a[1] + 1) + (b[2] - b[0] + 1) * (b[3] - b[1] + 1) - i;
  return ua > 0 ? i / ua : 0;
};

/**
 * The detector's raw output (anchors x [cx, cy, w, h, objectness, class...])
 * to boxes in frame pixels, best first. Same steps as the author's reference
 * code: grid decoding, score = objectness x class, one class per box, then
 * non-maximum suppression.
 * Each box: { box: [x0, y0, x1, y1], score, cls, scores } where scores holds
 * objectness x class for every class (used to show how close a seal is).
 */
export function decodeDetections(out, { size = INPUT_SIZE, ratio = 1, width = Infinity, height = Infinity, scoreTh = 0.1, nmsTh = 0.45 } = {}) {
  let anchors = 0;
  for (const s of STRIDES) anchors += (size / s) * (size / s);
  const dim = out.length / anchors, ncls = dim - 5;
  if (!Number.isInteger(dim) || ncls < 1) throw new Error('Unexpected detector output size ' + out.length);
  const cand = [];
  let a = 0;
  for (const s of STRIDES) {
    const g = size / s;
    for (let gy = 0; gy < g; gy++) for (let gx = 0; gx < g; gx++, a++) {
      const o = a * dim, obj = out[o + 4];
      let best = 0, cls = 0;
      for (let c = 0; c < ncls; c++) { const v = obj * out[o + 5 + c]; if (v > best) { best = v; cls = c; } }
      if (best <= scoreTh) continue;
      const cx = (out[o] + gx) * s, cy = (out[o + 1] + gy) * s, w = Math.exp(out[o + 2]) * s, h = Math.exp(out[o + 3]) * s;
      const scores = new Array(ncls);
      for (let c = 0; c < ncls; c++) scores[c] = obj * out[o + 5 + c];
      cand.push({ box: [(cx - w / 2) / ratio, (cy - h / 2) / ratio, (cx + w / 2) / ratio, (cy + h / 2) / ratio], score: best, cls, scores });
    }
  }
  cand.sort((p, q) => q.score - p.score);
  const keep = [];
  for (const d of cand) if (keep.every(k => iou(k.box, d.box) <= nmsTh)) keep.push(d);
  for (const d of keep) {
    d.box[0] = Math.max(0, d.box[0]); d.box[1] = Math.max(0, d.box[1]);
    d.box[2] = Math.min(d.box[2], width); d.box[3] = Math.min(d.box[3], height);
  }
  return keep;
}

/** Per-seal closeness 0..1 from a box's class scores. */
export function sealScores(det) {
  const m = {};
  for (const s of SEALS) m[s.id] = det ? det.scores[s.cls] || 0 : 0;
  m[RELEASE] = det ? det.scores[12] || 0 : 0;
  return m;
}

/**
 * Reads one seal from the detector's boxes.
 * Returns { seal, score, guess, scores, det, why } where seal is a seal id,
 * 'release', or one of 'none' (nothing found), 'unsure' (found something,
 * but not sure enough; guess says what it looks most like) and 'unknown'
 * (hands, but not a seal).
 */
export function readSeal(dets, { minScore = 0.6 } = {}) {
  const det = (dets || [])[0];
  if (!det) return { seal: 'none', score: 0, guess: null, scores: sealScores(null), det: null, why: 'Show both hands, close together' };
  const id = CLASS_IDS[det.cls] || 'unknown', scores = sealScores(det);
  if (id === 'unknown') return { seal: 'unknown', score: det.score, guess: null, scores, det, why: 'Hands seen, but not a seal' };
  if (det.score < minScore) return { seal: 'unsure', score: det.score, guess: id, scores, det, why: 'Looks a bit like ' + nameOf(id) + ': hold it clearer' };
  return { seal: id, score: det.score, guess: id, scores, det, why: '' };
}

export const isSeal = s => SEALS.some(x => x.id === s);
export const nameOf = id => id === RELEASE ? 'Clap' : (SEALS.find(s => s.id === id) || { name: id }).name;

/**
 * Hold-to-confirm. A seal counts once it has been seen for its hold time:
 * holdMs for most seals, castHoldMs for Tiger (Ram looks like it, so it gets
 * a little longer), releaseHoldMs for the clap. Frames that drop out for
 * less than graceMs don't break a hold: the detector runs a few times a
 * second, so one missed frame is normal. A confirmed seal fires once: to make
 * it again, drop your hands (or make anything else) for repeatMs, then make
 * it again. Making a different seal fires straight away after its own hold.
 *
 * push(seal, timeMs) returns { fired, candidate, progress } where fired is the
 * seal that was just confirmed (or null) and progress runs 0..1 during a hold.
 */
export class SealTracker {
  constructor({ holdMs = 350, castHoldMs = 550, releaseHoldMs = 900, graceMs = 400, repeatMs = 450 } = {}) {
    Object.assign(this, { holdMs, castHoldMs, releaseHoldMs, graceMs, repeatMs });
    this.reset();
  }
  reset() { this.cand = null; this.candStart = 0; this.candSeen = 0; this.held = null; this.heldSeen = 0; }
  need(seal) { return seal === RELEASE ? this.releaseHoldMs : seal === CAST_SEAL ? this.castHoldMs : this.holdMs; }
  push(seal, t) {
    const valid = isSeal(seal) || seal === RELEASE;
    if (valid) {
      if (seal === this.cand) this.candSeen = t;
      else { this.cand = seal; this.candStart = t; this.candSeen = t; }
      if (seal === this.held) this.heldSeen = t;
    } else if (this.cand && t - this.candSeen > this.graceMs) this.cand = null;
    if (this.held && seal !== this.held && t - this.heldSeen > this.repeatMs) this.held = null;
    let fired = null, progress = 0;
    if (this.cand) {
      if (this.cand === this.held) progress = 1;
      else {
        // only frames that show the seal move the hold on; a gap just pauses it
        progress = Math.min(1, (this.candSeen - this.candStart) / this.need(this.cand));
        if (progress >= 1 && seal === this.cand) { fired = this.cand; this.held = this.cand; this.heldSeen = t; }
      }
    }
    return { fired, candidate: this.cand, progress };
  }
}
