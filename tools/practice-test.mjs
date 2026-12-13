// Checks practice mode: the step rules in www/js/practice/practice-core.js, then the
// practice screen in a fake page with a fake camera: free practice of a seal
// and of a skill, the drill with its time limit, and that practice never
// touches the game.
import { Practice, sealStep, skillStep, drillSteps, shuffle, DRILL_STEP_MS } from '../www/js/practice/practice-core.js';
import { makePage } from './harness.mjs';

let fails = 0, runs = 0;
const check = (ok, what) => { runs++; if (!ok) { fails++; console.log('FAIL', what); } };
let sd = 9; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;

/* ---- rules ---- */
const SEALS = ['rat', 'ox', 'tiger', 'hare', 'dragon', 'snake', 'horse', 'ram', 'monkey', 'bird', 'dog', 'boar'];
const SKILLS = [{ id: 'coldsnap', name: 'Cold Snap', seq: ['dog', 'hare', 'dog'] }, { id: 'emp', name: 'EMP', seq: ['bird', 'monkey', 'bird'] },
  { id: 'sunstrike', name: 'Sun Strike', seq: ['horse', 'ox', 'horse'] }, { id: 'tornado', name: 'Tornado', seq: ['bird', 'dragon', 'hare'] }];
check(shuffle(SEALS, rnd).slice().sort().join() === SEALS.slice().sort().join(), 'shuffle keeps every seal');
const steps = drillSteps(SEALS, SKILLS, { rand: rnd });
check(steps.length === 15 && steps.slice(0, 12).every(s => s.kind === 'seal') && new Set(steps.slice(0, 12).map(s => s.id)).size === 12, 'drill: every seal once');
check(steps.slice(12).every(s => s.kind === 'skill' && s.seals.length === 4 && s.seals[3] === 'tiger') && new Set(steps.slice(12).map(s => s.id)).size === 3, 'drill: then three different skills ending in Tiger');

let p = new Practice([sealStep('hare')], { loop: true });
check(p.want === 'hare' && p.push('dog', 10).type === 'wrong' && p.slips === 1, 'a wrong seal is a slip');
check(p.push('hare', 20).type === 'step' && p.reps === 1 && p.want === 'hare', 'free practice counts and repeats');
p.push('hare', 30); check(p.reps === 2, 'counts again');

p = new Practice([skillStep(SKILLS[0])], { loop: true });
check(p.push('dog', 0).type === 'good' && p.want === 'hare', 'skill: first seal, next is Hare');
check(p.push('ox', 1).type === 'wrong' && p.want === 'hare', 'skill: a wrong seal keeps your place');
check(p.push('release', 2).type === 'reset' && p.want === 'dog', 'skill: a clap starts it again');
for (const s of ['dog', 'hare', 'dog']) p.push(s, 3);
const ev = p.push('tiger', 4);
check(ev.type === 'step' && ev.step.id === 'coldsnap' && p.reps === 1 && p.want === 'dog', 'skill: Tiger finishes it');

p = new Practice([sealStep('rat'), sealStep('ox'), skillStep(SKILLS[1])], { stepMs: 1000 });
p.start(0);
check(p.push('rat', 300).type === 'step' && p.want === 'ox', 'drill: next step');
check(p.tick(900) === null && p.left(900) === 400, 'drill: time left on the step');
check(p.tick(1400).type === 'miss' && p.want === 'bird', 'drill: out of time moves on');
for (const s of ['bird', 'monkey', 'bird']) p.push(s, 1500);
check(p.push('tiger', 1600).type === 'done' && p.done && p.want === null, 'drill: done after the last step');
const r = p.results(2000);
check(r.hit === 2 && r.total === 3 && r.seals.hit === 1 && r.seals.total === 2 && r.skills.hit === 1 && r.missed[0].id === 'ox', 'drill results: ' + JSON.stringify(r));
check(p.push('rat', 2100).type === 'idle' && p.tick(99999) === null, 'nothing happens after the drill');

