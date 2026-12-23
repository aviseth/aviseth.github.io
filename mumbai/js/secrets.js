// Thirty small Mumbai things hidden around the city. Walk into one to pocket it; the map circles where to look next.
import { THREE, Geo } from './core.js';
import * as M from './map.js';
import * as W from './world.js';
import { spots } from './landmarks.js';
import * as Cf from './cafe.js';
const hy = Math.hypot, KEY = 'mumbai-secrets'; let X, got = [], L = [], geo, chime = 0, shownAt = -1;
// where: p place centre plus [dx,dz]; s the arrival spot of a place plus offset; a absolute; room: inside a place that hides the city, with the door for the map
const LIST = [
  ['A 1911 foundation coin', 'under the Gateway arch', { p: 'gateway', d: [0, 0] }],
  ['A pebble 66 million years old', 'at the foot of Gilbert Hill', { s: 'hill', d: [1.2, 1.2], up: 3 }],
  ['A string of jasmine left by the tide', 'out on the Haji Ali causeway', { s: 'haji', d: [-30, 0] }],
  ['A toll receipt nobody asked for', 'where the Sea Link leaves the land', { s: 'sealink', d: [-5, 4] }],
  ['One pearl from the Queen’s Necklace', 'on the Marine Drive wall, at the south end', { a: [M.coast(548) + .62, 548], y: .95 }],
  ['A bhelpuri cone that survived the sea', 'where Juhu beach meets the water, far north', { a: [M.coast(-664) - 58, -664] }],
  ['The shirt button every dhobi has lost once', 'among the washing at Dhobi Ghat', { p: 'dhobi', d: [-9, 4] }],
  ['A genuine fake Rolax certificate', 'behind a stall on Colaba Causeway', { stall: 4 }],
  ['The secret lasun chutney recipe', 'behind the vada pav stall by Eros', { vp: [-96, 335] }],
  ['A wish somebody threw in', 'a few steps from Flora Fountain', { s: 'flora', d: [2.5, -2] }],
  ['A minute the clock tower dropped', 'at the foot of Rajabai Tower', { s: 'univ', d: [2.6, 1] }],
  ['A library slip, overdue since 1894', 'on the Asiatic Library steps', { s: 'townhall', d: [9, 0], up: 12 }],
  ['A platform ticket, punched twice', 'by the grand doors of CSMT', { s: 'csmt', d: [2.4, 2] }],
  ['A pothole complaint stamped “under process”', 'on the BMC doorstep', { s: 'bmc', d: [-2, -2.4] }],
  ['The first Alphonso of the season', 'in the lane beside Crawford Market', { s: 'market', d: [-4, 14] }],
  ['A slip that says “next date”', 'outside the High Court', { s: 'court', d: [2.4, -2] }],
  ['One lucky share certificate', 'in the shadow of the Stock Exchange', { s: 'bse', d: [-10, -4] }],
  ['A tiny bronze nobody catalogued', 'in the museum garden', { s: 'csmvs', d: [12, 6] }],
  ['A silver teaspoon (return it later)', 'on the sea side of the grand old hotel', { s: 'taj', d: [6, 12] }],
  ['A marigold fallen from a garland', 'by the flower sellers at Siddhivinayak', { s: 'siddhi', d: [3, 7] }],
  ['A candle from the Bandra fair', 'on the way up to Mount Mary', { s: 'mary', d: [3, -5] }],
  ['A peacock feather', 'in the ISKCON garden', { p: 'iskcon', d: [22, 28] }],
  ['A ticket stub with an Irish coffee stain', 'at Prithvi Theatre', { s: 'prithvi', d: [4, -5] }],
  ['The 8:11 Virar Fast season pass', 'outside Dadar station', { s: 'dadar', d: [-5, 8] }],
  ['An Aqua Line token, still cold from the AC', 'down in the metro', { room: 'the metro', door: 'dnnagar', q: [43.2, -59.1, 58.5] }],
  ['The ball from that six', 'in the stand at Wankhede', { room: 'Wankhede', door: 'wankhede', q: [-56, -53.9, 139.35] }],
  ['Rule number nine, unwritten', 'inside Café Kohinoor', { room: 'Café Kohinoor', door: 'regal', q: [64.9, -59.05, -55.2] }],
  ['Last year’s manja spool', 'up on a kite terrace', { roof: 0 }],
  ['A cut kite that came down here', 'up on another kite terrace', { roof: 1 }],
  ['The treasure of the gaddha', 'at the bottom of a pothole. Yes, really', { hole: [-150, 330] }]];
