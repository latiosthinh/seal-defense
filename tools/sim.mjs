// Plays the game headless for up to 25 minutes of game time with one input
// policy (book, exact, seals, spam or target) and prints how far it got.
// Usage: SEED=7 node tools/sim.mjs book
import { install, loadGame } from './globals.mjs';
const errors = []; let calls = 0;
const ctxProxy = new Proxy({}, { get(t, k) { if (k in t) return t[k]; if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} }); return (...a) => { calls++; if ((k==='ellipse' && (a[2]<0||a[3]<0)) || (k==='arc' && a[2]<0) || (k==='createRadialGradient' && (a[2]<0||a[5]<0))) errors.push('negative radius in '+k); for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) errors.push('non-finite arg to ' + String(k)); }; }, set(t, k, v) { t[k] = v; return true; } });
function el(id) {
  const e = { id, hidden: false, style: { setProperty() {} }, dataset: {}, children: [], classList: { add() {}, remove() {}, toggle() {} },
    textContent: '', innerHTML: '', className: '', offsetWidth: 1, append(...c) { this.children.push(...c); }, setAttribute() {}, addEventListener(t, f) { (this.l ||= {})[t] = f; }, removeEventListener() {},
    getContext: () => ctxProxy, getBoundingClientRect: () => ({ width: 412, height: 640 }), focus() {}, querySelector: s => el(s), cloneNode() { return el('c'); }, closest(s) { return s === '.ab' && this.dataset.id ? this : null; } };
  e.parentElement = e; return e;
}
const els = {};
const document = { querySelector: s => (els[s] ||= el(s)), querySelectorAll: () => [], createElement: t => el(t), addEventListener() {}, hidden: false, documentElement: {} };
let rafCb = null, now = 0;
// SEED=n makes the run repeatable, so two versions of the game can be compared
let seed = +process.env.SEED || 0; const SimMath = { random: Math.random };
if (seed) Math.random = SimMath.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const sandbox = { document,
  requestAnimationFrame: f => { rafCb = f; }, performance: { now: () => now }, setTimeout: (f) => { f(); return 1; }, clearTimeout() {},
  setInterval: () => 0, clearInterval() {},
  ResizeObserver: class { observe() {} }, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 2, matchMedia: undefined, navigator: {} };
console.error = (...a) => errors.push(a.map(String).join(' '));
install(sandbox);
await loadGame();
const SW = globalThis.Spellwall;
els['#go'].onclick();
const ids = SW.abilities; let maxWave = 0, casts = {}, step = 1000 / 60;
const policy = process.argv.slice(2).find(a => !a.endsWith('.html')) || 'book';
for (let i = 0; i < 60 * 60 * 25; i++) {
  now += step; rafCb(now);
  const G = SW.state();
  if (G.hold) { els['#blesslist'].children[0].onclick(); }
  if (policy === 'spam' && i % 20 === 0) for (const id of ids) { const r = SW.castAbility(id); if (r.ok) casts[id] = (casts[id] || 0) + 1; }
  if (policy === 'target' && i % 30 === 0) { const r = SW.castAbility(ids[i/30 % ids.length], { target: { x: 200, y: 300 } }); if (r.ok) casts.t = (casts.t||0)+1; }
  // seals: random seal steps, Tiger every fourth; the sequence decides what (if anything) is cast
  if (policy === 'seals' && i % 25 === 0) { const k = (i / 25) % 4; const steps = SW.seals.filter(x => x !== 'tiger'); if (k < 3) SW.addSeal(steps[Math.floor(SimMath.random() * steps.length)]); else { const id = SW.current(); const r = SW.addSeal('tiger'); if (r.ok) casts[id] = (casts[id] || 0) + 1; } }
  // exact: spell each skill seal by seal, then Tiger
  if (policy === 'exact' && i % 30 === 0) { const id = ids[Math.floor(i / 120) % ids.length], k = (i / 30) % 4; if (k < 3) SW.addSeal(SW.recipes[id][k]); else { if (SW.current() !== id) errors.push('sequence for ' + id + ' gave ' + SW.current()); const r = SW.invoke(); if (r.ok) casts[id] = (casts[id] || 0) + 1; } }
  if (policy === 'book' && i % 40 === 0) { const id = ids[(i / 40) % ids.length]; SW.loadRecipe(id); const r = SW.invoke(); if (r.ok) casts[id] = (casts[id] || 0) + 1; }
  maxWave = Math.max(maxWave, G.wave);
  if (G.state === 'over') { console.log('game over at frame', i, 'wave', G.wave, 'score', G.score); break; }
  if (errors.length > 5) break;
}
const G = SW.state();
console.log(JSON.stringify({ policy, maxWave, state: G.state, wall: Math.round(G.wall), score: G.score, enemies: G.enemies.length, parts: G.parts.length, fx: G.fx.length, casts, calls }));
console.log('ERRORS', errors.slice(0, 6));
if (errors.length) process.exitCode = 1;
