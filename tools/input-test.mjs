// Checks the built-in input sources (ui/controls.js) on the fake page: the
// seal keys, the panel buttons, and how they behave when a button has focus
// or a screen reader clicks a button.
import { makePage } from './harness.mjs';
const page = await makePage();
const { els, errors, SW, keyListeners } = page;
els['#go'].onclick();
await page.step(30);
let fails = 0; const check = (ok, what) => { if (!ok) { fails++; console.log('FAIL', what); } };
const seq = () => SW.state().seals.join();

// fake event targets: plain page, a focused button outside the panel, a seal button in the panel
const body = { closest: () => null };
const button = { closest: s => (s === 'button' ? button : null) };
const sealBtn = id => { const b = { dataset: { seal: id }, closest: s => (s === 'button' || s === '.seal' ? b : null) }; return b; };
const key = (k, target = body) => { let stopped = false; const ev = { key: k, target, preventDefault() { stopped = true; } }; for (const f of keyListeners) f(ev); return stopped; };
const panel = els['#panel'].l;

SW.clearSeals();
key('a'); key('s');
check(seq() === 'dragon,snake', 'seal keys add seals: ' + seq());
SW.clearSeals();

// after clicking a button such as Mute, it keeps focus; seal keys must still work
key('a', button); key('s', button);
check(seq() === 'dragon,snake', 'seal keys work while a button has focus: ' + seq());
check(!key(' ', button) && !key('Enter', button), 'Space and Enter are left to the focused button');
check(seq() === 'dragon,snake', 'Space on a focused button does not cast');
key('Backspace', button);
check(seq() === '', 'Backspace clears while a button has focus');
// a modifier key leaves the browser's own shortcut alone
key('a', body); const ctrl = { key: 'r', ctrlKey: true, target: body, preventDefault() {} }; for (const f of keyListeners) f(ctrl);
check(seq() === 'dragon', 'Ctrl+R is not a seal: ' + seq());
SW.clearSeals();

// panel buttons: a pointer press, a keyboard press, and a click from a screen reader
panel.pointerdown({ target: sealBtn('ox'), preventDefault() {} });
check(seq() === 'ox', 'pointer press on a seal button: ' + seq());
panel.keydown({ key: 'Enter', target: sealBtn('bird'), preventDefault() {} });
check(seq() === 'ox,bird', 'Enter on a seal button: ' + seq());
check(typeof panel.click === 'function', 'panel listens for clicks');
if (panel.click) {
  await page.step(30);
  panel.click({ detail: 0, target: sealBtn('dog'), preventDefault() {} });
  check(seq() === 'ox,bird,dog', 'screen reader click on a seal button: ' + seq());
  SW.clearSeals();
  panel.pointerdown({ target: sealBtn('ox'), preventDefault() {} });
  panel.click({ detail: 1, target: sealBtn('ox'), preventDefault() {} });
  check(seq() === 'ox', 'a mouse press and its click count once: ' + seq());
  SW.clearSeals();
  panel.keydown({ key: 'Enter', target: sealBtn('ox'), preventDefault() {} });
  panel.click({ detail: 0, target: sealBtn('ox'), preventDefault() {} });
  check(seq() === 'ox', 'a key press and the click it may cause count once: ' + seq());
}

console.log(errors.length ? 'ERRORS ' + errors.join(' | ') : 'no errors');
if (fails || errors.length) { console.log('input:', fails, 'failed'); process.exit(1); }
console.log('input: all passed');
