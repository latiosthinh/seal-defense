# Seal Defense: Spellwall

A portrait defense game for Android phones. An old sage on a castle wall mixes three orbs, Frost, Thorn and Flame, to cast spells against waves of goblins, ash hounds, bog ogres, gargoyles and an iron warlord.

![Battle](previews/dark-battle.png)

## Play
The whole game is one file: `www/index.html`. Open it in Chrome, or serve the folder:

```
npm run serve
```

Then open http://localhost:8080 on your computer, or on your phone on the same Wi-Fi.

## How it plays
Tap three orbs, then Cast. Order doesn't matter, and a new orb pushes out the oldest. Tap a spell in the book to load its mix, and tap it again to cast. Keys: 1, 2, 3 for orbs, Space to cast.

| Orbs | Spell |
|---|---|
| Frost Frost Frost | Glacier Wall |
| Frost Frost Thorn | Whirlwind |
| Frost Frost Flame | Storm Lash |
| Thorn Thorn Thorn | Bramble Snare |
| Frost Thorn Thorn | Stone Warden |
| Thorn Thorn Flame | Blade Rain |
| Flame Flame Flame | Sunlance |
| Frost Flame Flame | Flame Breath |
| Thorn Flame Flame | Cinder Comet |
| Frost Thorn Flame | Wellspring |

Orbs you hold also power the sage's bolts: each Frost slows the target, each Thorn slowly repairs the wall, and each Flame adds 12% damage.

## Input hook (for camera gestures)
Every input goes through one layer, so a gesture recognizer only has to send requests:

- `{orb: 'frost' | 'thorn' | 'flame'}` adds an orb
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

You can also call `window.Spellwall.addOrb('flame')`, `.invoke()`, `.loadRecipe('meteor')` or `.castAbility('meteor')`. `target` is an optional `{x, y}` in game units (400 wide, top-left origin).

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
