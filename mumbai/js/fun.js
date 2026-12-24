// Things to do: one doorway for the main loop into the stalls, kites, festivals, film shoot, street life, traffic police and secrets.
import { U } from './core.js';
import * as S from './sim.js';
import * as W from './world.js';
import * as A from './sound.js';
import { person, animate, costume } from './people.js';
import { run as posed } from './moves.js';
import { EXTRA } from './dadar.js';
import * as Fx from './fx.js';
import * as Purse from './purse.js';
import * as Wear from './wear.js';
import * as Hag from './haggle.js';
import * as Kite from './kites.js';
import * as Fest from './festival.js';
import * as Shoot from './shoot.js';
import * as Street from './street.js';
import * as Cop from './challan.js';
import * as Sec from './secrets.js';
import * as Plaza from './plaza.js';
import * as Pass from './passport.js';
import * as Shops from './shops.js';
import * as Juhu from './juhu.js';
import * as Harbour from './harbour.js';
import * as Ghoda from './ghoda.js';
import * as Vig from './vignettes.js';
import * as Talk from './talk.js';
import * as Star from './star.js';
import * as Police from './cops.js';
import * as Desi from './actions.js';
import * as Chawl from './chawl.js';
import * as Do from './doings.js';
import * as Rides from './rides.js';
import * as Apt from './airport.js';
import * as Brat from './brat.js';
import * as Places from './places.js';
import * as Bridge from './bridge.js';
import * as Rage from './rage.js';
import * as Radio from './radio.js'; import * as Hear from './hear.js';
import * as Lane from './bandra.js';
import * as Folk from './folk.js';
import * as Life from './sightlife.js';
import * as Photo from './photo.js';
import * as Phone from './phone.js';
import * as Room from './room.js';
import * as Story from './story.js';
import * as Tales from './tales.js';
import * as Rain from './baarish.js';
import * as Face from './face.js';
import * as Jobs from './jobs.js';
import * as Chase from './chase.js'; import * as Izzat from './izzat.js'; import * as Race from './race.js';
import * as Mi from './mission.js'; import './gigs.js'; import './gigs2.js'; import * as Aaj from './life.js'; import * as Raste from './raste.js'; import * as Lay from './lay.js';
import * as Turf from './turf.js';
export const ROWS = 466; const $ = i => document.getElementById(i), hy = Math.hypot;
// what every activity gets: the player, the host's small api, people to cast, and ways to speak up
export const X = { api: null, pl: null, low: false, t: 0, inside: false, used: 0, input: () => ({ x: 0, z: 0 }),
  // a person from the spare rows at the end of the crowd; they are drawn only by whoever asked for them
  cast(look, cols) { if (X.used >= ROWS) return null; const p = person(S.crowd, S.crowd.max - EXTRA - ROWS + X.used++, look); Object.assign(p, { y: .15, act: '', vis: 1, mine: 1, _cast: 1 }); if (cols) S.crowd.dress(p, cols); return p; },
  dress(p, look, cols, o) { costume(S.crowd, p, look, cols, o); },
  show(p, cam, dt, t) { const D = hy(p.x - cam.position.x, p.z - cam.position.z); if (D > 150) return D; posed(p, t); animate(S.crowd, p, dt, t); S.crowd.draw(p, D * cam.fov / 60); return D; },
  toast(s, ms = 4200) { const e = $('toast'); if (!e) return; e.textContent = s; e.style.opacity = 1; clearTimeout(X.tT); X.tT = setTimeout(() => e.style.opacity = 0, ms); },
  shout(s, ms = 2600) { const e = $('shout'); if (!e) return; e.textContent = s; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); e.hidden = false; clearTimeout(X.sT); X.sT = setTimeout(() => e.hidden = true, ms); },
  banner(s) { const e = $('fun'); if (!e) return; if (!s) { if (!e.hidden) e.hidden = true; return; } if (e.hidden) e.hidden = false; if (e.textContent !== s) e.textContent = s; },
  sfx(e, v = 1) { X.api.sfx(e, v); }, say(who, s, t) { X.api.say({ who, s }, t); }, near: (o, r) => hy(o.x - X.pl.x, o.z - X.pl.z) < r,
  walk(p, x, z, v, dt) { const a = x - p.x, b = z - p.z, d = hy(a, b), s = Math.min(v, d * 3); if (d > .08) { p.x += a / d * s * dt; p.z += b / d * s * dt; const y = Math.atan2(a, b) - p.yaw; p.yaw += Math.atan2(Math.sin(y), Math.cos(y)) * Math.min(1, dt * 8); } p.sp += ((d > .08 ? s : 0) - p.sp) * Math.min(1, dt * 7); return d; },
  face(p, x, z, dt, k = 6) { const y = Math.atan2(x - p.x, z - p.z) - p.yaw; p.yaw += Math.atan2(Math.sin(y), Math.cos(y)) * Math.min(1, dt * k); },
  clear(x, z, r = .6, y = .3) { const q = { x, z }; W.collide(q, r, y); return hy(q.x - x, q.z - z) < .01; },
  // who wants to know, and what just happened: X.on('hole', f), X.emit('hole', {...})
  ears: {}, on(k, f) { (X.ears[k] ||= []).push(f); }, emit(k, d = {}) { for (const f of X.ears[k] || []) { try { f(d, k); } catch (e) { console.error(e); } } for (const f of X.ears['*'] || []) f(d, k); },
  Purse, Wear, Fx, Sec, pick: a => a[Math.random() * a.length | 0] };
