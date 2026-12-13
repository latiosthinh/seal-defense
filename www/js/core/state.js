/* The game state G (one object per game, replaced by newGame) and the
   settings kept on the device. Other modules read G through this live
   binding; only newGame() replaces it. */
import { ABIL } from '../data/abilities.js';

export let G;
export function newGame() {
  G = {
    t: 0, wave: 0, score: 0, kills: 0, wallMax: 300, wall: 300, wallHit: 0, ward: 0,
    enemies: [], allies: [], walls: [], bolts: [], fx: [], parts: [], texts: [],
    queue: [], spawnT: 0, state: 'break', breakT: 2.2, autoT: 0.5, cast: 0, castCol: '#b48cff', orbs: [], orbPop: [], seals: [], spent: false, alacrity: 0,
    shake: 0, trauma: 0, stop: 0, flash: 0, banner: null, dying: [], decals: [], started: false, paused: false, hold: false,
    mods: { auto: 1, rate: 1, cd: 1, dmg: 1, spirit: 1, multishot: 0, sonic: 0, ravage: 0 }, cds: {}
  };
  for (const a of ABIL) G.cds[a.id] = 0;
}

const load = (k, f) => { try { return f(localStorage.getItem(k)); } catch (e) { return f(null); } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* no storage */ } };

/* best: the best score; calm: screen shake and flashes off */
export const settings = {
  best: load('spellwall-best', v => +v || 0),
  calm: load('spellwall-calm', v => v === '1'),
  setBest(v) { this.best = v; save('spellwall-best', v); },
  setCalm(v) { this.calm = v; save('spellwall-calm', v ? '1' : '0'); }
};

/* where the player aims, in game units (from a pointing hand), or null */
export let aimPt = null;
export function setAim(p) { aimPt = p && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x, y: p.y } : null; }
