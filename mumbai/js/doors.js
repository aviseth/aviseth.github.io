// Doors on real buildings, for whoever needs an address: a point on the pavement in front of a wall, facing the street.
import * as M from './map.js';
import * as W from './world.js';
import { spots } from './landmarks.js';
const hy = Math.hypot, taken = [];
export function at(l) { // the wall that is really there, and the side of it that gives on to a pavement
  let o = null; W.near(l.x, l.z, 2, q => { if (!q.rad && q.hw > 2.4 && q.y1 > 4 && hy(q.x - l.x, q.z - l.z) < 5 && (!o || q.hw * q.hd > o.hw * o.hd)) o = q; }); if (!o) return null; const P = (u, v) => [o.x + u * o.c + v * o.s, o.z - u * o.s + v * o.c];
  for (const [u, v] of [[0, o.hd + 1.1], [o.hw + 1.1, 0], [-o.hw - 1.1, 0], [0, -o.hd - 1.1], [o.hw * .5, o.hd + 1.1], [-o.hw * .5, o.hd + 1.1]]) { const [x, z] = P(u, v), r = M.road(x, z); if (r < .5 || r > 6) continue; const q = { x, z }; W.collide(q, .5, .3); if (hy(q.x - x, q.z - z) > .01) continue; const n = Math.abs(v) > o.hd ? [0, Math.sign(v)] : [Math.sign(u), 0]; return { x, z, yaw: Math.atan2(n[0] * o.c + n[1] * o.s, -n[0] * o.s + n[1] * o.c), lot: l, h: o.y1 }; } return null;
}
// the n nearest usable ones to a point, between r0 and r1 metres away and well apart from each other
export function near(x, z, n = 1, o = {}) {
  const { r0 = 0, r1 = 160, gap = 22, keep = 0, t = null } = o, out = [], L = M.lots.map(l => [hy(l.x - x, l.z - z), l]).filter(q => q[0] > r0 && q[0] < r1 + 25 && (!t || t.includes(q[1].t))).sort((a, b) => a[0] - b[0]); if (o.mix) for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; }
  for (const [, l] of L) { const d = at(l); if (!d) continue; const D = hy(d.x - x, d.z - z); if (D < r0 || D > r1 || taken.some(q => hy(q.x - d.x, q.z - d.z) < 6) || out.some(q => hy(q.x - d.x, q.z - d.z) < gap)) continue; out.push(d); if (keep) taken.push(d); if (out.length >= n) break; } return out;
}
export const take = d => { taken.push(d); return d; };
// a clear place to stand near one of the sights, looking at it
export const spot = (id, r = 3) => { const q = spots[id]; for (let i = 0; i < 40; i++) { const a = i * 2.4, d = r + (i / 8 | 0) * .8, x = q[0] + Math.sin(a) * d, z = q[1] + Math.cos(a) * d, c = { x, z }; if (M.road(x, z) < .7) continue; W.collide(c, .5, .3); if (hy(c.x - x, c.z - z) < .01) return [x, z, Math.atan2(q[0] - x, q[1] - z)]; } return [q[0], q[1], 0]; };
