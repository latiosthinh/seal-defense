import { sfx } from '../audio.js';
import { emit } from '../core/events.js';
import { G } from '../core/state.js';
import { HX, wallY } from '../core/view.js';
import { AMAP, ORB, SEQ, recipeOf } from '../data/abilities.js';
import { SEAL } from '../data/seals.js';
import { burst } from './fx.js';
import { castAbility } from './spells.js';

export function canAct() { return G && G.started && G.state !== 'over' && !G.paused && !G.hold; }
export function orbFx(id) {
  const o = ORB[id]; burst(HX, wallY - 74, o.color, 10, 70, true); sfx('orb');
}
/* A ready skill sets the orbs Invoker holds, which power his bolts. */
export function stance(id) { G.orbs = recipeOf(AMAP[id]); G.orbPop = [0.25, 0.25, 0.25]; }
export function addSeal(id, opts) {
  const s = SEAL[id]; if (!s) return { ok: false, reason: 'unknown' };
  if (s.cast) return invoke(opts);
  if (!canAct()) return { ok: false, reason: 'not-playing' };
  if (G.spent) { G.seals = []; G.spent = false; }        // after a cast, the next seal starts a new sequence
  G.seals.push(id);
  while (G.seals.length > 3) G.seals.shift();
  const sp = current();
  burst(HX, wallY - 74, s.color, 10, 70, true); sfx('orb'); emit('fx', { el: 'seal', id, cls: 'cast' });
  if (sp) { stance(sp); sfx('chime'); emit('fx', { el: 'skill', id: sp, cls: 'cast' }); emit('toast', AMAP[sp].name + ' ready: Tiger to cast'); }
  return { ok: true, seals: G.seals.slice(), spell: sp };
}
export function clearSeals() {
  if (!G || !G.started) return { ok: false, reason: 'not-playing' };
  G.seals = []; G.spent = false;
  return { ok: true, seals: [] };
}
export function loadRecipe(id) {
  const a = AMAP[id]; if (!a) return { ok: false, reason: 'unknown' };
  if (!canAct()) return { ok: false, reason: 'not-playing' };
  G.seals = a.seq.slice(); G.spent = false; stance(id);
  orbFx(G.orbs[0]); emit('fx', { el: 'skill', id, cls: 'cast' });
  return { ok: true, seals: G.seals.slice(), spell: id };
}
export function current() { return G && G.seals.length === 3 ? SEQ[G.seals.join(' ')] || null : null; }
export function invoke(opts) {
  if (!canAct()) return { ok: false, reason: 'not-playing' };
  const id = current();
  if (!id) {
    const full = G.seals.length === 3;
    emit('toast', full ? 'No skill uses that order' : 'Make three seals first'); sfx('no'); emit('fx', { el: 'cast', cls: 'no' });
    return { ok: false, reason: full ? 'no-skill' : 'no-seals' };
  }
  const r = castAbility(id, opts);
  if (r.ok) G.spent = true;
  return r;
}
/* Every input request ends here (see core/input.js). */
export const handleRequest = req => req.seal ? addSeal(req.seal, req) : req.clear ? clearSeals() : (req.invoke || req.cast) ? invoke(req)
  : req.recipe ? loadRecipe(req.recipe) : req.ability ? castAbility(req.ability, req) : { ok: false, reason: 'unknown' };
