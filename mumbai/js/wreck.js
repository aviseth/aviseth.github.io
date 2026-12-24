// What a crash leaves behind: dents, scraped paint, cracked glass, dead lamps, a hanging bumper, a lifted bonnet with steam, and bits on the road.
// A damaged vehicle has c.dm = { slot, hits, dark, bonnet, hang, rear, mir, crack, steam }. The numbers go to the graphics card in one small table (fleet.js), so a vehicle that was never hit costs nothing.
import { THREE, Geo, std } from './core.js';
import { scene, height } from './world.js';
import { cars } from './sim.js';
import { dmData, dmTex, DMW, DMN, model } from './fleet.js';
import { puff } from './physics.js';
const hy = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const slots = Array(DMN).fill(null);
function slotFor(c) { let i = slots.findIndex((s, k) => k && !s); if (i < 0) { let far = -1; slots.forEach((s, k) => { if (k && s && !s.mine && s.D > far) { far = s.D; i = k; } }); if (i < 0) return 0; clear(slots[i]); } slots[i] = c; return i; }
export function clear(c) { if (!c.dm) return; c.pw = 1; c.pull = 0; slots[c.dm.slot] = null; dmData.fill(0, c.dm.slot * DMW * 4, (c.dm.slot + 1) * DMW * 4); c.dm = null; }
// what the damage does to the driving: an engine that has lost its wind, a wheel that pulls to the side that was hit
function feel(c) { let s = 0, p = 0; for (const h of c.dm.hits) { s += h.d; if (h.nz < -.3 || Math.abs(h.nx) > .5 && h.z > 0) p += Math.sign(h.x) * h.d; } c.pw = 1 - Math.min(.38, s * .32); c.pull = clamp(p * .05, -.03, .03); }
function upload(c) {
  feel(c);
  const d = c.dm, o = d.slot * DMW * 4; dmData.fill(0, o, o + DMW * 4); d.hits.forEach((h, i) => { dmData.set([h.x, h.y, h.z, h.d], o + i * 4); dmData.set([h.nx, 0, h.nz, h.r], o + 16 + i * 4); }); dmData.set([d.bonnet, d.hang, d.mir, d.rear], o + 32); dmData.set([d.crack[0], d.crack[1], d.crack[2], d.crack[3]], o + 36); dmTex.needsUpdate = true;
  // a lamp inside a dent is dead
  const L = model(c.K)?.lp || []; d.dark = 0; L.forEach((q, i) => { for (const h of d.hits) { const x = q[0] - h.x, y = (q[1] - h.y) * .6, z = q[2] - h.z, s = x * h.nx + z * h.nz, l = x * x + y * y + z * z - s * s; if (Math.abs(s) < h.d + .5 && Math.exp(-l / (h.r * h.r) * 1.1) * Math.min(1, h.d * 5.5) > .2) d.dark |= 1 << i; } });
}
// place and inward direction in the vehicle's own axes, closing speed v, r half width of what it hit
function put(c, x, y, z, nx, nz, depth, r) {
  const d = c.dm ||= { slot: slotFor(c), hits: [], dark: 0, bonnet: 0, hang: 0, rear: 0, mir: 0, crack: [0, 0, 0, 0], steam: 0, n: 0 }; if (!d.slot) { c.dm = null; return null; } d.n++;
  const o = d.hits.find(h => hy(h.x - x, h.z - z) < .55 && h.nx * nx + h.nz * nz > .7); if (o) { o.d = Math.min(.62, Math.max(o.d, depth) + Math.min(o.d, depth) * .35); o.r = Math.max(o.r, r); } else { if (d.hits.length > 3) { d.hits.sort((a, b) => b.d - a.d); d.hits.pop(); } d.hits.push({ x, y, z, nx, nz, d: depth, r }); } return d;
}
export function blow(c, px, pz, wx, wz, v, r = .7, o = {}) { // px,pz where, wx,wz the push on this vehicle, all in the world
  if (!c.K || c.K.w < .4 || c.k === 'cow' || c.k === 'cart' || v < 1.9) return; const K = c.K, s = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = px - c.x, dz = pz - c.z, x = clamp(dx * k - dz * s, -K.w, K.w), z = clamp(dx * s + dz * k, -K.l, K.l), nx = wx * k - wz * s, nz = wx * s + wz * k, big = c.k === 'bus' ? .55 : c.k === 'tempo' ? .75 : 1, depth = clamp((v - 1.5) * .040, .018, .5) * big; const y = c.k === 'bus' ? 1.05 : c.k === 'tempo' ? .8 : .58;
  const d = put(c, x, y, z, nx, nz, depth, clamp(r, .32, 1.1)); if (!d) return; const front = nz < -.55, back = nz > .55, side = Math.sign(x) || 1, L = model(K);
  if (front && L.bn && depth > .13) d.bonnet = Math.min(.24, Math.max(d.bonnet, depth * .62)); if (front && depth > .11 && !d.hang) d.hang = -side * Math.min(.2, depth * .6); if (back && depth > .11 && !d.rear) d.rear = -side * Math.min(.18, depth * .55);
  if (front && v > 7.5 && d.crack[3] < 1) { d.crack = [clamp(x * .7 + rnd(.2, -.2), -.5, .5), K.h * .78, K.w * .86, Math.min(1, .45 + (v - 7.5) * .1)]; } if (!front && !back && v > 3 || front && v > 9 && Math.abs(x) > K.w * .5) d.mir |= x > 0 ? 1 : 2;
  if (front && v > 8.5) d.steam = Math.min(45, 14 + v * 1.6); upload(c); if (!o.quiet) scatter(c, px, y, pz, wx, wz, v, x > 0 ? 1 : 2);
}
// a long scrape along a wall or another car
export function scrape(c, px, pz, wx, wz, dt) { if (!c.K || c.K.w < .4) return; c.scr = (c.scr || 0) + dt; if (c.scr < .25) return; c.scr = 0; const K = c.K, s = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = px - c.x, dz = pz - c.z; if (put(c, clamp(dx * k - dz * s, -K.w, K.w), .62, clamp(dx * s + dz * k, -K.l, K.l), wx * k - wz * s, wx * s + wz * k, .045, .75)) upload(c); }

