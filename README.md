# Invoker: Spellwall

A defense game for the web and Android phones, in a Dota 1 look. Invoker, the Magus of Elements, stands on the Ancient wall and weaves hand seals into ten skills against waves of melee creeps, fel beasts, ogre maulers, harpies and a Thunder Lizard. You can play by touch, by keyboard, or by making the seals with your own hands in front of the camera. Art comes from the TINA Dota 1 design pack; the seal pictures are drawn by `tools/make-seal-art.mjs`.

![The six seals](previews/seal-guide.png)

## How it plays
Make three seals in order to ready a skill, then make **Tiger** to cast it. Order matters: Snake, Ram, Snake is Cold Snap, and no other order is. A fourth seal pushes out the oldest, so you can correct a slip by carrying on. After a cast, the skill stays ready (Tiger again casts it once it recharges) and the next seal starts a new sequence.

| Seal | Hands (as the camera preview shows them) | Key |
|---|---|---|
| Snake | Both fists together, knuckles touching | S |
| Bird | Both hands open, fingers up, thumbs touching | B |
| Ram | Two fingers up on one hand, the other a fist just under it | R |
| Dog | One hand flat with fingers pointing sideways, laid on the other fist | D |
| Ox | Both hands flat with fingers pointing sideways, one above the other | O |
| Tiger | Two fingers up on both hands, side by side. **Casts** | T, Space or Enter |

Backspace clears the sequence. With the camera, one open hand held up on its own for about a second clears it, and an unfinished sequence clears itself after six quiet seconds.

| Skill | Seals, in order |
|---|---|
| Cold Snap | Snake › Ram › Snake |
| Ghost Walk | Snake › Dog › Bird |
| Ice Wall | Snake › Ram › Ox |
| EMP | Bird › Ram › Bird |
| Tornado | Bird › Dog › Snake |
| Alacrity | Bird › Ram › Ox |
| Sun Strike | Ox › Ram › Ox |
| Forge Spirit | Ox › Dog › Snake |
| Chaos Meteor | Ox › Dog › Bird |
| Deafening Blast | Snake › Bird › Ox |

The first seal names the element: Snake is cold like Quas, Bird is storm like Wex, Ox is fire like Exort. Ram in the middle keeps it pure, Dog mixes it. A ready skill also sets the orbs Invoker holds, which power his bolts: each Quas slows the target and slowly repairs the Ancient, each Wex makes bolts fly faster, and each Exort adds 12% damage. Every three waves you pick a blessing; Mirror Image, Sonic Wave and Ravage are the rare ones.

On screen, the three slots above the seal buttons show your sequence so far, and they turn gold when it spells a skill. Tap a skill in the book to load its seals, and tap it again to cast. The **?** button opens the seal guide with a picture of every seal and the skill table.

## Play on the web
The game is `www/index.html` plus `www/assets/`. Serve the folder:

```
npm run serve
```

Then open http://localhost:8080. On a screen at least 900 pixels wide (a laptop or desktop), the camera view, what the camera sees, the seal guide and the skill table sit beside the battlefield. On a phone it keeps the portrait layout, with a small camera preview in the corner.

To use hand seals on the web:

```
npm install
npm run vendor
npm run serve
```

Then open http://localhost:8080 and press **Start camera** (or the hand button at the top) and allow the camera. `npm run vendor` copies the hand-tracking library and downloads its model (about 8 MB) into `www/vendor`, so it works offline. Without it, the game loads them from the public CDN.

The camera only works in the Android app, on localhost, or on an https page. It doesn't work inside the claude.ai preview.

## Hand seals (camera)
Face the camera with both hands in view and close together. Hold each seal until its bar fills (about a third of a second), then move to the next. The readout says which seal it sees, or what is wrong (one hand, hands apart, or which shapes it sees), and the guide card of that seal lights up. If it keeps seeing only one hand, leave a small gap between your hands: touching or overlapping hands are harder to track.

Each seal is a pair of four simple hand shapes: a fist, two fingers up, an open hand pointing up, or a flat hand pointing sideways. The seals are inspired by the traditional zodiac hand seals but simplified so a single camera can tell them apart: real seals interlock the fingers, which hides them from the camera. Which hand makes which shape doesn't matter, so the seals work mirrored and for left-handed players.

Hand tracking runs on the device with MediaPipe Hand Landmarker, set to two hands (`www/seal-gestures.js`). The seal rules are plain functions in `www/seal-core.js`: `classifySeal(hands)` reads a seal from both hands' landmarks, and `SealTracker` does the hold-to-confirm, rides out tracking flicker, and fires each held seal once. To change which shapes make which seal, edit `SEALS` there and in the game's `SEALS` list (same ids).

## Engine
The game is plain HTML, canvas and JavaScript, packaged for Android with Capacitor. The same `www` folder is the web build and the Android app, so there is no engine to switch. The camera and the hand tracking work the same way in both.

## Android app (Capacitor)
The camera needs the game to run as an app or from an https page. To build an Android app:

```
npm install
npm run android:add
npm run android:sync
npm run android:open
```

This opens Android Studio, where you can run it on a phone or build an APK. `android:add` also adds the camera permission, and `android:sync` copies the hand-tracking files into the app. The phone asks for camera permission the first time you tap the hand button.

## Input hook
Every input goes through one layer, so a recognizer only has to send requests:

- `{seal: 'snake' | 'bird' | 'ram' | 'dog' | 'ox'}` adds a seal to the sequence (`'tiger'` casts)
- `{invoke: true, target}` casts the skill the three seals spell
- `{clear: true}` clears the sequence
- `{recipe: id}` loads a skill's three seals
- `{ability: id, target}` casts a skill directly

```js
Spellwall.Input.register({
  id: 'my-recognizer',
  start(emit) { recognizer.onSeal = s => emit(s === 'tiger' ? { invoke: true } : { seal: s }); },
  stop() { recognizer.close(); }
});
```

You can also call `window.Spellwall.addSeal('ox')`, `.clearSeals()`, `.invoke()`, `.loadRecipe('chaosmeteor')` or `.castAbility('chaosmeteor')`. `target` is an optional `{x, y}` in game units (400 wide, top-left origin). Casts answer `{ok: true}` or `{ok: false, reason}`, where reason is `cooldown`, `no-target`, `not-playing`, `unknown`, `no-seals` or `no-skill`.

## Art
`www/assets/` holds art cut from the design pack: the spell icons, the three orbs, the hero and the creep sprites, creep portraits, and one "spell in action" panel per spell that flashes when you cast. Regenerate it with:

```
node tools/extract-assets.mjs "path\to\TINA_DOTA1_DesignPack_2026-12-12"
```

`www/assets/seals/` holds the seal pictures. They are drawn from the same made-up hands the tests use, so each picture shows exactly the shape the recognizer looks for. Redraw them with `npm run art`.

## Tests
`npm test` checks the seal rules with made-up hands (every seal at different sizes, tilts, places and camera shapes, with jitter, plus shapes that must not count), plays seals through the camera module with a fake camera into the real game, and plays the game headless in Node for 25 minutes with three input styles, reporting any errors.
