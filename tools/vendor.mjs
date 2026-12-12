// Copies the hand-tracking library into www/vendor and downloads the hand model,
// so the game and the Android app work without the public CDN.
// Run after `npm install`:  npm run vendor
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = process.env.MP_DIR || path.join(root, 'node_modules/@mediapipe/tasks-vision');
const out = path.join(root, 'www/vendor');
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
if (!fs.existsSync(pkg)) { console.error('Missing @mediapipe/tasks-vision. Run npm install first.'); process.exit(1); }
fs.mkdirSync(path.join(out, 'mediapipe/wasm'), { recursive: true });
fs.mkdirSync(path.join(out, 'models'), { recursive: true });
fs.copyFileSync(path.join(pkg, 'vision_bundle.mjs'), path.join(out, 'mediapipe/vision_bundle.mjs'));
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'vision_wasm_module_internal.js', 'vision_wasm_module_internal.wasm'])
  if (fs.existsSync(path.join(pkg, 'wasm', f))) fs.copyFileSync(path.join(pkg, 'wasm', f), path.join(out, 'mediapipe/wasm', f));
const modelPath = path.join(out, 'models/hand_landmarker.task');
if (!fs.existsSync(modelPath)) {
  const r = await fetch(MODEL);
  if (!r.ok) { console.error('Model download failed: HTTP ' + r.status); process.exit(1); }
  fs.writeFileSync(modelPath, Buffer.from(await r.arrayBuffer()));
}
console.log('Vendored hand tracking into www/vendor');
