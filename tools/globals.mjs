// Puts a fake browser (document, window, timers, storage...) onto Node's
// global object, so the game's real ES modules can be imported and run.
// One fake page per Node process: modules load once.
export function install(fake) {
  for (const [k, v] of Object.entries(fake)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  globalThis.window = globalThis;
}
export const loadGame = () => import('../www/js/main.js');
