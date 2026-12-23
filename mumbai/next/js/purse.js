// The rupee purse: a fair sum to start with, earned and spent all over the city. The figure shows only when it changes.
let n = 2500, el, tm = 0, shown = 2500; const fmt = v => '₹' + Math.round(v).toLocaleString('en-IN');
export const purse = () => n, rupees = fmt;
const ears = []; export const watch = f => ears.push(f); // told of every rupee in or out: (amount, why)
function show(d, why) { if (Math.abs(d) >= 1) for (const f of ears) f(d, why); el ||= document.getElementById('purse'); if (!el) return; el.textContent = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = fmt(n); b.textContent = (d > 0 ? ' +' : ' −') + fmt(Math.abs(d)).slice(1) + (why ? '  ' + why : ''); b.className = d > 0 ? 'up' : 'dn'; el.append(a, b); el.style.opacity = 1; clearTimeout(tm); tm = setTimeout(() => { el.style.opacity = 0; }, 3600); shown = n; }
export function earn(v, why = '') { v = Math.max(0, Math.round(v)); if (!v) return n; n += v; show(v, why); return n; }
// false when the purse is too thin: nothing is taken
export function spend(v, why = '') { v = Math.max(0, Math.round(v)); if (v > n) return false; if (!v) return true; n -= v; show(-v, why); return true; }
export const peek = () => { show(0.0001, ''); if (el) el.lastChild.textContent = ''; };
