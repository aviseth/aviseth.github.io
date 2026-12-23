// The mason's box of tools for the landmarks: walls with real arched openings, mouldings swept round corners, pillars, doors, steps and railings.
// Everything is drawn in the frame a Kit has been turned to (front = +z). `g.det` is the close-up layer: put small work there.
import { cell } from './tex.js';
import { deck, pic, clearings } from './world.js';
export const Q = Math.PI / 2, PI = Math.PI, SN = Math.sin, CS = Math.cos, OLD = 1 / 25.5, PLAIN = 3 / 25.5, EARTH = 6 / 25.5, PLANK = 13 / 25.5, SLAB = 5 / 25.5, G0 = '#ffffff';
// where sightlife.js finds the painted boards, the people and the walkers of each landmark
export const boards = [], folk = {}, lines = {}, marks = {};
export const sign = (k, key, x, y, z, w, h, e = 0, r = 0) => { const [X, Z] = k.w(x, z); boards.push([key, X, k.y + y, Z, k.r + r, w, h, e]); };
// somebody who stands, sits or works here: look, place, which way (in the plot's frame), what they do
export const who = (k, id, look, x, z, yaw, act = '', o = {}) => { const [X, Z] = k.w(x, z); (folk[id] ||= []).push({ look, x: X, z: Z, yaw: k.r + yaw, act, ...o }); };
// keep the view open round a point of the plot
export const open = (k, ...L) => { for (const [x, z, r] of L) { const [X, Z] = k.w(x, z); clearings.push([X, Z, r]); } };
// people passing through: a line of points they walk along, how many, how fast
export const flow = (k, id, pts, n, looks, o = {}) => { (lines[id] ||= []).push({ pts: pts.map(p => k.w(p[0], p[1])), n, looks, ...o }); };

