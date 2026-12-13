/* Practice mode: learn the seals with the camera and no creeps.
   Pick a seal or a skill and see its guide picture beside the live camera,
   with what the camera sees, how close your hands are to the seal you want,
   and the hold bar. Or run the drill: every seal once, then three skills,
   with a time limit on each, and a score at the end.
   The camera keeps running when you leave, so you can go straight into a game. */
import { Practice, sealStep, skillStep, drillSteps, DRILL_STEP_MS } from './practice-core.js';
import { LOOKALIKES, RELEASE, CAST_SEAL, nameOf } from '../seal/seal-core.js';
import { Spellwall as SW } from '../api.js';
const $ = s => document.querySelector(s);
const SEALS = SW.sealInfo, SKILLS = SW.skills, BY = Object.fromEntries(SEALS.map(s => [s.id, s]));
const ui = {
  ov: $('#practice'), start: $('#start'), tabs: [...document.querySelectorAll('#pTabs button')], pick: $('#pPick'),
  img: $('#pImg'), name: $('#pName'), how: $('#pHow'), look: $('#pLook'), steps: $('#pSteps'),
  seen: $('#pSeen'), match: $('#pMatch'), matchLbl: $('#pMatchLbl'), hold: $('#pHold'), msg: $('#pMsg'), count: $('#pCount'),
  skip: $('#pSkip'), go: $('#pGo'), camOff: $('#pCamOff'), camStart: $('#pCamStart'), close: $('#pClose'), slot: $('#pCamSlot')
};
const MIN_MATCH = 0.6;               // the score at which the game takes a seal (seal-core readSeal)
let tab = 'seal', choice = { seal: 'rat', skill: SKILLS[0].id }, prac = null, timer = 0, best = 0, flashT = 0;
try { best = +localStorage.getItem('spellwall-drill-best') || 0; } catch (e) { best = 0; }
const now = () => performance.now();

function lookalike(id) {
  const pair = LOOKALIKES.find(p => p.includes(id));
  return pair ? nameOf(id) + ' looks like ' + nameOf(pair[0] === id ? pair[1] : pair[0]) + ' to the camera, so form it carefully.' : '';
}

function say(txt, ms = 1600) { ui.msg.textContent = txt; flashT = now() + ms; }

/* the picker: twelve seals, or the ten skills */
function buildPick() {
  ui.pick.replaceChildren();
  ui.pick.className = 'ppick ' + tab;
  if (tab === 'drill') {
    const p = document.createElement('p'); p.className = 'small';
    p.textContent = 'Every seal once in a random order, then three skills. You get ' + DRILL_STEP_MS / 1000 + ' seconds for each.' + (best ? ' Your best: ' + best + ' of 15.' : '');
    ui.pick.append(p); return;
  }
  const list = tab === 'seal' ? SEALS : SKILLS;
  for (const it of list) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pbtn'; b.dataset.id = it.id;
    b.style.setProperty('--c', it.color);
    b.setAttribute('aria-pressed', String(choice[tab] === it.id));
    if (tab === 'seal') { const im = document.createElement('img'); im.src = 'assets/seals/' + it.id + '.svg'; im.alt = ''; b.append(im); }
    const t = document.createElement('span'); t.textContent = it.name; b.append(t);
    b.onclick = () => { choice[tab] = it.id; buildPick(); begin(); };
    ui.pick.append(b);
  }
}

/* the guide picture for the seal wanted now, and the steps of a skill */
function showWant() {
  const want = prac && prac.want, s = BY[want] || BY[choice.seal];
  ui.img.src = 'assets/seals/' + s.id + '.svg'; ui.img.alt = s.name + ' seal';
  ui.name.textContent = s.name + (s.cast ? ' (casts)' : '');
  ui.how.textContent = s.how;
  ui.look.textContent = lookalike(s.id);
  const step = prac && prac.step;
  ui.steps.replaceChildren();
  ui.steps.hidden = !step || step.kind !== 'skill';
  if (step && step.kind === 'skill') {
    const h = document.createElement('b'); h.textContent = step.name + ':'; ui.steps.append(h);
    step.seals.forEach((id, i) => {
      const c = document.createElement('span'); c.className = 'pchip' + (i < prac.sub ? ' done' : i === prac.sub ? ' now' : '');
      c.style.setProperty('--c', BY[id].color); c.textContent = BY[id].name; ui.steps.append(c);
    });
  }
  count();
}

function count() {
  if (!prac) { ui.count.textContent = ''; return; }
  if (prac.loop) { ui.count.textContent = prac.reps ? 'Made ' + prac.reps + (prac.reps === 1 ? ' time' : ' times') : ''; return; }
  const r = prac.results(now()), left = prac.left(now());
  ui.count.textContent = prac.done ? '' : 'Step ' + (prac.index + 1) + ' of ' + prac.steps.length + ' · ' + r.hit + ' right' + (left !== null ? ' · ' + Math.ceil(left / 1000) + ' s' : '');
}

function begin() {
  clearInterval(timer); timer = 0;
  if (tab === 'seal') prac = new Practice([sealStep(choice.seal)], { loop: true, release: RELEASE });
  else if (tab === 'skill') prac = new Practice([skillStep(SKILLS.find(s => s.id === choice.skill), CAST_SEAL)], { loop: true, release: RELEASE });
  else prac = null;
  if (prac) prac.start(now());
  ui.go.hidden = tab !== 'drill'; ui.skip.hidden = true;
  ui.msg.textContent = tab === 'drill' ? 'Press Start drill when your hands are in view.' : 'Make the seal and hold it until the bar fills.';
  showWant();
}

