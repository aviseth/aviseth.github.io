// Monsoon, floods, potholes and the vada pav stalls.
import { THREE, Geo, U, std, holeTex, LM } from './core.js';
import * as M from './map.js';
import { scene, city, chunk, mats, strip, stalls } from './world.js';
import { crowd } from './sim.js';
const { clamp, lerp, coast, coastE, holes, rng } = M, hy = Math.hypot;
export const wx = { mode: 0, rain: 0, wet: 0, flood: 0, t: 0, next: 200 + Math.random() * 260, flash: 0, bolt: 9, soak: 0 }; // mode: 0 dry, 1 raining, 2 flooding fast
export const FLOOD = .44;
let water, drops, pools, junk, brolly; const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s1 = new THREE.Vector3(1, 1, 1);

// ---- potholes: the road shader cuts the opening, this builds the pit underneath
export function digHoles() {
  holeTex(holes); const R = rng(91);
  for (const h of holes) {
    const g = chunk(h.x, h.z).solid, r = h.r * 1.32; g.T(h.x, 0, h.z).col('#2f2a24').mat(.95);
    const rim = (k, y) => Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.2832, w = 1 + .1 * Math.sin(a * 3 + h.w) + .07 * Math.sin(a * 7 + h.w * 2); return [Math.sin(a) * r * k * w, y - .05 * Math.sin(a * 5 + h.w), Math.cos(a) * r * k * w]; });
    g.loft([rim(1, -.04), rim(.97, -.12), rim(.9, -.3), rim(.8, -.62), rim(.62, -1.0), rim(.3, -1.12)].map(o => o), true, false); g.col('#231f1a').lathe(0, 0, [[r * .5, -1.1], [0, -1.1]], 12);
    g.col('#4b4842').mat(.9); for (let i = 0; i < 9; i++) { const a = R() * 6.28, d = h.r * (1.12 + R() * .5), z = .02 + R() * .035; g.box(Math.sin(a) * d, 0, Math.cos(a) * d, z * 2.4, z, z * 2, ''); }
    if (h.mark === 1) { // somebody has planted a branch in it, with a red rag
      g.col('#4a3524').mat(.9).rod([0, -1.1, 0], [.12, .95, .05], .035, 6).rod([.1, .5, .04], [-.3, 1.3, .2], .02, 5).rod([.12, .8, .05], [.42, 1.45, -.12], .02, 5).rod([.12, .95, .05], [.1, 1.7, .1], .02, 5); g.col('#c81e1e').mat(.85); for (const s of [1, -1]) s > 0 ? g.quad([.12, 1.2, .1], [.48, 1.12, .14], [.46, 1.42, .1], [.11, 1.46, .1]) : g.quad([.48, 1.12, .14], [.12, 1.2, .1], [.11, 1.46, .1], [.46, 1.42, .1]);
      for (let i = 0; i < 46; i++) { g.col(['#4f7a2c', '#6b8f38', '#3f6424'][i % 3]).mat(.8); const a = R() * 6.28, y = .8 + R() * 1, d = .12 + R() * .42, x = Math.sin(a) * d, z = Math.cos(a) * d, b = R() * 6.28, l = .1 + R() * .06, c = Math.cos(b) * l, t = Math.sin(b) * l; const A = [x, y, z], B = [x + c + t * .3, y + .03, z + t - c * .3], C = [x + c * 2, y - .05, z + t * 2], D = [x + c - t * .3, y + .03, z + t + c * .3]; g.quad(A, B, C, D).quad(D, C, B, A); }
    } else if (h.mark === 2) { // or a tyre and a broken barricade
      g.col('#17181a').mat(.9); const T = Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 6.2832; return Array.from({ length: 8 }, (_, j) => { const b = j / 8 * 6.2832, k = .3 + Math.cos(b) * .1; return [h.r + .1 + Math.sin(a) * k, .12 + Math.sin(b) * .1, Math.cos(a) * k]; }); }); g.loft(T, true, false); g.col('#d8b21c').mat(.6); const z = h.r + .25; for (const x of [-.55, .55]) g.rod([x, 0, z - .2], [x, 1, z], .03).rod([x, 0, z + .2], [x, 1, z], .03); for (let i = 0; i < 6; i++) g.col(i % 2 ? '#17181a' : '#e9b51c').box(-.6 + i * .24, .7, z, .24, .24, .04, '');
    }
  }
}
export const holeAt = (x, z) => { const L = M.holeCell(x, z); return L && hy(x - L.x, z - L.z) < L.r ? L : null; };

