import { G } from '../core/state.js';
import { ABIL, ORBS } from '../data/abilities.js';
import { BLESS } from '../data/blessings.js';
import { TYPES } from '../data/enemies.js';
import { SEAL, SEALS } from '../data/seals.js';
import { art } from '../render/art.js';
import { $, ui } from './dom.js';
import { chipsOf } from './hud.js';

export function skillTable(box) {
  for (const a of ABIL) {
    const nm = document.createElement('span'); nm.className = 'nm';
    const im = document.createElement('img'); im.src = 'assets/spell_' + a.id + '.webp'; im.alt = '';
    const t = document.createElement('span'); t.textContent = a.name;
    nm.append(im, t); box.append(nm, chipsOf(a, true));
  }
}
export function sealCards(box) {
  for (const s of SEALS) {
    const f = document.createElement('figure'); f.className = 'gcard' + (s.cast ? ' cast' : ''); f.dataset.seal = s.id; f.style.setProperty('--c', s.color);
    const im = document.createElement('img'); im.src = 'assets/seals/' + s.id + '.svg'; im.alt = s.name + ' seal: ' + s.how;
    const cap = document.createElement('figcaption');
    const b = document.createElement('b'); b.textContent = s.name;
    const k = document.createElement('kbd'); k.textContent = s.key.toUpperCase();
    const p = document.createElement('p'); p.textContent = s.how;
    b.append(k); cap.append(b, p); f.append(im, cap); box.append(f);
  }
}
skillTable($('#recipes')); skillTable($('#guideTable')); skillTable($('#sideTable'));
sealCards($('#guideCards')); sealCards($('#sideCards'));

/* What the camera sees, for the readout and the guide cards. Called by seal-gestures.js. */
export const seen = { name: $('#seenName'), hint: $('#seenHint'), img: $('#seenImg'), bar: $('#seenBar'), last: '', card: null };
export function setSeen(o) {
  o = o || {};
  const s = SEAL[o.seal], key = (o.seal || '') + '|' + (o.title || '') + '|' + (o.hint || '');
  if (key !== seen.last) {
    seen.last = key;
    seen.name.textContent = o.title || (s ? s.name : '…');
    seen.hint.textContent = o.hint || '';
    seen.img.hidden = !s; if (s) seen.img.src = 'assets/seals/' + s.id + '.svg';
    for (const c of document.querySelectorAll('.gcard')) { c.classList.toggle('seeing', c.dataset.seal === o.seal); if (c.dataset.seal !== o.seal) c.style.setProperty('--p', 0); }
  }
  const p = Math.round((o.progress || 0) * 20) / 20;
  if (seen.p !== p) {
    seen.p = p; seen.bar.style.setProperty('--p', p);
    for (const c of document.querySelectorAll('.gcard')) if (c.dataset.seal === o.seal) c.style.setProperty('--p', p);
  }
}

/* Wide screens: the camera sits in the side panel, large. Phones: a small box over the battlefield. */
export const camBox = $('#camBox'), wideQ = window.matchMedia ? matchMedia('(min-width: 900px)') : null;
export function placeCam() {
  const wide = !!(wideQ && wideQ.matches), home = wide ? $('#camSlot') : $('#stage');
  if (camBox.parentElement !== home) home.append(camBox);
}
if (wideQ) { placeCam(); if (wideQ.addEventListener) wideQ.addEventListener('change', placeCam); }
$('#camStart').onclick = () => $('#cam').click();

/* The seal guide overlay (phones; wide screens show it beside the game) */
export let guideWasPaused = false;
export function openGuide() {
  guideWasPaused = !!G.paused;
  if (G.started && G.state !== 'over') G.paused = true;
  ui.guide.hidden = false; $('#guideClose').focus();
}
export function closeGuide() {
  ui.guide.hidden = true;
  if (G.started && G.state !== 'over' && ui.paused.hidden && !guideWasPaused) G.paused = false;
}
$('#guideBtn').onclick = openGuide; $('#guideOpen').onclick = openGuide; $('#guideClose').onclick = closeGuide;
$('#pauseGuide').onclick = () => { ui.paused.hidden = true; openGuide(); guideWasPaused = false; };

for (const o of ORBS) art('orb_' + o.id);
for (const a of ABIL) { art('spell_' + a.id); art('act_' + a.id); }
for (const b of BLESS) if (b.art) art(b.art);
art('hero_cut');
for (const [type, name] of [['grunt', 'creep_melee'], ['runner', 'creep_runner'], ['brute', 'creep_brute'], ['flyer', 'creep_flyer'], ['boss', 'creep_boss']]) {
  art(name);
  const im = document.createElement('img'); im.src = 'assets/' + name + '_icon.webp'; im.alt = TYPES[type].name;
  $('#bestiary').append(im);
}
