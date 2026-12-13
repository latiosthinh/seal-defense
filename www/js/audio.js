/* ---------------- sound ---------------- */
export const Snd = {
  ac: null, muted: false, nb: null, last: {},
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume().catch(() => {}); return; }
    try {
      this.ac = new (window.AudioContext || window.webkitAudioContext)();
      const n = this.ac.sampleRate; this.nb = this.ac.createBuffer(1, n, n);
      const d = this.nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ac = null; }
  },
  env(g, vol, dur) { const t = this.ac.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); },
  tone(f1, f2, dur, type, vol) {
    const a = this.ac, o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    this.env(g, vol, dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, f1, f2, vol, kind) {
    const a = this.ac, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
    s.buffer = this.nb; f.type = kind || 'lowpass'; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    this.env(g, vol, dur); s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + dur + 0.02);
  }
};
export function sfx(k) {
  const s = Snd; if (!s.ac || s.muted) return;
  const now = performance.now(); if (now - (s.last[k] || 0) < 60) return; s.last[k] = now;
  try {
    switch (k) {
      case 'pew': s.tone(900, 500, 0.07, 'triangle', 0.035); break;
      case 'hit': s.noise(0.06, 2000, 600, 0.05); break;
      case 'thud': s.noise(0.18, 400, 60, 0.25); break;
      case 'boom': s.noise(0.9, 1200, 40, 0.5); s.tone(90, 30, 0.6, 'sine', 0.35); break;
      case 'fire': s.noise(0.45, 3000, 300, 0.3, 'bandpass'); break;
      case 'whoosh': s.noise(1.2, 300, 1800, 0.22, 'bandpass'); break;
      case 'charge': s.tone(300, 1200, 1.0, 'sine', 0.06); break;
      case 'beam': s.tone(1400, 200, 0.6, 'sawtooth', 0.08); s.noise(0.5, 4000, 400, 0.2); break;
      case 'ice': s.tone(1800, 2600, 0.25, 'sine', 0.08); s.noise(0.3, 6000, 2000, 0.12, 'highpass'); break;
      case 'shatter': s.noise(0.35, 7000, 1500, 0.15, 'highpass'); break;
      case 'root': s.noise(0.5, 200, 900, 0.2, 'bandpass'); break;
      case 'fall': s.tone(1200, 200, 1.0, 'sine', 0.05); break;
      case 'clink': s.tone(2400 + Math.random() * 800, 1800, 0.06, 'triangle', 0.04); break;
      case 'zap': s.noise(0.25, 8000, 1000, 0.2, 'highpass'); s.tone(200, 60, 0.2, 'square', 0.06); break;
      case 'chime': s.tone(660, 990, 0.5, 'sine', 0.1); s.tone(990, 1320, 0.6, 'sine', 0.07); break;
      case 'golem': s.noise(0.6, 300, 50, 0.4); s.tone(70, 40, 0.5, 'sine', 0.3); break;
      case 'wave': s.tone(220, 330, 0.5, 'triangle', 0.1); break;
      case 'no': s.tone(200, 150, 0.12, 'square', 0.04); break;
      case 'orb': s.tone(520, 880, 0.12, 'sine', 0.07); s.tone(1300, 1750, 0.09, 'triangle', 0.03); break;
    }
  } catch (e) { /* audio is optional */ }
}
