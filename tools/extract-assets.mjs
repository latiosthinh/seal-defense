/* Crops the TINA Dota 1 design pack into the small webp art the game loads.
   Usage: node tools/extract-assets.mjs "C:\path\to\TINA_DOTA1_DesignPack_2026-12-12"
   Needs ffmpeg with libwebp on PATH. Percent rects are eyeballed from the sheets.
   Icons and portraits get a circular alpha mask. Unit sprites and the hero get a
   background cut-out: border-colour clustering + flood fill + largest-component
   keep + auto trim, because the sheets mix parchment, slate panels and captions. */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const pack = process.argv[2];
if (!pack || !fs.existsSync(pack)) { console.error('pass the design pack folder'); process.exit(1); }
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'www', 'assets');
fs.mkdirSync(OUT, { recursive: true });

const W = 1920, H = 1280;
const find = key => {
  const f = fs.readdirSync(pack).find(n => n.startsWith(key) && n.endsWith('.webp'));
  if (!f) { console.error('missing sheet ' + key); process.exit(1); }
  return path.join(pack, f);
};
const rect = (x0, y0, x1, y1) => {
  let X = Math.round(x0 / 100 * W), Y = Math.round(y0 / 100 * H);
  let w = Math.round((x1 - x0) / 100 * W), h = Math.round((y1 - y0) / 100 * H);
  const s = Math.min(w, h);
  X += Math.round((w - s) / 2); Y += Math.round((h - s) / 2);
  return { s, x: X, y: Y };
};
const MASK = "format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lte(hypot(X-W/2,Y-H/2),W*0.485),255,0)'";
const out = [];
const report = (name, dst) => out.push(name + '.webp ' + fs.statSync(dst).size);

const crop = (src, r, name, size, round) => {
  const dst = path.join(OUT, name + '.webp');
  const vf = `crop=${r.s}:${r.s}:${r.x}:${r.y},scale=${size}:${size}:flags=lanczos` + (round ? ',' + MASK : '');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vf', vf, '-c:v', 'libwebp', '-quality', '84', '-compression_level', '5', dst]);
  report(name, dst);
};
const wide = (src, name, x0, y0, x1, y1, w) => {
  const dst = path.join(OUT, name + '.webp');
  const X = Math.round(x0 / 100 * W), Y = Math.round(y0 / 100 * H);
  const cw = Math.round((x1 - x0) / 100 * W), ch = Math.round((y1 - y0) / 100 * H);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vf', `crop=${cw}:${ch}:${X}:${Y},scale=${w}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '82', '-compression_level', '5', dst]);
  report(name, dst);
};

/* ---- background cut-out ----
   The sheets mix paper, slate panels and caption text, so keying is per figure:
   1. seed from border pixels matching the sheet's paper colours for that figure
   2. grow the seed through locally flat colour (paper is smooth, units have edges)
   3. keep the biggest surviving component plus parts sitting on it
   4. trim to the surviving bounding box */
