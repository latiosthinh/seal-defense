// Runs the game and the camera module together in Node with a fake camera and
// a fake seal detector that plays a script of seals, then checks that the
// seals built the right sequence, Tiger cast the right skill, and the clap
// and the quiet timeout clear a wrong sequence.
import { makePage } from './harness.mjs';
const page = await makePage();
const { els, errors, cam, play, gap, SW } = page;
els['#go'].onclick();
await page.step(200);                        // let the first wave arrive
els['#cam'].l.click();                       // turn the camera on
await page.settle();
const G = () => SW.state();
let fails = 0; const check = (ok, what) => { if (!ok) { fails++; console.log('FAIL', what); } };
check(SW.Input.list().includes('gesture'), 'gesture source registered');

await play('dog'); await gap(); await play('hare'); await gap(); await play('dog');
check(G().seals.join() === 'dog,hare,dog', 'Dog, Hare, Dog in order: ' + G().seals.join());
check(SW.current() === 'coldsnap', 'Cold Snap is ready');
check(/Cold Snap/.test(els['#camLabel'].textContent), 'label says Cold Snap is ready: ' + els['#camLabel'].textContent);
check(G().orbs.join() === 'quas,quas,quas', 'ready skill sets the orbs');
const before = G().cds.coldsnap;
await play('tiger', 24);
check(before === 0 && G().cds.coldsnap > 0, 'Tiger cast Cold Snap');
check(G().spent, 'sequence is spent after a cast');
await play('tiger', 60);
check(G().cds.coldsnap > 0 && G().spent, 'holding Tiger does not cast twice');

// order matters: the same three seals in another order are a different skill or none
await play('hare'); await gap(); await play('dog'); await play('none', 4); await play('dog');
check(G().seals.join() === 'hare,dog', 'Dog held across a short gap counts once: ' + G().seals.join());
await play('none', 20); await play('dog');
check(G().seals.join() === 'hare,dog,dog' && SW.current() === null, 'Hare, Dog, Dog is not a skill');
await play('tiger', 24);
check(G().seals.length === 3 && !G().spent, 'Tiger with no skill keeps the seals');
check(/order/.test(els['#camLabel'].textContent), 'label explains: ' + els['#camLabel'].textContent);

// a short Tiger flash does not cast: it needs a longer hold than other seals
await play('none', 10); await play('horse'); await gap(); await play('ox'); await gap(); await play('horse');
check(SW.current() === 'sunstrike', 'Horse, Ox, Horse readies Sun Strike: ' + G().seals.join());
await play('tiger', 12);
check(G().cds.sunstrike === 0, 'a Tiger shorter than its hold does not cast');

// a clap held clears; a quick clap does not
await play('none', 10); await play('clap', 16);
check(G().seals.length === 3, 'a short clap does not clear');
await play('clap', 40);
check(G().seals.length === 0, 'holding a clap clears');

// unsure readings, other hand shapes and a flicker add nothing
await play('unsure', 30); await play('unknown', 20); await play('ox', 4); await play('none', 20);
check(G().seals.length === 0, 'unsure, unknown and a flicker add nothing: ' + G().seals.join());

// a sliding window: four seals keep the last three
await play('bird'); await gap(); await play('snake'); await gap(); await play('ram'); await gap(); await play('horse');
check(G().seals.join() === 'snake,ram,horse' && SW.current() === 'chaosmeteor', 'last three seals make Chaos Meteor: ' + G().seals.join());
// Chaos Meteor needs creeps on the field
for (let i = 0; i < 1800 && !(G().state === 'fight' && G().enemies.filter(e => e.hp > 0 && e.y > 0).length >= 3); i++) await play('none', 1);
await play('tiger', 24);
check(G().cds.chaosmeteor > 0, 'Tiger cast Chaos Meteor: ' + els['#camLabel'].textContent);
await play('rat');
check(G().seals.join() === 'rat', 'after a cast the next seal starts a new sequence');

// an unfinished sequence clears itself after a quiet spell
await play('none', 30 * 7);
check(G().seals.length === 0, 'unfinished sequence clears after a few quiet seconds');

// practice borrows the camera: seals go to the listener, not the game
const heard = [];
SW.gestures.setListener(e => { if (e.fired) heard.push(e.fired); });
await play('monkey'); await gap(); await play('boar');
check(heard.join() === 'monkey,boar' && G().seals.length === 0, 'with a listener, seals go to practice: ' + heard.join());
SW.gestures.setListener(null);
await play('monkey');
check(G().seals.join() === 'monkey', 'without it, seals go back to the game');
check(page.detections > 100, 'detector ran ' + page.detections + ' times');

els['#cam'].l.click();
check(!SW.Input.list().includes('gesture') && cam.stopped === 1, 'camera stops and source unregisters');
console.log(errors.length ? 'ERRORS ' + errors.slice(0, 3) : 'no errors');
console.log(fails ? `${fails} failed` : 'seal wiring: all passed');
process.exit(fails || errors.length ? 1 : 0);
