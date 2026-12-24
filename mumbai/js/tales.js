// Three more stories beside "Naya in Mumbai": a tiffin left on the last local, a chawl that has to vote, and a body double for a fading star. Each is a small
// web of steps with choices that stay made, more than one ending, and a city that remembers which. This file keeps the places, the people, the clock and the
// phone page; the stories themselves are in tale_tiffin.js, tale_seven.js and tale_take.js. One is told at a time and any can be put away and picked up again.
import * as M from './map.js';
import * as W from './world.js';
import * as Tell from './tell.js';
import * as Photo from './photo.js';
import * as Room from './room.js';
import * as Chawl from './chawl.js';
import { SAY } from './lines.js';
import { wx } from './quirks.js';
import { U } from './core.js';
import { tiffin } from './tale_tiffin.js';
import { seven } from './tale_seven.js';
import { take } from './tale_take.js';
const hy = Math.hypot, KEY = 'mumbai-tales', BODIES = 14, NEW = () => ({ at: '', f: {}, loc: {}, ends: [], n: 0 });
export const ALL = { tiffin, seven, take }; const ids = Object.keys(ALL);
let X, api, st = {}, cur = null, B = [], P = {}, tk = 0, ready = 0, clockT = 0, invite = 300, extra = [], wet = 0, pause = 0, room = [], cap = 0;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ st, cur })); } catch { } }, S = () => st[cur], T = () => ALL[cur], step1 = () => cur && T().steps[S().at], vis = p => p && p.vis;
const inWin = (w, c = api.clock() % 1440) => c >= w[0] && c <= w[1] || c + 1440 <= w[1] && c + 1440 >= w[0];
// ---- the people: a handful of bodies that change clothes between scenes. Nobody is in two stories at once
const wear = (p, k, c) => { if (p.role === cur + k) return; p.role = cur + k; X.dress(p, c[1], c[2] || undefined, c[3] || undefined); p.size = c[4] || (p.f ? .885 : .93); p.keep = 1; };
export const lend = n => { off(); const L = B.slice(0, n); for (const p of L) p.role = ''; return L; }; // the monsoon borrows them when no story is on
const K = {
  get f() { return S().f; }, get loc() { return S().loc; }, get P() { return P; }, get X() { return X; }, get pl() { return X.pl; }, wx, hy, M, W, Room, Chawl,
  who: k => T().cast[k][0], say: (k, s) => [T().cast[k]?.[0] || k, s, T().cast[k] ? () => P[k] : null], you: s => ['You', s],
  put(k, x, z, yaw = 0, a = '', y) { const c = T().cast[k]; let p = P[k]; if (!p) { p = B.find(q => !Object.values(P).includes(q)); if (!p) return null; P[k] = p; wear(p, k, c); } Object.assign(p, { x, z, y: y ?? W.ground(x, z), yaw, act: a, base: a, sp: 0, vis: 1, to: null, still: 0, sat: 0, umb: 0 }); return p; },
  gone(k) { const p = P[k]; if (p) { p.vis = 0; const f = Chawl.debug().folk, i = f.indexOf(p); if (i >= 0) f.splice(i, 1); delete P[k]; } },
  indoors(k) { const p = P[k], f = Chawl.debug().folk; if (p && !f.includes(p)) f.push(p); return p; },
  walk(k, x, z, v = 1.5, then) { const p = P[k]; if (p) { p.to = [x, z, v, then]; p.act = ''; } },
  near: (k, r = 2.5) => vis(P[k]) && hy(P[k].x - X.pl.x, P[k].z - X.pl.z) < r && Math.abs(P[k].y - X.pl.y) < 1.6, by: (x, z, r) => hy(x - X.pl.x, z - X.pl.z) < r,
  talk: (k, t, f) => K.near(k) && !Tell.busy() ? { t, f: () => { X.look?.(P[k]); f(P[k]); } } : null, act: (k, a, s) => () => { const p = P[k]; if (p) { p.act = a; if (s) setTimeout(() => { if (p.act === a) p.act = p.base || ''; }, s * 1e3); } }, face: (k, x, z) => { const p = P[k]; if (p) p.yaw = Math.atan2(x - p.x, z - p.z); },
  tell: (L, f, at) => Tell.tell(L, f, at || { x: X.pl.x, z: X.pl.z }, true), busy: () => Tell.busy() || api.busy(),
  go(id, note) { const t = cur; Tell.stop(); leave(); if (cur !== t) return; S().at = id; S().f.t = 0; if (note) X.toast(note, 5600); X.sfx({ t: 'ding' }, .5); begin(); save(); }, end: id => finish(id), save,
  earn: (v, w) => X.Purse.earn(v, w), spend: (v, w) => X.Purse.spend(v, w), purse: () => X.Purse.purse(), rs: v => X.Purse.rupees(v), msg: (id, s, o = {}) => X.phone.msg(id, s, { loud: 1, ...o }), dip: f => api.dip(f), sfx: (e, v) => X.sfx(e, v), toast: (s, m) => X.toast(s, m), pick: a => a[Math.random() * a.length | 0],
  post(o, wait = 0, d = 0) { const t = X.t + wait; later.push({ t, f: () => { const go = cv => X.phone.post({ goal: 2400, you: 0, where: '', ...o, cv }); d ? Photo.spy(d, go) : go(null); } }); }, after(s, f) { later.push({ t: X.t + s, f, id: cur, at: S().at }); },
  repin: () => pin(), prop(o) { extra.push(o); W.scene.add(o); return o; }, resumed: 0
}, later = [];
// ---- steps
const off = () => { for (const k in P) K.gone(k); P = {}; }, pin = () => { const q = step1(), p = q?.pin?.(K); X.pin('story', p ? { x: p[0], z: p[1], n: typeof q.n === 'function' ? q.n(K) : q.n || T().name, y: p[3] } : null); };
function leave() { step1()?.off?.(K); off(); if (wet) { wet = 0; wx.mode = 0; wx.auto = 0; wx.next = 240 + Math.random() * 180; } }
function begin(back) { const q = step1(); if (!q) return away(); K.resumed = back ? 1 : 0; cap = q.w ? 1 : 0; clockT = q.w && !inWin(q.w) ? 4 : 0; if (q.rain) { wet = 1; wx.mode = 1; wx.t = -900; wx.auto = 0; } q.on?.(K); pin(); }
function finish(id) { const t = T(), e = t.ends[id], s = S(), first = !s.ends.includes(id); leave(); if (first) s.ends.push(id); s.last = id; s.n++; s.at = ''; X.pin('story', null); X.shout(e.title, 4200); later.push({ t: X.t + 1.6, f: () => X.toast(e.text, 9500) }); X.sfx({ t: 'crowd', f: .4 }); for (const [w, v] of e.marks || []) X.folk?.tale?.(w, cur + '_' + id, v); if (e.keep) Room.keep(e.keep); X.phone.gain(first ? 90 : 20); const was = cur; e.f?.(K); cur = null; invite = 420; save(); X.emit('tale', { id: was, end: id }); }
function places(id) { const t = ALL[id], s = st[id]; if (!s.loc.ok) { const L = t.places(K); if (!L) return false; s.loc = { ...L, ok: 1, v: t.v }; } return true; }
export function start(id, fresh) { if (!B.length || X.api.pl.dead) return false; const s = st[id] ||= NEW(); X.job?.quit?.(); X.kahani?.away(); if (cur) away(1); if (fresh || !s.at || !ALL[id].steps[s.at]) { s.at = ''; s.f = {}; cur = id; if (!places(id)) { cur = null; X.toast('This story has not found its way in this build of the city.'); return false; } s.at = ALL[id].first; } cur = id; X.phone.close(); X.api.out(); const go = s.f.seen; s.f.seen = 1; begin(1); save(); const t = ALL[id]; if (!go && t.open) t.open(K); else X.toast(`${t.name}: picked up where you left it.`, 4200); return true; }
export function away(quiet) { if (!cur) return; leave(); Tell.stop(); X.phone.drop(); X.pin('story', null); if (!quiet) X.toast('Put away. It waits for you under Kahani on your phone.'); cur = null; for (let i = later.length - 1; i >= 0; i--) if (later[i].id) later.splice(i, 1); save(); }
export const hold = v => { if (v && cur) { pause = cur; away(1); } else if (!v && pause) { const id = pause; pause = 0; start(id); } }; // out of the way for a while, then back again
export const on = () => !!cur, paused = () => !!pause, line = () => { const q = step1(); return q ? typeof q.l === 'function' ? q.l(K) : q.l : ''; }, ended = id => st[id]?.ends || [], card = () => cur ? `${ALL[cur].name}: ${line()}` : '';
const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o) for (const id of ids) if (o.st?.[id]) { const s = st[id] = { ...NEW(), ...o.st[id] }; if (s.at && !ALL[id].steps[s.at]) s.at = ''; if (s.loc?.v !== ALL[id].v) { s.loc = {}; s.at = ''; } } if (o?.cur && st[o.cur]?.at) cur = o.cur; } catch { st = {}; cur = null; } };
export function init(x) {
  X = x; api = x.api; load();
  for (let i = 0; i < BODIES; i++) { const p = X.cast(1); if (!p) break; p.keep = 1; p.vis = 0; p.y = -300; B.push(p); } for (const id of ids) Object.assign(SAY.mem, ALL[id].mem);
  X.inHand = () => { if (cur) step1()?.hand?.(K); }; X.tales = { marks, on, lend, hold, paused, ended, start, line }; Tell.faces(L => L[2]?.() || Object.values(P).find(p => p.vis && p.role && T()?.cast[p.role.slice(cur.length)]?.[0] === L[0])); X.hold = () => cap && cur && !pause && step1()?.w && atCap(step1().w);
}
export const settle = () => { for (const id of ids) ALL[id].init?.(K); }; // once everybody else has found their place
const atCap = w => { const c = api.clock() % 1440, e = w[1] % 1440; return c >= e && c < e + 25; }; // the small hours wait at the end of a step for as long as the player likes
const marks = () => cur || pause ? [] : ids.filter(id => !st[id]?.n).map(id => { const s = st[id] ||= NEW(); if (!places(id)) return null; const q = ALL[id].door(s.loc); return q && { id, n: ALL[id].name, x: q[0], z: q[1], line: `A story starts here. ${ALL[id].blurb}`, go: () => start(id) }; }).filter(Boolean);
const busyElse = () => X.job?.busy?.() || X.phone.isOpen() || X.pl.dead || api.busy();
export function step(dt, t, pl, inside) {
  for (let i = later.length - 1; i >= 0; i--) if (t > later[i].t) { const q = later.splice(i, 1)[0]; if (!q.id || q.id === cur && S().at === q.at) q.f(); } if (!ready) { if (t < 1) return; ready = 1; if (cur) { X.kahani?.away(); begin(1); } }
  ALL.seven.idle(K, pl, inside); ALL.take.idle(K, pl, inside);
  if (!cur) { if (!X.story.busy?.() && !pause && !busyElse() && !inside && (invite -= dt) < 0) { invite = 540; const id = ids.find(id => !st[id]?.n && !st[id]?.asked); if (id) { const s = st[id] ||= NEW(); s.asked = 1; save(); const v = ALL[id].invite; X.phone.msg(v[0], v[1], { r: [[v[2], () => start(id)], ['Not now', v[3]]] }); } } return; }
  const q = step1(); if (!q) return; S().f.t = (S().f.t || 0) + dt; for (const k in P) { const p = P[k]; if (p.to) { const d = X.walk(p, p.to[0], p.to[1], p.to[2], dt); if (p.y > -20 && p.y < 3) p.y = W.ground(p.x, p.z); if (d < .25) { const f = p.to[3]; p.to = null; p.act = p.base || ''; f?.(); } } } q.move?.(dt, K, t); if ((tk += dt) < .4) return; const d = tk; tk = 0;
  if (clockT > 0 && !inside) { clockT -= d; if (inWin(q.w)) clockT = 0; else if (!pl.dead) api.dip(() => cur && step1() === q && !inWin(q.w) && api.clock(q.w[0] % 1440)); return; } if (q.late && q.w && !inside) { const c = api.clock() % 1440; if (c > 385 && c < 1200) return q.late(K); } if (!pl.dead) q.tick?.(K, d);
}
export const find = pl => ALL.seven.always(K, pl); // the door and the terrace of No. 7 are there for anybody, any day
// what the story offers comes before everything else that happens to be in reach
export function first(pl) { if (!cur || pl.dead || pl.down > 0 || api.busy()) return null; if (Tell.busy()) return Tell.held() > .7 && !pl.car ? { t: 'Go on', f: Tell.skip } : null; if (pl.car || pl.pax) return null; return step1()?.find?.(K, pl) || null; }
// a bulb over whoever you have come to see: nobody waits in the dark in this city, they stand under the light
let lit = 0; function lamp(pl, near) { if (U.uIn.value > .5) return; const v = near && U.uNight.value > .25; if (v) { const k = U.uNight.value; U.uRm.value[0].set(near.x + (pl.x - near.x) * .45, near.y + 2.75, near.z + (pl.z - near.z) * .45, .16); U.uRc.value[0].set(2.5 * k, 1.8 * k, 1.05 * k); lit = 1; } else if (lit) { lit = 0; U.uRm.value[0].w = 0; } }
export function draw(dt, t, pl, cam) { if (!cur) { if (lit) lamp(pl, null); return; } const q = step1(); let nb = null, nd = 30; for (const k in P) { const p = P[k]; if (!p.vis || p.y < -20) continue; const d = hy(p.x - pl.x, p.z - pl.z); if (d > 75) continue; if (d < nd) { nd = d; nb = p; } if (d < 4.5 && !p.to && !p.still) X.face(p, pl.x, pl.z, dt, 3); X.show(p, cam, dt, t); } if (nb || lit) lamp(pl, nb); q?.draw?.(K, dt, t); }
// ---- the page on the phone
export function html(esc) { return ids.map(id => { const t = ALL[id], s = st[id] || NEW(), n = Object.keys(t.ends).length, on = cur === id, mid = s.at && !on; return `<div class="ph-c"><h3>${esc(t.name)}</h3><p>${esc(on ? line() : t.blurb)}</p>${s.ends.length ? `<p><small>${s.ends.length} of ${n} endings: ${s.ends.map(e => esc(t.ends[e].title)).join(', ')}</small></p>` : ''}<div class="row">${on ? `${X.pins.story ? '<button class="go" data-a="way">Show the way</button>' : ''}<button data-a="t-away">Put it away</button><button data-a="t-new" data-i="${id}">Begin again</button>` : mid ? `<button class="go" data-a="t-on" data-i="${id}">Pick it up</button><button data-a="t-new" data-i="${id}">Begin again</button>` : `<button class="go" data-a="t-new" data-i="${id}">${s.n ? 'Try another ending' : 'Start'}</button>`}</div></div>`; }).join(''); }
export function tap(a, i) { if (a === 't-away') away(); else if (a === 't-on') start(i); else if (a === 't-new') start(i, 1); else return false; return true; }
export const debug = () => ({ st, cur, P, B, K, later, step: step1, get invite() { return invite; }, set invite(v) { invite = v; }, begin, reload() { off(); st = {}; cur = null; ready = 0; load(); }, finish });
