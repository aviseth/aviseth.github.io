// What the player has bought and put on: shirt colours, and hats, glasses, earrings, a watch and a jhola that ride on the body's bones.
import { THREE, Geo } from './core.js';
import { scene, mats } from './world.js';
import * as S from './sim.js';
import { TW } from './people.js';
const PI = Math.PI, MAXW = 14, FIT = { head: [1.05, .078, -.034, 1.12], eyes: [1, .034, .012, 1], ears: [1, .034, 0, 1] }; /* per slot: size, up, forward, depth */ let X, list = []; const m4 = new THREE.Matrix4();
// The one place that knows how the crowd stores a pose: row r of the bone texture holds a 3x4 matrix a bone, model space to world.
// The one place that knows how the crowd stores a pose. A row holds the body's place, turn and size, then a turn and an offset for each of 30 bones;
// this gives bone b of person p as a matrix from the bind pose to the world. Bones: 5 head, 3 chest, 8 and 15 forearms, 9 and 16 hands (see humans.js).
const qr = (q, x, y, z, o) => { const tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x); o[0] = x + q[3] * tx + q[1] * tz - q[2] * ty; o[1] = y + q[3] * ty + q[2] * tx - q[0] * tz; o[2] = z + q[3] * tz + q[0] * ty - q[1] * tx; return o; }, Q = [0, 0, 0, 1], Rq = [0, 0, 0, 1], cX = [0, 0, 0], cY = [0, 0, 0], cZ = [0, 0, 0], cT = [0, 0, 0], tv = [0, 0, 0];
export function bone(p, b, m) { const D = S.crowd.data, o = p.row * TW * 4, i = o + (3 + b * 2) * 4; for (let k = 0; k < 4; k++) { Q[k] = D[i + k]; Rq[k] = D[o + 4 + k]; } const sx = D[o + 8], sy = D[o + 9], sz = D[o + 10], col = (x, y, z, out) => { qr(Q, x, y, z, tv); return qr(Rq, tv[0] * sx, tv[1] * sy, tv[2] * sz, out); }; col(1, 0, 0, cX); col(0, 1, 0, cY); col(0, 0, 1, cZ); qr(Rq, D[i + 4] * sx, D[i + 5] * sy, D[i + 6] * sz, cT); return m.set(cX[0], cY[0], cZ[0], cT[0] + D[o], cX[1], cY[1], cZ[1], cT[1] + D[o + 1], cX[2], cY[2], cZ[2], cT[2] + D[o + 2], 0, 0, 0, 1); }
const hm = new THREE.Matrix4(); export function hand(p, v, side = 1) { const h = S.crowd.H[p.look][side]; bone(p, side ? 16 : 9, hm); return v.set(h[0], h[1], h[2]).applyMatrix4(hm); }
// cloth colours live in six cells after the bones: skin, top, bottom, two more, each with a strength
const COL = 67; export function dye(p, k, r, g, b, a = 1) { S.crowd.data.set([r, g, b, a], (p.row * TW + COL + k) * 4); }
export const dyes = p => S.crowd.data.slice((p.row * TW + COL) * 4, (p.row * TW + COL + 3) * 4), redye = (p, d) => S.crowd.data.set(d, (p.row * TW + COL) * 4);
// shapes are modelled round a standing body 1.76 tall facing +z; k scales them to the baked player
const ring = (g, x, y, z, r, t, n = 14) => { let p = null; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, q = [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; if (p) g.rod(p, q, t, 5); p = q; } };
const cap = (c, c2) => g => { g.col(c).mat(.8).lathe(0, .005, [[.103, 1.668], [.106, 1.7], [.098, 1.745], [.07, 1.775], [.03, 1.788], [0, 1.79]], 16); g.col(c2).mat(.7).lathe(0, .1, [[0, 1.672], [.085, 1.668], [.09, 1.662], [0, 1.66]], 12, -PI / 2, PI / 2, 1.25); g.col(c2).lathe(0, .005, [[.012, 1.788], [.012, 1.796], [0, 1.798]], 6); };
export const ITEMS = [
  { id: 'cap', n: 'Red cap', slot: 'head', b: 5, make: cap('#b8241c', '#8f1a14') },
  { id: 'straw', n: 'Straw hat', slot: 'head', b: 5, make: g => { g.col('#d9bf7a').mat(.85).lathe(0, .005, [[.21, 1.69], [.2, 1.697], [.108, 1.7], [.102, 1.74], [.095, 1.78], [.06, 1.795], [0, 1.798]], 20); g.col('#5a2f20').mat(.7).lathe(0, .005, [[.106, 1.702], [.104, 1.726]], 20); g.col('#cdb270').mat(.85).lathe(0, .005, [[0, 1.688], [.21, 1.688], [.21, 1.69]], 20); } },
  { id: 'helmet', n: 'Helmet', slot: 'head', b: 5, make: g => { g.col('#d8a21c').mat(.25, .1).lathe(0, 0, [[.118, 1.6], [.126, 1.66], [.124, 1.72], [.108, 1.77], [.07, 1.8], [0, 1.812]], 18, PI * .32, PI * 1.68); g.lathe(0, 0, [[.124, 1.69], [.124, 1.72], [.108, 1.77], [.07, 1.8], [0, 1.812]], 12, -PI * .32, PI * .32); g.col('#17181a').mat(.4).lathe(0, .0, [[.127, 1.688], [.127, 1.7]], 18); g.col('#1d2226').mat(.1, .3).lathe(0, .01, [[.122, 1.63], [.126, 1.69]], 10, -PI * .3, PI * .3); } },
  { id: 'aviator', n: 'Aviators', slot: 'eyes', b: 5, make: g => { for (const s of [-1, 1]) { g.col('#c9a24a').mat(.3, .9); ring(g, s * .034, 1.652, .104, .024, .0022, 12); g.rod([s * .058, 1.658, .102], [s * .082, 1.662, .01], .0022, 4); g.col('#3a4a2c').mat(.08, .7).quad([s * .034 - .02, 1.634, .103], [s * .034 + .02, 1.634, .103], [s * .034 + .02, 1.67, .103], [s * .034 - .02, 1.67, .103]); } g.col('#c9a24a').mat(.3, .9).rod([-.012, 1.662, .106], [.012, 1.662, .106], .0022, 4); } },
  { id: 'wayfarer', n: 'Black shades', slot: 'eyes', b: 5, make: g => { g.col('#111214').mat(.25, .2); for (const s of [-1, 1]) { g.box(s * .035, 1.636, .104, .052, .034, .008, ''); g.rod([s * .06, 1.658, .102], [s * .084, 1.662, .008], .004, 4); } g.box(0, 1.654, .104, .022, .008, .008, ''); } },
  { id: 'jhumka', n: 'Jhumkas', slot: 'ears', b: 5, make: g => { for (const s of [-1, 1]) { g.col('#d9a92e').mat(.3, .9).lathe(s * .088, .012, [[.004, 1.615], [.004, 1.6], [.012, 1.596], [.018, 1.582], [.02, 1.57], [0, 1.572]], 10); g.col('#b8322a').mat(.4).lathe(s * .088, .012, [[0, 1.562], [.006, 1.566], [0, 1.57]], 6); } } },
  { id: 'silver', n: 'Silver jhumkas', slot: 'ears', b: 5, make: g => { for (const s of [-1, 1]) { g.col('#cfd4d8').mat(.25, .9).lathe(s * .088, .012, [[.004, 1.615], [.004, 1.602], [.014, 1.596], [.022, 1.578], [.024, 1.566], [0, 1.568]], 10); g.col('#2f6fa8').mat(.4).lathe(s * .088, .012, [[0, 1.556], [.007, 1.561], [0, 1.566]], 6); } } },
  { id: 'watch', n: 'Gold watch', slot: 'wrist', b: 8, wrist: 1, make: (g, w) => { g.col('#d9a92e').mat(.25, .95).lathe(w[0], w[2], [[.033, w[1] - .012], [.036, w[1]], [.033, w[1] + .012]], 12); g.col('#f4f1e4').mat(.2).box(w[0] + .036, w[1] - .016, w[2], .008, .032, .034, ''); } },
  { id: 'digital', n: 'Digital watch', slot: 'wrist', b: 8, wrist: 1, make: (g, w) => { g.col('#17181a').mat(.6).lathe(w[0], w[2], [[.033, w[1] - .014], [.036, w[1]], [.033, w[1] + .014]], 12); g.col('#9fd0a8').mat(.2, 0, 0, .35).box(w[0] + .037, w[1] - .014, w[2], .008, .028, .03, ''); } },
  { id: 'jhola', n: 'Jhola', slot: 'side', b: 3, make: g => { g.col('#28407a').mat(.9).box(-.19, .86, .02, .07, .27, .25, ''); g.col('#e8dcc0').mat(.9).box(-.228, .93, .02, .004, .12, .17, ''); g.col('#c8551e').box(-.229, .97, .02, .004, .04, .08, ''); g.col('#28407a'); const P = [[-.19, 1.12, .02], [-.13, 1.3, .09], [-.02, 1.43, .11], [.08, 1.49, .06], [.1, 1.5, -.02], [.06, 1.44, -.1], [-.06, 1.3, -.13], [-.17, 1.12, -.04]]; for (let i = 0; i < P.length - 1; i++) g.rod(P[i], P[i + 1], .014, 5); } },
  { id: 'tote', n: 'Mirror-work bag', slot: 'side', b: 3, make: g => { g.col('#a81545').mat(.9).box(-.19, .84, .02, .07, .25, .28, ''); g.col('#e0b040').mat(.3, .8); for (let i = 0; i < 6; i++) g.box(-.228, .88 + (i / 3 | 0) * .09, -.06 + i % 3 * .08, .004, .03, .03, ''); g.col('#a81545').mat(.9); const P = [[-.19, 1.08, .02], [-.13, 1.3, .09], [-.02, 1.43, .11], [.08, 1.49, .06], [.1, 1.5, -.02], [.06, 1.44, -.1], [-.06, 1.3, -.13], [-.17, 1.08, -.04]]; for (let i = 0; i < P.length - 1; i++) g.rod(P[i], P[i + 1], .014, 5); } },
  { id: 'darshan', n: 'Mumbai Darshan cap', slot: 'head', b: 5, prize: 1, make: cap('#f2c21c', '#17181a') },
  { id: 'pagdi', n: 'Raja of Bombay pagdi', slot: 'head', b: 5, prize: 1, make: g => { g.col('#d0701a').mat(.85); for (let i = 0; i < 6; i++) { const y = 1.675 + i * .022, r = .118 - i * i * .0032; g.lathe(.004 * (i % 2 ? 1 : -1), .004, [[r - .012, y - .012], [r, y], [r - .012, y + .014]], 16); } g.lathe(0, .004, [[.085, 1.79], [.05, 1.815], [0, 1.82]], 12); g.col('#d9a92e').mat(.3, .9).lathe(0, .112, [[0, 1.72], [.016, 1.735], [.01, 1.77], [0, 1.8]], 8); g.col('#c8321e').mat(.3).lathe(0, .118, [[0, 1.732], [.007, 1.74], [0, 1.748]], 6); g.col('#d0701a').mat(.85).box(-.06, 1.5, -.1, .07, .2, .012, ''); } }];