export const TOTAL = LIST.length, count = () => got.reduce((a, b) => a + (b ? 1 : 0), 0);
const save = () => { try { localStorage.setItem(KEY, got.map(v => v ? 1 : 0).join('')); } catch { } };
function place(o) { // settle a spec into a point a person can walk to
  let x, z, y; if (o.a) [x, z] = o.a; else if (o.p) { const p = M.place[o.p]; x = p.x + o.d[0]; z = p.z + o.d[1]; } else if (o.s) { const s = spots[o.s] || [M.place[o.s].x, M.place[o.s].z, 0]; x = s[0] + o.d[0]; z = s[1] + o.d[1]; } else if (o.vp) { let b = null, bd = 1e9; for (const s of W.stalls) { const d = hy(s.x - o.vp[0], s.z - o.vp[1]); if (d < bd) { bd = d; b = s; } } x = b.x - Math.sin(b.yaw) * 1.9; z = b.z - Math.cos(b.yaw) * 1.9; if (M.road(x, z) < .3) { x = b.x + Math.sin(b.yaw) * 1.9; z = b.z + Math.cos(b.yaw) * 1.9; } } else if (o.hole) { let b = null, bd = 1e9; for (const h of M.holes) { const d = hy(h.x - o.hole[0], h.z - o.hole[1]); if (d < bd && !h.mark) { bd = d; b = h; } } return { x: b.x, z: b.z, y: -1.15, hole: 1 }; } else if (o.room) return { x: o.q[0], y: o.q[1], z: o.q[2], room: o.room, door: o.door };
  else if (o.stall !== undefined || o.roof !== undefined) return null; const q = { x, z }, h = W.height(x, z, o.up || 1); for (let i = 0; i < 3; i++) W.collide(q, .45, h); return { x: q.x, z: q.z, y: o.y ?? W.height(q.x, q.z, (o.up || 1)) + .85 };
}
export function init(x) {
  X = x; try { const s = localStorage.getItem(KEY) || ''; got = LIST.map((_, i) => s[i] === '1'); } catch { got = LIST.map(() => false); }
  const g = new Geo(); g.T(); for (let i = 0; i < 3; i++) { g.col('#e8c04a').mat(.22, .95, 0, .25).lathe(0, 0, [[0, -.15 + i * .1], [.085, -.15 + i * .1], [.092, -.14 + i * .1], [.092, -.065 + i * .1], [.085, -.055 + i * .1], [0, -.055 + i * .1]], 16); } g.lathe(0, 0, [[.092, .15], [.07, .175], [0, .18]], 16); g.col('#d9a92e').mat(.3, .9, 0, .2); for (const s of [-1, 1]) g.rod([s * .1, -.14, 0], [s * .1, .2, 0], .008, 5); g.rod([-.1, .2, 0], [.1, .2, 0], .008, 5); geo = g.build();
  LIST.forEach((q, i) => { const o = { i, n: q[0], w: q[1], spec: q[2], pos: null, m: null }; L.push(o); });
}
// stalls and terraces are known only once their own files have run; places settle on first use
function ready() { for (const o of L) { if (o.pos || got[o.i]) continue; const s = o.spec; if (s.stall !== undefined) { const q = X.stallBack?.(s.stall); if (q) o.pos = { x: q[0], z: q[1], y: 1 }; } else if (s.roof !== undefined) { const q = X.roofSpot?.(s.roof); if (q) o.pos = { x: q[0], y: q[1] + .9, z: q[2] }; } else o.pos = place(s); if (!o.pos) continue; const m = o.m = new THREE.Mesh(geo, W.mats.solid); m.position.set(o.pos.x, o.pos.y, o.pos.z); m.visible = false; m.castShadow = true; if (!o.pos.room) m.layers.set(1); W.scene.add(m); } }
function take(o) {
  got[o.i] = true; save(); o.m.visible = false; const n = count(); X.sfx({ t: 'secret' }); X.Purse.earn(100, 'secret'); X.shout(`Secret ${n} of ${TOTAL}`); X.toast(`${o.n}. Found ${o.w}.`, 6500); for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 2.5; X.Fx.glow.add(o.pos.x, o.pos.y, o.pos.z, Math.sin(a) * v, 1 + Math.random() * 3, Math.cos(a) * v, .9 + Math.random() * .6, .09, 1.6, 1.1, .3, 1, 4, 1.5); }
  if (n === 10) setTimeout(() => { X.Wear.give('darshan'); X.Purse.earn(1000, 'ten secrets'); X.toast('Ten secrets. A Mumbai Darshan cap is yours, and you are wearing it.', 7000); }, 3200);
  if (n === 20) setTimeout(() => { X.goldKite = 1; X.Purse.earn(2500, 'twenty secrets'); X.toast('Twenty secrets. Your kites are now gold, with glass-coated manja that cuts faster.', 7000); }, 3200);
  if (n === TOTAL) setTimeout(() => { X.Wear.give('pagdi'); X.Purse.earn(10000, 'all thirty'); X.shout('Raja of Bombay!', 5000); X.toast('All thirty. The city has nothing left to hide from you. Wear the pagdi with pride.', 9000); X.salute?.(X.pl.x, X.pl.z); }, 3200);
}
export function step(dt, t, pl, inside) {
  if (!L.length) return; if (!L.ok) { L.ok = 1; ready(); } if ((X.goldKite === undefined) && count() >= 20) X.goldKite = 1; const room = pl.room || ''; let near = 99;
  for (const o of L) { if (!o.m || got[o.i]) continue; const p = o.pos, here = (p.room || '') === room, d = here ? Math.hypot(pl.x - p.x, pl.z - p.z, (pl.y + .9 - p.y) * 1.2) : 999, on = d < 80; if (o.m.visible !== on) o.m.visible = on; if (!on) continue; o.m.rotation.y = t * 1.7 + o.i; o.m.position.y = p.y + Math.sin(t * 2.1 + o.i) * .07; near = Math.min(near, d); if (d < 14 && Math.random() < dt * 5) X.Fx.glow.add(p.x + (Math.random() - .5) * .3, p.y - .1, p.z + (Math.random() - .5) * .3, 0, .5 + Math.random() * .5, 0, 1.1, .05, 1.5, 1.1, .35, 1, -.2, .5); if (d < (p.hole ? 1.6 : 1.15) && !pl.car) take(o); }
  chime -= dt; if (near < 16 && chime < 0) { chime = .7 + near * .16; X.sfx({ t: 'ting' }, .5 - near * .025); }
}
// hint circles for the three nearest things not yet found, each drawn a little off its mark
export function map(x) {
  if (!L.ok) return; const pl = X.pl, U = L.filter(o => !got[o.i] && o.pos).map(o => { const q = o.pos.room ? (o.pos.door === 'regal' && Cf.spotAt() ? [Cf.spotAt().x, Cf.spotAt().z] : spots[o.pos.door] || [M.place[o.pos.door].x, M.place[o.pos.door].z]) : [o.pos.x, o.pos.z]; return { o, x: q[0], z: q[1], d: hy(q[0] - pl.x, q[1] - pl.z) }; }).sort((a, b) => a.d - b.d).slice(0, 3);
  x.save(); for (const u of U) { const a = u.o.i * 2.4, cx = u.x + Math.sin(a) * 16, cz = u.z + Math.cos(a) * 16; x.fillStyle = 'rgba(232,192,74,.3)'; x.strokeStyle = '#8a5a00'; x.lineWidth = 2; x.setLineDash([6, 4]); x.beginPath(); x.arc(cx, cz, 36, 0, 7); x.fill(); x.stroke(); x.setLineDash([]); x.fillStyle = '#5a3a00'; x.font = '800 30px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', cx, cz + 2); }
  x.resetTransform(); const w = x.canvas.width, T = [`Secrets: ${count()} of ${TOTAL}`, ...U.map(u => `Look ${u.o.w}`)]; x.font = '700 40px Mukta, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'top'; const bw = Math.min(w - 40, Math.max(...T.map(s => x.measureText(s).width)) + 36); x.fillStyle = 'rgba(9,28,35,.86)'; x.fillRect(20, 20, bw, 30 + T.length * 52); T.forEach((s, i) => { x.fillStyle = i ? '#f2ead6' : '#e8c04a'; x.fillText(s, 38, 36 + i * 52, bw - 30); }); x.restore();
}
export const debug = () => L, grant = i => { const o = L[i]; if (o && o.m && !got[o.i]) take(o); }, wipe = () => { got = got.map(() => false); save(); };
