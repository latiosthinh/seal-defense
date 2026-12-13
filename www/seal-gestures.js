/* Camera hand seals for Spellwall.
   MediaPipe Hand Landmarker finds up to two hands, seal-core.js reads which
   seal they make, and a hold-to-confirm tracker turns each held seal into one
   request through the game's input layer (source id 'gesture'):

     Snake, Bird, Ram, Dog, Ox     add that seal to the sequence
     Tiger                         cast the skill the three seals spell
     one open hand, held ~1 s      clear the sequence

   An unfinished sequence also clears itself after a few seconds without a
   new seal. The library files load from ./vendor (made by `npm run vendor`),
   and from the public CDN if those are missing. */
import { classifySeal, SealTracker, SEALS, CAST_SEAL, RELEASE } from './seal-core.js';

const MP_VER = '1.4.0';
const SOURCES = [
  { lib: './vendor/mediapipe/vision_bundle.mjs', wasm: './vendor/mediapipe/wasm', model: './vendor/models/hand_landmarker.task' },
  { lib: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/vision_bundle.mjs`,
    wasm: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/wasm`,
    model: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task' }
];
const IDLE_CLEAR_MS = 6000;
const NAME = Object.fromEntries(SEALS.map(s => [s.id, s.name]));
NAME[RELEASE] = 'Release';
const STATE_TITLE = { none: 'No hands', 'one-hand': 'One hand', apart: 'Hands apart', unknown: 'Not a seal' };
const TOKEN_COL = { F: '#ff8a3a', T2: '#7fd6ff', PU: '#e8c46a', PS: '#6fd08c', X: '#9a8a6a' };
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];

const SW = window.Spellwall;
const $ = s => document.querySelector(s);
const btn = $('#cam'), box = $('#camBox'), video = box.querySelector('video'), cv = box.querySelector('canvas'), label = $('#camLabel');
const cx = cv.getContext('2d');
const tracker = new SealTracker();
const skillName = id => (SW.skills.find(s => s.id === id) || {}).name || id;
let landmarker = null, loading = null, stream = null, running = false, emit = null, lastT = -1, flashT = 0, lastAct = 0;

async function loadFrom(src) {
  const { FilesetResolver, HandLandmarker } = await import(src.lib);
  const files = await FilesetResolver.forVisionTasks(src.wasm);
  const make = delegate => HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: src.model, delegate },
    runningMode: 'VIDEO', numHands: 2,
    minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5
  });
  try { return await make('GPU'); } catch (e) { return make('CPU'); }
}
async function load() {
  let err;
  for (const s of SOURCES) { try { return await loadFrom(s); } catch (e) { err = e; } }
  throw err;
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
  else say(r.spell ? skillName(r.spell) + ' ready: Tiger' : NAME[seal] + ' ✓', 900);
}

function draw(hands, read, tr) {
  const w = cv.width = video.videoWidth || 320, h = cv.height = video.videoHeight || 240;
  cx.clearRect(0, 0, w, h);
  hands.forEach((lm, i) => {
    const sh = read.shapes[i];
    cx.lineWidth = Math.max(2, w / 160); cx.strokeStyle = TOKEN_COL[sh ? sh.token : 'X'];
    cx.beginPath(); for (const [a, b] of BONES) { cx.moveTo(lm[a].x * w, lm[a].y * h); cx.lineTo(lm[b].x * w, lm[b].y * h); } cx.stroke();
    cx.fillStyle = '#fff'; for (const p of lm) { cx.beginPath(); cx.arc(p.x * w, p.y * h, w / 120, 0, 6.283); cx.fill(); }
  });
  if (tr.candidate && tr.progress > 0) {
    const s = SEALS.find(x => x.id === tr.candidate);
    cx.fillStyle = tr.candidate === RELEASE ? '#e8c46a' : s && s.id === CAST_SEAL ? '#ff5b3a' : '#7fd6ff';
    cx.fillRect(0, h - h / 24, w * tr.progress, h / 24);
  }
}

function readout(read, tr) {
  const st = SW.state(), cur = SW.current(), seal = tr.candidate;
  let title, hint;
  if (seal) {
    title = NAME[seal];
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

function tick() {
  if (!running) return;
  if (video.readyState >= 2 && video.currentTime !== lastT) {
    lastT = video.currentTime;
    let hands = [];
    try { const res = landmarker.detectForVideo(video, performance.now()); hands = res.landmarks || []; } catch (e) { console.error(e); }
    const aspect = video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 4 / 3;
    const read = classifySeal(hands, { aspect });
    const now = performance.now(), tr = tracker.push(read.seal, now);
    draw(hands, read, tr);
    if (tr.fired) fire(tr.fired);
    // an unfinished sequence clears itself after a quiet spell
    const st = SW.state();
    if (emit && st && st.seals.length && !st.spent && !SW.current() && now - lastAct > IDLE_CLEAR_MS) {
      lastAct = now; emit({ clear: true }); say('Seals cleared', 900);
    }
    readout(read, tr);
  }
  requestAnimationFrame(tick);
}

async function start() {
  if (running) return;
  if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    box.hidden = false; say('Camera needs the app, https or localhost');
    SW.setSeen({ title: 'No camera here', hint: 'The camera works in the Android app, on localhost or on an https page.' });
    return;
  }
  box.hidden = false; btn.setAttribute('aria-pressed', 'true'); say('Starting camera…');
  SW.setSeen({ title: 'Starting…', hint: 'Allow the camera when asked.' });
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } }, audio: false });
    video.srcObject = stream; await video.play();
    say('Loading hand tracking…');
    landmarker = landmarker || await (loading = loading || (window.__handLandmarkerLoader || load)());
  } catch (e) {
    console.error(e); stop(true);
    box.hidden = false;
    const msg = e && e.name === 'NotAllowedError' ? 'Camera permission denied' : e && e.name === 'NotFoundError' ? 'No camera found' : 'Hand tracking failed to load';
    say(msg); SW.setSeen({ title: msg, hint: 'You can still play with the seal buttons or the keyboard.' });
    return;
  }
  tracker.reset(); lastT = -1; lastAct = performance.now(); running = true;
  SW.Input.register({ id: 'gesture', start(e) { emit = e; }, stop() { emit = null; } });
  requestAnimationFrame(tick);
}

function stop(keepBox) {
  running = false;
  SW.Input.unregister('gesture');
  if (stream) { for (const t of stream.getTracks()) t.stop(); stream = null; }
  video.srcObject = null; btn.setAttribute('aria-pressed', 'false');
  if (!keepBox) box.hidden = true;
  SW.setSeen({ title: 'Camera off', hint: 'Start the camera to use hand seals' });
}

btn.addEventListener('click', () => (running ? stop() : start()));
document.addEventListener('visibilitychange', () => { if (document.hidden && running) stop(); });
SW.gestures = { start, stop, tracker };
