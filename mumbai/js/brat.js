// The rich man's son. Now and then a supercar comes through at three or four times the speed of the traffic and does not stop for anybody.
// A person in the road is killed, sometimes the player. People gather and film, somebody rings for help, the ambulance and the police come, and he is on the phone to his father.
import { THREE, Geo, std } from './core.js';
import * as M from './map.js';
import * as W from './world.js';
import * as S from './sim.js';
import * as Ph from './physics.js';
import { board, face, signMat } from './paint.js';
import { LOOKS } from './humans.js';
import * as Fx from './fx.js';
const hy = Math.hypot, { clamp, lerp } = M, rn = (a, b) => a + Math.random() * (b - a), pk = a => a[Math.random() * a.length | 0], L = n => LOOKS.findIndex(l => l.n === n), TOP = 50; // metres a second: 180 km/h, where taxis do 30 to 45
let X, car, wheels, pool, sheet, beacon, brat, A = [], next = 75, E = null, n = 0, amb = null; const v3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1);

// ---- the car: a low wedge of my own drawing, no maker's
function shell(sec, N, col, mat, lo = 0, hi = Math.PI) { // sections: [z, half width, bottom, shoulder, top, squareness]; a smooth skin over them
  const P = [], I = [], c = new THREE.Color(col), n = sec.length; for (const [z, w, b, s, t, q] of sec) for (let i = 0; i <= N; i++) { const a = lo + (hi - lo) * i / N, C = Math.cos(a), Z = Math.sin(a), x = w * Math.sign(C) * Math.abs(C) ** q, up = Math.abs(Z) ** 1.5; P.push(x, i === 0 || i === N ? b : s + (t - s) * up, z); }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return tint(g, col, mat);
}
function tint(g, col, mat) { const k = g.attributes.position.count, c = new THREE.Color(col).convertLinearToSRGB(), C = new Uint8Array(k * 4), A2 = new Uint8Array(k * 4); for (let i = 0; i < k; i++) { C.set([c.r * 255, c.g * 255, c.b * 255, 0], i * 4); A2.set(mat.map(v => v * 255), i * 4); } g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(A2, 4, true)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(k * 2), 2)); return g; }
const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// the painted body: [z, half width, sill, shoulder, middle of the bonnet or tail], drawn out smoothly, with arches cut where the wheels are
function skin(sec, col, mat) {
  const zs = [], Z0 = sec[0][0], Z1 = sec[sec.length - 1][0], rows = 74, at = z => { let j = 0; while (j < sec.length - 2 && sec[j + 1][0] < z) j++; const a = sec[Math.max(0, j - 1)], b = sec[j], c = sec[j + 1], d = sec[Math.min(sec.length - 1, j + 2)], t = clamp((z - b[0]) / (c[0] - b[0]), 0, 1); return [1, 2, 3, 4].map(k => cat(a[k], b[k], c[k], d[k], t)); };
  for (let i = 0; i <= rows; i++) zs.push(lerp(Z0, Z1, i / rows)); const P = [], I = [], NS = 7, NT = 18, n = 2 * NS + NT + 1;
  for (const z of zs) { const [w, b, s, t] = at(z); let lo = b, fl = 0; for (const k of [-1.42, 1.42]) { const d = Math.abs(z - k); if (d < .43) lo = Math.max(lo, .335 + Math.sqrt(.43 * .43 - d * d) * .97); fl = Math.max(fl, Math.exp(-((d / .55) ** 4))); } const W2 = w * (1 + fl * .025), row = [];
    for (let i = 0; i < NS; i++) { const u = i / NS, y = lerp(Math.min(lo, s - .03), s, u), k = clamp((y - b) / (s - b), 0, 1); row.push([W2 * (1 - .085 * (1 - k) ** 2 - .035 * k ** 5 - .02 * Math.sin(k * Math.PI)), y]); }
    for (let i = 0; i <= NT; i++) { const a = Math.PI * i / NT, C = Math.cos(a), S2 = Math.sin(a); row.push([W2 * .965 * Math.sign(C) * Math.abs(C) ** .62, s + (t - s) * S2 ** 1.25 + Math.sin(a) ** .5 * .012]); }
    for (let i = NS - 1; i >= 0; i--) row.push([-row[i][0], row[i][1]]); for (const [x, y] of row) P.push(x, y, z); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + n; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return tint(g, col, mat);
}
function buildCar() {
  const G = new THREE.Group(), add = (g, m = body) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); return o; }, body = std({ side: THREE.DoubleSide }, { key: 'brat' }), LIME = '#9fd800';
  const PAINT = [.1, .3, 0, 0]; add(skin([[-2.3, .8, .5, .74, .76], [-2.24, .93, .4, .8, .83], [-2.0, .99, .25, .85, .89], [-1.42, 1.0, .16, .84, .92], [-.8, .965, .14, .77, .92], [-.2, .925, .14, .71, .88], [.4, .915, .14, .69, .85], [.95, .94, .13, .69, .79], [1.42, .965, .12, .67, .71], [1.85, .94, .12, .55, .58], [2.12, .84, .14, .43, .46], [2.26, .66, .2, .34, .37], [2.31, .5, .27, .31, .33]], LIME, PAINT));
  add(shell([[1.2, .46, .7, .76, .775, .75], [.9, .6, .72, .84, .89, .62], [.45, .665, .76, .95, 1.055, .52], [0, .675, .78, 1.0, 1.13, .48], [-.4, .665, .8, 1.0, 1.145, .48], [-.8, .62, .82, .98, 1.11, .5], [-1.2, .54, .84, .95, 1.03, .55], [-1.65, .42, .86, .91, .94, .65]], 28, '#0a0d10', [.03, .55, 0, 0]));
  const g = new Geo(); g.T(); const B = '#101214';
  g.col(B).mat(.45, .2).box(0, .08, 0, 1.76, .08, 4.1, ''); g.box(0, .1, 2.1, 1.5, .035, .5, ''); // floor and splitter
  for (const s of [-1, 1]) { g.col(B).mat(.4, .2); g.quad([s * .945, .3, s > 0 ? -.35 : -.95], [s * .945, .3, s > 0 ? -.95 : -.35], [s * .99, .66, s > 0 ? -1.0 : -.42], [s * .925, .66, s > 0 ? -.42 : -1.0]); g.box(s * .93, .12, 0, .08, .1, 2.0, ''); g.box(s * .62, .86, -2.0, .05, .24, .24, ''); g.box(s * .5, .17, 2.2, .42, .13, .1, ''); g.box(s * .66, .14, 1.42, .3, .5, .8, ''); g.box(s * .66, .14, -1.42, .3, .5, .8, '');
    g.col('#fdfbf0').mat(.2, 0, 0, 1); g.rod([s * .84, .5, 2.0], [s * .56, .4, 2.24], .018, 6); g.rod([s * .84, .5, 2.0], [s * .8, .56, 1.8], .014, 6); g.col(LIME).mat(.1, .3); g.rod([s * .72, .86, .78], [s * .98, .93, .74], .02, 6); for (let i = 0; i < 2; i++) g.lathe(s * 1.02, .73, [[0, .89], [.07, .9], [.075, .95], [.04, .99], [0, .995]], 10); g.col('#ff2a1c').mat(.3, 0, 0, .9); g.rod([s * .1, .745, -2.3], [s * .78, .735, -2.27], .017, 6); g.col('#8a8d90').mat(.2, 1).rod([s * .2, .4, -2.34], [s * .2, .4, -2.1], .062, 10); g.col('#08090a').mat(.9).rod([s * .2, .4, -2.345], [s * .2, .4, -2.3], .045, 10); }
  g.col(B).mat(.35, .3).box(0, 1.1, -2.1, 1.84, .03, .32, ''); for (const s of [-1, 1]) g.box(s * .91, 1.0, -2.1, .025, .2, .36, ''); g.col(B).mat(.5).box(0, .2, -2.22, 1.5, .24, .14, ''); g.box(0, .93, -1.72, .62, .02, .36, ''); g.box(0, .2, 0, 1.7, .4, 3.6, '');
  add(g.build(), W.mats.solid); board('bratpl', 256, 64, (c, w, h) => { c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#14161a'; c.font = '700 44px "Josefin Sans", sans-serif'; c.fillText('PAPA  KA  1', w / 2, h / 2 + 3); });
  const s = new Geo(); face(s, 'bratpl', 0, .46, -2.29, Math.PI, .52, .13, .3); add(s.build(), signMat()).castShadow = false;
  const w = new Geo(); w.T(); const ring = (r0, x0, r1, x1, k = 26) => { for (let i = 0; i < k; i++) { const a = i / k * 6.2832, b = (i + 1) / k * 6.2832, p = (r, x, t) => [x, Math.sin(t) * r, Math.cos(t) * r]; w.quad(p(r0, x0, a), p(r0, x0, b), p(r1, x1, b), p(r1, x1, a)); w.quad(p(r1, x1, a), p(r1, x1, b), p(r0, x0, b), p(r0, x0, a)); } };
  w.col('#121315').mat(.85); ring(.345, -.14, .345, .14); ring(.345, .14, .255, .15); ring(.345, -.14, .255, -.15); w.col('#b9bcc0').mat(.25, 1); for (let i = 0; i < 10; i++) { const a = i * .6283; w.rod([.1, 0, 0], [.13, Math.sin(a) * .25, Math.cos(a) * .25], .02, 5); w.rod([-.1, 0, 0], [-.13, Math.sin(a) * .25, Math.cos(a) * .25], .02, 5); } w.col('#e2571c').mat(.5); ring(.17, 0, .02, 0);
  wheels = new THREE.InstancedMesh(w.build(), W.mats.solid, 4); wheels.castShadow = true; wheels.frustumCulled = false; G.add(wheels); G.visible = false; W.scene.add(G); car = { o: G, x: 0, z: 0, y: 0, yaw: 0, v: 0, roll: 0, pit: 0, st: 0 };
}
function buildProps() {
  // the stain: an uneven dark pool that spreads
  const N = 56, p = [0, 0, 0], ix = []; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, r = 1 + .09 * Math.sin(a * 2 + 1) + .07 * Math.sin(a * 3 + 2) + .035 * Math.sin(a * 7); p.push(Math.sin(a) * r, 0, Math.cos(a) * r * .74); ix.push(0, i + 1, (i + 1) % N + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.map((_, i) => i % 3 === 1 ? 1 : 0)), 3)); pool = new THREE.Mesh(tint(g, '#2c0303', [.4, 0, 0, 0]), std({ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }, { key: 'brat' })); pool.visible = false; pool.receiveShadow = true; pool.renderOrder = 2; W.scene.add(pool);
  sheet = new THREE.Mesh(shell([[1.02, .1, 0, .05, .07, .6], [.95, .22, 0, .12, .2, .6], [.7, .27, 0, .1, .2, .6], [.2, .3, 0, .12, .22, .6], [-.3, .32, 0, .14, .26, .6], [-.7, .3, 0, .12, .24, .6], [-.95, .2, 0, .14, .25, .6], [-1.08, .08, 0, .05, .08, .6]], 16, '#e9e7e0', [.85, 0, 0, 0]), std({ side: THREE.DoubleSide }, { key: 'brat' })); sheet.castShadow = sheet.receiveShadow = true; sheet.visible = false; W.scene.add(sheet);
  board('ambl', 512, 96, (c, w, h) => { c.fillStyle = '#c81e1e'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = '800 50px "Mukta", sans-serif'; c.fillText('रुग्णवाहिका  AMBULANCE', w / 2, h / 2 + 4); });
  beacon = new THREE.Group(); const b = new Geo(); b.T(); b.col('#ff2a1c').mat(.3, 0, 0, 1).box(-.32, 0, 0, .36, .14, .2, ''); const b2 = new Geo(); b2.T(); b2.col('#2a6cff').mat(.3, 0, 0, 1).box(.32, 0, 0, .36, .14, .2, ''); beacon.add(new THREE.Mesh(b.build(), W.mats.solid), new THREE.Mesh(b2.build(), W.mats.solid)); beacon.visible = false; W.scene.add(beacon);
}
export function init(x) {
  X = x; buildCar(); buildProps(); const c = (look, cols) => { const p = X.cast(L(look), cols); if (p) { p.vis = 0; p.keep = 1; } return p; };
  brat = c('polo', ['#ffffff', '#f4f2ea', '#e9e7e0', '#ffffff']); A = { hit: c('shirt'), crowd: ['tee', 'long', 'half', 'saree', 'office', 'uncle', 'kurti', 'worker', 'salwar'].map(q => c(q)).filter(Boolean), cop: [c('cop'), c('cop')], med: [c('half', ['#ffffff', '#f4f4f0', '#dfe4e6', '#ffffff']), c('office', ['#ffffff', '#f4f4f0', '#2a2f38', '#ffffff'])] };
}
// ---- the run: a line along the roads, straight on at junctions, with the place it happens at distance 0
function line(px, pz, want, back, ahead) {
  const i = {}; M.road(px, pz, i); const e0 = i.e; if (!e0 || !e0.len || e0.metro && 0) return null; let s0 = 0, bd = 1e9; for (let s = 0; s <= e0.len; s += 2) { const p = M.at(e0, s), d = hy(p[0] - px, p[1] - pz); if (d < bd) { bd = d; s0 = s; } } if (bd > e0.hw + 9) return null;
  const go = (dir, len) => { const out = []; let e = e0, s = s0, d = dir, left = len; for (let k = 0; k < 400 && left > 0; k++) { s += d * 3; if (s < 0 || s > e.len) { const n = d > 0 ? e.b : e.a, p = M.at(e, d > 0 ? e.len : 0), ux = p[2] * d, uz = p[3] * d; if (n.ring || n.edge) break; let b = null, bc = .72; for (const f of n.e) { if (f === e) continue; const q = f.a === n ? 1 : -1, r = M.at(f, q > 0 ? Math.min(12, f.len) : Math.max(0, f.len - 12)), c = (r[2] * ux + r[3] * uz) * q; if (c > bc) { bc = c; b = [f, q]; } } if (!b) break; e = b[0]; d = b[1]; s = d > 0 ? 0 : e.len; } const p = M.at(e, s); out.push([p[0], p[1], p[2] * d, p[3] * d, e.hw]); left -= 3; } return [out, len - Math.max(0, left)]; };
  let best = null; for (const dir of [1, -1]) { const [b, lb] = go(-dir, back), [a, la] = go(dir, ahead); if (lb < 105 || la < 42) continue; const q = lb + la; if (!best || q > best.q) { const p = M.at(e0, s0); best = { q, pts: [...b.reverse().map(r => [r[0], r[1], -r[2], -r[3], r[4]]), [p[0], p[1], p[2] * dir, p[3] * dir, e0.hw], ...a], n: b.length }; } } return best;
}
const on = (R, u) => { const k = clamp(R.n + u / 3, 0, R.pts.length - 1.001), i = k | 0, f = k - i, a = R.pts[i], b = R.pts[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), a[2], a[3], a[4]]; };
/** who: 'you', 'them' or nothing for either. True when it could be set up here. */
export function start(who) {
  const pl = X.pl; if (E || lent || X.racing || !car || !brat || !A.hit) return false; const you = who === 'you' || !who && Math.random() < .3 && !pl.car && M.road(pl.x, pl.z) < 2.6 && pl.y < 1; let R = null, sp = null;
  if (you) { R = line(pl.x, pl.z, 0, 200, 80); if (!R) return false; }
  else { const fx = Math.sin(X.api.yaw()), fz = Math.cos(X.api.yaw()); for (const d of [30, 24, 38, 18, 46]) { const x = pl.x + fx * d, z = pl.z + fz * d; if (M.road(x, z) > 9 || W.cast(pl.x, 1.7, pl.z, fx, 0, fz, d) < d - 1) continue; R = line(x, z, 0, 200, 80); if (R) break; } if (!R) return false; }
  const p0 = on(R, 0); let side = 1; if (!you) { const a = p0[0] - p0[3] * (p0[4] + 1), b = p0[1] + p0[2] * (p0[4] + 1), c = p0[0] + p0[3] * (p0[4] + 1), d = p0[1] - p0[2] * (p0[4] + 1); side = hy(a - pl.x, b - pl.z) < hy(c - pl.x, d - pl.z) ? 1 : -1; }
  E = { R, you, st: 'set', t: 0, u: -R.n * 3 + 2, side, T: 0, fly: 0, said: {}, x: p0[0], z: p0[1] }; n++;
  if (!you) { const p = A.hit, o = side * (p0[4] + 1.5), q = on(R, -9); X.dress(p, pk(['shirt', 'uncle', 'half', 'office', 'tee', 'saree', 'salwar', 'elder'].map(L))); Object.assign(p, { x: q[0] - q[3] * o, z: q[1] + q[2] * o, y: .15, act: '', sp: 0, vis: 1, corpse: 0, down: 0, rag: null, yaw: Math.atan2(q[2], q[3]) }); }
  return true;
}
const say = (who, s, t = 3.6) => X.say(who, s, t), once = (k, f) => { if (!E.said[k]) { E.said[k] = 1; f(); } };
function place() { // the car body and its wheels
  const c = car; c.o.position.set(c.x, c.y, c.z); c.o.quaternion.setFromEuler(e3.set(c.pit, c.yaw, c.rl || 0)); let k = 0; for (const z of [1.42, -1.42]) for (const s of [-1, 1]) { e3.set(c.roll, z > 0 ? c.st : 0, 0, 'YXZ'); wheels.setMatrixAt(k++, m4.compose(v3.set(s * .87, .345, z), q4.setFromEuler(e3), one)); } wheels.instanceMatrix.needsUpdate = true;
}
function drive(dt, pl) {
  const c = car, R = E.R, p = on(R, E.u), far = E.u < -4; let v = E.st === 'brake' ? Math.max(0, c.v - 25 * dt) : Math.min(TOP, c.v + 30 * dt); c.v = v; E.u += v * dt;
  // where across the road: towards the victim near the end, else through whatever gap the traffic leaves
  let want; const q = on(R, E.u), nx = -q[3], nz = q[2], T = E.you ? pl : A.hit; if (E.st === 'run' && E.u > -48) want = (T.x - q[0]) * nx + (T.z - q[1]) * nz; else { let bs = -1e9; want = 0; for (let o = -q[4] + 1.4; o <= q[4] - 1.3; o += 1.1) { let s = -Math.abs(o - (E.off || 0)) * .5 - Math.abs(o) * .1; for (const k of S.cars) { if (!k.on || k === amb) continue; const dx = k.x - q[0], dz = k.z - q[1], a = dx * q[2] + dz * q[3], b = dx * nx + dz * nz; if (a > -5 && a < 34 && Math.abs(b - o) < 1.35 + k.K.w) s -= 9 * (1 - a / 60); } if (s > bs) { bs = s; want = o; } } }
  const o0 = E.off ?? want; E.off = lerp(o0, clamp(want, -q[4] - 2.6, q[4] + 2.6), 1 - Math.exp(-(E.u > -48 && E.st === 'run' ? 7 : 4.5) * dt)); const ds = v * dt > .01 ? (E.off - o0) / (v * dt) : 0, yaw = Math.atan2(q[2], q[3]) + Math.atan(clamp(-ds, -.5, .5)) * (1) + (E.st === 'brake' ? Math.sin(E.t * 3) * .12 * Math.min(1, v / 20) : 0);
  c.x = q[0] + nx * E.off; c.z = q[1] + nz * E.off; c.y = lerp(c.y, W.ground(c.x, c.z), 1 - Math.exp(-18 * dt)); const dy = Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw)); c.yaw += dy * Math.min(1, dt * 14); c.st = clamp(dy * 2, -.4, .4); c.rl = lerp(c.rl || 0, clamp(ds * .5, -.06, .06), dt * 8); c.pit = lerp(c.pit, E.st === 'brake' && v > 1 ? .035 : -.008, dt * 8); c.roll += v * dt / .345; place();
  if (E.st === 'brake' && v > 4 && Fx.dust) for (const s of [-1, 1]) { const a = c.yaw, x = c.x + Math.cos(a) * s * .8 - Math.sin(a) * 1.4, z = c.z - Math.sin(a) * s * .8 - Math.cos(a) * 1.4; Fx.dust.add(x, c.y + .12, z, rn(-.6, .6), .7, rn(-.6, .6), 1.6, .5, .78, .78, .8, .34, -.3, 1.4, 1.1); }
  // anyone in the way
  const f = [Math.sin(c.yaw), Math.cos(c.yaw)], hits = (o, r) => { const dx = o.x - c.x, dz = o.z - c.z, a = dx * f[0] + dz * f[1], b = Math.abs(dx * f[1] - dz * f[0]); return Math.abs(a) < 2.35 + Math.max(0, v * dt * .6) && b < 1.02 + r; };
  if (v > 14 && !pl.car && !pl.ride && !pl.pax && !X.inside && !pl.rag && pl.y < c.y + 1.1 && hits(pl, .26)) strike(pl, true); if (v > 14 && !E.you && !E.dead && A.hit.vis && hits(A.hit, .28)) strike(A.hit, false);
}
function strike(p, me) {
  if (me) { if (!E.you && !E.dead && A.hit) { A.hit.act = ''; } E.you = true; } E.dead = p; p.corpse = 1; p.act = ''; const s = Math.sin(car.yaw), k = Math.cos(car.yaw); Ph.hurt(p, s * 17, k * 17, { k: 'hatch' }); X.sfx({ t: 'crash', f: 1 }, 1.2); X.sfx({ t: 'thud', f: 1 }, 1.4); setTimeout(() => X.sfx({ t: 'screech' }, .9), 160); E.st = 'brake'; E.t = 0; E.T = 0; if (me) { p.vx = p.vz = 0; p.hold = 0; X.api.shake?.(1); }
}
const bodyAt = () => { const p = E.dead, d = p.rag; return d ? [d.P[42], d.P[44]] : [p.x, p.z]; };
function gather(pl) { // people come running from the pavements round about
  const [x, z] = bodyAt(); E.bx = x; E.bz = z; A.crowd.forEach((p, i) => { let q = null; for (let t = 0; t < 26 && !q; t++) { const a = rn(0, 6.283), r = rn(15, 27), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (X.clear(px, pz, .5) && W.cast(px, 1.4, pz, (x - px) / r, 0, (z - pz) / r, r) > r - 1.5) q = [px, pz]; } if (!q) q = [x + rn(-14, 14), z + rn(-14, 14)]; const a = i / A.crowd.length * 6.283 + rn(-.2, .2); X.dress(p, p.look); Object.assign(p, { x: q[0], z: q[1], y: W.ground(q[0], q[1]), vis: 1, act: '', sp: 0, ga: a, gr: i === 0 ? .95 : rn(2.3, 3.7), wait: rn(.4, 3.2), job: i === 0 ? 'crouch' : i === 1 ? 'phone' : i < 7 ? 'photo' : 'hips' }); });
}
const FILM = ['Record kar, record kar!', 'Arre koi ambulance bulao!', 'Number note karo. Number!', 'Maine sab dekha. Sab record hai.', 'Live ja raha hoon, share karo.', 'Bhai hil nahi raha hai...', 'Itni speed mein kaun chalata hai yahan?', 'Peeche hato, hawa aane do!'],
  BRAT = ['Bro. BRO. Bumper dekh.', 'Tu jaanta nahi mera baap kaun hai.', 'Hello? Papa? Haan. Phir se.', 'Woh saamne aa gaya tha, uncle. Main toh normal chala raha tha.', 'Is gaadi ki paint teen mahine mein aati hai.'],
  COP = ['Hato, hato! Side ho jao sab.', 'Licence dikhao. ... Yeh gym ka card hai.', 'Kaun chala raha tha? ... Driver? Kaunsa driver?', 'Vakeel aa rahe hain? Itni jaldi? Pizza bhi itni jaldi nahi aata.'],
  NEWS = ['City news: car "came out of nowhere", says car.', 'City news: family driver confesses, does not know how to drive.', 'City news: father deeply saddened by damage to bumper.', 'City news: CCTV was "under maintenance" at that one minute.'];
