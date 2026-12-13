// Checks the game rules on the fake page: the seal sequence, cooldowns,
// damage, waves and breaks, blessings, pause, game over and the input layer.
import { makePage } from './harness.mjs';
const page = await makePage();
const { els, errors, SW, keyListeners } = page;
let fails = 0; const check = (ok, what) => { if (!ok) { fails++; console.log('FAIL', what); } };
const G = () => SW.state();
els['#practice'].hidden = true;            // practice is closed, as in the page
const press = k => { for (const f of keyListeners) f({ key: k, target: { closest: () => null }, preventDefault() {} }); };

/* ---- before the game starts nothing can be cast ---- */
check(SW.addSeal('dog').reason === 'not-playing', 'no seals before the game starts');
els['#go'].onclick();
check(G().started && G().wave === 0, 'game starts before wave 1');

/* ---- the seal sequence ---- */
check(SW.addSeal('nope').reason === 'unknown', 'unknown seal is refused');
check(SW.invoke().reason === 'no-seals', 'casting with no seals: no-seals');
SW.addSeal('rat'); SW.addSeal('dog'); SW.addSeal('hare'); SW.addSeal('dog');
check(G().seals.join() === 'dog,hare,dog', 'the oldest of four seals drops off');
check(SW.current() === 'coldsnap', 'Dog, Hare, Dog is Cold Snap');
SW.clearSeals(); SW.addSeal('hare'); SW.addSeal('dog'); SW.addSeal('dog');
const wrong = SW.current();
check(wrong !== 'coldsnap', 'another order is not Cold Snap');
if (!wrong) check(SW.invoke().reason === 'no-skill', 'an order no skill uses: no-skill');
for (const id of SW.abilities) check(SW.loadRecipe(id).ok && SW.current() === id, 'recipe for ' + id + ' spells ' + id);
SW.clearSeals();

/* ---- wave 1 arrives; casting, cooldowns and damage ---- */
await page.step(150);
check(G().wave === 1 && G().state === 'fight', 'wave 1 starts after the break');
while (!G().enemies.length) await page.step(10);
const e = G().enemies[0], hp0 = e.hp;
SW.loadRecipe('sunstrike');
const r1 = SW.addSeal('tiger', { target: { x: e.x, y: e.y } });
check(r1.ok, 'Tiger casts the ready skill: ' + JSON.stringify(r1));
check(G().spent && G().cds.sunstrike > 0, 'cast spends the sequence and starts the cooldown');
const cd0 = G().cds.sunstrike;
check(SW.castAbility('sunstrike').reason === 'cooldown', 'a skill on cooldown is refused');
SW.addSeal('ox');
check(G().seals.join() === 'ox', 'the seal after a cast starts a new sequence');
await page.step(30);
check(G().cds.sunstrike < cd0 && G().cds.sunstrike > cd0 - 1.2, 'cooldown counts down with game time');
check(e.hp < hp0 || e.hp <= 0 || !G().enemies.includes(e), 'Sun Strike hurt the creep');
G().cds.sunstrike = 0;
G().mods.cd = 0.5; SW.castAbility('sunstrike', { target: { x: 200, y: 300 } });
const cdFull = G().cds.sunstrike; G().mods.cd = 1;
G().cds.sunstrike = 0; SW.castAbility('sunstrike', { target: { x: 200, y: 300 } });
check(Math.abs(cdFull * 2 - G().cds.sunstrike) < 1e-9, 'faster casting blessing halves the cooldown when cd is 0.5');

/* ---- pause stops the battle ---- */
press('p');
check(G().paused, 'P pauses');
const snap = G().enemies.map(x => x.y).join(), wall = G().wall;
check(SW.castAbility('emp').reason === 'not-playing', 'no casting while paused');
await page.step(60);
check(G().enemies.map(x => x.y).join() === snap && G().wall === wall, 'nothing moves while paused');
press('Escape');
check(!G().paused, 'Escape resumes');

/* ---- clearing a wave gives a break and repairs the Ancient ---- */
const clearWave = async () => { G().queue = []; for (const x of G().enemies) x.hp = 0; G().enemies = []; await page.step(2); };
const half = Math.round(G().wallMax / 2); G().wall = half;
await clearWave();
check(G().state === 'break', 'an empty wave ends in a break');
check(G().wall === half + Math.round(G().wallMax * 0.1), 'the break repairs 10% of the Ancient');
G().wall = G().wallMax - 5; await page.step(110);
check(G().wave === 2, 'the next wave starts after the break');
await clearWave();
check(G().wall <= G().wallMax, 'repair never goes over the maximum');
await page.step(110); await clearWave();
check(G().wave === 3 && G().hold, 'every third wave holds for a blessing');
check(SW.castAbility('emp').reason === 'not-playing', 'no casting while choosing a blessing');
const list = els['#blesslist'].children, picks = list.slice(-3);
check(picks.length === 3, 'three blessings offered');
const mods = JSON.stringify(G().mods), max = G().wallMax;
if (picks[0]) picks[0].onclick();
check(!G().hold, 'picking a blessing resumes the game');
check(JSON.stringify(G().mods) !== mods || G().wallMax !== max, 'the blessing changed something');

/* ---- game over ---- */
await page.step(110);
while (!G().enemies.length) await page.step(10);
G().wall = 1; G().score = 4321;
for (let i = 0; i < 600 && G().state !== 'over'; i++) { for (const x of G().enemies) x.y = 10000; await page.step(1); }
check(G().state === 'over', 'the Ancient falling ends the game');
check(page.sandbox.localStorage.getItem('spellwall-best') === '4321', 'best score saved');
check(SW.addSeal('ox').reason === 'not-playing', 'no seals after game over');
els['#again'].onclick();
check(G().state !== 'over' && G().wave === 0 && G().score === 0, 'Play again starts a fresh game');

/* ---- the input layer ---- */
let stopped = 0, send;
SW.Input.register({ id: 'test', start(emit) { send = emit; }, stop() { stopped++; } });
check(SW.Input.list().includes('test'), 'a new source is listed');
G().state = 'fight';
const r2 = send({ seal: 'bird' });
check(r2 && r2.ok && G().seals.join() === 'bird', 'a source request reaches the game');
check(send({ what: 1 }).reason === 'unknown', 'an unknown request is refused');
SW.Input.register({ id: 'test', start() {}, stop() { stopped++; } });
check(stopped === 1, 'registering the same id stops the old source');
SW.Input.unregister('test');
check(stopped === 2 && !SW.Input.list().includes('test'), 'unregister stops and removes the source');

console.log(errors.length ? 'ERRORS ' + errors.join(' | ') : 'no errors');
if (fails || errors.length) { console.log('rules:', fails, 'failed'); process.exit(1); }
console.log('rules: all passed');
