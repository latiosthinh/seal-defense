/* ---------------- design-pack art (assets/*.webp, optional) ---------------- */
import { emit } from '../core/events.js';
import { UNIT_ART } from '../data/enemies.js';

export const ART = {};
export function art(name) {
  if (name in ART) return ART[name];
  const img = document.createElement('img');
  img.decoding = 'async';
  img.onload = () => { img._ok = true; emit('art'); };
  img.onerror = () => { ART[name] = null; };
  img.src = 'assets/' + name + '.webp';
  ART[name] = img;
  return img;
}
export const artOk = name => { const i = ART[name]; return !!(i && i._ok && i.naturalWidth > 0); };
export const SOFT = new Map();
export function softArt(name) {
  if (SOFT.has(name)) return SOFT.get(name);
  if (!artOk(name)) return null;
  const img = ART[name], c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d');
  if (!g || !g.drawImage) return null;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  g.save();
  g.translate(c.width / 2, c.height / 2);
  g.scale(1, c.height / c.width);
  const R = c.width * 0.58;
  const gr = g.createRadialGradient(0, 0, R * 0.34, 0, 0, R);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.62, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(-R, -R, R * 2, R * 2);
  g.restore();
  SOFT.set(name, c); return c;
}


export const unitImg = type => { const n = UNIT_ART[type]; return n && artOk(n) ? ART[n] : null; };