function cutout(src, box, palette, name, size) {
  const S = 320;
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', src,
    '-vf', `crop=${box.w}:${box.h}:${box.x}:${box.y},scale=${S}:${S}:flags=lanczos`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 });
  const a = Buffer.from(raw), n = S * S;
  const at = (x, y) => (y * S + x) * 4;
  const ring = Math.round(S * 0.035);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (x < ring || y < ring || x >= S - ring || y >= S - ring) a[at(x, y) + 3] = 0;
  const pal = palette.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const seed = i => pal.some(k => Math.max(Math.abs(a[i * 4] - k[0]), Math.abs(a[i * 4 + 1] - k[1]), Math.abs(a[i * 4 + 2] - k[2])) < 34);
  const gone = new Uint8Array(n), q = [];
  for (let x = 0; x < S; x++) for (const y of [0, S - 1]) if (!gone[y * S + x] && seed(y * S + x)) { gone[y * S + x] = 1; q.push(y * S + x); }
  for (let y = 0; y < S; y++) for (const x of [0, S - 1]) if (!gone[y * S + x] && seed(y * S + x)) { gone[y * S + x] = 1; q.push(y * S + x); }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % S, y = (i / S) | 0, c0 = at(x, y);
    for (const j of [x > 0 ? i - 1 : -1, x < S - 1 ? i + 1 : -1, y > 0 ? i - S : -1, y < S - 1 ? i + S : -1]) {
      if (j < 0 || gone[j]) continue;
      const c1 = at(j % S, (j / S) | 0);
      if (Math.max(Math.abs(a[c0] - a[c1]), Math.abs(a[c0 + 1] - a[c1 + 1]), Math.abs(a[c0 + 2] - a[c1 + 2])) <= 11) { gone[j] = 1; q.push(j); }
    }
  }
  /* keep the biggest piece, plus chunks sitting right on top of it */
  const comp = new Int32Array(n).fill(-1), sizes = [], bbs = [];
  for (let i = 0; i < n; i++) {
    if (gone[i] || comp[i] >= 0) continue;
    const id = sizes.length; let count = 0, bx0 = S, by0 = S, bx1 = -1, by1 = -1;
    q.length = 0; q.push(i); comp[i] = id;
    for (let h = 0; h < q.length; h++) {
      const j = q[h]; count++;
      const x = j % S, y = (j / S) | 0;
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
      for (const k of [x > 0 ? j - 1 : -1, x < S - 1 ? j + 1 : -1, y > 0 ? j - S : -1, y < S - 1 ? j + S : -1,
        x > 0 && y > 0 ? j - S - 1 : -1, x < S - 1 && y > 0 ? j - S + 1 : -1, x > 0 && y < S - 1 ? j + S - 1 : -1, x < S - 1 && y < S - 1 ? j + S + 1 : -1]) {
        if (k >= 0 && comp[k] < 0 && !gone[k]) { comp[k] = id; q.push(k); }
      }
    }
    sizes.push(count); bbs.push([bx0, by0, bx1, by1]);
  }
  if (!sizes.length) { console.error('cutout empty: ' + name); return; }
  const dens = sizes.map((s, id) => s / Math.max(1, (bbs[id][2] - bbs[id][0] + 1) * (bbs[id][3] - bbs[id][1] + 1)));
  const bigId = sizes.indexOf(Math.max(...sizes));
  const [gx0, gy0, gx1, gy1] = bbs[bigId], pad = Math.round(S * 0.03);
  const keep = sizes.map((s, id) => id === bigId || (s >= sizes[bigId] * 0.2 && dens[id] >= 0.45 &&
    bbs[id][0] < gx1 + pad && bbs[id][2] > gx0 - pad && bbs[id][1] < gy1 + pad && bbs[id][3] > gy0 - pad &&
    !(bbs[id][0] <= 1 || bbs[id][1] <= 1 || bbs[id][2] >= S - 2 || bbs[id][3] >= S - 2)));
  /* paper plate: light neutral colour stays only where it hugs the unit */
  const prot = new Uint8Array(n), protSeed = box.clean ? 75 : 45;
  for (let i = 0; i < n; i++) {
    if (!a[i * 4 + 3]) continue;
    const r = a[i * 4], g = a[i * 4 + 1], b = a[i * 4 + 2];
    if (Math.max(r, g, b) - Math.min(r, g, b) >= protSeed) prot[i] = 1;
  }
  for (let k = 0; k < 2; k++) {
    const copy = Uint8Array.from(prot);
    for (let i = 0; i < n; i++) {
      if (copy[i]) continue;
      const x = i % S, y = (i / S) | 0;
      if ([x > 0 ? i - 1 : -1, x < S - 1 ? i + 1 : -1, y > 0 ? i - S : -1, y < S - 1 ? i + S : -1].some(j => j >= 0 && copy[j])) prot[i] = 1;
    }
  }
  const satLim = box.clean ? 70 : 32;
  for (let i = 0; i < n; i++) {
    if (box.plate === false) break;
    const r = a[i * 4], g = a[i * 4 + 1], b = a[i * 4 + 2];
    const sat = Math.max(r, g, b) - Math.min(r, g, b), lum = (r + g + b) / 3;
    if (sat < satLim && lum > 145 && !prot[i]) a[i * 4 + 3] = 0;
  }
  let x0 = S, y0 = S, x1 = -1, y1 = -1;
  for (let i = 0; i < n; i++) {
    const ok = comp[i] >= 0 && keep[comp[i]] && a[i * 4 + 3] > 0;
    if (!ok) { a[i * 4 + 3] = 0; continue; }
    const x = i % S, y = (i / S) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    const halo = [x > 0 ? i - 1 : -1, x < S - 1 ? i + 1 : -1, y > 0 ? i - S : -1, y < S - 1 ? i + S : -1].some(j => j >= 0 && gone[j]);
    if (halo) a[i * 4 + 3] = 150;
  }
  if (x1 < 0) { console.error('cutout empty: ' + name); return; }
  const trim = 2;
  x0 = Math.max(0, x0 - trim); y0 = Math.max(0, y0 - trim); x1 = Math.min(S - 1, x1 + trim); y1 = Math.min(S - 1, y1 + trim);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const cut = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) a.copy(cut, y * cw * 4, at(x0, y0 + y), at(x1 + 1, y0 + y));
  const dst = path.join(OUT, name + '.webp');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${cw}x${ch}`, '-i', '-',
    '-vf', `scale=${size}:${size}:force_original_aspect_ratio=decrease:flags=lanczos`,
    '-c:v', 'libwebp', '-quality', '88', '-compression_level', '4', dst], { input: cut });
  report(name, dst);
}

/* ---- spell + extra icons: the round "SPELL ICON CARD" on each skill sheet ---- */
const SHEET = {
  coldsnap: 'TINA_D1_04', ghostwalk: 'TINA_D1_05', icewall: 'TINA_D1_06', emp: 'TINA_D1_07',
  tornado: 'TINA_D1_08', alacrity: 'TINA_D1_09', sunstrike: 'TINA_D1_10', forgespirit: 'TINA_D1_11',
  chaosmeteor: 'TINA_D1_12', deafeningblast: 'TINA_D1_13', mirrorimage: 'TINA_D1_14', sonicwave: 'TINA_D1_15',
  ravage: 'TINA_D1_16'
};
for (const [id, key] of Object.entries(SHEET)) {
  crop(find(key), rect(17, 22, 36, 50), 'spell_' + id, 192, true);
  wide(find(key), 'act_' + id, 51.5, 18, 94.5, 71.5, 560);
}

const px = (x0, y0, x1, y1) => ({
  x: Math.round(x0 / 100 * W), y: Math.round(y0 / 100 * H),
  w: Math.round((x1 - x0) / 100 * W), h: Math.round((y1 - y0) / 100 * H)
});

/* ---- hero sheet: cut-out figure for the wall, bust for the card, Quas/Exort orbs ---- */
const hero = find('TINA_D1_01');
cutout(hero, { ...px(11.6, 9.7, 46.5, 59.6), clean: true }, ['#E8D8B8', '#F8E8C8', '#D8C8A8', '#C8B898'], 'hero_cut', 640);
crop(hero, rect(21, 10, 42, 40), 'hero', 512);
crop(hero, rect(5, 13, 19, 33), 'orb_quas', 192, true);
crop(hero, rect(47, 31, 63, 50), 'orb_exort', 192, true);
crop(find('TINA_D1_03'), rect(45, 15, 55, 25.5), 'orb_wex', 192, true);

/* ---- creeps sheet: cut-out unit sprites + round portraits ---- */
const creeps = find('TINA_D1_02');
const UNITS = {
  creep_melee: { box: [5.4, 12.2, 15.6, 25.6], pal: ['#F4E4CC', '#E8E8C8', '#D8C8B8'] },
  creep_runner: { box: [53.9, 12.2, 64.6, 25.8], pal: ['#F4E4CC', '#F8E8C8', '#E8D8C8'] },
  creep_brute: { box: [75.8, 54.8, 85.4, 62.6], pal: ['#ECE4C4', '#E8E8C8', '#D8C8B8'] },
  creep_flyer: { box: [85, 55.6, 97.7, 62.5], pal: ['#ECDCBC', '#E8E8C8'] },
  creep_boss: { box: [82, 31.2, 96.6, 45.4], pal: ['#F4E4CC', '#F8E8C8', '#ECE4C4'], plate: false }
};
for (const [name, u] of Object.entries(UNITS)) {
  cutout(creeps, px(...u.box), u.pal, name, 256);
  crop(creeps, rect(...u.box), name + '_icon', 160, true);
}
wide(creeps, 'creeps', 0, 0, 100, 100, 1024);

console.log(out.join('\n'));