export function initQuirks(q0) {
  // the flood: one sheet of brown water that rises over kerbs
  water = strip(z => coast(z) + .3, z => Math.min(430, coastE(z) - .3), 8, 10, std({ color: 0xffffff, transparent: true }, { key: 'flood', fpars: 'uniform vec4 uMe;', uniforms: { uMe: me },
    color: 'float hd=holeD(); vec2 fl=vWP.xz*.06; float mud=texture2D(uNoise,fl+uTime*.004).r; diffuseColor.rgb=mix(vec3(.13,.1,.065),vec3(.2,.155,.1),mud); float foam=smoothstep(.62,.8,texture2D(uNoise,vWP.xz*.4+uTime*.02).g*.6+texture2D(uNoise,vWP.xz*.09-uTime*.012).b*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.38,.3),foam*.35); float sw=smoothstep(1.3,.0,hd); diffuseColor.rgb*=1.-.45*sw; diffuseColor.a=smoothstep(.0,.1,uWx.z)*.93;',
    normal: 'vec2 a1=vWP.xz*.11+uTime*vec2(.021,.013),a2=vWP.xz*.37-uTime*vec2(.03,.022); vec2 g=(texture2D(uNoise,a1).rg-.5)*.5+(texture2D(uNoise,a2).gb-.5)*.32; g+=rip(vWP.xz)*.5; vec2 dm=vWP.xz-uMe.xy; float lm=length(dm)+.001; g+=dm/lm*sin(lm*9.-uTime*9.)*exp(-lm*1.1)*uMe.z*.5; if(sw>.01){ vec2 c=normalize(dm+1e-4); float an=hd*8.-uTime*5.; g+=vec2(cos(an),sin(an))*sw*.22; } normal=normalize((viewMatrix*vec4(normalize(vec3(g.x,1.,g.y)),0.)).xyz);', rough: 'mix(.05,.5,foam)', metal: '0.' }), () => 0);
  water.visible = false; water.renderOrder = 3; water.matrixAutoUpdate = true; water.receiveShadow = true;
  // the rain itself: long thin streaks wrapped round the camera
  const n = q0.touch ? 2600 : 6500, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const sd = new Float32Array(n * 3).map(() => Math.random()); g.setAttribute('s', new THREE.InstancedBufferAttribute(sd, 3)); g.instanceCount = n;
  drops = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uWx: U.uWx, uTime: U.uTime, uFogC: U.uFogC, uNight: U.uNight },
    vertexShader: 'attribute vec3 s; uniform vec4 uWx; uniform float uTime; varying float a; void main(){ vec3 b=vec3(30.,17.,30.); float v=11.+s.x*4.; vec3 w=vec3(1.8,-v,.7); vec3 p=s*b; p.y-=uTime*v; p.x+=uTime*1.8; p.z+=uTime*.7; p=mod(p-cameraPosition+b*.5,b)-b*.5+cameraPosition; float d=length(p-cameraPosition); vec3 dir=normalize(w); vec3 sd=normalize(cross(dir,p-cameraPosition)); vec3 q=p-dir*position.y*(.38+s.z*.3)+sd*position.x*(.0022+d*.00045); a=step(s.y,uWx.y)*smoothstep(15.,9.,d)*smoothstep(.5,1.6,d)*(position.y>.5?.0:1.); if(p.y<uWx.z) a=0.; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }',
    fragmentShader: 'uniform vec3 uFogC; uniform float uNight; varying float a; void main(){ if(a<.01) discard; gl_FragColor=vec4(uFogC*1.25+mix(.16,.1,uNight),a*.34); }' })); drops.frustumCulled = false; drops.visible = false; drops.renderOrder = 6; drops.layers.set(1); scene.add(drops);
  // water standing in every pothole
  pools = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x17120c, roughness: .06, metalness: 0 }), holes.length); holes.forEach((h, i) => { const k = h.r * 1.22; pools.setMatrixAt(i, m4.makeScale(k, 1, k).setPosition(h.x, 0, h.z)); }); pools.frustumCulled = false; pools.position.y = -.92; scene.add(pools);
  // what a Mumbai flood carries: slippers, bottles, coconuts
  const jg = new Geo(); jg.T(); jg.col('#ffffff').mat(.7, 0, 1); const el = (z, a, b) => Array.from({ length: 10 }, (_, i) => [Math.cos(i * .628) * a, Math.sin(i * .628) * b, z]); jg.loft([el(-.13, .02, .012), el(-.09, .045, .02), el(0, .04, .02), el(.09, .05, .02), el(.13, .025, .012)], true, true); const pm = std({}, { key: 'vehicle' }); pm.defines = { ...pm.defines, PAINT: '' }; junk = new THREE.InstancedMesh(jg.build(), pm, 110); junk.geometry.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(330), 3)); junk.L = []; const pal = [[.2, .35, .8], [.85, .2, .15], [.3, .6, .35], [.9, .9, .88], [.75, .6, .2], [.35, .26, .16], [.95, .95, .95]]; for (let i = 0; i < 110; i++) { junk.L.push({ x: Math.random() * 44, z: Math.random() * 44, r: Math.random() * 6, k: .8 + Math.random() * .9, t: Math.random() * 2 | 0 }); junk.geometry.attributes.iC.setXYZ(i, ...pal[i % 7]); } junk.frustumCulled = false; junk.visible = false; junk.layers.set(1); scene.add(junk);
  // umbrellas
  const b = new Geo(); b.T(); b.col('#ffffff').mat(.6, 0, 1); const dome = (y, k) => Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 6.2832, w = 1 - .05 * Math.abs(Math.sin(a * 4)); return [Math.sin(a) * k * w, y, Math.cos(a) * k * w]; }); const D = [[0, .3], [.2, .28], [.38, .2], [.5, .08], [.53, .0]]; for (const [f, o] of [[1, 0], [-1, -.012]]) { const L = D.map(([r, y]) => dome(y + o, Math.max(.004, r))); b.loft(f > 0 ? [...L].reverse() : L, false, false); } b.col('#b9bcc0').mat(.3, .8).rod([0, -.62, 0], [0, .34, 0], .008, 5); b.col('#2b1a12').mat(.6).rod([0, -.74, 0], [0, -.6, 0], .016, 6);
  const bm = std({ side: THREE.DoubleSide }, { key: 'vehicle' }); bm.defines = { ...bm.defines, PAINT: '' }; brolly = new THREE.InstancedMesh(b.build(), bm, 160); brolly.geometry.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(480), 3)); brolly.frustumCulled = false; brolly.castShadow = true; brolly.count = 0; brolly.layers.set(1); scene.add(brolly);
}
const me = { value: new THREE.Vector4() }, UC = [[.03, .03, .035], [.03, .03, .035], [.05, .06, .12], [.5, .05, .08], [.04, .03, .03], [.1, .3, .2], [.65, .45, .08], [.35, .1, .4]];
let bn = 0; export const brollyBegin = () => { bn = 0; };
export function brollyFor(p) { if (bn >= 160) return; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), h = (p.size || 1) * 1.72, ox = -.14, oz = .2; brolly.setMatrixAt(bn, m4.compose(v.set(p.x + ox * c + oz * s, p.y + h + .28, p.z - ox * s + oz * c), q.setFromEuler(e.set(-.08, p.yaw, .05)), s1)); brolly.geometry.attributes.iC.setXYZ(bn, ...UC[p.row % 8]); bn++; }
export function brollyEnd() { brolly.count = bn; brolly.visible = bn > 0; if (bn) { brolly.instanceMatrix.needsUpdate = true; brolly.geometry.attributes.iC.needsUpdate = true; } }

