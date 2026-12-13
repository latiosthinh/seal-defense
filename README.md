# Invoker: Spellwall

A defense game for the web and Android phones, in a Dota 1 look. Invoker, the Magus of Elements, stands on the Ancient wall and weaves hand seals into ten skills against waves of melee creeps, fel beasts, ogre maulers, harpies and a Thunder Lizard. You can play by touch, by keyboard, or by making the seals with your own hands in front of the camera. Art comes from the TINA Dota 1 design pack; the seal pictures are drawn by `tools/make-seal-art.mjs`.

![The twelve seals](previews/seal-guide.png)

## How it plays
Make three seals in order to ready a skill, then make **Tiger** to cast it. Order matters: Dog, Hare, Dog is Cold Snap, and no other order is. A fourth seal pushes out the oldest, so you can correct a slip by carrying on. After a cast, the skill stays ready (Tiger again casts it once it recharges) and the next seal starts a new sequence.

The game uses the twelve traditional hand seals, one for each animal of the zodiac. The keys are laid out like the seal chart, four to a row.

| Seal | Hands | Key |
|---|---|---|
| Rat | Two fingers of one hand point up, and the other hand closes around them. | Q |
| Ox | Both hands flat and level, crossed over each other, thumbs out like horns. | W |
| Tiger | Fingers laced, both index and middle fingers pressed together pointing up. **Casts** | E, Space or Enter |
| Hare | One hand points two fingers into the other, which holds them with its pinky out. | R |
| Dragon | Fingers laced, pinkies pointing down with tips touching, thumbs crossed on top. | A |
| Snake | Hands clasped with fingers laced, upright, one thumb over the other. | S |
| Horse | Index fingertips touch at the top and thumbs touch below, making a triangle. | D |
| Ram | Index and middle fingers of both hands up, one pair in front of the other, the rest folded. | F |
| Monkey | Palms pressed together and level, one pinky slipped between the other thumb and index. | Z |
| Bird | Middle and pinky tips touch, index and ring fingers cross, thumbs touch to make a triangle. | X |
| Dog | One hand flat on top of the other fist. | C |
| Boar | Palms together, fingers half curled, knuckles pointing down. | V |

Backspace clears the sequence. With the camera, clapping your hands together (palms flat, like a prayer) and holding it for about a second clears it, and an unfinished sequence clears itself after six quiet seconds.

| Skill | Seals, in order, then Tiger |
|---|---|
| Cold Snap | Dog › Hare › Dog |
| Ghost Walk | Rat › Dog › Bird |
| Ice Wall | Dog › Ox › Dragon |
| EMP | Bird › Monkey › Bird |
| Tornado | Bird › Dragon › Hare |
| Alacrity | Monkey › Bird › Horse |
| Sun Strike | Horse › Ox › Horse |
| Forge Spirit | Boar › Horse › Dog |
| Chaos Meteor | Snake › Ram › Horse |
| Deafening Blast | Ox › Monkey › Rat |

Why these: Tiger is the cast seal because it ends many well-known techniques in the anime, and keeping it out of every combo means a cast can never be mistaken for part of a sequence. The combos also avoid the pairs the camera mixes up most (Rat and Boar, Tiger and Ram, Snake and Dragon, Monkey and Boar): no combo puts two of them side by side, and no two combos differ only by a look-alike, so one misread can't cast the wrong skill. Every one of the eleven other seals is used.

A ready skill also sets the orbs Invoker holds, which power his bolts: each Quas slows the target and slowly repairs the Ancient, each Wex makes bolts fly faster, and each Exort adds 12% damage. Every three waves you pick a blessing; Mirror Image, Sonic Wave and Ravage are the rare ones.

On screen, the three slots above the seal buttons show your sequence so far, and they turn gold when it spells a skill. Tap a skill in the book to load its seals, and tap it again to cast. The **?** button opens the seal guide with a picture of every seal and the skill table.

## Practice mode
Press **Practice the seals** on the start screen. There are no enemies. It has three tabs:

- **Seals:** pick any seal. Its guide picture sits beside the live camera, with what the camera sees, how close your hands are to the seal you picked (in percent), and a bar that fills while you hold it. It counts how many times you've made it, and warns you when it saw a look-alike instead.
- **Skills:** pick a skill and make its three seals and then Tiger. The guide moves to the next seal as you go, a wrong seal keeps your place, and a clap starts the skill again.
- **Drill:** all twelve seals in a random order, then three skills, with fifteen seconds for each step. At the end it shows how many you got, your average time and which ones to look at again, and it keeps your best score on the device.

The camera, and what you do in practice, never touch the game. Close practice (or press Escape) to go back to the start screen.

## Play on the web
The game is the `www` folder: `index.html`, the style sheets in `www/css`, the code in `www/js` and the art in `www/assets`. There is no build step. Serve the folder:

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

Then open http://localhost:8080 and press **Start camera** (or the hand button at the top) and allow the camera. The seal detector model is in the repo (`www/models`, 3.6 MB). `npm run vendor` copies the ONNX Runtime Web files that run it (about 15 MB) into `www/vendor/ort`, so it works offline. Without them, the game loads ONNX Runtime Web from the public CDN.

The camera only works in the Android app, on localhost, or on an https page. It doesn't work inside the claude.ai preview.

## Hand seals (camera)
Face the camera with both hands in front of your chest, about a forearm away, so the seal is clear and not too small. Hold each seal until its bar fills (about a third of a second, a little longer for Tiger), then move to the next. To make the same seal twice in a row, lower your hands for half a second between them. The readout says which seal it sees, or "maybe" and its best guess when it isn't sure, and the guide card of that seal lights up.

