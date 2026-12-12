/* Camera hand gestures for Spellwall.
   Uses MediaPipe Hand Landmarker to find one hand, turns its pose into input
   requests and sends them through the game's input layer (source id 'gesture').

     1 finger up (index)          Frost orb
     2 fingers (index, middle)     Thorn orb
     3 fingers (index to ring)     Flame orb
     open palm                     aim: where your palm is, the spell lands
     fist                          cast the spell your three orbs make

   The library files load from ./vendor (made by `npm run vendor`), and from the
   public CDN if those are missing. */
import { classify, palmCenter, Stabilizer, DEFAULT_MAP } from './gesture-core.js';

const MP_VER = '1.4.0';
const SOURCES = [
  { lib: './vendor/mediapipe/vision_bundle.mjs', wasm: './vendor/mediapipe/wasm', model: './vendor/models/hand_landmarker.task' },
  { lib: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/vision_bundle.mjs`,
    wasm: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/wasm`,
    model: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task' }
];
const NAMES = { one: '1 finger', two: '2 fingers', three: '3 fingers', palm: 'Palm: aim', fist: 'Fist: cast', other: '…', none: 'Show your hand' };
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];

const SW = window.Spellwall;
const $ = s => document.querySelector(s);
const btn = $('#cam'), box = $('#camBox'), video = box.querySelector('video'), cv = box.querySelector('canvas'), label = $('#camLabel');
const cx = cv.getContext('2d');
const stab = new Stabilizer(5);
let landmarker = null, loading = null, stream = null, running = false, emit = null, lastT = -1, aim = null, flashT = 0;

async function loadFrom(src) {
  const { FilesetResolver, HandLandmarker } = await import(src.lib);
  const files = await FilesetResolver.forVisionTasks(src.wasm);
  const make = delegate => HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: src.model, delegate },
    runningMode: 'VIDEO', numHands: 1,
    minHandDetectionConfidence: 0.6, minHandPresenceConfidence: 0.6, minTrackingConfidence: 0.5
  });
  try { return await make('GPU'); } catch (e) { return make('CPU'); }
}
async function load() {
  let err;
  for (const s of SOURCES) { try { return await loadFrom(s); } catch (e) { err = e; } }
  throw err;
}

function say(txt, hold) { label.textContent = txt; if (hold) flashT = performance.now() + hold; }

function toGame(p) {
  const v = SW.view(), x = (1 - p.x) * v.VW, top = v.HZ + 20, bot = v.wallY - 40;
  return { x: Math.max(10, Math.min(v.VW - 10, x)), y: Math.max(top, Math.min(bot, top + p.y * (bot - top))) };
}

function fire(pose, lm) {
  const req = DEFAULT_MAP[pose]; if (!req || !emit) return;
  const r = emit(req.invoke ? { invoke: true, target: aim || (lm ? toGame(palmCenter(lm)) : undefined) } : { ...req }) || {};
  if (req.orb) say(r.ok ? req.orb[0].toUpperCase() + req.orb.slice(1) + ' orb' : 'Not now', 700);
  else if (r.ok) { say('Cast!', 700); aim = null; }
  else say(r.reason === 'no-orbs' ? 'Mix 3 orbs' : r.reason === 'cooldown' ? 'Recharging' : r.reason === 'no-target' ? 'No target' : 'Not now', 800);
}

function draw(lm, pose) {
  const w = cv.width = video.videoWidth || 320, h = cv.height = video.videoHeight || 240;
  cx.clearRect(0, 0, w, h);
  if (!lm) return;
  cx.lineWidth = Math.max(2, w / 160); cx.strokeStyle = pose === 'fist' ? '#ff8a3a' : pose === 'palm' ? '#e8c46a' : '#7fd6ff';
  cx.beginPath(); for (const [a, b] of BONES) { cx.moveTo(lm[a].x * w, lm[a].y * h); cx.lineTo(lm[b].x * w, lm[b].y * h); } cx.stroke();
  cx.fillStyle = '#fff'; for (const p of lm) { cx.beginPath(); cx.arc(p.x * w, p.y * h, w / 110, 0, 6.283); cx.fill(); }
}

function tick() {
  if (!running) return;
  if (video.readyState >= 2 && video.currentTime !== lastT) {
    lastT = video.currentTime;
    let lm = null;
    try { const res = landmarker.detectForVideo(video, performance.now()); lm = res.landmarks && res.landmarks[0]; } catch (e) { console.error(e); }
    const pose = classify(lm);
    if (pose === 'palm' && lm) aim = toGame(palmCenter(lm));
    SW.setAim(pose === 'palm' ? aim : null);
    draw(lm, pose);
    const ev = stab.push(pose);
    if (ev) fire(ev, lm);
    if (performance.now() > flashT) say(NAMES[pose] || '');
  }
  requestAnimationFrame(tick);
}

async function start() {
  if (running) return;
  if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    box.hidden = false; say('Camera needs the app, https or localhost'); return;
  }
  box.hidden = false; btn.setAttribute('aria-pressed', 'true'); say('Starting camera…');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    video.srcObject = stream; await video.play();
    say('Loading hand tracking…');
    landmarker = landmarker || await (loading = loading || (window.__handLandmarkerLoader || load)());
  } catch (e) {
    console.error(e); stop(true);
    box.hidden = false;
    say(e && e.name === 'NotAllowedError' ? 'Camera permission denied' : e && e.name === 'NotFoundError' ? 'No camera found' : 'Hand tracking failed to load');
    return;
  }
  stab.reset(); aim = null; lastT = -1; running = true;
  SW.Input.register({ id: 'gesture', start(e) { emit = e; }, stop() { emit = null; } });
  requestAnimationFrame(tick);
}

function stop(keepBox) {
  running = false;
  SW.Input.unregister('gesture'); SW.setAim(null);
  if (stream) { for (const t of stream.getTracks()) t.stop(); stream = null; }
  video.srcObject = null; btn.setAttribute('aria-pressed', 'false');
  if (!keepBox) box.hidden = true;
}

btn.addEventListener('click', () => (running ? stop() : start()));
document.addEventListener('visibilitychange', () => { if (document.hidden && running) stop(); });
SW.gestures = { start, stop, map: DEFAULT_MAP };