const mods = [Race, Izzat, Hear, Photo, Phone, Jobs, Story, Room, Tales, Rain, Lane, Life, Apt, Do, Hag, Kite, Fest, Shoot, Street, Cop, Sec, Chawl, Harbour, Plaza, Ghoda, Shops, Juhu, Talk, Star, Police, Desi, Bridge, Rage, Radio, Vig, Wear, Pass, Places, Brat, Folk, Rides, Face, Turf, Chase, Mi, Aaj, Raste, Lay]; export const Mods = { Mi, Aaj, Raste, Lay, Hear, Turf, Chase, Izzat, Race, Face, Folk, Lane, Life, Ghoda, Apt, Brat, Vig, Talk, Star, Pass, Places, Chawl, Rides, Harbour, Juhu, Shops, Plaza, Hag, Kite, Fest, Shoot, Street, Cop, Sec, Wear, Purse, Fx, Police, Desi, Radio, Rage, Bridge, Do, Photo, Phone, Room, Story, Tales, Rain, Jobs };
export function init(api, low, input) {
  X.api = api; X.pl = api.pl; X.Fun_id = h32; X.low = low; X.input = input; X.actors = Vig.actors; Fx.init(low); for (const m of mods) m.init(X); Tales.settle(); X.causeway = Hag.spot?.(); X.Fest = Fest;
  S.extras.push((dt, t, pl, cam) => { for (const m of mods) m.draw?.(dt, t, pl, cam); });
  const b = $('b-fun'); if (b) b.onclick = e => { menu(); e.currentTarget.blur(); };
}
export function find(pl) { if (pl.dead || pl.down > 0) return null; if (Do.busy()) return Do.find(pl); for (const m of mods) { const r = m.find?.(pl); if (r) return r; } return null; }
let rh = 0; export function step(dt, t, pl, inside) { X.t = t; X.inside = inside; if (--rh < 0) { rh = 20; S.rhythm(X.api.time(), pl.x, pl.z); } X.night = U.uNight.value; for (const m of mods) m.step?.(dt, t, pl, inside); Chawl.tick(dt, t, pl, inside); posed(pl, t); Fx.step(dt); }
export const mini = x => { Police.mini(x); Phone.mini(x); Mi.mini(x); }, still = dt => Photo.still(dt), camera = (c, y, p) => Photo.camera(c, y, p), after = cv => Photo.after(cv), blend = (c, f) => Face.blend(c, f), riding = pl => Mi.riding(pl) || Jobs.riding(pl), first = pl => Tales.first(pl) || Mi.first(pl) || Jobs.first(pl) || Raste.offer(pl) || Lay.find(pl) || Aaj.first(pl), moves = () => Desi.menu(), hear = (e, pl) => Talk.hear(e, pl);
// the little menu behind the Things to do button
export function menu() {
  if (X.api.busy()) return; const f = Fest.now(); X.api.ask('Things to do', ['What can I do here?', `Passport, ${Pass.count()} of ${Pass.TOTAL} stamps`, 'Festivals' + (f ? ': ' + f : ''), Rain.label(), 'Wardrobe', `Secrets, ${Sec.count()} of ${Sec.TOTAL}`, 'Where is everything?', X.api.flow() ? 'Time flows. Hold it still' : 'Time stands still. Let it flow', Story.label(), 'Never mind'], i => {
    if (i === 0) return X.guide?.(); if (i === 3) return Rain.running() ? Rain.stop() : void Rain.start(); if (i > 3) i--; i--; if (i-- === 0) Pass.show(true); else if (i === 0) Fest.menu(); else if (i === 1) Wear.menu(); else if (i === 2) { Purse.peek(); X.toast(Sec.count() ? `${Sec.count()} of ${Sec.TOTAL} found. Open the map: the circles are where to look next.` : 'Thirty small Mumbai things are hidden around the city. Open the map for hints.', 6000); }
    else if (i === 3) X.api.ask('Take me to', ['Colaba Causeway stalls', 'A kite terrace', 'The film shoot', 'Never mind'], j => { const q = [Hag.spot, Kite.spot, Shoot.spot][j]?.(); if (q) X.api.dip(() => { X.api.out(); X.api.put(q[0], .15, q[1], q[2]); }); }); else if (i === 4) { const v = X.api.flow(!X.api.flow()); X.toast(v ? 'The day goes by again: about twenty-four minutes from dawn to dawn. T still jumps ahead.' : 'The sun stays where it is. T still jumps ahead.', 5200); } else if (i === 5) Story.menu(); });
}
// ---- online: a few small absolute numbers a player, and what the others sent
const h32 = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991; return h; };
export const idOf = h32;
export function share() { const k = Kite.share(); return [Sec.count(), Wear.mask(), Wear.shirt(), Fest.id(), ...k]; }
export function peers(list, me) { X.me = h32(me); Wear.peers(list); Kite.peers(list.filter(p => !p.hide), X.me); Fest.peer(list); }
export const tag = p => (p.ex?.[0] | 0) > 0 ? ` ★${p.ex[0] | 0}` : '';
