// Traffic police: no helmet, a jumped signal or the wrong side of the road near a constable earns a whistle, a short chase and a challan.
import * as M from './map.js';
import * as W from './world.js';
import * as S from './sim.js';
import * as D from './drive.js';
const hy = Math.hypot, WHY = { helmet: ['No helmet', 500, 'Helmet kahan hai? Sar hai ya nariyal?'], signal: ['Jumped a red signal', 500, 'Signal laal tha! Laal! Rukne ka rang!'], wrong: ['Wrong side of the road', 1000, 'Yeh London nahi hai. Aur wahan bhi ulta nahi chalate!'] };
let X, cops = null, nodes = [], st = null, cool = 6, lastE = null, inNode = null, wrongT = 0, tick = 0, due = 0; const MARK = { cop: 1 };
const green = (n, e, t) => { const T = 7, c = Math.floor((t + n.x) / T); return n.e[c % n.e.length] === e && (t + n.x) % T < T - 1.6; };
export function init(x) { X = x; const seen = new Set(); for (const s of W.signals) if (!seen.has(s.n)) { seen.add(s.n); nodes.push(s.n); } }
const copNear = (x, z, r) => { let b = null, bd = r; for (const p of cops) { if (!p.vis || p.down > 0) continue; const d = hy(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return b; };
function side(c, e) { // metres left of the centre line, seen along the way the vehicle is heading
  let b = 1e9, tx = 0, tz = 1, px = 0, pz = 0; const P = e.pts; for (let i = 0; i < P.length - 1; i++) { const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / l2)), qx = ax + dx * u, qz = az + dz * u, d = hy(c.x - qx, c.z - qz); if (d < b) { b = d; const l = Math.sqrt(l2); tx = dx / l; tz = dz / l; px = qx; pz = qz; } }
  const d = Math.sin(c.yaw) * tx + Math.cos(c.yaw) * tz > 0 ? 1 : -1; return ((c.x - px) * tz - (c.z - pz) * tx) * d * (c.v < 0 ? -1 : 1);
}
function book(k, cop) { const w = WHY[k]; st = { k, cop, fine: w[1], t: 0, mode: 'chase', home: [cop.ox, cop.oz], wt: 0, run: 0 }; cop.game = MARK; X.sfx({ t: 'whistle', x: cop.x, z: cop.z }, 1); X.say('Traffic police', X.pick(['Oye! Gaadi side mein lagao!', 'Ae hero! Ruk! Ruk!', 'Side mein! Side mein lagao!']), 3.2); X.banner('Traffic police: stop, or try your luck'); }
function free(q = 28) { if (st) { st.cop.game = undefined; st.cop.act = st.cop.base; } st = null; cool = q; X.banner(''); }
function situps(pl) { if (pl.car) D.leave(pl); const s = st; s.mode = 'sit'; s.n = 0; s.t = 0; pl.lock = 1; X.banner('Uthak-baithak: 5 to go'); }
function talk(pl) {
  const s = st, w = WHY[s.k]; s.mode = 'talk'; X.say('Traffic police', w[2], 4); const pay = () => { if (X.Purse.spend(s.fine, 'challan')) { X.say('Traffic police', X.pick(['Receipt lo. Aage se dhyan rakhna.', 'Yeh lo raseed. Sarkari hai, sambhal ke rakhna.', 'Theek. Ab seedha chalo, aur ' + (s.k === 'helmet' ? 'helmet le lo. Colaba mein milta hai.' : 'signal pe ruka karo.')])); X.sfx({ t: 'coin' }); free(); } else { X.say('Traffic police', 'Paise nahi? Theek hai. Paanch uthak-baithak. Shuru!', 4); situps(pl); } };
  const opts = ['Pay the challan, ₹' + s.fine]; if (!s.run) opts.push('Plead'); opts.push('Run for it');
  setTimeout(() => st === s && X.api.ask(`Traffic police<br><small>${w[0]}. Challan ₹${s.fine}. You have ₹${X.Purse.purse()}.</small>`, opts, i => { const o = opts[i]; if (o[0] === 'P' && o[1] === 'a') pay(); else if (o === 'Plead') {
    const E = [['“Sir, pehli baar hai”', .4, 'Pehli baar? Chalo, warning. Agli baar double.', 'Sab ka pehli baar hi hota hai. Roz.'], ['“Sir, emergency hai, hospital jaana hai”', .22, 'Hospital? Jao jao, jaldi. Par dhyan se!', 'Kaunsa hospital? Chalo, main bhi chalta hoon. Nahi? Toh challan.'], ['“Signal peela tha, sir”', .15, 'Peela tha? ...Ho sakta hai. Jao.', 'Peela? Aankhon ka bhi challan kaatun?'], ['“Camera mein dikha do, sir”', .45, 'Camera... kal se kharaab hai. Jao, kismat achhi hai.', 'Aao, dikhata hoon. HD mein. Slow motion mein.']];
    X.api.ask('What do you say?', E.map(e => e[0]), j => { const e = E[j]; if (Math.random() < e[1]) { X.say('Traffic police', e[2], 4); X.toast('Let off with a warning.'); free(40); } else { s.fine += 100; X.say('Traffic police', e[3], 4); setTimeout(() => { if (st !== s) return; X.api.ask(`Challan ₹${s.fine}<br><small>That did not work. It went up by ₹100.</small>`, ['Pay ₹' + s.fine, 'Run for it'], q => q ? flee() : pay()); }, 2600); } }); } else flee(); }), 1500);
  function flee() { s.run = 1; s.mode = 'chase'; s.t = 0; s.fine *= 2; X.say('Traffic police', X.pick(['Arre! Bhaag raha hai! Number note karo!', 'Ruk! Ruk ja! Double challan!']), 3); X.sfx({ t: 'whistle', x: s.cop.x, z: s.cop.z }); X.banner('Running from the traffic police'); }
}
export function step(dt, t, pl, inside) {
  cops ||= S.peds.filter(p => p.cop); if (due > 0 && (due -= dt) <= 0 && st === null) { const v = Math.min(X.Purse.purse(), eamt); if (v > 0) X.Purse.spend(v, 'e-challan'); X.toast(`SMS: e-challan of ₹${eamt} issued. The junction camera says hello.` + (v < eamt ? ' Your purse could not cover all of it.' : ''), 6500); X.sfx({ t: 'ting' }); }
  if (inside) { if (st) free(5); return; } const c = pl.car; cool -= dt;
  if (st) { const s = st, p = s.cop, tx = c ? c.x : pl.x, tz = c ? c.z : pl.z, d = hy(p.x - tx, p.z - tz), sp = c ? Math.abs(c.v) : pl.sp; s.t += dt;
    if (s.mode === 'chase') { p.act = d < 7 ? 'halt' : ''; if (d > 2.2) { X.walk(p, tx, tz, 5.6, dt); p.y = W.ground(p.x, p.z); W.collide(p, .25, .2); } else { p.sp *= .8; X.face(p, tx, tz, dt); } if ((s.wt -= dt) < 0 && d > 5) { s.wt = 1.6; X.sfx({ t: 'whistle', x: p.x, z: p.z }, 1); }
      if (sp < 1.6 && d < 6.5 && s.t > .8) { if (s.run) { X.say('Traffic police', 'Pakda! Ab double. Aur bhaagna mat.', 3.5); s.run = 2; } talk(pl); }
      else if (d > 80 || s.t > 13 || hy(p.x - s.home[0], p.z - s.home[1]) > 60) { eamt = Math.round(s.fine * 1.5); due = 6; X.say('Traffic police', X.pick(['Number note kar liya. Ghar pe challan aayega.', 'Bhaag le. Camera sab dekhta hai.']), 3.5); free(35); } }
    else if (s.mode === 'talk') { p.sp = 0; p.act = 'halt'; X.face(p, tx, tz, dt); if (d > 14 && sp > 3) { s.mode = 'chase'; s.t = 0; s.run = s.run || 1; if (s.run === 1) s.fine *= 2; } }
    else if (s.mode === 'sit') { p.sp = 0; p.act = 'hips'; X.face(p, pl.x, pl.z, dt); const k = s.t / .9 | 0; pl.lock = 1; pl.act = s.t % .9 < .5 ? 'crouch' : ''; if (k > s.n) { s.n = k; X.sfx({ t: 'step' }, 1.5); if (k < 5) { X.say('Traffic police', ['Ek!', 'Do!', 'Teen! Neeche tak!', 'Chaar!'][k - 1], 1); X.banner(`Uthak-baithak: ${5 - k} to go`); } } if (k >= 5) { pl.lock = 0; pl.act = ''; X.say('Traffic police', 'Paanch. Shabaash. Ab jao, aur kanoon ki izzat karo.', 4); free(40); } }
    return; }
  if (!c || cool > 0 || pl.dead) { wrongT = 0; return; } const sp = Math.abs(c.v);
  // which road, and which junction
  if ((tick++ & 3) === 0) { const inf = {}; M.road(c.x, c.z, inf); let n = null; for (const q of nodes) if (hy(q.x - c.x, q.z - c.z) < q.r + 1.5) { n = q; break; } if (n && n !== inNode && lastE && n.e.length > 2 && !n.ring && n.e.includes(lastE) && sp > 3.5 && !green(n, lastE, t)) { const cp = copNear(n.x, n.z, 48); if (cp) { inNode = n; return book('signal', cp); } } inNode = n; if (!n && inf.e) { lastE = inf.e; const l = inf.e.w >= 11 && sp > 5 ? side(c, inf.e) : 9; wrongT = l < -1.3 ? wrongT + dt * 4 : 0; } }
  if (wrongT > 2.2) { const cp = copNear(c.x, c.z, 38); wrongT = 0; if (cp) return book('wrong', cp); }
  if (D.isTwo(c) && sp > 3 && !X.Wear.wearing('helmet')) { const cp = copNear(c.x, c.z, 20); if (cp) return book('helmet', cp); }
}
let eamt = 0; export const state = () => st, debug = () => ({ nodes, cops, green, due, eamt, cool, set cool(v) { cool = v; } });
