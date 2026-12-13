/* Every three waves the player picks one of three blessings. fn(G) applies it. */
export const BLESS = [
  { art: 'spell_mirrorimage', name: 'Mirror Image', desc: 'A phantom of you fires an extra bolt with every shot.', fn: G => { G.mods.multishot += 1; } },
  { art: 'spell_sonicwave', name: 'Sonic Wave', desc: 'Every spell you invoke also tears a red shockwave through the front line.', fn: G => { G.mods.sonic += 1; } },
  { art: 'spell_ravage', name: 'Ravage', desc: 'Every wave opens with tentacles that stun each creep as it lands.', fn: G => { G.mods.ravage += 1; } },
  { art: 'spell_sunstrike', name: 'Arcane might', desc: 'Spells deal 25% more damage.', fn: G => { G.mods.dmg *= 1.25; } },
  { art: 'spell_tornado', name: 'Swift casting', desc: 'Every spell recharges 15% faster.', fn: G => { G.mods.cd *= 0.85; } },
  { art: 'spell_icewall', name: 'Thicker stone', desc: 'The Ancient gains 100 health and is fully repaired.', fn: G => { G.wallMax += 100; G.wall = G.wallMax; } }
];