// four corners of any shape, counter-clockwise, with their own texture points
export function face(G, a, b, c, d, ua, ub, uc, ud) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l < 1e-7) { n = [w[1] * v[2] - w[2] * v[1], w[2] * v[0] - w[0] * v[2], w[0] * v[1] - w[1] * v[0]]; l = Math.hypot(...n) || 1; } n = n.map(q => q / l); const k = G.p.length / 3; G.v(...a, ...n, ...ua); G.v(...b, ...n, ...ub); G.v(...c, ...n, ...uc); G.v(...d, ...n, ...ud); G.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return G; }
const uv = p => [p[0] + 40, p[1]];
export const pane = (G, a, b, c, d, z) => face(G, [...a, z], [...b, z], [...c, z], [...d, z], uv(a), uv(b), uv(c), uv(d));
export const sheet = (G, x0, x1, y0, y1, z) => x1 - x0 > .004 && y1 - y0 > .004 ? G.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0 + 40, y0, x1 + 40, y1]) : G;
// the line of an arch from one springing to the other: r half width, sp springing, ap crown, q how pointed (0 round, .42 the four-centred kind, .8 sharp)
export const curve = (cx, r, sp, ap, n = 12, q = 0) => Array.from({ length: n + 1 }, (_, i) => { const u = -CS(i / n * PI); return [cx + u * r, sp + (ap - sp) * Math.sqrt(Math.max(0, (1 + q) ** 2 - (Math.abs(u) + q) ** 2)) / Math.sqrt((1 + q) ** 2 - q * q)]; });
// the same with scallops cut into it, as over temple porches
export const cusped = (cx, r, sp, ap, lobes = 7, q = .25, dep = .15, m = 4) => curve(cx, r, sp, ap, lobes * m, q).map(([x, y], i) => { const f = 1 - dep * (1 - Math.abs(SN(i / m * PI))) ** 1.4; return [cx + (x - cx) * f, sp + (y - sp) * f]; });
export const holed = (G, x0, x1, y0, y1, z, C) => { const n = C.length - 1; sheet(G, x0, C[0][0], y0, y1, z); sheet(G, C[n][0], x1, y0, y1, z); for (let i = 0; i < n; i++) pane(G, C[i], C[i + 1], [C[i + 1][0], y1], [C[i][0], y1], z); return G; };
export const reveal = (G, C, y0, z0, z1) => { const n = C.length - 1; let s = 0; for (let i = 0; i < n; i++) { const [a, ya] = C[i], [b, yb] = C[i + 1], l = Math.hypot(b - a, yb - ya); face(G, [b, yb, z0], [a, ya, z0], [a, ya, z1], [b, yb, z1], [z0, s + l], [z0, s], [z1, s], [z1, s + l]); s += l; } for (const [p, f] of [[C[0], 1], [C[n], 0]]) { const [x, y] = p, a = f ? z0 : z1, b = f ? z1 : z0; face(G, [x, y0, a], [x, y0, b], [x, y, b], [x, y, a], [a, y0], [b, y0], [b, y], [a, y]); } return G; };
// a moulding that follows an arch: t wide, standing d proud of z. legs carries it down to y0
export function hood(G, C, z, t = .16, d = .08, y0) {
  const P = y0 === undefined ? C : [[C[0][0], y0], ...C, [C[C.length - 1][0], y0]], n = P.length - 1, N = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }), O = P.map((p, i) => [p[0] + N[i][0] * t, p[1] + N[i][1] * t]);
  let s = 0; for (let i = 0; i < n; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), u = [s, 0], v = [s + l, 0], w = [s + l, t], q = [s, t]; if (l < 1e-4) continue; face(G, [...P[i], z + d], [...P[i + 1], z + d], [...O[i + 1], z + d], [...O[i], z + d], u, v, w, q); face(G, [...O[i], z + d], [...O[i + 1], z + d], [...O[i + 1], z], [...O[i], z], u, v, w, q); face(G, [...P[i + 1], z + d], [...P[i], z + d], [...P[i], z], [...P[i + 1], z], u, v, w, q); s += l; } return G;
}
// a moulding swept along plan points [x, z] with mitred corners; prof = [out, y] from the bottom up. It runs so that the open air lies on the right hand
export function mould(G, P, prof, closed = false) {
  const n = P.length, E = closed ? n : n - 1, N = Array.from({ length: E }, (_, i) => { const a = P[i], b = P[(i + 1) % n], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [-z / l, x / l, l]; }), V = P.map((_, i) => { const a = closed ? N[(i + E - 1) % E] : N[i - 1] || N[0], b = closed ? N[i] : N[i] || N[E - 1], d = Math.max(.35, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) / d, (a[1] + b[1]) / d]; });
  let s = 0; for (let i = 0; i < E; i++) { let t = 0; const j = (i + 1) % n; for (let q = 0; q < prof.length - 1; q++) { const [o0, y0] = prof[q], [o1, y1] = prof[q + 1], l = Math.hypot(o1 - o0, y1 - y0), p = (m, o, y) => [P[m][0] + V[m][0] * o, y, P[m][1] + V[m][1] * o]; face(G, p(i, o0, y0), p(j, o0, y0), p(j, o1, y1), p(i, o1, y1), [s, t], [s + N[i][2], t], [s + N[i][2], t + l], [s, t + l]); t += l; } s += N[i][2]; } return G;
}
// plan of a box, for mould(): anticlockwise seen from above with the front first
export const plan = (x, z, w, d) => [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]];
export const ngon = (x, z, r, n = 8, a0 = PI / n) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 2 * PI; return [x + SN(a) * r, z + CS(a) * r]; });
// usual profiles: a plinth, a string course, a cornice; y is where they sit, s their size
export const FOOT = (y, h, o = .16) => [[o, y], [o, y + h * .78], [o * .55, y + h * .9], [0, y + h]], CORD = (y, s = 1) => [[0, y], [.07 * s, y + .05 * s], [.12 * s, y + .12 * s], [.12 * s, y + .2 * s], [0, y + .26 * s]], CROWN = (y, s = 1) => [[0, y], [.08 * s, y + .08 * s], [.1 * s, y + .22 * s], [.3 * s, y + .4 * s], [.46 * s, y + .46 * s], [.46 * s, y + .6 * s], [.1 * s, y + .7 * s], [0, y + .7 * s]];
// ---- pillars. x, z foot; h height; r half width
export function pillar(G, x, z, y, h, r, kind = 'round', n = 12) {
  if (kind === 'temple') { // square foot, ringed eight-sided shaft with a lotus bud and a bracketed head
    G.box(x, y, z, r * 2.5, h * .07, r * 2.5, 'd').box(x, y + h * .07, z, r * 2.1, h * .1, r * 2.1, 'd'); G.lathe(x, z, [[r * 1.05, y + h * .17], [r * .8, y + h * .2], [r * .98, y + h * .235], [r * .74, y + h * .27], [r * .74, y + h * .44], [r * .92, y + h * .455], [r * .92, y + h * .475], [r * .74, y + h * .49], [r * .7, y + h * .68], [r * .94, y + h * .7], [r * .7, y + h * .725], [r * .66, y + h * .78], [r * 1.16, y + h * .85], [r * 1.2, y + h * .87], [r * .8, y + h * .89]], 8, PI / 8, PI / 8 + 2 * PI); G.box(x, y + h * .885, z, r * 2.3, h * .045, r * 2.3, '').box(x, y + h * .93, z, r * 3.1, h * .07, r * 2.3, ''); return G; }
  if (kind === 'square') { G.box(x, y, z, r * 2.4, h * .09, r * 2.4, 'd').box(x, y + h * .09, z, r * 2, h * .8, r * 2, 'td').box(x, y + h * .87, z, r * 2.2, h * .03, r * 2.2, '').box(x, y + h * .93, z, r * 2.5, h * .07, r * 2.5, ''); return G; }
  return G.lathe(x, z, [[r * 1.4, y], [r * 1.4, y + r * .35], [r * 1.12, y + r * .5], [r * 1.2, y + r * .68], [r, y + r * .85], [r * .98, y + h * .4], [r * .86, y + h - r * 1.2], [r * .98, y + h - r * 1.05], [r * .9, y + h - r * .95], [r * 1.25, y + h - r * .45], [r * 1.35, y + h - r * .4], [r * 1.35, y + h]], n);
}
// ---- a door that belongs in a wall: frame, two panelled leaves (open: how wide, radians), handles
export function door(k, x, y, z, w, h, o = {}) {
  const D = k.g.det.solid, c = o.c || '#6b3f22', f = o.f || '#4a2a16', n = o.n || 4, wood = q => D.col(q, PLANK).mat(.55), t = .07; k.g.solid.col(o.dark || '#14100c').mat(.95).quad([x - w / 2, y, z - .16], [x + w / 2, y, z - .16], [x + w / 2, y + h, z - .16], [x - w / 2, y + h, z - .16]);
  wood(f).box(x, y + h, z, w + .3, .18, .22, '').box(x - w / 2 - .07, y, z, .16, h, .22, 'd').box(x + w / 2 + .07, y, z, .16, h, .22, 'd'); const a = o.open || 0, L = w / 2;
  for (const s of [-1, 1]) { const hx = x + s * L, ca = CS(a), sa = SN(a), P = (u, q, d) => [hx - s * u * ca - s * d * sa, q, z + .02 - u * sa + d * ca]; const B = (u, yy, d, bw, bh, bd, cc) => { wood(cc); const p = P(u, yy, d); D.box(p[0], yy, p[2], bw, bh, bd, '', -s * a); }; B(L / 2, y + .02, 0, L - .02, h - .04, t * .6, c); for (let i = 0; i < n; i++) { const ph = (h - .3) / n - .12; B(L / 2, y + .16 + i * (h - .3) / n, t * .45, L * .72, ph, t * .5, f); B(L / 2, y + .22 + i * (h - .3) / n, t * .7, L * .5, ph - .12, t * .4, c); } if (o.stud) { D.col('#c9a03c').mat(.3, .9); for (let i = 0; i <= n; i++) for (const u of [.18, .82]) { const p = P(L * u, 0, .06); D.box(p[0], y + .09 + i * (h - .3) / n, p[2], .07, .07, .05, ''); } } D.col('#c9a03c').mat(.25, .9); const p = P(L * .9, 0, .09); D.box(p[0], y + h * .42, p[2], .05, .3, .05, ''); }
}
// ---- steps going down towards +z from (z0, y1) in n risers; also what the feet stand on
export function steps(k, x, z0, y1, w, n, run = .34, o = {}) {
  const { g } = k, S = o.G || g.stone, D = g.det.stone, r = y1 / n; for (let i = 0; i < n; i++) { const y = y1 - (i + 1) * r; S.col(o.c || '#c9bfac', o.dirt ?? .4).mat(.9, 0, o.p ?? PLAIN).quad([x - w / 2, y, z0 + i * run], [x + w / 2, y, z0 + i * run], [x + w / 2, y + r, z0 + i * run], [x - w / 2, y + r, z0 + i * run], [0, 0, w, r]).quad([x - w / 2, y, z0 + (i + 1) * run], [x + w / 2, y, z0 + (i + 1) * run], [x + w / 2, y, z0 + i * run], [x - w / 2, y, z0 + i * run], [0, 0, w, run]); }
  const L = n * run, [cx, cz] = k.w(x, z0 + L / 2); deck(cx, cz, w / 2, L / 2, k.r, k.y + y1, k.y); if (o.side !== 0) for (const s of [-1, 1]) { const X = x + s * w / 2; S.col(o.c || '#c9bfac', .6).mat(.9, 0, o.p ?? PLAIN); for (let i = 0; i < n; i++) { const y = y1 - (i + 1) * r, a = z0 + i * run, b = a + run; s > 0 ? S.quad([X, 0, b], [X, 0, a], [X, y, a], [X, y, b]) : S.quad([X, 0, a], [X, 0, b], [X, y, b], [X, y, a]); } } return L;
}
// ---- a tubular railing through points [x, y, z]
export function rail(G, P, h = 1, c = '#c9ced1', o = {}) { G.col(c).mat(o.r ?? .3, o.m ?? .8); for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / (o.gap || 1.6))), t = o.t || .024; for (const q of o.bars || [h, h * .55]) G.rod([a[0], a[1] + q, a[2]], [b[0], b[1] + q, b[2]], q === h ? t * 1.25 : t, 5); for (let j = i ? 1 : 0; j <= n; j++) { const s = j / n, x = a[0] + (b[0] - a[0]) * s, y = a[1] + (b[1] - a[1]) * s, z = a[2] + (b[2] - a[2]) * s; G.rod([x, y, z], [x, y + h, z], t * 1.2, 5); } } return G; }
// ---- strings of marigold: hanging in swags along x between x0 and x1, or straight down
const MG = ['#f08214', '#f7a01c', '#f4c41e'];
export function swag(G, x0, x1, y, z, n, dip = .35, r = .05, c = MG) { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 9; j++) { const t = j / 9, x = x0 + w * (i + t), yy = y - 4 * dip * t * (1 - t); G.col(c[(j + i) % c.length]).mat(.9).lathe(x, z, [[0, yy - r], [r, yy], [0, yy + r]], 5); } return G; }
export function string(G, x, y, z, L, r = .05, c = MG) { const n = Math.max(3, Math.round(L / (r * 1.8))); for (let j = 0; j < n; j++) { const yy = y - j / n * L; G.col(j === n - 1 ? '#b5122a' : c[j % c.length]).mat(.9).lathe(x, z, [[0, yy - r], [r, yy], [0, yy + r]], 5); } return G; }
// a glowing tube light, a lantern
export const tube = (G, x, y, z, l = 1.2, r = 0) => { G.col('#f6fbff').mat(.4, 0, 0, 1).box(x, y, z, l, .05, .07, '', r); G.col('#d9dcdd').mat(.4, .2).box(x, y + .05, z, l + .1, .04, .12, '', r); };
export const lantern = (G, x, y, z, s = 1, c = '#ffe2a8') => { G.col('#2b2a28').mat(.5, .6).lathe(x, z, [[.03 * s, y + .62 * s], [.2 * s, y + .5 * s], [.17 * s, y + .46 * s]], 6); G.col(c).mat(.4, 0, 0, .85).lathe(x, z, [[.1 * s, y + .05 * s], [.15 * s, y + .46 * s]], 6); G.col('#2b2a28').mat(.5, .6).lathe(x, z, [[0, y], [.12 * s, y + .05 * s]], 6); };
// one tuft of green, or a palm, at any height
export const tuft = (k, x, y, z, s, seed = 1) => { const [X, Z] = k.w(x, z); for (const [L, lo] of [[k.g.det, 0], [k.g.far, 1]]) L.tree.T(X, k.y + y, Z, seed).mat(.72).note('tuft', [s, X * 733 + Z * 271 + seed | 0, lo]); };
export const palmAt = (k, x, y, z, h, s, seed) => { const [X, Z] = k.w(x, z); for (const [L, lo] of [[k.g.det, 0], [k.g.far, 1]]) { L.wall.T(X, k.y + y, Z).col('#8d8069', .6).mat(.95, 0, 10 / 25.5).note('palm', [1, h, .5, .3, s, seed, lo]); L.tree.T(X, k.y + y, Z).mat(.62).note('palm', [0, h, .5, .3, s, seed, lo]); } };
// a many-sided mass that is only drawn flat
export const drum = (G, x, z, r0, r1, y0, y1, n = 8, a0 = PI / n) => G.lathe(x, z, [[r0, y0], [r1, y1]], n, a0, a0 + 2 * PI, 1, true);
export const cap = (G, x, z, r, y, n = 8, a0 = PI / n) => { const k = G.p.length / 3; G.v(x, y, z, 0, 1, 0, x, z); for (let i = 0; i <= n; i++) { const a = a0 + i / n * 2 * PI, X = x + SN(a) * r, Z = z + CS(a) * r; G.v(X, y, Z, 0, 1, 0, X, Z); } for (let i = 0; i < n; i++) G.i.push(k, k + 1 + i, k + 2 + i); return G; };
export const glass = (k, x, y, z, w, h, i = 2, l = .6) => { k.g.fac.col(G0, l).mat(.9, .3); pic(k.g.fac, 'glass', i, x, y, w, h, z); };
