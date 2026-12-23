// Kala Ghoda, the buildings and the square: a stone reading room, an art gallery under a folded concrete canopy, a blue house with white trim, an old café
// with a tiled roof, and the riderless black horse in the middle. Booksellers' tables stand on the wide pavement across the road. The people are in ghoda.js.
import * as M from './map.js';
import { Kit, pic, tree } from './world.js';
const Q = Math.PI / 2, PI = Math.PI, SN = Math.sin, CS = Math.cos, CONC = 3 / 25.5, PLANK = 13 / 25.5, { rng, lerp } = M;
// where ghoda.js puts its people and pictures: filled in while the place is built
export const at = { signs: [], stalls: [], easels: [], tables: [], benches: [], horse: null, sketch: null };
const sign = (k, key, x, y, z, r, w, h, e = 0) => { const [X, Z] = k.w(x, z); at.signs.push([key, X, k.y + y, Z, k.r + r, w, h, e]); };
// a smooth limb: points [x, y, z, half width, half depth], rings square to the way it runs
function tube(G, P, n = 12, s = 1) {
  const R = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], ty = b[1] - a[1], tz = b[2] - a[2], l = Math.hypot(ty, tz) || 1, vy = -tz / l, vz = ty / l; return Array.from({ length: n }, (_, j) => { const q = j / n * 2 * PI, u = CS(q) * p[3], v = SN(q) * p[4]; return [(p[0] + u) * s, (p[1] + vy * v) * s, (p[2] + vz * v) * s]; }); });
  G.loft(R.map(r => r.slice().reverse()), true, true);
}

// ---- the reading room: buff stone, pointed arches, a steep gable over the door
export function reading(k, { mass, turret, gable, flood }) {
  const { g } = k, c = '#c2a878', tr = '#e8d9b4', d = '#8f4a34', o = { col: c, tr, dk: d, bay: 3.3, arcade: 1, butt: 1, dirt: .5 };
  mass(k, 0, -1.2, 16.4, 16.4, [5.4, 5, 4.4], { ...o, faces: 'frl', roof: 5.6, rt: 'tile' }); mass(k, 0, 4.6, 6.6, 8.4, [6.4, 5.4, 4.6], { ...o, faces: 'frl', bay: 3.3 }); gable(k, 0, 8.85, 7, 16.4, 6.4, c, tr, 2);
  for (const s of [-1, 1]) { turret(k, s * 3.7, 8.4, .8, 0, 19, c, '#8b7458', { open: 1 }); turret(k, s * 8, 6.8, .95, 0, 16.4, c, '#8b7458'); }
  // two worn steps and the board by the door
  g.stone.col('#a59d90', .6).mat(.9, 0, CONC).box(0, 0, 9.2, 5.4, .16, 1.1, 'd'); sign(k, 'kgread', 0, 5.5, 9.36, 0, 5.4, .62, .12); flood(k, [[0, 11, 14]]);
}

