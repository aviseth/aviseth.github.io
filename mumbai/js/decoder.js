// Runs beside the game: turns picture files into plain bytes, so the page itself never stops to convert one.
// A small graphics context reads them back untouched; a canvas would spoil colours wherever alpha is low.
let gl;
const start = () => { const c = new OffscreenCanvas(1, 1); gl = c.getContext('webgl2', { powerPreference: 'high-performance', antialias: false }); if (!gl) throw new Error('no context'); gl.pixelStorei(gl.PACK_ALIGNMENT, 1); };
self.onmessage = async ({ data: { id, u, red, size, cuts, flip, pack } }) => {
  try {
    if (!gl) start(); if (pack) { if (!self.pkRun) importScripts(pack.lib); const ims = await Promise.all(pack.src.map(async q => { if (!(q instanceof Blob)) return q; return createImageBitmap(q, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); })), t = performance.now(), out = self.pkRun(ims, pack.outs); self.postMessage({ id, out, ms: performance.now() - t }, out.map(q => q.d.buffer)); return; } const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); const b = await r.blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(flip ? { imageOrientation: 'flipY' } : {}) };
    const im = await createImageBitmap(b, size ? { ...o, resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'medium' } : o), W = im.width, H = im.height, t = gl.createTexture(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const out = (cuts || [[0, 0, 1, 1]]).map(([x, y, w, h]) => { x *= W; y *= H; w *= W; h *= H; let d = new Uint8Array(w * h * 4); const n = 512; for (let j = 0; j < h; j += n) { const k = Math.min(n, h - j); gl.readPixels(x, y + j, w, k, gl.RGBA, gl.UNSIGNED_BYTE, d, j * w * 4); } if (red) { const e = new Uint8Array(w * h); for (let i = 0, q = 0; i < e.length; i++, q += 4) e[i] = d[q]; d = e; } return { d, w, h }; });
    const e = gl.getError(); gl.deleteFramebuffer(f); gl.deleteTexture(t); if (e) throw new Error('gl ' + e); self.postMessage({ id, out }, out.map(q => q.d.buffer));
  } catch (e) { self.postMessage({ id, err: e.message }); }
};
