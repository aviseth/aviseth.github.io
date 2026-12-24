// Trees that are grown, not modelled: limbs reach for the places where leaves want to be, and every limb end carries sprays of leaves drawn in tex/tree.webp (made for this game).
// Each kind grows a few individuals once; a tree in the street is one of them, turned, stretched and tinted. Units are metres at size 1.
import { rng } from './map.js';
const { sin, cos, sqrt, hypot, max, min, atan2, exp } = Math, lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
// tiles of the sheet: [column, row, half width, bottom, top] in metres, the stem enters at (0, 0)
export const TILE = { b1: [0, 0, 0.784, -0.01, 1.202], b2: [1, 0, 0.751, -0.081, 1.102], b3: [2, 0, 0.741, -0.021, 1.113], B: [3, 0, 1.737, -0.022, 2.747], r1: [0, 1, 0.895, -0.144, 1.272], r2: [1, 1, 0.731, -0.149, 1.201], R: [2, 1, 1.903, -0.097, 2.964], p2: [3, 1, 0.799, -0.01, 1.287], g1: [0, 2, 0.935, -0.197, 1.348], g2: [1, 2, 0.93, -0.264, 1.404], G: [2, 2, 1.668, -0.112, 3.103], p1: [3, 2, 0.819, -0.01, 1.093], h: [2, 3, 0.667, -0.009, 0.774] };
// n: places for leaves; lump: how many masses of leaves the crown falls into; skin: how deep the leaves go; low: where the crown starts
const KIND = {
  rain: { H: 9.6, fork: 2.7, R: 5.3, up: 2.5, dn: 1.1, mid: 7.0, n: 372, lump: 15, lr: 1.55, r0: .36, leaf: ['r1', 'r2'], big: 'R', size: 1.12, tint: [1, 1, .96], flat: .75, bark: '#6d6358' },
  banyan: { H: 9.2, fork: 2.1, R: 4.5, up: 2.9, dn: 2.7, mid: 6.2, n: 392, lump: 16, lr: 1.5, r0: .42, leaf: ['b1', 'b2', 'b3'], big: 'B', size: 1.12, tint: [1, 1, 1], flat: .35, bark: '#7d7365', roots: 1 },
  peepal: { H: 10.4, fork: 2.5, R: 3.7, up: 3.6, dn: 3.0, mid: 6.9, n: 366, lump: 17, lr: 1.3, r0: .34, leaf: ['p1', 'p2'], big: 'B', size: 1.08, tint: [1, 1, .97], flat: .3, bark: '#8b8276' },
  gul: { H: 7.6, fork: 2.0, R: 4.9, up: 1.6, dn: .5, mid: 5.9, n: 340, lump: 15, lr: 1.45, r0: .3, leaf: ['g1', 'g2', 'g1'], big: 'G', size: 1.12, tint: [1, 1, 1], flat: .9, bark: '#7f756a' }
};
const kept = {}, NV = 3;
// limbs reach out from the trunk towards the nearest place that still wants leaves (after Runions and others, "space colonization")
function grow(kind, v) {
  const K = KIND[kind], R = rng(v * 7919 + kind.length * 131 + kind.charCodeAt(0) * 17), g = () => (R() + R() + R() - 1.5) * 1.1, at = [], L = [], a0 = R() * 6.28;
  for (let i = 0; i < K.lump; i++) { const a = a0 + i * 2.39996 + g() * .3, r = sqrt((i + .4) / K.lump) * K.R * (.82 + R() * .3), q = r / K.R, y = K.mid + (i % 3 === 2 ? -K.dn * (.35 + R() * .5) : K.up * sqrt(max(0, 1.02 - q * q)) * (.72 + R() * .3)); L.push([cos(a) * r, y, sin(a) * r, K.lr * (.75 + R() * .5)]); }
  for (let i = 0; i < K.n; i++) { const c = L[i % L.length], u = R() * 2 - 1, a = R() * 6.28, d = c[3] * Math.cbrt(.25 + .75 * R()), s = sqrt(1 - u * u); at.push([c[0] + cos(a) * s * d, c[1] + u * d * .62, c[2] + sin(a) * s * d]); }
  const N = [], D = .5, lx = g() * .5, lz = g() * .5; let n = 5; for (let i = 0; i <= n; i++) { const t = i / n; N.push([lx * t * t, K.fork * t, lz * t * t, i - 1, 0]); }
  const live = at.map((_, i) => i), near = new Int32Array(K.n).fill(-1), dist = new Float32Array(K.n).fill(1e9); let from = n - 1; const see = () => { for (const i of live) { const A = at[i]; for (let j = max(from, n - 1); j < N.length; j++) { const q = N[j], d = (A[0] - q[0]) ** 2 + (A[1] - q[1]) ** 2 + (A[2] - q[2]) ** 2; if (d < dist[i]) { dist[i] = d; near[i] = j; } } } from = N.length; }; see();
  for (let it = 0; it < 60 && live.length; it++) {
    const P = new Map(); for (const i of live) { const j = near[i], q = N[j], A = at[i], d = sqrt(dist[i]) || 1, p = P.get(j) || [0, 0, 0]; p[0] += (A[0] - q[0]) / d; p[1] += (A[1] - q[1]) / d; p[2] += (A[2] - q[2]) / d; P.set(j, p); }
    for (const [j, p] of P) { const q = N[j], b = q[3] < 0 ? [0, 1, 0] : [q[0] - N[q[3]][0], q[1] - N[q[3]][1], q[2] - N[q[3]][2]], l = hypot(...p) || 1; let x = p[0] / l + b[0] * .9 + g() * .32, y = p[1] / l + b[1] * .9 + .1 + g() * .22, z = p[2] / l + b[2] * .9 + g() * .32; const m = D / (hypot(x, y, z) || 1); N.push([q[0] + x * m, q[1] + y * m, q[2] + z * m, j, 0]); }
    see(); for (let k = live.length; k--;) if (dist[live[k]] < .5) live.splice(k, 1); if (N.length > 420) break;
  }
  // a limb is as thick as what it carries
  const kids = N.map(() => []); for (let i = N.length; --i > 0;) { const q = N[i]; if (!q[4]) q[4] = .0011; kids[q[3]].push(i); N[q[3]][4] += q[4]; } const k0 = K.r0 / Math.pow(N[0][4], .46); for (const q of N) q[4] = Math.pow(q[4], .46) * k0;
  for (let k = 0; k < 2; k++) for (let i = 2; i < N.length; i++) { const c = kids[i]; if (!c.length) continue; const a = N[N[i][3]], b = N[c.reduce((m, j) => N[j][4] > N[m][4] ? j : m, c[0])], q = N[i]; for (let j = 0; j < 3; j++) q[j] = q[j] * .5 + (a[j] + b[j]) * .25; }
  const runs = []; { const go = [[0, -1]]; while (go.length) { let [i, p] = go.pop(); const r = p < 0 ? [] : [p]; for (; ;) { r.push(i); const c = kids[i]; if (!c.length) break; c.sort((a, b) => N[b][4] - N[a][4]); for (let k = 1; k < c.length; k++) go.push([c[k], i]); i = c[0]; } runs.push(r); } }
  // sprays: one for every place, on the limb end nearest to it
  const S = [], mid = [0, K.mid - K.dn * .5, 0]; for (let i = 0; i < at.length; i++) { const q = N[near[i]], A = at[i], b = q[3] < 0 ? q : N[q[3]], ox = A[0] / K.R, oy = (A[1] - mid[1]) / (K.up + K.dn), oz = A[2] / K.R; let dx = (A[0] - q[0]) * 1.1 + (q[0] - b[0]) * .8 + ox * .55 + g() * .45, dy = (A[1] - q[1]) * 1.1 + (q[1] - b[1]) * .5 + oy * .4 + g() * .34 - .05, dz = (A[2] - q[2]) * 1.1 + (q[2] - b[2]) * .8 + oz * .55 + g() * .45, l = hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const far = max(0, sqrt(dist[i]) - .75); let nx = ox * .5 + g() * .95, ny = .1 + K.flat * .4 + g() * .85, nz = oz * .5 + g() * .95, d = nx * dx + ny * dy + nz * dz; nx -= d * dx; ny -= d * dy; nz -= d * dz; l = hypot(nx, ny, nz) || 1; S.push([q[0] + dx * far, q[1] + dy * far, q[2] + dz * far, dx, dy, dz, nx / l, ny / l, nz / l, K.size * (.82 + R() * .38), R() * 6 | 0, 1]); }
  // how much of the sky a place sees: leaves above and further out take it away
  const T = S.map(q => [q[0] + q[3] * .6, q[1] + q[4] * .6, q[2] + q[5] * .6]), sky = (x, y, z) => { let o = 0; const h = .5 / (sqrt(x * x + z * z) + .8), hx = x * h, hz = z * h; for (let i = 0; i < T.length; i++) { const t = T[i], a = t[0] - x, b = t[1] - y, c = t[2] - z, d2 = a * a + b * b + c * c; if (d2 > 9 || d2 < .02) continue; const k = (b + a * hx + c * hz) / sqrt(d2); if (k > .15) o += (k - .15) / (.5 + d2); } return exp(-o * .062); };
  for (const q of S) q[11] = sky(q[0] + q[3] * .55, q[1] + q[4] * .55, q[2] + q[5] * .55);
  // whole limb ends for trees farther off, one or two to a mass of leaves; and a few dark ones that fill the inside close by
  const F = [], I = [], put = (O, c, dx, dy, dz, nx, ny, nz, z, id, sk, o) => { let l = hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const d = nx * dx + ny * dy + nz * dz; nx -= d * dx; ny -= d * dy; nz -= d * dz; l = hypot(nx, ny, nz) || 1; O.push([c[0] - dx * o, c[1] - dy * o, c[2] - dz * o, dx, dy, dz, nx / l, ny / l, nz / l, z, id, sk]); };
  L.forEach((c, i) => { const a = atan2(c[2], c[0]), z = c[3] / 1.5; for (let k = 0; k < 4; k++) { const w = a + (k ? g() * 1.1 : 0), t = a + k * 1.571 + .4, x = c[0] + (k ? cos(t) * z * .55 : 0), y = c[1] + (k & 1 ? .3 : -.2) * z, q = c[2] + (k ? sin(t) * z * .55 : 0); put(F, [x, y, q], cos(w) * .9 + g() * .4, .3 + g() * .45, sin(w) * .9 + g() * .4, k & 1 ? g() : cos(a) + g() * .5, k & 1 ? 1 : .35 + g() * .5, k & 1 ? g() : sin(a) + g() * .5, z * .8, i + k, sky(x, y + .3, q), 1.25 * z); }
    if (i % 3 !== 1) put(I, [c[0] * .74, c[1] * .94 - .3, c[2] * .74], cos(a) + g() * .4, .15 + g() * .3, sin(a) + g() * .4, g() * .8, .7, g() * .8, z * .9, i, .46, 1.3 * z); });
  return { K, N, runs, S, F, I, L };
}
const one = (kind, seed) => (kept[kind] ||= [])[seed % NV] ||= grow(kind, seed % NV);
export const kinds = Object.keys(KIND);
// ---- bark: a skin of rings along every run of limbs, coarser where they are thin. part 0: trunk and limbs, 1: thin branches, 2: plain far form
export function limbs(W, kind, v, part, s, sy, seed, paint = 0) {
  const T = one(kind, v), { N } = T, R = rng(seed), C0 = W.C, M0 = W.M, cut = part === 2 ? .12 : .098;
  for (const r of T.runs) {
    const r1 = N[r[min(1, r.length - 1)]][4], thick = r1 > cut; if (part === 1 ? thick || r1 < .036 : !thick) continue; const P = []; const step = part === 2 ? 4 : r1 > .2 ? 1 : part ? 3 : 2; for (let i = 0; i < r.length; i++) if (i === 0 || i === r.length - 1 || i % step === 0) { if (r[0] === 0 && paint && i && N[r[i]][1] * sy < 1.3) continue; P.push(r[i]); } if (P.length < 2) continue;
    const J = part === 2 ? (r1 > .2 ? 5 : 3) : r1 > .2 ? 9 : r1 > .1 ? 5 : r1 > .062 ? 4 : 3, k0 = W.p.length / 3, root = r[0] === 0, rings = []; let ux = 1, uy = 0, uz = 0;
    if (root) rings.push([[0, -.12, 0], 0, .9, paint ? 1 : 0], [[0, .1, 0], 0, .62, paint ? 1 : 0]); P.forEach((j, i) => { const q = N[j]; if (root && i === 0) { if (part !== 2) for (const [y, c] of paint ? [[.3, 1], [1.02, 1], [1.02, 2], [1.24, 2], [1.24, 0]] : [[.3, 0]]) rings.push([along(N, y / sy), 0, y < .5 ? .3 : 0, c]); return; } rings.push([q, i / P.length, 0]); }); let len = 0;
    rings.forEach(([q, , flare, dye], i) => { if (dye) { W.C = dye > 1 ? [150, 62, 44, 60] : [226, 220, 206, 110]; W.M = [242, 0, 0, 0]; } else { W.C = C0; W.M = M0; }
      const a = rings[max(0, i - 1)][0], b = rings[min(rings.length - 1, i + 1)][0]; let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; if (i) len += hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]); else { ux = 1 - dx * dx; uy = -dx * dy; uz = -dx * dz; if (hypot(ux, uy, uz) < .3) { ux = -dz * dx; uy = -dz * dy; uz = 1 - dz * dz; } } const d = ux * dx + uy * dy + uz * dz; ux -= dx * d; uy -= dy * d; uz -= dz * d; l = hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const wx = dy * uz - dz * uy, wy = dz * ux - dx * uz, wz = dx * uy - dy * ux;
      let rad = dye ? N[0][4] * 1.02 : i === 0 && !root ? min(N[r[min(1, r.length - 1)]][4] * 1.05, q[4] * .78) : q[4] ?? N[0][4]; if (i === rings.length - 1 && !(kids(T, r[r.length - 1]) > 0)) rad *= .4;
      for (let j = 0; j <= J; j++) { const A = j % J / J * 6.2832, C = cos(A), S = sin(A), f = rad * (1 + (rad > .1 ? .1 * sin(A * 3 + v * 2 + len * .7) + .06 * sin(A * 5 - len * 1.6 + v) : 0)) * (1 + (flare || 0) * (.3 + .7 * max(0, sin(A * 4 + v * 1.7)))), nx = ux * C + wx * S, ny = uy * C + wy * S, nz = uz * C + wz * S; W.v((q[0] + nx * f) * s, (q[1] + ny * f) * sy, (q[2] + nz * f) * s, nx, ny + (flare ? .25 : 0), nz, j / J * max(1, Math.round(rad * 6)), len * .6); }
    }); const M = J + 1; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < J; j++) { const a = k0 + i * M + j, b = a + M; W.i.push(a, b, b + 1, a, b + 1, a + 1); }
  }
  // threads that hang from the limbs of a banyan, a few of them grown down to the ground as props
  if (T.K.roots && part < 2) for (let i = 0, n = 0; i < N.length && n < (part ? 16 : 5); i += 1 + (R() * 5 | 0)) { const q = N[i], h = hypot(q[0], q[2]); if (q[1] < 2.6 || h < (part ? .5 : .8) || h > (part ? 3 : 1.7) || q[4] < .03) continue; n++; const m = part ? 1 : 3, g = part ? .5 + R() * 1.7 : q[1] * sy / s; for (let k = 0; k < m; k++) { const x = q[0] + (R() - .5) * .3, z = q[2] + (R() - .5) * .3, r = part ? .009 + R() * .008 : .018 + R() * .03, y1 = part ? q[1] - g : 0; W.rod([x * s, q[1] * sy, z * s], [(x + (R() - .5) * .2) * s, part ? y1 * sy : -.05, (z + (R() - .5) * .2) * s], r, 3); } }
}
const along = (N, y) => { let i = 1; while (i < 5 && N[i][1] < y) i++; const a = N[i - 1], b = N[i], t = (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]; };
/** where the trunk is at a height: [x, z, radius], in the tree's own frame */
export const stem = (kind, v, y, s, sy) => { const { N } = one(kind, v), q = along(N, y / sy); return [q[0] * s, q[2] * s, N[0][4] * s]; };
const kids = (T, i) => (T.kc ||= (() => { const c = new Uint8Array(T.N.length); for (const q of T.N) if (q[3] >= 0) c[q[3]]++; return c; })())[i];
// ---- leaves. part 0 and 3: sprays, half each (the second half stays out of the shadows of trees that are not near), 1: the dark inside, 2: far, 4: phones: one half, larger
// normals lean outwards from the crown so that it is lit as one soft mass, and the sheet's own normals tilt each leaf. aM.z: how much sky the place sees, aM.w: how freely light passes
export function leaves(L, kind, v, part, s, sy, seed, tint) {
  const T = one(kind, v), { K } = T, Q = part === 2 ? T.F : part === 1 ? T.I : T.S, half = part === 3 ? 1 : 0, R = rng(seed), cy = K.mid - K.dn * .8, M = L.M.slice(), soft = part === 0 || part > 2, wide = part === 4 ? 1.32 : 1;
  for (let n = half; n < Q.length; n += soft ? 2 : 1) {
    const q = Q[n], big = !soft, id = big ? K.big : K.leaf[q[10] % K.leaf.length], t = TILE[id], z = q[9] * wide, dx = q[3], dy = q[4], dz = q[5], nx = q[6], ny = q[7], nz = q[8], ex = dy * nz - dz * ny, ey = dz * nx - dx * nz, ez = dx * ny - dy * nx, flip = R() < .5 ? -1 : 1, w = t[2] * z, h0 = t[3] * z, h1 = t[4] * z, sk = q[11], v0 = .86 + R() * .26, hue = (R() - .5) * .13, old = R() < .008 ? 1 : 0;
    const fold = soft && n % 4 < 1, k0 = L.p.length / 3, cols = fold ? [-1, 0, 1] : [-1, 1], sag = fold ? .16 + R() * .2 : 0; for (const e of [0, 1]) for (const c of cols) {
      const h = e ? h1 : h0, up = fold ? (c ? -sag : 0) * w + (e ? -.14 * z : 0) : 0, X = q[0] + ex * c * w + dx * h + nx * up, Y = q[1] + ey * c * w + dy * h + ny * up, Z = q[2] + ez * c * w + dz * h + nz * up, gx = X / K.R, gy = (Y - cy) / (K.up + K.dn), gz = Z / K.R, gl = hypot(gx, gy, gz) || 1; let ax = gx / gl * .9 + nx * .5 + dx * .25, ay = gy / gl * .8 + ny * .5 + .28, az = gz / gl * .9 + nz * .5 + dz * .25; const m = hypot(ax, ay, az) || 1;
      const b = v0 * (part === 1 ? .84 : .74 + .3 * sk) * (e ? 1.04 : .9) * 226, y = old ? 1.22 : 1; L.C = [cl(b * tint[0] * K.tint[0] * (1 + hue) * y, 0, 255), cl(b * tint[1] * K.tint[1] * (old ? 1.05 : 1), 0, 255), cl(b * tint[2] * K.tint[2] * (1 - hue) * (old ? .7 : 1), 0, 255), (e ? 235 : 90) * (part === 1 ? .5 : 1)]; L.M = [M[0], 0, cl(sk * 1.12) * 255, (part === 1 ? .6 : 1) * 255];
      L.v(X * s, Y * sy, Z * s, ax / m, ay / m, az / m, (t[0] + .5 + c * flip * .496) / 4, (t[1] + (e ? .004 : .996)) / 4);
    }
    if (fold) L.i.push(k0, k0 + 1, k0 + 4, k0, k0 + 4, k0 + 3, k0 + 1, k0 + 2, k0 + 5, k0 + 1, k0 + 5, k0 + 4); else L.i.push(k0, k0 + 1, k0 + 3, k0, k0 + 3, k0 + 2);
  }
}
// ---- coconut palm: a bent, ringed stem, and arching fronds whose leaflets hang from the rib: the two halves of a frond fold down like a tent, more towards its end and with age
export function palm(W, L, h, bx, bz, s, seed, far) {
  const R = rng(seed), N = far ? 3 : 9, J = far ? 5 : 10, ring = []; if (W) { for (let i = 0; i <= N; i++) { const t = i / N, r = (lerp(.165, .11, t) + .15 * exp(-t * 13)) * s, o = []; for (let j = 0; j < J; j++) { const a = j / J * 6.2832; o.push([bx * t * t + sin(a) * r, h * t, bz * t * t + cos(a) * r]); } ring.push(o); } W.loft(ring, true, false); return; }
  const F = far ? 15 : 27, n = far ? 2 : 5, M = L.M.slice(); for (let f = 0; f < F; f++) {
    const age = f / F, a = f * 2.39996 + R() * .35, len = (3.7 + R() * .8) * s * (age < .1 ? .75 : 1) * (age > .9 ? .85 : 1), wd = (.86 + R() * .14) * s * (far ? 1.1 : 1), ca = cos(a), sa = sin(a), dead = age > .9 && R() < .8, sag = .24 + age * .42 + R() * .1, fold = .3 + age * .34, tw = (R() - .5) * .7, b = (dead ? .96 : .74 + .3 * (1 - age)) * (.88 + R() * .2), mir = R() < .5, C = dead ? [246 * b, 196 * b, 150 * b] : [232 * b + (R() < .2 ? 20 : 0), 236 * b, 218 * b]; let an = 1.3 - age * 1.95, px = bx + ca * .08 * s, py = h - .05 - age * .22 * s, pz = bz + sa * .08 * s, prev;
    for (let i = 0; i <= n; i++) { const t = i / n, w = wd * (i ? 1 : .6), fo = fold * (.55 + t * .75), dn = w * sin(min(1.25, fo)), wx = w * cos(min(1.25, fo)), nu = cos(an), hx = -sin(an) * ca, hz = -sin(an) * sa; L.C = [C[0], C[1], C[2], 20 + 225 * t * t]; L.M = [M[0], 255, (dead ? .5 : .62 + .38 * (1 - age)) * (.6 + .4 * min(1, t * 2)) * 255, dead ? 60 : 165];
      const k = [[-1, .754], [0, .875], [1, .996]].map(([e, q]) => L.v(px - sa * wx * e + tw * t * hx * e * .3, py - abs(e) * dn + tw * t * e * .2 * wd, pz + ca * wx * e + tw * t * hz * e * .3, hx * .7 - sa * e * .55, .25 + nu * .75, hz * .7 + ca * e * .55, (.01 + .985 * t) * .5, mir ? 1.75 - q : q)); if (prev) L.i.push(prev[0], prev[1], k[1], prev[0], k[1], k[0], prev[1], prev[2], k[2], prev[1], k[2], k[1]); prev = k; px += ca * cos(an) * len / n; pz += sa * cos(an) * len / n; py += sin(an) * len / n; an -= sag * 5 / n * (.5 + t * .95) * (an > -1.35 ? 1 : .15); }
  }
}
const abs = Math.abs;
// ---- a shrub, or a length of clipped hedge: sprays of small leaves fanning up and out from the ground
export function tuft(L, s, seed, far) {
  const R = rng(seed), N = far ? 4 : 11, r = (.62 + R() * .3) * s, kind = R() < .55 ? 'h' : R() < .6 ? 'b2' : 'b3', M = L.M.slice(), dk = .8 + R() * .3, a0 = R() * 6.28;
  for (let i = 0; i < N; i++) { const t = TILE[kind], a = a0 + i * 2.39996, tilt = far ? .25 : .12 + .95 * sqrt((i + .5) / N), dx = cos(a) * sin(tilt), dy = cos(tilt), dz = sin(a) * sin(tilt), b = a + 1.57 + (R() - .5) * 1.4; let ex = cos(b), ey = (R() - .5) * .3, ez = sin(b); const d = ex * dx + ey * dy + ez * dz; ex -= d * dx; ey -= d * dy; ez -= d * dz; const l = hypot(ex, ey, ez) || 1, z = r * 1.28 / t[4] * (.8 + R() * .35), w = t[2] * z * (far ? 1.3 : 1.05), bx = cos(a) * r * .22 * (i % 3), bz = sin(a) * r * .22 * (i % 3), k0 = L.p.length / 3, g = dk * (.88 + R() * .24);
    for (let c = 0; c < 4; c++) { const p = c === 1 || c === 2 ? 1 : -1, q = c > 1 ? 1 : 0, X = bx + ex / l * w * p + dx * r * 1.28 * q, Y = -.03 + ey / l * w * p + dy * r * 1.28 * q, Z = bz + ez / l * w * p + dz * r * 1.28 * q, m = hypot(X, Y * .7 + .3, Z) || 1, o = q ? 1 : .35; L.C = [cl(236 * g * (.6 + .4 * o), 0, 255), cl(236 * g * (.6 + .4 * o), 0, 255), 226 * g * (.6 + .4 * o), 40 * q]; L.M = [M[0], 0, 255 * (.25 + .75 * o), 200]; L.v(X, max(-.04, Y), Z, X / m, (Y * .7 + .3) / m, Z / m, (t[0] + .5 + p * .496) / 4, (t[1] + (q ? .004 : .996)) / 4); }
    L.i.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3); }
}
/** a clipped hedge along x, centred: shears keep it level, but shoots stand out of every face and a length here and there has died back */
export function hedge(L, len, h, w, seed, far) {
  const R = rng(seed), t = TILE.h, M = L.M.slice(), step = far ? 1 : .52, n = max(1, Math.round(len / step)), put = (x, y, z, ux, uy, uz, vx, vy, vz, a, b, nx, ny, nz, g, o) => { const k = L.p.length / 3; for (let c = 0; c < 4; c++) { const p = c === 1 || c === 2 ? 1 : -1, q = c > 1 ? 1 : 0, v = g * (q ? 1 : .55) * 232; L.C = [v, v, v * .96, q * 26]; L.M = [M[0], 0, 255 * o * (q ? 1 : .45), 200]; L.v(x + ux * a * p + vx * b * q, max(-.03, y + uy * a * p + vy * b * q), z + uz * a * p + vz * b * q, nx, ny, nz, (t[0] + .5 + p * .496) / 4, (t[1] + (q ? .004 : .996)) / 4); } L.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let i = 0; i < n; i++) { const x = -len / 2 + len * (i + .5) / n, thin = R() < .07 ? .55 : 1; for (const s of [-1, 1]) for (let k = 0; k < (far ? 1 : 2); k++) { const a = (R() - .5) * .5, y = k ? h * .42 : -.03, b = (k ? h * .62 : h * (far ? 1.02 : .8)) * (.9 + R() * .16) * thin; put(x + (R() - .5) * .2, y, s * w * (.34 + R() * .08), cos(a), (R() - .5) * .25, sin(a), (R() - .5) * .2, .96, s * (.05 + R() * .22), step * (far ? .95 : 1.2), b, .1 * a, .45, s * .9, .78 + R() * .24, .8); } put(x, h * .5, (R() - .5) * w * .5, cos(R() * 3), 0, sin(R() * 3) * .5, (R() - .5) * .4, 1, (R() - .5) * .5, step * .9, h * .52 * (.88 + R() * .2) * thin, 0, 1, 0, .9 + R() * .2, 1); }
}
// ---- the material of everything in the sheet. Leaves are thin: what the sun does to their far side shows through on the near one, yellower than the light they throw back
export const treeMat = (std, THREE, map, nrm, hi, plain) => std({ map, alphaTest: .33, side: THREE.DoubleSide, alphaToCoverage: hi }, {
  key: plain ? 'treeP' : 'tree', near: 1.6, metal: '0.', uniforms: { uLeafN: nrm },
  // the whole crown leans, limb ends swing, single leaves tremble; more of it in the rain
  vpars: 'uniform vec4 uWx;', vert: 'float gu=(.5+.5*sin(uTime*.31+position.x*.021+position.z*.017))*(1.+uWx.y*1.6); float wd=vC.a*gu; transformed.xz+=wd*vec2(sin(uTime*1.1+position.x*.35+position.z*.25)*.085+.03*uWx.y,cos(uTime*.9+position.z*.4)*.055); transformed+=wd*.022*vec3(sin(uTime*4.3+position.y*3.1+position.x*2.),sin(uTime*5.1+position.x*2.7),cos(uTime*4.7+position.z*2.9));',
  fpars: 'uniform sampler2D uLeafN; float lAO=1.;',
  map: 'vec4 sampledDiffuseColor=texture2D(map,vMapUv,-.75); diffuseColor*=sampledDiffuseColor; diffuseColor.rgb*=pow(vC.rgb,vec3(2.2)); vec2 mx=dFdx(vMapUv*2048.),my=dFdy(vMapUv*2048.); float mlv=max(0.,.5*log2(max(dot(mx,mx),dot(my,my)))); diffuseColor.a*=mix(1.,.72,smoothstep(.5,3.,mlv)); if(vM.y<.5){ vec3 gn=cross(dFdx(vViewPosition),dFdy(vViewPosition)); diffuseColor.a*=smoothstep(.12,.42,abs(dot(normalize(gn),normalize(vViewPosition)))); } /* a spray seen edge on is only a smear */',
  // from afar the averaged edges of the leaves would swell and close the gaps, so the cut follows the size on screen
  normal: `normal=normalize(vNormal);${plain ? '' : ' if(vM.w>.02){ vec3 ln=texture2D(uLeafN,vMapUv,-.8).xyz; lAO=ln.z; normal=bmp(normal,vMapUv,mix(vec2(.5),ln.xy,1.-.35*smoothstep(1.,5.,mlv)),.95); }'}`,
  emit: 'totalEmissiveRadiance+=vec3(0.);',
  ao: `{ vec3 Ls=directionalLights[0].direction,V=normalize(vViewPosition); float nl=dot(normal,Ls),back=clamp(-nl*.75+.25,0.,1.),thru=pow(max(0.,dot(-V,Ls)),3.); vec3 al=diffuseColor.rgb,tc=al*vec3(1.5,1.45,.55)+vec3(.012,.014,.0);
    reflectedLight.directDiffuse*=mix(.82,1.,vM.z); reflectedLight.directDiffuse+=tc*directionalLights[0].color*shade()*vM.w*(.34*back+.55*thru*(.4+.6*back))*RECIPROCAL_PI*mix(.6,1.,vM.z);
    float ao=mix(.30,1.,vM.z)*mix(.75,1.,lAO); reflectedLight.indirectDiffuse*=ao*mix(1.25,.62,uNight); reflectedLight.indirectDiffuse+=al*vec3(1.1,1.12,.7)*ao*uBounce*.0; reflectedLight.indirectSpecular*=.42*ao*vM.z*(1.-.6*uWx.x); reflectedLight.directSpecular*=.55*vM.z; }`
});
/** blades of grass: green or dry by instance (blue of its colour), from two small tiles of the sheet */
export const turfMat = (std, THREE, map) => std({ map, alphaTest: .4, side: THREE.DoubleSide }, {
  key: 'turf', metal: '0.', vpars: 'varying float vDry;', vbegin: '#include <begin_vertex>\nvDry=instanceColor.b;', vert: 'float gw=vC.a*(sin(uTime*2.1+instanceMatrix[3].x*1.3+instanceMatrix[3].z)*.12+sin(uTime*5.3+instanceMatrix[3].x*4.)*.04); transformed.x+=gw; transformed.z+=gw*.5;', fpars: 'varying float vDry;',
  map: 'vec4 sampledDiffuseColor=texture2D(map,vec2((vDry>.5?.8775:.7525)+vMapUv.x*.12,.873-vMapUv.y*.12)); diffuseColor=vec4(sampledDiffuseColor.rgb*vColor.r*mix(.6,1.05,vMapUv.y),sampledDiffuseColor.a);',
  normal: 'normal=normalize(vNormal);', ao: 'reflectedLight.indirectSpecular*=.2; reflectedLight.directSpecular*=.3;' });