// ---- the gallery: a low modern front of 1952, five shallow vaults of concrete held out over the pavement
export function gallery(k, { flood }) {
  const { g } = k, S = g.wall, w = 17, h = 7.6, Z = 7.4, dirt = .35, wall = '#e4dccb'; k.solid(0, -.8, 8.5, 8.1, h);
  for (const [f, W, D] of [[1, 16.2, 8.5], [2, 17, 8.9], [3, 16.2, 8.5]]) { k.at(f === 2 ? 0 : 0, 0, f === 2 ? 0 : -.7, f * Q); S.col(wall, .3).mat(.93); const n = 4; for (let i = 0; i < n; i++) { const x = -W / 2 + W / n * (i + .5), a = W / n; S.quad([x - a / 2, 0, D], [x + a / 2, 0, D], [x + a / 2, h, D], [x - a / 2, h, D], [x + 20, 0, x + 20 + a, h]); if (i % 2 && f !== 3) { g.fac.col('#ffffff', .5).mat(.9); pic(g.fac, 'glass', 2, x, 4.9, 2.6, 1.5, D + .02); g.det.wall.col('#cfc6b2', .4).mat(.9).box(x, 4.76, D + .1, 2.9, .14, .28, 'b'); } } }
  sign(k, 'kgmural', -8.56, .35, -.7, -Q, 15.6, 6.4, .06); // the side wall over the square, painted by whoever came for the mela
  k.at(); S.col('#8d8679', .9).mat(.95).quad([-8.5, h, Z], [8.5, h, Z], [8.5, h, -8.9], [-8.5, h, -8.9], [0, 0, 17, 16]); g.wall.col('#d8cfbc', .5).box(0, h, -8.75, 17, .8, .3, 'd').box(-8.35, h, -.7, .3, .8, 16, 'd').box(8.35, h, -.7, .3, .8, 16, 'd');
  // ground floor: dark stone, glass doors in the middle, two lit cases with pictures
  g.stone.col('#6e675e', .5).mat(.85); for (const [x, W] of [[-7.9, 1.2], [7.9, 1.2], [-3.15, 1.3], [3.15, 1.3]]) g.stone.box(x, 0, Z - .2, W, 3.7, .5, 'd'); for (const x of [-5.55, 5.55]) { g.stone.box(x, 0, Z - .15, 3.5, .8, .4, 'd'); g.stone.box(x, 3.1, Z - .15, 3.5, .6, .4, ''); }
  g.fac.col('#ffffff', .8).mat(.9, .2); pic(g.fac, 'glass', 0, 0, 0, 5, 3.7, Z - .55); g.det.solid.col('#3a3632').mat(.4, .6); for (const x of [-2.45, -1.2, 0, 1.2, 2.45]) g.det.solid.box(x, 0, Z - .48, .07, 3.7, .09, 'd'); g.det.solid.box(0, 2.5, Z - .48, 5, .07, .09, ''); g.det.solid.col('#c9a24a').mat(.25, .9).rod([-.12, 1, Z - .42], [-.12, 1.6, Z - .42], .018, 5).rod([.12, 1, Z - .42], [.12, 1.6, Z - .42], .018, 5);
  for (const s of [-1, 1]) { S.col('#f2ede0', .05).mat(.9, 0, CONC).quad([s * 5.55 - 1.75, .8, Z - .5], [s * 5.55 + 1.75, .8, Z - .5], [s * 5.55 + 1.75, 3.1, Z - .5], [s * 5.55 - 1.75, 3.1, Z - .5], [0, 0, 3, 2]); for (let i = 0; i < 2; i++) { const x = s * 5.55 - .85 + i * 1.7; g.det.solid.col('#2a2622').mat(.6).box(x, 1.12, Z - .46, 1.4, 1.42, .05, 'b'); sign(k, 'kgp' + (s < 0 ? i : i + 2), x, 1.17, Z - .425, 0, 1.3, 1.32, .22); } }
  // upper wall set forward, with a long slot window and the name
  S.col(wall, dirt).mat(.93).quad([-8.5, 4.6, Z], [8.5, 4.6, Z], [8.5, h + .7, Z], [-8.5, h + .7, Z], [0, 4.6, 17, h + .7]).quad([-8.5, 3.7, Z], [8.5, 3.7, Z], [8.5, 4.7, Z], [-8.5, 4.7, Z], [0, 3.7, 17, 4.7]); S.box(0, h + .7, Z - .2, 17.2, .16, .7, ''); for (const s of [-1, 1]) S.box(s * 8.35, 0, Z + .1, .36, h + .7, .5, 'd'); sign(k, 'kggal', 0, 5.75, Z + .03, 0, 9.6, 1.12, .3);
  // the canopy
  const n = 5, a = 17 / n, y = 3.95, z1 = Z + 2.7, m = 8, P = i => { const t = i / m * 2 - 1; return [t * a / 2, y + .62 * (1 - t * t)]; }; g.wall.col('#d5cdbb', .55).mat(.93, 0, CONC); for (let c = 0; c < n; c++) { const cx = -8.5 + a * (c + .5); for (let i = 0; i < m; i++) { const [x0, y0] = P(i), [x1, y1] = P(i + 1); S.quad([cx + x0, y0 + .16, z1], [cx + x1, y1 + .16, z1], [cx + x1, y1 + .16, Z], [cx + x0, y0 + .16, Z], [x0, 0, x1, 3]).quad([cx + x1, y1, z1], [cx + x0, y0, z1], [cx + x0, y0, Z], [cx + x1, y1, Z], [x0, 0, x1, 3]).quad([cx + x0, y0, z1], [cx + x1, y1, z1], [cx + x1, y1 + .16, z1], [cx + x0, y0 + .16, z1], [x0, 0, x1, .16]); } }
  g.stone.col('#a59d90', .5).mat(.9, 0, CONC).box(0, 0, Z + .5, 7.4, .14, 1.4, 'd'); g.det.solid.col('#ffe9c0').mat(.4, 0, 0, .9); for (let i = 0; i < 5; i++) g.det.solid.cyl(-6.8 + i * 3.4, 4.4, Z + 1.3, .09, .05, 8); flood(k, [[-5, 9.5, 8], [5, 9.5, 8], [0, 9, 8]]);
  // where the pavement artists hang their work: rails between the canopy's feet, clear of the doors
  for (const s of [-1, 1]) { const D = g.det.solid; D.col('#5a4632', PLANK).mat(.8); const x0 = s * 5.6; for (const u of [-1.9, 0, 1.9]) D.rod([x0 + u, 0, Z + .75], [x0 + u, 1.95, Z + .62], .022, 5); D.rod([x0 - 1.95, 1.9, Z + .63], [x0 + 1.95, 1.9, Z + .63], .016, 5).rod([x0 - 1.95, .95, Z + .69], [x0 + 1.95, .95, Z + .69], .016, 5);
    for (let i = 0; i < 6; i++) { const x = x0 - 1.32 + i % 3 * 1.32, r = i < 3, key = 'kgp' + (4 + (i + (s > 0 ? 5 : 0)) % 8), y0 = r ? 1.08 : .14; D.col('#d9c49a').mat(.7).box(x, y0 - .02, Z + (r ? .7 : .78), 1.12, .84, .03, 'b'); sign(k, key, x, y0, Z + (r ? .72 : .8), 0, 1.06, .8, .03); } const [ex, ez] = k.w(x0 + s * .5, Z + 2.1); at.easels.push({ x: ex, z: ez, yaw: k.r, w: k.w(x0, Z + .8) }); k.solid(x0, Z + .72, 1.95, .14, 2); }
}

