// Street life: crows with an eye on your vada pav, cows that stroll into the traffic, and monsoon waves over the sea wall.
import { THREE, Geo } from './core.js';
import * as M from './map.js';
import * as W from './world.js';
import * as S from './sim.js';
import * as Ph from './physics.js';
import { wx } from './quirks.js';
import { hand } from './wear.js';
const hy = Math.hypot, { clamp, lerp } = M, rn = (a, b) => a + Math.random() * (b - a), NC = 5;
let X, body, wing, bun, crows = [], idleT = 0, thief = null, cawT = 4; const m4 = new THREE.Matrix4(), mw = new THREE.Matrix4(), ml = new THREE.Matrix4(), v3 = new THREE.Vector3(), eu = new THREE.Euler(), qt = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
let cows = null, cowT = 8, herd = [], waveT = 6, waves = [], soak = 0;
export function init(x) {
  X = x; const g = new Geo(); g.T(); const el = (z, y, a, b) => Array.from({ length: 10 }, (_, i) => [Math.cos(i * .628) * a, y + Math.sin(i * .628) * b, z]);
  g.col('#15161a').mat(.55).loft([el(-.2, .1, .012, .01), el(-.12, .1, .035, .03), el(0, .1, .06, .055), el(.1, .12, .05, .05), el(.15, .15, .036, .038), el(.2, .16, .03, .032), el(.235, .155, .012, .012)], true, true); g.col('#3a3c42').mat(.6).loft([el(.02, .11, .058, .05), el(.12, .135, .045, .044)], true, false); g.col('#0c0c0e').mat(.4).loft([el(.225, .155, .012, .012), el(.27, .147, .008, .008), el(.3, .14, .002, .002)], true, true); g.quad([-.03, .1, -.16], [.03, .1, -.16], [.045, .095, -.3], [-.045, .095, -.3]).quad([.03, .099, -.16], [-.03, .099, -.16], [-.045, .094, -.3], [.045, .094, -.3]); for (const s of [-1, 1]) g.rod([s * .025, .06, .02], [s * .03, 0, .03], .005, 4).rod([s * .03, 0, .03], [s * .03, 0, .07], .004, 4);
  const mk = (geo, n) => { const o = new THREE.InstancedMesh(geo, W.mats.solid, n); o.frustumCulled = false; o.castShadow = true; o.layers.set(1); o.count = 0; W.scene.add(o); return o; }; body = mk(g.build(), NC);
  const w = new Geo(); w.T(); w.col('#121316').mat(.6); const A = [0, 0, .09], B = [.13, .01, .1], C = [.3, 0, .03], Dd = [.27, 0, -.06], E = [.12, 0, -.1], F = [0, 0, -.08]; for (const f of [[A, B, E, F], [B, C, Dd, E]]) { w.quad(f[0], f[3], f[2], f[1]); w.quad(f[0], f[1], f[2], f[3]); } wing = mk(w.build(), NC * 2);
  const b = new Geo(); b.T(); b.col('#d9a860').mat(.7).lathe(0, 0, [[0, -.02], [.04, -.015], [.045, .0], [.035, .02], [0, .026]], 10); b.col('#b8691f').lathe(0, 0, [[.046, -.004], [.05, .002], [.046, .008]], 10); bun = new THREE.Mesh(b.build(), W.mats.solid); bun.visible = false; bun.layers.set(1); W.scene.add(bun);
  for (let i = 0; i < NC; i++) crows.push({ x: 0, y: -50, z: 0, yaw: Math.random() * 6, st: 'off', t: Math.random() * 5, tx: 0, ty: 0, tz: 0, fl: 0, hop: 0 });
}
const hv = new THREE.Vector3(), handAt = pl => hand(pl, hv);
const land = c => { for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, d = rn(5, 15), x = X.pl.x + Math.sin(a) * d, z = X.pl.z + Math.cos(a) * d; if (M.road(x, z) > .4 && x > M.coast(z) + 1 && X.clear(x, z, .5)) { c.tx = x; c.tz = z; c.ty = W.ground(x, z); return true; } } return false; };
function fly(c, dt, v) { const dx = c.tx - c.x, dy = c.ty - c.y, dz = c.tz - c.z, d = Math.hypot(dx, dy, dz) || 1, s = Math.min(v * dt, d); c.x += dx / d * s; c.y += dy / d * s; c.z += dz / d * s; let a = Math.atan2(dx, dz) - c.yaw; c.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 7); c.fl = 1; c.pit = clamp(-dy / d, -.7, .7); return d - s; }
function birds(dt, t, pl, night) {
  const out = X.inside || night > .55, food = pl.hold > 0 && !pl.food && !pl.car && !pl.ride && !X.inside; idleT = food && pl.sp < .7 ? idleT + dt : 0;
  for (const c of crows) { c.t -= dt; c.fl = 0; c.pit = 0; const d = hy(c.x - pl.x, c.z - pl.z);
    if (c.st === 'off') { if (!out && c.t < 0 && pl.y < 3 && pl.y > -3) { const a = Math.random() * 6.28; c.x = pl.x + Math.sin(a) * 30; c.z = pl.z + Math.cos(a) * 30; c.y = 14; if (land(c)) c.st = 'in'; else c.t = 3; } continue; }
    if (out || d > 70) { c.st = 'off'; c.y = -50; c.t = rn(2, 8); if (thief === c) thief = null; continue; }
    if (c.st === 'in') { if (fly(c, dt, 9) < .05) { c.st = 'sit'; c.t = rn(2, 7); c.y = c.ty; } }
    else if (c.st === 'sit') { c.y = c.ty + Math.max(0, Math.sin(c.hop * 9)) * .06; if (c.hop > 0) { c.hop -= dt; c.x += Math.sin(c.yaw) * dt * .8; c.z += Math.cos(c.yaw) * dt * .8; } if (d < 2.2 || c.t < 0) { if (d < 2.2 || Math.random() < .3) { if (land(c)) { c.st = 'in'; c.ty0 = c.ty; } } else { c.hop = .35; c.yaw += rn(-1.2, 1.2); if (food) c.yaw = Math.atan2(pl.x - c.x, pl.z - c.z) + rn(-.3, .3); } c.t = rn(1.2, food ? 2.5 : 6); }
      if (food && idleT > 2.4 && !thief && d < 22) { thief = c; c.st = 'dive'; c.dv = 0; X.sfx({ t: 'caw', k: 1, x: c.x, z: c.z }, 1); } }
    else if (c.st === 'dive') { const h = handAt(pl); c.dv += dt; c.tx = h.x; c.tz = h.z; c.ty = h.y + (c.dv < .5 ? 2.2 : .02); if (!(pl.hold > 0)) { thief = null; land(c); c.st = 'in'; continue; } if (fly(c, dt, 11) < .22 && c.dv > .5) { if (pl.sp > 3.2 && Math.random() < .6) { X.say('Crow', X.pick(['Kaaa! (rude)', 'Kaa. Kaa kaa. (agli baar)']), 2.5); X.sfx({ t: 'caw', k: 2, x: c.x, z: c.z }); thief = null; land(c); c.st = 'in'; idleT = 0; } else { pl.hold = 0; pl.bite = 0; c.st = 'away'; c.has = 1; const a = pl.yaw + rn(-1, 1); c.tx = pl.x + Math.sin(a) * rn(16, 24); c.tz = pl.z + Math.cos(a) * rn(16, 24); c.ty = rn(7, 11); X.sfx({ t: 'flap', x: c.x, z: c.z }); X.sfx({ t: 'caw', k: 0, x: c.x, z: c.z }); X.say('You', X.pick(['Arre! Mera vada pav!', 'Oye kauwe! Wapas la!', 'Bees rupaye ud gaye. Literally.']), 3); X.toast('A crow took your vada pav. Mumbai rule: eat first, admire the view later.', 5200); X.Sec.deed?.('crow'); } } }
    else if (c.st === 'away') { if (fly(c, dt, 8.5) < .1) { c.st = 'off'; c.has = 0; c.y = -50; c.t = rn(9, 16); thief = null; idleT = 0; } }
  }
  if ((cawT -= dt) < 0 && !out) { cawT = food ? rn(1.2, 2.6) : rn(5, 14); const c = crows.find(c => c.st === 'sit'); if (c) X.sfx({ t: 'caw', k: Math.random() * 3 | 0, x: c.x, z: c.z }, .8); }
}
// ---- cows
const mid = (x, z, e) => { let b = 1e9, q = [x, z]; const P = e.pts; for (let i = 0; i < P.length - 1; i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], u = clamp(((x - P[i][0]) * dx + (z - P[i][1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), qx = P[i][0] + dx * u, qz = P[i][1] + dz * u, d = hy(x - qx, z - qz); if (d < b) { b = d; q = [qx, qz]; } } return q; };
function cattle(dt, t, pl) {
  cows ||= S.cars.filter(c => c.k === 'cow').map(c => ({ c, hx: c.x, hz: c.z, hy: c.yaw, st: 'graze', t: 0 })); cowT -= dt;
  if (cowT < 0 && herd.length < 2 && !X.inside) { cowT = rn(14, 30); let b = null, bd = 85; for (const o of cows) { if (o.st !== 'graze' || o.c.loose || o.c.fell) continue; const d = hy(o.c.x - pl.x, o.c.z - pl.z); if (d < bd && d > 9) { bd = d; b = o; } } if (b) { const inf = {}; M.road(b.c.x, b.c.z, inf); if (inf.e && !inf.e.metro) { const q = mid(b.c.x, b.c.z, inf.e), k = rn(.15, .6); b.tx = lerp(q[0], b.c.x, k); b.tz = lerp(q[1], b.c.z, k); b.far = [q[0] * 2 - b.hx, q[1] * 2 - b.hz]; b.st = 'out'; b.t = 0; herd.push(b); } } }
  for (let i = herd.length - 1; i >= 0; i--) { const o = herd[i], c = o.c; o.t += dt; const go = (x, z, v) => { const a = x - c.x, b = z - c.z, d = hy(a, b); if (d > .15) { c.x += a / d * v * dt; c.z += b / d * v * dt; let y = Math.atan2(a, b) - c.yaw; c.yaw += Math.atan2(Math.sin(y), Math.cos(y)) * Math.min(1, dt * 1.6); c.pit = Math.sin(t * 7) * .012; c.roll += v * dt; } else c.pit = 0; return d; };
    if (c.loose || c.fell) { herd.splice(i, 1); o.st = 'graze'; continue; }
    if (o.st === 'out') { if (go(o.tx, o.tz, .6) < .2) { o.st = 'block'; o.t = 0; o.stay = rn(20, 38); if (X.near(c, 40)) X.sfx({ t: 'moo', x: c.x, z: c.z }); } }
    else if (o.st === 'block') { c.pit = Math.sin(t * .8) * .01; if (o.t > o.stay) { o.st = 'home'; if (Math.random() < .5) { o.hx = o.far[0]; o.hz = o.far[1]; } } else if (Math.random() < dt * .08 && X.near(c, 30)) X.sfx({ t: 'moo', x: c.x, z: c.z }); }
    else if (o.st === 'follow') { const d = hy(pl.x - c.x, pl.z - c.z); if (d > 2.4) go(pl.x, pl.z, 1.15); else c.pit = 0; if (o.t > 22 || d > 30) { o.st = 'graze'; o.hx = c.x; o.hz = c.z; herd.splice(i, 1); X.sfx({ t: 'moo', x: c.x, z: c.z }); } }
    else if (go(o.hx, o.hz, .7) < .2) { o.st = 'graze'; c.pit = 0; herd.splice(i, 1); } }
}
export function find(pl) {
  if (pl.car || pl.ride || X.inside || !cows) return null; for (const o of cows) { const c = o.c, d = hy(c.x - pl.x, c.z - pl.z); if (d > 3) continue; if (pl.hold > 0 && !pl.food && o.st !== 'follow') return { t: 'Offer the cow your vada pav', f: () => { pl.hold = 0; if (!herd.includes(o)) herd.push(o); o.st = 'follow'; o.t = 0; X.sfx({ t: 'moo', x: c.x, z: c.z }); X.sfx({ t: 'munch' }); X.say('Cow', 'Mmmooo. (Aur hai?)', 3); X.toast('She will follow you for a while. Lead her off the road.'); } };
    if (o.st === 'block' || o.st === 'out') return { t: 'Shoo the cow', f: () => { pl.act = 'signal'; setTimeout(() => { if (pl.act === 'signal') pl.act = ''; }, 1300); if (Math.random() < .55) { o.st = 'home'; X.sfx({ t: 'moo', x: c.x, z: c.z }); X.say('You', X.pick(['Chal chal! Hurr!', 'Gau mata, please. Signal green hai.']), 2.5); } else X.say('Cow', X.pick(['...', '(chews slowly, looking at you)', 'Mmm. (nahi.)']), 3); } }; } return null;
}
// ---- the sea coming over the wall
function sea(dt, t, pl) {
  if (soak > 0) { soak = Math.max(0, soak - dt / 26); X.Wear.tint('sea', [.2, .23, .27], soak * .55); }
  const edge = !M.isBeach(pl.z) && pl.x - M.coast(pl.z) < 75 && pl.z > M.B.z0 + 10 && pl.z < M.B.z1 - 10; if (wx.rain > .35 && edge && !X.inside && (waveT -= dt) < 0) { waveT = rn(4.5, 10); const z = pl.z + rn(-46, 46) + (pl.vz || 0) * 2; if (!M.isBeach(z)) { waves.push({ z, x: M.coast(z) + .4, t: 0, s: rn(.7, 1.3), hit: 0 }); X.sfx({ t: 'wave', x: M.coast(z), z }, 1); } }
  for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i], t0 = w.t; w.t += dt; if (t0 < .45 && w.t >= .45) { const n = (X.low ? 260 : 520) * w.s | 0; for (let k = 0; k < n; k++) { const u = rn(-1, 1), z = w.z + u * 5.5 * w.s, f = 1 - u * u * .6, g = .8 + Math.random() * .25; X.Fx.dust.add(M.coast(z) + rn(-.4, .5), rn(.3, 1), z, rn(1.5, 7.5) * w.s * f, rn(5, 11.5) * w.s * f, rn(-1.2, 1.2), rn(1.3, 2.3), rn(.12, .34), g * .82, g * .9, g * .95, .42, 9.8, .25, .35); } for (let k = 0; k < 14; k++) X.Fx.dust.add(w.x + rn(0, 3), rn(1, 4), w.z + rn(-5, 5), rn(1, 3), rn(.5, 2), 0, rn(2, 3.4), rn(1.2, 2.2), .8, .86, .9, .22, .6, .4, 1.2); }
    if (!w.hit && w.t > 1.25) { w.hit = 1; const R = 5.8 * w.s, x1 = w.x + 12 * w.s, inb = o => Math.abs(o.z - w.z) < R && o.x > w.x - 1.5 && o.x < x1; let said = 0; for (const p of S.peds) { if (!p.vis || !inb(p)) continue; if (p.idle) { p.hit = p.hitT = .9 + Math.random() * .01; p.hitF = .5; p.hx = 0; p.hz = -1; } else p.scared = 3; if (!said++ && X.near(p, 16)) X.api.say({ who: p.f ? 'Woman' : 'Man', s: X.pick(['Arre! Poora bheeg gaya!', 'Aai ga! Thanda hai!', 'Phone! Mera phone!', 'Yeh lo, monsoon ka swagat.', 'Chhatri ka kya fayda!']) }); }
      for (const c of S.cars) if (c.on && !c.park && inb(c)) { c.hold = 1.3; c.shake = .7; } for (let k = 0; k < 6; k++) Ph.splash(w.x + rn(1, 10), w.z + rn(-R, R), 1.4, Math.max(.16, wx.flood)); if (inb(pl) && pl.y < 2.5) { soak = 1; if (pl.car) { pl.car.shake = 1; X.say('You', 'Wiper! Wiper kahan hai!', 2.5); } else { pl.hit = pl.hitT = .6 + Math.random() * .01; pl.hitF = .32; pl.hx = 0; pl.hz = -1; X.say('You', X.pick(['Marine Drive ka free shower.', 'Uff! Samundar ne thappad maar diya.', 'Namak swaad anusaar.']), 3); } X.sfx({ t: 'splash' }, 1.6); } }
    if (w.t > 3) waves.splice(i, 1); }
}
export function step(dt, t, pl, inside) { if (!body) return; birds(dt, t, pl, X.night ?? 0); cattle(dt, t, pl); sea(dt, t, pl); }
export function draw(dt, t, pl, cam) {
  let n = 0; bun.visible = false; for (const c of crows) { if (c.st === 'off') continue; eu.set(c.pit || 0, c.yaw, 0, 'YXZ'); m4.compose(v3.set(c.x, c.y, c.z), qt.setFromEuler(eu), one); body.setMatrixAt(n, m4); const f = c.fl ? Math.sin(t * 22 + c.x) * .95 : -1.25; for (const s of [-1, 1]) { ml.makeRotationZ(s * f * (c.fl ? 1 : 1)); ml.setPosition(s * .045, .145, .03); if (s < 0) ml.scale(v3.set(-1, 1, 1)); mw.multiplyMatrices(m4, ml); wing.setMatrixAt(n * 2 + (s > 0 ? 0 : 1), mw); } if (c.has) { bun.visible = true; bun.position.set(c.x + Math.sin(c.yaw) * .3, c.y + .12, c.z + Math.cos(c.yaw) * .3); } n++; }
  body.count = n; wing.count = n * 2; body.visible = wing.visible = n > 0; if (n) { body.instanceMatrix.needsUpdate = true; wing.instanceMatrix.needsUpdate = true; }
}
export const debug = () => ({ crows, cows, herd, waves, idleT, wave: () => { waveT = 0; } });
