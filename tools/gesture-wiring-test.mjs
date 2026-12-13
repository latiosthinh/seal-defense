// Runs the game and the camera module together in Node with a fake camera and
// a fake hand tracker that plays a script of hand poses, then checks that the
// poses added the right orbs and cast the right spell.
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'www/index.html'), 'utf8');
const game = html.split('<script>')[1].split('</script>')[0];
const strip = s => s.replace(/^import .*$/m, '').replace(/^export /gm, '');
const core = strip(fs.readFileSync(path.join(root, 'www/gesture-core.js'), 'utf8'));
const gest = strip(fs.readFileSync(path.join(root, 'www/gestures.js'), 'utf8'));

const errors = [];
const ctx = new Proxy({}, { get(t, k) { if (k in t) return t[k]; if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} }); return () => {}; }, set(t, k, v) { t[k] = v; return true; } });
function el(id) {
  const e = { id, hidden: false, style: { setProperty() {} }, dataset: {}, children: [], classList: { add() {}, remove() {}, toggle() {} }, l: {}, attrs: {},
    textContent: '', innerHTML: '', className: '', offsetWidth: 1, append(...c) { this.children.push(...c); }, setAttribute(k, v) { this.attrs[k] = v; },
    addEventListener(t, f) { this.l[t] = f; }, removeEventListener() {}, getContext: () => ctx, getBoundingClientRect: () => ({ width: 412, height: 640 }),
    focus() {}, closest() { return null; }, cloneNode() { return el('c'); }, q: {} };
  e.querySelector = s => (e.q[s] ||= el(s)); e.parentElement = e; return e;
}
const els = {};
const document = { querySelector: s => (els[s] ||= el(s)), querySelectorAll: () => [], createElement: t => el(t), addEventListener() {}, hidden: false };
let queue = [], now = 0;
const sandbox = { document, console: { error: (...a) => errors.push(a.map(String).join(' ')), log: console.log },
  requestAnimationFrame: f => { queue.push(f); }, performance: { now: () => now }, setTimeout: f => { f(); return 1; }, clearTimeout() {},
  ResizeObserver: class { observe() {} }, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 2, isSecureContext: true, Math, JSON, Object, Array, Map, Set, String, Number, Promise, Error, MessageEvent: { prototype: {} } };
sandbox.window = sandbox;
let stopped = 0;
sandbox.navigator = { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop() { stopped++; } }] }) } };
vm.createContext(sandbox);
vm.runInContext(game, sandbox);
vm.runInContext(core + '\n' + gest, sandbox);

// made-up hand, same builder as gesture-test
function hand(up) {
  const lm = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.8, z: 0 }));
  [[0.42, 0.62], [0.47, 0.6], [0.52, 0.61], [0.56, 0.64]].forEach(([bx, by], f) => {
    const k = 5 + f * 4; lm[k] = { x: bx, y: by };
    if (up[f]) { lm[k + 1] = { x: bx, y: by - 0.07 }; lm[k + 2] = { x: bx, y: by - 0.12 }; lm[k + 3] = { x: bx, y: by - 0.16 }; }
    else { lm[k + 1] = { x: bx, y: by - 0.05 }; lm[k + 2] = { x: bx + 0.01, y: by - 0.01 }; lm[k + 3] = { x: bx + 0.005, y: by + 0.03 }; }
  });
  return lm;
}
const POSE = { none: null, fist: hand([0, 0, 0, 0]), one: hand([1, 0, 0, 0]), two: hand([1, 1, 0, 0]), three: hand([1, 1, 1, 0]), palm: hand([1, 1, 1, 1]) };
let script = [];
const video = els['#camBox'].querySelector('video');
Object.assign(video, { readyState: 4, currentTime: 0, videoWidth: 640, videoHeight: 480, play: async () => {} });
sandbox.__handLandmarkerLoader = async () => ({ detectForVideo: () => { const p = script.shift() || 'none'; return { landmarks: POSE[p] ? [POSE[p]] : [] }; } });

const SW = sandbox.Spellwall;
const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; video.currentTime += 1 / 60; const q = queue; queue = []; for (const f of q) f(now); } };
els['#go'].onclick();
step(400);                                   // let the first wave arrive
els['#cam'].l.click();                       // turn gestures on
for (let i = 0; i < 5; i++) await Promise.resolve();
await new Promise(r => setImmediate(r));
const G = () => SW.state();
let fails = 0; const check = (ok, what) => { if (!ok) { fails++; console.log('FAIL', what); } };
check(SW.Input.list().includes('gesture'), 'gesture source registered');
const play = (pose, n) => { for (let i = 0; i < n; i++) script.push(pose); step(n); };
play('three', 8); play('palm', 8); play('three', 8); play('one', 8);
check(G().orbs.join() === 'exort,exort,quas', 'orbs from fingers: ' + G().orbs.join());
check(els['#camLabel'].textContent !== '', 'label shows pose');
play('palm', 8);
const cdBefore = G().cds.forgespirit;
play('fist', 8);
check(cdBefore === 0 && G().cds.forgespirit > 0, 'fist cast Forge Spirit');
play('fist', 30);
check(G().cds.forgespirit > 0, 'holding the fist does not recast');
play('none', 8); play('two', 2); play('none', 8);
check(G().orbs.join() === 'exort,exort,quas', 'a brief flicker adds nothing');
els['#cam'].l.click();
check(!SW.Input.list().includes('gesture') && stopped === 1, 'camera stops and source unregisters');
console.log(errors.length ? 'ERRORS ' + errors.slice(0, 3) : 'no errors');
console.log(fails ? `${fails} failed` : 'gesture wiring: all passed');
process.exit(fails || errors.length ? 1 : 0);
