/* Two-hand seal recognition for Spellwall. Pure functions, no camera, so they
   can be tested in Node with made-up hands.

   Input: the hands MediaPipe Hand Landmarker found, each 21 points normalized
   to the camera image (0..1). Point 0 is the wrist, 9 the middle knuckle,
   finger tips are 8 index, 12 middle, 16 ring, 20 pinky and their middle joints
   are 6, 10, 14, 18.

   Each seal is a pair of hand shapes held close together. Which hand makes
   which shape doesn't matter, so the seals work mirrored and for left-handed
   players. The shapes are kept apart on purpose (fist, two fingers up, flat
   hand pointing up, flat hand pointing sideways) so a camera can tell them
   apart even when the hands touch. */

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const FINGERS = [[8, 6], [12, 10], [16, 14], [20, 18]];

/** The six seals. `hands` lists the two hand shapes (see shapeToken). */
export const SEALS = [
  { id: 'snake', name: 'Snake', kanji: '巳', key: 's', hands: ['F', 'F'], how: 'Both fists together, knuckles touching, backs of the fingers to the camera.' },
  { id: 'bird', name: 'Bird', kanji: '酉', key: 'b', hands: ['PU', 'PU'], how: 'Both hands open, fingers up and spread, thumbs touching.' },
  { id: 'ram', name: 'Ram', kanji: '未', key: 'r', hands: ['T2', 'F'], how: 'One hand points two fingers up, the other makes a fist right under it.' },
  { id: 'dog', name: 'Dog', kanji: '戌', key: 'd', hands: ['PS', 'F'], how: 'One hand flat with fingers pointing sideways, laid on top of the other fist.' },
  { id: 'ox', name: 'Ox', kanji: '丑', key: 'o', hands: ['PS', 'PS'], how: 'Both hands flat with fingers pointing sideways, one stacked above the other.' },
  { id: 'tiger', name: 'Tiger', kanji: '寅', key: 't', hands: ['T2', 'T2'], how: 'Both hands point two fingers up, side by side. This seal casts.' }
];
export const CAST_SEAL = 'tiger';
/** One open hand on its own, held a little longer, clears the sequence. */
export const RELEASE = 'release';

/** Landmarks in square units: x scaled by the image's width / height. */
export function norm(lm, aspect = 1) {
  return lm.map(p => ({ x: p.x * aspect, y: p.y, z: p.z || 0 }));
}

/** Which of index, middle, ring and pinky are straight. The thumb is ignored. */
export function fingersUp(lm) {
  const w = lm[0];
  return FINGERS.map(([tip, pip]) => dist(lm[tip], w) > dist(lm[pip], w) * 1.15);
}

export function palmCenter(lm) {
  const ids = [0, 5, 9, 13, 17];
  return { x: ids.reduce((s, k) => s + lm[k].x, 0) / 5, y: ids.reduce((s, k) => s + lm[k].y, 0) / 5 };
}

/** Where the hand points, from the wrist to the middle knuckle:
    up, down, side (left or right), or tilt for the angles in between. */
export function direction(lm) {
  const dx = lm[9].x - lm[0].x, dy = lm[0].y - lm[9].y;
  const a = Math.atan2(dy, dx) * 180 / Math.PI;
  if (a >= 55 && a <= 125) return 'up';
  if (a <= -55 && a >= -125) return 'down';
  if (Math.abs(a) <= 32 || Math.abs(a) >= 148) return 'side';
  return 'tilt';
}

/** fist, one, two, three, palm or other. */
export function pose(lm) {
  const [i, m, r, p] = fingersUp(lm);
  const n = i + m + r + p;
  if (n === 0) return 'fist';
  if (n === 4) return 'palm';
  if (i && !m && !r && !p) return 'one';
  if (i && m && !r && !p) return 'two';
  if (i && m && r && !p) return 'three';
  return 'other';
}

