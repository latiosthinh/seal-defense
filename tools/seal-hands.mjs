// Made-up hands for the seal tests and the guide art. Builds the 21 MediaPipe
// hand points for each hand of each seal, as the camera would see them in the
// mirrored preview, in square units (multiply x by height / width to get
// camera image coordinates).

const FING = [
  // knuckle position and segment lengths, palm length = 1, fingers point up (-y)
  { mcp: [-0.3, -0.95], seg: [0.42, 0.25, 0.22], splay: -0.1 },
  { mcp: [-0.03, -1.0], seg: [0.47, 0.28, 0.24], splay: -0.02 },
  { mcp: [0.23, -0.95], seg: [0.44, 0.26, 0.22], splay: 0.06 },
  { mcp: [0.45, -0.84], seg: [0.34, 0.2, 0.18], splay: 0.14 }
];

/**
 * One hand, palm toward the camera.
 * up: [index, middle, ring, pinky] straight (1) or curled (0)
 * thumb: 'out' (spread), 'side' (held against the index finger) or 'in' (tucked over the fingers)
 * angle: where the fingers point, in degrees (90 = up, 0 = right, 180 = left)
 * flip: mirror the hand so the thumb is on the other side
 * size: palm length, at: palm position
 */
export function makeHand({ up = [1, 1, 1, 1], thumb = 'out', angle = 90, flip = false, size = 0.12, at = [0.5, 0.5] } = {}) {
  const p = Array(21);
  p[0] = [0, 0];
  if (thumb === 'out') { p[1] = [-0.3, -0.22]; p[2] = [-0.55, -0.4]; p[3] = [-0.75, -0.58]; p[4] = [-0.9, -0.76]; }
  else if (thumb === 'side') { p[1] = [-0.3, -0.22]; p[2] = [-0.5, -0.45]; p[3] = [-0.6, -0.66]; p[4] = [-0.66, -0.86]; }
  else { p[1] = [-0.3, -0.22]; p[2] = [-0.5, -0.42]; p[3] = [-0.38, -0.62]; p[4] = [-0.15, -0.68]; }
  FING.forEach((f, i) => {
    const k = 5 + i * 4, [mx, my] = f.mcp;
    p[k] = [mx, my];
    if (up[i]) {
      let x = mx, y = my;
      f.seg.forEach((s, j) => { x += Math.sin(f.splay) * s; y -= Math.cos(f.splay) * s; p[k + 1 + j] = [x, y]; });
    } else {
      // folded toward the camera: the middle joint rises a little, the tip comes back down onto the palm
      p[k + 1] = [mx + 0.01, my - 0.22];
      p[k + 2] = [mx + 0.02, my - 0.12];
      p[k + 3] = [mx + 0.02, my + 0.06];
    }
  });
  // canonical hand points up; rotate so it points along `angle`
  const r = (angle - 90) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  return p.map(([x, y]) => {
    if (flip) x = -x;
    const rx = x * c + y * s, ry = -x * s + y * c;
    return { x: at[0] + rx * size, y: at[1] + ry * size, z: 0 };
  });
}

const FIST = { up: [0, 0, 0, 0], thumb: 'in' };
const TWO = { up: [1, 1, 0, 0], thumb: 'in' };
const PALM = { up: [1, 1, 1, 1], thumb: 'out' };

/**
 * The two hands of a seal, as the mirrored preview shows them. Hand A is on
 * the left of the picture. Positions are in palm lengths from the middle point.
 */
export const SEAL_HANDS = {
  snake: [{ ...FIST, flip: false, off: [0.48, 0] }, { ...FIST, flip: true, off: [-0.48, 0] }],
  bird: [{ ...PALM, flip: false, off: [0.8, 0], angle: 100 }, { ...PALM, flip: true, off: [-0.8, 0], angle: 80 }],
  ram: [{ ...TWO, flip: false, off: [0, -0.55] }, { ...FIST, flip: true, off: [0.05, 0.55], angle: 90 }],
  dog: [{ ...PALM, thumb: 'side', flip: false, off: [-0.35, -0.45], angle: 0 }, { ...FIST, flip: true, off: [0.2, 0.95] }],
  ox: [{ ...PALM, thumb: 'side', flip: false, off: [-0.45, -0.48], angle: 0 }, { ...PALM, thumb: 'side', flip: true, off: [0.45, 0.48], angle: 180 }],
  tiger: [{ ...TWO, flip: false, off: [0.6, 0] }, { ...TWO, flip: true, off: [-0.6, 0] }],
  release: [{ ...PALM, flip: false, off: [0, 0] }]
};

/** Landmarks for a seal: tilt (degrees) turns the whole pair, size is the palm length. */
export function sealHands(seal, { size = 0.12, at = [0.5, 0.55], tilt = 0 } = {}) {
  const t = tilt * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  return SEAL_HANDS[seal].map(h => {
    const [ox, oy] = h.off;
    const px = at[0] + (ox * c - oy * s) * size, py = at[1] + (ox * s + oy * c) * size;
    return makeHand({ ...h, angle: (h.angle ?? 90) - tilt, size, at: [px, py] });
  });
}
