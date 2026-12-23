// Rendering core: geometry builder, shared shader uniforms, haze, long-range sun shadow, night lamp map, sky and post effects.
import * as THREE from 'three';
export { THREE };
const hexc = new Map();
const rgb = h => { let c = hexc.get(h); if (!c) { const n = parseInt(h.slice(1), 16); c = [n >> 16 & 255, n >> 8 & 255, n & 255]; hexc.set(h, c); } return c; };
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// growing typed buffer: a tenth of the memory of plain arrays while the city is being built
class Buf { // colours are clamped, never wrapped
  constructor(T, n = 192) { this.a = new T(n); this.length = 0; }
  need(k) { if (this.length + k > this.a.length) { const b = new this.a.constructor(Math.max(Math.ceil(this.a.length * 1.5), this.length + k)); b.set(this.a); this.a = b; } }
  push(...v) { this.need(v.length); for (const q of v) this.a[this.length++] = q; return this.length; }
  put3(x, y, z) { this.need(3); const a = this.a, l = this.length; a[l] = x; a[l + 1] = y; a[l + 2] = z; this.length = l + 3; }
  put4(v) { this.need(4); const a = this.a, l = this.length; a[l] = v[0]; a[l + 1] = v[1]; a[l + 2] = v[2]; a[l + 3] = v[3]; this.length = l + 4; }
  out() { return this.length === this.a.length ? this.a : this.a.slice(0, this.length); }
}
const drop = function () { this.array = null; };
// Collects triangles. T() sets a placement, col() a colour, mat() roughness/metal/paint/glow.
export class Geo {
  // lazy: flat quads, soft boxes and the other shapes are only noted down (a fifth of the memory) and drawn out by expand() when the place comes near
  constructor(lazy) { this.p = new Buf(Float32Array); this.n = new Buf(Float32Array); this.u = new Buf(Float32Array); this.c = new Buf(Uint8ClampedArray); this.m = new Buf(Uint8Array); this.i = new Buf(Uint32Array); this.C = [255, 255, 255, 0]; this.M = [230, 0, 0, 0]; if (lazy) { this.lazy = true; this.lq = new Buf(Float32Array); this.lc = new Buf(Uint8ClampedArray); this.ls = new Buf(Float32Array); this.lsc = new Buf(Uint8ClampedArray); this.ops = []; } this.T(); }
  note(f, a) { const cp = v => Array.isArray(v) ? v.map(cp) : v; this.ops.push([f, cp(Array.from(a)), this.x, this.y, this.z, this.cs, this.sn, this.C.slice(), this.M.slice()]); return this; }
  pack() { const nv = this.p.length / 3, n = new Int8Array(nv * 3), N = this.n.a; for (let i = 0; i < n.length; i++) n[i] = N[i] * 127; const o = { p: this.p.out(), n, u: this.u.out(), c: this.c.out(), m: this.m.out(), i: this.i.out(), lq: this.lq.out(), lc: this.lc.out(), ls: this.ls.out(), lsc: this.lsc.out(), ops: this.ops }; this.p = this.n = this.u = this.c = this.m = this.i = this.lq = this.lc = this.ls = this.lsc = { length: 0 }; this.ops = []; return o; }
  static expand(k, ext) { const it = Geo.grow(k, ext); let r; do r = it.next(); while (!r.done); return r.value; }
  // the same in small steps, so that a street can be drawn out over many frames without a pause
  static *grow(k, ext = {}) {
    const g = new Geo(), nv = k.p.length / 3, nq = k.lq.length / 13, ns = k.ls.length / 13, V = nv + nq * 4 + ns * 24; g.p.need(V * 3); g.n.need(V * 3); g.u.need(V * 2); g.c.need(V * 4); g.m.need(V * 4); g.i.need(k.i.length + nq * 6 + ns * 132);
    g.p.a.set(k.p); g.u.a.set(k.u); g.c.a.set(k.c); g.m.a.set(k.m); g.i.a.set(k.i); yield; for (let i = 0; i < k.n.length; i++) { g.n.a[i] = k.n[i] / 127; if (i % 90000 === 89999) yield; } g.p.length = g.n.length = nv * 3; g.u.length = nv * 2; g.c.length = g.m.length = nv * 4; g.i.length = k.i.length;
    const P = g.p.a, N = g.n.a, U2 = g.u.a, C = g.c.a, M = g.m.a, I = g.i.a, q = k.lq, qc = k.lc; let v = nv, ii = k.i.length;
    for (let j = 0; j < nq; j++) { if (j % 300 === 299) yield; const o = j * 13, ax = q[o], ay = q[o + 1], az = q[o + 2], bx = q[o + 3], by = q[o + 4], bz = q[o + 5], dx = q[o + 6], dy = q[o + 7], dz = q[o + 8], ux = bx - ax, uy = by - ay, uz = bz - az, vx = dx - ax, vy = dy - ay, vz = dz - az; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const u0 = q[o + 9], v0 = q[o + 10], u1 = q[o + 11], v1 = q[o + 12];
      for (let c = 0; c < 4; c++) { const w = v + c, s = c === 1 || c === 2 ? 1 : 0, t = c > 1 ? 1 : 0; P[w * 3] = ax + ux * s + vx * t; P[w * 3 + 1] = ay + uy * s + vy * t; P[w * 3 + 2] = az + uz * s + vz * t; N[w * 3] = nx; N[w * 3 + 1] = ny; N[w * 3 + 2] = nz; U2[w * 2] = s ? u1 : u0; U2[w * 2 + 1] = t ? v1 : v0; for (let e = 0; e < 4; e++) { C[w * 4 + e] = qc[j * 8 + e]; M[w * 4 + e] = qc[j * 8 + 4 + e]; } }
      I[ii++] = v; I[ii++] = v + 1; I[ii++] = v + 2; I[ii++] = v; I[ii++] = v + 2; I[ii++] = v + 3; v += 4; }
    g.p.length = g.n.length = v * 3; g.u.length = v * 2; g.c.length = g.m.length = v * 4; g.i.length = ii;
    const st = (x, y, z, cs, sn, c, m) => { g.x = x; g.y = y; g.z = z; g.cs = cs; g.sn = sn; g.C = c; g.M = m; };
    for (let j = 0; j < ns; j++) { if (j % 24 === 23) yield; const o = j * 13, a = k.ls, b = k.lsc; st(a[o + 8], a[o + 9], a[o + 10], a[o + 11], a[o + 12], [b[j * 8], b[j * 8 + 1], b[j * 8 + 2], b[j * 8 + 3]], [b[j * 8 + 4], b[j * 8 + 5], b[j * 8 + 6], b[j * 8 + 7]]); g.soft(a[o], a[o + 1], a[o + 2], a[o + 3], a[o + 4], a[o + 5], a[o + 6] > .5, a[o + 7]); }
    let no = 0; for (const [f, a, x, y, z, cs, sn, c, m] of k.ops) { if (++no % 3 === 0) yield; st(x, y, z, cs, sn, c.slice(), m.slice()); ext[f] ? ext[f](g, a) : g[f](...a); }
    yield; return yield* g.steps(true);
  }
  T(x = 0, y = 0, z = 0, r = 0) { this.x = x; this.y = y; this.z = z; this.cs = Math.cos(r); this.sn = Math.sin(r); return this; }
  col(h, a = 0) { const c = rgb(h); this.C = [c[0], c[1], c[2], a * 255]; return this; }
  // --- stations hunk: vp picks a wall skin and vr a per-building number for the wall and stone materials, which ignore roughness; both unset elsewhere
  mat(r = .9, m = 0, p = 0, e = 0) { this.M = [(this.vr ?? r) * 255, m * 255, (p || this.vp || 0) * 255, e * 255]; return this; }
  // --- end hunk
  v(x, y, z, nx, ny, nz, u = 0, v = 0) {
    const { cs, sn } = this; this.p.put3(this.x + x * cs + z * sn, this.y + y, this.z - x * sn + z * cs); this.n.put3(nx * cs + nz * sn, ny, -nx * sn + nz * cs); this.u.push(u, v); this.c.put4(this.C); this.m.put4(this.M); return this.p.length / 3 - 1;
  }
  // counter-clockwise corners; uv = [u0,v0,u1,v1] maps a->(u0,v0) c->(u1,v1)
  quad(a, b, c, d, uv = [0, 0, 1, 1]) {
    if (this.lazy && Math.abs(a[0] + c[0] - b[0] - d[0]) + Math.abs(a[1] + c[1] - b[1] - d[1]) + Math.abs(a[2] + c[2] - b[2] - d[2]) < 1e-4) { const { x, y, z, cs, sn } = this, L = this.lq; for (const q of [a, b, d]) L.put3(x + q[0] * cs + q[2] * sn, y + q[1], z - q[0] * sn + q[2] * cs); L.push(uv[0], uv[1], uv[2], uv[3]); this.lc.put4(this.C); this.lc.put4(this.M); return this; }
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const k = this.v(a[0], a[1], a[2], nx, ny, nz, uv[0], uv[1]); this.v(b[0], b[1], b[2], nx, ny, nz, uv[2], uv[1]); this.v(c[0], c[1], c[2], nx, ny, nz, uv[2], uv[3]); this.v(d[0], d[1], d[2], nx, ny, nz, uv[0], uv[3]);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this;
  }
  tri(a, b, c, ua = [0, 0], ub = [1, 0], uc = [.5, 1]) { if (this.lazy) return this.note('tri', arguments); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const k = this.v(...a, nx, ny, nz, ...ua); this.v(...b, nx, ny, nz, ...ub); this.v(...c, nx, ny, nz, ...uc); this.i.push(k, k + 1, k + 2); return this; }
  // box standing on y0, centred on x,z; uv in metres. skip: string of faces to leave out (f b l r t d)
  // box with softened edges: the faces are inset and joined by strips that share their normals, so edges catch the light
  soft(x, y0, z, w, h, d, floor, r) {
    if (this.lazy) { this.ls.push(x, y0, z, w, h, d, floor ? 1 : 0, r, this.x, this.y, this.z, this.cs, this.sn); this.lsc.put4(this.C); this.lsc.put4(this.M); return this; }
    const e = Math.min(.045, Math.min(w, h, d) * .24), c = Math.cos(r), s = Math.sin(r), a = w / 2, b = d / 2, y1 = y0 + h, k = this.p.length / 3; const V = (i, y, j, ni, ny, nj, u, v) => this.v(x + i * c + j * s, y, z - i * s + j * c, ni * c + nj * s, ny, -ni * s + nj * c, u, v);
    for (const [sx, sy, sz] of [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1], [-1, 0, -1], [1, 0, -1], [1, 1, -1], [-1, 1, -1]]) { const X = sx * (a - e), Z = sz * (b - e), Y = sy ? y1 - e : floor ? y0 + e : y0, yf = sy ? y1 : y0; V(sx * a, Y, Z, sx, 0, 0, sz * b, Y); V(X, yf, Z, 0, sy ? 1 : -1, 0, X + a, Z + b); V(X, Y, sz * b, 0, 0, sz, X + a, Y); }
    const q = (A, B, C, D) => this.i.push(k + A, k + B, k + C, k + A, k + C, k + D), X = i => i * 3, Y = i => i * 3 + 1, Z = i => i * 3 + 2;
    q(Z(0), Z(1), Z(2), Z(3)); q(Z(5), Z(4), Z(7), Z(6)); q(X(1), X(5), X(6), X(2)); q(X(4), X(0), X(3), X(7)); q(Y(3), Y(2), Y(6), Y(7)); if (floor) q(Y(4), Y(5), Y(1), Y(0));
    q(Z(1), X(1), X(2), Z(2)); q(X(5), Z(5), Z(6), X(6)); q(Z(4), X(4), X(7), Z(7)); q(X(0), Z(0), Z(3), X(3)); q(Z(3), Z(2), Y(2), Y(3)); q(X(2), X(6), Y(6), Y(2)); q(Z(6), Z(7), Y(7), Y(6)); q(X(7), X(3), Y(3), Y(7));
    if (floor) { q(Y(0), Y(1), Z(1), Z(0)); q(Y(1), Y(5), X(5), X(1)); q(Y(5), Y(4), Z(4), Z(5)); q(Y(4), Y(0), X(0), X(4)); }
    for (const [i, up] of [[0, 0], [1, 0], [2, 1], [3, 1], [4, 0], [5, 0], [6, 1], [7, 1]]) { if (!up && !floor) continue; const flip = (i === 0 || i === 2 || i === 5 || i === 7); flip ? this.i.push(k + X(i), k + Y(i), k + Z(i)) : this.i.push(k + X(i), k + Z(i), k + Y(i)); } return this;
  }
  box(x, y0, z, w, h, d, skip = 'd', r = 0) {
    if (!this.plain && (skip === 'd' || skip === '') && Math.min(w, h, d) >= .12 && Math.max(w, h, d) < 7) return this.soft(x, y0, z, w, h, d, skip === '', r);
    const c = Math.cos(r), s = Math.sin(r), P = (i, y, j) => [x + i * c + j * s, y, z - i * s + j * c], a = w / 2, b = d / 2, y1 = y0 + h, has = f => !skip.includes(f);
    if (has('f')) this.quad(P(-a, y0, b), P(a, y0, b), P(a, y1, b), P(-a, y1, b), [0, y0, w, y1]); if (has('b')) this.quad(P(a, y0, -b), P(-a, y0, -b), P(-a, y1, -b), P(a, y1, -b), [0, y0, w, y1]);
    if (has('r')) this.quad(P(a, y0, b), P(a, y0, -b), P(a, y1, -b), P(a, y1, b), [0, y0, d, y1]); if (has('l')) this.quad(P(-a, y0, -b), P(-a, y0, b), P(-a, y1, b), P(-a, y1, -b), [0, y0, d, y1]);
    if (has('t')) this.quad(P(-a, y1, b), P(a, y1, b), P(a, y1, -b), P(-a, y1, -b), [0, 0, w, d]); if (has('d')) this.quad(P(-a, y0, -b), P(a, y0, -b), P(a, y0, b), P(-a, y0, b), [0, 0, w, d]); return this;
  }
  // surface of revolution: pts = [radius, y][] bottom to top
  lathe(x, z, pts, seg = 12, a0 = 0, a1 = Math.PI * 2, sq = 1, flat = false) {
    if (this.lazy) return this.note('lathe', arguments);
    const N = pts.length; const nr = pts.map((p, i) => { const q = pts[Math.max(0, i - 1)], w = pts[Math.min(N - 1, i + 1)]; let a = w[1] - q[1], b = -(w[0] - q[0]); const l = Math.hypot(a, b) || 1; return [a / l, b / l]; });
    if (flat) { for (let s = 0; s < seg; s++) { const A = a0 + (a1 - a0) * s / seg, Z = a0 + (a1 - a0) * (s + 1) / seg; for (let i = 0; i < N - 1; i++) { const [r0, y0] = pts[i], [r1, y1] = pts[i + 1]; this.quad([x + Math.sin(A) * r0, y0, z + Math.cos(A) * r0 * sq], [x + Math.sin(Z) * r0, y0, z + Math.cos(Z) * r0 * sq], [x + Math.sin(Z) * r1, y1, z + Math.cos(Z) * r1 * sq], [x + Math.sin(A) * r1, y1, z + Math.cos(A) * r1 * sq], [s, y0, s + 1, y1]); } } return this; }
    const k = this.p.length / 3; for (let s = 0; s <= seg; s++) { const A = a0 + (a1 - a0) * s / seg, S = Math.sin(A), C = Math.cos(A); for (let i = 0; i < N; i++) this.v(x + S * pts[i][0], pts[i][1], z + C * pts[i][0] * sq, S * nr[i][0], nr[i][1], C * nr[i][0], A * Math.max(1, pts[0][0]), pts[i][1]); }
    for (let s = 0; s < seg; s++) for (let i = 0; i < N - 1; i++) { const a = k + s * N + i, b = a + N; this.i.push(a, b, b + 1, a, b + 1, a + 1); } return this;
  }
  cyl(x, y0, z, r, h, seg = 8, r1 = r) { if (this.lazy) return this.note('cyl', arguments); this.lathe(x, z, [[r, y0], [r1, y0 + h]], seg); if (r1 > .01) this.lathe(x, z, [[r1, y0 + h], [0, y0 + h]], seg); return this; }
  rod(a, b, r, seg = 5) { if (this.lazy) return this.note('rod', arguments); const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); d.divideScalar(l); const u = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), w = d.clone().cross(u), k = this.p.length / 3; for (let s = 0; s <= seg; s++) { const A = s / seg * 6.2832, C = Math.cos(A), S = Math.sin(A), n = [u.x * C + w.x * S, u.y * C + w.y * S, u.z * C + w.z * S]; this.v(a[0] + n[0] * r, a[1] + n[1] * r, a[2] + n[2] * r, ...n, s / seg, 0); this.v(b[0] + n[0] * r, b[1] + n[1] * r, b[2] + n[2] * r, ...n, s / seg, l); } for (let s = 0; s < seg; s++) { const q = k + s * 2; this.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } return this; }
  // skin over a list of equal-length point rings, smooth normals
  loft(R, closed = true, cap = true) {
    if (this.lazy) return this.note('loft', arguments);
    const N = R[0].length, k = this.p.length / 3, n = R.map(r => r.map(() => [0, 0, 0])), L = closed ? N : N - 1;
    const add = (A, B, C, D) => { const a = R[A[0]][A[1]], b = R[B[0]][B[1]], c = R[C[0]][C[1]], d = R[D[0]][D[1]], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const T of [A, B, C, D]) for (let j = 0; j < 3; j++) n[T[0]][T[1]][j] += q[j]; };
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < L; j++) { const j1 = (j + 1) % N; add([i, j], [i, j1], [i + 1, j1], [i + 1, j]); }
    R.forEach((r, i) => r.forEach((p, j) => { const q = n[i][j], l = Math.hypot(...q) || 1; this.v(p[0], p[1], p[2], q[0] / l, q[1] / l, q[2] / l, j / N, i); }));
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < L; j++) { const j1 = (j + 1) % N, a = k + i * N + j, b = k + i * N + j1, c = b + N, d = a + N; this.i.push(a, b, c, a, c, d); }
    if (cap) for (const [r, f] of [[R[0], -1], [R[R.length - 1], 1]]) { const c = [0, 1, 2].map(j => r.reduce((s, p) => s + p[j], 0) / N); for (let j = 0; j < N; j++) f > 0 ? this.tri(c, r[j], r[(j + 1) % N]) : this.tri(c, r[(j + 1) % N], r[j]); } return this;
  }
  get empty() { return !this.i.length && !(this.lazy && (this.lq.length || this.ls.length || this.ops.length)); }
  build(free) { const it = this.steps(free); let r; do r = it.next(); while (!r.done); return r.value; }
  *steps(free) {
    const g = new THREE.BufferGeometry(), at = (n, b) => g.setAttribute(n, b), P = this.p.out(), nv = P.length / 3; at('position', new THREE.BufferAttribute(P, 3)); yield;
    { const n = this.n.a, o = new Int8Array(nv * 4); for (let i = 0; i < nv; i++) { const a = i * 3, b = i * 4; o[b] = n[a] * 127; o[b + 1] = n[a + 1] * 127; o[b + 2] = n[a + 2] * 127; if (i % 30000 === 29999) yield; } at('normal', new THREE.BufferAttribute(o, 4, true)); } at('uv', new THREE.BufferAttribute(this.u.out(), 2)); yield;
    at('aC', new THREE.BufferAttribute(new Uint8Array(this.c.out().buffer), 4, true)); at('aM', new THREE.BufferAttribute(this.m.out(), 4, true)); yield;
    { const n = this.i.length, a = this.i.a; let o; if (nv > 65535) o = this.i.out(); else { o = new Uint16Array(n); for (let i = 0; i < n; i += 60000) { o.set(a.subarray(i, Math.min(n, i + 60000)), i); yield; } } g.setIndex(new THREE.BufferAttribute(o, 1)); }
    { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; if (i % 90000 === 89997) yield; } g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), nv ? Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 : 0); }
    if (free) { for (const k in g.attributes) g.attributes[k].onUpload(drop); g.index.onUpload(drop); } this.p = this.n = this.u = this.c = this.m = this.i = { length: 0 }; return g;
  }
}

