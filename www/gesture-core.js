/* Hand pose rules for Spellwall. Pure functions, no camera, so they can be tested in Node.
   Landmarks are the 21 MediaPipe hand points, normalized to the camera image (0..1).
   0 wrist; finger tips 8 index, 12 middle, 16 ring, 20 pinky; their middle joints 6, 10, 14, 18. */

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const FINGERS = [[8, 6], [12, 10], [16, 14], [20, 18]];

/** Which of index, middle, ring and pinky are straight. The thumb is ignored. */
export function fingersUp(lm) {
  const w = lm[0];
  return FINGERS.map(([tip, pip]) => dist(lm[tip], w) > dist(lm[pip], w) * 1.15);
}

/** One of: none, fist, one, two, three, palm, other. */
export function classify(lm) {
  if (!lm || lm.length < 21) return 'none';
  const [i, m, r, p] = fingersUp(lm);
  const n = i + m + r + p;
  if (n === 0) return 'fist';
  if (n === 4) return 'palm';
  if (i && !m && !r && !p) return 'one';
  if (i && m && !r && !p) return 'two';
  if (i && m && r && !p) return 'three';
  return 'other';
}

/** Middle of the palm, in camera image units. */
export function palmCenter(lm) {
  const ids = [0, 5, 9, 13, 17];
  return { x: ids.reduce((s, k) => s + lm[k].x, 0) / 5, y: ids.reduce((s, k) => s + lm[k].y, 0) / 5 };
}

/** A pose counts once it has held for `frames` frames in a row. push() returns
    the pose when it newly becomes the held pose, and null otherwise, so holding
    a pose fires once. To repeat a pose, change to any other pose (or drop the
    hand) and come back. */
export class Stabilizer {
  constructor(frames = 5) { this.frames = frames; this.run = 0; this.cur = null; this.held = 'none'; }
  push(pose) {
    if (pose === this.cur) this.run++; else { this.cur = pose; this.run = 1; }
    if (this.run === this.frames && pose !== this.held) { this.held = pose; return pose; }
    return null;
  }
  reset() { this.run = 0; this.cur = null; this.held = 'none'; }
}

/** What each pose sends to the game's input layer. */
export const DEFAULT_MAP = {
  one: { orb: 'frost' },
  two: { orb: 'thorn' },
  three: { orb: 'flame' },
  fist: { invoke: true }
};
