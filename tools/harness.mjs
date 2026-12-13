// A fake page for running the game and its camera modules in Node: canvas and
// DOM stubs, a fake camera (640x480 at 30 frames a second) and a fake seal
// detector that plays a script. Used by seal-wiring-test and practice-test.
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const strip = s => s.replace(/^import [^;]*;$/gm, '').replace(/^export /gm, '');

export async function makePage({ practice = false } = {}) {
  const html = read('www/index.html');
  const game = html.split('<script>')[1].split('</script>')[0];
  const errors = [];
  const ctx = new Proxy({}, { get(t, k) { if (k in t) return t[k]; if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} }); if (k === 'measureText') return t => ({ width: String(t).length * 8 }); return () => {}; }, set(t, k, v) { t[k] = v; return true; } });
  function el(id) {
    const e = { id, hidden: false, disabled: false, style: { setProperty(k, v) { this[k] = v; } }, dataset: {}, children: [], l: {}, attrs: {},
      classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle(c, on) { if (on === undefined ? !this.s.has(c) : on) this.s.add(c); else this.s.delete(c); }, contains(c) { return this.s.has(c); } },
      textContent: '', innerHTML: '', className: '', offsetWidth: 1, append(...c) { this.children.push(...c); }, replaceChildren(...c) { this.children = c; }, setAttribute(k, v) { this.attrs[k] = v; },
      addEventListener(t, f) { this.l[t] = f; }, removeEventListener() {}, getContext: () => ctx, getBoundingClientRect: () => ({ width: 412, height: 640 }),
      focus() {}, closest() { return null; }, cloneNode() { return el('c'); }, q: {} };
    e.querySelector = s => (e.q[s] ||= el(s)); e.parentElement = e; return e;
  }
  const els = {};
  const document = { querySelector: s => (els[s] ||= el(s)), querySelectorAll: () => [], createElement: t => el(t), addEventListener() {}, hidden: false };
  let queue = [], now = 0, intervals = [];
  // the game rolls dice for spawns; seed them so every run plays the same battle
  let seed = 12345; const SeededMath = Object.create(Math); SeededMath.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const keyListeners = [];
  const sandbox = { document, console: { error: (...a) => errors.push(a.map(String).join(' ')), log: console.log },
    requestAnimationFrame: f => { queue.push(f); }, performance: { now: () => now }, setTimeout: f => { f(); return 1; }, clearTimeout() {},
    setInterval: f => { intervals.push(f); return intervals.length; }, clearInterval: id => { if (id) intervals[id - 1] = null; },
    ResizeObserver: class { observe() {} }, localStorage: { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); } },
    addEventListener: (t, f) => { if (t === 'keydown') keyListeners.push(f); }, removeEventListener() {},
    devicePixelRatio: 2, isSecureContext: true, Math: SeededMath, JSON, Object, Array, Map, Set, String, Number, Promise, Error, MessageEvent: { prototype: {} } };
  sandbox.window = sandbox;
  const cam = { stopped: 0 };
  sandbox.navigator = { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop() { cam.stopped++; } }] }) } };
  vm.createContext(sandbox);
  vm.runInContext(game, sandbox);
  // modules share their exports at the top; each module's own code runs in a block
  let code = strip(read('www/seal-core.js')) + '\n{' + strip(read('www/seal-gestures.js')) + '\n}';
  if (practice) code = strip(read('www/practice-core.js')) + '\n' + code + '\n{' + strip(read('www/practice.js')) + '\n}';
  vm.runInContext(code, sandbox);

  // the fake detector: each script entry is a seal id, 'none', 'unsure' (a weak Ram), 'clap' or 'unknown'
  const CLS = Object.fromEntries(['rat', 'ox', 'tiger', 'hare', 'dragon', 'snake', 'horse', 'ram', 'monkey', 'bird', 'dog', 'boar', 'clap', 'unknown'].map((k, i) => [k, i]));
  const fake = what => {
    if (!what || what === 'none') return [];
    const cls = what === 'unsure' ? CLS.ram : CLS[what], score = what === 'unsure' ? 0.4 : 0.85;
    const scores = Array(16).fill(0.01); scores[cls] = score;
    return [{ box: [200, 150, 440, 400], score, cls, scores }];
  };
  const page = { sandbox, els, errors, cam, script: [], detections: 0, SW: sandbox.Spellwall, keyListeners, get now() { return now; } };
  const video = els['#camBox'].querySelector('video');
  Object.assign(video, { readyState: 4, currentTime: 0, videoWidth: 640, videoHeight: 480, play: async () => {} });
  sandbox.__sealDetectorLoader = async () => ({ detect: async () => { page.detections++; return fake(page.script.shift()); } });
  const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve(); };
  // 30 camera frames a second; the detector runs at most every 50 ms, so on every other frame
  page.step = async n => {
    for (let i = 0; i < n; i++) {
      now += 1000 / 30; video.currentTime += 1 / 30;
      const q = queue; queue = []; for (const f of q) f(now);
      if (i % 8 === 0) for (const f of intervals) if (f) f();
      await flush();
    }
  };
  // a detection every 66 ms: a 350 ms hold is 6 detections, so 16 frames (8 detections) confirm a seal
  page.play = async (what, frames = 16) => { for (let i = 0; i < frames; i++) page.script.push(what); await page.step(frames); page.script = []; };
  page.gap = () => page.play('none', 10);
  page.settle = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); await new Promise(r => setImmediate(r)); };
  return page;
}
