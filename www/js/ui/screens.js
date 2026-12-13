import { Snd, sfx } from '../audio.js';
import { on } from '../core/events.js';
import { G, newGame, settings } from '../core/state.js';
import { BLESS } from '../data/blessings.js';
import { $, ui } from './dom.js';
import { closeGuide } from './guide.js';
import { resetHud, toast } from './hud.js';

export function showUpgrade() {
  const pool = BLESS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  ui.blesslist.innerHTML = '';
  for (const b of pool) {
    const el = document.createElement('button'); el.className = 'bless';
    const h = document.createElement('b'); h.textContent = b.name; const s = document.createElement('span'); s.textContent = b.desc;
    const txt = document.createElement('div'); txt.className = 'txt'; txt.append(h, s);
    if (b.art) { const im = document.createElement('img'); im.src = 'assets/' + b.art + '.webp'; im.alt = ''; el.append(im); }
    el.append(txt);
    el.onclick = () => { b.fn(G); ui.upgrade.hidden = true; G.hold = false; sfx('chime'); toast(b.name); };
    ui.blesslist.append(el);
  }
  setTimeout(() => { if (G.hold) ui.upgrade.hidden = false; }, 600);
}


/* ---------------- screens ---------------- */
export function begin() { Snd.init(); newGame(); G.started = true; resetHud(); ui.wave.textContent = '0'; for (const o of [ui.start, ui.paused, ui.over, ui.upgrade, ui.guide]) o.hidden = true; }
export function setPause(p) {
  if (!ui.guide.hidden) { closeGuide(); return; }
  if (!G.started || G.state === 'over') return;
  G.paused = p; ui.paused.hidden = !p; if (p) $('#resume').focus();
}
$('#go').onclick = begin; $('#again').onclick = begin;
$('#restart').onclick = begin;
$('#resume').onclick = () => setPause(false);
export const calmBtn = $('#calm'), calmTxt = () => { calmBtn.textContent = 'Screen shake: ' + (settings.calm ? 'off' : 'on'); calmBtn.setAttribute('aria-pressed', String(settings.calm)); };
calmTxt(); calmBtn.onclick = () => { settings.setCalm(!settings.calm); calmTxt(); };
ui.pause.onclick = () => setPause(!G.paused);
ui.mute.onclick = () => { Snd.init(); Snd.muted = !Snd.muted; ui.mute.setAttribute('aria-pressed', String(Snd.muted)); };
addEventListener('keydown', e => { if (e.key === 'p' || e.key === 'Escape') setPause(!G.paused); });
document.addEventListener('visibilitychange', () => { if (document.hidden && ui.guide.hidden) setPause(true); });
ui.bestline.textContent = settings.best ? 'Best score: ' + settings.best : '';

/* the game rules ask for these */
function showOver() {
  setTimeout(() => {
    $('#owave').textContent = G.wave; $('#oscore').textContent = G.score; $('#obest').textContent = settings.best;
    ui.over.hidden = false; $('#again').focus();
  }, 1100);
}
on('upgrade', showUpgrade);
on('over', showOver);
on('wave', w => { ui.wave.textContent = w; });
