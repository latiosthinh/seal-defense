/* Loads the seal detector and runs it on camera frames.

   The detector is a YOLOX-Nano model (models/seal-yolox-nano.onnx, 3.6 MB)
   run by ONNX Runtime Web on WebAssembly, which works in desktop browsers and
   in the Android app's WebView. The runtime loads from ./vendor/ort (made by
   `npm run vendor`) and from the public CDN if that is missing.

   createDetector() resolves to { detect(source) }, where source is a video,
   image or canvas, and detect returns the boxes from decodeDetections() in
   the source's own pixels. */
import { decodeDetections, letterbox, toInput, INPUT_SIZE } from './seal-core.js';

const ORT_VER = '1.31.1';
// the app's root folder (www), worked out from this file, so the page's address doesn't matter
const ROOT = new URL('../../', import.meta.url);
const RUNTIMES = [new URL('vendor/ort/', ROOT).href, `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VER}/dist/`];
const MODEL = new URL('models/seal-yolox-nano.onnx', ROOT).href;

async function loadRuntime() {
  let err;
  for (const base of RUNTIMES) {
    try {
      const ort = await import(base + 'ort.wasm.min.mjs');
      ort.env.wasm.wasmPaths = base;
      // threads need a cross-origin isolated page; one thread is fine for this small model
      ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
      return ort;
    } catch (e) { err = e; }
  }
  throw err;
}

export async function createDetector({ model = MODEL } = {}) {
  const ort = await loadRuntime();
  const session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  const inName = session.inputNames[0], outName = session.outputNames[0];
  const size = INPUT_SIZE, cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const buf = new Float32Array(3 * size * size);
  return {
    async detect(src) {
      const w = src.videoWidth || src.naturalWidth || src.width, h = src.videoHeight || src.naturalHeight || src.height;
      if (!w || !h) return [];
      const lb = letterbox(w, h, size);
      cx.fillStyle = 'rgb(114,114,114)'; cx.fillRect(0, 0, size, size);
      cx.drawImage(src, 0, 0, lb.w, lb.h);
      toInput(cx.getImageData(0, 0, size, size).data, size, buf);
      const res = await session.run({ [inName]: new ort.Tensor('float32', buf, [1, 3, size, size]) });
      return decodeDetections(res[outName].data, { size, ratio: lb.ratio, width: w, height: h });
    }
  };
}