// ---- the bits
const NB = 130, bits = []; let mesh, bi = 0; const q = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), m4 = new THREE.Matrix4(); let moving = 0;
export function init(low) { const g = new Geo(); g.T(); g.col('#ffffff').mat(.35, 0, 1); const a = [-.5, 0, -.35], b = [.45, .03, -.5], c = [.55, 0, .3], d = [-.2, .05, .5]; g.quad(d, c, b, a); g.quad(a, b, c, d); const m = std({}, { key: 'vehicle' }); m.defines = { ...m.defines, PAINT: '' }; mesh = new THREE.InstancedMesh(g.build(), m, low ? 60 : NB); mesh.geometry.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(NB * 3), 3)); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.layers.set(1); mesh.receiveShadow = true; scene.add(mesh); for (let i = 0; i < (low ? 60 : NB); i++) bits.push({ t: 0 }); }
function bit(x, y, z, vx, vy, vz, sx, sy, sz, col) { const b = bits[bi = (bi + 1) % bits.length]; Object.assign(b, { x, y, z, vx, vy, vz, sx, sy, sz, col, t: rnd(60, 40), a: rnd(6), b: rnd(6), wa: rnd(14, -14), wb: rnd(14, -14), rest: 0 }); moving = 1; }
function scatter(c, x, y, z, wx, wz, v, sd) {
  if (!mesh || v < 3) return; y += c.y || 0; const n = Math.min(26, 3 + v * 1.7 | 0), P = c.K.col || c.col, G = [.62, .70, .72], B = [.03, .03, .032]; for (let i = 0; i < n; i++) { const k = i % 5, gl = k < 2, u = rnd(.6, -.6), r = gl ? rnd(.030, .012) : rnd(.11, .035); bit(x - wz * u, y + rnd(.35, -.2), z + wx * u, (c.vx || 0) * rnd(.5) - wx * rnd(1.4, -1.2) - wz * rnd(1.8, -1.8), rnd(2.8, .4), (c.vz || 0) * rnd(.5) - wz * rnd(1.4, -1.2) + wx * rnd(1.8, -1.8), r, 1, r * rnd(1.2, .5), gl ? G : k === 2 ? P : k === 3 ? B : [.8, .32, .04]); }
  if (v > 6.5 && c.K.w > .55) { const a = (c.vx || 0) * .4, b = (c.vz || 0) * .4; if (Math.random() < .75) bit(x - wx * .5, y, z - wz * .5, a - wx * rnd(2.4, .8), rnd(2.6, 1.4), b - wz * rnd(2.4, .8), c.K.w * rnd(1.25, .8), 2.2, .17, Math.random() < .5 ? P : [.10, .10, .11]); if (Math.random() < .6) bit(x, y - .2, z, a * 2 + rnd(2, -2), rnd(2, 1), b * 2 + rnd(2, -2), .27, 1.6, .27, [.66, .68, .70]); } /* a length of bumper, a wheel cover rolling off on its own business */
  if (v > 5) puff(x, y, z, 5, .35, 1.1, [.6, .58, .55], .3);
}
export function update(dt, pl) {
  if (!mesh || dt <= 0) return; for (let i = 1; i < DMN; i++) { const c = slots[i]; if (!c) continue; c.D = hy(c.x - pl.x, c.z - pl.z); const d = c.dm; if (!c.on || !c.mine && !c.net && (c.D > 210 || d.lx !== undefined && hy(c.x - d.lx, c.z - d.lz) > 30) || c.net && !cars.includes(c)) { clear(c); dmTex.needsUpdate = true; continue; } d.lx = c.x; d.lz = c.z;
    if (d.steam > 0 && c.D < 70) { d.steam -= dt; if (Math.random() < dt * (d.steam > 12 ? 9 : 4)) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), z = c.K.l * .72, x = rnd(.3, -.3); puff(c.x + s * z + k * x, (c.y || 0) + (c.K.h > 1.7 ? .8 : .95), c.z + k * z - s * x, 1, .16, 2.1, d.steam > 26 ? [.34, .34, .35] : [.86, .87, .88], .26); } } }
  if (!moving) return; let n = 0, live = 0; const A = mesh.geometry.attributes.iC; for (const b of bits) { if (b.t <= 0) continue; b.t -= dt; if (!b.rest) { live = 1; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.wa * dt; b.b += b.wb * dt; const g = height(b.x, b.z, b.y + .3) + .006; if (b.y < g) { b.y = g; if (b.vy < -.8) { b.vy *= -.32; b.vx *= .6; b.vz *= .6; b.wa *= .5; b.wb *= .5; } else { b.vy = 0; b.vx *= 1 - dt * 9; b.vz *= 1 - dt * 9; b.wa *= .7; b.a *= 1 - dt * 12; if (hy(b.vx, b.vz) < .08) { b.rest = 1; b.a = 0; } } } } q.setFromEuler(e.set(b.a, b.b, 0)); mesh.setMatrixAt(n, m4.compose(p3.set(b.x, b.y, b.z), q, s3.set(b.sx, b.t < 1 ? .01 : b.sy > 1 ? b.sy : b.sx * 6, b.sz))); A.setXYZ(n, b.col[0], b.col[1], b.col[2]); n++; }
  mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; A.needsUpdate = true; if (!live) moving = n ? (bits.some(b => b.t > 0 && b.t < 1.5) ? 1 : 0) : 0; if (!moving && n) sleep = 3;
}
let sleep = 0; export const tick = dt => { if (!moving && sleep > 0 && (sleep -= dt) <= 0) { moving = 1; } };
// ---- a friend's car: one whole number a hit and one for the loose parts
const Q = (v, a, b, n) => clamp(Math.round((v - a) / (b - a) * (2 ** n - 1)), 0, 2 ** n - 1), I = (i, a, b, n) => a + i / (2 ** n - 1) * (b - a);
export function pack(c) { const d = c.dm; if (!d) return 0; return [...d.hits.map(h => Q(h.x, -1.4, 1.4, 6) + Q(h.z, -5.6, 5.6, 8) * 64 + Q(Math.atan2(h.nx, h.nz), -Math.PI, Math.PI, 6) * 16384 + Q(h.d, 0, .64, 5) * 1048576 + Q(h.r, .3, 1.1, 3) * 33554432), Q(d.bonnet, 0, .3, 4) + Q(d.hang, -.2, .2, 4) * 16 + Q(d.rear, -.2, .2, 4) * 256 + d.mir * 4096 + Q(d.crack[3], 0, 1, 3) * 16384 + Q(d.crack[0], -.5, .5, 3) * 131072 + (d.steam > 0 ? 1 : 0) * 1048576]; }
export function unpack(c, a) {
  const key = Array.isArray(a) ? a.slice(0, 5).join() : ''; if (key === (c.dkey || '')) return; c.dkey = key; if (!key) { clear(c); return; } const L = a.slice(0, 5).map(v => Number.isFinite(+v) ? clamp(Math.floor(+v), 0, 268435455) : 0), f = L.pop(), y = c.k === 'bus' ? 1.05 : c.k === 'tempo' ? .8 : .58; if (c.dm) c.dm.hits.length = 0;
  for (const v of L) { const t = I(v >> 14 & 63, -Math.PI, Math.PI, 6); if (!put(c, I(v & 63, -1.4, 1.4, 6), y, I(v >> 6 & 255, -5.6, 5.6, 8), Math.sin(t), Math.cos(t), I(v >> 20 & 31, 0, .64, 5), I(v >> 25 & 7, .3, 1.1, 3))) return; } const d = c.dm; if (!d) return; d.bonnet = I(f & 15, 0, .3, 4); d.hang = I(f >> 4 & 15, -.2, .2, 4); d.rear = I(f >> 8 & 15, -.2, .2, 4); if (Math.abs(d.hang) < .02) d.hang = 0; if (Math.abs(d.rear) < .02) d.rear = 0; d.mir = f >> 12 & 3; const w = I(f >> 14 & 7, 0, 1, 3); d.crack = w ? [I(f >> 17 & 7, -.5, .5, 3), c.K.h * .78, c.K.w * .86, w] : [0, 0, 0, 0]; d.steam = f >> 20 & 1 ? Math.max(d.steam, 6) : 0; upload(c);
}
