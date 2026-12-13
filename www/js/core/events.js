/* A small synchronous event channel from the game rules to the screen, so
   rules never touch the page:
     toast (text)            a short message over the battlefield
     fx ({ el, id, cls })    flash a button: el is 'skill', 'seal' or 'cast'
     wave (n)                a wave started
     upgrade ()              pick a blessing (G.hold is already set)
     over ()                 the Ancient fell
     art ()                  a design-pack image finished loading */
const subs = new Map();
export function on(name, fn) { if (!subs.has(name)) subs.set(name, []); subs.get(name).push(fn); }
export function emit(name, ...args) { for (const fn of subs.get(name) || []) fn(...args); }
