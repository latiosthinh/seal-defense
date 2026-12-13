/* Camera hand seals for Spellwall.
   The seal detector (seal-detector.js) reads each camera frame, seal-core.js
   picks the seal and a hold-to-confirm tracker turns each held seal into one
   request through the game's input layer (source id 'gesture'):

     any of the eleven seals       add that seal to the sequence
     Tiger                         cast the skill the three seals spell
     palms clapped flat, ~1 s      clear the sequence

   An unfinished sequence also clears itself after a few seconds without a
   new seal. Practice mode borrows the camera with setListener(): while a
   listener is set, seals go to it and not to the game. */
import { readSeal, SealTracker, SEALS, CAST_SEAL, RELEASE, nameOf } from './seal-core.js';

const IDLE_CLEAR_MS = 6000;
const MIN_GAP_MS = 50;                 // at most ~20 detections a second
const STATE_TITLE = { none: 'No hands', unsure: 'Not sure', unknown: 'Not a seal' };
const COLOR = Object.fromEntries((window.Spellwall.sealInfo || []).map(s => [s.id, s.color]));

const SW = window.Spellwall;
const $ = s => document.querySelector(s);
const btn = $('#cam'), box = $('#camBox'), video = box.querySelector('video'), cv = box.querySelector('canvas'), label = $('#camLabel');
const cx = cv.getContext('2d');
const tracker = new SealTracker();
const skillName = id => (SW.skills.find(s => s.id === id) || {}).name || id;
let detector = null, loading = null, stream = null, running = false, emit = null, lastT = -1, lastRun = 0, flashT = 0, lastAct = 0;
let listener = null, busy = false, last = null;

async function load() {
  if (window.__sealDetectorLoader) return window.__sealDetectorLoader();
  const { createDetector } = await import('./seal-detector.js');
  return createDetector();
}

function say(txt, hold) { label.textContent = txt; if (hold) flashT = performance.now() + hold; }

function fire(seal) {
  if (!emit) return;
  lastAct = performance.now();
  if (seal === RELEASE) { emit({ clear: true }); say('Seals cleared', 900); return; }
  const r = emit(seal === CAST_SEAL ? { invoke: true } : { seal }) || {};
  if (seal === CAST_SEAL) {
    say(r.ok ? 'Cast!' : r.reason === 'cooldown' ? 'Recharging' : r.reason === 'no-seals' ? 'Make 3 seals first'
      : r.reason === 'no-skill' ? 'No skill in that order' : r.reason === 'no-target' ? 'No target' : 'Not now', 900);
  } else if (!r.ok) say('Not now', 700);
  else say(r.spell ? skillName(r.spell) + ' ready: Tiger' : nameOf(seal) + ' ✓', 900);
}

/* The box the detector found, its seal and score, and the hold bar. The canvas
   is mirrored like the video, so text is flipped back to read normally. */
function draw(read, tr) {
  const w = cv.width = video.videoWidth || 320, h = cv.height = video.videoHeight || 240;
  cx.clearRect(0, 0, w, h);
  const d = read.det;
  if (d) {
    const id = read.guess || read.seal, sure = read.seal === id;
    const col = sure ? (id === RELEASE ? '#e8c46a' : COLOR[id] || '#7fd6ff') : '#9a8a6a';
    const [x0, y0, x1, y1] = d.box;
    cx.lineWidth = Math.max(2, w / 160); cx.strokeStyle = col; cx.setLineDash(sure ? [] : [w / 60, w / 90]);
    cx.strokeRect(x0, y0, x1 - x0, y1 - y0); cx.setLineDash([]);
    const txt = (read.seal === 'unknown' ? '?' : nameOf(id)) + ' ' + Math.round(read.score * 100) + '%';
    const fs = Math.max(12, w / 22);
    cx.save(); cx.scale(-1, 1); cx.font = `700 ${fs}px sans-serif`;
    const tw = cx.measureText(txt).width + fs * 0.6, lx = -x1, ly = Math.max(0, y0 - fs * 1.3);
    cx.fillStyle = col; cx.fillRect(lx, ly, tw, fs * 1.3);
    cx.fillStyle = '#140f0a'; cx.fillText(txt, lx + fs * 0.3, ly + fs);
    cx.restore();
  }
  if (tr.candidate && tr.progress > 0) {
    cx.fillStyle = tr.candidate === RELEASE ? '#e8c46a' : tr.candidate === CAST_SEAL ? '#ff5b3a' : COLOR[tr.candidate] || '#7fd6ff';
    cx.fillRect(0, h - h / 24, w * tr.progress, h / 24);
  }
}

