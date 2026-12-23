// Dance steps and gestures for people the things-to-do files direct. p.pose = step(...) is run by fun.js just before the body is posed:
// it picks one of the body's own acts, may put the hands somewhere, and returns how far to lift the feet.
const S = Math.sin, PI = Math.PI, ab = Math.abs;
const hands = (p, l, r) => { const s = S(p.yaw), c = Math.cos(p.yaw), at = (q) => [p.x + s * q[2] + c * q[0], p.y + q[1], p.z + c * q[2] - s * q[0]]; p.grab = [[3, at(l)], [5, at(r)]]; };
// each step takes the person and a beat count b (one a beat)
export const STEPS = {
  thumka(p, b) { p.act = 'dance'; return 0; }, bulb(p, b) { p.act = 'dance'; return 0; }, point(p, b) { p.act = 'dance'; return 0; },
  bhangra(p, b) { p.act = 'cheer'; return ab(S(b * PI)) * .1; },
  left(p, b) { p.act = 'wave'; p.yaw = (p.yb ?? p.yaw) + .75 * ab(S(b * PI * .5)); return 0; }, right(p, b) { p.act = 'clap'; p.yaw = (p.yb ?? p.yaw) - .75 * ab(S(b * PI * .5)); return 0; },
  up(p, b) { p.act = 'cheer'; if (p.yb !== undefined) p.yaw = p.yb; return 0; }, down(p, b) { p.act = 'crouch'; if (p.yb !== undefined) p.yaw = p.yb; return 0; }, jump(p, b) { p.act = 'cheer'; if (p.yb !== undefined) p.yaw = p.yb; return ab(S(b * PI)) * .34; },
  wait(p) { p.act = ''; if (p.yb !== undefined) p.yaw = p.yb; return 0; },
  // open arms at the end of a running shot
  open(p, b) { p.act = ''; const u = S(b * PI * .5) * .04; hands(p, [.62, 1.36 + u, .18], [-.62, 1.36 + u, .18]); return 0; },
  // dhol: both hands beating the heads of the drum slung in front
  drum(p, b) { p.act = ''; const l = Math.max(0, S(b * PI * 2)), r = Math.max(0, S(b * PI * 4 + 1)); hands(p, [.3 + l * .1, 1.0 + l * .07, .36], [-.3 - r * .1, 1.0 + r * .07, .36]); return ab(S(b * PI)) * .02; },
  namaste(p) { p.act = 'namaste'; return 0; },
  // holding up a pyramid, and the one on top
  brace(p, b) { p.act = 'hips'; return 0; }, top(p, b) { p.act = 'cheer'; return 0; },
  // throwing colour
  toss(p, b) { p.act = 'wave'; return 0; } };
// a pose hook that plays one named step, or whatever get() returns, at bps beats a second, offset by ph
export const step = (get, bps = 1.7, ph = 0) => (p, t) => { const k = typeof get === 'function' ? get() : get, f = STEPS[k]; p.grab = null; return f ? f(p, t * bps + ph) : 0; };
// run a person's hook; when it has just been taken away, hand the body back
export function run(p, t) { if (p.pose) { p._ps = 1; p.y += p.pose(p, t) || 0; } else if (p._ps) { p._ps = 0; p.grab = null; if (['dance', 'cheer', 'wave', 'clap', 'crouch', 'namaste', 'hips'].includes(p.act) && !p.keep) p.act = ''; } }