// ---- the blue house: three storeys of blue stucco, white pilasters, round-headed windows with coloured glass, a white pediment
export function neel(k, { mass, flood }) {
  const { g } = k, S = g.wall, c = '#86a3c4', tr = '#efece0', o = { par: 0, wall: 1, col: c, tr, dk: '#f3f1e8', pt: 0, bay: 3.2, dirt: .22, arcade: 0 }; mass(k, 0, -1.4, 20.6, 14, [5, 5.6, 4.6], { ...o, faces: 'frl', butt: 1 }); mass(k, 0, 4.2, 8.4, 5.6, [5, 5.6, 4.6], { ...o, faces: 'frl', bay: 2.8, ow: .5 });
  // balustrade: urns on the corners, a low white rail between them
  { const y = 15.6; S.col(tr, .25).mat(.92); for (const [x, z, w, d] of [[-7.3, 5.4, 6, .28], [7.3, 5.4, 6, .28], [-10.15, -1.4, .28, 13.6], [10.15, -1.4, .28, 13.6]]) S.box(x, y + .82, z, w, .14, d, '').box(x, y, z, w, .16, d, ''); const D = g.det.wall; D.col(tr, .25).mat(.92); for (let i = 0; i < 14; i++) for (const s of [-1, 1]) D.lathe(s * (4.6 + i * .41), 5.4, [[.05, y + .16], [.1, y + .4], [.05, y + .82]], 6); for (let i = 0; i < 28; i++) for (const s of [-1, 1]) D.lathe(s * 10.15, -8 + i * .48, [[.05, y + .16], [.1, y + .4], [.05, y + .82]], 6); for (const x of [-10.1, 10.1]) { S.box(x, y, 5.35, .5, 1, .5, 'd'); D.lathe(x, 5.35, [[.1, y + 1], [.26, y + 1.25], [.3, y + 1.5], [.12, y + 1.62], [.2, y + 1.7], [0, y + 1.95]], 10); } }
  // pediment and its round window
  const y = 15.6, z = 7.05; S.col(c, .2).mat(.92).tri([-4.3, y, z], [4.3, y, z], [0, y + 2.5, z], [0, 0], [8, 0], [4, 2.5]); S.col(tr, .2); for (const s of [-1, 1]) { const A = s < 0 ? [-4.7, y] : [0, y + 2.75], B = s < 0 ? [0, y + 2.75] : [4.7, y]; S.quad([...A, z + .45], [...B, z + .45], [B[0], B[1] + .34, z + .45], [A[0], A[1] + .34, z + .45]).quad([A[0], A[1] + .34, z + .45], [B[0], B[1] + .34, z + .45], [B[0], B[1] + .34, 1.4], [A[0], A[1] + .34, 1.4]).quad([...B, z + .45], [...A, z + .45], [...A, z], [...B, z]); } S.box(0, y - .16, z + .1, 9.4, .22, .8, ''); g.fac.col('#ffffff', .5).mat(.9); pic(g.fac, 'rose', 0, 0, y + .35, 1.5, 1.5, z + .03);
  // white columns in pairs on the middle bay, a balcony over the door, coloured fans over the tall windows
  for (const s of [-1, 1]) for (const u of [3.35, 4.0]) { const D = g.det.wall; D.col(tr, .2).mat(.9).lathe(s * u, 7.4, [[.34, 0], [.34, .3], [.25, .42], [.24, 2.4], [.2, 4.3], [.32, 4.5], [.32, 4.7]], 12); g.far.wall.col(tr, .2).mat(.9).box(s * u, 0, 7.4, .5, 4.7, .5, 'bd'); } k.solid(-3.7, 7.4, .7, .35, 5); k.solid(3.7, 7.4, .7, .35, 5);
  S.col(tr, .25).box(0, 4.7, 7.7, 9.2, .3, 1.5, ''); g.alpha.col('#ffffff').mat(.6, .3); for (let i = 0; i < 4; i++) pic(g.alpha, 'iron', 0, -3.4 + i * 2.27, 5, 2.27, .95, 8.38);
  const FAN = ['#c8402e', '#e8b03a', '#2f8a5a', '#e8b03a', '#c8402e', '#2f6fb0']; for (const x of [-8.8, -5.6, 5.6, 8.8]) { const D = g.det.solid; for (let i = 0; i < 6; i++) { const a = i / 6 * PI, b = (i + 1) / 6 * PI, r = .82, yy = 8.55; D.col(FAN[i]).mat(.3, .1, 0, .08).tri([x, yy, 5.12], [x + CS(a) * r, yy + SN(a) * r, 5.12], [x + CS(b) * r, yy + SN(b) * r, 5.12]); } }
  g.stone.col('#b9b2a4', .5).mat(.9, 0, CONC).box(0, 0, 8.3, 6, .15, 1.6, 'd'); sign(k, 'kgneel', 0, 4.72, 8.47, 0, 3.4, .3, .15); flood(k, [[0, 10, 13], [-8, 8, 9], [8, 8, 9]]);
}

