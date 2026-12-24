// When you stop to talk to somebody the view comes round to their face, and the choices stand beside them instead of on top of them.
import * as THREE from 'three';
import * as W from './world.js';
import * as S from './sim.js';
import { speak, feel } from './mien.js';
const hy = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), MENU = /^(Things to do|Festivals|Wardrobe|Take me to|Gestures|Kahani|What do you write|Kahan chhod|Your own bed|Wankhede|Aim for)/;
let X, who = null, w = 0, hold = 0, side = 1, far = 1.5, el; const cast = new Map(), LOOK = { p: null, x: 0, y: 0, z: 0 }, FAR = /^(You|Radio|Phone|Maa|Announce|Train|Bridge|Metro|Speaker|Loudspeaker|TV|Map|Driver|Passport)/i, A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), now = () => performance.now();
export function init(x) {
  X = x; X.look = p => { const pl = X.pl; if (!pl.car && !pl.ride && !pl.pax && !(pl.sp > .5) && hy(p.x - pl.x, p.z - pl.z) < 4.2) meet(p); }; el = document.getElementById('pick'); const api = X.api, ask = api.ask, show = X.show;
  X.speak = speak; X.feel = feel; const say = api.say; api.say = (e, t) => { if (e && e.s) { const p = /^You/.test(e.who) ? X.pl : who && hold > 0 ? who : FAR.test(e.who) || X.pl.act === 'phone' ? null : nearest(); if (p) speak(p, e.s, t || 2.8); } return say(e, t); };
  X.show = (p, ...a) => { if (Math.abs(p.x - X.pl.x) < 4 && Math.abs(p.z - X.pl.z) < 4) cast.set(p, X.t); return show(p, ...a); };
  api.ask = (t, o, f) => { let p = X.facing; X.facing = null; if (!p && !MENU.test(t) && !X.pl.car && !X.pl.ride && !X.pl.pax) { let b = 3.1; for (const [q, at] of cast) { if (X.t - at > .5) { cast.delete(q); continue; } const d = hy(q.x - X.pl.x, q.z - X.pl.z), a = Math.abs(wrap(Math.atan2(q.x - X.pl.x, q.z - X.pl.z) - X.pl.yaw)); if (q.vis === 0 || q.y - X.pl.y > .8 || d < .3 || d + a * .5 > b) continue; b = d + a * .5; p = q; } } if (p) meet(p); else if (hold <= 0) who = null; el.classList.toggle('talk', !!who); return ask(t, o, f); };
}
/** whoever stands before the player, when words come from somebody who was not named */
const nearest = () => { let b = 2.7, r = null; const pl = X.pl; for (const [q, at] of cast) { if (X.t - at > .5 || q.vis === 0) continue; const d = hy(q.x - pl.x, q.z - pl.z), a = Math.abs(wrap(Math.atan2(q.x - pl.x, q.z - pl.z) - pl.yaw)); if (d + a * .5 < b && Math.abs((q.y || 0) - pl.y) < 1) { b = d + a * .5; r = q; } } return r; };
/** where someone's eyes are */
const eyes = (p, v) => { const h = p.sat || /sit|squat/.test(p.act || '') ? 1.18 : 1.64 * (p.size || .93); return v.set(p.x, p.y + h, p.z); };
function meet(p) {
  if (who === p && w > 0) { hold = 4; return; } who = p; hold = 4; const pl = X.pl, a = Math.atan2(pl.x - p.x, pl.z - p.z); pl.yaw = a + Math.PI; eyes(p, A); let best = -1;
  for (const s of [1, -1]) { const b = a + s * .52, dx = Math.sin(b), dz = Math.cos(b); let r = Math.min(1.75, W.cast(A.x, A.y, A.z, dx, .03, dz, 2) - .25); for (const q of S.peds) if (q !== p && q.vis && Math.abs(q.x - p.x) < 2.6 && Math.abs(q.z - p.z) < 2.6) { const u = (q.x - p.x) * dx + (q.z - p.z) * dz, v = Math.abs((q.x - p.x) * dz - (q.z - p.z) * dx); if (u > .25 && u < 2.2 && v < .4) r = Math.min(r, Math.max(.2, u - .45)); } if (r > best + .15) { best = r; side = s; far = r; } }
}
export function step(dt, t, pl) { if (!who) return; const open = !el.hidden, d = hy(who.x - pl.x, who.z - pl.z); if (open) hold = 4; else { hold -= dt; if (pl.sp > .5) hold = 0; } if (d > 4.5 || who.vis === 0 || pl.car || pl.ride || pl.pax || pl.dead || pl.down > 0 || far < .75) hold = 0; w = Math.min(1, Math.max(0, w + (hold > 0 ? dt / .55 : -dt / .4))); if (hold <= 0 && w <= 0) { who = null; if (!open) el.classList.remove('talk'); } }
/** After the usual camera has been placed: draw it over to the conversation. */
export function blend(cam, foc) {
  if (!who || w <= 0) { S.crowd.talk = null; if (foc) foc.z = 0; return; } const k = w * w * (3 - 2 * w), pl = X.pl, tall = cam.aspect < 1; eyes(who, A); const a = Math.atan2(pl.x - who.x, pl.z - who.z) + side * .52, dx = Math.sin(a), dz = Math.cos(a), r = tall ? Math.min(1.9, far + .15) : far;
  B.set(A.x + dx * r, A.y + .05, A.z + dz * r); // the choices stand on the right of a wide screen and at the foot of a tall one: leave the face the rest
  const o = tall ? 0 : r * .3, rx = dz, rz = -dx; A.x += rx * o; A.z += rz * o; A.y -= tall ? r * .27 : r * .09; M4.lookAt(B, A, UP); Q.setFromRotationMatrix(M4); cam.position.lerp(B, k); cam.quaternion.slerp(Q, k); const f = tall ? 56 : 44; cam.fov += (f - cam.fov) * k; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (k > .35) { LOOK.p = who; LOOK.x = cam.position.x; LOOK.y = cam.position.y; LOOK.z = cam.position.z; S.crowd.talk = LOOK; } else S.crowd.talk = null; if (k > .5) pl.show = 0; if (foc) { eyes(who, A).project(cam); foc.set(A.x * .5 + .5, A.y * .5 + .42, k * .85); }
}
export const debug = () => ({ who, w, hold, side, far, cast });
