// Pictures that arrive while someone is playing: decoded beside the page, then handed to the graphics card a strip per frame.
import * as THREE from 'three';
let R0, PF = null, tell; const known = new Promise(r => { tell = r; }); // PF: which pressed formats this card reads, c for colour (up to four channels), n for two unrelated channels
export const use = r => { R0 = r; const e = n => { try { return r.getContext().getExtension(n); } catch { return null; } }; const soft = () => { try { return /swiftshader|llvmpipe|software|basic render/i.test(r.getContext().getParameter(e('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)); } catch { return false; } }; // without a real graphics card pressing would cost seconds and save nothing; ?press insists, ?raw forbids
  if (!/[?&]raw\b/.test(location.search) && (/[?&]press\b/.test(location.search) || (false && !soft())) && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') { const c = e('EXT_texture_compression_bptc') ? ['bc7', 0x8E8C, 0x8E8D] : e('WEBGL_compressed_texture_astc') ? ['astc', 0x93B0, 0x93D0] : null, n = e('EXT_texture_compression_rgtc') ? ['bc5', 0x8DBD] : e('WEBGL_compressed_texture_etc') ? ['eac', 0x9272] : null; if (c && n) PF = { c, n }; } tell(); };
let w, n = 0, dead = false; const wait = new Map();
function hire() { if (w || dead) return w; try { w = new Worker(window.__H ? new URL(window.__u('js/decoder.js'), document.baseURI) : new URL('./decoder.js', import.meta.url)); w.onmessage = ({ data: m }) => { const p = wait.get(m.id); wait.delete(m.id); m.err ? p?.[1](new Error(m.err)) : p?.[0](Object.assign(m.out, { ms: m.ms })); }; w.onerror = () => { dead = true; for (const p of wait.values()) p[1](new Error('no decoder')); wait.clear(); }; } catch { dead = true; } return w; }
/** Bytes of a picture, or of parts of it (cuts: [x, y, w, h] as fractions). Null when this browser cannot do it beside the page. */
export async function pixels(u, o = {}) { if (!hire() || dead) return null; try { return await new Promise((a, b) => { const id = ++n; wait.set(id, [a, b]); w.postMessage({ id, u: new URL(window.__u?.(u) ?? u, document.baseURI).href, ...o }); }); } catch { return null; } }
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
export const squeezed = { in: 0, ms: 0, n: 0 };
/** src: addresses, bitmaps or { data, width, height }. outs: { f: 'c' | 'n', w, h or k: [x, y] share of the picture, srgb, code, o }, see packer.js. */
export async function press(src, outs) {
  await known; if (!PF || !hire() || dead) return null; const id = ++n;
  try { // the page itself fetches: its fetch knows the stamps, waits its turn and tries again, and the kept files are found by it
    const S = await Promise.all(src.map(async q => { if (typeof q !== 'string') return q; const r = await fetch(q); if (!r.ok) throw new Error(q + ' ' + r.status); return r.blob(); })), lib = new URL(window.__u?.('js/packer.js') ?? 'js/packer.js', document.baseURI).href, out = await new Promise((a, b) => { wait.set(id, [a, b]); w.postMessage({ id, pack: { lib, src: S, outs: outs.map(o => ({ ...o, f: PF[o.f][0] })) } }, S.filter(q => !(q instanceof Blob)).map(q => q.data ? q.data.buffer : q)); }); squeezed.ms += out.ms; return Object.assign(out.map((q, i) => ({ ...q, F: outs[i].srgb ? PF[outs[i].f][2] : PF[outs[i].f][1] })), { ms: out.ms }); } catch (e) { console.warn('pictures stay plain:', e.message); return null; }
}
const GLP = { [THREE.RepeatWrapping]: 10497, [THREE.ClampToEdgeWrapping]: 33071, [THREE.LinearFilter]: 9729, [THREE.LinearMipmapLinearFilter]: 9987 };
/** An empty pressed picture takes the place of texture t's own on the card. three only ever binds it, so any texture that is not painted again can be swapped like this. */
export function seat(t, { F, w, h, n }, deep = 0) {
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
export async function squeeze(t, f = 'c') {
  await known; if (!PF || !t || t.pressed) return false; const im = t.image, srgb = t.colorSpace === THREE.SRGBColorSpace; if (!im || im.width & 3 || im.height & 3) return false;
  const src = im.data ? { data: new Uint8Array(im.data), width: im.width, height: im.height } : await createImageBitmap(im, { imageOrientation: t.flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), q = await press([src], [{ f, w: im.width, h: im.height, srgb }]); if (!q) return false; const done = t.onUpdate; t.onUpdate = null; seat(t, q[0]); await lay(t, q[0]); done?.(t); t.image = { width: q[0].w, height: q[0].h, data: null }; return true;
}
export const pressing = () => !!PF;
