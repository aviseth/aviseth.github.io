// Getting behind the wheel: any car, taxi, auto, scooter or bike on the street.
import { collide, height, near } from './world.js';
import { cars, peds, movers, spare, ev, say } from './sim.js';
import { drivePlayer, throwPlayer, topple, wake, parkIt } from './physics.js';
import { holeAt } from './quirks.js';
const hy = Math.hypot;
export const isTwo = c => c.K.w < .4, NAME = { super: 'supercar', auto: 'auto', taxi: 'kaali-peeli', bus: 'BEST bus', tempo: 'tempo', hatch: 'car', sedan: 'car', suv: 'SUV', scooter: 'scooter', bike: 'bike', bikeP: 'bike', scootP: 'scooter', cycle: 'dabbawala’s cycle', cart: 'handcart', dbus: 'double-decker', van: 'van', taxi2: 'kaali-peeli', bullet: 'Bullet', bulletP: 'Bullet' };
export function nearCar(pl) { let b = null, bd = 1.5; for (const c of cars) { if (!c.on || c.net || c.svc || c.k === 'cow' || Math.abs(c.x - pl.x) > 9 || Math.abs(c.z - pl.z) > 9 || (c.v || 0) > 3.2) continue; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = pl.x - c.x, dz = pl.z - c.z, u = Math.max(0, Math.abs(dx * k - dz * s) - c.K.w), v = Math.max(0, Math.abs(dx * s + dz * k) - c.K.l), d = hy(u, v); if (d < bd) { bd = d; b = c; } } return b; }
export const taken = { n: 0 }; // somebody's vehicle, with somebody in it
export function take(c, pl) {
  const i = movers.indexOf(c); if (i >= 0 && !c.fell) taken.n++; if (i >= 0 && c.fell) movers.splice(i, 1); else if (i >= 0) { movers.splice(i, 1); spare(c); const w = c.k === 'auto' ? 'Auto-wala' : c.k === 'taxi' ? 'Taxi-wala' : c.k === 'bus' ? 'Bus driver' : 'Driver'; say(w, 'take', c.x, c.z); const p = peds.find(p => p.mode === 'walk' && p.vis && hy(p.x - c.x, p.z - c.z) > 45) || peds.find(p => p.mode === 'walk'); if (p) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); p.x = c.x + k * (c.K.w + .7); p.z = c.z - s * (c.K.w + .7); p.on = p.vis = 1; p.act = 'hips'; p.scared = 1.5; p.to = null; } }
  c.rider = c.pill = c.kid = c.crew = null; c.fell = 0; c.loose = null; c.lean = 0; c.mine = 1; c.park = 0; c.path = null; c.hold = 0; c.v = c.v || 0; c.y = height(c.x, c.z, 1); c.fresh = 1; wake(c); pl.car = c; pl.down = pl.hit = 0; pl.act = isTwo(c) ? 'ride' : c.K.act || ''; pl.vx = pl.vz = 0;
}
export function leave(pl, thrown) { const c = pl.car; if (!c) return; c.mine = 0; c.park = 1; c.v = 0; parkIt(c); pl.car = null; pl.act = ''; pl.sp = 0; pl.vy = 0; if (thrown) return; for (const [u, v] of [[1, 0], [-1, 0], [0, 1.2], [0, -1.2]]) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), U = u * (c.K.w + .55), V = v * (c.K.l + .4), q = { x: c.x + U * k + V * s, z: c.z - U * s + V * k }, x = q.x, z = q.z; collide(q, .3, c.y + .1); if (hy(q.x - x, q.z - z) < .15 && !holeAt(q.x, q.z)) { pl.x = q.x; pl.z = q.z; break; } pl.x = q.x; pl.z = q.z; } pl.y = height(pl.x, pl.z, c.y + .3); }
// where the view wants to look: along the way the car is going, a little into the bend; behind only after a second of backing up, so a three-point turn does not spin the world
let back = 0; export function eyes(c, yaw, dt) { back = c.v < -1.2 ? back + dt : Math.max(0, back - dt * 3); const slide = c.v > 5 && isFinite(c.vx) && isFinite(c.vz) ? Math.max(-.7, Math.min(.7, Math.atan2(c.vx * Math.cos(c.yaw) - c.vz * Math.sin(c.yaw), c.v))) * .55 : 0, t = c.yaw + slide + (c.v > 3 ? Math.max(-.16, Math.min(.16, (c.w || 0) * .13)) : 0) + (back > .9 ? Math.PI : 0) - yaw; back = Math.min(back, 1.5); return Math.atan2(Math.sin(t), Math.cos(t)) * (1 - Math.exp(-(2.1 + Math.min(1.8, Math.abs(c.v) * .09)) * dt)); }
// thumb on glass: a small dead zone, gentle near the middle, and full throttle does not fade when the thumb goes round to the side
export function stick(x, y, o) { const a = Math.abs(x), m = Math.min(1, hy(x, y)); o.steer = a < .1 ? 0 : Math.sign(x) * ((a - .1) / .9) ** 1.45; o.gas = Math.abs(y) < .16 && a < .9 ? 0 : (y > .3 ? -1 : 1) * (Math.abs(y) < .16 ? .45 : Math.min(1, m * 1.08)); return o; }
// inp: steer -1..1 (left negative), gas -1..1, brake. Returns 'hole' if a two-wheeler goes into one
export function drive(c, inp, dt, pl, bounds) {
  let out = drivePlayer(c, inp, dt, pl, bounds); const sp = Math.abs(c.v), v = c.v, s = Math.sin(c.yaw), k = Math.cos(c.yaw);
  // people jump clear when they see it coming
  if (sp > 4) for (const p of peds) { if (!p.vis || p.down > 0 || p.idle || Math.abs(p.x - c.x) > 14 || Math.abs(p.z - c.z) > 14) continue; const dx = p.x - c.x, dz = p.z - c.z, u = dx * k - dz * s, t = dx * s + dz * k; if (Math.abs(u) < c.K.w + 1 && t * v > 0 && Math.abs(t) < c.K.l + sp * .5) { const g = Math.sign(u) || 1; p.x += g * k * 3.4 * dt; p.z -= g * s * 3.4 * dt; p.scared = Math.max(p.scared || 0, 1.2); } }
  if (out === 'thrown') { const vx = c.vx, vz = c.vz, tx = c.px0 ?? vx, tz = c.pz0 ?? vz; leave(pl, 1); throwPlayer(pl, c, tx, tz); topple(c, Math.random() < .5 ? 1 : -1, 3); c.vx = vx; c.vz = vz; ev.push({ t: 'crash', f: .7 }); out = null; } else { c.px0 = c.vx; c.pz0 = c.vz; } return out;
}