// ---- shared uniforms
const px = (r, g, b, a = 255) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
export const black = px(0, 0, 0), white = px(255, 255, 255);
export const U = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uFogC: { value: new THREE.Color() }, uFogS: { value: new THREE.Color() }, uFogD: { value: .002 }, uNight: { value: 0 }, uLamp: { value: black }, uLampD: { value: black }, uRm: { value: [0, 0, 0, 0, 0].map(() => new THREE.Vector4()) }, uRc: { value: [0, 0, 0, 0, 0].map(() => new THREE.Vector3()) }, uRg: { value: new THREE.Vector4() }, uRo: { value: new THREE.Vector4() }, uRa: { value: 1 }, uFar: { value: white }, uFarM: { value: new THREE.Matrix4() }, uFarN: { value: new THREE.Matrix4() }, uFarB: { value: new THREE.Vector2() }, uNear: { value: new THREE.Vector4(0, 0, 0, 60) }, uTime: { value: 0 }, uNoise: { value: white }, uFarOn: { value: 0 }, uSkyV: { value: white }, uBounce: { value: new THREE.Color() }, uProbe: { value: null }, uWx: { value: new THREE.Vector4() }, uHole: { value: null }, uPhA: { value: null }, uPhN: { value: null }, uPrA: { value: null }, uPrN: { value: null }, uIn: { value: 0 }, uMe: { value: new THREE.Vector2(1e6, 0) }, uProbeP: { value: new THREE.Vector4(0, 0, 0, 0) } };
export function holeTex(L) { const W = 77, H = 142, d = new Float32Array(W * H * 4); for (const h of L) d.set([h.x, h.z, h.r, h.w], (Math.floor((h.x + 460) / 12) + Math.floor((h.z + 820) / 12) * W) * 4); const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; U.uHole.value = t; }
export const LM = [-460, -820, 460, 880];
const VP = `attribute vec4 aC; attribute vec4 aM; varying vec4 vC; varying vec4 vM; varying vec3 vWP; varying vec3 vWN;
#ifdef PAINT
attribute vec4 iC;
#endif
uniform float uTime;
#include <common>`;
const FP = `varying vec4 vC; varying vec4 vM; varying vec3 vWP; varying vec3 vWN; uniform vec3 uSun, uFogC, uFogS; uniform float uFogD, uNight, uTime, uFarOn; uniform sampler2D uLamp, uFar, uNoise; uniform mat4 uFarM, uFarN; uniform vec2 uFarB; uniform vec4 uNear; uniform sampler2D uSkyV,uProbe; uniform vec3 uBounce; uniform vec4 uProbeP; uniform vec4 uWx; uniform sampler2D uHole; uniform float uIn; uniform vec4 uRm[5]; uniform vec3 uRc[5]; uniform vec4 uRg,uRo; uniform float uRa; uniform vec2 uMe; uniform highp sampler2DArray uPrA,uPrN; uniform highp sampler2DArray uPhA,uPhN;
vec3 phA(float l, vec2 q){ return texture(uPhA,vec3(q,l)).rgb; } vec3 phN(float l, vec2 q){ return texture(uPhN,vec3(q,l)).rgb; }
vec2 wuv(){ vec3 a=abs(vWN); return a.y>.62?vWP.xz:a.x>a.z?vec2(vWN.x>0.?-vWP.z:vWP.z,vWP.y):vec2(vWN.z>0.?vWP.x:-vWP.x,vWP.y); }
vec3 bmp(vec3 N, vec2 q, vec2 n, float k){ vec3 p0=dFdx(-vViewPosition),p1=dFdy(-vViewPosition); vec2 s0=dFdx(q),s1=dFdy(q); vec3 a=cross(p1,N),b=cross(N,p0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y; float d=max(dot(T,T),dot(B,B)); if(d<=0.) return N; float c=inversesqrt(d); n=(n*2.-1.)*k; n.y=-n.y; return normalize(T*c*n.x+B*c*n.y+N*sqrt(max(.05,1.-min(dot(n,n),.95)))); }
float holeD(){ vec2 c=floor((vWP.xz-vec2(-460.,-820.))/12.); if(c.x<0.||c.y<0.||c.x>76.||c.y>141.) return 9.; vec4 h=texelFetch(uHole,ivec2(c),0); if(h.z<=0.) return 9.; vec2 d=vWP.xz-h.xy; float a=atan(d.y,d.x); return length(d)-h.z*(1.+.12*sin(a*3.+h.w)+.07*sin(a*5.+h.w*2.3)+.035*sin(a*13.+h.w)); }
vec2 rip(vec2 p){ vec2 n=vec2(0.); if(uWx.y<.02) return n; for(int i=0;i<2;i++){ vec2 q=p*(i==0?2.3:3.4)+float(i)*7.3; vec2 c=floor(q),f=fract(q)-.5; float h=fract(sin(dot(c,vec2(12.98,78.23)))*43758.5),t=fract(uTime*(1.2+h*.6)+h*7.); vec2 d=f-(vec2(fract(h*31.7),fract(h*91.3))-.5)*.4; float l=length(d); n+=d/max(l,.001)*sin((l-t*.45)*44.)*smoothstep(.08,0.,abs(l-t*.45))*(1.-t); } return n*uWx.y; }
float farT(mat4 M, float h){ vec4 q=M*vec4(vWP+vWN*.7,1.); vec3 c=q.xyz*.5+.5; if(c.x<0.||c.y<0.||c.x>1.||c.y>1.) return 1.; vec2 e=.8/vec2(textureSize(uFar,0)); c.y=(clamp(c.y,e.y*2.5,1.-e.y*2.5)+h)*.5; float s=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); s+=step(c.z-.0006,texture2D(uFar,c.xy+o*e).r);} return s*.25; }
// the city's long shadows: two halves of one picture, the last one and the next, cross-faded while the sun moves on
float farS(){ if(uFarOn<.5) return 1.; float a=farT(uFarM,uFarB.y); return uFarB.x>0.?mix(a,farT(uFarN,1.-uFarB.y),uFarB.x):a; }
float shade(){ if(uIn>.5) return smoothstep(.25,.75,vWN.y); float d=length(vWP.xz-uNear.xz); float k=smoothstep(uNear.w-14.,uNear.w-2.,d); return k<=0.?1.:mix(1.,farS(),k); }
#include <common>`;
export function patch(m, o = {}) {
  const near = o.near ?? (/^human/.test(o.key || '') ? .7 : 0); // things that would fill the screen dissolve just in front of the lens
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', VP + '\n' + (o.vpars || ''))
      .replace('#include <beginnormal_vertex>', o.vnormal || '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', (o.vbegin || '#include <begin_vertex>') + `\nvC=aC; vM=aM;\n#ifdef PAINT\nvC.rgb=mix(vC.rgb,iC.rgb,vM.z);\n#endif\n${o.vert || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvec4 w0=vec4(transformed,1.); vec3 wn0=objectNormal;\n#ifdef USE_INSTANCING\nw0=instanceMatrix*w0; wn0=mat3(instanceMatrix)*wn0;\n#endif\nvWP=(modelMatrix*w0).xyz; vWN=normalize(mat3(modelMatrix)*wn0);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', FP + '\n' + (o.fpars || ''))
      .replace('#include <clipping_planes_fragment>', (o.hole ? 'float hD=holeD(); if(hD<0.) discard;' : '') + (near ? `{ float cd=length(vViewPosition); if(cd<${near.toFixed(2)}${/^human/.test(o.key || '') ? '&&distance(vWP.xz,uMe)>.55' : ''}){ float dn=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); if(cd<${near.toFixed(2)}*(.5+dn*.5)) discard; } }` : ''))
      .replace('#include <map_fragment>', o.map || '#include <map_fragment>')
      .replace('#include <color_fragment>', o.map ? '' : `diffuseColor.rgb*=pow(vC.rgb,vec3(2.2));\n${o.color || ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness*${o.rough || 'vM.x'}; if(uWx.x>.01){ float wu=uWx.x*mix(.35,1.,smoothstep(.35,.85,vWN.y)); diffuseColor.rgb*=1.-wu*.3; roughnessFactor=mix(roughnessFactor,max(.09,roughnessFactor*.38),wu); }`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=${o.metal || 'vM.y'};`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.normal || ''))
      .replace('#include <emissivemap_fragment>', o.emit || 'totalEmissiveRadiance+=diffuseColor.rgb*vM.w*(.35+max(uNight,uIn*.8)*2.6);')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\ndirectLight.color*=shade();'))
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', `vec2 sv=texture2D(uSkyV,(vWP.xz+vWN.xz*2.2-vec2(${LM[0]}.,${LM[1]}.))/vec2(${LM[2] - LM[0]}.,${LM[3] - LM[1]}.)).rg; float vis=mix(sv.r,1.,smoothstep(0.,max(sv.g*120.,1.)*1.05,vWP.y)); iblIrradiance += getIBLIrradiance( geometryNormal )*mix(.24,1.,vis)*(1.-uIn)+uBounce*(1.-uIn)*(1.-vis*.72)*(.75-.35*vWN.y)+uIn*vec3(2.55,2.65,2.68)*(.79+.21*vWN.y+.05*cos(vWP.z*1.2566));`)
        .replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', `{ vec3 rs=getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )*(1.-uIn*.85);
        #ifdef ENVMAP_TYPE_CUBE_UV
        if(uProbeP.w>.5){ vec3 rv=reflect(-geometryViewDir,geometryNormal); rv=normalize(mix(rv,geometryNormal,material.roughness*material.roughness)); rv=inverseTransformDirection(rv,viewMatrix); float pk=1.-smoothstep(45.,95.,length(vWP.xz-uProbeP.xz)); if(pk>0.){ vec3 rp=vWP-vec3(uProbeP.x,uProbeP.y,uProbeP.z), bx=vec3(15.,26.,15.); if(all(lessThan(abs(rp),bx))&&material.roughness<.5){ vec3 fm=(sign(rv)*bx-rp)/(rv+sign(rv)*1e-4); rv=normalize(mix(rv,rp+rv*min(min(fm.x,fm.y),fm.z),.85)); } rs=mix(rs,textureCubeUV(uProbe,rv,material.roughness).rgb,pk); } }
        #endif
        rs*=1.+2.4*smoothstep(.22,.05,material.roughness)*(1.-metalnessFactor)*(1.-abs(vWN.y));
        
        radiance+=rs; }`))
      .replace('#include <aomap_fragment>', `if(uIn>.5&&uRa<.99){ // rooms: windows and bulbs with a place and a reach, so light falls off across the floor and walls
        vec3 L=vec3(0.); for(int i=0;i<5;i++){ if(uRm[i].w<=0.) continue; vec3 d=uRm[i].xyz-vWP; float l2=dot(d,d)+.15; L+=uRc[i]*max(dot(vWN,d)/sqrt(l2)*.72+.28,0.)/(1.+l2*uRm[i].w); }
        if(uRg.x>0.) for(int s=-1;s<=1;s+=2){ vec3 q=vec3(uRo.x+float(s)*uRg.y,uRo.y,uRo.z+(floor((vWP.z-uRo.z)/uRg.x)+.5)*uRg.x); vec3 d=q-vWP; float l2=dot(d,d)+.15; L+=vec3(.95,1.,1.)*uRg.w*max(dot(vWN,d)/sqrt(l2)*.8+.2,0.)/(1.+l2*uRg.z); }
        reflectedLight.indirectDiffuse*=uRa; reflectedLight.indirectDiffuse+=material.diffuseColor*L; } else if(uIn<.5&&uRm[0].w>0.){ /* one string of bulbs in the open: a rooftop evening */ vec3 d=uRm[0].xyz-vWP; float l2=dot(d,d)+.15; if(l2<90.) reflectedLight.indirectDiffuse+=material.diffuseColor*uRc[0]*max(dot(vWN,d)/sqrt(l2)*.7+.3,0.)/(1.+l2*uRm[0].w); }
        vec2 lu=(vWP.xz-vec2(${LM[0]}.,${LM[1]}.))/vec2(${LM[2] - LM[0]}.,${LM[3] - LM[1]}.); if(uNight>.01&&uIn<.5){ vec3 lamp=texture2D(uLamp,lu).rgb; lamp*=lamp*mix(.5,1.,vis); lamp=lamp/(1.+1.25*lamp)*1.25; /* lamps hang at six metres: walls glow most there, and the upper floors fall into the dark */ float hy=vWP.y-5.5; float hk=hy>0.?exp(-hy*.24):1.-.005*hy*hy; reflectedLight.indirectDiffuse+=material.diffuseColor*(lamp*2.35*hk*(.72+.28*vWN.y)+vec3(.062,.05,.05)*(1.-uIn)*(.6+.4*abs(vWN.y)))*uNight; }\n${o.ao || ''}`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=clamp(gl_FragColor.rgb,vec3(0.),vec3(48.));')
      .replace('#include <fog_fragment>', `{ vec3 fd=vWP-cameraPosition; float L=length(fd); fd/=L; float f=1.-exp(-L*uFogD*(1.-uIn)*(.35+.65*exp(-max(vWP.y,0.)*.011))); gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uFogC,uFogS,pow(max(dot(fd,uSun),0.),5.)),f); }`);
  };
  m.customProgramCacheKey = () => JSON.stringify([o.key, m.defines]); return m;
}
export const std = (p = {}, o = {}) => patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, ...p }), o);

// ---- sky dome
export const skyU = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, uSun: U.uSun, uFogS: U.uFogS, uNoise: U.uNoise, uTime: U.uTime, uNight: U.uNight, env: { value: 0 }, cloud: { value: .5 }, skyA: { value: null }, skyB: { value: null }, skyK: { value: new THREE.Vector4(0, 0, 0, 1) }, skyC: { value: null }, skyL: { value: new THREE.Vector4(0, 1, 0, 0) }, skyE: { value: new THREE.Vector4(1, 1, 1, 1) }, skyG: { value: 1 }, skyS: { value: .5 } };
export const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: skyU,
  vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,
  fragmentShader: `varying vec3 d; uniform vec3 zen,hor,sunC,uSun,uFogS; uniform sampler2D uNoise; uniform float uTime,uNight,env,cloud,skyG,skyS; uniform sampler2D skyA,skyB,skyC; uniform vec4 skyK,skyL,skyE;
  vec3 photo(sampler2D m, vec3 v, float rot, vec2 E){ float el=asin(clamp(v.y,0.,1.)); el=el<E.y?el*E.x/E.y:E.x+(el-E.y)*(1.5708-E.x)/(1.5708-E.y); /* the photograph is stretched so that its sun stands where ours is */ vec2 q=vec2(atan(v.x,-v.z)/6.28319+rot,1.-(1.-el/1.5708)*(1024./1056.)); vec3 e=textureLod(m,q,0.).rgb; e*=e; return min(e/max(1.-e,.025),vec3(40.)); }
  void main(){ vec3 v=normalize(d); float y=max(v.y,0.), s=max(dot(v,uSun),0.); vec3 h=mix(hor,uFogS,pow(s,5.)*.8); vec3 a=photo(skyA,v,skyK.x,skyE.xy)*skyK.y; if(skyL.z>0.) a=mix(a,photo(skyC,v,skyL.x,skyE.zw)*skyL.y,skyL.z); vec3 c=skyK.z>0.?mix(a,photo(skyB,v,.1,vec2(1.))*skyK.w,skyK.z):a;
  { float g=dot(c,vec3(.3,.59,.11)); c=max(vec3(0.),mix(vec3(g)*vec3(1.05,1.02,.97),c,skyS)); } c=mix(h,c,smoothstep(-.03,.46,v.y)*.93); c+=sunC*pow(s,60.)*.12; if(env<.5) c+=sunC*(smoothstep(.99962,.9998,s)*16.+pow(s,1400.)*2.);
  if(v.y<0.) c=mix(h,h*vec3(.42,.4,.36),smoothstep(0.,-.12,v.y)*env); gl_FragColor=vec4(c,1.); }` }));
sky.frustumCulled = false; sky.renderOrder = -10;

// ---- post: ambient occlusion from depth, glow, filmic tone curve
const clear = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); clear.needsUpdate = true;
export class Post {
  constructor(r, samples) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.s = new THREE.Scene(); this.s.add(this.q); this.q.frustumCulled = false;
    const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.a = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples }); this.a.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.ao = new THREE.WebGLRenderTarget(4, 4, o); this.ao2 = this.ao.clone(); this.b1 = new THREE.WebGLRenderTarget(4, 4, o); this.b2 = new THREE.WebGLRenderTarget(4, 4, o);
    const V = 'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', FO = this.FO = { value: new THREE.Vector2() }, M = (f, un) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u; uniform vec2 fo;' + (f.includes('dep(') ? f.replace(/((?:uniform[^;]*;\s*)+)/, '$1 float dep(vec2 q){ return texture2D(tD,q+.25/vec2(textureSize(tD,0))).r; } ') : f), uniforms: { fo: FO, ...un }, depthTest: false, depthWrite: false });
    const D = { tD: { value: this.a.depthTexture }, iP: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() } };
    // depth-only shading: creases, metre-scale occlusion, light bounced off neighbours, and short contact shadows toward the sun
    this.mAO = M(`uniform sampler2D tD,t; uniform mat4 iP,P; uniform vec2 px; uniform vec3 sv; uniform float ck; vec3 vp(vec2 q){ vec4 c=iP*vec4(vec3(q,dep(q))*2.-1.,1.); return c.xyz/c.w; }
      void main(){ vec3 p=vp(u); float Z=-p.z; if(Z>160.){ gl_FragColor=vec4(0.,0.,0.,1.); return; } vec3 a=vp(u+vec2(px.x,0.))-p,b=p-vp(u-vec2(px.x,0.)),c=vp(u+vec2(0.,px.y))-p,d=p-vp(u-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)); p+=n*(.004+Z*.0011);
      float t0=fract(52.9829*fract(dot(gl_FragCoord.xy+fo,vec2(.06711,.00584)))); vec2 asp=vec2(px.x/px.y,1.); float ao=1.; vec3 B=vec3(0.);
      for(int g=0;g<2;g++){ float R=g==0?.75:4.2, s=min(R*P[1][1]*.5/Z,g==0?.2:.34), o=0.; vec3 bb=vec3(0.); for(int i=0;i<10;i++){ float k=(float(i)+t0)/10., A=(t0+float(i)*.381966+float(g)*.5)*6.28318; vec2 q=u+vec2(cos(A),sin(A))*asp*s*sqrt(k); if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) continue; vec3 v=vp(q)-p; float l=length(v),w=max(dot(v,n)/max(l,1e-3)-.06,0.)*max(0.,1.-l*l/(R*R*1.6)); o+=w; bb+=min(textureLod(t,q,0.).rgb,vec3(6.))*w; } o/=10.; ao*=clamp(1.-o*(g==0?2.9:2.5),0.,1.); B+=bb*(g==0?.10:.20); }
      float cs=0.; if(ck>.01&&dot(n,sv)>.05&&Z<45.){ float L=.12+Z*.022; for(int i=0;i<10;i++){ float k=(float(i)+t0)/10.; vec3 m=p+sv*L*k*k*2.2+n*.006; vec4 c2=P*vec4(m,1.); vec2 q=c2.xy/c2.w*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) break; float dz=vp(q).z-m.z; if(dz>.012+Z*.0015&&dz<.32+Z*.01){ cs=1.-k*.6; break; } } cs*=ck*smoothstep(45.,30.,Z); }
      ao*=1.-cs*.55; float fz=smoothstep(80.,160.,Z); gl_FragColor=vec4(B*(1.-fz),mix(ao,1.,fz)); }`, { ...D, t: { value: this.a.texture }, sv: { value: new THREE.Vector3() }, ck: { value: 1 } });
    this.mBl = M(`uniform sampler2D t,tD; uniform vec2 d; uniform mat4 iP; float z(vec2 q){ vec4 c=iP*vec4(0.,0.,dep(q)*2.-1.,1.); return c.z/c.w; } void main(){ vec4 s=vec4(0.); float w=0.,Z=z(u); for(int i=-3;i<=3;i++){ vec2 q=u+d*float(i); float k=1./(1.+abs(z(q)-Z)*9./(1.+.06*-Z)); s+=texture2D(t,q)*k; w+=k; } gl_FragColor=s/w; }`, { t: { value: null }, tD: D.tD, iP: D.iP, d: { value: new THREE.Vector2() } });
    this.mBr = M(`uniform sampler2D t; uniform vec2 d; void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec3 c=min(texture2D(t,u+d*vec2(i<2?-1.:1.,(i&1)==0?-1.:1.)).rgb,vec3(14.)); s+=max(c-1.05,0.)*.25; } gl_FragColor=vec4(s,1.); }`, { t: { value: this.a.texture }, d: { value: new THREE.Vector2() } });
    this.mG = M(`uniform sampler2D t; uniform vec2 d; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-8;i<=8;i++){ float k=exp(-float(i*i)/26.); s+=texture2D(t,u+d*float(i)).rgb*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.mF = M(`uniform sampler2D t,b,ao,tShaft,tR,tL; uniform float rk,akey,ale,amax; uniform float ex,fade,sat,sharp,shk,con,up,look; uniform vec3 tint; vec3 rrt(vec3 v){ return (v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081); }
      void main(){ vec2 e=1./vec2(textureSize(t,0)); vec3 m=texture2D(t,u).rgb; vec3 n1=texture2D(t,u+vec2(0.,e.y)).rgb,n2=texture2D(t,u-vec2(0.,e.y)).rgb,n3=texture2D(t,u+vec2(e.x,0.)).rgb,n4=texture2D(t,u-vec2(e.x,0.)).rgb;
      if(up>.5){ vec2 ts=vec2(textureSize(t,0)),sp=u*ts,p1=floor(sp-.5)+.5,f=sp-p1; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,q0=(p1-1.)/ts,q3=(p1+2.)/ts,q12=(p1+w2/w12)/ts; vec4 S=vec4(0.); vec3 v;
        #define TAP(P,W) v=texture2D(t,P).rgb; S+=vec4(v/(1.+v),1.)*(W);
        TAP(vec2(q12.x,q0.y),w12.x*w0.y) TAP(vec2(q0.x,q12.y),w0.x*w12.y) TAP(q12,w12.x*w12.y) TAP(vec2(q3.x,q12.y),w3.x*w12.y) TAP(vec2(q12.x,q3.y),w12.x*w3.y)
        v=clamp(S.rgb/S.a,0.,.996); m=v/(1.-v); }
      vec3 k1=m/(1.+m),a1=n1/(1.+n1),a2=n2/(1.+n2),a3=n3/(1.+n3),a4=n4/(1.+n4); vec3 lo=min(k1,min(min(a1,a2),min(a3,a4))),hi=max(k1,max(max(a1,a2),max(a3,a4))); vec3 wt=sqrt(clamp(min(lo,1.-hi)/max(hi,1e-4),0.,1.))*-min(sharp,.16); vec3 sh=clamp((k1+(a1+a2+a3+a4)*wt)/(1.+4.*wt),lo*.985,hi*1.01); vec3 c=min(sh/(1.-min(sh,vec3(.996))),vec3(60.)); vec4 gi=texture2D(ao,u); float eye=ex*min(pow(akey/max(texture2D(tL,vec2(.5)).r,.004),ale),amax); { float lm=dot(c,vec3(.3,.59,.11))*eye; vec3 ch=c/max(max(c.r,max(c.g,c.b)),1e-3); vec3 am=vec3(mix(1.,gi.a,mix(1.,.5,smoothstep(.35,1.6,lm)))); am=max(am,am*am*(1.-ch*.35)+am*ch*.35); c=c*am+gi.rgb*ch*.55*gi.a; } if(rk>.5){ vec4 R=vec4(0.); float W=0.; for(int i=-3;i<=3;i++){ float k=1.-abs(float(i))*.2; vec4 q=texture2D(tR,u+vec2(float(i&1)*e.x*1.5,float(i)*e.y*2.6)); R+=vec4(q.rgb*q.a,q.a)*k; W+=k; } c=c*(1.-R.a/W)+R.rgb/W; } c+=texture2D(b,u).rgb*.3+texture2D(tShaft,u).rgb*shk; c*=eye*tint; c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=rrt(c); c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,sat); vec2 q=u-.5; c*=1.-dot(q,q)*.3; c=pow(max(c,vec3(0.)),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),con); if(look>.5){ float g=dot(c,vec3(.3,.59,.11)); if(look<1.5){ c=max(mix(vec3(g),c,1.26),0.)*vec3(1.05,1.,.93); c=mix(c,c*c*(3.-2.*c),.3); } else if(look<2.5) c=mix(vec3(g),c,.6)*vec3(.88,.99,1.1)*.95+.025; else if(look<3.5) c=min(mix(vec3(g),c,.55)*vec3(1.06,.97,.78)+vec3(.06,.04,.015),vec3(.97,.94,.85)); else c=vec3(g*g*(3.-2.*g)*1.03); } c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/200.; gl_FragColor=vec4(c*fade,1.); }`,
      { t: { value: this.a.texture }, b: { value: this.b1.texture }, ao: { value: clear }, ex: { value: 1 }, fade: { value: 1 }, sat: { value: 1.06 }, sharp: { value: .1 }, up: { value: 0 }, look: { value: 0 }, con: { value: .16 }, tR: { value: black }, rk: { value: 0 }, tShaft: { value: black }, tL: { value: white }, akey: { value: .5 }, amax: { value: 4 }, ale: { value: .4 }, shk: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) } });
    this.s1 = new THREE.WebGLRenderTarget(4, 4, o); this.mS = M(`uniform sampler2D t,tD; uniform vec2 sp; uniform vec3 col; void main(){ vec2 d=(sp-u)/28.; float j=fract(52.9829*fract(dot(gl_FragCoord.xy+fo,vec2(.06711,.00584)))); vec2 q=u+d*j; float s=0.,w=1.; for(int i=0;i<28;i++){ if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.) s+=step(.99999,dep(q))*w; w*=.955; q+=d; } float f=length((sp-u)*vec2(1.7,1.)); gl_FragColor=vec4(col*s/28.*exp(-f*1.7),1.); }`, { t: { value: this.a.texture }, tD: D.tD, sp: { value: new THREE.Vector2() }, col: { value: new THREE.Color() } }); this.shaft = 0;
    this.rf = new THREE.WebGLRenderTarget(4, 4, o); this.mR = M(`uniform sampler2D t,tD,nz; uniform mat4 iP,P,CW,V; uniform vec3 cp; uniform vec4 wx; uniform vec2 px; uniform float tm,sea,inr,ngt; uniform sampler2D lampM,lampD; vec3 vp(vec2 q){ vec4 c=iP*vec4(vec3(q,dep(q))*2.-1.,1.); return c.xyz/c.w; }
      void main(){ gl_FragColor=vec4(0.); if(dep(u)>.99999) return; vec3 p=vp(u); vec3 a=vp(u+vec2(px.x,0.))-p,b=p-vp(u-vec2(px.x,0.)),c=vp(u+vec2(0.,px.y))-p,d=p-vp(u-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)); float up=dot(n,V[1].xyz); up=(CW*vec4(n,0.)).y; if(up<.93) return;
      vec3 w=(CW*vec4(p,1.)).xyz; float fl=wx.z>.03?1.-smoothstep(.015,.04,abs(w.y-wx.z)):0., sw=1.-smoothstep(.05,.12,abs(w.y-sea)), low=1.-smoothstep(.05,.09,abs(w.y)); float pud=low*smoothstep(.69-.3*wx.x,.76-.27*wx.x,texture2D(nz,w.xz*.031+.17).g*.8+texture2D(nz,w.xz*.17).r*.2);
      float in1=w.y<-20.&&inr>.5?.5:0., k=max(max(fl,sw),max(pud,max(wx.x*.62,in1))); if(k<.02||w.y>(in1>.1||max(fl,sw)>.1?3.:.5)) return; float am=mix(mix(.035,.012,pud),.05,max(fl,sw)); vec2 q=w.xz*.35+vec2(tm*.03,-tm*.02); vec2 g=(texture2D(nz,q).rg-.5)*am*2.; g+=(texture2D(nz,q*3.1-tm*.02).gb-.5)*am; if(max(fl,sw)<.5) g=(texture2D(nz,w.xz*1.7).rg-.5)*am*2.;
      float j=fract(52.9829*fract(dot(gl_FragCoord.xy+fo,vec2(.06711,.00584)))), j2=fract(j*7.31+.37), j3=fract(j*13.7+.11); vec3 e=normalize(w-cp); { vec2 vh=normalize(e.xz+1e-5); float rg=(max(fl,sw)>.5?.012:mix(.06,.006,pud))*(fo.x>0.?1.:0.); g+=vh*(j2-.5)*rg*2.+vec2(-vh.y,vh.x)*(j3-.5)*rg*.45; } vec3 N=normalize(vec3(g.x,1.,g.y)), r=reflect(e,N); r.y=abs(r.y); float F=.03+.97*pow(1.-max(dot(-e,N),0.),4.5); vec3 rv=(V*vec4(r,0.)).xyz; float s=.12+j*.12, ps=0.; vec2 hit=vec2(-1.);
      for(int i=0;i<26;i++){ vec3 m=p+rv*s; if(m.z>-.1) break; vec4 z=P*vec4(m,1.); vec2 y=z.xy/z.w*.5+.5; if(y.x<0.||y.y<0.||y.x>1.||y.y>1.) break; float D=vp(y).z-m.z; if(D>0.&&D<.3+s*.22){ float lo=ps,hi=s; for(int k2=0;k2<5;k2++){ float md=(lo+hi)*.5; vec3 mm=p+rv*md; vec4 zz=P*vec4(mm,1.); vec2 yy=zz.xy/zz.w*.5+.5; if(vp(yy).z>mm.z) hi=md; else lo=md; y=yy; } hit=y; break; } ps=s; s*=1.235; }
      vec3 col=vec3(0.); float al=0.; if(hit.x>=0.){ vec2 ed=smoothstep(vec2(0.),vec2(.08),hit)*smoothstep(vec2(0.),vec2(.08),1.-hit); col=min(texture2D(t,hit).rgb,vec3(9.)); al=ed.x*ed.y; }
      if(al<.98&&ngt>.05&&in1<.1){ /* street lamps past the edge of the picture: each a point of light, drawn out into a streak by the roughness of the wet road */ float rg2=max(fl,sw)>.5?.05:mix(.075,.02,pud); vec2 vh=normalize(e.xz+1e-5); vec3 L=vec3(0.); for(int i=-3;i<=3;i++){ float o=float(i)/3.; vec3 r2=reflect(e,normalize(vec3(g.x+vh.x*o*rg2,1.,g.y+vh.y*o*rg2))); float tt=(7.2-w.y)/max(abs(r2.y),.015); if(tt>240.) continue; vec2 lq=(w.xz+r2.xz*tt-vec2(${LM[0]}.,${LM[1]}.))/vec2(${LM[2] - LM[0]}.,${LM[3] - LM[1]}.); float dt=texture2D(lampD,lq).r; if(dt<.004) continue; vec3 lm=texture2D(lampM,lq).rgb; L+=lm/max(max(lm.r,max(lm.g,lm.b)),.05)*dt*(1.-abs(o)*.75)*smoothstep(240.,60.,tt); } float core=min(1.,max(L.r,max(L.g,L.b))*1.3)*ngt; col=mix(L*4.2,col,al); al=max(al,core); }
      gl_FragColor=vec4(col,clamp(k*F*1.15,0.,.95)*al); }`, { t: { value: this.a.texture }, tD: D.tD, iP: D.iP, P: D.P, px: D.px, CW: { value: new THREE.Matrix4() }, V: { value: new THREE.Matrix4() }, cp: { value: new THREE.Vector3() }, wx: U.uWx, nz: U.uNoise, tm: U.uTime, sea: { value: -1.75 }, inr: U.uIn, ngt: U.uNight, lampM: U.uLamp, lampD: U.uLampD }); this.rOn = true;
    // the eye adjusts: log-average brightness, eased over time in a one-pixel target
    this.lu = new THREE.WebGLRenderTarget(1, 1, o); this.mL = M(`uniform sampler2D t,tD; uniform float k; void main(){ float s=0.,w=0.; for(int i=0;i<12;i++) for(int j=0;j<12;j++){ vec2 q=(vec2(float(i),float(j))+.5)/12.; float c=exp(-dot(q-.5,q-.5)*3.); if(dep(q)>.99999) c*=.3; float y=dot(texture2D(t,q).rgb,vec3(.3,.59,.11)); if(!(y>.003)) y=.003; s+=log(min(y,8.))*c; w+=c; } gl_FragColor=vec4(vec3(exp(s/w)),k); }`, { t: { value: this.a.texture }, tD: D.tD, k: { value: 1 } }); this.mL.transparent = true; this.mF.uniforms.tL.value = this.lu.texture; this.snap = 2; this.tk = 0;
    // temporal accumulation of the finished picture: the view is nudged by a fraction of a pixel each frame, last frame's result is found again through depth and the camera's
    // movement, and kept only as far as it agrees with what is around the pixel now. Steadies thin wires, railings, and the noise in reflections and shading.
    const hf = { type: THREE.HalfFloatType, depthBuffer: false }; this.tc = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false }); this.hs = [new THREE.WebGLRenderTarget(2, 2, hf), new THREE.WebGLRenderTarget(2, 2, hf)]; this.hk = 0; this.pVP = new THREE.Matrix4(); this.cVP = new THREE.Matrix4(); this.pPos = new THREE.Vector3(1e9, 0, 0); this.fr = 0; this.taa = false;
    this.mT = M(`uniform sampler2D t,h,tD; uniform mat4 RM; uniform float k; uniform vec2 px;
      void main(){ vec3 c=texture2D(t,u).rgb; if(k>=1.){ gl_FragColor=vec4(c,1.); return; } vec3 mn=c,mx=c,av=c; float d=texture2D(tD,u).r; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ if(i==0&&j==0) continue; vec2 o=vec2(float(i),float(j)); vec3 s=texture2D(t,u+o*px).rgb; mn=min(mn,s); mx=max(mx,s); av+=s; if(i*j==0) d=min(d,texture2D(tD,u+o*px).r); }
      av/=9.; mn=mix(mn,av,.12); mx=mix(mx,av,.12); vec4 q=RM*vec4(vec3(u,d)*2.-1.,1.); vec2 pu=q.xy/q.w*.5+.5; if(q.w<=0.||pu.x<0.||pu.y<0.||pu.x>1.||pu.y>1.){ gl_FragColor=vec4(c,1.); return; }
      vec3 hc=texture2D(h,pu).rgb, hl=clamp(hc,mn,mx); float df=length(hc-hl), mv=length((pu-u)/px); float w=clamp(.085+df*1.6+min(mv,8.)*.012,0.,.6); gl_FragColor=vec4(mix(hl,c,w),1.); }`, { t: { value: this.tc.texture }, h: { value: null }, tD: D.tD, RM: { value: new THREE.Matrix4() }, k: { value: 1 }, px: D.px });
    this.mO = M(`uniform sampler2D t; uniform vec2 px; uniform float sh; void main(){ vec3 c=texture2D(t,u).rgb; vec3 a=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.25; gl_FragColor=vec4(clamp(c+(c-a)*sh,min(c,a)-.05,max(c,a)+.05),1.); }`, { t: { value: null }, px: D.px, sh: { value: .55 } });
    this.D = D; this.aoOn = true;
  }
  msaa(n) { if (this.a.samples !== n) { this.a.dispose(); this.a.samples = n; } }
  size(w, h) { this.a.setSize(w, h); this.w = w; this.h = h; const q = this.fine ? 1 : 2; const f = n => [Math.max(2, w / n | 0), Math.max(2, h / n | 0)]; this.ao.setSize(...f(q)); this.ao2.setSize(...f(q)); this.s1.setSize(...f(4)); this.rf.setSize(...f(2)); this.b1.setSize(...f(5)); this.b2.setSize(...f(5)); }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.s, this.cam); }
  render(scene, cam) {
    const r = this.r, taa = this.taa && this.rOn && !(this.hold && !this.taaTest), P = cam.projectionMatrix.elements, e8 = P[8], e9 = P[9]; this.cVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (taa) { const n = ++this.fr % 8 + 1, hal = (i, b) => { let f = 1, v = 0; while (i > 0) { f /= b; v += f * (i % b); i = Math.floor(i / b); } return v; }, jx = hal(n, 2) - .5, jy = hal(n, 3) - .5; P[8] += jx * 2 / this.w; P[9] += jy * 2 / this.h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); this.FO.value.set(n * 47, n * 17); } else this.FO.value.set(0, 0);
    r.setRenderTarget(this.a); r.render(scene, cam); const A = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; if (taa) { P[8] = e8; P[9] = e9; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
    this.D.iP.value.copy(cam.projectionMatrixInverse); this.D.P.value.copy(cam.projectionMatrix); this.D.px.value.set(1 / this.w, 1 / this.h); this.mF.uniforms.rk.value = this.rOn ? 1 : 0; if (this.rOn) { const m = this.mR.uniforms; m.CW.value.copy(cam.matrixWorld); m.V.value.copy(cam.matrixWorldInverse); m.cp.value.copy(cam.position); this.pass(this.mR, this.rf); this.mF.uniforms.tR.value = this.rf.texture; }
    { const n = performance.now(), dt = Math.min(.1, (n - this.tk) / 1000); this.tk = n; this.mL.uniforms.k.value = this.snap > 0 || this.hold ? 1 : 1 - Math.exp(-dt * 1.6); this.snap--; const ac = r.autoClear; r.autoClear = false; this.pass(this.mL, this.lu); r.autoClear = ac; }
    if (this.aoOn) { this.mAO.uniforms.sv.value.copy(U.uSun.value).transformDirection(cam.matrixWorldInverse); this.mAO.uniforms.ck.value = U.uIn.value > .5 ? 0 : (1 - U.uWx.value.x) * (1 - .6 * U.uNight.value); this.D.iP.value.copy(cam.projectionMatrixInverse); this.D.P.value.copy(cam.projectionMatrix); this.D.px.value.set(1 / this.w, 1 / this.h); this.pass(this.mAO, this.ao); const u = this.mBl.uniforms; u.t.value = this.ao.texture; u.d.value.set(2 / this.w, 0); this.pass(this.mBl, this.ao2); u.t.value = this.ao2.texture; u.d.value.set(0, 2 / this.h); this.pass(this.mBl, this.ao); }
    this.mF.uniforms.ao.value = this.aoOn ? this.ao.texture : clear; this.mBr.uniforms.d.value.set(1.5 / this.w, 1.5 / this.h); this.pass(this.mBr, this.b1); const g = this.mG.uniforms; g.t.value = this.b1.texture; g.d.value.set(7 / this.w, 0); this.pass(this.mG, this.b2); g.t.value = this.b2.texture; g.d.value.set(0, 7 / this.h); this.pass(this.mG, this.b1); { const v = U.uSun.value.clone().transformDirection(cam.matrixWorldInverse), F = this.mF.uniforms; let k = 0; if (this.shaft > 0 && v.z < -.12) { const c = v.clone().multiplyScalar(100).applyMatrix4(cam.projectionMatrix), e = Math.max(Math.abs(c.x), Math.abs(c.y)); k = this.shaft * Math.max(0, 1 - Math.max(0, e - .7) / .9); if (k > .01) { const m = this.mS.uniforms; m.sp.value.set(c.x * .5 + .5, c.y * .5 + .5); m.col.value.copy(U.uFogS.value); this.pass(this.mS, this.s1); F.tShaft.value = this.s1.texture; } } F.shk.value = k; }
    if (taa) { if (this.tc.width !== this.w || this.tc.height !== this.h) { this.tc.setSize(this.w, this.h); this.hs[0].setSize(this.w, this.h); this.hs[1].setSize(this.w, this.h); this.cut = 2; } const jump = cam.position.distanceToSquared(this.pPos) > 9 || this.wasIn !== U.uIn.value || this.snap > -2 || this.cut-- > 0;
      this.pass(this.mF, this.tc); const m = this.mT.uniforms, to = this.hs[this.hk ^= 1]; m.h.value = this.hs[this.hk ^ 1].texture; m.k.value = jump ? 1 : 0; m.RM.value.copy(this.cVP).invert().premultiply(this.pVP); this.D.px.value.set(1 / this.w, 1 / this.h); this.pass(this.mT, to); this.mO.uniforms.t.value = to.texture; this.pass(this.mO, null); this.pVP.copy(this.cVP); this.pPos.copy(cam.position); this.wasIn = U.uIn.value; }
    else { if (this.tc.width > 2) { this.tc.setSize(2, 2); this.hs[0].setSize(2, 2); this.hs[1].setSize(2, 2); } this.pass(this.mF, null); } r.shadowMap.autoUpdate = A;
  }
}
