// Runs the game and the camera module together in Node with a fake camera and
// a fake seal detector that plays a script of seals, then checks that the
// seals built the right sequence, Tiger cast the right skill, and the clap
// and the quiet timeout clear a wrong sequence.
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'www/index.html'), 'utf8');
const game = html.split('<script>')[1].split('</script>')[0];
const strip = s => s.replace(/^import [^;]*;$/gm, '').replace(/^export /gm, '');
const core = strip(fs.readFileSync(path.join(root, 'www/seal-core.js'), 'utf8'));
const gest = strip(fs.readFileSync(path.join(root, 'www/seal-gestures.js'), 'utf8'));

const errors = [];
const ctx = new Proxy({}, { get(t, k) { if (k in t) return t[k]; if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} }); if (k === 'measureText') return t => ({ width: String(t).length * 8 }); return () => {}; }, set(t, k, v) { t[k] = v; return true; } });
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

// a fake detector that plays a script: each entry is a seal id, 'none',
// 'unsure' (a weak Ram), 'clap' or 'unknown'
const CLS = Object.fromEntries(['rat', 'ox', 'tiger', 'hare', 'dragon', 'snake', 'horse', 'ram', 'monkey', 'bird', 'dog', 'boar', 'clap', 'unknown'].map((k, i) => [k, i]));
const fake = what => {
  if (!what || what === 'none') return [];
  const cls = what === 'unsure' ? CLS.ram : CLS[what], score = what === 'unsure' ? 0.4 : 0.85;
  const scores = Array(16).fill(0.01); scores[cls] = score;
  return [{ box: [200, 150, 440, 400], score, cls, scores }];
};
let script = [];
const video = els['#camBox'].querySelector('video');
Object.assign(video, { readyState: 4, currentTime: 0, videoWidth: 640, videoHeight: 480, play: async () => {} });
let detections = 0;
sandbox.__sealDetectorLoader = async () => ({ detect: async () => { detections++; return fake(script.shift()); } });
const SW = sandbox.Spellwall;
const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve(); };
// 30 camera frames a second; the detector runs at most every 50 ms, so on every other frame
const step = async n => { for (let i = 0; i < n; i++) { now += 1000 / 30; video.currentTime += 1 / 30; const q = queue; queue = []; for (const f of q) f(now); await flush(); } };
els['#go'].onclick();
await step(200);                             // let the first wave arrive
els['#cam'].l.click();                       // turn the camera on
for (let i = 0; i < 5; i++) await Promise.resolve();
await new Promise(r => setImmediate(r));
const G = () => SW.state();
let fails = 0; const check = (ok, what) => { if (!ok) { fails++; console.log('FAIL', what); } };
check(SW.Input.list().includes('gesture'), 'gesture source registered');
// a detection every 66 ms: a 350 ms hold is 6 detections, so 16 frames (8 detections) confirm a seal
const play = async (what, frames = 16) => { for (let i = 0; i < frames; i++) script.push(what); await step(frames); script = []; };
const gap = () => play('none', 10);

await play('dog'); await gap(); await play('hare'); await gap(); await play('dog');
check(G().seals.join() === 'dog,hare,dog', 'Dog, Hare, Dog in order: ' + G().seals.join());
check(SW.current() === 'coldsnap', 'Cold Snap is ready');
check(/Cold Snap/.test(els['#camLabel'].textContent), 'label says Cold Snap is ready: ' + els['#camLabel'].textContent);
check(G().orbs.join() === 'quas,quas,quas', 'ready skill sets the orbs');
const before = G().cds.coldsnap;
await play('tiger', 24);
check(before === 0 && G().cds.coldsnap > 0, 'Tiger cast Cold Snap');
check(G().spent, 'sequence is spent after a cast');
await play('tiger', 60);
check(G().cds.coldsnap > 0 && G().spent, 'holding Tiger does not cast twice');

// order matters: the same three seals in another order are a different skill or none
await play('hare'); await gap(); await play('dog'); await play('none', 4); await play('dog');
check(G().seals.join() === 'hare,dog', 'Dog held across a short gap counts once: ' + G().seals.join());
await play('none', 20); await play('dog');
check(G().seals.join() === 'hare,dog,dog' && SW.current() === null, 'Hare, Dog, Dog is not a skill');
await play('tiger', 24);
check(G().seals.length === 3 && !G().spent, 'Tiger with no skill keeps the seals');
check(/order/.test(els['#camLabel'].textContent), 'label explains: ' + els['#camLabel'].textContent);

// a short Tiger flash does not cast: it needs a longer hold than other seals
await play('none', 10); await play('horse'); await gap(); await play('ox'); await gap(); await play('horse');
check(SW.current() === 'sunstrike', 'Horse, Ox, Horse readies Sun Strike: ' + G().seals.join());
await play('tiger', 12);
check(G().cds.sunstrike === 0, 'a Tiger shorter than its hold does not cast');

// a clap held clears; a quick clap does not
await play('none', 10); await play('clap', 16);
check(G().seals.length === 3, 'a short clap does not clear');
await play('clap', 40);
check(G().seals.length === 0, 'holding a clap clears');

// unsure readings, other hand shapes and a flicker add nothing
await play('unsure', 30); await play('unknown', 20); await play('ox', 4); await play('none', 20);
check(G().seals.length === 0, 'unsure, unknown and a flicker add nothing: ' + G().seals.join());

// a sliding window: four seals keep the last three
await play('bird'); await gap(); await play('snake'); await gap(); await play('ram'); await gap(); await play('horse');
check(G().seals.join() === 'snake,ram,horse' && SW.current() === 'chaosmeteor', 'last three seals make Chaos Meteor: ' + G().seals.join());
// Chaos Meteor needs creeps on the field
for (let i = 0; i < 1800 && !(G().state === 'fight' && G().enemies.filter(e => e.hp > 0 && e.y > 0).length >= 3); i++) await play('none', 1);
await play('tiger', 24);
check(G().cds.chaosmeteor > 0, 'Tiger cast Chaos Meteor: ' + els['#camLabel'].textContent);
await play('rat');
check(G().seals.join() === 'rat', 'after a cast the next seal starts a new sequence');

// an unfinished sequence clears itself after a quiet spell
await play('none', 30 * 7);
check(G().seals.length === 0, 'unfinished sequence clears after a few quiet seconds');

// practice borrows the camera: seals go to the listener, not the game
const heard = [];
SW.gestures.setListener(e => { if (e.fired) heard.push(e.fired); });
await play('monkey'); await gap(); await play('boar');
check(heard.join() === 'monkey,boar' && G().seals.length === 0, 'with a listener, seals go to practice: ' + heard.join());
SW.gestures.setListener(null);
await play('monkey');
check(G().seals.join() === 'monkey', 'without it, seals go back to the game');
check(detections > 100, 'detector ran ' + detections + ' times');

els['#cam'].l.click();
check(!SW.Input.list().includes('gesture') && stopped === 1, 'camera stops and source unregisters');
console.log(errors.length ? 'ERRORS ' + errors.slice(0, 3) : 'no errors');
console.log(fails ? `${fails} failed` : 'seal wiring: all passed');
process.exit(fails || errors.length ? 1 : 0);