// ---- the café: one tall storey, tiled roof, folding timber doors, tables on the square
export function udhaar(k, { mass, flood }) {
  const { g } = k, wd = '#4f6b57'; mass(k, 0, -.6, 17, 7.8, [4.7], { wall: 1, col: '#e2cf9c', tr: '#f4ecd6', dk: '#8f4a34', pt: 0, bay: 3.4, arcade: 1, faces: 'frl', roof: 2.8, rt: 'tile', par: 0, dirt: .5 });
  // striped awning and the board above it
  for (let i = 0; i < 17; i++) { const x = -8.5 + i; for (const [q, f] of [[g.solid, 0], [g.solid, 1]]) { q.col(i % 2 ? '#f0e8d4' : '#a8382a').mat(.9); f ? q.quad([x + 1, 2.98, 5.0], [x, 2.98, 5.0], [x, 3.58, 3.32], [x + 1, 3.58, 3.32]) : q.quad([x, 3, 5.0], [x + 1, 3, 5.0], [x + 1, 3.6, 3.32], [x, 3.6, 3.32]).quad([x, 2.76, 5.01], [x + 1, 2.76, 5.01], [x + 1, 3, 5.01], [x, 3, 5.01]).quad([x + 1, 2.76, 5.0], [x, 2.76, 5.0], [x, 3, 5.0], [x + 1, 3, 5.0]); } } g.det.solid.col('#33383c').mat(.45, .6); for (const x of [-8.4, -4.2, 0, 4.2, 8.4]) g.det.solid.rod([x, 2.3, 3.36], [x, 2.98, 4.96], .018, 4);
  g.solid.col('#17352b').mat(.6).box(0, 3.72, 3.42, 9.4, .92, .1, ''); sign(k, 'kgcafe', 0, 3.76, 3.48, 0, 9.2, .84, .22); for (const x of [-6.9, 6.9]) sign(k, 'kgmenu', x, 1.0, 3.45, 0, .8, 1.1, .1);
  // marble tables and bentwood chairs
  const D = g.det.solid; for (let i = 0; i < 5; i++) { const x = -6.8 + i * 3.4, z = 6.7 + i % 2 * .5; D.col('#2b2d2f').mat(.45, .6).lathe(x, z, [[.26, 0], [.06, .06], [.04, .68], [.2, .72]], 10); D.col('#e9e6de').mat(.25).lathe(x, z, [[0, .715], [.38, .72], [.38, .75], [0, .752]], 18); for (const s of [-1, 1]) chair(D, x + s * .72, z, s > 0 ? -Q : Q); k.solid(x, z, .36, .36, .8); D.col('#e8e2d0').mat(.3).lathe(x + .12, z + .1, [[.028, .752], [.036, .83], [.03, .83]], 8); D.col('#c9d6d8').mat(.1).lathe(x - .14, z - .08, [[.026, .752], [.032, .87], [.028, .87]], 7); const a = k.w(x - .72, z), b = k.w(x + .72, z); at.tables.push([a[0], a[1], k.r + Q], [b[0], b[1], k.r - Q]); }
  flood(k, [[-5, 7, 9], [5, 7, 9]]);
}
function chair(D, x, z, r) { const c = CS(r), s = SN(r), w = (a, y, b) => [x + a * c + b * s, y, z - a * s + b * c]; D.col('#4a2c1a').mat(.45).lathe(x, z, [[.2, .43], [.21, .45], [.19, .465], [0, .465]], 14); for (const [a, b] of [[-.13, .13], [.13, .13], [-.13, -.14], [.13, -.14]]) D.rod(w(a * 1.25, 0, b * 1.25), w(a, .44, b), .014, 5); let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8 * PI, q = w(-CS(t) * .17, .46 + SN(t) * .42, -.17 - SN(t) * .06); if (p) D.rod(p, q, .014, 5); p = q; } p = null; for (let i = 0; i <= 6; i++) { const t = i / 6 * PI, q = w(-CS(t) * .1, .46 + SN(t) * .3, -.17 - SN(t) * .045); if (p) D.rod(p, q, .009, 4); p = q; } }

