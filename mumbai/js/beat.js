// When a picture is made. The browser calls at every refresh of the screen (60, 120, 144 times a second); a machine that can only make 70 pictures a second would show some of
// them for one refresh and some for two, and that uneven step is seen as a judder. So a picture is made every n-th refresh, always the same n, and the city moves on by exactly
// the time that picture will be seen. n goes up when pictures keep coming late, and down again when the graphics card shows that it is done early.
export class Beat {
  constructor(P = 1 / 60) { Object.assign(this, { P, n: 1, ref: 0, shown: 0, base: 0, owed: 0, warm: 30, gaps: [], got: [], easy: 0, polls: 0, quick: 0, slow: 0, tries: 0, hold: 0, wide: 0, late: 0, count: 0, asked: false, changed: 0, late2: 0, polls2: 0, tight: 0, mute: false, fresh: false, worst: [0, 0, 0] }); }
  // tight: how many pictures are not ready two refreshes after they were begun, though most are: they reach the screen now a step early, now a step late
  get rate() { return 1 / (this.n * this.P); }
  get screen() { return 1 / this.P; }
  start() { this.n = 1; this.base = this.P; this.up = true; this.changed = this.ref; } // every refresh is tried first, while the start page is still up
  /** After a covered window or a pause: begin again without making up for it. */
  rest(t) { this.ref = this.shown = t / 1000; this.owed = 0; this.gaps.length = this.got.length = 0; }
  // the screen's own rate, from the time between two calls
  learn(g) {
    const L = this.gaps; L.push(g); if (this.warm > 0) { if (--this.warm) return; L.sort((a, b) => a - b); let m = L[L.length >> 1], s = 0, c = 0; for (const x of L) if (Math.abs(x - m) < m * .2) { s += x; c++; } m = s / c; this.P = Math.min(1 / 24, Math.max(1 / 480, m)); this.start(); L.length = 0; return; }
    if (L.length < 60) return; L.sort((a, b) => a - b); const P = this.P, l0 = L[12]; let lo = 0, c = 0; for (const x of L) if (x > l0 * .85 && x < l0 * 1.2) { lo += x; c++; } lo /= c; L.length = 0;
    if (lo < P * .8) { this.P = lo; this.n = Math.max(1, Math.round(this.n * P / lo)); this.base = this.n * lo; this.wide = 0; } // moved to a faster screen
    else if (Math.abs(lo - P) < P * .12) { this.P += (lo - P) * .3; this.wide = 0; }
    else if (lo > P * 1.7 && this.n > 1 && ++this.wide > 3) { this.P = lo; this.n = Math.max(1, Math.round(this.n * P / lo)); this.base = this.n * lo; this.wide = 0; } // not one call between two pictures for seconds: a slower screen
  }
  /** t: the browser's time stamp (ms). done(): has the card finished the last picture? floor: false while the picture itself can still be made cheaper.
   *  Returns 0 when this refresh is left out, otherwise the seconds the city moves on. */
  tick(t, done, floor = true) {
    t /= 1000; const g = t - this.ref; if (!(g > 0)) return 0; this.ref = t; this.learn(g); if (this.warm > 0) { this.shown = t; return 0; }
    const P = this.P, k = Math.max(1, Math.round((t - this.shown) / P)), n = this.n;
    if (k < n) { if (k === n - 1 && !this.asked) { this.asked = true; const d = done?.(); if (d !== undefined) { this.polls++; if (d) this.quick++; } } return 0; }
    const real = t - this.shown; this.shown = t; this.asked = false; if (n === 2 && k === 2) { const d = done?.(); if (d !== undefined) { this.polls2++; if (!d) this.late2++; } } this.gap = k * P; const pause = k > n + 5; if (!pause) { if (!this.mute) this.got.push(k); this.base += (k * P - this.base) * .08; if (k === n && Math.abs(this.base - n * P) < P * .06) this.base = n * P; if (k > n) this.late++; } this.count++;
    // a late picture is made up for over the next few, not in one jump; what a real pause cost is let go
    this.owed = Math.min(this.owed + real - this.base, .034); const give = Math.max(-this.base * .2, Math.min(this.base * .2, this.owed * .25)); this.owed -= give; if (this.got.length >= 45) this.judge(t, floor);
    return Math.min(.05, this.base + give);
  }
  judge(t, floor) {
    this.tight = this.polls2 > 20 ? this.late2 / this.polls2 : 0; this.polls2 = this.late2 = 0; this.fresh = true; const L = this.got.sort((a, b) => a - b), n = this.n, P = this.P, m = (L.length * .955) | 0; let s = 0; for (let i = 0; i < m; i++) s += L[i]; L.length = 0; const rate = m / s / P, F = 1 / (n * P), G = 1 / ((n + 1) * P); this.mean = 1 / rate;
    const low = G < 49, bad = rate < G + (low ? .4 : .85) * (F - G) && (!low || floor); this.slow = bad ? this.slow + 1 : 0;
    if (this.slow > (low || n === 1 ? 1 : 0) && G > 19) { this.n++; this.slow = this.easy = 0; if (t - this.changed < 8 && this.up) { this.tries++; this.hold = t + 15 * 2 ** Math.min(5, this.tries); } this.up = false; this.changed = t; this.base = this.n * P; }
    else if (n > 1) { const ok = this.polls ? this.quick > this.polls * .96 : rate > F * .985, need = this.polls ? 4 : 1e9; this.easy = ok && t > this.hold ? this.easy + 1 : 0; if (this.easy >= need || !ok && this.tight < .05 && rate > F * .985 && 1 / F < .018 && t > Math.max(this.changed, this.hold) + 90 * 2 ** Math.min(4, this.tries)) { this.n--; this.easy = 0; this.up = true; this.changed = t; this.base = this.n * P; } }
    else if (this.up && t - this.changed > 60) { this.up = false; this.tries = 0; } this.polls = this.quick = 0;
  }
}
