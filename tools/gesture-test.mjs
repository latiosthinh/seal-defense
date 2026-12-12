// Checks the hand pose rules in www/gesture-core.js with made-up hands.
import { classify, Stabilizer, DEFAULT_MAP, palmCenter } from '../www/gesture-core.js';

// Build a hand: wrist at the bottom, each finger a straight or curled chain of 4 points.
function hand(up, { tilt = 0, scale = 1 } = {}) {
  const lm = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.8, z: 0 }));
  const base = [[0.42, 0.62], [0.47, 0.6], [0.52, 0.61], [0.56, 0.64]];
  lm[1] = { x: 0.40, y: 0.74 }; lm[2] = { x: 0.36, y: 0.70 }; lm[3] = { x: 0.34, y: 0.66 }; lm[4] = { x: 0.33, y: 0.62 };
  base.forEach(([bx, by], f) => {
    const k = 5 + f * 4;
    lm[k] = { x: bx, y: by };
    if (up[f]) { lm[k + 1] = { x: bx, y: by - 0.07 }; lm[k + 2] = { x: bx, y: by - 0.12 }; lm[k + 3] = { x: bx, y: by - 0.16 }; }
    else { lm[k + 1] = { x: bx, y: by - 0.05 }; lm[k + 2] = { x: bx + 0.01, y: by - 0.01 }; lm[k + 3] = { x: bx + 0.005, y: by + 0.03 }; }
  });
  const c = Math.cos(tilt), s = Math.sin(tilt), o = lm[0];
  return lm.map(p => ({ x: o.x + ((p.x - o.x) * c - (p.y - o.y) * s) * scale, y: o.y + ((p.x - o.x) * s + (p.y - o.y) * c) * scale, z: 0 }));
}
const cases = [
  [[0, 0, 0, 0], 'fist'], [[1, 0, 0, 0], 'one'], [[1, 1, 0, 0], 'two'], [[1, 1, 1, 0], 'three'],
  [[1, 1, 1, 1], 'palm'], [[0, 1, 0, 0], 'other'], [[1, 0, 0, 1], 'other']
];
let fails = 0;
const check = (got, want, what) => { if (got !== want) { fails++; console.log('FAIL', what, 'got', got, 'want', want); } };
for (const [up, want] of cases)
  for (const tilt of [-0.5, 0, 0.5]) for (const scale of [0.6, 1, 1.4])
    check(classify(hand(up, { tilt, scale })), want, `${up} tilt ${tilt} scale ${scale}`);
check(classify(null), 'none', 'no hand');

// Holding a pose fires once; repeating needs another pose in between.
const st = new Stabilizer(3), seq = [];
const feed = (pose, n) => { for (let i = 0; i < n; i++) { const e = st.push(pose); if (e) seq.push(e); } };
feed('one', 10); feed('one', 5); feed('palm', 3); feed('one', 3); feed('two', 2); feed('three', 4); feed('fist', 3);
check(seq.join(','), 'one,palm,one,three,fist', 'stabilizer sequence');
check(JSON.stringify(DEFAULT_MAP.fist), '{"invoke":true}', 'fist casts');
const pc = palmCenter(hand([1, 1, 1, 1]));
check(pc.x > 0.4 && pc.x < 0.6 && pc.y > 0.6 && pc.y < 0.8, true, 'palm center');
console.log(fails ? `${fails} failed` : 'gesture rules: all passed');
process.exit(fails ? 1 : 0);
