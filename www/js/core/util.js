export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const backOut = k => { const c = 1.70158; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; };
