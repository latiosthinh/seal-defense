import { sfx } from '../audio.js';
import { emit } from '../core/events.js';
import { G, settings } from '../core/state.js';
import { rand } from '../core/util.js';
import { HX, VW, wallY } from '../core/view.js';
import { ABIL } from '../data/abilities.js';
import { spawn, updEnemies } from './enemies.js';
import { addText, banner, part, shake, updFx } from './fx.js';
import { updHero } from './hero.js';
import { updAllies, updWalls } from './summons.js';

export function startWave() {
  G.wave++;
  const w = G.wave, n = 6 + w * 3, q = [];
  for (let i = 0; i < n; i++) {
    const r = Math.random(); let t = 'grunt';
    if (w >= 2 && r < 0.25) t = 'runner';
    else if (w >= 3 && r > 0.78) t = 'flyer';
    else if (w >= 4 && r > 0.6 && r <= 0.72) t = 'brute';
    q.push(t);
  }
  if (w % 5 === 0) q.splice(Math.floor(n * 0.6), 0, 'boss');
  G.queue = q; G.spawnT = 0.6; G.state = 'fight';
  banner('Wave ' + w, w % 5 === 0 ? 'The Thunder Lizard approaches' : (w > 8 ? 'Mega creeps' : ''));
  emit('wave', w); sfx('wave');
}
export function waveDone() {
  G.state = 'break'; G.breakT = 3.2;
  const heal = Math.round(G.wallMax * 0.1); G.wall = Math.min(G.wallMax, G.wall + heal);
  addText(HX, wallY - 50, 'Ancient +' + heal, '#8cf0a0', 18);
  if (G.wave % 3 === 0) { G.hold = true; emit('upgrade'); }
}

export function update(dt) {
  G.t += dt;
  for (const a of ABIL) if (G.cds[a.id] > 0) G.cds[a.id] = Math.max(0, G.cds[a.id] - dt);
  if (G.state === 'break') { G.breakT -= dt; if (G.breakT <= 0) startWave(); }
  else if (G.state === 'fight') {
    if (G.queue.length) { G.spawnT -= dt; if (G.spawnT <= 0) { spawn(G.queue.shift()); G.spawnT = Math.max(0.32, 1.25 - G.wave * 0.05) * rand(0.6, 1.3); } }
    else if (!G.enemies.length) waveDone();
  }
  updHero(dt); updEnemies(dt); updAllies(dt); updWalls(dt); updFx(dt);
}
export function gameOver() {
  if (G.state === 'over') return;
  G.state = 'over'; shake(16); G.flash = 0.3; sfx('boom');
  for (let i = 0; i < 120; i++) part(rand(0, VW), wallY + rand(-10, 30), rand(-80, 80), rand(-220, -40), rand(0.6, 1.4), i % 2 ? '#8a7d6d' : '#5e5346', rand(2, 6), 400);
  if (G.score > settings.best) settings.setBest(G.score);
  emit('over');
}
