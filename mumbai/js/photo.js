// The phone's camera. Time all but stands still, the interface steps aside, and the lens can be walked about within a few metres of the player:
// move, zoom, tilt, a selfie, five looks. The picture is what the screen shows, so what you see is what you keep.
import * as M from './map.js';
import * as W from './world.js';
import * as Star from './star.js';
import { wx } from './quirks.js';
const hy = Math.hypot, { clamp } = M, $ = i => document.getElementById(i), PI = Math.PI;
export const LOOKS = ['Seedha', 'Filmi', 'Barsaat', 'Purani', 'Akhbaar'];
let X, on = null, lens = null, ui, real = 0; const S0 = Math.sin, C0 = Math.cos;
export const open = () => !!on, state = () => on;
export function init(x) {
  X = x; uni = x.api.looks || null; X.camera = start; const st = document.createElement('style'); st.textContent = CSS; document.body.append(st); ui = document.createElement('div'); ui.id = 'snap'; ui.hidden = true; ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-label', 'Camera');
  ui.innerHTML = `<div class="sn-t"><span id="sn-l"></span><button data-a="shut">Put it away</button></div><div class="sn-g" aria-hidden="true"></div><div class="sn-b"><div class="sn-k" id="sn-k">${LOOKS.map((l, i) => `<button data-a="look" data-i="${i}">${l}</button>`).join('')}</div><div class="sn-s"><label>Zoom<input type="range" id="sn-z" min="0" max="100" aria-label="Zoom"></label><label>Tilt<input type="range" id="sn-r" min="-30" max="30" value="0" aria-label="Tilt"></label></div><div class="sn-r"><button data-a="self">Selfie</button><button data-a="up" class="hand" aria-label="Raise the camera">Up</button><button data-a="take" class="sn-o" aria-label="Take the picture"></button><button data-a="down" class="hand" aria-label="Lower the camera">Down</button><span class="desk sn-h">W A S D move, Q E height, scroll zooms, Space takes it</span></div></div><i id="sn-f"></i>`; document.body.append(ui);
  ui.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b) return; if (e.detail) b.blur(); const a = b.dataset.a; if (a === 'shut') shut(); else if (a === 'take') take(); else if (a === 'self') selfie(); else if (a === 'look') look(+b.dataset.i); });
  const hold = v => e => { const a = e.target.closest?.('button')?.dataset.a; if (on && (a === 'up' || a === 'down')) on.lift = v * (a === 'up' ? 1 : -1); }; ui.addEventListener('pointerdown', hold(1)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) ui.addEventListener(n, () => { if (on) on.lift = 0; });
  const z = $('sn-z'), r = $('sn-r'); z.oninput = () => { if (on) on.fov = 74 - z.value * .58; }; r.oninput = () => { if (on) on.roll = r.value * PI / 180; };
  addEventListener('keydown', key, true); addEventListener('wheel', e => { if (!on || !$('shot').hidden) return; e.stopImmediatePropagation(); zoom(e.deltaY * .02); }, { capture: true, passive: true });
  const p = $('shotp'); if (p) p.onclick = () => { $('shot').hidden = true; p.hidden = true; X.phone?.compose(last); shut(); }; $('shotx')?.addEventListener?.('click', () => { if (p) p.hidden = true; });
}
const held = {}; addEventListener('keyup', e => { delete held[e.code]; });
function key(e) { // while the camera is up, only walking keys go through to the game
  if (!on || e.ctrlKey || e.metaKey) return; const c = e.code; if (/^(KeyW|KeyA|KeyS|KeyD|Arrow|Shift)/.test(c) && e.target?.type !== 'range') return; if (e.target?.type === 'range' && /^Arrow/.test(c) || c === 'Tab') return e.stopImmediatePropagation(); e.stopImmediatePropagation(); const rev = !$('shot').hidden; if (rev) { if (c === 'Escape') { $('shot').hidden = true; e.preventDefault(); } return; }
  if (c === 'KeyQ' || c === 'KeyE') held[c] = 1; else if (c === 'KeyZ' || c === 'KeyX') held[c] = 1; if (e.repeat) return; const btn = e.target?.tagName === 'BUTTON'; if (c === 'Escape' || c === 'KeyO') shut(); else if (c === 'Space' && !btn || c === 'KeyF') { e.preventDefault(); take(); } else if (c === 'KeyC') selfie(); else if (/^Digit[1-5]$/.test(c)) look(+c[5] - 1);
}
const zoom = d => { on.fov = clamp(on.fov + d, 16, 74); const z = $('sn-z'); z.value = (74 - on.fov) / .58; };
export function look(i) { if (!on) return; on.look = i; $('sn-k').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }
// o.task: somebody else's picture to take: { at: {x, y, z}, r, line, done(marks, canvas) }
export function start(o = {}) {
  const pl = X.pl, c = lens; if (on || !c || X.api.busy() || pl.dead || pl.down > 0 || pl.rag) return false; const t = o.task || null; X.phone?.close(); const p = c.position; on = { x: p.x, y: p.y, z: p.z, fov: clamp(c.fov, 30, 66), roll: 0, look: 0, lift: 0, R: t?.r || 5, task: t, set: 0, act: pl.act, ex: X.api.yaw() };
  if (t) { const a = t.from ?? Math.atan2(pl.x - t.at.x, pl.z - t.at.z); on.x = t.at.x + S0(a) * 4; on.z = t.at.z + C0(a) * 4; on.y = t.at.y + 1.55; X.api.yaw(a + PI); X.api.pitch(-.04); on.fov = 50; }
  document.body.classList.toggle('snapping', true); ui.hidden = false; $('sn-l').textContent = t?.line || 'Time is standing still. Take your time.'; zoom(0); $('sn-r').value = 0; look(0); X.sfx({ t: 'click' }, .4); return true;
}
export function shut() { if (!on) return; const o = on, pl = X.pl; on = null; X.unseen = false; ui.hidden = true; document.body.classList.toggle('snapping', false); if (uni) uni.look.value = 0; if (pl.act !== o.act && o.self) pl.act = o.act; if (o.self) X.api.yaw(pl.yaw); X.api.pitch(-.04); o.task?.shut?.(); }
function selfie() { const pl = X.pl; if (!on || on.task) return; const s = S0(pl.yaw), c = C0(pl.yaw); on.self = 1; on.x = pl.x + s * 1.25 - c * .2; on.z = pl.z + c * 1.25 + s * .2; on.y = pl.y + 1.62; on.fov = 58; zoom(0); X.api.yaw(pl.yaw + PI); X.api.pitch(-.02); if (!pl.car && !pl.pax && !pl.ride && !pl.lock) { pl.act = X.pick(['wave', 'cheer', 'hips', 'namaste']); on.set = 1.1; } }
let shots = 0, last = null, uni = null, want = null; export const count = () => shots;
export function take() { if (!on || on.snap) return false; on.snap = 1; X.sfx({ t: 'click' }, 1); const f = $('sn-f'); if (f) { f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); } return true; }
// a stranger's quick picture of whatever is on the screen a moment from now
export const spy = (secs, f) => { if (!want) want = { at: X.t + secs, f }; };
const copy = (cv, w, h, zoomIn = 1, ox = .5, oy = .5) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), a = cv.width / cv.height, t = w / h, sh = (a > t ? cv.height : cv.width / t) / zoomIn, sw = sh * t; x.drawImage(cv, (cv.width - sw) * ox, (cv.height - sh) * oy, sw, sh, 0, 0, w, h); return c; };
export const shrink = (cv, w = 420) => copy(cv, w, Math.round(w * cv.height / cv.width));
export function after(cv) {
  if (want && X.t > want.at && !on) { const w = want; want = null; let c = null; try { c = copy(cv, 320, 230, 1.25 + Math.random() * .3, .3 + Math.random() * .4, .55); } catch { } w.f(c); }
  if (!on?.snap) return; on.snap = 0; const wide = cv.width > cv.height, L = Math.min(1600, Math.max(cv.width, cv.height)), k = L / Math.max(cv.width, cv.height), c = copy(cv, Math.round(cv.width * k), Math.round(cv.height * k)); void wide; done(c);
}
function done(c) { const marks = judge(); shots++; X.emit?.('photo', marks); if (on.task) { const t = on.task; t.done(marks, c); return; } last = { cv: c, marks, look: on.look }; $('shotimg').src = c.toDataURL('image/jpeg', .92); const p = $('shotp'); if (p) p.hidden = false; $('shot').hidden = false; document.exitPointerLock?.(); }
export const lastShot = () => last;
// ---- what is in the frame: used for likes, comments and other people's portraits
const V = { x: 0, y: 0, z: 0 }; function proj(x, y, z) { const a = lens.matrixWorldInverse.elements, p = lens.projectionMatrix.elements, X1 = a[0] * x + a[4] * y + a[8] * z + a[12], Y1 = a[1] * x + a[5] * y + a[9] * z + a[13], Z1 = a[2] * x + a[6] * y + a[10] * z + a[14], w = -Z1; V.x = p[0] * X1 / w; V.y = p[5] * Y1 / w; V.z = w; return V; }
export const sees = (x, y, z, m = .96) => { const q = proj(x, y, z); return q.z > .3 && Math.abs(q.x) < m && Math.abs(q.y) < m; };
export function judge() {
  const e = lens.position, m = { tilt: Math.abs(on?.roll || 0), fov: lens.fov, sights: [], star: null, me: 0, sunset: 0, night: X.night > .5, rain: wx.rain > .4, self: !!on?.self, look: on?.look || 0, where: M.area(e.x, e.z) }; for (const p of M.places) { if (!p.name || p.id === 'oval' || p.id === 'azad' || p.id === 'azadm') continue; const d = hy(p.x - e.x, p.z - e.z); if (d > 150 || d < 3) continue; if (sees(p.x, 6, p.z, 1.05) && W.cast(e.x, e.y, e.z, (p.x - e.x) / d, .02, (p.z - e.z) / d, Math.max(1, d - Math.max(p.hw || 0, p.hd || 0) - 9)) >= Math.max(1, d - Math.max(p.hw || 0, p.hd || 0) - 9.5)) m.sights.push(p.name); }
  const s = Star.now(); if (s && s.mode !== 'gone') { const p = Star.debug().cast[0]; if (hy(p.x - e.x, p.z - e.z) < 22 && sees(p.x, p.y + 1.5, p.z)) m.star = s.who.n; } const pl = X.pl; m.me = sees(pl.x, pl.y + 1.4, pl.z) ? 1 : 0; const t = X.api.clock() % 1440; m.sunset = t > 1040 && t < 1150 && M.coast(e.z) > e.x - 60 ? 1 : 0; return m;
}
// ---- doors for the main loop
export function still(dt) { real = dt; if (!on) return dt; if (on.set > 0) { on.set -= dt; return dt * .5; } return Math.min(dt, 1e-4); }
export function camera(cam, yaw, pitch) {
  lens = cam; if (!on) return false; const o = on, k = X.input(), dt = Math.min(.05, real), v = 2.4 * dt, s = S0(yaw), c = C0(yaw), up = ((held.KeyE ? 1 : 0) - (held.KeyQ ? 1 : 0) || o.lift) * 1.3 * dt; let x = o.x + (s * k.z - c * k.x) * v, z = o.z + (c * k.z + s * k.x) * v, y = o.y + up; if (held.KeyZ || held.KeyX) { o.roll = clamp(o.roll + (held.KeyX ? 1 : -1) * dt * .5, -.52, .52); $('sn-r').value = o.roll * 180 / PI; }
  const A = o.task?.at || X.pl, ax = A.x, ay = A.y + 1.3, az = A.z; let a = x - ax, b = y - ay, e = z - az, d = hy(a, b, e); if (d > .01) { const lim = Math.min(o.R, d < .6 ? 9 : W.cast(ax, ay, az, a / d, b / d, e / d, Math.min(d, o.R) + .25) - .2), q = Math.max(.3, Math.min(d, lim)) / d; x = ax + a * q; y = ay + b * q; z = az + e * q; } const g = W.height(x, z, Math.max(y, A.y + .4)) + .22; if (y < g) y = g; const B = X.inside?.box; if (B) { x = clamp(x, B[0], B[1]); z = clamp(z, B[2], B[3]); y = Math.min(y, B[4]); }
  if (!Number.isFinite(x + y + z)) { x = ax; y = ay + .4; z = az; } o.x = x; o.y = y; o.z = z; cam.position.set(x, y, z); cam.rotation.order = 'YXZ'; cam.rotation.set(pitch, yaw + PI, o.roll); if (Math.abs(cam.fov - o.fov) > .01) { cam.fov = o.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); if (uni) uni.look.value = o.look; X.unseen = !!o.task || hy(x - ax, y - ay - .3, z - az) < .55; return true; // whoever holds the camera is not in the picture
}
const CSS = `.snapping #hud{visibility:hidden}.snapping #stick{visibility:visible}
#snap{position:fixed;inset:0;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between;color:#fbf3df;text-shadow:0 1px 3px rgba(0,0,0,.8);z-index:7}#snap[hidden]{display:none}#snap button,#snap input{pointer-events:auto}
.sn-t{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:calc(12px + env(safe-area-inset-top)) 16px 0;font-weight:600}.sn-t button,.sn-r button,.sn-k button{background:rgba(9,28,35,.72);text-shadow:none;white-space:nowrap}
.sn-g{position:absolute;inset:0;background:linear-gradient(90deg,transparent calc(33.33% - 1px),rgba(251,243,223,.2) 33.33%,transparent calc(33.33% + 1px),transparent calc(66.66% - 1px),rgba(251,243,223,.2) 66.66%,transparent calc(66.66% + 1px)),linear-gradient(0deg,transparent calc(33.33% - 1px),rgba(251,243,223,.2) 33.33%,transparent calc(33.33% + 1px),transparent calc(66.66% - 1px),rgba(251,243,223,.2) 66.66%,transparent calc(66.66% + 1px))}
.sn-b{position:relative;display:grid;gap:10px;justify-items:center;padding:26px 14px calc(16px + env(safe-area-inset-bottom));background:linear-gradient(0deg,rgba(9,28,35,.82),transparent)}
.sn-k{display:flex;gap:6px;max-width:100%;overflow-x:auto;scrollbar-width:none}.sn-k button{min-height:44px;padding:6px 13px;font-size:15px;white-space:nowrap}.sn-k button[aria-pressed=true]{background:#fbf3df}
.sn-s{display:flex;gap:18px;width:min(520px,100%)}.sn-s label{flex:1;display:flex;gap:10px;align-items:center;font-size:15px;font-weight:600}.sn-s input{flex:1;min-width:0;height:32px;accent-color:#f5b81f}
.sn-r{display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap}.sn-r .sn-o{width:72px;height:72px;border-radius:50%;padding:0;background:#fbf3df;border:5px solid #f5b81f;box-shadow:0 0 0 3px rgba(9,28,35,.6)}.sn-h{font-size:14px}
#sn-f{position:absolute;inset:0;background:#fff;opacity:0}#sn-f.go{animation:snf .35s}@keyframes snf{from{opacity:.8}}
#shot{z-index:9}#shot .row{justify-content:center}@media(max-height:430px){.sn-b{padding-top:8px;gap:5px}.sn-r .sn-o{width:54px;height:54px}}`;
export const debug = () => ({ on, last, want, get lens() { return lens; } });
