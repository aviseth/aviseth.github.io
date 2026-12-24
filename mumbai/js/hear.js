// What there is to hear around the player: the engines that go past, the neighbourhood by hour and by district, what is underfoot, and how the place itself sounds. sound.js makes the noises, this file decides.
import * as A from './sound.js';
import * as S from './sim.js';
import * as M from './map.js';
import * as Dd from './dadar.js';
import { isTwo } from './drive.js';
import { wx } from './quirks.js';
const hy = Math.hypot, R = Math.random, rn = (a, b) => a + R() * (b - a), HOME = { Dadar: 1, Prabhadevi: 1, Kalbadevi: 1, Khar: 1, 'Bandra West': 1, Juhu: 1, 'Andheri West': 1 }, FOOD = { 'Juhu Beach': 2, Dadar: 1, 'Andheri West': 1, 'Marine Drive': 1, Kalbadevi: 1 };
let X, pass = [], near = [], pickT = 0, moveT = 0, lifeT = 3, lookT = 0, sayT = 12, area = '', P = {}, was = null;
export function init(x) { X = x; }
const side = (dx, dz, d, y) => Math.max(-1, Math.min(1, (-dx * Math.cos(y) + dz * Math.sin(y)) / (d || 1))) * Math.min(1, d / 5);
const sound = (e, v, a, d) => { const y = X.api.yaw(); A.play(e, v, side(Math.sin(a) * d, Math.cos(a) * d, d, y), d); };
// the nearest few engines keep their voices; a voice changes hands only when its vehicle has gone
function engines(dt, pl, shut) {
  const N = X.low ? 2 : 4; if (!pass.length) { if (!A.rig()) return; for (let i = 0; i < N; i++) pass.push({ m: new A.Motor(() => A.rig()[3]), c: null, d: 0, v: 0, off: 0 }); }
  if ((pickT -= dt) < 0) { pickT = .3; near.length = 0; if (shut !== 2) for (const c of S.movers) { if (!c.on || c.fell || c.mine || c === pl.pax) continue; const d = hy(c.x - pl.x, c.z - pl.z); if (d < 42) { c.hd = d - (c.k === 'bus' ? 5 : 0); near.push(c); } } near.sort((a, b) => a.hd - b.hd); near.length = Math.min(near.length, N); for (const q of pass) if (q.c && !near.includes(q.c)) q.c = null; for (const c of near) if (!pass.some(q => q.c === c)) { const k = A.motorOf(c.k, c.K.id); if (!k) continue; const q = pass.find(q => !q.c && q.m.k === k) || pass.find(q => !q.c); if (q) { q.c = c; q.k = k; q.d = hy(c.x - pl.x, c.z - pl.z); q.v = c.v; q.off = 0; } } }
  if ((moveT += dt) < .05) return; const y = X.api.yaw(); for (const q of pass) { const c = q.c; if (!c) { if (q.m.k) { q.m.set(q.m.k, 0, 0, 0); if ((q.off += moveT) > 4) { q.m.wear(null); q.off = 0; } } continue; } const dx = c.x - pl.x, dz = c.z - pl.z, d = hy(dx, dz, (c.y || 0) - pl.y), app = (q.d - d) / moveT, gas = Math.max(0, Math.min(1, (c.v - q.v) / moveT * .4 + .15)); q.d = d; if (q.v > 1.2 && c.v <= .5 && c.k === 'bus' && !q.hiss) { q.hiss = 1; A.play({ t: 'air' }, .5 / (1 + d / 9), side(dx, dz, d, y), d); } if (c.v > 2) q.hiss = 0; q.v = c.v; q.m.set(q.k, A.revs(q.k, c.v), gas, .85 / (1 + (d / 5.5) ** 2) * (shut ? .5 : 1), side(dx, dz, d, y) * .9, d, 1 + Math.max(-.12, Math.min(.12, app / 300))); } moveT = 0;
}
// [what, how likely, nearest, furthest, loudness] for this hour and this district
function life(h, pl) {
  const day = h > 6 && h < 21, home = HOME[area] || 0, dry = wx.rain < .25, L = [['horn', day ? 3 : h > 21 ? 1.4 : .4, 40, 120, 1]]; const add = (...q) => q[1] > 0 && L.push(q);
  if (dry) { add('sparrow', h > 5.8 && h < 10.5 ? 2.2 : h > 10 && h < 18 ? .8 : 0, 6, 22, .8); add('koel', h > 5 && h < 9 ? .5 : 0, 25, 70, .9); add('hammer', h > 10 && h < 18 ? .4 : 0, 30, 80, .8); add('gull', day && pl.x > M.coastE(pl.z) - 60 ? .7 : 0, 12, 45, .6); }
  add('cooker', home && (h > 7 && h < 9.5 || h > 18.5 && h < 21) ? .7 : 0, 12, 40, .5); add('tawa', h > 16.5 && h < 23.5 ? .5 * (FOOD[area] || .2) : 0, 8, 25, .5); add('tring', h > 6 && h < 20 ? .5 : 0, 9, 30, .6); add('bark', h > 22 || h < 5.5 ? .9 : .12, 30, 90, .8); add('call', home && (h > 7 && h < 12 || h > 16 && h < 19) ? .45 : 0, 22, 55, .5);
  let sum = 0; for (const q of L) sum += q[1]; let r = R() * sum; for (const q of L) if ((r -= q[1]) <= 0) { const d = rn(q[2], q[3]); sound({ t: q[0], k: S.movers.length ? S.movers[R() * S.movers.length | 0].k : 'auto' }, q[4] / (1 + d * d * .0016), R() * 6.283, d); break; } lifeT = rn(1.4, 4.6) * (day ? 1 : 1.9);
}
export function step(dt, t, pl, inside) {
  const h = X.api.clock() / 60 % 24, plat = !inside && Dd.onPlat(pl), shut = inside ? inside.open ? 1 : 2 : plat || pl.ride && pl.ride.k !== 'hang' ? 1 : 0;
  if ((lookT -= dt) < 0) { lookT = .25; area = M.area(pl.x, pl.z); const c = pl.car, sand = !inside && pl.x < M.coast(pl.z) && pl.y < 1, o = M.place.oval, a = M.place.azadm, on = p => p && Math.abs(pl.x - p.x) < p.hw && Math.abs(pl.z - p.z) < p.hd; Object.assign(P, { hour: h, shut, cab: c && !isTwo(c) && c.k !== 'auto' && c.k !== 'cart' ? 1 : 0, hall: inside ? pl.ride ? .2 : pl.room === 'the metro' || inside.open ? .8 : .3 : plat ? .6 : 0, tin: c && !isTwo(c) || pl.pax ? .9 : HOME[area] ? .45 : .2, wet: Math.max(wx.wet || 0, wx.flood > .02 ? 1 : 0), surf: pl.ride ? 'metal' : inside || plat || pl.y > 1.2 ? 'tile' : sand ? 'sand' : on(o) || on(a) ? 'grass' : M.road(pl.x, pl.z) < 0 ? 'road' : 'pave' }); A.place(P); }
  if (A.muted) return; engines(dt, pl, shut); if (!inside && !pl.ride && (lifeT -= dt) < 0) life(h, pl);
  if (plat || pl.room === 'the metro' && !pl.ride) { if ((sayT -= dt) < 0) { sayT = rn(26, 55); A.play({ t: plat ? 'chime' : 'ding' }, .7, 0, 12); A.play({ t: 'tannoy', late: 1.5 }, .5, rn(-.5, .5), 18); } } else sayT = Math.min(sayT, 9);
  if (was !== pl.car) { was = pl.car; pickT = 0; } }
export const debug = () => ({ pass, near, P, area });