/** One hand's shape, in square units. */
export function handShape(lm) {
  const ps = pose(lm), dir = direction(lm);
  return { pose: ps, dir, token: shapeToken(ps, dir), center: palmCenter(lm), size: dist(lm[0], lm[9]) };
}

/** The shape a seal is built from: F fist, T2 two fingers up, PU flat hand
    pointing up, PS flat hand pointing sideways, X anything else. */
export function shapeToken(ps, dir) {
  if (ps === 'fist') return 'F';
  if (ps === 'two' && (dir === 'up' || dir === 'tilt')) return 'T2';
  if (ps === 'palm' && dir === 'up') return 'PU';
  if (ps === 'palm' && dir === 'side') return 'PS';
  return 'X';
}

const PAIR = new Map(SEALS.map(s => [s.hands.slice().sort().join('+'), s.id]));

/** Names for the on-screen readout. */
export const TOKEN_NAMES = { F: 'fist', T2: 'two fingers up', PU: 'open hand up', PS: 'flat hand sideways', X: 'unclear' };

/**
 * Reads a seal from the hands the camera found.
 * hands: array of landmark arrays (0, 1 or 2 of them).
 * Returns { seal, shapes, why }, where seal is a seal id, 'release', or one of
 * 'none' (no hands), 'one-hand', 'apart' (hands too far apart) and 'unknown'.
 */
export function classifySeal(hands, { aspect = 1, closeness = 2.6 } = {}) {
  const list = (hands || []).filter(h => h && h.length >= 21).map(h => handShape(norm(h, aspect)));
  // MediaPipe can report one hand twice when hands overlap: drop the copy.
  if (list.length === 2 && dist(list[0].center, list[1].center) < 0.3 * Math.max(list[0].size, list[1].size)) list.pop();
  if (!list.length) return { seal: 'none', shapes: [], why: 'Show both hands' };
  if (list.length === 1) {
    const h = list[0];
    return h.pose === 'palm' && h.dir === 'up'
      ? { seal: RELEASE, shapes: list, why: 'One open hand: hold to clear' }
      : { seal: 'one-hand', shapes: list, why: 'Only one hand in view' };
  }
  const [a, b] = list;
  const gap = dist(a.center, b.center) / ((a.size + b.size) / 2);
  if (gap > closeness) return { seal: 'apart', shapes: list, why: 'Bring your hands together' };
  const key = [a.token, b.token].sort().join('+');
  const seal = PAIR.get(key);
  if (seal) return { seal, shapes: list, why: '' };
  return { seal: 'unknown', shapes: list, why: TOKEN_NAMES[a.token] + ' + ' + TOKEN_NAMES[b.token] };
}

export const isSeal = s => SEALS.some(x => x.id === s);

/**
 * Hold-to-confirm. A seal counts once it has been seen for holdMs (the release
 * sign needs releaseHoldMs). Frames that drop out for less than graceMs don't
 * break a hold, so a flicker in tracking doesn't restart it. A confirmed seal
 * fires once: to make it again, drop your hands (or make anything else) for
 * repeatMs, then make it again. Making a different seal fires straight away
 * after its own hold.
 *
 * push(seal, timeMs) returns { fired, candidate, progress } where fired is the
 * seal that was just confirmed (or null) and progress runs 0..1 during a hold.
 */
export class SealTracker {
  constructor({ holdMs = 300, releaseHoldMs = 900, graceMs = 160, repeatMs = 400 } = {}) {
    Object.assign(this, { holdMs, releaseHoldMs, graceMs, repeatMs });
    this.reset();
  }
  reset() { this.cand = null; this.candStart = 0; this.candSeen = 0; this.held = null; this.heldSeen = 0; }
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
      const need = this.cand === RELEASE ? this.releaseHoldMs : this.holdMs;
      if (this.cand === this.held) progress = 1;
      else {
        progress = Math.min(1, (t - this.candStart) / need);
        if (progress >= 1) { fired = this.cand; this.held = this.cand; this.heldSeen = t; }
      }
    }
    return { fired, candidate: this.cand, progress };
  }
}
