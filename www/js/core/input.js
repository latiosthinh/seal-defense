/* =====================================================================
   INPUT LAYER: how spells get cast
   ---------------------------------------------------------------------
   Game logic never reads buttons or keys directly. Every input source
   sends requests through Input, and the game handles each one:
     {seal: sealId}                  add a seal to the sequence (the oldest
                                     of 3 drops off). 'tiger' casts instead.
     {invoke: true, target}          cast the skill the 3 seals spell
     {clear: true}                   clear the seal sequence
     {recipe: abilityId}             load that skill's three seals
     {ability: abilityId, target}    cast a skill directly, skipping seals

   Order matters: Dog, Hare, Dog is Cold Snap, and no other order is.

   Built-in sources: 'buttons' (seals, Clear, Cast, spell book), 'keys'
   (Q W E R / A S D F / Z X C V for the twelve seals, E (Tiger), Space or
   Enter to cast, Backspace to clear) and, from seal-gestures.js, 'gesture'
   (the camera). You can also call window.Spellwall.addSeal('ox') / .invoke() /
   .clearSeals() / .castAbility('chaosmeteor').

   target:  optional {x, y} in game units (400 wide, top-left origin),
            e.g. from where the hand points. Without it each spell picks
            its own target (front enemy, strongest, densest group).
   Casts return {ok:true} or {ok:false, reason:
            'cooldown'|'no-target'|'not-playing'|'unknown'|'no-seals'|'no-skill'}.
   ===================================================================== */
export const Input = (() => {
  const sources = new Map(), subs = [];
  const emit = req => { let r; for (const f of subs) r = f(req); return r; };
  return {
    register(src) {
      if (sources.has(src.id)) this.unregister(src.id);
      sources.set(src.id, src);
      if (src.start) src.start(req => emit({ ...req, source: src.id }));
    },
    unregister(id) { const s = sources.get(id); if (s) { if (s.stop) s.stop(); sources.delete(id); } },
    onCast(f) { subs.push(f); },
    emit,
    list() { return [...sources.keys()]; }
  };
})();
