export const TYPES = {
  grunt:  { name: 'Melee Creep',    hp: 34,  spd: 26, dmg: 6,  r: 12, score: 10,  col: '#4f9152' },
  runner: { name: 'Fel Beast',      hp: 16,  spd: 58, dmg: 3,  r: 9,  score: 12,  col: '#c2452e' },
  brute:  { name: 'Ogre Mauler',    hp: 120, spd: 15, dmg: 15, r: 18, score: 30,  col: '#a8894e' },
  flyer:  { name: 'Harpy',          hp: 22,  spd: 36, dmg: 4,  r: 11, score: 15,  col: '#3a8fa8', fly: true },
  boss:   { name: 'Thunder Lizard', hp: 900, spd: 11, dmg: 32, r: 30, score: 300, col: '#2e93a8' }
};

export const SPLAT = { grunt: '#2a4a1c', runner: '#3a1410', brute: '#4a3c1c', flyer: '#1c3a44', boss: '#1a4a52' };
export const DS = { grunt: 1.5, runner: 1.7, brute: 1.45, flyer: 1.5, boss: 1.35 };

export const UNIT_ART = { grunt: 'creep_melee', runner: 'creep_runner', brute: 'creep_brute', flyer: 'creep_flyer', boss: 'creep_boss', golem: 'spell_forgespirit' };
