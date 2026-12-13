# Invoker: Spellwall

A portrait defense game for Android phones, in a Dota 1 look. Invoker, the Magus of Elements, stands on the Ancient wall and mixes three orbs, Quas, Wex and Exort, into ten spells against waves of melee creeps, fel beasts, ogre maulers, harpies and a Thunder Lizard. Art comes from the TINA Dota 1 design pack.

![Battle](previews/spellwall-battle.png)

## Play
The game is `www/index.html` plus the art in `www/assets/`. Open it in Chrome, or serve the folder:

```
npm run serve
```

Then open http://localhost:8080 on your computer, or on your phone on the same Wi-Fi.

## How it plays
Tap three orbs, then Invoke. Order doesn't matter, and a new orb pushes out the oldest. Tap a spell in the book to load its orbs, and tap it again to cast. Keys: 1, 2 and 3 for orbs, Space to invoke.

| Orbs | Spell |
|---|---|
| Quas Quas Quas | Cold Snap |
| Quas Quas Wex | Ghost Walk |
| Quas Quas Exort | Ice Wall |
| Wex Wex Wex | EMP |
| Quas Wex Wex | Tornado |
| Wex Wex Exort | Alacrity |
| Exort Exort Exort | Sun Strike |
| Quas Exort Exort | Forge Spirit |
| Wex Exort Exort | Chaos Meteor |
| Quas Wex Exort | Deafening Blast |

Orbs you hold also power Invoker's bolts: each Quas slows the target and slowly repairs the Ancient, each Wex makes bolts fly faster, and each Exort adds 12% damage. Every three waves you pick a blessing; Mirror Image, Sonic Wave and Ravage are the rare ones.

## Art
`www/assets/` holds art cut from the design pack: the spell icons, the three orbs, the hero and the creep sprites (paper background cut out), creep portraits, and one "spell in action" panel per spell that flashes when you cast. Regenerate it all with:

```
node tools/extract-assets.mjs "path\to\TINA_DOTA1_DesignPack_2026-12-12"
```

## Input hook (for camera gestures)
Every input goes through one layer, so a gesture recognizer only has to send requests:

- `{orb: 'quas' | 'wex' | 'exort'}` adds an orb
- `{invoke: true, target}` casts the spell the three orbs make
- `{recipe: id}` loads a spell's three orbs
- `{ability: id, target}` casts a spell directly

```js
Spellwall.Input.register({
  id: 'gesture',
  start(emit) { recognizer.onGesture = g => emit(g === 'fist' ? { invoke: true } : { orb: ORB_FOR[g] }); },
  stop() { recognizer.close(); }
});
```

You can also call `window.Spellwall.addOrb('exort')`, `.invoke()`, `.loadRecipe('chaosmeteor')` or `.castAbility('chaosmeteor')`. `target` is an optional `{x, y}` in game units (400 wide, top-left origin).

## Android app (Capacitor)
The camera needs the game to run as an app or from an https page. To build an Android app:

```
npm install
npm run android:add
npm run android:sync
npm run android:open
```

This opens Android Studio, where you can run it on a phone or build an APK. Camera permission is added when gesture control lands.

## Tests
`npm test` runs the game headless in Node for 25 minutes of play with two input styles and reports any errors.