// ---- weather clock. Returns events for sound and light
const hush = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const cycle = () => { wx.mode = (wx.mode + 1) % 3; wx.t = 0; wx.next = wx.mode ? 1e9 : 240 + Math.random() * 300; return wx.mode; };
export function weather(dt, pl, inside, out) {
  wx.t += dt; if (wx.mode === 0) { wx.next -= dt; if (wx.next <= 0) { wx.mode = 1; wx.t = 0; wx.auto = 100 + Math.random() * 60; out.push({ t: 'say', who: 'Chai-wala', s: 'Arre! Achanak baarish! Bhaago bhaago!' }); } } else if (wx.auto && wx.t > wx.auto && wx.mode) { wx.mode = 0; wx.auto = 0; wx.next = 260 + Math.random() * 300; }
  const on = wx.mode > 0 ? 1 : 0; wx.rain = clamp(wx.rain + (on ? dt / 5 : -dt / 7), 0, 1); wx.wet = clamp(wx.wet + (on ? dt / 7 : -dt / 60) * (on ? wx.rain : 1), 0, 1);
  const goal = wx.mode === 2 ? FLOOD : wx.mode === 1 && wx.t > 34 ? FLOOD : 0; wx.flood = goal > wx.flood ? Math.min(goal, wx.flood + dt * FLOOD / (wx.mode === 2 ? 13 : 55)) : Math.max(goal, wx.flood - dt * FLOOD / 32);
  U.uWx.value.set(inside ? 0 : wx.wet, inside ? 0 : wx.rain, wx.flood, 0); water.visible = wx.flood > .004; water.position.y = wx.flood; drops.visible = wx.rain > .02 && !inside; pools.position.y = lerp(-.92, -.03, clamp(wx.wet * 1.2 - .1, 0, 1)); me.value.set(pl.x, pl.z, pl.y < wx.flood ? clamp(pl.sp / 2 + .15, 0, 1) : 0, 0);
  if (wx.flash > 0) wx.flash = Math.max(0, wx.flash - dt * 3.2); if (wx.rain > .8 && !inside && (wx.bolt -= dt) < 0) { wx.bolt = 11 + Math.random() * 20; if (!hush) wx.flash = 1; out.push({ t: 'thunder', d: .5 + Math.random() * 1.8 }); }
  junk.visible = wx.flood > .12; if (junk.visible) { junk.L.forEach((o, i) => { o.x += dt * .16; o.z += dt * .05; o.r += dt * .1 * (i % 2 ? 1 : -1); const wrap = (a, c) => { const d = a - c + 22; return c + (d - Math.floor(d / 44) * 44) - 22; }, x = wrap(o.x, pl.x), z = wrap(o.z, pl.z); const dry = M.road(x, z) > 4 || x < coast(z) + 1 || x > coastE(z) - 1; junk.setMatrixAt(i, m4.compose(v.set(x, dry ? -9 : wx.flood + .004 + Math.sin(U.uTime.value * 1.7 + i) * .012, z), q.setFromEuler(e.set(Math.sin(U.uTime.value + i) * .1, o.r, 0)), s1.set(o.k, o.t ? 2.6 * o.k : o.k, o.k))); }); s1.set(1, 1, 1); junk.instanceMatrix.needsUpdate = true; }
}

