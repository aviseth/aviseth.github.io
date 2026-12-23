// Remembers where the player was, keeps the game's files on the device, and says when a newer version is on the site.
const FRESH = 14 * 864e5;
/** The place to carry on from: [x, z, yaw, name], or null. */
export const last = saved => { const l = saved.last; return l && Date.now() - l.at < FRESH && [l.x, l.z, l.yaw].every(Number.isFinite) ? l : null; };
let t = 0;
export function note(dt, pl, inside, keep, name) { if ((t += dt) < 4) return; t = 0; if (inside || pl.car || pl.pax || pl.ride || pl.lock || pl.dead || pl.corpse || pl.air || pl.y > 1.2 || pl.y < -.6) return; keep({ last: { x: +pl.x.toFixed(2), z: +pl.z.toFixed(2), yaw: +pl.yaw.toFixed(2), n: name, at: Date.now() } }); }
export function files() {
  const H = window.__H; if (!H || window.__plain || !navigator.serviceWorker) return; const abs = k => new URL(k + '?h=' + H[k], document.baseURI).href, all = Object.keys(H).map(abs);
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => setTimeout(() => r.active?.postMessage({ keep: all, have: performance.getEntriesByType('resource').map(e => e.name).filter(n => n.includes('?h=')) }), 6000)).catch(() => 0);
}
export function news(el) {
  if (!window.__B || window.__plain) return; let told = 0; const look = async () => { if (told || document.hidden) return; try { const r = await fetch('version.json?' + Date.now(), { cache: 'no-store' }), v = (await r.json()).v; if (v && v !== window.__B) { told = 1; el.hidden = false; document.exitPointerLock?.(); } } catch { } };
  el.querySelector('button').onclick = () => location.reload(); setInterval(look, 24e4); document.addEventListener('visibilitychange', look);
}
