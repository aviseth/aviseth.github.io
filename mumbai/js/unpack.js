// Opens the packed people and motion files. Used beside the page by kitter.js, and by humans.js itself where there is no worker.
const R2 = Math.SQRT2;
const bytes = s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const d = atob(s), u = new Uint8Array(d.length); for (let i = 0; i < u.length; i++) u[i] = d.charCodeAt(i); return u; };
/** The files are small modules, `export const X=<JSON>;` and `export default "<base64>";`, read here as text: [the JSON, the bytes]. */
export function open(buf) { const s = new TextDecoder().decode(buf), i = s.indexOf('export const '), j = s.indexOf('export default "', i), a = s.indexOf('=', i) + 1; return [JSON.parse(s.slice(a, s.lastIndexOf(';', j))), bytes(s.slice(j + 16, s.lastIndexOf('"')))]; }
/** clips: per frame a pelvis offset and 28 local rotations, three smallest components each. The first frame is repeated at the end so sampling never wraps. */
export function unclip(C, b) {
  const S = new Uint16Array(b.buffer, b.byteOffset, b.length >> 1), I = new Int16Array(b.buffer, b.byteOffset, b.length >> 1), tot = C.clips.reduce((s, c) => s + c.c + 1, 0), QF = new Float32Array(tot * 112), PF = new Float32Array(tot * 3), v = [0, 0, 0]; let o = 0;
  for (const c of C.clips) { const a = c.o * 87; c.o = o; for (let f = 0; f <= c.c; f++) { const s = a + f % c.c * 87; for (let k = 0; k < 3; k++) PF[(o + f) * 3 + k] = I[s + k] / 5000; for (let b = 0; b < 28; b++) { const u = s + 3 + b * 3, x = S[u], y = S[u + 1], z = S[u + 2], k = x >> 15 | y >> 15 << 1, d = (o + f) * 112 + b * 4; v[0] = ((x & 32767) / 32767 - .5) * R2; v[1] = ((y & 32767) / 32767 - .5) * R2; v[2] = (z / 32767 - .5) * R2; let j = 0, t = 0; for (let i = 0; i < 4; i++) if (i !== k) { QF[d + i] = v[j]; t += v[j] * v[j]; j++; } QF[d + k] = Math.sqrt(Math.max(0, 1 - t)); if (f) { let q = 0; for (let i = 0; i < 4; i++) q += QF[d + i] * QF[d + i - 112]; if (q < 0) for (let i = 0; i < 4; i++) QF[d + i] *= -1; } } } o += c.c + 1; }
  return { QF, PF, clips: C.clips };
}
/** Joint positions of the bind poses, 32 a skeleton: the 28 of the files, then jaw, eyelids and the two eyes. */
export function binds(H) { const O = {}; for (const s in H.bind) { const B = O[s] = new Float32Array(96), b = H.bind[s]; b.slice(0, 28).forEach((v, i) => v.forEach((c, k) => B[i * 3 + k] = c / 100)); for (let k = 0; k < 3; k++) { B[84 + k] = b[28][k] / 100; B[87 + k] = (b[29][k] + b[30][k]) / 200; B[90 + k] = b[29][k] / 100; B[93 + k] = b[30][k] / 100; } } return O; }
