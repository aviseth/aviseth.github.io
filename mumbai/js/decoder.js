// Runs beside the game: turns picture files into plain bytes, so the page itself never stops to convert one.
// A small graphics context reads them back untouched; a canvas would spoil colours wherever alpha is low.
let gl;
const start = () => { const c = new OffscreenCanvas(1, 1); gl = c.getContext('webgl2', { powerPreference: 'high-performance', antialias: false }); if (!gl) throw new Error('no context'); gl.pixelStorei(gl.PACK_ALIGNMENT, 1); };
// The light grid's heights (gi.js), out of two pictures without any alpha of their own, so an ordinary canvas reads them true. Each ends in a strip of known squares: some browsers falsify what a canvas gives back.
const heights = async ([day, night], { nx, nz, n: [a, b, l], cols }) => {
  const c = new OffscreenCanvas(nx, nz), x = c.getContext('2d', { willReadFrequently: true, alpha: false }), out = Array.from({ length: a + b + l * 2 }, () => new Uint8Array(nx * nz * 4));
  // a tile holds one number at three neighbouring heights as red, green and blue; only the lamps' own colours are kept as colours
  for (const B of [day, night]) { const im = await createImageBitmap(B, { colorSpaceConversion: 'none' }); let at = 0; const tile = () => { x.drawImage(im, at % cols * nx, (at / cols | 0) * nz, nx, nz, 0, 0, nx, nz); at++; return x.getImageData(0, 0, nx, nz).data; }, planes = (o, n, ch) => { for (let h = 0; h < ch; h++) for (let k = 0; k < n; k += 3) { const d = tile(); for (let q = 0; q < 3 && k + q < n; q++) { const e = out[o + k + q]; for (let p = 0; p < e.length; p += 4) e[p + h] = d[p + q]; } } };
    x.drawImage(im, 0, im.height - 16, 128, 16, 0, 0, 128, 16); const s = x.getImageData(0, 0, 128, 16).data; for (let i = 0; i < 8; i++) if (Math.abs(s[(8 * 128 + i * 16 + 8) * 4 + 1] - 40 - (i * 7 & 15) * 11) > 14) { im.close(); throw new Error('canvas not true'); }
    if (B === day) { planes(0, a, 4); planes(a, b, 4); } else { for (let i = 0; i < l; i++) out[a + b + i].set(tile()); planes(a + b + l, l, 3); } im.close(); } return out;
};
self.onmessage = async ({ data: { id, u, red, size, cuts, flip, pack, grid } }) => {
  try {
    if (grid) { const out = await heights(grid.src, grid.m); self.postMessage({ id, out }, out.map(q => q.buffer)); return; }
    if (!gl) start(); if (pack) { if (!self.pkRun) importScripts(pack.lib); const ims = await Promise.all(pack.src.map(async q => { if (!(q instanceof Blob)) return q; return createImageBitmap(q, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); })), t = performance.now(), out = self.pkRun(ims, pack.outs); self.postMessage({ id, out, ms: performance.now() - t }, out.map(q => q.d.buffer)); return; } const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); const b = await r.blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(flip ? { imageOrientation: 'flipY' } : {}) };
    const im = await createImageBitmap(b, size ? { ...o, resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'medium' } : o), W = im.width, H = im.height, t = gl.createTexture(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const out = (cuts || [[0, 0, 1, 1]]).map(([x, y, w, h]) => { x *= W; y *= H; w *= W; h *= H; let d = new Uint8Array(w * h * 4); const n = 512; for (let j = 0; j < h; j += n) { const k = Math.min(n, h - j); gl.readPixels(x, y + j, w, k, gl.RGBA, gl.UNSIGNED_BYTE, d, j * w * 4); } if (red) { const e = new Uint8Array(w * h); for (let i = 0, q = 0; i < e.length; i++, q += 4) e[i] = d[q]; d = e; } return { d, w, h }; });
    const e = gl.getError(); gl.deleteFramebuffer(f); gl.deleteTexture(t); if (e) throw new Error('gl ' + e); self.postMessage({ id, out }, out.map(q => q.d.buffer));
  } catch (e) { self.postMessage({ id, err: e.message }); }
};
