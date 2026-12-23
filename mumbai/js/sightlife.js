// The landmarks' painted boards and the people round them: queues, commuters, sellers, guards, people with nothing to do. The buildings are in sights.js.
// One small troupe serves every place: whoever is nearest the player gets it, and nothing at all runs when no landmark is near.
import { THREE, Geo } from './core.js';
import * as M from './map.js';
import * as W from './world.js';
import { boards, folk, lines, marks } from './mason.js';
import { board, face, signMat } from './paint.js';
import { pose } from './poses.js';
const hy = Math.hypot, PI = Math.PI, B = '"Baloo 2", "Mukta", sans-serif', K = '"Mukta", sans-serif', J = '"Josefin Sans", sans-serif', C = '"Cinzel", Georgia, serif';
let X, pool = [], cur = null, on = [], walk = [], sheets = [], tick = 0, chat = 6, home = {};
// a flat board with lines of lettering: [text, font size, y (0 to 1), colour, font, weight]
const plate = (key, w, h, bg, fg, L, edge) => board('s_' + key, w, h, c => { c.fillStyle = bg; c.fillRect(0, 0, w, h); if (edge) { c.strokeStyle = edge; c.lineWidth = Math.max(4, h * .035); c.strokeRect(h * .05, h * .05, w - h * .1, h - h * .1); } for (const [s, z, y, col, f, wt] of L) { c.fillStyle = col || fg; c.font = `${wt || 800} ${z}px ${f || B}`; c.fillText(s, w / 2, y * h, w - h * .16); } });
const led = (key, a, b, t) => board('s_' + key, 512, 72, (c, w, h) => { c.fillStyle = '#0b0805'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff9a1f'; c.font = `800 50px ${K}`; c.textAlign = 'left'; c.fillText(a, 14, h * .56, 330); c.textAlign = 'right'; c.fillStyle = b === 'LATE' || b[0] === '?' ? '#ff4a2a' : '#6fe04a'; c.fillText(b, w - 14, h * .56, 150); c.fillStyle = 'rgba(8,6,4,.5)'; for (let i = 0; i < w; i += 4) c.fillRect(i, 0, 1, h); for (let i = 0; i < h; i += 4) c.fillRect(0, i, w, 1); });
const YE = '#f4c51c', INK = '#17140e', NAVY = '#17306b', PAPER = '#f4efe0';
const PAINT = {
  hill() { plate('hill', 420, 260, NAVY, '#fff', [['गिल्बर्ट हिल', 60, .19], ['GILBERT HILL', 44, .39, '#ffd23a', K], ['Age: 6.6 crore years. Please do', 22, .58, '', K, 600], ['not carve your name, it has', 22, .69, '', K, 600], ['seen bigger things than you.', 22, .8, '', K, 600]], '#fff'); },
  station() {
    plate('andheri', 1000, 200, YE, INK, [], INK); board('s_andheri', 1000, 200, (c, w, h) => { c.fillStyle = YE; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 7; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = INK; c.font = `800 104px ${K}`; c.fillText('ANDHERI', w * .5, h * .56, 400); c.font = `800 92px ${B}`; c.fillText('अंधेरी', w * .17, h * .55, 260); c.font = `800 86px "Noto Sans Gujarati", "Gujarati Sangam MN", "Kohinoor Gujarati", "Nirmala UI", "Shruti", ${B}`; c.fillText('અંધેરી', w * .83, h * .54, 260); });
    plate('western', 760, 56, '#7a1f1a', '#fff4dc', [['अंधेरी पश्चिम  ·  ANDHERI WEST  ·  प्रवेश  ENTRY', 34, .56]]); plate('tickets', 760, 66, '#0f4a94', '#fff', [['तिकीट खिडक्या  TICKET WINDOWS  टिकट', 42, .56]]);
    [['1  LUNCH TIME', '#b3160f'], ['2  OPEN', '#0f6b3a'], ['3  OPEN (SLOWLY)', '#0f6b3a'], ['4  GO TO 1', '#b3160f']].forEach(([s, c], i) => plate('tkt' + i, 260, 62, c, '#fff', [[s, 34, .56, '', K]]));
    [['VADA PAV VIDYAPEETH', 'graduates daily', '#c8321e', '#ffe9b0'], ['CHARGER KATTA', 'cover, cable, sympathy', '#17306b', '#ffd23a'], ['PLATFORM ZERO JUICE', 'no train ever stops here', '#2f7a3a', '#fff6d8'], ['8.11 KA NASHTA', 'eat before the crush', '#e07a1e', '#2a140a'], ['CHHUTTA NAHIN HAI', 'general stores', '#6b2f7a', '#ffe0f0']].forEach(([a, b, c, f], i) => plate('ash' + i, 420, 92, c, f, [[a, 44, .4], [b, 22, .8, '', K, 600]], f));
    led('led0', '8.11 VIRAR FAST', 'LATE'); led('led1', '8.14 CHURCHGATE', '2 min'); led('led2', '8.19 BORIVALI SLOW', '?? min'); led('led3', 'ALL TRAINS', 'FULL'); plate('pf1', 200, 200, '#12356e', '#fff', [['1', 130, .42, '', K], ['फलाट  PLATFORM', 24, .86, '#ffd23a']]); plate('autos', 320, 100, NAVY, '#fff', [['रिक्षा स्टँड  AUTO STAND', 30, .32], ['Bandra? No. Juhu? No. Borivali? Get in.', 17, .72, '#ffd23a', K, 600]], '#fff');
    plate('fob', 300, 70, '#fff', '#b3160f', [['पूर्व बंद  EAST SIDE CLOSED', 24, .36], ['(the lift is also resting)', 17, .74, '#17181a', K, 600]], '#b3160f'); plate('fobt', 380, 112, '#0f6b3a', '#fff', [['पादचारी पूल  FOOTBRIDGE', 32, .34], ['use this and live long enough to be late', 18, .74, '#ffe9a8', K, 600]], '#fff'); }
};
const SAY = {
  hill: [['Kid', 'Upar se mera ghar dikhta hai! Aur mummy ko main!'], ['Aunty', 'Sixty metres. Roz do baar. Gym kyun jaoon?'], ['Uncle', 'Dinosaur ke time ka patthar hai. Rent tab bhi zyada tha.'], ['Pujari', 'Dheere chadho. Pahaad kahin nahi ja raha.'], ['Neighbour', 'Tourist? Seedha jaao, bakri ke baad left, phir bas upar, upar, upar.']],
  station: [['Announcement', 'Kripya dhyaan dijiye. 8.11 ki Virar fast aaj 8.11 ko nahi aayegi.'], ['Ticket window', 'Chhutta! Chhutta do! Paanch sau ka note toh main bhi le aata.'], ['Commuter', 'Hato hato hato, train aa gayi! Nahi aayi? Phir bhi hato.'], ['Auto driver', 'Kahan? Nahi. Kahan? Nahi. Main yahan khada hoon, jaata kahin nahi.'], ['Newspaper man', 'Aaj ka paper, kal ki khabar!'], ['Guard', 'Metal detector bajta rehta hai. Hum samajhte hain, music hai.']]
};
export function init(x) {
  X = x; for (const id in PAINT) PAINT[id]();
  // one sheet of boards for each place; it is asleep unless the player is in the neighbourhood
  const at = {}; for (const [key, bx, y, z, r, w, h, e] of boards) { const id = nearest(bx, z); (at[id] ||= new Geo()); face(at[id], 's_' + key, bx, y, z, r, w, h, e); } for (const id in at) { const p = M.place[id], m = new THREE.Mesh(at[id].build(), signMat()); m.receiveShadow = true; m.visible = false; W.scene.add(m); sheets.push({ m, x: p.x, z: p.z }); } boards.length = 0;
  const need = Math.max(0, ...Object.keys(folk).map(id => folk[id].length + (lines[id] || []).reduce((a, l) => a + l.n, 0))); for (let i = 0; i < Math.min(X.low ? 18 : 40, need); i++) { const p = X.cast(1); if (!p) break; p.vis = 0; pool.push(p); }
  for (const id of new Set([...Object.keys(folk), ...Object.keys(lines)])) home[id] = M.place[id];
}
const nearest = (x, z) => { let b = null, bd = 1e9; for (const id of new Set([...Object.keys(folk), ...Object.keys(lines)])) { const p = M.place[id], d = hy(p.x - x, p.z - z); if (d < bd) { bd = d; b = id; } } return b; };
const dressed = (p, o) => { X.dress(p, o.look, o.cols); p.act = o.act || ''; p.P = null; p.pose = null; p.grab = null; p.sp = 0; p.keep = 1; p.kid = o.look === 23 || o.look === 24 ? 1 : 0; p.size = p.kid ? .95 : p.f ? .92 : .96; p.vis = 1; if (o.pose) { const j = o.pose === 'rail0' ? 'rail' : o.pose; p.act = 'pose'; p.P = pose(j, p.row % 3); if (j === 'rail') p.P.set?.(1.12); } };
function enter(id) { // the troupe changes clothes and takes up its places
  cur = id; on.length = walk.length = 0; let n = 0; const F = folk[id] || [], L = lines[id] || []; for (const p of pool) p.vis = 0; if (!id) return; const nw = L.reduce((a, l) => a + l.n, 0), keep = Math.max(pool.length - nw, pool.length * .5 | 0);
  for (const o of F) { if (n >= Math.min(keep, pool.length)) break; const p = pool[n++]; dressed(p, o); p.x = o.x; p.z = o.z; p.yaw = o.yaw; p.y = o.y !== undefined ? o.y + .15 : W.height(o.x, o.z, 1); if (o.up) p.y += o.up; p._y0 = o.yaw; on.push(p); }
  for (const l of L) { if (!l.len) { l.len = [0]; for (let i = 1; i < l.pts.length; i++) l.len.push(l.len[i - 1] + hy(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1])); } for (let i = 0; i < l.n; i++) { if (n >= pool.length) return; const p = pool[n++]; dressed(p, { look: l.looks[i % l.looks.length], act: i % 4 === 1 ? 'phone' : '' }); const w = { p, l, d: (i + .5 * Math.random()) / l.n * l.len[l.len.length - 1], v: (l.v || 1.3) * (.88 + Math.random() * .24), o: (Math.random() - .5) * 1.3 }; place(w, 1); walk.push(w); } }
}
function place(w, first) { const { p, l } = w, E = l.len; let i = 1; while (i < E.length - 1 && w.d > E[i]) i++; const a = l.pts[i - 1], b = l.pts[i], t = (w.d - E[i - 1]) / (E[i] - E[i - 1]), dx = b[0] - a[0], dz = b[1] - a[1], q = hy(dx, dz), x = a[0] + dx * t + dz / q * w.o, z = a[1] + dz * t - dx / q * w.o, y = Math.atan2(dx, dz); p.x = x; p.z = z; if (first) { p.yaw = y; p.y = W.height(x, z, 1.4); } else p.yaw += Math.atan2(Math.sin(y - p.yaw), Math.cos(y - p.yaw)) * .12; }
export function step(dt, t, pl, inside) {
  if (--tick < 0) { tick = 24; let b = null, bd = 118; if (!inside) for (const id in home) { const p = home[id], d = Math.max(0, Math.abs(pl.x - p.x) - p.hw, Math.abs(pl.z - p.z) - p.hd) + (id === cur ? -12 : 0); if (d < bd && d < 80) { bd = d; b = id; } } if (b !== cur) enter(b); for (const s of sheets) s.m.visible = !inside && hy(pl.x - s.x, pl.z - s.z) < 260; }
  if (!cur || inside) return;
  for (const w of walk) { const p = w.p, near = hy(pl.x - p.x, pl.z - p.z); if (near < .95 && !pl.car) { p.sp += (0 - p.sp) * Math.min(1, dt * 9); w.o += (w.o > 0 ? 1 : -1) * dt * .6; if (Math.abs(w.o) > 2.2) w.o *= .5; w.d += w.v * dt * .3; } else { w.d += w.v * dt; p.sp += (w.v - p.sp) * Math.min(1, dt * 6); } if (w.d >= w.l.len[w.l.len.length - 1]) { w.d = 0; w.o = (Math.random() - .5) * 1.3; place(w, 1); } else place(w); if (((tick + p.row) & 7) === 0) p.y = W.height(p.x, p.z, p.y + .4); }
  if ((chat -= dt) < 0) { chat = 12 + Math.random() * 14; const L = SAY[cur], c = L && L[Math.random() * L.length | 0]; if (c && on.some(p => hy(p.x - pl.x, p.z - pl.z) < 26)) X.say(c[0], c[1], 3.4); }
}
export function draw(dt, t, pl, cam) { if (!cur || X.inside) return; for (const p of on) { if (hy(p.x - cam.position.x, p.z - cam.position.z) > 90) continue; if (p.act === 'hips' && hy(pl.x - p.x, pl.z - p.z) < 3.5) X.face(p, pl.x, pl.z, dt, 3); if (p.act === 'pose' && p.P.tick) p.P.tick(t + p.row); X.show(p, cam, dt, t); } for (const w of walk) if (hy(w.p.x - cam.position.x, w.p.z - cam.position.z) < 90) X.show(w.p, cam, dt, t); }
export const find = () => null, debug = () => ({ cur, pool: pool.length, on: on.length, walk: walk.length, folk, lines, marks, used: X.used });