function startDrill() {
  prac = new Practice(drillSteps(SEALS.map(s => s.id), SKILLS, { cast: CAST_SEAL }), { stepMs: DRILL_STEP_MS, release: RELEASE });
  prac.start(now());
  ui.go.hidden = true; ui.skip.hidden = false;
  say('Go!');
  showWant();
  clearInterval(timer); timer = setInterval(() => { handle(prac.tick(now())); count(); }, 250);
}

function finishDrill() {
  clearInterval(timer); timer = 0;
  const r = prac.results(now());
  if (r.hit > best) { best = r.hit; try { localStorage.setItem('spellwall-drill-best', String(best)); } catch (e) { /* no storage */ } }
  const miss = r.missed.map(s => s.kind === 'seal' ? nameOf(s.id) : s.name);
  ui.msg.textContent = 'Drill done: ' + r.seals.hit + ' of ' + r.seals.total + ' seals and ' + r.skills.hit + ' of ' + r.skills.total + ' skills'
    + (r.hit ? ', ' + (r.avgMs / 1000).toFixed(1) + ' s each on average' : '') + '.' + (miss.length ? ' Worth another look: ' + miss.slice(0, 5).join(', ') + '.' : ' A clean run!');
  flashT = Infinity;
  ui.go.hidden = false; ui.go.textContent = 'Run it again'; ui.skip.hidden = true;
  ui.count.textContent = 'Best: ' + best + ' of ' + r.total;
}

function handle(ev) {
  if (!ev) return;
  if (ev.type === 'good') say(nameOf(ev.got) + ' ✓ Next: ' + nameOf(ev.want));
  else if (ev.type === 'step') say(ev.step.kind === 'skill' ? ev.step.name + ' cast!' : nameOf(ev.got) + ' ✓' + (prac.loop ? '' : ' Next one.'));
  else if (ev.type === 'wrong') {
    const pair = LOOKALIKES.some(p => p.includes(ev.got) && p.includes(ev.want));
    say('That was ' + nameOf(ev.got) + '. This step wants ' + nameOf(ev.want) + '.' + (pair ? ' They look alike: check the picture.' : ''), 2600);
  } else if (ev.type === 'reset') say('Clap: starting the skill again');
  else if (ev.type === 'miss') say('Out of time on ' + (ev.step.kind === 'seal' ? nameOf(ev.step.id) : ev.step.name) + '. Next one.');
  if (ev.type === 'done') finishDrill();
  showWant();
}

/* every camera reading while practice is open */
function onRead(e) {
  if (e.stopped) { ui.camOff.hidden = false; ui.seen.textContent = 'Camera off'; return; }
  ui.camOff.hidden = true;
  const { read, tr } = e, want = prac && prac.want;
  ui.seen.textContent = read.seal === 'none' ? 'No hands' : read.seal === 'unsure' ? 'Maybe ' + nameOf(read.guess) : read.seal === 'unknown' ? 'Not a seal' : nameOf(read.seal);
  const m = want ? read.scores[want] || 0 : 0;
  ui.matchLbl.textContent = want ? 'Match for ' + nameOf(want) + ': ' + Math.round(m * 100) + '%' : 'Match';
  ui.match.style.setProperty('--p', Math.min(1, m / MIN_MATCH).toFixed(3));
  ui.match.classList.toggle('ok', m >= MIN_MATCH);
  ui.hold.style.setProperty('--p', tr.candidate && tr.candidate === want ? tr.progress.toFixed(3) : 0);
  ui.hold.classList.toggle('other', !!tr.candidate && tr.candidate !== want);
  if (e.fired && prac) handle(prac.push(e.fired, e.t));
  else if (now() > flashT && want && !(prac && prac.done)) ui.msg.textContent = read.why || (tr.candidate === want ? (SW.gestures.tracker.held === want ? 'Lower your hands, then make ' + nameOf(want) + ' again' : 'Hold it…') : 'Make ' + nameOf(want));
  count();
}

function setTab(t) {
  tab = t;
  for (const b of ui.tabs) b.setAttribute('aria-selected', String(b.dataset.tab === t));
  ui.go.textContent = 'Start drill';
  buildPick(); begin();
}

async function open() {
  ui.start.hidden = true; ui.ov.hidden = false;
  ui.slot.append($('#camBox'));
  SW.gestures.setListener(onRead);
  ui.camOff.hidden = SW.gestures.running;
  setTab(tab);
  ui.close.focus();
}
function close() {
  clearInterval(timer); timer = 0; prac = null;
  SW.gestures.setListener(null);
  ui.ov.hidden = true; ui.start.hidden = false;
  SW.placeCam();
  if (!SW.gestures.running) $('#camBox').hidden = true;
}

for (const b of ui.tabs) b.onclick = () => setTab(b.dataset.tab);
ui.go.onclick = startDrill;
ui.skip.onclick = () => { if (prac && !prac.loop && !prac.done) { prac.stepT = -Infinity; handle(prac.tick(now())); } };
ui.camStart.onclick = async () => { ui.camStart.disabled = true; const ok = await SW.gestures.start(); ui.camStart.disabled = false; ui.camOff.hidden = ok; if (!ok) say($('#camLabel').textContent || 'The camera did not start', 4000); };
ui.close.onclick = close;
$('#practiceOpen').onclick = open;
addEventListener('keydown', e => { if (!ui.ov.hidden && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);
SW.practice = { open, close, setTab, startDrill, choose(id) { choice[tab] = id; buildPick(); begin(); }, get session() { return prac; } };
