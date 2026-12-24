// Blades of grass round the feet, on lawns only: a patch that follows the player, so the rest of the lawn can stay flat. None on phones or at the Fast level.
import { THREE } from './core.js';
import * as W from './world.js';
const R = 7.5, GAP = .3, NC = Math.ceil(R / GAP), MAX = 1900, m = new THREE.Matrix4(); let mesh = null, tri = [], cx = 1e9, cz = 1e9, shown = 0;
const h = (i, j, k) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
// value noise in step with nothing in particular: grass grows in patches and is worn away between them
const fl = Math.floor, vn = (x, z) => { const a = fl(x), b = fl(z), u = x - a, v = z - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (h(a, b, 9) * (1 - p) + h(a + 1, b, 9) * p) * (1 - q) + (h(a, b + 1, 9) * (1 - p) + h(a + 1, b + 1, 9) * p) * q; };
export function init() {
  if (globalThis.__frail || globalThis.__safe) return; const g = new THREE.BufferGeometry(), P = [], N = [], U = [], C = [], Mt = [], I = [];
  for (let k = 0; k < 2; k++) { const a = k * 1.7 + .3, c = Math.cos(a) * .15, s = Math.sin(a) * .15, b = P.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x * c, y * .2 - .012, x * s); N.push(c * .3, 1, s * .3); U.push(x * .5 + .5, y); C.push(255, 255, 255, y * 90); Mt.push(200, 255, y ? 255 : 110, 200); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  for (const [n, a, w] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, w)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(new Uint8Array(Mt), 4, true)); g.setIndex(I);
  mesh = new THREE.InstancedMesh(g, W.mats.turf, MAX); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.count = 0; mesh.visible = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); W.scene.add(mesh);
}
export const find = () => null;
// the lawn's triangles near the player, renewed every few steps
let nx = 1e9, nz = 1e9; const around = (x, z) => { nx = x; nz = z; tri.length = 0; for (const L of W.lawns) { if (x < L.x0 - 24 || x > L.x1 + 24 || z < L.z0 - 24 || z > L.z1 + 24) continue; const { P, I } = L; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (Math.min(P[a], P[b], P[c]) > x + 24 || Math.max(P[a], P[b], P[c]) < x - 24 || Math.min(P[a + 2], P[b + 2], P[c + 2]) > z + 24 || Math.max(P[a + 2], P[b + 2], P[c + 2]) < z - 24) continue; tri.push([P[a], P[a + 2], P[b], P[b + 2], P[c], P[c + 2], P[a + 1]]); } } };
const on = (x, z) => { for (const t of tri) { const a = (t[2] - t[0]) * (z - t[1]) - (t[3] - t[1]) * (x - t[0]), b = (t[4] - t[2]) * (z - t[3]) - (t[5] - t[3]) * (x - t[2]), c = (t[0] - t[4]) * (z - t[5]) - (t[1] - t[5]) * (x - t[4]); if (a >= 0 && b >= 0 && c >= 0 || a <= 0 && b <= 0 && c <= 0) return t[6]; } return -99; };
export function step(dt, t, pl, inside) {
  if (!mesh) return; const y0 = pl.y || 0; if (inside || y0 > 3 || W.reach() < 60) { mesh.visible = false; return; }
  if (Math.abs(pl.x - nx) > 12 || Math.abs(pl.z - nz) > 12) { around(pl.x, pl.z); cx = 1e9; } if (!tri.length) { mesh.visible = false; return; } mesh.visible = shown > 0;
  if (Math.hypot(pl.x - cx, pl.z - cz) < .5) return; cx = pl.x; cz = pl.z; const I = Math.round(cx / GAP), J = Math.round(cz / GAP), A = mesh.instanceMatrix.array, K = mesh.instanceColor.array; let n = 0;
  for (let i = I - NC; i <= I + NC && n < MAX; i++) for (let j = J - NC; j <= J + NC && n < MAX; j++) { const x = (i + h(i, j, 1)) * GAP, z = (j + h(i, j, 2)) * GAP, d = Math.hypot(x - cx, z - cz); if (d > R) continue; const v = vn(x * .55, z * .55) * .6 + vn(x * .17, z * .17) * .4, q = h(i, j, 3); if (v < .3 + q * .2) continue; const y = on(x, z); if (y < -9) continue; const s = Math.min(1, (R - d) / 5) * (.4 + q * .55) * Math.min(1, (v - .24) * 3.2), a = h(i, j, 4) * 6.28, c = Math.cos(a) * s * 1.25, e = Math.sin(a) * s * 1.25, o = n * 16; if (s < .08) continue; A[o] = c; A[o + 1] = 0; A[o + 2] = -e; A[o + 3] = 0; A[o + 4] = 0; A[o + 5] = s; A[o + 6] = 0; A[o + 7] = 0; A[o + 8] = e; A[o + 9] = 0; A[o + 10] = c; A[o + 11] = 0; A[o + 12] = x; A[o + 13] = y; A[o + 14] = z; A[o + 15] = 1; const f = 1.35 + h(i, j, 5) * .5; K[n * 3] = f; K[n * 3 + 1] = f; K[n * 3 + 2] = h(i, j, 6) < .42 + (.62 - v) * 1.4 ? 1 : 0; n++; }
  mesh.count = shown = n; mesh.visible = n > 0; mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, n * 16); mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
}
export const debug = () => ({ shown, tri: tri.length });