// ---- vada pav
export const nearStall = pl => { let b = null, bd = 2.5; for (const s of stalls) { const d = hy(s.x - pl.x, s.z - pl.z); if (d < bd) { bd = d; b = s; } } return b; };
export const VP = { ask: ['Bolo boss, kya loge? Ek dum garam vada pav!', 'Haan bhai, vada pav? Abhi abhi tala hai!', 'Aao aao! Mumbai ka burger, bees rupaya!'], give: { teekha: ['Yeh lo, teekha! Mirchi alag se.', 'Lasun chutney full! Paani ready rakhna.'], medium: ['Medium teekha, bilkul balanced.', 'Lo boss, na zyada na kam.'], meetha: ['Meetha chutney zyada, bachchon wala!', 'Imli wali meethi chutney. Lo!'] }, wet: ['Baarish mein vada pav aur chai. Aur kya chahiye?'] };
let pav; export function pavMesh() { const g = new Geo(); g.T(); const el = (y, a) => Array.from({ length: 14 }, (_, i) => { const t = i / 14 * 6.2832; return [Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** .75 * a, y, Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** .75 * a]; }), L = (h, c, r) => g.col(c).mat(r).loft(h.map(([y, a]) => el(y, a)), true, true); L([[-.034, .03], [-.03, .046], [-.012, .05], [-.006, .049]], '#e2b777', .75); L([[-.008, .03], [-.002, .05], [.014, .054], [.026, .046], [.03, .03]], '#c98a22', .6); L([[-.009, .05], [-.004, .052]], '#4f8a2e', .6); L([[.024, .048], [.03, .051], [.044, .046], [.056, .032], [.06, .015]], '#b8691f', .5); g.col('#f0ead8').mat(.9).box(0, -.05, 0, .13, .014, .13, ''); pav = new THREE.Mesh(g.build(), mats.solid); pav.visible = false; pav.layers.set(1); pav.castShadow = true; scene.add(pav); return pav; }
