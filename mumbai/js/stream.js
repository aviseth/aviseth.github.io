// Pictures that arrive while someone is playing: decoded beside the page, then handed to the graphics card a strip per frame.
import * as THREE from 'three';
let R0, PF = null, tell; const known = new Promise(r => { tell = r; }); // PF: which pressed formats this card reads, c for colour (up to four channels), n for two unrelated channels
export const use = r => { R0 = r; const e = n => { try { return r.getContext().getExtension(n); } catch { return null; } }; const soft = () => { try { return /swiftshader|llvmpipe|software|basic render/i.test(r.getContext().getParameter(e('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)); } catch { return false; } }; // without a real graphics card pressing would cost seconds and save nothing; ?press insists, ?raw forbids
  if (!/[?&]raw\b/.test(location.search) && !(globalThis.__frail || globalThis.__safe) && (/[?&]press\b/.test(location.search) || !soft()) && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') { const c = e('EXT_texture_compression_bptc') ? ['bc7', 0x8E8C, 0x8E8D] : e('WEBGL_compressed_texture_astc') ? ['astc', 0x93B0, 0x93D0] : null, n = e('EXT_texture_compression_rgtc') ? ['bc5', 0x8DBD] : e('WEBGL_compressed_texture_etc') ? ['eac', 0x9272] : null; if (c && n) PF = { c, n }; } tell(); };
let w, n = 0, dead = false; const wait = new Map();
function hire() { if (w || dead) return w; try { w = new Worker(window.__H ? new URL(window.__u('js/decoder.js'), document.baseURI) : new URL('./decoder.js', import.meta.url)); w.onmessage = ({ data: m }) => { const p = wait.get(m.id); wait.delete(m.id); m.err ? p?.[1](new Error(m.err)) : p?.[0](Object.assign(m.out, { ms: m.ms })); }; w.onerror = () => { dead = true; for (const p of wait.values()) p[1](new Error('no decoder')); wait.clear(); }; } catch { dead = true; } return w; }
/** Bytes of a picture, or of parts of it (cuts: [x, y, w, h] as fractions). Null when this browser cannot do it beside the page. */
export async function pixels(u, o = {}) { if (!hire() || dead) return null; try { return await new Promise((a, b) => { const id = ++n; wait.set(id, [a, b]); w.postMessage({ id, u: new URL(window.__u?.(u) ?? u, document.baseURI).href, ...o }); }); } catch { return null; } }
/** The heights of the light grid, from its two pictures. */
export async function unfold(src, m) { if (!hire() || dead) throw new Error('no decoder'); return new Promise((a, b) => { const id = ++n; wait.set(id, [a, b]); w.postMessage({ id, grid: { src, m } }); }); }
const frame = () => new Promise(r => { let done = 0; const f = () => { if (!done) { done = 1; r(); } }; requestAnimationFrame(f); setTimeout(f, 120); });
const BYTES = 1.5e6;
/** Fill a texture strip by strip. `set` runs first, for its filters and colour space. */
export async function fill({ d, w, h }, set, R = R0) {
  const red = d.length === w * h, t = new THREE.DataTexture(null, w, h, red ? THREE.RedFormat : THREE.RGBAFormat); t.flipY = false; t.premultiplyAlpha = false; t.unpackAlignment = 1; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; set?.(t);
  const mips = t.generateMipmaps; t.image.data = d; t.source.dataReady = false; t.needsUpdate = true; R.initTexture(t); const gl = R.getContext(), g = R.properties.get(t).__webglTexture, F = red ? gl.RED : gl.RGBA, row = w * (red ? 1 : 4), rows = Math.max(16, BYTES / row | 0);
  for (let y = 0; y < h; y += rows) {
    await frame(); const k = Math.min(rows, h - y); R.state.bindTexture(gl.TEXTURE_2D, g); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, k, F, gl.UNSIGNED_BYTE, d, y * row);
  }
  if (mips) { await frame(); R.state.bindTexture(gl.TEXTURE_2D, g); gl.generateMipmap(gl.TEXTURE_2D); } t.image.data = null; return t;
}

// ---- pressed pictures: the worker turns a file (or a painted canvas) into the blocks the card reads directly, a quarter of the memory; nothing extra is downloaded.
// Where that is not possible every caller gets null and goes on with plain pictures, laid out the same way.
export const squeezed = { in: 0, ms: 0, n: 0, kept: 0, stowed: 0 }; // bytes on the card, time spent pressing, sheets, found on the device, written to it
/** src: addresses, bitmaps or { data, width, height }. outs: { f: 'c' | 'n', w, h or k: [x, y] share of the picture, srgb, code, o }, see packer.js. id: a name for sources that are not files. */
export async function press(src, outs, id) {
  await known; if (!PF) return null; const S0 = await shelved(), key = S0 && keyOf(src, outs, id), kept = key && await take(S0, key); if (kept) { squeezed.kept++; return kept; }
  if (!hire() || dead) return null; const no = ++n;
  try { // the page itself fetches: its fetch knows the stamps, waits its turn and tries again, and the kept files are found by it
    const S = await Promise.all(src.map(async q => { if (typeof q === 'function') return q(); if (typeof q !== 'string') return q; const r = await fetch(q); if (!r.ok) throw new Error(q + ' ' + r.status); return r.blob(); })), lib = new URL(window.__u?.('js/packer.js') ?? 'js/packer.js', document.baseURI).href;
    const out = await new Promise((a, b) => { wait.set(no, [a, b]); w.postMessage({ id: no, pack: { lib, src: S, outs: outs.map(o => ({ ...o, f: PF[o.f][0] })) } }, S.filter(q => !(q instanceof Blob)).map(q => q.data ? q.data.buffer : q)); });
    squeezed.ms += out.ms; const L = Object.assign(out.map((q, i) => ({ ...q, F: glOf(outs[i]) })), { ms: out.ms }); if (key) hold(key, L); return L;
  } catch (e) { console.warn('pictures stay plain:', e.message); return null; }
}
const glOf = o => o.srgb ? PF[o.f][2] : PF[o.f][1];
// ---- pressed blocks are kept on the device for the next visit, named after the content of the files they came from, the format and the size. Written only once the player is walking.
// Everything here may be refused (private windows, a full disk): then the pictures are simply pressed again next time.
const SHELF = 'mumbai-pressed', CAP = 4e8, INDEX = 'pressed/index', at = k => new URL(k === INDEX ? k : 'pressed/' + k, document.baseURI).href; let shelf, walking = false, full = false, busy = false; const queue = [], used = new Set();
const h53 = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const shelved = () => shelf ||= (async () => { if (!window.__H || !window.caches) return null; const c = await caches.open(SHELF), r = await c.match(at(INDEX)); return { c, ix: r ? await r.json() : {} }; })().catch(() => null);
function keyOf(src, outs, id) { const H = window.__H, P = H['js/packer.js']; if (!P) return null; const what = id ? window.__B && [window.__B, id] : src.every(u => typeof u === 'string' && H[u]) && src.map(u => H[u]); if (!what) return null; const shape = JSON.stringify(outs), k = h53(JSON.stringify([1, P, what, PF.c[0], PF.n[0], shape])); return { k: k + h53('b' + shape + what), m: h53(JSON.stringify([id ? id.split(' ')[0] : src, PF.c[0], outs.map(o => [o.w, o.h, o.k, o.o])])) }; }
async function take(S, { k }) { const e = S.ix[k]; if (!e) return null; try { const r = await S.c.match(at(k)), b = r && await r.arrayBuffer(); if (!b || b.byteLength !== e.b) { delete S.ix[k]; return null; } let o = 0; const L = e.o.map(([w, h, n, F, len]) => { const q = { w, h, n, F, d: new Uint8Array(b, o, len) }; o += len; return q; }); L.ms = 0; used.add(k); return L; } catch { return null; } }
function hold({ k, m }, L) { if (full) return; const b = L.reduce((s, q) => s + q.d.length, 0); queue.push({ k, m, b, l: walking ? 0 : 1, o: L.map(q => [q.w, q.h, q.n, q.F, q.d.length]), blob: new Blob(L.map(q => q.d)) }); if (walking) pump(); } // a Blob lives outside the page's own memory and may be paged out
const nap = ms => new Promise(r => setTimeout(r, ms));
/** A small note kept with the sheets, good for this build of the game only: remember('x', anything JSON can hold), later await recall('x'). */
export async function recall(name) { await known; if (!PF || !window.__B) return null; const e = (await shelved())?.ix['@' + name]; return e && e.v === window.__B + PF.c[0] ? e.j : null; }
export function remember(name, j) { if (!PF || !window.__B || full) return; queue.push({ note: '@' + name, j }); if (walking) pump(); }
/** The player is walking: what was pressed may now be written down, a piece at a time. */
export function stow(ms = 8000) { if (walking) return; walking = true; setTimeout(pump, ms); }
async function pump() {
  if (busy || full) return; busy = true; const S = await shelved(); if (!S) { full = true; queue.length = 0; busy = false; return; }
  try {
    if (!S.swept) { S.swept = true; for (const q of await S.c.keys()) if (q.url !== at(INDEX) && !S.ix[q.url.split('/').pop()]) await S.c.delete(q); const now = Date.now(); for (const k of used) if (S.ix[k]) S.ix[k].t = now; }
    const save = () => S.c.put(at(INDEX), new Response(JSON.stringify(S.ix))), drop = async k => { delete S.ix[k]; await S.c.delete(at(k)); };
    if (!queue.length) await save();
    while (queue.length) {
      await nap(250); const q = queue.shift(); if (q.note) { S.ix[q.note] = { b: 0, m: q.note, l: 1, t: Date.now(), v: window.__B + PF.c[0], j: q.j }; await save(); continue; } for (const k in S.ix) if (S.ix[k].m === q.m && k !== q.k) await drop(k); // an older version of the same sheet
      const sum = () => Object.values(S.ix).reduce((s, e) => s + e.b, 0); while (sum() + q.b > CAP) { const old = Object.keys(S.ix).filter(k => k[0] !== '@' && (!S.ix[k].l || !used.has(k) && q.l)).sort((a, b) => S.ix[a].l - S.ix[b].l || S.ix[a].t - S.ix[b].t)[0]; if (!old) break; await drop(old); } if (sum() + q.b > CAP) continue; // what loading needs stays; near detail comes and goes
      const est = await navigator.storage?.estimate?.().catch(() => null); if (est?.quota && est.quota - est.usage < q.b + 5e7) throw new Error('no room');
      await S.c.put(at(q.k), new Response(q.blob)); S.ix[q.k] = { b: q.b, m: q.m, l: q.l, o: q.o, t: Date.now() }; used.add(q.k); await save(); squeezed.stowed++;
    }
  } catch (e) { full = true; queue.length = 0; console.warn('pressed pictures are not kept:', e.message); } busy = false;
}
const GLP = { [THREE.RepeatWrapping]: 10497, [THREE.ClampToEdgeWrapping]: 33071, [THREE.LinearFilter]: 9729, [THREE.LinearMipmapLinearFilter]: 9987 };
/** An empty pressed picture takes the place of texture t's own on the card. three only ever binds it, so any texture that is not painted again can be swapped like this. */
export function seat(t, { F, w, h, n }, deep = 0) {
  if (R0.properties.get(t).__webglInit) t.dispose(); // already on the card as a plain picture
  const gl = R0.getContext(), T = deep ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D; if (!deep) { t.isDataTexture = true; t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.flipY = false; t.source = new THREE.Source({ data: new Uint8Array(4), width: 1, height: 1 }); } t.needsUpdate = true; R0.initTexture(t);
  const P = R0.properties.get(t), old = P.__webglTexture, g = gl.createTexture(), A = gl.getExtension('EXT_texture_filter_anisotropic'); R0.state.bindTexture(T, g); gl.texParameteri(T, gl.TEXTURE_WRAP_S, GLP[t.wrapS]); gl.texParameteri(T, gl.TEXTURE_WRAP_T, GLP[t.wrapT]); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (A && t.anisotropy > 1) gl.texParameterf(T, A.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, R0.capabilities.getMaxAnisotropy()));
  if (deep) gl.texStorage3D(T, n, F, w, h, deep); else gl.texStorage2D(T, n, F, w, h); gl.deleteTexture(old); P.__webglTexture = g; t.image = { width: w, height: h, depth: deep || 1, data: null }; t.pressed = true; return t;
}
/** Hand the blocks over: all at once while loading, a strip a frame during play (slow). */
export async function lay(t, q, layer = -1, slow = false) {
  const gl = R0.getContext(), g = R0.properties.get(t).__webglTexture, T = layer < 0 ? gl.TEXTURE_2D : gl.TEXTURE_2D_ARRAY; let at = 0, left = 0;
  for (let l = 0; l < q.n; l++) { const x = Math.max(1, q.w >> l), y = Math.max(1, q.h >> l), row = (x + 3 >> 2) * 16, R = y + 3 >> 2; for (let j = 0; j < R;) { if (slow && left <= 0) { await frame(); left = BYTES; } const k = slow ? Math.min(R - j, Math.max(4, left / row | 0)) : R, H = Math.min(k * 4, y - j * 4), b = q.d.subarray(at, at + k * row); R0.state.bindTexture(T, g); if (layer < 0) gl.compressedTexSubImage2D(T, l, 0, j * 4, x, H, q.F, b); else gl.compressedTexSubImage3D(T, l, 0, j * 4, layer, x, H, 1, q.F, b); at += k * row; left -= k * row; j += k; } }
  squeezed.in += at; squeezed.n++; return t;
}
/** A new texture from pressed blocks. */
export async function made(q, set, slow) { const t = new THREE.Texture(); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; set?.(t); seat(t, q); return lay(t, q, -1, slow); }
/** Press a texture painted at load time, before the card has seen it. The canvas or the bytes are let go as after a normal upload. */
export async function squeeze(t, f = 'c', id) {
  await known; if (!PF || !t || t.pressed) return false; const im = t.image, srgb = t.colorSpace === THREE.SRGBColorSpace; if (!im || im.width & 3 || im.height & 3) return false;
  const src = () => im.data ? { data: new Uint8Array(im.data), width: im.width, height: im.height } : createImageBitmap(im, { imageOrientation: t.flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), q = await press([src], [{ f, w: im.width, h: im.height, srgb }], id && `${id} ${im.width}x${im.height}`); if (!q) return false; const done = t.onUpdate; t.onUpdate = null; seat(t, q[0]); await lay(t, q[0]); done?.(t); t.image = { width: q[0].w, height: q[0].h, data: null }; return true;
}
export const pressing = () => !!PF;
/** For tests and ?vram. */
export const shelfState = () => ({ idle: !busy && !queue.length, full, waiting: queue.length });
