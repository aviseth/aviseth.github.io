// Pictures that arrive while someone is playing: decoded beside the page, then handed to the graphics card a strip per frame.
import * as THREE from 'three';
let R0; export const use = r => { R0 = r; };
let w, n = 0, dead = false; const wait = new Map();
function hire() { if (w || dead) return w; try { w = new Worker(window.__H ? new URL(window.__u('js/decoder.js'), document.baseURI) : new URL('./decoder.js', import.meta.url)); w.onmessage = ({ data: m }) => { const p = wait.get(m.id); wait.delete(m.id); m.err ? p?.[1](new Error(m.err)) : p?.[0](m.out); }; w.onerror = () => { dead = true; for (const p of wait.values()) p[1](new Error('no decoder')); wait.clear(); }; } catch { dead = true; } return w; }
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