function readout(read, tr) {
  const st = SW.state(), cur = SW.current(), seal = tr.candidate;
  let title, hint;
  if (seal) {
    title = nameOf(seal);
    hint = tr.progress < 1 ? 'Hold it…'
      : seal === RELEASE ? 'Cleared'
      : seal === CAST_SEAL ? 'Cast'
      : cur && !st.spent ? skillName(cur) + ' ready: make Tiger to cast' : 'Got it: make the next seal';
  } else {
    title = STATE_TITLE[read.seal] || 'Not a seal';
    hint = read.why;
  }
  SW.setSeen({ seal: seal && seal !== RELEASE ? seal : null, title, hint, progress: seal ? tr.progress : 0 });
  if (performance.now() > flashT) label.textContent = seal ? title + (tr.progress < 1 ? ' · hold' : '') : title;
}

async function step() {
  busy = true;
  let dets = [];
  try { dets = await detector.detect(video); } catch (e) { console.error(e); }
  busy = false;
  if (!running) return;
  const read = readSeal(dets), now = performance.now(), tr = tracker.push(read.seal, now);
  last = { read, tr };
  draw(read, tr);
  if (listener) { listener({ read, tr, fired: tr.fired, t: now }); return; }
  if (tr.fired) fire(tr.fired);
  // an unfinished sequence clears itself after a quiet spell
  const st = SW.state();
  if (emit && st && st.seals.length && !st.spent && !SW.current() && now - lastAct > IDLE_CLEAR_MS) {
    lastAct = now; emit({ clear: true }); say('Seals cleared', 900);
  }
  readout(read, tr);
}

function tick() {
  if (!running) return;
  const now = performance.now();
  if (!busy && video.readyState >= 2 && video.currentTime !== lastT && now - lastRun >= MIN_GAP_MS) {
    lastT = video.currentTime; lastRun = now;
    step().catch(e => { busy = false; console.error(e); });
  }
  requestAnimationFrame(tick);
}

async function start() {
  if (running) return true;
  if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    box.hidden = false; say('Camera needs the app, https or localhost');
    SW.setSeen({ title: 'No camera here', hint: 'The camera works in the Android app, on localhost or on an https page.' });
    return false;
  }
  box.hidden = false; btn.setAttribute('aria-pressed', 'true'); say('Starting camera…');
  SW.setSeen({ title: 'Starting…', hint: 'Allow the camera when asked.' });
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    video.srcObject = stream; await video.play();
    say('Loading the seal reader…');
    detector = detector || await (loading = loading || load());
  } catch (e) {
    console.error(e); loading = null; stop(true);
    box.hidden = false;
    const msg = e && e.name === 'NotAllowedError' ? 'Camera permission denied' : e && e.name === 'NotFoundError' ? 'No camera found' : 'The seal reader failed to load';
    say(msg); SW.setSeen({ title: msg, hint: 'You can still play with the seal buttons or the keyboard.' });
    return false;
  }
  tracker.reset(); lastT = -1; lastRun = 0; lastAct = performance.now(); running = true; busy = false;
  SW.Input.register({ id: 'gesture', start(e) { emit = e; }, stop() { emit = null; } });
  say('Show a seal');
  requestAnimationFrame(tick);
  return true;
}

function stop(keepBox) {
  running = false;
  SW.Input.unregister('gesture');
  if (stream) { for (const t of stream.getTracks()) t.stop(); stream = null; }
  video.srcObject = null; btn.setAttribute('aria-pressed', 'false');
  if (!keepBox) box.hidden = true;
  SW.setSeen({ title: 'Camera off', hint: 'Start the camera to use hand seals' });
  if (listener) listener({ stopped: true });
}

/** Practice mode: send every reading to fn instead of the game (null to give it back). */
function setListener(fn) { listener = fn || null; tracker.reset(); }

btn.addEventListener('click', () => (running ? stop() : start()));
document.addEventListener('visibilitychange', () => { if (document.hidden && running) stop(); });
SW.gestures = { start, stop, tracker, setListener, get running() { return running; }, get last() { return last; } };
