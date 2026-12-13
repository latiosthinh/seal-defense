import { on } from '../core/events.js';
import { G } from '../core/state.js';
import { ABIL, AMAP } from '../data/abilities.js';
import { SEAL, SEALS } from '../data/seals.js';
import { current } from '../systems/sequence.js';
import { $, ui } from './dom.js';
import { drawIcon } from './icons.js';

let lastHp = '', lastScore = -1, lastCur, lastSeals = '';
/* a new game redraws everything */
export function resetHud() { lastHp = ''; lastScore = -1; lastSeals = ''; }
export function syncUI() {
  const hp = Math.max(0, G.wall / G.wallMax);
  const hs = Math.ceil(G.wall) + ' / ' + G.wallMax;
  if (hs !== lastHp) { lastHp = hs; ui.hptxt.textContent = hs; ui.hpfill.style.width = (hp * 100) + '%'; ui.hpfill.className = hp > 0.5 ? '' : hp > 0.25 ? 'mid' : 'low'; }
  if (G.score !== lastScore) { lastScore = G.score; ui.score.textContent = G.score; }
  for (const a of ABIL) {
    const b = btns[a.id], c = G.cds[a.id], p = c > 0 ? c / (a.cd * G.mods.cd) : 0, pr = Math.round(p * 200) / 200;
    if (b._p !== pr) { b._p = pr; b.style.setProperty('--p', pr); }
  }
  const cur = current();
  if (cur !== lastCur) {
    lastCur = cur;
    for (const a of ABIL) btns[a.id].classList.toggle('sel', a.id === cur);
    const d = castCv.getContext('2d'); d.clearRect(0, 0, 96, 96); d.drawImage(ICON[cur || 'none'], 0, 0, 96, 96);
    castName.textContent = cur ? AMAP[cur].name : 'Cast';
    castBtn.style.setProperty('--c', cur ? AMAP[cur].color : '#e8c46a');
    castBtn.setAttribute('aria-label', cur ? 'Tiger: cast ' + AMAP[cur].name + ' (E or Space)' : 'Tiger: cast (make three seals first)');
  }
  const sk = G.seals.join() + (G.spent ? '|spent' : '') + '|' + cur;
  if (sk !== lastSeals) {
    lastSeals = sk;
    slots.forEach((el, i) => {
      const s = SEAL[G.seals[i]];
      el.classList.toggle('on', !!s);
      el.style.setProperty('--c', s ? s.color : 'transparent');
      el.img.hidden = !s; if (s) el.img.src = 'assets/seals/' + s.id + '.svg';
      el.nm.textContent = s ? s.name : String(i + 1);
    });
    slotBox.classList.toggle('match', !!cur); slotBox.classList.toggle('spent', G.spent);
    slotBox.setAttribute('aria-label', 'Seal sequence: ' + (G.seals.length ? G.seals.map(x => SEAL[x].name).join(', ') : 'empty') + (cur ? '. ' + AMAP[cur].name + ' is ready' : ''));
  }
  const cc = cur ? G.cds[cur] : 0, pp = cur && cc > 0 ? Math.round(cc / (AMAP[cur].cd * G.mods.cd) * 200) / 200 : 0;
  const sub = !cur ? (G.spent ? 0 : G.seals.length) + ' of 3 seals' : cc > 0 ? 'Recharging' : 'Ready: Tiger', tt = cc > 0 ? String(Math.ceil(cc)) : '';
  if (castBtn._s !== sub) { castBtn._s = sub; castSub.textContent = sub; }
  if (castBtn._t !== tt) { castBtn._t = tt; castT.textContent = tt; castBtn.classList.toggle('ready', !!cur && !tt); }
  if (castBtn._p !== pp) { castBtn._p = pp; castT.style.setProperty('--p', pp); }
}


