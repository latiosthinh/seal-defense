// Checks the seal rules in www/seal-core.js with made-up hands: every seal at
// different sizes, tilts, places and camera shapes, with jitter on every point,
// plus the cases that must not count, and the hold-to-confirm tracker.
import { classifySeal, SealTracker, SEALS, CAST_SEAL, RELEASE } from '../www/seal-core.js';
import { sealHands, makeHand } from './seal-hands.mjs';

let fails = 0, runs = 0;
const check = (ok, what) => { runs++; if (!ok) { fails++; if (fails < 25) console.log('FAIL', what); } };

// seeded random, so a failure can be repeated
let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
const toCamera = (hands, aspect) => hands.map(h => h.map(p => ({ x: p.x / aspect, y: p.y, z: 0 })));
const jitter = (hands, amt) => hands.map(h => h.map(p => ({ x: p.x + (rnd() - 0.5) * amt, y: p.y + (rnd() - 0.5) * amt, z: 0 })));

const ALL = [...SEALS.map(s => s.id), RELEASE];
const confusion = {};
for (const seal of ALL)
  for (const aspect of [4 / 3, 16 / 9, 3 / 4])
    for (const size of [0.07, 0.12, 0.18])
      for (const tilt of [-15, 0, 15])
        for (let k = 0; k < 4; k++) {
          let hands = sealHands(seal, { size, tilt, at: [aspect * (0.4 + rnd() * 0.2), 0.45 + rnd() * 0.1] });
          hands = jitter(hands, size * 0.08);
          if (k % 2) hands.reverse();           // the tracker lists hands in any order
          const got = classifySeal(toCamera(hands, aspect), { aspect }).seal;
          if (got !== seal) confusion[seal + ' -> ' + got] = (confusion[seal + ' -> ' + got] || 0) + 1;
          check(got === seal, `${seal} aspect ${aspect.toFixed(2)} size ${size} tilt ${tilt}: got ${got}`);
        }

// Things that must not read as a seal
const cls = (hands, aspect = 1) => classifySeal(hands, { aspect }).seal;
check(cls([]) === 'none', 'no hands');
check(cls(null) === 'none', 'null hands');
check(cls([makeHand({ up: [0, 0, 0, 0], thumb: 'in' })]) === 'one-hand', 'one fist alone');
check(cls([makeHand({ up: [1, 1, 0, 0], thumb: 'in' })]) === 'one-hand', 'two fingers alone');
const far = [makeHand({ up: [1, 1, 0, 0], thumb: 'in', at: [0.2, 0.5], size: 0.08 }), makeHand({ up: [1, 1, 0, 0], thumb: 'in', flip: true, at: [0.8, 0.5], size: 0.08 })];
check(cls(far) === 'apart', 'tiger with hands far apart');
const odd = [makeHand({ up: [1, 0, 0, 0], at: [0.45, 0.5] }), makeHand({ up: [1, 0, 0, 0], flip: true, at: [0.57, 0.5] })];
check(cls(odd) === 'unknown', 'one finger each is not a seal');
const birdDown = sealHands('bird').map(h => h.map(p => ({ x: p.x, y: 1.1 - p.y })));
check(cls(birdDown) === 'unknown', 'open hands pointing down are not Bird');
const one = sealHands('snake')[0];
check(cls([one, one.map(p => ({ ...p, x: p.x + 0.002 }))]) === 'one-hand', 'a hand reported twice counts once');
check(classifySeal(sealHands('ox')).why === '', 'a seal has no hint');
check(/fist/.test(classifySeal([makeHand({ up: [0, 0, 0, 0] }), makeHand({ up: [1, 0, 0, 0], flip: true, at: [0.6, 0.5] })]).why), 'hint names the shapes');

// every seal pair is different, and only Tiger casts
check(new Set(SEALS.map(s => s.hands.slice().sort().join())).size === SEALS.length, 'seal shapes are all different');
check(SEALS.filter(s => s.id === CAST_SEAL).length === 1, 'one cast seal');
check(new Set(SEALS.map(s => s.key)).size === SEALS.length, 'keys are all different');

// Tracker: hold to confirm, ride out flicker, fire once, repeat after a break
{
  const tr = new SealTracker({ holdMs: 300, releaseHoldMs: 900, graceMs: 160, repeatMs: 400 });
  let t = 0; const out = [];
  const feed = (seal, ms, step = 33) => { for (let e = 0; e < ms; e += step) { t += step; const r = tr.push(seal, t); if (r.fired) out.push(r.fired); } };
  feed('snake', 200); check(out.length === 0, 'snake not yet confirmed at 200 ms');
  feed('snake', 150); check(out.join() === 'snake', 'snake confirmed after the hold');
  feed('snake', 2000); check(out.join() === 'snake', 'holding snake fires once');
  feed('unknown', 100); feed('snake', 400); check(out.join() === 'snake', 'a short dropout does not repeat snake');
  feed('ram', 400); check(out.join() === 'snake,ram', 'switching to ram fires ram');
  feed('none', 500); feed('ram', 400); check(out.join() === 'snake,ram,ram', 'ram again after dropping the hands');
  feed('tiger', 120); feed('unknown', 66); feed('tiger', 200); check(out.at(-1) === 'tiger', 'a flicker inside the hold keeps the hold going');
  feed('bird', 100); feed('none', 300); feed('bird', 100); check(out.at(-1) === 'tiger', 'two short bird glimpses do not add up');
  feed(RELEASE, 600); check(out.at(-1) !== RELEASE, 'release needs a longer hold');
  feed(RELEASE, 400); check(out.at(-1) === RELEASE, 'release after holding it');
  const p = []; tr.reset(); t = 0;
  for (let e = 0; e < 330; e += 30) { t += 30; p.push(tr.push('ox', t).progress); }
  check(p[0] < p[4] && p[4] < 1 && p.at(-1) === 1, 'progress climbs to 1');
}

if (Object.keys(confusion).length) console.log('confusions', confusion);
console.log(fails ? `${fails} of ${runs} failed` : `seal rules: all ${runs} passed`);
process.exit(fails ? 1 : 0);
