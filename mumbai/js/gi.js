// Light that bounces, and lamps that really fall on things. For a grid of points near the ground it is known how much sky each sees and from where, how much sunlit ground and wall it sees with the
// sun in four places, and what every lamp, bulb and shop sends to it, walls in between counted. Only shares are kept, never colours of the hour, so the day can go on turning.
// All of it was worked out beforehand (gibake.js) and comes as two small pictures; here they are unfolded into one 3D texture, which a pixel reads once or twice.
import { THREE, U } from './core.js';
import { lamps, decks } from './world.js';
import { lots, places, edges } from './map.js';
import { META } from './gimeta.js';
import { unfold } from './stream.js';
const { clamp } = THREE.MathUtils;
export const BOX = [-436, 416, -792, 796], PY0 = .4, PA = 4.4, PQ = 1.25; // the ground it covers; the heights are .4 m + 4.4 (1.25^k - 1), the same numbers as in core.js
export const SUNS = [450, 720, 900, 1062]; // the minutes of the day for which bounced sunlight is kept
let ready = false, f = 0, live = false; const day = [0, 0, 0, 0]; export const st = { on: true }, later = () => { live = true; };
/** A cheap mark of the city: buildings, places, roads, decks and street lamps. The pictures carry the mark of the city they were made from. */
export function stamp() { let h = 2166136261; const add = (...a) => { for (const v of a) { h ^= Math.round((v || 0) * 4) & 0xffffff; h = Math.imul(h, 16777619) >>> 0; } }; for (const b of lots) add(b.x, b.z, b.hw, b.hd, b.r, b.fl); for (const p of places) add(p.x, p.z, p.hw, p.hd); for (const e of edges) add(e.len, e.w); for (const d of decks) if (!d.thin) add(d.x, d.z, d.y0, d.y1); for (const l of lamps) if (l[2] >= 15) add(l[0], l[1], l[2]); return h.toString(36); }
/** Tells the shaders where the grid lies. n: heights of sky, of bounce, of lamps, and all together; top: above this the sky opens. */
export function seat(t, { nx, nz, c, x, z, n, top }) { U.uGi.value = t; U.uGiA.value.set(x, z, 1 / (nx * c), 1 / (nz * c)); U.uGiN.value.set(...n); U.uGiP.value.y = c * .7; U.uGiP.value.w = top; f = live ? 0 : 1; ready = true; }
let coming; /** Starts fetching the pictures; early in loading, while other things are built. */
export const fetchGrid = small => coming ||= (async m => { const B = await Promise.all([`tex/gi_${m.id}_day.webp`, `tex/gi_${m.id}_night.webp`].map(async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.blob(); })); return { m, L: await unfold(B, m) }; })(small ? META.small : META.big);
/** Hands the heights to the graphics card, one at a time with a pause between. */
export async function load(r, small, tick) {
  const { m, L } = await fetchGrid(small), { nx, nz } = m, D = L.length, gl = r.getContext(), t = new THREE.Data3DTexture(null, nx, nz, D); t.minFilter = t.magFilter = THREE.LinearFilter; t.source.dataReady = false; t.needsUpdate = true; r.initTexture(t); const g = r.properties.get(t).__webglTexture, frame = () => new Promise(q => { let d = 0; const e = () => { if (!d) { d = 1; q(); } }; requestAnimationFrame(e); setTimeout(e, 150); });
  for (let l = 0; l < D; l++) { r.state.bindTexture(gl.TEXTURE_3D, g); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, l, nx, nz, 1, gl.RGBA, gl.UNSIGNED_BYTE, L[l]); L[l] = null; await (live ? frame() : l % 4 === 3 ? tick() : 0); }
  const s = stamp(); if (s !== META.stamp) console.warn(`the light grid was made from another city (${META.stamp}, now ${s}): run /home/claude/t/bake.sh`); seat(t, { ...m, n: [...m.n, D] }); return { nx, nz, D, mb: nx * nz * D * 4 / 1e6, stamp: s };
}
/** Every frame: which of the four suns the bounce is read from, its strength, and whether the grid belongs to the place shown (halls and stadiums bring flat light of their own). */
export function hour(m, col, k, here, low) { const P = U.uGiP.value; if (ready && f < 1) f = Math.min(1, f + .012); P.x = here && st.on ? f : 0; P.z = low ? 1 : 0; m = (m % 1440 + 1440) % 1440; let i = 0; while (i < 3 && m > SUNS[i + 1]) i++; day[0] = day[1] = day[2] = day[3] = 0; const u = i === 3 ? 0 : clamp((m - SUNS[i]) / (SUNS[i + 1] - SUNS[i]), 0, 1); day[i] = 1 - u; if (i < 3) day[i + 1] = u; U.uGiW.value.set(day[0], day[1], day[2], day[3]); U.uGiC.value.setRGB(col[0] * k, (col[1] * .85 + col[0] * .08) * k, (col[2] * .7 + col[0] * .08) * k); }