export const btns = {}, ICON = {}, sealBtns = {};
export const castBtn = $('#cast'), castCv = castBtn.querySelector('canvas'), castName = $('#castname'), castSub = $('#castsub'), castT = castBtn.querySelector('.t'), panel = $('#panel');
export const slotBox = $('#slots'), slots = [];
for (let i = 0; i < 3; i++) {
  const el = document.createElement('i'); el.className = 'slot';
  el.img = document.createElement('img'); el.img.alt = ''; el.img.hidden = true;
  el.nm = document.createElement('b'); el.nm.textContent = String(i + 1);
  el.append(el.img, el.nm); slots.push(el); slotBox.append(el);
}
for (const s of SEALS) {
  const b = document.createElement('button'); b.className = 'seal' + (s.cast ? ' tig' : ''); b.dataset.seal = s.id; b.style.setProperty('--c', s.color);
  b.setAttribute('aria-label', s.name + ' seal (key ' + s.key.toUpperCase() + ')' + (s.cast ? ': casts' : ''));
  const im = document.createElement('img'); im.src = 'assets/seals/' + s.id + '.svg'; im.alt = '';
  const nm = document.createElement('span'); nm.textContent = s.name;
  const k = document.createElement('kbd'); k.textContent = s.key.toUpperCase();
  b.append(im, nm, k); sealBtns[s.id] = b; $('#seals').append(b);
}
/* three small seal marks, in order: each seal's key letter */
export function chipsOf(a, big) {
  const box = document.createElement('span'); box.className = big ? 'chips' : 'dots';
  a.seq.forEach((id, i) => {
    const s = SEAL[id];
    if (big) {
      if (i) { const ar = document.createElement('span'); ar.className = 'arrow'; ar.textContent = '›'; box.append(ar); }
      const c = document.createElement('span'); c.className = 'chip'; c.style.setProperty('--c', s.color);
      const im = document.createElement('img'); im.src = 'assets/seals/' + id + '.svg'; im.alt = '';
      const t = document.createElement('span'); t.textContent = s.name;
      c.append(im, t); box.append(c);
    } else { const d = document.createElement('i'); d.style.background = s.color; d.textContent = s.key.toUpperCase(); box.append(d); }
  });
  return box;
}
{ const c = document.createElement('canvas'); drawIcon(c, { id: 'none', color: '#8a7a5a' }); ICON.none = c; }
for (const a of ABIL) {
  const b = document.createElement('button'); b.className = 'sp'; b.dataset.id = a.id; b.style.setProperty('--c', a.color);
  b.setAttribute('aria-label', a.name + ': ' + a.seq.map(id => SEAL[id].name).join(', ') + ', then Tiger');
  const c = document.createElement('canvas'); drawIcon(c, a); ICON[a.id] = c;
  b.append(c, chipsOf(a)); btns[a.id] = b; $('#book').append(b);
}
/* the skill table: start card, seal guide and the side panel */

function rebuildIcons() {
  drawIcon(ICON.none, { id: 'none', color: '#8a7a5a' });
  for (const a of ABIL) drawIcon(ICON[a.id], a);
  const cur = current(), d = castCv.getContext('2d');
  if (d && d.clearRect) { d.clearRect(0, 0, 96, 96); d.drawImage(ICON[cur || 'none'], 0, 0, 96, 96); }
}

function fxEl(b, cls) { if (!b) return; b.classList.remove('cast', 'no'); void b.offsetWidth; b.classList.add(cls); }
function btnFx(id, cls) { fxEl(btns[id], cls); if (current() === id) fxEl(castBtn, cls); }

let toastT = 0;
export function toast(msg) { ui.toast.textContent = msg; ui.toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => ui.toast.classList.remove('on'), 900); }

on('toast', toast);
on('fx', ({ el, id, cls }) => el === 'seal' ? fxEl(sealBtns[id], cls) : el === 'cast' ? fxEl(castBtn, cls) : btnFx(id, cls));
// art arrives one picture at a time; redraw the icons once per frame, not once per picture
let iconsDue = false;
on('art', () => { if (iconsDue) return; iconsDue = true; requestAnimationFrame(() => { iconsDue = false; rebuildIcons(); }); });
