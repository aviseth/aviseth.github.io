// Hand-painted boards for the things to do: one canvas sheet, drawn on at start-up.
import { THREE, std } from './core.js';
const SG = { w: 2048, h: 2048, x: 0, y: 0, row: 0, uv: {} }; let ctx, tex, mat;
const ensure = () => { if (!ctx) { const c = document.createElement('canvas'); c.width = SG.w; c.height = SG.h; ctx = c.getContext('2d'); } };
export function board(key, w, h, f) { const o = SG; ensure(); if (o.x + w > o.w) { o.x = 0; o.y += o.row; o.row = 0; } o.row = Math.max(o.row, h + 2); ctx.save(); ctx.translate(o.x, o.y); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; f(ctx, w, h); ctx.restore(); o.uv[key] = [(o.x + 1) / o.w, 1 - (o.y + h - 1) / o.h, (o.x + w - 1) / o.w, 1 - (o.y + 1) / o.h]; o.x += w + 2; if (tex) tex.needsUpdate = true; }
export const signMat = () => { if (!mat) { ensure(); tex = new THREE.CanvasTexture(ctx.canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; mat = std({ map: tex, roughness: .6, side: THREE.DoubleSide, alphaTest: .4 }, { key: 'board', emit: 'totalEmissiveRadiance+=diffuseColor.rgb*(.04+vM.w*.8+max(uNight,uIn)*(.3+vM.w));' }); } return mat; };
// a board standing on y, facing +z after the turn r; e makes it glow
export const face = (G, key, x, y, z, r, w, h, e = 0) => { G.T(x, y, z, r).col('#ffffff').mat(.6, 0, 0, e).quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], SG.uv[key]); };
export const flat = (G, key, x, y, z, r, w, d, e = 0) => { G.T(x, y, z, r).col('#ffffff').mat(.8, 0, 0, e).quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], SG.uv[key]); };
export const used = () => [SG.x, SG.y + SG.row, SG.h];
