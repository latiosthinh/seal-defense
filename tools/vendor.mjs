// Copies the ONNX Runtime Web files the seal detector needs into www/vendor/ort,
// so the game and the Android app work without the public CDN. The model
// itself is in the repo (www/models). Run after `npm install`:  npm run vendor
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = process.env.ORT_DIR || path.join(root, 'node_modules/onnxruntime-web/dist');
const out = path.join(root, 'www/vendor/ort');
if (!fs.existsSync(pkg)) { console.error('Missing onnxruntime-web. Run npm install first.'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
for (const f of ['ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) {
  if (!fs.existsSync(path.join(pkg, f))) { console.error('Missing ' + f + ' in ' + pkg); process.exit(1); }
  fs.copyFileSync(path.join(pkg, f), path.join(out, f));
}
console.log('Vendored ONNX Runtime Web into www/vendor/ort');