Recognition uses a small image detector trained on photos of these seals: the YOLOX-Nano model from [NARUTO-HandSignDetection](https://github.com/Kazuhito00/NARUTO-HandSignDetection) by Kazuhito Takahashi (MIT license, see `www/models/README.md`). It runs on the device with ONNX Runtime Web, reads each frame as a whole picture of both hands, and gives a score for each of the twelve seals plus a clap. It's needed because real seals lace and hide the fingers, which hand-landmark trackers can't follow. Its author notes that Rat and Boar can be confused, and that some backgrounds and clothes cause misses: a plain background and good light help.

The code is split so the rules can be tested in Node: `www/js/seal/seal-core.js` holds the seal list, turns a frame into the model's input, decodes its output, decides which seal it is (`readSeal`, at least 60% sure) and does the hold-to-confirm (`SealTracker`). `www/js/seal/seal-detector.js` loads the model and `www/js/seal/seal-gestures.js` runs the camera, draws the box and the hold bar, and sends seals to the game.

## Engine
The game is plain HTML, canvas and JavaScript, packaged for Android with Capacitor. The same `www` folder is the web build and the Android app, so there is no engine to switch. The camera and the hand tracking work the same way in both.

## Code layout
The code is plain ES modules that the browser loads directly, with no bundler. `www/index.html` holds only the markup and loads `js/main.js`.

```
www/
  index.html          markup only
  css/game.css        the game screen, panel and overlays
  css/practice.css    practice mode
  js/
    main.js           entry: the game, then the camera and practice modules
    game.js           wires input to the rules and starts the loop
    loop.js           sizing and the frame loop
    api.js            window.Spellwall, the game's public face
    audio.js          sound effects
    data/             seals, skills, creeps and blessings (no logic)
    core/             game state, view size, input layer, events, helpers
    systems/          the rules: seal sequence, spells, hero, creeps, summons, waves, effects
    render/           canvas drawing: scenery, castle, units, effects, the frame
    ui/               the HUD, guide, buttons and keys, start, pause, blessing and game over screens
    seal/             camera hand seals: seal rules, the detector, the camera module
    practice/         practice mode: its rules and its screen
```

A few rules keep it easy to change:

- The rules in `systems/` never touch the page. They change the game state in `core/state.js` and send events (`core/events.js`) such as `toast`, `wave`, `upgrade` and `over`, which `ui/` listens to.
- Each shared value has one owner that sets it: the game state in `core/state.js`, the view size in `core/view.js`, the background layers in `render/scenery.js`. Other modules read them.
- `data/seals.js` builds on the seal list in `seal/seal-core.js`, so there is one list of seals.
- The camera and practice modules use the game only through `api.js`.

`npm run lint` checks the code with ESLint (run `npm install` first).

## Android app (Capacitor)
The camera needs the game to run as an app or from an https page. To build an Android app:

```
npm install
npm run android:add
npm run android:sync
npm run android:open
```

This opens Android Studio, where you can run it on a phone or build an APK. `android:add` also adds the camera permission, and `android:sync` copies the ONNX Runtime files into the app. The phone asks for camera permission the first time you tap the hand button.

## Input hook
Every input goes through one layer, so a recognizer only has to send requests:

- `{seal: 'rat' | 'ox' | 'hare' | 'dragon' | 'snake' | 'horse' | 'ram' | 'monkey' | 'bird' | 'dog' | 'boar'}` adds a seal to the sequence (`'tiger'` casts)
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

You can also call `window.Spellwall.addSeal('horse')`, `.clearSeals()`, `.invoke()`, `.loadRecipe('chaosmeteor')` or `.castAbility('chaosmeteor')`. `target` is an optional `{x, y}` in game units (400 wide, top-left origin). Casts answer `{ok: true}` or `{ok: false, reason}`, where reason is `cooldown`, `no-target`, `not-playing`, `unknown`, `no-seals` or `no-skill`.

## Art
`www/assets/` holds art cut from the design pack: the spell icons, the three orbs, the hero and the creep sprites, creep portraits, and one "spell in action" panel per spell that flashes when you cast. Regenerate it with:

```
node tools/extract-assets.mjs "path\to\TINA_DOTA1_DesignPack_2026-12-12"
```

`www/assets/seals/` holds original pictures of the twelve seals and the clap, drawn as SVG by `tools/make-seal-art.mjs` from simple hand parts. Redraw them with `npm run art`. `previews/seal-guide.png` is a sheet of all twelve.

## Tests
`npm test` runs:

- `tools/seal-test.mjs`: the seal list and keys, that the game and the seal rules agree, the rules the combos follow (no Tiger inside a combo, no look-alikes side by side), the model's input and output decoding with made-up outputs, and the hold-to-confirm timing.
- `tools/seal-wiring-test.mjs`: plays seals from a fake camera through the camera module into the real game: skills cast in order and only in order, short holds and unsure readings add nothing, a clap clears.
- `tools/detector-test.mjs`: checks the model file, and when ONNX Runtime Web is installed, runs the real model on blank and noisy frames to check it sees no seal there.
- `tools/practice-test.mjs`: the practice rules, then practice mode on a fake page: a seal, a skill, a whole drill with one step left to time out, and that the game is untouched.
- `tools/input-test.mjs`: the keyboard and the panel buttons, including seal keys while a button has focus and clicks from a screen reader.
- `tools/rules-test.mjs`: the game rules: the seal sequence, cooldowns, damage, pause, waves and the repair between them, blessings, game over and the best score, and the input layer.
- `tools/sim.mjs`: plays the game headless for 25 minutes with three input styles and fails on any error. `SEED=7 node tools/sim.mjs book` makes a run repeatable, which is how the module split was checked: every seeded run printed exactly what it printed before.

The tests load the real modules from `www/js` on a fake page (`tools/globals.mjs`, `tools/harness.mjs`), so they need no browser.