function scene(dt, t, pl) {
  E.T += dt; const T = E.T, [bx, bz] = T < 4 ? bodyAt() : [E.bx, E.bz], g = W.ground(bx, bz); if (T > 1.2) once('gather', () => gather(pl)); if (T < 4) { E.bx = bx; E.bz = bz; }
  // the pool under them
  if (T > 1.6 && !E.gone) { pool.visible = true; const r = .12 + 1.02 * (1 - Math.exp(-(T - 1.6) * .11)); pool.position.set(bx, g + .022, bz); pool.scale.set(r, 1, r); pool.rotation.y = E.u; }
  for (const p of A.crowd) { if (!p.vis) continue; p.wait -= dt; if (E.leave) { const a = p.ga, d = X.walk(p, bx + Math.sin(a) * 30, bz + Math.cos(a) * 30, 1.3, dt); p.act = ''; if (d < 2) p.vis = 0; } else if (p.wait < 0) { const r = p.gr + (T > 30 && p.job === 'crouch' ? 1.8 : 0), d = X.walk(p, bx + Math.sin(p.ga) * r, bz + Math.cos(p.ga) * r, p.wait > -7 ? 3.6 : 1.4, dt); if (d < .35) { X.face(p, bx, bz, dt); p.act = p.job; if (p.job === 'photo' && X.night > .5 && Math.random() < dt * .5 && Fx.glow) Fx.glow.add(p.x + Math.sin(p.yaw) * .4, p.y + 1.45, p.z + Math.cos(p.yaw) * .4, 0, 0, 0, .12, .9, 1, 1, 1, 1, 0, 0, 0); } else p.act = ''; } p.y = lerp(p.y, W.ground(p.x, p.z), dt * 10); }
  if (T > 4 && T < 30 && (E.ch = (E.ch ?? 0) - dt) < 0) { E.ch = rn(3.4, 5); say(pk(['Bystander', 'Woman', 'Man', 'Student']), pk(FILM)); }
  // him
  if (E.st === 'brake' && car.v < .1 && T > 3) once('out', () => { const s = Math.sin(car.yaw), k = Math.cos(car.yaw); Object.assign(brat, { x: car.x + k * 1.5, z: car.z - s * 1.5, y: car.y, vis: 1, act: '', yaw: car.yaw + Math.PI, sp: 0 }); X.sfx({ t: 'clatter', f: .4 }); });
  if (brat.vis) { const s = Math.sin(car.yaw), k = Math.cos(car.yaw), d = E.leave ? X.walk(brat, car.x - s * 26 + k * 6, car.z - k * 26 - s * 6, 1.5, dt) : X.walk(brat, car.x + s * 3 + k * .4, car.z + k * 3 - s * .4, 1.3, dt); if (!E.leave && d < .3) { if (T < 11) { X.face(brat, car.x, car.z, dt); brat.act = 'photo'; } else { X.face(brat, bx, bz, dt); brat.act = 'phone'; } } else brat.act = ''; if (E.leave && d < 1.5) brat.vis = 0; if ((E.bt = (E.bt ?? 1.2) - dt) < 0 && (E.bi = E.bi ?? 0) < BRAT.length && !E.leave) { E.bt = 6.4; say('Rich kid', BRAT[E.bi++], 4); } }
  // the ambulance, then the police
  if (T > 13) once('call', () => { const u = -96, q = on(E.R, u), v = S.cars.find(c => c.K.id === 'van'); if (!v) return; amb = S.vehicle({ k: v.k, K: v.K, col: [.95, .95, .95], park: 1, on: 1, x: q[0], z: q[1], yaw: Math.atan2(q[2], q[3]), v: 0, shake: 0, roll: 0, svc: 1 }); E.au = u; S.cars.push(amb); beacon.visible = true; });
  if (amb) { const stop = -8.5, v = E.go ? Math.min(15, (E.av || 0) + 5 * dt) : clamp((stop - E.au) * .9, 0, 17); E.av = v; E.au += v * dt; const q = on(E.R, E.au), off = E.go ? -1.8 : 0, a = Math.atan2(q[2], q[3]); E.ao = lerp(E.ao || 0, E.go ? 2.6 : 0, dt * .8); amb.x = q[0] - q[3] * E.ao; amb.z = q[1] + q[2] * E.ao; amb.yaw += Math.atan2(Math.sin(a - amb.yaw), Math.cos(a - amb.yaw)) * Math.min(1, dt * 5); amb.v = v; amb.roll += v * dt / .3; const y = W.ground(amb.x, amb.z), h = amb.K.h; beacon.position.set(amb.x + Math.sin(amb.yaw) * .5, y + h * 1.0, amb.z + Math.cos(amb.yaw) * .5); beacon.rotation.y = amb.yaw; const f = (t * 5 | 0) % 2; beacon.children[0].visible = !!f; beacon.children[1].visible = !f; if ((E.si = (E.si || 0) - dt) < 0 && (!E.said.meds || E.go)) { E.si = 1.5; X.sfx({ t: 'siren' }, clamp(1.1 - hy(amb.x - pl.x, amb.z - pl.z) / 130, .1, .8)); }
    if (!E.go && v < .6 && E.au > stop - 1) once('meds', () => { A.med.forEach((p, i) => p && Object.assign(p, { x: amb.x + Math.cos(amb.yaw) * (i ? 1.5 : -1.5), z: amb.z - Math.sin(amb.yaw) * (i ? 1.5 : -1.5), y, vis: 1, act: '', sp: 0 })); E.mt = T; }); }
  if (E.said.meds && !E.go) { const k = T - E.mt; A.med.forEach((p, i) => { if (!p) return; const s = i ? 1 : -1, d = k < 17 ? X.walk(p, bx + s * .75, bz + .2, 1.8, dt) : 0; if (k < 17) { if (d < .3) { X.face(p, bx, bz, dt); p.act = k < 9 ? 'crouch' : ''; } else p.act = ''; } p.y = W.ground(p.x, p.z); });
    if (k > 6) once('no', () => say('Paramedic', 'Pulse nahi hai.', 3.4)); if (k > 9.5) once('sheet', () => { sheet.visible = true; sheet.position.set(bx, g + .02, bz); sheet.rotation.y = E.u; if (!E.you) { Ph.dropDoll(E.dead); E.dead.vis = 0; } say('Woman', 'Hey bhagwan.', 3); });
    if (k > 17 && !E.you) { const w = clamp((k - 17) / 8, 0, 1), s = Math.sin(amb.yaw), c = Math.cos(amb.yaw), ex = amb.x - s * (amb.K.l + .9), ez = amb.z - c * (amb.K.l + .9), x = lerp(bx, ex, w), z = lerp(bz, ez, w), h = Math.min(.8, (k - 17) * .9), a = Math.atan2(ex - bx, ez - bz); sheet.position.set(x, W.ground(x, z) + h, z); sheet.rotation.y = a; A.med.forEach((p, i) => { if (!p) return; const o = i ? 1.35 : -1.35; const px = x + Math.sin(a) * o, pz = z + Math.cos(a) * o; p.sp = w < 1 ? 1.1 : 0; p.x = px; p.z = pz; p.yaw = a; p.act = 'carry'; }); if (w >= 1) { E.go = 1; sheet.visible = false; A.med.forEach(p => p && (p.vis = 0)); } } }
  if (T > 19) once('cops', () => { A.cop.forEach((p, i) => { if (!p) return; const q = on(E.R, 34), o = (i ? 1 : -1) * (q[4] + 1.2); Object.assign(p, { x: q[0] - q[3] * o, z: q[1] + q[2] * o, vis: 1, act: '', sp: 0 }); p.y = W.ground(p.x, p.z); }); });
  if (E.said.cops) { A.cop.forEach((p, i) => { if (!p || !p.vis) return; const s = Math.sin(car.yaw), k = Math.cos(car.yaw), q = i ? [bx + 1.9, bz + 1.9] : [car.x + s * 4.3 + k * .5, car.z + k * 4.3 - s * .5], d = E.leave ? X.walk(p, p.x + s * 9, p.z + k * 9, 1.3, dt) : X.walk(p, q[0], q[1], 2.4, dt); if (!E.leave) { if (d < .4) { i ? X.face(p, pl.x, pl.z, dt) : X.face(p, brat.x, brat.z, dt); p.act = i ? 'halt' : 'talk'; } else p.act = ''; } p.y = lerp(p.y, W.ground(p.x, p.z), dt * 10); }); if (T > 24 && (E.ct = (E.ct ?? 0) - dt) < 0 && (E.ci = E.ci ?? 0) < COP.length && !E.leave) { E.ct = 7.5; say('Policeman', COP[E.ci++], 4.4); } }
  const end = E.you ? 30 : E.go ? E.mt + 34 : 75; if (T > end - 9 && !E.you) once('news', () => { X.toast(pk(NEWS), 7000); E.leave = 1; });
  if (E.you) { X.api.yaw(X.api.yaw() + dt * .1); if (T > 20) once('over', () => { document.getElementById('dt').textContent = pk(['Tumhari galti thi, apparently', 'Papa sab sambhal lenge', 'Sadak uske baap ki']); document.getElementById('dn').textContent = 'You were run down at 180 km/h and died on the road. He got bail before you got an ambulance. Picking you up somewhere else in the city.'; document.getElementById('dead').hidden = false; }); if (T > 25) return finish(true); }
  else if (T > end + 6 || T > 30 && hy(pl.x - bx, pl.z - bz) > 150) finish(false);
}
function finish(me) {
  const e = E; E = null; next = rn(230, 420); const clean = () => { if (e.dead) { Ph.dropDoll(e.dead); e.dead.corpse = 0; e.dead.down = 0; } for (const p of [brat, A.hit, ...A.crowd, ...A.cop, ...A.med]) if (p) { p.vis = 0; p.act = ''; } pool.visible = sheet.visible = beacon.visible = car.o.visible = false; if (amb) { const i = S.cars.indexOf(amb); if (i >= 0) S.cars.splice(i, 1); amb = null; } }; if (me) X.api.respawn(clean); else clean();
}
// the race borrows his car and him: nothing else happens to either while they are lent
let lent = 0; export const pose = (c, seen) => { car.x = c.x; car.y = (c.y || 0); car.z = c.z; car.yaw = c.yaw; car.pit = c.pit || 0; car.rl = c.lean || 0; car.st = c.sa || 0; car.roll = (c.roll || 0) / .345; place(); car.o.visible = seen; lent = 1; }, hide = () => { if (lent && !E) car.o.visible = false; lent = 0; }, body = () => brat, idle = () => !E;
export const busy = () => !!E, stop = () => E && finish(false);
export function step(dt, t, pl, inside) {
  if (!car || dt <= 0) return; if (!E) { if (inside || pl.ride || pl.pax || pl.dead || pl.y > 3 || pl.y < -1 || X.Fest?.now?.()) return; if ((next -= dt) < 0) next = start() ? 1e9 : 6; return; }
  if (inside && E.st !== 'set') return finish(false); E.t += dt;
  if (E.st === 'set') { // a few ordinary seconds, then the sound of it
    const go = E.you ? 1.2 : 2.6; if (!E.you) { const p = A.hit, q = on(E.R, 0), o = E.side * (q[4] + 1.3); if (E.t < go) { X.walk(p, q[0] - q[3] * o, q[1] + q[2] * o, 1.5, dt); } } if (E.t > go) { E.st = 'run'; E.t = 0; car.v = TOP * .8; car.o.visible = true; const p = on(E.R, E.u); car.yaw = Math.atan2(p[2], p[3]); car.y = W.ground(p[0], p[1]); E.eta = -E.u / TOP; X.sfx({ t: 'zoom', d: E.eta }, .9); } }
  else if (E.st === 'run') {
    if (!E.you) { const p = A.hit, left = -E.u / TOP, q = on(E.R, 0); if (left < 2.1) { const o = -E.side * 1.2; X.walk(p, q[0] - q[3] * o, q[1] + q[2] * o, 1.6, dt); if (left < .55) once('see', () => { p.act = 'halt'; X.face(p, car.x, car.z, 1, 9); }); } else { const o = E.side * (q[4] + 1.0); X.walk(p, q[0] - q[3] * o, q[1] + q[2] * o, 1.5, dt); } p.y = lerp(p.y, W.ground(p.x, p.z), dt * 10); }
    else { const R = E.R; if (E.u < -60 && hy(pl.x - E.x, pl.z - E.z) > 26) { const L2 = line(pl.x, pl.z, 0, 200, 80); if (L2 && L2.n * 3 > -E.u) { } } } drive(dt, pl);
    if (E.st === 'run' && E.u > 30) { E.miss = 1; if (E.u > E.R.pts.length * 3 - E.R.n * 3 - 8) { X.toast('Bas, bach gaye. That was close.', 5000); finish(false); } } }
  else { if (car.v > .05) drive(dt, pl); scene(dt, t, pl); }
}
export function draw(dt, t, pl, cam) {
  if (!E) return; for (const p of [E.st === 'set' || E.st === 'run' || E.dead === A.hit ? A.hit : null, brat, ...A.crowd, ...A.cop, ...A.med]) if (p && p.vis) X.show(p, cam, dt, t);
}
export const debug = () => ({ E, car, A, brat, amb, start, on, soon: () => { next = 0; } });
