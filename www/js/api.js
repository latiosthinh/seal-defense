/* window.Spellwall: the game's public face, for the camera and practice
   modules and for anyone scripting the game from the console. */
import { Input } from './core/input.js';
import { G, setAim } from './core/state.js';
import { HZ, VH, VW, wallY } from './core/view.js';
import { ABIL } from './data/abilities.js';
import { SEALS } from './data/seals.js';
import { addSeal, clearSeals, current, invoke, loadRecipe } from './systems/sequence.js';
import { castAbility } from './systems/spells.js';
import { placeCam, setSeen } from './ui/guide.js';

export const Spellwall = {
  castAbility, addSeal, clearSeals, invoke, loadRecipe, Input, current,
  abilities: ABIL.map(a => a.id), seals: SEALS.map(s => s.id), sealInfo: SEALS.map(s => ({ ...s })),
  skills: ABIL.map(a => ({ id: a.id, name: a.name, seq: a.seq.slice(), color: a.color })), placeCam,
  recipes: Object.fromEntries(ABIL.map(a => [a.id, a.seq.slice()])), state: () => G, view: () => ({ VW, VH, wallY, HZ }), setSeen, setAim
};
window.Spellwall = Spellwall;
