// Runs the real seal detector (www/models/seal-yolox-nano.onnx) in Node with
// ONNX Runtime Web, through the same input and decoding code the game uses:
// checks the model file, its input and output shapes, that empty frames find
// no seal, and how long a frame takes. Needs `npm install` (or ORT_DIR set to
// an onnxruntime-web dist folder); skips with a note when it isn't there.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath, pathToFileURL } from 'url';
import { letterbox, toInput, decodeDetections, readSeal, INPUT_SIZE } from '../www/js/seal/seal-core.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = process.env.ORT_DIR || path.join(root, 'node_modules/onnxruntime-web/dist');
const modelPath = path.join(root, 'www/models/seal-yolox-nano.onnx');
let fails = 0; const check = (ok, what) => { if (!ok) { fails++; console.log('FAIL', what); } };

const model = fs.readFileSync(modelPath);
check(crypto.createHash('sha256').update(model).digest('hex') === '8a12da84bdf35fa68f11a53aca1e775f49c8545995a21e54b5a32be2d19d9901', 'model file matches the published one');
if (!fs.existsSync(path.join(dist, 'ort.wasm.min.mjs'))) {
  console.log('detector: skipped the model run (onnxruntime-web is not installed; run npm install)');
  process.exit(fails ? 1 : 0);
}
const ort = await import(pathToFileURL(path.join(dist, 'ort.wasm.min.mjs')).href);
ort.env.wasm.numThreads = 1;
const session = await ort.InferenceSession.create(model);
check(session.inputNames[0] === 'images' && session.outputNames[0] === 'output', 'input and output names');

// a frame the way seal-detector.js builds it: scaled to fit, grey 114 around it
function frame(w, h, fill) {
  const S = INPUT_SIZE, lb = letterbox(w, h), px = new Uint8ClampedArray(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = (y * S + x) * 4, inside = x < lb.w && y < lb.h, v = inside ? fill(x, y) : [114, 114, 114];
    px[k] = v[0]; px[k + 1] = v[1]; px[k + 2] = v[2]; px[k + 3] = 255;
  }
  return { input: toInput(px), lb, w, h };
}
let sd = 3; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
const frames = {
  grey: frame(640, 480, () => [114, 114, 114]),
  dark: frame(640, 480, () => [12, 10, 8]),
  noise: frame(640, 480, () => [rnd() * 255, rnd() * 255, rnd() * 255]),
  portrait: frame(480, 640, (x, y) => [x % 255, y % 255, 128])
};
let ms = 0, runs = 0;
for (const [name, f] of Object.entries(frames)) {
  const t = performance.now();
  const res = await session.run({ images: new ort.Tensor('float32', f.input, [1, 3, INPUT_SIZE, INPUT_SIZE]) });
  ms += performance.now() - t; runs++;
  const out = res.output;
  check(out.dims.join() === '1,3549,21', 'output shape ' + out.dims);
  const dets = decodeDetections(out.data, { ratio: f.lb.ratio, width: f.w, height: f.h });
  const read = readSeal(dets);
  check(read.seal === 'none' || read.seal === 'unsure' || read.seal === 'unknown', name + ' frame reads as no seal, got ' + read.seal + ' ' + read.score.toFixed(2));
  check(dets.every(d => d.box[0] >= 0 && d.box[1] >= 0 && d.box[2] <= f.w && d.box[3] <= f.h), name + ' boxes inside the frame');
}
console.log(fails ? `${fails} failed` : `detector: all passed (${Math.round(ms / runs)} ms a frame here, one thread)`);
process.exit(fails ? 1 : 0);
