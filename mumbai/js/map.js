// The map: roads, reserved landmark plots and automatic building lots.
// Units are metres. x grows east, z grows south. Real distances are squeezed about 3.5 to 1.
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

const N = {
  J0: [-236, -800], J1: [-236, -548], J2: [-238, -400], J3: [-232, -262], L0: [-70, -800], L1: [-62, -540], L2: [-50, -388], L3: [-24, -236],
  L4: [-70, -92], L5: [-120, 30], A0: [318, -800], A1: [292, -470], A2: [268, -330], A3: [238, -200], A4: [214, -60], A5: [176, 40],
  X: [84, -538], Y: [92, -374], W1: [-246, -110], W2: [-250, 20], M1: [-238, 110], M2: [-196, 215], M3: [-180, 330], M4: [-192, 452], M5: [-218, 570],
  ML: [-62, 196], CH: [-70, 326], OS: [-64, 556], CT: [118, 176], FF: [52, 350], HC: [150, 364], KG: [66, 470], RG: [70, 592], GW: [160, 606],
  GE: [168, 860], CE: [54, 860], O1: [2, 338], O2: [6, 568]
};
const E = [
  ['J0', 'J1', 'Juhu Tara Road', 15], ['J1', 'J2', 'Juhu Tara Road', 15], ['J2', 'J3', 'Juhu Tara Road', 15],
  ['J1', 'L1', 'J.P. Road', 17], ['L1', 'X', 'J.P. Road', 17], ['X', 'A1', 'J.P. Road', 17, [190, -517]],
  ['J2', 'L2', 'Juhu Road', 11], ['L2', 'Y', 'C.D. Barfiwala Road', 14], ['Y', 'A2', 'C.D. Barfiwala Road', 14, [180, -360]], ['X', 'Y', 'Dadabhai Road', 10, [96, -450]],
  ['L0', 'L1', 'New Link Road', 18], ['L1', 'L2', 'New Link Road', 18], ['L2', 'L3', 'Linking Road', 16], ['J3', 'L3', 'Hill Road', 12, [-120, -262]], ['L3', 'A3', 'Turner Road', 12, [110, -216]],
  ['L3', 'L4', 'Annie Besant Road', 16], ['L4', 'L5', 'Peddar Road', 15], ['L5', 'ML', "Queen's Road", 13, [-110, 120]], ['L5', 'M1', 'Hughes Road', 12, [-180, 62]],
  ['J3', 'W1', 'Bandstand Road', 14], ['W1', 'W2', 'Worli Sea Face', 15], ['W2', 'M1', 'Warden Road', 14], ['W1', 'L4', 'Dr Moses Road', 11], ['W2', 'L5', 'Haji Ali Road', 11],
  ['A0', 'A1', 'S.V. Road', 16], ['A1', 'A2', 'S.V. Road', 16], ['A2', 'A3', 'S.V. Road', 16], ['A3', 'A4', 'Dr Ambedkar Road', 16], ['A4', 'A5', 'Dr Ambedkar Road', 16], ['A5', 'CT', 'Mohammed Ali Road', 14],
  ['L4', 'A4', 'Senapati Bapat Marg', 12, [70, -62]], ['L5', 'A5', 'Lamington Road', 11, [30, 26]],
  ['M1', 'M2', 'Marine Drive', 18], ['M2', 'M3', 'Marine Drive', 18], ['M3', 'M4', 'Marine Drive', 18], ['M4', 'M5', 'Marine Drive', 18],
  ['M5', 'OS', 'Madame Cama Road', 14], ['OS', 'O2', 'Madame Cama Road', 14], ['O2', 'RG', 'Madame Cama Road', 14],
  ['M3', 'CH', 'Veer Nariman Road', 14], ['CH', 'O1', 'Veer Nariman Road', 14], ['O1', 'FF', 'Veer Nariman Road', 14], ['FF', 'HC', 'Veer Nariman Road', 13],
  ['ML', 'CH', 'Maharshi Karve Road', 13], ['CH', 'OS', 'Maharshi Karve Road', 13], ['M2', 'ML', 'Princess Street', 12], ['ML', 'CT', 'Mahapalika Marg', 13], ['O1', 'O2', 'K.B. Patil Marg', 9],
  ['FF', 'CT', 'D.N. Road', 15, [84, 262]], ['FF', 'KG', 'M.G. Road', 14], ['KG', 'RG', 'M.G. Road', 14], ['HC', 'CT', 'Shahid Bhagat Singh Road', 11, [166, 264]], ['HC', 'RG', 'Shahid Bhagat Singh Road', 10, [153, 470], [147, 556]],
  ['RG', 'GW', 'Chhatrapati Shivaji Marg', 11], ['GW', 'GE', 'Apollo Bunder', 11], ['RG', 'CE', 'Colaba Causeway', 12]
];
export const rings = [{ n: 'FF', R: 5 }, { n: 'RG', R: 5.5 }, { n: 'L2', R: 4.5 }];
export const nodes = {}, edges = [];
for (const k in N) nodes[k] = { id: k, x: N[k][0], z: N[k][1], e: [], r: 0 };
for (const [a, b, name, w, ...mid] of E) {
  const P = [N[a], ...mid, N[b]], pts = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || P[i + 1], n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 8));
    for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t); pts.push([f(0), f(1)]); }
  }
  pts.push(P[P.length - 1]);
  const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const ed = { id: edges.length, a: nodes[a], b: nodes[b], name, w, hw: w / 2, sw: w >= 13 ? 3.6 : 2.6, pts, s, len: s[s.length - 1], metro: name === 'J.P. Road' };
  edges.push(ed); nodes[a].e.push(ed); nodes[b].e.push(ed);
}
for (const k in nodes) { const n = nodes[k]; n.r = n.e.length > 1 ? Math.max(...n.e.map(e => e.hw)) + 3 : 0; n.edge = n.e.length === 1; }
for (const g of rings) { const n = nodes[g.n]; n.ring = g.R; n.r = 18; g.x = n.x; g.z = n.z; }
// point at arc length s: [x, z, dirx, dirz]
export function at(e, s) {
  s = clamp(s, 0, e.len); let lo = 0, hi = e.s.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (e.s[m] <= s) lo = m; else hi = m; }
  const p = e.pts[lo], q = e.pts[hi], L = e.s[hi] - e.s[lo] || 1, t = (s - e.s[lo]) / L; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (q[0] - p[0]) / L, (q[1] - p[1]) / L];
}
// ---- signed distance to the kerb: negative on the road, positive on footpath and plots
const CS = 20, segs = new Map(), key = (i, j) => i * 4096 + j;
// the pieces of road in each cell, laid flat as numbers [x0, z0, dx, dz, 1 / length²]: this is asked thousands of times a second, and mixed objects made the engine recompile it over and over
const flat = new Map(), seg = (k, g) => { flat.delete(k); const L = segs.get(k); L ? L.push(g) : segs.set(k, [g]); }, lay = k => { const L = segs.get(k), F = new Float64Array(L ? L.length * 5 : 0), hw = new Float64Array(L ? L.length : 0), id = new Int32Array(L ? L.length : 0); if (L) L.forEach((g, i) => { F.set([g.x0, g.z0, g.dx, g.dz, 1 / g.l2], i * 5); hw[i] = g.e.hw; id[i] = g.e.id; }); const o = { F, hw, id, n: L ? L.length : 0 }; flat.set(k, o); return o; };
for (const e of edges) for (let i = 1; i < e.pts.length; i++) {
  const [x0, z0] = e.pts[i - 1], [x1, z1] = e.pts[i], R = 34, g = { x0, z0, dx: x1 - x0, dz: z1 - z0, e }; g.l2 = g.dx * g.dx + g.dz * g.dz;
  for (let a = Math.floor((Math.min(x0, x1) - R) / CS); a <= Math.floor((Math.max(x0, x1) + R) / CS); a++) for (let b = Math.floor((Math.min(z0, z1) - R) / CS); b <= Math.floor((Math.max(z0, z1) + R) / CS); b++) { const k = key(a + 100, b + 100); seg(k, g); }
}
export let LINK = null; // the Sea Link: kept out of the list of streets, so nothing that walks that list has to know about it
rings.forEach((g, i) => { const e = { id: edges.length + i, hw: 15.5, sw: 3.6, w: 0, name: '', len: 0, pts: [] }; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const k = key(Math.floor(g.x / CS) + a + 100, Math.floor(g.z / CS) + b + 100), o = { x0: g.x, z0: g.z, dx: 0, dz: 0, l2: 1, e }; seg(k, o); } });
// each cell lists its pieces grouped by road, so the nearest piece of a road is known when the next road starts
export function road(x, z, info) {
  const k0 = key(Math.floor(x / CS) + 100, Math.floor(z / CS) + 100), L = flat.get(k0) || lay(k0), n = L.n; if (!n) return 30; const F = L.F, id = L.id; let d1 = 30, d2 = 30, e1 = -1, cur = id[0], m = 1e12;
  for (let i = 0; i <= n; i++) { if (i === n || id[i] !== cur) { const d = Math.sqrt(m) - L.hw[i - 1]; if (d < d1) { d2 = d1; d1 = d; e1 = cur; } else if (d < d2) d2 = d; if (i === n) break; cur = id[i]; m = 1e12; } const q = i * 5, px = x - F[q], pz = z - F[q + 1], dx = F[q + 2], dz = F[q + 3]; let t = (px * dx + pz * dz) * F[q + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const a = px - dx * t, b = pz - dz * t, w = a * a + b * b; if (w < m) m = w; }
  if (info) { info.e = e1 < 0 ? null : e1 === 900 ? LINK : edges[e1] || { sw: 3.6, w: 0, len: 0 }; info.d2 = d2; }
  const k = 5, h = Math.max(k - Math.abs(d1 - d2), 0) / k; return d1 - h * h * k * .25;
}
// ---- potholes: at most one per 12 m cell, kept clear of junctions and cell edges
export const HC = 12, HW = 77, HH = 142, holes = [], hcell = new Map(), holeCell = (x, z) => hcell.get(Math.floor((x + 460) / HC) + Math.floor((z + 820) / HC) * HW);
{ const R = rng(4242); for (const e of edges) { let s = e.a.r + 16; while (s < e.len - e.b.r - 14) { s += 9 + R() * 30; if (s > e.len - e.b.r - 14) break; const p = at(e, s), o = (R() < .5 ? 1 : -1) * e.hw * (.26 + R() * .5), r = .5 + R() * R() * .55, x = p[0] - p[3] * o, z = p[1] + p[2] * o, cx = (x + 460) % HC, cz = (z + 820) % HC, m = r + .75; if (cx < m || cz < m || cx > HC - m || cz > HC - m || z < -680 || z > 735) continue; const k = Math.floor((x + 460) / HC) + Math.floor((z + 820) / HC) * HW; if (hcell.has(k)) continue; const u = R(), h = { x, z, r, w: R() * 6.28, mark: u < .26 ? 1 : u < .4 ? 2 : 0 }; holes.push(h); hcell.set(k, h); } } }
// ---- coast: open sea to the west, the harbour to the south-east
const curve = T => z => { if (z <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (z < T[i][0]) { const t = (z - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return lerp(T[i - 1][1], T[i][1], t * t * (3 - 2 * t)); } return T[T.length - 1][1]; };
export const coast = curve([[-800, -330], [-560, -322], [-400, -320], [-300, -308], [-240, -296], [-110, -273], [20, -277], [80, -274], [110, -263], [215, -215], [330, -198], [452, -210], [570, -239], [620, -262], [700, -240], [900, -205]]);
export const coastE = curve([[60, 900], [120, 420], [250, 330], [400, 268], [500, 240], [600, 233], [900, 233]]);
export const quay = z => Math.abs(z - 654) < 12 ? 9.6 : -.6; // how far past the sea wall one may walk: the terrace and steps behind the Gateway
export const BEACH = 78, SEA = -1.75, isBeach = z => z < -312;
export const RAIL = 366; // centre of the four tracks, north half only
export const B = { x0: -430, x1: 412, z0: -690, z1: 745 };
const Q = Math.PI / 2;
// plot centre, half size, rotation (front = local +z)
const PL = `iskcon|ISKCON Temple|Juhu|-185|-442|36|34|0
prithvi|Prithvi Theatre|Juhu|-276|-345|19|25|1
juhu|Juhu Beach|Juhu|-275|-500|36|25|1
hill|Gilbert Hill|Andheri West|150|-442|34|62|0
station|Andheri Station|Andheri West|318|-400|50|14|-1
dadar|Dadar Station|Dadar|289.5|-128|42|50.5|-1
dnnagar|D.N. Nagar Metro|Andheri West|10|-540|0|0|0
azad|Azad Nagar Metro|Andheri West|190|-517|0|0|0
mary|Mount Mary Basilica|Bandra|-267|-212|16|17|1
sealink|Bandra-Worli Sea Link|Worli|-262|-175|0|0|1
cafes|Bandra Café Lane|Bandra|-130.2|-328.4|0|0|0
siddhi|Siddhivinayak Temple|Prabhadevi|-14|-150|17|18|-1
dhobi|Dhobi Ghat|Mahalaxmi|96|-24|34|20|0
haji|Haji Ali Dargah|Haji Ali|-396|24|0|0|1
market|Crawford Market|Kalbadevi|126|66|20|16|1
bmc|BMC Headquarters|Fort|80|122|23|24|0.33
csmt|CSMT Station|Fort|187|165|44|27|-1
azadm|Azad Maidan|Fort|-6|262|38|32|0
wankhede|Wankhede Stadium|Churchgate|-128|245|26|22|0
churchgate|Churchgate Station|Churchgate|-100|291|17|21|0
eros|Eros Cinema|Churchgate|-98|357|14|14|1
marine|Marine Drive|Marine Drive|-189|330|0|0|0
oval|Oval Maidan|Fort|-28|448|24|96|0
court|Bombay High Court|Fort|31|411|44|16|-1
univ|Rajabai Clock Tower|Fort|33|508|44|18|-1
flora|Flora Fountain|Fort|52|350|0|0|0
townhall|Asiatic Library|Fort|192|364|26|18|-1
bse|Stock Exchange Tower|Fort|112|416|14|14|0
csmvs|CSMVS Museum|Kala Ghoda|110|524|27|22|-1
regal|Regal Cinema|Colaba|96|631|16|14|2
tajt|Samudra Mahal Tower|Colaba|138|630|14|13|1
taj|Samudra Mahal Palace|Colaba|137|692|43|18|1
gateway|Gateway of India|Colaba|204|654|38|28|1`;
export const places = PL.split('\n').map(l => { const [id, name, area, x, z, hw, hd, r] = l.split('|'); return { id, name, area, x: +x, z: +z, hw: +hw, hd: +hd, r: +r * Q }; });
export const place = Object.fromEntries(places.map(p => [p.id, p]));
export function area(x, z) {
  if (x < coast(z)) return isBeach(z) ? 'Juhu Beach' : 'Arabian Sea'; if (x > coastE(z)) return 'Mumbai Harbour';
  if (z < -300) return x < -110 ? 'Juhu' : 'Andheri West'; if (z < -160) return x < 60 ? 'Bandra West' : 'Khar'; if (z < 30) return x < -90 ? 'Worli' : x < 60 ? 'Prabhadevi' : 'Dadar';
  if (z < 185) return x < -130 ? 'Malabar Hill' : 'Kalbadevi'; if (z > 585) return x < 0 ? 'Nariman Point' : 'Colaba'; if (x < -110) return 'Marine Drive'; return x < -48 ? 'Churchgate' : x > 58 && z > 450 ? 'Kala Ghoda' : 'Fort';
}
// ---- building lots
const corners = b => { const c = Math.cos(b.r), s = Math.sin(b.r); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => { const u = i * b.hw, v = j * b.hd; return [b.x + u * c + v * s, b.z - u * s + v * c]; }); };
function sat(a, b) { for (const o of [a, b]) for (const q of [0, Math.PI / 2]) { const ax = Math.cos(o.r + q), az = -Math.sin(o.r + q); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of a.c) { const t = p[0] * ax + p[1] * az; a0 = Math.min(a0, t); a1 = Math.max(a1, t); } for (const p of b.c) { const t = p[0] * ax + p[1] * az; b0 = Math.min(b0, t); b1 = Math.max(b1, t); } if (a1 <= b0 || b1 <= a0) return false; } return true; }
export const lots = [];
{
  const R = rng(77), solid = places.filter(p => p.hw && p.id !== 'dadar').map(p => { const o = { ...p }; o.c = corners(o); return o; }), all = [...solid], info = {};
  const free = (b, sw) => {
    b.c = corners(b); const mx = Math.hypot(b.hw, b.hd);
    for (const [x, z] of b.c) if (x < coast(z) + 5 || x > Math.min(338, coastE(z) - 6) || z < -760 || z > 820 || (x > 168 && z > 588)) return false;
    const nx = Math.ceil(b.hw / 2.5), nz = Math.ceil(b.hd / 2.5), c = Math.cos(b.r), s = Math.sin(b.r);
    for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) { if (Math.abs(i) < nx && Math.abs(j) < nz && (i + j) % 3) continue; const u = i / nx * b.hw, v = j / nz * b.hd, x = b.x + u * c + v * s, z = b.z - u * s + v * c, d = road(x, z, info); if (d < (info.e ? info.e.sw : 3) + .1) return false; }
    for (const o of all) if (Math.abs(o.x - b.x) + Math.abs(o.z - b.z) < (mx + Math.hypot(o.hw, o.hd)) * 1.5 && sat(b, o)) return false; return true;
  };
  const pick = (u, ...o) => { let t = 0; for (let i = 0; i < o.length; i += 2) { t += o[i + 1]; if (u < t) return o[i]; } return o[0]; };
  const kind = (e, x, z, first) => {
    const u = R(), big = e.w >= 16;
    if (z > 40) {
      if (first && e.name === 'Marine Drive') return 'deco'; if (z > 590 && x < -20) return pick(u, 'glass', .45, 'tower', .4, 'deco', .15);
      if (x < -48 && z > 190) return pick(u, 'deco', .92, 'raj', .08); if (z < 185) return x < -120 ? pick(u, 'lux', .4, 'deco', .3, 'tower', .3) : pick(u, 'chawl', .5, 'raj', .35, 'shopold', .15);
      return z > 590 ? pick(u, 'raj', .55, 'deco', .35, 'chawl', .1) : pick(u, 'raj', .86, 'glass', .05, 'deco', .09);
    }
    if (z < -300) {
      const hill = Math.hypot(x - 150, z + 442) < 115; if (x < -262) return pick(u, 'hotel', .42, 'lux', .38, 'bungalow', .2); if (hill && !big) return u < .8 ? 'hut' : 'old';
      if (big && first) return e.name === 'New Link Road' ? pick(u, 'glass', .36, 'tower', .22, 'shopold', .42) : pick(u, 'shopold', .84, 'glass', .1, 'tower', .06);
      if (x < -110) return pick(u, 'bungalow', .32, 'lux', .4, 'tower', .12, 'old', .16); return first ? pick(u, 'shopold', .5, 'tower', .16, 'old', .24, 'lux', .1) : pick(u, 'old', .6, 'tower', .2, 'lux', .2);
    }
    if (z < -160) return x < -60 ? pick(u, 'bungalow', .4, 'lux', .36, 'deco', .14, 'tower', .1) : first ? pick(u, 'shopold', .6, 'old', .2, 'lux', .2) : pick(u, 'old', .5, 'lux', .3, 'tower', .2);
    return x < -90 ? pick(u, 'tower', .5, 'lux', .35, 'deco', .15) : first ? pick(u, 'chawl', .4, 'shopold', .3, 'glass', .15, 'tower', .15) : pick(u, 'chawl', .4, 'old', .3, 'tower', .3);
  };
  // plot half width/half depth for a type (includes its compound), and floors
  const size = t => t === 'deco' ? [8.5 + R() * 3, 9 + R() * 1.5, 5 + (R() < .4)] : t === 'raj' ? [8 + R() * 6, 8.5 + R() * 2, 3 + (R() < .55)] : t === 'chawl' ? [7 + R() * 5, 6 + R() * 1.5, 3 + (R() < .4)] : t === 'hut' ? [2.4 + R() * 1.8, 2.6 + R() * 1.6, 1 + (R() < .5)] : t === 'bungalow' ? [9 + R() * 3, 9.5 + R() * 2.5, 2 + (R() < .35)] : t === 'tower' ? [13.5 + R() * 3, 13.5 + R() * 2.5, 13 + R() * 14 | 0] : t === 'glass' ? [11 + R() * 6, 10 + R() * 3, 6 + R() * 7 | 0] : t === 'hotel' ? [17 + R() * 7, 11 + R() * 2, 6 + R() * 5 | 0] : t === 'lux' ? [10.5 + R() * 4, 11 + R() * 2.5, 6 + R() * 6 | 0] : t === 'shopold' ? [6.5 + R() * 6, 6.5 + R() * 2.5, 3 + R() * 4 | 0] : [9.5 + R() * 4.5, 10 + R() * 2.5, 3 + R() * 5 | 0];
  const add = (t, x, z, r, hw, hd, fl) => { const b = { t, x, z, r, hw, hd, fl, seed: R() * 1e9 | 0 }; if (!free(b)) return false; all.push(b); lots.push(b); return true; };
  for (const e of [...edges].sort((a, b) => b.w - a.w)) for (const side of [1, -1]) {
    let s = 9; while (s < e.len - 6) {
      const m = at(e, s), t = kind(e, m[0] - m[3] * side * 25, m[1] + m[2] * side * 25, true); let [hw, hd, fl] = size(t), ok = false;
      for (let k = 0; k < 3 && !ok; k++) { const p = at(e, s + hw), o = (e.hw + e.sw + .35 + hd) * side, nx = -p[3], nz = p[2]; ok = add(t, p[0] + nx * o, p[1] + nz * o, Math.atan2(-nx * side, -nz * side), hw, hd, fl); if (!ok) { hw *= .78; hd *= .84; } }
      s += ok ? hw * 2 + (t === 'shopold' || t === 'hut' || t === 'raj' || t === 'chawl' ? .25 + R() * .4 : 1 + R() * 1.5) : 4;
    }
  }
  for (let n = 0; n < 6500; n++) { const x = -330 + R() * 668, z = -760 + R() * 1580; const d = road(x, z, info); if (d < 8) continue; let e = info.e, r = 0; if (e && e.len) { let bs = 1e9; for (let s = 0; s < e.len; s += 8) { const p = at(e, s), q = Math.hypot(p[0] - x, p[1] - z); if (q < bs) { bs = q; r = Math.atan2(p[0] - x, p[1] - z); } } const p = at(e, 0); r = Math.atan2(p[2], p[3]) + Math.PI / 2 * Math.round((r - Math.atan2(p[2], p[3])) / (Math.PI / 2)); } else e = edges[0]; const t = kind(e.w ? { ...e, w: 9 } : e, x, z, false); let [hw, hd, fl] = size(t); if (!add(t, x, z, r, hw, hd, fl)) add(t === 'tower' ? 'old' : t, x, z, r, hw * .7, hd * .7, Math.min(fl, 6)); }
  // Dadar station came later: clear its plot, then fill the gaps left round it, so every other building stays where it was
  const cut = [{ ...place.dadar }, { x: 343, z: -130, hw: 12, hd: 92, r: 0 }, { x: -130.2, z: -328.4, hw: 13.9, hd: 56.6, r: 0 }, { x: 80 + Math.sin(.33 * Q) * 36, z: 122 + Math.cos(.33 * Q) * 36, hw: 21, hd: 7, r: .33 * Q }].map(o => ({ ...o, c: corners(o) })); for (let i = lots.length - 1; i >= 0; i--) if (cut.some(c => sat(lots[i], c))) { all.splice(all.indexOf(lots[i]), 1); lots.splice(i, 1); } all.push(...cut);
  for (let n = 0; n < 900; n++) { const x = 226 + R() * 112, z = -232 + R() * 210, t = pick(R(), 'chawl', .4, 'old', .4, 'shopold', .2); if (road(x, z, info) < 5) continue; let [hw, hd, fl] = size(t); if (!add(t, x, z, -Q, hw, hd, fl)) add(t, x, z, -Q, hw * .66, hd * .66, Math.min(fl, 4)); }
}
// ---- Kala Ghoda: the horse's square and four buildings round it. Their plots are cleared after everything else, so every other building stays where it was
export const KG = Object.fromEntries([['reading', 'Purani Kitaab Reading Room', 85.4, 449.8, 8.6, 10.2, -1.45], ['gallery', 'Chitrashala Art Gallery', 87, 487.2, 8.7, 8.9, -1.54], ['neel', 'Neel Bhavan', 109.6, 453.6, 10.6, 8.6, 0], ['udhaar', 'Café Udhaar Band', 111.6, 488.4, 8.8, 4.6, Math.PI]].map(([id, name, x, z, hw, hd, r]) => [id, { id, name, area: 'Kala Ghoda', x, z, hw, hd, r }]));
{ const P = Object.values(KG).map(o => ({ ...o, c: corners(o) })); for (let i = lots.length - 1; i >= 0; i--) if (P.some(c => sat(lots[i], c))) lots.splice(i, 1); places.push(...Object.values(KG), { id: 'kala', name: 'Kala Ghoda', area: 'Kala Ghoda', x: 97, z: 470.6, hw: 0, hd: 0, r: -Q }); for (const p of places) place[p.id] = p; }
// ---- the Bandra-Worli Sea Link: from Hill Road's end out over the bay in a wide bow, past Haji Ali, to Worli Sea Face
export const seaY = u => { if (!LINK) return 0; const a = smooth(LINK.u0, LINK.u0 + 215, u), b = smooth(LINK.u1, LINK.u1 + 215, LINK.len - u); return 12.4 * Math.min(a, b) + 1.6 * smooth(330, 480, u) * smooth(330, 480, LINK.len - u); };
const sg = new Map(), so = { u: 0, o: 0, x: 0, z: 0, dx: 0, dz: 1 };
// where a point is on the bridge: u metres along, o metres right of the middle line; null when it is nowhere near. The answer is reused, so read it at once
export function seaAt(x, z) { if (x > -228 || z < -350 || z > 34 || x < -660) return null; const L = sg.get(key(Math.floor(x / CS) + 100, Math.floor(z / CS) + 100)); if (!L) return null; let m = 900, g = null, T = 0; for (const q of L) { let t = ((x - q.x0) * q.dx + (z - q.z0) * q.dz) / q.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const a = x - q.x0 - q.dx * t, b = z - q.z0 - q.dz * t, d = a * a + b * b; if (d < m) { m = d; g = q; T = t; } } if (!g) return null; const l = Math.sqrt(g.l2); so.dx = g.dx / l; so.dz = g.dz / l; so.u = g.s + T * l; so.x = g.x0 + g.dx * T; so.z = g.z0 + g.dz * T; so.o = (z - g.z0) * so.dx - (x - g.x0) * so.dz; return so; }
export const seaD = (x, z) => { const q = seaAt(x, z); return q ? Math.abs(q.o) - LINK.hw : 99; };
export const onSea = (x, z) => { const q = seaAt(x, z); return !!q && Math.abs(q.o) < LINK.hw + 1.6 && q.u > LINK.u0 - 8 && q.u < LINK.len - LINK.u1 + 8; };
{
  const P = [N.J3, [-268, -263], [-300, -268], [-362, -290], [-442, -303], [-520, -294], [-580, -258], [-608, -205], [-610, -150], [-606, -100], [-578, -62], [-530, -48], [-462, -49], [-385, -50], [-318, -40], [-281, -13], N.W2], pts = [];
  for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || P[i + 1], n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 6)); for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t); pts.push([f(0), f(1)]); } } pts.push(N.W2);
  const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const len = s[s.length - 1]; let u0 = 0, u1 = 0; for (let i = 1; i < pts.length; i++) if (pts[i][0] < coast(pts[i][1])) { u0 = s[i] - 3; break; } for (let i = pts.length - 2; i > 0; i--) if (pts[i][0] < coast(pts[i][1])) { u1 = len - s[i] - 3; break; }
  LINK = { id: 900, a: nodes.J3, b: nodes.W2, name: 'Bandra-Worli Sea Link', w: 18, hw: 9, sw: 1.2, pts, s, len, metro: false, sea: true, u0, u1, toll: 47 }; nodes.J3.e.push(LINK); nodes.W2.e.push(LINK);
  const cutS = []; for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], R = 30, g = { x0, z0, dx: x1 - x0, dz: z1 - z0, e: LINK, s: s[i - 1] }; g.l2 = g.dx * g.dx + g.dz * g.dz; for (let a = Math.floor((Math.min(x0, x1) - R) / CS); a <= Math.floor((Math.max(x0, x1) + R) / CS); a++) for (let b = Math.floor((Math.min(z0, z1) - R) / CS); b <= Math.floor((Math.max(z0, z1) + R) / CS); b++) { const k = key(a + 100, b + 100); seg(k, g); sg.has(k) ? sg.get(k).push(g) : sg.set(k, [g]); }
    if (x1 > coast(z1) - 12) { const o = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: 12.6, hd: Math.sqrt(g.l2) / 2 + 1, r: Math.atan2(g.dx, g.dz) }; o.c = corners(o); cutS.push(o); } }
  for (let i = lots.length - 1; i >= 0; i--) if (cutS.some(c => sat(lots[i], c))) lots.splice(i, 1);
  for (let i = holes.length - 1; i >= 0; i--) if (seaD(holes[i].x, holes[i].z) < 1.5) { for (const [k, h] of hcell) if (h === holes[i]) hcell.delete(k); holes.splice(i, 1); }
}