// ---- the square: dark and pale stone, the horse on its block, seats round the trees, bollards on the road side
export function kala(k, { flood, spots }) {
  k = new Kit(k.x, k.z, 0, .15); const { g } = k, S = g.stone, X0 = -20.6, X1 = 25, Z0 = -7.6, Z1 = 8.2;
  S.col('#8e877b', .4).mat(.86).quad([X0, .02, Z1], [X1, .02, Z1], [X1, .02, Z0], [X0, .02, Z0], [0, 0, 45 * 2.3, 16 * 2.3]); S.col('#8e877b', .4).quad([4, .021, 13], [X1, .021, 13], [X1, .021, Z1], [4, .021, Z1], [0, 0, 21 * 2.3, 4.8 * 2.3]);
  S.col('#c9bda4', .35).mat(.88, 0, CONC); for (const [x, z, w, d] of [[(X0 + X1) / 2, Z0 + .2, X1 - X0, .4], [(X0 + 4) / 2, Z1 - .2, 4 - X0, .4], [X0 + .2, .3, .4, Z1 - Z0]]) S.quad([x - w / 2, .03, z + d / 2], [x + w / 2, .03, z + d / 2], [x + w / 2, .03, z - d / 2], [x - w / 2, .03, z - d / 2], [0, 0, w, d]);
  const disc = (r0, r1, y, c) => S.col(c, .35).mat(.86, 0, CONC).lathe(0, 0, [[r1, y], [r0, y]], 36); disc(4.6, 5, .032, '#c9bda4'); disc(2.4, 4.6, .03, '#57524c'); for (let i = 0; i < 16; i++) { const a = i * PI / 8, b = a + PI / 16, m = a + PI / 32; S.col('#d6cbb2', .3).mat(.86, 0, CONC).tri([SN(a) * 2.5, .036, CS(a) * 2.5], [SN(m) * 4.5, .036, CS(m) * 4.5], [SN(b) * 2.5, .036, CS(b) * 2.5]); }
  // block of dark granite, two steps, a brass plate
  const st = 2.05; S.col('#6b665f', .3).mat(.7, 0, CONC).box(0, 0, 0, 4.4, .22, 3, 'd').box(0, .22, 0, 3.9, .22, 2.5, 'd'); S.col('#3b3835', .25).mat(.45, 0, CONC).box(0, .44, 0, 3.3, 1.45, 1.75, 'd'); S.col('#4a4642', .25).box(0, 1.89, 0, 3.55, .16, 2.0, ''); k.solid(0, 0, 2, 1.35, 6); sign(k, 'kgplate', 0, .82, .885, 0, 1.3, .72, .1); sign(k, 'kgplate', 0, .82, -.885, PI, 1.3, .72, .1); horse(g, k, st);
  at.horse = [k.x, k.z];
  // trees with a round stone seat, benches, lamp posts
  const R = rng(61); for (const [x, z] of [[11.5, -4.4], [11.2, 5], [20.6, .4], [-13.4, -5.2]]) { const [a, b] = k.w(x, z); k.at(x, 0, z); S.col('#a89f8d', .6).mat(.9, 0, CONC).lathe(0, 0, [[1.25, 0], [1.25, .42], [.8, .42], [.8, .3], [0, .3]], 20); g.det.solid.col('#4a3a28').mat(1).lathe(0, 0, [[.8, .32], [0, .36]], 12); k.at(); tree(a, b, 'broad', .82, R); k.post(x, z, 1.25, .57); at.benches.push([a, b, 0, 1.25]); }
  for (const [x, z, r] of [[-4.5, 7.2, PI], [-10.5, 7.2, PI], [4.4, -6.6, 0]]) { k.at(x, 0, z, r); S.col('#b5ab98', .5).mat(.85, 0, CONC).box(0, .36, 0, 2, .1, .5, ''); for (const u of [-.7, .7]) S.box(u, 0, 0, .22, .36, .4, 'd'); k.at(); k.solid(x, z, 1, .25, .46, r); const [a, b] = k.w(x, z); at.benches.push([a, b, r, 0]); }
  for (const [x, z] of [[-17.5, -6.4], [-17.5, 7], [7.6, -6.4], [7.4, 8.6]]) { k.at(x, 0, z); const D = g.det.solid; D.col('#1f2a26').mat(.5, .5).lathe(0, 0, [[.2, 0], [.2, .25], [.11, .4], [.07, .8], [.055, 3.3], [.1, 3.36], [.05, 3.45]], 9); D.rod([-.28, 3.1, 0], [.28, 3.1, 0], .02, 4); D.col('#ffe9c0').mat(.3, 0, 0, .8).lathe(0, 0, [[.09, 3.46], [.17, 3.8], [.15, 3.86]], 6); D.col('#1f2a26').mat(.5, .5).lathe(0, 0, [[.2, 3.86], [.09, 4.02], [.03, 4.1], [0, 4.22]], 6); g.far.solid.col('#1f2a26').mat(.5, .5).box(0, 0, 0, .12, 4, .12, 'd'); k.at(); k.post(x, z, .16, 4); k.lamp(x, z, 10, 1, .78, .48); }
  for (let i = 0; i < 9; i++) { const z = Z0 + 1.2 + i * 1.72; k.at(X0 + .5, 0, z); g.det.solid.col('#23282a').mat(.5, .5).lathe(0, 0, [[.12, 0], [.1, .1], [.08, .7], [.11, .74], [.11, .8], [0, .9]], 9); k.at(); k.post(X0 + .5, z, .1, .9); }
  // three-sided board with what's on
  { k.at(-14.6, 0, 3.4, .5); const D = g.det.solid; D.col('#23282a').mat(.5, .5); for (let i = 0; i < 3; i++) { const a = i * 2.0944; D.rod([SN(a) * .86, 0, CS(a) * .86], [SN(a) * .86, 2.5, CS(a) * .86], .04, 6); } k.at(); for (let i = 0; i < 3; i++) { const a = .5 + PI / 3 + i * 2.0944; sign(k, 'kgposter' + i, -14.6 + SN(a) * .44, .5, 3.4 + CS(a) * .44, a, 1.4, 1.9, .08); } k.post(-14.6, 3.4, .75, 2.5); }
  // the portrait artist's corner: two stools and an easel
  { const x = -9.2, z = -3.6, D = g.det.solid; k.at(x, 0, z, -Q); for (const zz of [-.95, .75]) { D.col('#7a4a26').mat(.6).cyl(0, .4, zz, .18, .04, 14); for (let i = 0; i < 4; i++) { const a = i * Q + .78; D.rod([SN(a) * .2, 0, zz + CS(a) * .2], [SN(a) * .13, .4, zz + CS(a) * .13], .015, 5); } } D.col('#8a6238', PLANK).mat(.8); for (const u of [-.36, .36]) D.rod([1.35 + u, 0, -.7], [1.35 + u * .5, 1.85, -.98], .02, 5); D.rod([1.35, 0, -1.5], [1.35, 1.8, -.99], .02, 5).box(1.35, .82, -.8, .9, .04, .08, ''); D.col('#e4d8bc').box(1.35, .86, -.9, .84, 1.0, .02, '', 0); k.at(); const A = new Kit(k.x + x, k.z + z, -Q, .15); sign(A, 'kgsketch', 1.35, .88, -.885, 0, .8, .96, .04); A.solid(1.35, -1, .45, .35, 1.6); const a = A.w(0, -.95), b = A.w(0, .75); at.sketch = { artist: [a[0], a[1], -Q], sitter: [b[0], b[1], Q] }; }
  flood(k, [[0, 0, 13], [-11, 0, 11], [14, 2, 12]]); const [lx, lz] = k.w(-17, 1.6); spots.kala = [lx, lz, Q];
  bookstalls();
}
// cast in black: a riderless horse, weight on three legs, neck arched, one forefoot lifted
function horse(g, k, y0) {
  const G = g.solid, s = 1.42; k.at(.05, y0, 0, -Q); G.col('#1d1e22').mat(.34, .55);
  tube(G, [[0, 1.3, -.92, .06, .07], [0, 1.28, -.86, .19, .22], [0, 1.24, -.68, .275, .31], [0, 1.18, -.42, .285, .33], [0, 1.13, -.1, .285, .345], [0, 1.13, .2, .275, .355], [0, 1.18, .48, .25, .355], [0, 1.24, .7, .19, .29], [0, 1.27, .83, .08, .14]], 16, s);
  tube(G, [[0, 1.16, .52, .17, .27], [0, 1.4, .68, .155, .28], [0, 1.62, .83, .125, .235], [0, 1.84, .93, .1, .185], [0, 2.02, 1.0, .09, .155], [0, 2.12, 1.09, .075, .1]], 14, s);
  tube(G, [[0, 2.17, .98, .05, .05], [0, 2.12, 1.07, .09, .12], [0, 2.02, 1.16, .1, .15], [0, 1.9, 1.24, .088, .135], [0, 1.76, 1.32, .066, .1], [0, 1.62, 1.4, .058, .078], [0, 1.54, 1.45, .062, .075], [0, 1.49, 1.47, .04, .05]], 12, s);
  for (const e of [-1, 1]) { tube(G, [[e * .06, 2.13, 1.03, .035, .03], [e * .075, 2.22, 1.04, .032, .02], [e * .08, 2.32, 1.06, .006, .006]], 7, s); G.col('#4a4d55').mat(.12, .4).lathe(e * .1 * s, 1.17 * s, [[0, 2.0 * s - .035], [.034, 2.0 * s], [0, 2.0 * s + .035]], 8); G.col('#1d1e22').mat(.34, .55);
    // hind leg, foreleg: hip or shoulder, knee, cannon, fetlock, hoof
    const h = e > 0 ? 0 : .13; tube(G, [[e * .13, 1.2, -.62, .13, .25], [e * .165, 1.0, -.6 - h * .3, .115, .19], [e * .17, .82, -.64 - h * .6, .078, .115], [e * .17, .64, -.76 - h, .05, .07], [e * .17, .55, -.78 - h, .046, .062], [e * .17, .36, -.75 - h, .035, .046], [e * .17, .2, -.72 - h, .036, .044], [e * .17, .13, -.68 - h, .046, .052], [e * .17, .08, -.64 - h, .05, .06], [e * .17, 0, -.61 - h, .068, .085]], 10, s);
    tube(G, e > 0 ? [[.12, 1.18, .56, .11, .19], [.15, .98, .58, .082, .12], [.155, .74, .58, .054, .066], [.155, .62, .585, .055, .062], [.155, .54, .58, .042, .05], [.155, .26, .575, .034, .042], [.155, .17, .58, .045, .05], [.155, .1, .62, .046, .055], [.155, 0, .65, .066, .082]] : [[-.12, 1.18, .58, .11, .19], [-.15, 1.0, .68, .082, .12], [-.155, .86, .86, .056, .07], [-.155, .8, .94, .055, .064], [-.155, .7, .93, .043, .05], [-.155, .5, .83, .034, .042], [-.155, .43, .79, .044, .05], [-.155, .36, .74, .046, .055], [-.155, .27, .7, .062, .075]], 10, s); }
  // mane in locks down one side, forelock, tail
  G.col('#131417').mat(.5, .4); tube(G, [[0, 2.2, 1.0, .03, .05], [0, 2.1, .86, .036, .09], [0, 1.9, .73, .038, .1], [0, 1.68, .56, .036, .1], [0, 1.5, .38, .03, .07], [0, 1.42, .28, .01, .02]], 8, s); for (let i = 0; i < 9; i++) { const t = i / 8, y = lerp(2.12, 1.52, t), z = lerp(.96, .44, t); tube(G, [[.02, y, z, .035, .045], [.1, y - .09, z + .03, .03, .05], [.125, y - .22, z + .015, .022, .045], [.12, y - .32 - i % 3 * .03, z - .02, .005, .01]], 6, s); } tube(G, [[0, 2.2, 1.04, .03, .02], [.02, 2.12, 1.17, .035, .02], [.01, 2.0, 1.25, .006, .006]], 6, s);
  tube(G, [[0, 1.36, -.88, .045, .05], [0, 1.36, -1.02, .06, .065], [0, 1.2, -1.14, .085, .09], [.01, .92, -1.17, .1, .1], [.03, .62, -1.12, .085, .08], [.05, .4, -1.06, .012, .014]], 10, s); k.at();
}