export const SHIRTS = [['the white one', '#dfe4e6'], ['Hawaiian orange', '#e8742a'], ['Bollywood pink', '#d6337a'], ['Sea Link blue', '#1f6fb8'], ['Mango yellow', '#e8b820'], ['Chatpata green', '#2f8a4a'], ['Midnight black', '#1b1c20']];
const own = new Set(), on = {}; let shirtI = 0, shirts = new Set([0]), wearers = [];
export const has = id => own.has(id), wearing = id => Object.values(on).includes(id), hasShirt = i => shirts.has(i);
export function give(id) { const it = ITEMS.find(i => i.id === id); if (!it) return; own.add(id); on[it.slot] = id; }
export function giveShirt(i) { shirts.add(i); shirtI = i; dress(); }
// Holi and the sea leave marks on clothes for a while: each source keeps its own colour and strength
const stains = {}; export function tint(key, c, k) { if (k > .01) stains[key] = { c, k }; else if (stains[key]) delete stains[key]; else return; dress(); }
const tc = new THREE.Color(), t2 = new THREE.Color(); let d0 = null; function dress() { const p = X.pl; d0 ||= dyes(p); redye(p, d0); const any = Object.keys(stains).length; if (shirtI || any) { tc.set(SHIRTS[shirtI][1]); const top = [tc.r, tc.g, tc.b], bot = [.2, .28, .42], skin = [d0[0], d0[1], d0[2]]; for (const key in stains) { const st = stains[key]; for (const [c, w] of [[top, .85], [bot, .55], [skin, .3]]) for (let j = 0; j < 3; j++) c[j] += (st.c[j] - c[j]) * st.k * w; } dye(p, 1, ...top, 1); if (any) { dye(p, 2, ...bot, .8); dye(p, 0, ...skin, 1); } } }
export const mask = () => ITEMS.reduce((m, it, i) => m | (on[it.slot] === it.id ? 1 << i : 0), 0), shirt = () => shirtI;
export function peers(L) { wearers = L; for (const p of L) { const s = p.ex ? p.ex[2] | 0 : 0; if ((p.ws | 0) !== s && SHIRTS[s] && p.dress) { p.ws = s; if (s) { tc.set(SHIRTS[s][1]); dye(p, 1, tc.r, tc.g, tc.b, 1); } } } }
export function init(x) {
  X = x; const J = S.crowd.J[0], B = S.crowd.bind(X.pl), ry = B[4][1] / J[2][1], rx = B[7][0] / J[3][0], un = i => new THREE.Vector3(B[i][0] / rx, B[i][1] / ry, B[i][2] / rx), head = un(5), wr = un(9), el = un(8), ax = wr.clone().sub(el).normalize();
  for (const it of ITEMS) { const g = new Geo(); g.T(); it.make(g, it.wrist ? [0, 0, 0] : null); const geo = g.build();
    if (it.wrist) { geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax)); const c = wr.clone().addScaledVector(ax, -.05); geo.translate(c.x, c.y, c.z); }
    else if (it.b === 5) { const f = FIT[it.slot]; geo.translate(0, -1.588, 0); geo.scale(f[0], f[0], f[0] * f[3]); geo.translate(0, head.y + f[1] - (it.id === 'helmet' ? .04 : 0), head.z + f[2] + (it.id === 'straw' ? -.02 : 0)); }
    else geo.translate(0, J[3][1] - 1.42, 0);
    const m = new THREE.InstancedMesh(geo, mats.solid, MAXW); m.frustumCulled = false; m.castShadow = true; m.layers.set(1); m.count = 0; m.visible = false; scene.add(m); it.m = m; }
}
export function draw(dt, t, pl, cam) {
  for (const it of ITEMS) it.k = 0; const mine = mask(); if (pl.show && mine && !(pl.sink > 0)) for (let i = 0; i < ITEMS.length; i++) if (mine >> i & 1) { const it = ITEMS[i]; it.m.setMatrixAt(it.k++, bone(pl, it.b, m4)); }
  for (const p of wearers) { const w = p.ex ? p.ex[1] | 0 : 0; if (!w || p.hide || p.look !== 0) continue; for (let i = 0; i < ITEMS.length; i++) if (w >> i & 1 && ITEMS[i].k < MAXW) { const it = ITEMS[i]; it.m.setMatrixAt(it.k++, bone(p, it.b, m4)); } }
  for (const it of ITEMS) { it.m.count = it.k; it.m.visible = it.k > 0; if (it.k) it.m.instanceMatrix.needsUpdate = true; }
}
// change into anything already bought
export function menu() {
  const L = []; for (const it of ITEMS) if (own.has(it.id)) L.push([on[it.slot] === it.id ? `Take off the ${it.n.toLowerCase()}` : `Put on the ${it.n.toLowerCase()}`, () => { on[it.slot] = on[it.slot] === it.id ? null : it.id; }]);
  for (const i of shirts) if (i !== shirtI) L.push([`Shirt: ${SHIRTS[i][0]}`, () => { shirtI = i; dress(); }]);
  if (!L.length) return X.toast('Nothing in the wardrobe yet. The stalls on Colaba Causeway will fix that.'); const o = L.slice(0, 8); X.api.ask('Wardrobe', [...o.map(q => q[0]), 'Done'], i => { if (o[i]) { o[i][1](); if (o.length > 1) setTimeout(menu, 50); } });
}
