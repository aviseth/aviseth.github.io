// The rupee purse: a fair sum to start with, earned and spent all over the city. The figure shows only when it changes.
const KEY = 'mumbai-purse'; /* a new arrival has what Maa gave; whoever has been here before keeps what they had */ export let fresh = false; let n = (() => { try { const v = parseInt(localStorage.getItem(KEY)); if (v >= 0) return Math.max(100, v); if (localStorage.getItem('mumbai')) return 2500; fresh = true; localStorage.setItem(KEY, 500); return 500; } catch { return 500; } })(), el, tm = 0, shown = n; const fmt = v => '₹' + Math.round(v).toLocaleString('en-IN');
export const purse = () => n, rupees = fmt;
const ears = []; export const watch = f => ears.push(f); // told of every rupee in or out: (amount, why)
function show(d, why) { if (Math.abs(d) >= 1) { try { localStorage.setItem(KEY, n); } catch { } for (const f of ears) f(d, why); } el ||= document.getElementById('purse'); if (!el) return; el.textContent = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = ''; b.textContent = (d > 0 ? ' +' : ' −') + fmt(Math.abs(d)).slice(1) + (why ? '  ' + why : ''); b.className = d > 0 ? 'up' : 'dn'; el.append(a, b); el.style.opacity = 1; clearTimeout(tm); tm = setTimeout(() => { el.style.opacity = 0; }, 3600); shown = n; }
export function earn(v, why = '') { v = Math.max(0, Math.round(v)); if (!v) return n; n += v; show(v, why); return n; }
// false when the purse is too thin: nothing is taken
export function spend(v, why = '') { v = Math.max(0, Math.round(v)); if (v > n) return false; if (!v) return true; n -= v; show(-v, why); return true; }
/** What a fine may take: never more than a share of what is there, so that nobody is ruined by a red light. */ export const fair = (v, share = .15) => Math.min(v, n, Math.max(20, Math.round(n * share / 10) * 10));
export const peek = () => { show(0.0001, ''); if (el) el.lastChild.textContent = ''; };
// straight to a figure, told to nobody: only the story does this, and it gives back what it put aside
export const set = v => { n = Math.max(0, Math.round(v)); show(0.0001, ''); if (el) el.lastChild.textContent = ''; try { localStorage.setItem(KEY, n); } catch { } };