// ---- second-hand books: four trestle tables under blue plastic on the wide pavement across the road, backs in rows, piles behind
function bookstalls() {
  const INK = ['#a8382a', '#2f5f9a', '#d9a62c', '#3f7a5a', '#e4dcc8', '#7a3f6a', '#c8602c', '#2a2a30', '#8ab0c0', '#c9b48a', '#5a2f1a', '#e8e4d8'];
  for (let i = 0; i < 4; i++) {
    const z = 487 + i * 10.4, k = new Kit(52.4, z, Q, .15), { g } = k, D = g.det.solid, R = rng(i * 77 + 5), pk = a => a[R() * a.length | 0]; k.solid(0, 0, 1.55, .56, .8);
    D.col('#7a5c3c', PLANK).mat(.9).box(0, .6, 0, 3, .05, 1.1, ''); for (const x of [-1.3, 1.3]) { D.rod([x, 0, -.45], [x, .6, .3], .03, 5).rod([x, 0, .45], [x, .6, -.3], .03, 5); } D.col(pk(['#7a2f3a', '#2f4a6a', '#4a5a3a'])).mat(.95).quad([-1.5, .14, .56], [1.5, .14, .56], [1.5, .63, .56], [-1.5, .63, .56]);
    g.far.solid.col('#7a5c3c').mat(.9).box(0, 0, 0, 3, .65, 1.1, 'd'); g.far.solid.col(INK[i]).box(0, .65, -.2, 2.8, .2, .6, 'd');
    // three rows with their spines up, a few leaning; piles at the ends
    for (let r = 0; r < 4; r++) { let x = -1.4; while (x < 1.36) { const w = .02 + R() * .035, h = .15 + R() * .075, d = .11 + R() * .03; D.col(pk(INK)).mat(.75).box(x + w / 2, .65 + r * .045, -.44 + r * .18, w * .92, h, d, 'db'); D.col('#efe7d2').box(x + w / 2, .65 + r * .045 + h - .006, -.44 + r * .18, w * .7, .008, d * .9, 'dfbrl'); x += w + (R() < .06 ? .05 : .003); } }
    for (let j = 0; j < 9; j++) { const x = -1.5 + j * .375, n = 6 + R() * 12 | 0; let y = 0; for (let q = 0; q < n; q++) { const h = .025 + R() * .045; D.col(pk(INK)).mat(.8).box(x + (R() - .5) * .04, y, -.86 + (R() - .5) * .04, .2 + R() * .05, h, .15 + R() * .03, 'db', (R() - .5) * .25); y += h; } }
    for (let j = 0; j < 6; j++) { const x = -1.25 + j * .5, n = 3 + R() * 6 | 0; let y = 0; for (let q = 0; q < n; q++) { const h = .025 + R() * .04; D.col(pk(INK)).mat(.8).box(x + (R() - .5) * .03, y, .72 + (R() - .5) * .03, .2 + R() * .04, h, .15, 'db', (R() - .5) * .3); y += h; } } // and more on the ground in front
    // covers turned up along the front edge
    for (let j = 0; j < 14; j++) at.signs.push(['kgb' + (j * 3 + i * 5) % 12, ...((x, z) => { const [a, b] = k.w(x, z); return [a, k.y + .665, b]; })(-1.36 + j * .209, .34 + (j % 2) * .035), k.r, .175, .25, .03, 1]);
    // the plastic roof on four poles
    D.col('#a8834f').mat(.8); for (const x of [-1.65, 1.65]) for (const [zz, h] of [[-1.05, 2.25], [.95, 2.55]]) { D.rod([x, 0, zz], [x, h, zz], .024, 5); k.post(x, zz, .04, 2.3); } const T = g.solid; T.col(i % 2 ? '#2f63a8' : '#3a74b4').mat(.6); const Y = (u, v) => lerp(2.25, 2.55, v) - SN(u * PI) * .16 - SN(v * PI) * .1, n = 6; for (let a = 0; a < n; a++) for (let b = 0; b < 3; b++) { const P = (i, j) => [-1.8 + 3.6 * i / n, Y(i / n, j / 3), -1.2 + 2.3 * j / 3]; const A = P(a, b + 1), B = P(a + 1, b + 1), C = P(a + 1, b), E = P(a, b); T.quad(A, B, C, E).quad(B, A, E, C); }
    D.col('#17181a').mat(.6).rod([0, 2.3, 0], [0, 1.98, 0], .006, 3); D.col('#ffe6b0').mat(.4, 0, 0, .9).lathe(0, 0, [[0, 1.86], [.035, 1.9], [.02, 1.98]], 7); k.lamp(0, .6, 5); sign(k, 'kgprice', i % 2 ? .95 : -.95, 1.72, .99, 0, 1.2, .42, .1);
    const s = k.w(.5, -1.45 + .1), b = k.w(-.4, 1.25); at.stalls.push({ x: s[0], z: s[1], yaw: k.r, c: b, i });
  }
}
