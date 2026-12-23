// Pigeons and crows: a rounded body with folded wings on the ground; in the air the body with two beating wings.
import { THREE, Geo, U } from './core.js';
const PI = Math.PI, el = (z, y, a, b, x = 0, n = 10) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 2 * PI) * a, y + Math.sin(i / n * 2 * PI) * b, z]);
const PIGEON = { k: 1, body: '#858b94', breast: '#6d7580', neck: '#3f5f5c', head: '#59616b', wing: '#9aa0a8', bar: '#33363c', tail: '#4a4e55', beak: '#3a3836', leg: '#b0483c' };
const CROW = { k: 1.3, body: '#1b1c20', breast: '#232429', neck: '#4a4d52', head: '#141519', wing: '#15161a', bar: '#101114', tail: '#121317', beak: '#0c0c0e', leg: '#16161a' };
function body(C, sit) {
  const g = new Geo(), K = C.k, e = (z, y, a, b, x, n) => el(z * K, y * K, a * K, b * K, (x || 0) * K, n), nk = sit ? 0 : -.05; g.T();
  g.col(C.body).mat(.62).loft([e(-.15, .1, .016, .01), e(-.11, .1, .034, .026), e(-.05, .098, .05, .042), e(.01, .1, .056, .052)], true, true);
  g.col(C.breast).loft([e(.01, .1, .056, .052), e(.055, .113, .05, .052), e(.085, .132, .038, .042)], true, false);
  g.col(C.neck).mat(.34).loft([e(.085, .132, .038, .042), e(.1, .158 + nk * .5, .026, .03), e(.108, .182 + nk, .021, .024)], true, false);
  g.col(C.head).mat(.55).loft([e(.092, .186 + nk, .012, .014), e(.102, .192 + nk, .021, .022), e(.12, .196 + nk, .023, .022), e(.138, .193 + nk, .015, .015), e(.147, .19 + nk, .007, .007)], true, true);
  g.col(C.beak).loft([e(.144, .189 + nk, .006, .006, 0, 6), e(.158, .185 + nk, .0045, .0045, 0, 6), e(.171, .179 + nk, .0015, .002, 0, 6)], true, true);
  for (const s of [-1, 1]) g.col('#d9702a').mat(.2).loft([e(.121, .199 + nk, .0045, .0045, s * .0195, 6), e(.127, .199 + nk, .003, .003, s * .0195, 6)], true, true);
  { const w = sit ? .03 : .065, z0 = -.12, z1 = sit ? -.225 : -.21; g.col(C.tail).mat(.7); const T = [[-.024, .1, z0], [.024, .1, z0], [w, .092, z1], [-w, .092, z1]].map(p => p.map(v => v * K)); g.quad(T[0], T[1], T[2], T[3]); g.quad(T[3], T[2], T[1], T[0]); }
  if (sit) for (const s of [-1, 1]) { // folded wing: a flat leaf lying along the flank, its tips crossing over the tail
    g.col(C.wing).mat(.6).loft([e(.055, .118, .006, .016, s * .044), e(.03, .114, .013, .036, s * .05), e(-.02, .112, .014, .042, s * .05), e(-.07, .108, .012, .032, s * .04)], true, true);
    g.col(C.bar).loft([e(-.07, .108, .0125, .0325, s * .04), e(-.085, .107, .011, .028, s * .035)], true, false); g.col(C.wing).loft([e(-.085, .107, .011, .028, s * .035), e(-.13, .104, .008, .018, s * .024)], true, false); g.col(C.tail).loft([e(-.13, .104, .008, .018, s * .024), e(-.2, .099, .003, .006, s * .01)], true, true);
    g.col(C.leg).mat(.6); const q = p => p.map(v => v * K); g.rod(q([s * .02, .06, 0]), q([s * .022, .004, .012]), .0045 * K, 5); for (const a of [-.45, 0, .45]) g.rod(q([s * .022, .004, .012]), q([s * .022 + Math.sin(a) * .028, .003, .012 + Math.cos(a) * .028]), .003 * K, 4); }
  return g.build();
}
function wing(C) { // one wing, spread along +x from the shoulder
  const g = new Geo(), K = C.k, R = [[0, .062, -.055, 0], [.06, .07, -.075, .012], [.13, .068, -.085, .018], [.2, .045, -.09, .012], [.26, .01, -.085, 0], [.3, -.03, -.075, -.01]]; g.T();
  for (let i = 0; i < R.length - 1; i++) { const [x0, a0, b0, y0] = R[i], [x1, a1, b1, y1] = R[i + 1], m0 = a0 + (b0 - a0) * .5, m1 = a1 + (b1 - a1) * .5, P = (x, y, z) => [x * K, y * K, z * K]; for (const [c, u0, v0, u1, v1, h] of [[C.wing, a0, m0, a1, m1, .006], [i > 2 ? C.tail : C.bar, m0, b0, m1, b1, 0]]) { g.col(c).mat(.65); const A = P(x0, y0 + h * .5, u0), B = P(x1, y1 + h * .5, u1), D = P(x0, y0 + .006 - h, v0), E = P(x1, y1 + .006 - h, v1); g.quad(A, D, E, B); g.quad(B, E, D, A); } }
  return g.build();
}
const m = new THREE.Matrix4(), l = new THREE.Matrix4(), w = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), flip = new THREE.Vector3(-1, 1, 1), one = new THREE.Vector3(1, 1, 1);
export class Flock {
  constructor(scene, mat, n, crow) { const C = this.C = crow?.body ? crow : crow ? CROW : PIGEON, mk = (g, k) => { const o = new THREE.InstancedMesh(g, mat, k); o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; o.layers.set(1); o.count = 0; scene.add(o); return o; }; this.max = n; this.sit = mk(body(C, 1), n); this.sit.name = crow ? 'crow' : 'pigeon'; this.air = mk(body(C, 0), n); this.wing = mk(wing(C), n * 2); this.begin(); }
  begin() { this.a = this.b = 0; this.d = 1e9; }
  // fly 0..1: how far it has taken off; beat: phase of the wings; size a little different for each
  put(x, y, z, yaw, pitch, fly, beat, size = 1) {
    if (this.a >= this.max || this.b >= this.max) return; { const N = U.uNear.value, d = (x - N.x) ** 2 + (z - N.z) ** 2; if (d < this.d) this.d = d; } e3.set(pitch, yaw, 0, 'YXZ'); m.compose(v.set(x, y, z), q.setFromEuler(e3), one); if (size !== 1) m.scale(v.set(size, size, size)); if (fly <= 0) return void this.sit.setMatrixAt(this.a++, m);
    this.air.setMatrixAt(this.b, m); const f = Math.sin(beat) * .85 + .12, K = this.C.k; for (const s of [1, -1]) { l.makeRotationZ(s * f); l.setPosition(s * .04 * K, .125 * K, .02 * K); if (s < 0) l.scale(flip); this.wing.setMatrixAt(this.b * 2 + (s > 0 ? 0 : 1), w.multiplyMatrices(m, l)); } this.b++;
  }
  end() { for (const [o, n] of [[this.sit, this.a], [this.air, this.b], [this.wing, this.b * 2]]) { o.count = n; o.visible = n > 0; o.castShadow = this.d < 200; /* a pigeon's shadow is a few dots wide: only for a flock at one's feet */ if (n) { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, n * 16); o.instanceMatrix.needsUpdate = true; } } }
}
