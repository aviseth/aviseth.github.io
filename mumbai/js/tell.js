// A small scene of words: lines one after another, a question now and then, and what comes of the answer. It waits its turn and stops when the player walks away.
let X, q = null, w = 0, ask = null, open = null, gone = 0, done = null, from = null, said = [];
export const init = x => { X = x; }, busy = () => !!q, stop = () => { q = ask = open = done = null; };
// list: [who, words], { ask: title, o: [[answer, more lines or f]] }, or a function. at: whom you are talking to
export function tell(list, f, at = null) { q = [...list]; w = 0; ask = open = null; done = f || null; from = at || { x: X.pl.x, z: X.pl.z }; said = []; }
export function step(dt) {
  if (!q) return; const pl = X.pl; if (pl.dead || pl.down > 0 || Math.hypot(pl.x - from.x, pl.z - from.z) > 11) return stop(); if (X.api.busy()) { gone = 0; return; }
  if (open) { if ((gone += dt) < 1.2) return; ask = open; open = null; w = 0; } if ((w -= dt) > 0) return;
  if (ask) { const L = open = ask; ask = null; gone = 0; const mine = q; X.api.ask(L.ask, L.o.map(a => a[0]), i => { if (q !== mine) return; open = null; said.push(i); const a = L.o[i]; if (!L.quiet) X.say('You', a[2] || a[0], 1.8); w = L.quiet ? .1 : 1.8; if (typeof a[1] === 'function') { const r = a[1](); if (Array.isArray(r)) q.unshift(...r); } else if (a[1]) q.unshift(...a[1]); }); return; }
  const L = q.shift(); if (!L) { const f = done, s = said; q = null; done = null; f?.(s); return; } if (typeof L === 'function') { const mine = q, r = L(); if (q === mine && Array.isArray(r)) q.unshift(...r); return; } if (L.ask) { ask = L; w = 0; return; } w = 1.5 + L[1].length * .048; X.say(L[0], L[1], w + .4); if (!q.length) w *= .75;
}
