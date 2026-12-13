import { rand } from '../core/util.js';
import { HZ, VW, wallY } from '../core/view.js';

export const clouds = [0, 1, 2].map(i => ({ x: i * 170 - 60, y: 0.15 + i * 0.3, s: 0.8 + i * 0.25 }));
export const motes = Array.from({ length: 26 }, () => ({ x: rand(0, 400), y: rand(70, 700), vx: rand(-4, 4), vy: rand(-26, -10), ph: rand(0, 6.28) }));
export function updAmbient(dt) {
  for (const c of clouds) { c.x += 7 * dt; if (c.x > VW + 160) c.x = -160; }
  for (const m of motes) { m.ph += dt; m.x += (m.vx + Math.sin(m.ph * 0.7) * 6) * dt; m.y += (m.vy + Math.cos(m.ph * 0.5) * 4) * dt; if (m.x < -10) m.x = VW + 10; if (m.x > VW + 10) m.x = -10; if (m.y < HZ) { m.y = wallY - rand(0, 40); m.x = rand(0, VW); } }
}
