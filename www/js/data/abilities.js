export const ORBS = [
  { id: 'quas', name: 'Quas', color: '#7fd6ff', bolt: '#a5e2ff', key: '1' },
  { id: 'wex', name: 'Wex', color: '#b48cff', bolt: '#c9a8ff', key: '2' },
  { id: 'exort', name: 'Exort', color: '#ff8a3a', bolt: '#ffad75', key: '3' }
];
export const ORB = Object.fromEntries(ORBS.map(o => [o.id, o]));
export const CODEO = { Q: 'quas', W: 'wex', E: 'exort' };

/* seq: the three seals, in order. combo: the orbs Invoker holds once the
   skill is ready (Q quas, W wex, E exort); they power his bolts. */
export const ABIL = [
  { id: 'coldsnap', name: 'Cold Snap', seq: ['dog', 'hare', 'dog'], combo: 'QQQ', cd: 13, color: '#8fd8ff' },
  { id: 'ghostwalk', name: 'Ghost Walk', seq: ['rat', 'dog', 'bird'], combo: 'QQW', cd: 30, color: '#a8e0d8' },
  { id: 'icewall', name: 'Ice Wall', seq: ['dog', 'ox', 'dragon'], combo: 'QQE', cd: 16, color: '#7fd6ff' },
  { id: 'emp', name: 'EMP', seq: ['bird', 'monkey', 'bird'], combo: 'WWW', cd: 8, color: '#b48cff' },
  { id: 'tornado', name: 'Tornado', seq: ['bird', 'dragon', 'hare'], combo: 'QWW', cd: 12, color: '#cfeaf2' },
  { id: 'alacrity', name: 'Alacrity', seq: ['monkey', 'bird', 'horse'], combo: 'WWE', cd: 18, color: '#d17af0' },
  { id: 'sunstrike', name: 'Sun Strike', seq: ['horse', 'ox', 'horse'], combo: 'EEE', cd: 10, color: '#ffd84a' },
  { id: 'forgespirit', name: 'Forge Spirit', seq: ['boar', 'horse', 'dog'], combo: 'QEE', cd: 24, color: '#ff9a4a' },
  { id: 'chaosmeteor', name: 'Chaos Meteor', seq: ['snake', 'ram', 'horse'], combo: 'WEE', cd: 15, color: '#ff5b3a' },
  { id: 'deafeningblast', name: 'Deafening Blast', seq: ['ox', 'monkey', 'rat'], combo: 'QWE', cd: 14, color: '#ff9a5a' }
];
export const SEQ = Object.fromEntries(ABIL.map(a => [a.seq.join(' '), a.id]));
export const recipeOf = a => ['Q', 'W', 'E'].flatMap(ch => a.combo.split('').filter(x => x === ch)).map(ch => CODEO[ch]);
export const AMAP = Object.fromEntries(ABIL.map(a => [a.id, a]));
