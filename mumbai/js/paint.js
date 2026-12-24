// Hand-painted boards for the things to do: one canvas sheet, drawn on at start-up.
import { THREE, std } from './core.js';
import { squeeze } from './stream.js';
// The sheet is 4096 wide and grows downwards as boards are added. Places on it are counted against the tallest it may get (H), and the picture's own transform brings them back to its height now.
const H = 8192, SG = { w: 4096, h: 1024, x: 0, y: 0, row: 0, uv: {} }; let ctx, tex, mat; const FINE = globalThis.__frail || globalThis.__safe ? .5 : 1; /* phones paint at half size: a quarter of the memory, and an iPhone gives back an empty sheet beyond 4096 x 4096 */
const fit = () => { if (!tex) return; const k = H / SG.h; tex.repeat.set(1, k); tex.offset.set(0, 1 - k); };
const ensure = h => { if (ctx && h <= SG.h) return; while (SG.h < h && SG.h < H) SG.h += 1024; const c = document.createElement('canvas'), o = ctx?.canvas; c.width = SG.w * FINE; c.height = SG.h * FINE; ctx = c.getContext('2d'); if (o) { ctx.drawImage(o, 0, 0); o.width = o.height = 0; } if (tex) { tex.dispose(); tex.image = c; } fit(); };
export function board(key, w, h, f) { const o = SG; if (o.x + w > o.w) { o.x = 0; o.y += o.row; o.row = 0; } o.row = Math.max(o.row, h + 2); ensure(o.y + o.row); if (o.y + h > H) console.warn('sign sheet full', key); ctx.save(); ctx.scale(FINE, FINE); ctx.translate(o.x, o.y); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; f(ctx, w, h); ctx.restore(); o.uv[key] = [(o.x + 1) / o.w, 1 - (o.y + h - 1) / H, (o.x + w - 1) / o.w, 1 - (o.y + 1) / H]; o.x += w + 2; if (tex) { if (tex.pressed) unpress(); tex.needsUpdate = true; } }
// once everything is painted the sheet is pressed for the card; the canvas stays, so a board painted later simply brings the plain picture back
export const api = { again: 0 }; const unpress = () => { const t = tex; api.again++; t.dispose(); t.pressed = t.isDataTexture = false; t.flipY = true; t.source = new THREE.Source(ctx.canvas); };
export const settle = () => tex && !tex.pressed && squeeze(tex);
export const signMat = () => { if (!mat) { ensure(1); tex = new THREE.CanvasTexture(ctx.canvas); fit(); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; mat = std({ map: tex, roughness: .6, side: THREE.DoubleSide, alphaTest: .4 }, { key: 'board', emit: 'totalEmissiveRadiance+=diffuseColor.rgb*(.04+vM.w*.8+max(uNight,uIn)*(.3+vM.w));' }); } return mat; };
// a board standing on y, facing +z after the turn r; e makes it glow
export const face = (G, key, x, y, z, r, w, h, e = 0) => { G.T(x, y, z, r).col('#ffffff').mat(.6, 0, 0, e).quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], SG.uv[key]); };
export const flat = (G, key, x, y, z, r, w, d, e = 0) => { G.T(x, y, z, r).col('#ffffff').mat(.8, 0, 0, e).quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], SG.uv[key]); };
export const used = () => [SG.x, SG.y + SG.row, SG.h];
