// What stands behind the buildings is not drawn. A coarse map of how high the city is at least (2.5 m cells) is walked from the eye to each block, person and car.
import { lots, places, coast } from './map.js';
const S = 2.5, X0 = -470, Z0 = -830, W = 340, H = 680, map = new Uint8Array(W * H); // metres, never higher than the real walls
let ex = 0, ey = 2, ez = 0, on = false; const HT = { tower: 0, lux: 3.0, hotel: 3.0, glass: 3.2, hut: 1.6, bungalow: 2.4 }, IN = { bungalow: .55, hut: .75, lux: .62, hotel: .7, glass: .8 };
function box(b, h, k) { const c = Math.cos(b.r), s = Math.sin(b.r), R = Math.hypot(b.hw, b.hd); for (let j = Math.floor((b.z - R - Z0) / S); j <= (b.z + R - Z0) / S; j++) for (let i = Math.floor((b.x - R - X0) / S); i <= (b.x + R - X0) / S; i++) { if (i < 0 || j < 0 || i >= W || j >= H) continue; const dx = X0 + (i + .5) * S - b.x, dz = Z0 + (j + .5) * S - b.z, u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < b.hw * k && Math.abs(v) < b.hd * k) { const q = j * W + i; if (h > map[q]) map[q] = h; } } }
export function init() {
  for (const b of lots) { const h = HT[b.t] ?? 3.05; box(b, Math.min(250, h ? b.fl * h : 9), IN[b.t] ?? .86); if (b.t === 'tower') box(b, Math.min(250, b.fl * 3), .45); }
  const P = { csmt: [11, .8], bmc: [14, .75], court: [15, .75], taj: [17, .8], tajt: [60, .7], csmvs: [9, .6], eros: [12, .7], regal: [13, .75], churchgate: [12, .8], bse: [70, .6], market: [6, .7], townhall: [8, .7], wankhede: [10, .7] };
  for (const p of places) if (P[p.id] && p.hw) box(p, P[p.id][0], P[p.id][1]); on = true;
}
export const eye = (x, y, z) => { ex = x; ey = y; ez = z; };
export const cellH = (x, z) => map[((z - Z0) / S | 0) * W + ((x - X0) / S | 0)] | 0;
/** Can the top of something at (x, y, z) be seen from the eye? Says yes when unsure. */
export function sees(x, y, z) {
  if (!on) return true; const dx = x - ex, dz = z - ez, D = Math.hypot(dx, dz); if (D < 12) return true; const n = D / 2.3 | 0, st = 1 / n; let px = (ex - X0) / S, pz = (ez - Z0) / S; const ax = dx * st / S, az = dz * st / S, ay = (y - ey) * st; let h = ey + .4;
  for (let i = 1; i < n - 1; i++) { px += ax; pz += az; h += ay; if (i < 2) continue; if (px < 0 || pz < 0 || px >= W || pz >= H) return true; if (map[(pz | 0) * W + (px | 0)] > h) return false; } return true;
}
/** A square block of half-width r whose highest point is y. */
export function block(x, z, r, y) {
  if (Math.abs(x - ex) < r + 8 && Math.abs(z - ez) < r + 8) return true; const N = 9;
  for (let i = 0; i <= N; i++) { const t = (i / N * 2 - 1) * r; if (ex < x - r && sees(x - r, y, z + t) || ex > x + r && sees(x + r, y, z + t) || ez < z - r && sees(x + t, y, z - r) || ez > z + r && sees(x + t, y, z + r)) return true; } return false;
}
