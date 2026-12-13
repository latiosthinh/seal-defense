import { Snd } from '../audio.js';
import { Input } from '../core/input.js';
import { SEALS } from '../data/seals.js';
import { current } from '../systems/sequence.js';
import { panel } from './hud.js';


/* built-in input sources */
Input.register({
  id: 'buttons',
  start(emit) {
    this.go = el => {
      const o = el.closest('.seal'), s = el.closest('.sp'), c = el.closest('#cast'), x = el.closest('#clear');
      if (o) return emit({ seal: o.dataset.seal });
      if (c) return emit({ invoke: true });
      if (x) return emit({ clear: true });
      if (s) return emit(current() === s.dataset.id ? { invoke: true } : { recipe: s.dataset.id });
    };
    this.h = ev => { if (!ev.target.closest('button')) return; ev.preventDefault(); Snd.init(); this.go(ev.target); };
    this.k = ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest('button')) { ev.preventDefault(); this.keyAt = performance.now(); this.go(ev.target); } };
    // screen readers and switch access send a click with no pointer press (detail 0);
    // skip the click a key press may still cause, which keydown already handled
    this.c = ev => {
      if (ev.detail !== 0 || !ev.target.closest('button') || performance.now() - (this.keyAt ?? -1e9) < 500) return;
      Snd.init(); this.go(ev.target);
    };
    panel.addEventListener('pointerdown', this.h); panel.addEventListener('keydown', this.k); panel.addEventListener('click', this.c);
  },
  stop() { panel.removeEventListener('pointerdown', this.h); panel.removeEventListener('keydown', this.k); panel.removeEventListener('click', this.c); }
});
Input.register({
  id: 'keys',
  start(emit) {
    this.h = ev => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      // a focused button (Mute, Screen shake...) keeps Space and Enter for itself,
      // but the seal letters and Backspace still work
      const onButton = ev.target.closest && ev.target.closest('button');
      if (onButton && (ev.key === ' ' || ev.key === 'Enter')) return;
      const k = (ev.key || '').toLowerCase(), s = SEALS.find(x => x.key === k);
      if (s) emit({ seal: s.id });
      else if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); emit({ invoke: true }); }
      else if (ev.key === 'Backspace' || ev.key === 'Delete') { ev.preventDefault(); emit({ clear: true }); }
    };
    addEventListener('keydown', this.h);
  },
  stop() { removeEventListener('keydown', this.h); }
});