/* ---- the practice screen ---- */
const page = await makePage();
const { els, SW, play, gap, errors } = page;
const t = id => els[id].textContent;
els['#practiceOpen'].onclick();
check(!els['#practice'].hidden && els['#start'].hidden, 'practice opens over the start screen');
check(t('#pName') === 'Rat' && /assets\/seals\/rat\.svg/.test(els['#pImg'].src), 'shows the Rat guide first');
check(els['#pPick'].children.length === 12, 'twelve seals to pick from');
await els['#pCamStart'].onclick(); await page.settle();
check(SW.gestures.running && els['#pCamOff'].hidden, 'camera starts from practice');
await play('rat');
check(SW.practice.session.reps === 1 && /Made 1 time/.test(t('#pCount')), 'making Rat counts: ' + t('#pCount'));
check(t('#pSeen') === 'Rat', 'shows what the camera sees');
check(/Match for Rat: 85%/.test(t('#pMatchLbl')), 'shows the match: ' + t('#pMatchLbl'));
await gap(); await play('boar');
check(/That was Boar/.test(t('#pMsg')) && /look alike/.test(t('#pMsg')), 'a look-alike gets a hint: ' + t('#pMsg'));
await play('unsure', 10);
check(t('#pSeen') === 'Maybe Ram', 'an unsure reading says maybe: ' + t('#pSeen'));

SW.practice.choose('tiger');
check(t('#pName') === 'Tiger (casts)' && /look/.test(t('#pLook')), 'Tiger guide with its look-alike note');

SW.practice.setTab('skill'); SW.practice.choose('coldsnap');
check(t('#pName') === 'Dog' && !els['#pSteps'].hidden, 'skill practice starts at its first seal');
await play('dog'); await gap();
check(t('#pName') === 'Hare', 'then Hare');
await play('hare'); await gap(); await play('dog'); await gap(); await play('tiger', 24);
check(SW.practice.session.reps === 1 && /Cold Snap cast/.test(t('#pMsg')), 'Cold Snap done: ' + t('#pMsg'));

SW.practice.setTab('seal'); SW.practice.choose('dog');
await play('none', 16); await play('dog', 16); await gap(); await play('dog', 60);
check(SW.practice.session.reps === 1 && /Lower your hands, then make Dog again/.test(t('#pMsg')), 'holding a counted seal asks to lower hands: ' + t('#pMsg'));
await play('none', 16); await play('dog', 16);
check(SW.practice.session.reps === 2, 'after lowering hands it counts again');
SW.practice.setTab('drill');
check(!els['#pGo'].hidden, 'drill has a start button');
SW.practice.startDrill();
const S = () => SW.practice.session;
let guard = 0;
while (!S().done && guard++ < 40) {
  const want = S().want;
  if (S().index === 3 && S().sub === 0) { await play('none', 30 * 16); continue; }   // sit one out: it times out
  await play('none', 16);   // hands down between seals, so a repeated seal counts again
  await play(want, want === 'tiger' ? 24 : 16);
}
const res = S().results(page.now);
check(S().done && res.total === 15 && res.hit === 14 && res.missed.length === 1, 'drill finishes with one miss: ' + JSON.stringify({ hit: res.hit, total: res.total }));
check(/Drill done: 11 of 12 seals and 3 of 3 skills/.test(t('#pMsg')), 'result line: ' + t('#pMsg'));
check(page.sandbox.localStorage.getItem('spellwall-drill-best') === '14', 'best score saved');

const G = SW.state();
check(!G.started && G.seals.length === 0, 'practice never touched the game');
els['#pClose'].onclick();
check(els['#practice'].hidden && !els['#start'].hidden, 'back to the start screen');
await play('rat');
check(SW.state().seals.length === 0 && SW.gestures.running, 'camera stays on and the idle game ignores seals');
check(DRILL_STEP_MS === 15000, 'fifteen seconds a step');
console.log(errors.length ? 'ERRORS ' + errors.slice(0, 3) : 'no errors');
console.log(fails ? `${fails} of ${runs} failed` : `practice: all ${runs} passed`);
process.exit(fails || errors.length ? 1 : 0);
