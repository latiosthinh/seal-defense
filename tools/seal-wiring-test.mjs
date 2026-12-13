// Runs the game and the camera module together in Node with a fake camera and
// a fake hand tracker that plays a script of two-hand seals, then checks that
// the seals built the right sequence, Tiger cast the right skill, and the
// release sign and the quiet timeout clear a wrong sequence.
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
import { sealHands } from './seal-hands.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'www/index.html'), 'utf8');
const game = html.split('<script>')[1].split('</script>')[0];
const strip = s => s.replace(/^import [^;]*;$/gm, '').replace(/^export /gm, '');
const core = strip(fs.readFileSync(path.join(root, 'www/seal-core.js'), 'utf8'));
const gest = strip(fs.readFileSync(path.join(root, 'www/seal-gestures.js'), 'utf8'));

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
// the game rolls dice for spawns; seed them so every run plays the same battle
let seed = 12345; const SeededMath = Object.create(Math); SeededMath.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const sandbox = { document, console: { error: (...a) => errors.push(a.map(String).join(' ')), log: console.log },
  requestAnimationFrame: f => { queue.push(f); }, performance: { now: () => now }, setTimeout: f => { f(); return 1; }, clearTimeout() {},
  ResizeObserver: class { observe() {} }, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 2, isSecureContext: true, Math: SeededMath, JSON, Object, Array, Map, Set, String, Number, Promise, Error, MessageEvent: { prototype: {} } };
sandbox.window = sandbox;
let stopped = 0;
sandbox.navigator = { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop() { stopped++; } }] }) } };
vm.createContext(sandbox);
vm.runInContext(game, sandbox);
vm.runInContext(core + '\n' + gest, sandbox);

// a 640x480 camera: square-unit hands become image coordinates by x / (4/3)
const ASPECT = 4 / 3;
const cam = hands => hands.map(h => h.map(p => ({ x: p.x / ASPECT, y: p.y, z: 0 })));
const POSE = { none: [] };
for (const s of ['snake', 'bird', 'ram', 'dog', 'ox', 'tiger', 'release']) POSE[s] = cam(sealHands(s, { size: 0.13, at: [0.5 * ASPECT, 0.55] }));
POSE.apart = cam([sealHands('tiger', { size: 0.07, at: [0.25, 0.5] })[0], sealHands('tiger', { size: 0.07, at: [1.1, 0.5] })[1]]);
let script = [];
const video = els['#camBox'].querySelector('video');
Object.assign(video, { readyState: 4, currentTime: 0, videoWidth: 640, videoHeight: 480, play: async () => {} });
sandbox.__handLandmarkerLoader = async () => ({ detectForVideo: () => ({ landmarks: POSE[script.shift() || 'none'] }) });

const SW = sandbox.Spellwall;
const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 30; video.currentTime += 1 / 30; const q = queue; queue = []; for (const f of q) f(now); } };
els['#go'].onclick();
step(200);                                   // let the first wave arrive
els['#cam'].l.click();                       // turn the camera on
for (let i = 0; i < 5; i++) await Promise.resolve();
await new Promise(r => setImmediate(r));
const G = () => SW.state();
let fails = 0; const check = (ok, what) => { if (!ok) { fails++; console.log('FAIL', what); } };
check(SW.Input.list().includes('gesture'), 'gesture source registered');
// 30 frames a second: a 300 ms hold is 9 frames, so 14 frames confirms a seal
const play = (pose, n = 14) => { for (let i = 0; i < n; i++) script.push(pose); step(n); };
const gap = () => play('none', 4);

play('snake'); gap(); play('ram'); gap(); play('snake');
check(G().seals.join() === 'snake,ram,snake', 'Snake, Ram, Snake in order: ' + G().seals.join());
check(SW.current() === 'coldsnap', 'Cold Snap is ready');
check(/Cold Snap/.test(els['#camLabel'].textContent), 'label says Cold Snap is ready: ' + els['#camLabel'].textContent);
check(G().orbs.join() === 'quas,quas,quas', 'ready skill sets the orbs');
const before = G().cds.coldsnap;
play('tiger');
check(before === 0 && G().cds.coldsnap > 0, 'Tiger cast Cold Snap');
check(G().spent, 'sequence is spent after a cast');
play('tiger', 40);
check(G().cds.coldsnap > 0 && G().spent, 'holding Tiger does not cast twice');

// order matters: the same three seals in another order are a different skill or none
play('ram'); gap(); play('snake'); gap(); play('snake');
check(G().seals.join() === 'ram,snake', 'snake held across a short gap counts once: ' + G().seals.join());
play('none', 15); play('snake');
check(G().seals.join() === 'ram,snake,snake' && SW.current() === null, 'Ram, Snake, Snake is not a skill');
play('tiger');
check(G().seals.length === 3 && !G().spent, 'Tiger with no skill keeps the seals');
check(/order/.test(els['#camLabel'].textContent), 'label explains: ' + els['#camLabel'].textContent);

// one open hand held clears; a quick flash of it does not
play('release', 10);
check(G().seals.length === 3, 'a short open hand does not clear');
play('release', 30);
check(G().seals.length === 0, 'holding one open hand clears');

// a seal with hands far apart, or a flicker, adds nothing
play('apart', 20); play('ox', 3); play('none', 10);
check(G().seals.length === 0, 'hands apart and a flicker add nothing');

// a sliding window: four seals keep the last three
play('dog'); gap(); play('ox'); gap(); play('dog'); gap(); play('bird');
check(G().seals.join() === 'ox,dog,bird' && SW.current() === 'chaosmeteor', 'last three seals make Chaos Meteor: ' + G().seals.join());
// Chaos Meteor needs creeps on the field
for (let i = 0; i < 1800 && !(G().state === 'fight' && G().enemies.filter(e => e.hp > 0 && e.y > 0).length >= 3); i++) play('none', 1);
play('tiger');
check(G().cds.chaosmeteor > 0, 'Tiger cast Chaos Meteor: ' + els['#camLabel'].textContent);
play('snake');
check(G().seals.join() === 'snake', 'after a cast the next seal starts a new sequence');

// an unfinished sequence clears itself after a quiet spell
play('none', 30 * 7);
check(G().seals.length === 0, 'unfinished sequence clears after a few quiet seconds');

els['#cam'].l.click();
check(!SW.Input.list().includes('gesture') && stopped === 1, 'camera stops and source unregisters');
console.log(errors.length ? 'ERRORS ' + errors.slice(0, 3) : 'no errors');
console.log(fails ? `${fails} failed` : 'seal wiring: all passed');
process.exit(fails || errors.length ? 1 : 0);
