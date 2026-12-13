/* Practice mode rules, without any page or camera, so they can be tested in
   Node. A practice is a list of steps; each step is one seal, or a skill's
   three seals followed by Tiger. push() takes each seal the camera confirms.

   Free practice loops one step and counts how many times you made it. The
   drill runs every seal once in a shuffled order and then a few skills, with
   a time limit per step, and counts hits and misses. */

export const DRILL_STEP_MS = 15000;

/** A shuffled copy (rand returns 0..1). */
export function shuffle(list, rand = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const sealStep = id => ({ kind: 'seal', id, seals: [id] });
export const skillStep = (skill, cast = 'tiger') => ({ kind: 'skill', id: skill.id, name: skill.name, seals: [...skill.seq, cast] });

/** Every seal once, shuffled, then skillCount different skills. */
export function drillSteps(sealIds, skills, { rand = Math.random, skillCount = 3, cast = 'tiger' } = {}) {
  return [...shuffle(sealIds, rand).map(sealStep), ...shuffle(skills, rand).slice(0, skillCount).map(s => skillStep(s, cast))];
}

export class Practice {
  /** steps: from sealStep / skillStep / drillSteps. loop: repeat forever (free
      practice). stepMs: time allowed per step, 0 for no limit. */
  constructor(steps, { loop = false, stepMs = 0, release = 'release' } = {}) {
    Object.assign(this, { steps, loop, stepMs, release });
    this.start(0);
  }
  start(t) {
    this.index = 0; this.sub = 0; this.t0 = t; this.stepT = t; this.done = false;
    this.reps = 0; this.slips = 0; this.log = [];      // log: { step, hit, ms }
  }
  get step() { return this.steps[this.index] || null; }
  /** The seal the current step wants next. */
  get want() { const s = this.step; return s && !this.done ? s.seals[this.sub] : null; }
  /** Time left on this step, or null with no limit. */
  left(t) { return this.stepMs && !this.done ? Math.max(0, this.stepMs - (t - this.stepT)) : null; }

  next(t, hit) {
    this.log.push({ step: this.step, hit, ms: t - this.stepT });
    this.sub = 0; this.stepT = t;
    if (this.loop) { if (hit) this.reps++; return; }
    this.index++;
    if (this.index >= this.steps.length) this.done = true;
  }

  /** A seal the camera confirmed. Returns what happened:
      { type: 'good' | 'step' | 'wrong' | 'reset' | 'done' | 'idle', got, want } */
  push(got, t) {
    const want = this.want;
    if (!want) return { type: 'idle', got };
    if (got === this.release) { const had = this.sub; this.sub = 0; return { type: had ? 'reset' : 'idle', got, want: this.step.seals[0] }; }
    if (got !== want) { this.slips++; return { type: 'wrong', got, want }; }
    this.sub++;
    if (this.sub < this.step.seals.length) return { type: 'good', got, want: this.want };
    const step = this.step;
    this.next(t, true);
    return { type: this.done ? 'done' : 'step', got, step };
  }

  /** Call often: moves on when a step runs out of time. */
  tick(t) {
    const left = this.left(t);
    if (left === null || left > 0) return null;
    const step = this.step;
    this.next(t, false);
    return { type: this.done ? 'done' : 'miss', step };
  }

  /** Totals for the drill's result card. */
  results(t) {
    const by = kind => { const l = this.log.filter(e => e.step.kind === kind); return { hit: l.filter(e => e.hit).length, total: l.length }; };
    const hits = this.log.filter(e => e.hit);
    return {
      hit: hits.length, total: this.log.length, seals: by('seal'), skills: by('skill'), slips: this.slips,
      ms: t - this.t0, avgMs: hits.length ? Math.round(hits.reduce((s, e) => s + e.ms, 0) / hits.length) : 0,
      missed: this.log.filter(e => !e.hit).map(e => e.step)
    };
  }
}
