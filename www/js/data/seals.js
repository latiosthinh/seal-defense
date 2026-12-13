/* Hand seals as the game shows them: the twelve traditional seals, in the
   order of the classic chart. Ids, names, keys and order come from the seal
   rules (seal/seal-core.js), so there is one list; this adds each seal's colour
   and the short "how" line the buttons and guide cards show. Three seals in
   order ready a skill and Tiger casts it. Keys follow the chart:
   Q W E R / A S D F / Z X C V. */
import { SEALS as CORE, CAST_SEAL } from '../seal/seal-core.js';

const LOOK = {
  rat: { color: '#a8c0d8', how: 'Two fingers of one hand point up, the other hand closes around them.' },
  ox: { color: '#ff8a3a', how: 'Both hands flat and level, crossed, thumbs out like horns.' },
  tiger: { color: '#ff5b3a', how: 'Fingers laced, index and middle fingers pressed together, pointing up. Casts.' },
  hare: { color: '#f2a7c8', how: 'Two fingers of one hand point into the other hand, pinky out.' },
  dragon: { color: '#4fd1b0', how: 'Fingers laced, pinkies down with tips touching, thumbs crossed on top.' },
  snake: { color: '#7fd6ff', how: 'Hands clasped, fingers laced, upright, one thumb over the other.' },
  horse: { color: '#ffd84a', how: 'Index tips touch above and thumbs touch below: a triangle.' },
  ram: { color: '#f0e0a0', how: 'Index and middle fingers of both hands up, one pair in front, the rest folded.' },
  monkey: { color: '#c7e86a', how: 'Palms together and level, one pinky between the other thumb and index.' },
  bird: { color: '#b48cff', how: 'Middle and pinky tips touch, index and ring cross, thumbs make a triangle.' },
  dog: { color: '#6fd08c', how: 'One hand flat on top of the other fist.' },
  boar: { color: '#c98a5a', how: 'Palms together, fingers half curled, knuckles pointing down.' },
};

export const SEALS = CORE.map(s => ({ id: s.id, name: s.name, key: s.key, color: LOOK[s.id].color, ...(s.id === CAST_SEAL ? { cast: true } : {}), how: LOOK[s.id].how }));
export const SEAL = Object.fromEntries(SEALS.map(s => [s.id, s]));
