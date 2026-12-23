// The fleet: modelled vehicles and animals, instanced per kind at four levels of detail. The two lighter levels load before the game starts;
// the near ones (geometry and 2048 textures) stream in as a kind comes close and are dropped again when many others have been seen since.
import { THREE, U, std } from './core.js';
import BASE from './fleetdata/base.js';
const S = 5000, NK = Object.keys(BASE.k), hy = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// ---- packed geometry: base64 > deflate > byte planes of zigzag differences, one column after another
const raw = async s => { const b = Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); };
function dec(B, [o, n, w, b], T, W = w) { const a = new T(n * W); for (let j = 0; j < w; j++) { let v = 0; const lo = o + j * n, hi = lo + w * n; for (let i = 0; i < n; i++) { const z = b === 2 ? B[lo + i] | B[hi + i] << 8 : B[lo + i]; v += z >>> 1 ^ -(z & 1); a[i * W + j] = v; } } return a; }
const att = (a, n, norm) => new THREE.BufferAttribute(a, n, norm);
function vtx(B, h) { return { position: att(dec(B, h.p, Int16Array, 4), 4), normal: att(dec(B, h.n, Int8Array, 4), 4, true), uv: att(dec(B, h.u, Uint16Array), 2, true), aV: att(dec(B, h.a, Uint8Array), 4) }; }
const image = async (u, w, h) => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(w ? { resizeWidth: w, resizeHeight: h, resizeQuality: 'medium' } : {}) }); };
let bin, imgC, imgN; export const ready = Promise.all([raw(BASE.b), image('tex/fl_base_c.webp').catch(() => null), image('tex/fl_base_n.webp').catch(() => null)]).then(a => { [bin, imgC, imgN] = a; });

// ---- shaders. fA: roll of the front and rear wheels, steering, lamp bits | fB: paint, number plate | fC: second paint, seed | fD: travel of each wheel
const VERT = `attribute vec4 aV,fA,fB,fC,fD; uniform vec4 uPv[7],uS0,uS1,uW0,uW1; uniform vec3 uLg;
vec3 fRx(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); } vec3 fRy(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); } vec3 fRa(vec3 p,vec3 k,float a){ float c=cos(a),s=sin(a); return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c); }
void fleet(inout vec3 p,inout vec3 n){ p*=${1 / S};
#ifndef FAR
 int t=int(aV.x+.5); if(t>0&&t<7){ vec4 v=uPv[t-1]; bool st=v.w>0.; float r=abs(v.w),a=(st?fA.x:fA.y)/r; p=fRx(p,a); n=fRx(n,a); if(st&&uS1.w<.5){ p=fRy(p,fA.z); n=fRy(n,fA.z); } p+=v.xyz; if(t<5) p.y+=t==1?fD.x:t==2?fD.y:t==3?fD.z:fD.w; if(st&&uS1.w>.5){ p=fRa(p-uS0.xyz,uS1.xyz,fA.z)+uS0.xyz; n=fRa(n,uS1.xyz,fA.z); } }
 else if(t==7){ p=fRa(p-uS0.xyz,uS1.xyz,fA.z)+uS0.xyz; p.y+=fD.x; n=fRa(n,uS1.xyz,fA.z); } else if(t==8){ p=fRa(p-uW0.xyz,uW1.xyz,fA.z*uW0.w)+uW0.xyz; n=fRa(n,uW1.xyz,fA.z*uW0.w); }
#endif
 if(uLg.x>0.){ float k=clamp((uLg.x-p.y)/uLg.x,0.,1.); k*=k; float h=fA.x*uLg.y+(p.x>0.?0.:3.1416)+(p.z>0.?0.:2.2); p.z+=sin(h)*k*uLg.z*fA.y; p.y+=max(0.,cos(h))*k*uLg.z*.35*fA.y; } }`;
const V2 = VERT + `\nvarying vec2 vU; varying vec4 vV,vB,vS; varying vec3 vO; varying float vL; vec3 fP;`, FR = `varying vec2 vU; varying vec4 vV,vB,vS; varying vec3 vO; varying float vL; uniform sampler2D uFC,uFN,uPl; uniform vec4 uKd; float bit(float i){ return mod(floor(vL/exp2(i)+.001),2.); }
vec3 fBump(vec3 N,vec2 q,vec2 g){ vec3 p0=dFdx(-vViewPosition),p1=dFdy(-vViewPosition); vec2 s0=dFdx(q),s1=dFdy(q); vec3 a=cross(p1,N),b=cross(N,p0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y; float d=max(dot(T,T),dot(B,B)); if(d<=0.) return N; float c=inversesqrt(d); return normalize(T*c*g.x+B*c*g.y+N*sqrt(max(.05,1.-min(dot(g,g),.95)))); }
vec3 fN0; float fRo,fMe,fAO,fCoat,fPt,fD0; vec3 fEm; vec4 fT,fN;`;
const BASEC = `{ float lamp=floor(vV.y+.5),zn=floor(vV.z+.5); fEm=vec3(0.);
#ifdef FAR
 fT=vC; fN=vec4(.5,.5,vV.x/255.,vV.w/255.); float cls=0.;
#else
 fT=texture2D(uFC,vU); fN=texture2D(uFN,vU); float cls=floor(vV.w+.5);
#endif
 fAO=fT.a; fRo=fN.z; fPt=zn>.5?fN.w:0.; fMe=zn>.5?uKd.x*(1.-fN.w):fN.w; vec3 b=pow(fT.rgb,vec3(2.2)); if(zn>.5){ vec3 pc=pow(zn>1.5?vS.rgb:vB.rgb,vec3(2.2)); b=mix(b,pc*pow(fT.g*1.136,2.2),fPt); fRo=mix(fRo,max(fRo,.42),fPt); } fCoat=fPt*uKd.y;
#ifndef FAR
 if(lamp>4.5&&lamp<5.5){ float i=vB.w; vec2 q=i<63.5?vec2((mod(i,8.)+vU.x)/8.,(floor(i/8.)+vU.y)/16.):vec2((mod(i,8.)+vU.x)/8.,.5+(floor((i-64.)/8.)+vU.y)/8.); b=texture2D(uPl,q).rgb; b*=b; fRo=.45; fMe=0.; fAO=max(fAO,.8); }
 if(aWh>.5) fAO*=mix(1.,smoothstep(.75,-.25,vO.y),uKd.w);
#endif
 // road dust on the sills, in the seams and behind the wheels; mud when it rains
 vec2 dq=abs(vWN.y)>.7?vO.xz:abs(vWN.x)>abs(vWN.z)?vO.zy:vO.xy; float n1=texture2D(uNoise,dq*.31+vS.w).r,n2=texture2D(uNoise,dq*1.7+vS.w*3.).g; float lo=smoothstep(.95,.12,vO.y/uKd.z), d=lo*(.35+.9*n1)*(.6+.8*n2)*.46+(1.-fAO)*.15+max(vWN.y,0.)*.09*smoothstep(.35,.75,n1); d*=(.4+vS.w*.9)*(cls>1.5?.25:1.)*(lamp>.5?.35:1.); d=clamp(d,0.,.6); fD0=d; vec3 dc=mix(vec3(.30,.245,.18),vec3(.13,.10,.072),uWx.x); b=mix(b,dc,d*(uLg2>0.?.25:1.)); fRo=mix(fRo,.92,d*(1.-uWx.x*.5)); fMe*=1.-d*.8; fCoat*=1.-d*.85; fRo=mix(fRo,min(1.,fRo*1.75),uWx.x);
 if(fPt>.5&&cls<.5){ float sc=texture2D(uNoise,vec2(dq.x*.55,dq.y*6.3)+vS.w).b*texture2D(uNoise,dq*.23+vS.w*7.).r; float s2=smoothstep(.50,.56,sc)*.3*(1.-lo*.5); b=mix(b,b*.5+.16,s2); fRo+=s2*.2; }
 float on=bit(0.); if(lamp>.5){ if(lamp<1.5) fEm=vec3(1.,.90,.70)*on*9.*(.35+fT.g); else if(lamp<2.5) fEm=vec3(1.,.035,.015)*(on*.9+bit(1.)*5.)*(.4+fT.r); else if(lamp<3.5) fEm=vec3(1.,.36,.03)*6.*(vO.x>0.?bit(2.):bit(3.)); else if(lamp>5.5&&lamp<6.5) fEm=b*(.25+on*3.4); }
 if(cls>1.5) fEm+=b*fAO*vec3(1.,.93,.80)*on*uCab; diffuseColor=vec4(b,1.); }`;
const uni = k => ({ uFC: { value: null }, uFN: { value: null }, uPl: plates, uKd: { value: new THREE.Vector4(k.trim || 0, k.coat ?? 1, k.tall || 1, k.wheel ?? .55) }, uPv: { value: k.pv }, uS0: { value: k.s0 }, uS1: { value: k.s1 }, uW0: { value: k.w0 }, uW1: { value: k.w1 }, uLg: { value: k.lg }, uLg2: { value: k.lg.x }, uCab: { value: k.cab || 0 } });
const vopt = { vpars: V2, vnormal: 'vec3 objectNormal=normal; fP=position; fleet(fP,objectNormal);\n#ifdef USE_TANGENT\nvec3 objectTangent=vec3(1.);\n#endif', vbegin: 'vec3 transformed=fP;', vert: 'vU=uv; vV=aV; vB=fB; vS=fC; vO=fP; vL=fA.w; aWh=aV.x>.5&&aV.x<6.5?1.:0.;' };
const opaque = (u, far) => { const m = std({ side: THREE.DoubleSide }, { key: far ? 'fleetF' : 'fleet', uniforms: u, ...vopt, vpars: 'varying float aWh;\n' + V2, fpars: 'varying float aWh; uniform float uCab,uLg2;\n' + FR, map: BASEC, rough: 'fRo', metal: 'fMe', emit: 'totalEmissiveRadiance+=fEm;',
  normal: `vec3 fc=cross(dFdx(vViewPosition),dFdy(vViewPosition)); float fcl=dot(fc,fc),fw=0.; if(fcl>1e-24){ fc*=inversesqrt(fcl); if(dot(fc,vViewPosition)<0.) fc=-fc; fw=1.-smoothstep(.45,.75,dot(normal,fc)); normal=normalize(mix(normal,fc,fw)); } fN0=normal; vec2 fg=(fN.xy*2.-1.)*(1.-fw); if(dot(fg,fg)>.0002) normal=fBump(normal,vU,fg*(gl_FrontFacing?1.:-1.)); if(uWx.y>.05&&vWN.y>-.2){ vec2 q=vO.xz*7.+vO.y*3.; vec2 dr=texture2D(uNoise,q).rg-.5; dr*=smoothstep(.52,.62,texture2D(uNoise,q*.7+.3).b)*uWx.y; normal=normalize(normal+(viewMatrix*vec4(dr.x,0.,dr.y,0.)).xyz*.25); fN0=normalize(fN0+(viewMatrix*vec4(dr.x,0.,dr.y,0.)).xyz*.35); }`,
  ao: `{ float so=clamp(pow(saturate(dot(normal,geometryViewDir))+fAO,exp2(-16.*fRo-1.))-1.+fAO,0.,1.); reflectedLight.indirectDiffuse*=fAO; reflectedLight.indirectSpecular*=so; reflectedLight.directDiffuse*=mix(1.,fAO,.35);
  if(fCoat>.02){ vec3 cn=normalize(mix(normal,fN0,.55)); float nv=saturate(dot(cn,geometryViewDir)),F=(.045+.955*pow(1.-nv,5.))*fCoat; float cr=.07+fD0*.3; vec3 e=vec3(0.);
  #ifdef ENVMAP_TYPE_CUBE_UV
  e=getIBLRadiance(geometryViewDir,cn,cr); if(uProbeP.w>.5){ float pk=1.-smoothstep(45.,95.,length(vWP.xz-uProbeP.xz)); if(pk>0.) e=mix(e,textureCubeUV(uProbe,inverseTransformDirection(reflect(-geometryViewDir,cn),viewMatrix),cr).rgb,pk); }
  #endif
   reflectedLight.indirectDiffuse*=1.-F; reflectedLight.directDiffuse*=1.-F; reflectedLight.indirectSpecular=reflectedLight.indirectSpecular*(1.-F)+e*F*mix(1.,so,.8);
  #if NUM_DIR_LIGHTS>0
  { vec3 h=normalize(directLight.direction+geometryViewDir); float g=pow(saturate(dot(cn,h)),1100.)*88.; reflectedLight.directSpecular+=min(directLight.color*g*F,vec3(14.)); }
  #endif
  } }` }); if (far) m.defines = { ...m.defines, FAR: '' }; return m; };
const glassM = u => { const m = std({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, { key: 'fleetG', uniforms: u, ...vopt, vpars: 'varying float aWh;\n' + V2, fpars: 'varying float aWh; uniform float uCab,uLg2;\n' + FR,
  map: `vec3 gV=normalize(vViewPosition); float gn=abs(dot(normalize(vNormal),gV)); float gd=texture2D(uNoise,vO.zy*.8+vS.w).r*texture2D(uNoise,vO.xy*2.3+vS.w).g; gd=smoothstep(.18,.5,gd)*(.10+.16*vS.w)*(1.-uWx.x*.8); diffuseColor=vec4(mix(vec3(.006,.010,.009),vec3(.30,.26,.21)*gd,gd),clamp(.36+.6*pow(1.-gn,4.)+gd,0.,1.));`, rough: '.045', metal: '0.', emit: ' ', normal: `if(uWx.y>.05){ vec2 q=vec2(vO.z+vO.x,vO.y+uTime*.05)*6.; vec2 dr=(texture2D(uNoise,q).rg-.5)*smoothstep(.5,.62,texture2D(uNoise,q*.6).b)*uWx.y; normal=normalize(normal+vec3(dr,0.)*.9); }`, ao: 'reflectedLight.indirectSpecular*=1.5;' }); return m; };
const depth = u => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', VERT + '\n#include <common>').replace('#include <begin_vertex>', 'vec3 transformed=position,fn=vec3(0.,1.,0.); fleet(transformed,fn);'); }; m.customProgramCacheKey = () => 'fleetD'; return m; };

// ---- number plates in the Mumbai pattern. Office code 00 is not issued, so none of them belongs to anybody
const plates = { value: null };
function drawPlates() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ', r = n => Math.random() * n | 0, code = () => [`MH 00 ${A[r(24)]}${A[r(24)]}`, String(1 + r(9998)).padStart(4, '0')];
  const cell = (X, Y, h, y, two) => { x.fillStyle = y ? '#f0b913' : '#eceae2'; x.fillRect(X, Y, 256, h); x.strokeStyle = '#1a1a1a'; x.lineWidth = 3; x.strokeRect(X + 5, Y + 5, 246, h - 10); x.fillStyle = '#23418f'; if (!y) x.fillRect(X + 8, Y + 8, 14, h - 16); x.fillStyle = '#141414'; const [a, b] = code(); if (two) { x.font = '700 50px "Arial Narrow",Arial,sans-serif'; x.fillText(a, X + 134, Y + 38, 214); x.font = '700 58px "Arial Narrow",Arial,sans-serif'; x.fillText(b, X + 134, Y + 92, 200); } else { x.font = '700 43px "Arial Narrow",Arial,sans-serif'; x.fillText(a + ' ' + b, X + 136, Y + h / 2 + 2, 222); } x.globalAlpha = .12; x.fillStyle = '#5a4a34'; for (let i = 0; i < 14; i++) x.fillRect(X + r(250), Y + r(h), 2 + r(24), 1 + r(3)); x.globalAlpha = 1; };
  for (let i = 0; i < 64; i++) cell(i % 8 * 256, (i >> 3) * 64, 64, i >= 32); for (let i = 0; i < 32; i++) cell(i % 8 * 256, 512 + (i >> 3) * 128, 128, i >= 16, 1); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; plates.value = t;
}
export const plateFor = (two, trade) => (two ? 64 : 0) + (trade ? two ? 16 : 32 : 0) + (Math.random() * (two ? 16 : 32) | 0);

// ---- textures: colour + occlusion in one target, normal + roughness + metal in the other, put together on the graphics card
let R = null, small = false; const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); qs.add(qm); qm.frustumCulled = false;
const mixer = new THREE.ShaderMaterial({ uniforms: { c: { value: null }, n: { value: null }, o: { value: new THREE.Vector4() }, k: { value: 0 }, e: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D c,n; uniform vec4 o; uniform float k,e; float g(float x,float y,float s){ vec2 q=clamp(u,e/s,1.-e/s)*s; return texture2D(n,o.xy+vec2(x+q.x,(y+q.y)/3.)*o.zw).r; } void main(){ gl_FragColor=k<.5?vec4(texture2D(c,o.xy+clamp(u,e,1.-e)*o.zw).rgb,g(0.,2.,.5)):vec4(g(0.,0.,1.),g(0.,1.,1.),g(.5,2.,.5),g(0.,2.5,.5)); }` });
const srcTex = (b, f) => { const t = new THREE.Texture(b); t.flipY = false; t.format = f || THREE.RGBAFormat; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const target = s => new THREE.WebGLRenderTarget(s, s, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, colorSpace: THREE.NoColorSpace });
function blend(tc, tn, s, r) { const a = target(s), b = target(s), m = mixer.uniforms, au = R.shadowMap.autoUpdate, old = R.getRenderTarget(); R.shadowMap.autoUpdate = false; m.c.value = tc; m.n.value = tn; m.o.value.set(...r); m.e.value = .75 / s; qm.material = mixer; for (const [k, t] of [[0, a], [1, b]]) { m.k.value = k; R.setRenderTarget(t); R.render(qs, qc); } R.setRenderTarget(old); R.shadowMap.autoUpdate = au; return [a, b]; }

// ---- kinds
const CAP = [3, 14, 44, 110], V = {}, SET = { // trim: unpainted parts of painted panels are chrome | coat: how glossy | big: size for choosing detail
  sedan: {}, taxi: { trim: .8 }, van: {}, suv: { big: 1.1 }, hatch: {}, auto: { coat: .8 }, bus: { big: 1.8, tall: 1.15, cab: .8, wheel: .75 }, dbus: { big: 2, tall: 1.15, cab: .8, wheel: .75 }, tempo: { big: 1.3, tall: 1.1, wheel: .6 }, scooter: { big: .7, wheel: .3 }, bike: { big: .7, wheel: 0 }, bullet: { big: .7, wheel: 0 }, cycle: { big: .7, coat: .6, wheel: 0 }, cart: { big: .8, wheel: 0 }, cow: { big: .8, coat: 0, tall: 3 }, dog: { big: .45, coat: 0, tall: 3 } };
let sh, shN = 0;
const im = (g, m, n, a) => { const o = new THREE.InstancedMesh(g, m, n); if (a) o.instanceMatrix = a; else o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.layers.set(1); o.receiveShadow = true; o.castShadow = false; o.frustumCulled = false; o.count = 0; o.visible = false; scene.add(o); return o; };
let scene; const inst = (g, n) => { const A = []; for (const k of ['fA', 'fB', 'fC', 'fD']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); A.push(a); } return A; };
const geom = (v, i) => { const g = new THREE.BufferGeometry(); for (const k in v) g.setAttribute(k, v[k]); if (i) g.setIndex(i); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9); return g; };
function level(k, l, v, i, gv, gi) { const n = CAP[l], g = geom(v, i), A = inst(g, n), o = im(g, l === 3 ? k.mF : k.mO, n), L = { o, A, n: 0, cap: n }; if (gv) { const q = geom(gv, gi); ['fA', 'fB', 'fC', 'fD'].forEach((s, j) => q.setAttribute(s, A[j])); L.g = im(q, k.mG, n, o.instanceMatrix); L.g.renderOrder = 2; } k.L[l] = L; return L; }
export function init(sc, r, lite) {
  scene = sc; R = r; small = lite; drawPlates(); const tc = imgC && srcTex(imgC), tn = imgN && srcTex(imgN, THREE.RedFormat); const cols = 6, rows = 3;
  NK.forEach((name, q) => {
    const h = BASE.k[name], s = SET[name] || {}, z3 = a => new THREE.Vector4(...a), two = !!h.st, k = V[name] = { name, h, L: [], near: 1e9, seen: 0, ...s, pv: Array.from({ length: 7 }, (_, i) => { const w = h.w[i]; return w ? new THREE.Vector4(w[0], w[1], w[2], (two ? i === 0 : w[2] > .3 && h.w.length > 2) ? w[3] : -w[3]) : new THREE.Vector4(0, 0, 0, 1); }), s0: h.st ? z3([...h.st[0], 0]) : new THREE.Vector4(), s1: h.st ? z3([...h.st[1], 1]) : new THREE.Vector4(), w0: h.sw ? z3([...h.sw[0], 7]) : new THREE.Vector4(), w1: h.sw ? z3([...h.sw[1], 0]) : new THREE.Vector4(0, 1, 0, 0), lg: new THREE.Vector3(...(name === 'cow' ? [.72, 5.2, .30] : name === 'dog' ? [.36, 9, .17] : [0, 0, 0])) };
    const u = k.u = uni(k); if (tc && tn) { k.base = blend(tc, tn, 512, [q % cols / cols, (q / cols | 0) / rows, 1 / cols, 1 / rows]); u.uFC.value = k.base[0].texture; u.uFN.value = k.base[1].texture; } k.mO = opaque(u); k.mF = opaque(u, 1); k.mG = glassM(u);
    const B = bin, mid = vtx(B, h.m), mi = att(dec(B, h.m.i, Uint16Array), 1), gv = h.g && { position: att(dec(B, h.g.p, Int16Array, 4), 4), normal: att(dec(B, h.g.n, Int8Array, 4), 4, true) }, gi = h.g && att(dec(B, h.g.i, Uint16Array), 1); k.gv = gv; k.gi = gi;
    level(k, 2, mid, mi, gv, gi); level(k, 3, { position: att(dec(B, h.f.p, Int16Array, 4), 4), normal: att(dec(B, h.f.n, Int8Array, 4), 4, true), aC: att(dec(B, h.f.c, Uint8Array), 4, true), aV: att(dec(B, h.f.a, Uint8Array), 4) });
    // shadows come from the middle level whatever is drawn, and cost nothing in the colour pass
    const sg = geom(mid, mi), n = CAP[0] + CAP[1] + CAP[2], A = inst(sg, n), o = im(sg, k.mO, n); o.castShadow = true; o.receiveShadow = false; o.customDepthMaterial = depth(u); const Z = k.S = { o, A, n: 0, cap: n }; o.onBeforeShadow = () => { o.count = Z.n; }; o.onAfterShadow = () => { o.count = 0; };
  }); tc?.dispose(); tn?.dispose(); imgC?.close(); imgN?.close();
  // soft dark patch under each vehicle, where the sky cannot reach the road
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), a = new THREE.InstancedBufferAttribute(new Float32Array(120 * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('fE', a); const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', 'attribute vec4 fE; varying vec4 vE; varying vec2 vQ;\n#include <common>').replace('#include <begin_vertex>', 'vec3 transformed=position*vec3(fE.x+.9,1.,fE.y+.9)*2.; vE=fE; vQ=transformed.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', 'varying vec4 vE; varying vec2 vQ;\n#include <common>').replace('#include <opaque_fragment>', 'vec2 q=abs(vQ)-vE.xy+.22; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.22; float a=smoothstep(.55,-.42,d); gl_FragColor=vec4(0.,0.,0.,a*a*vE.z);'); };
  sh = im(g, m, 120); sh.receiveShadow = false; sh.renderOrder = 1; sh.E = a;
}

// ---- each frame: begin, put every vehicle, end
let T = 0, night = 0, stream = 1; export const stats = { draw: 0, tri: 0, n: [0, 0, 0, 0] };
export function begin(time, nt) { T = time; night = nt; shN = 0; for (const n of NK) { const k = V[n]; k.near = 1e9; k.S.n = 0; for (const L of k.L) if (L) L.n = 0; } }
const E = new Float32Array(16); function write(L, M, i, W) { L.o.instanceMatrix.array.set(M, i * 16); for (let a = 0; a < 4; a++) L.A[a].array.set(W.subarray(a * 4, a * 4 + 4), i * 4); }
// c: vehicle, M: its matrix, D: distance from the camera, y: height it stands at
export function put(c, M, D, y, dt) {
  const K = c.K, k = V[K.f]; if (!k) return; const d = D / (k.big || 1); if (d < k.near) k.near = d; let l = k.hi ? d < 8 || c.mine && D < 15 ? 0 : d < 23 ? 1 : d < 58 ? 2 : 3 : d < 58 ? 2 : 3; while (l < 3 && (!k.L[l] || k.L[l].n >= CAP[l])) l++; const L = k.L[l]; if (L.n >= L.cap) return;
  if (c.seed === undefined) { c.seed = Math.random(); c.pl = plateFor(K.w < .4, K.trade); } const two = K.w < .4, pit = c.pit || 0, ln = two ? 0 : c.lean || 0;
  // brake and turn lamps read what the vehicle is doing
  if (dt > 0) { const a = ((c.v || 0) - (c._v ?? (c.v || 0))) / dt; c._v = c.v || 0; c.bk = Math.max(0, (c.bk || 0) - dt * 3); if (!c.park && (a < -.9 || Math.abs(c.v || 0) < .25)) c.bk = 1; if (Math.abs(c.sa || 0) > .1 && !c.park) { c.tl = c.sa > 0 ? 1 : -1; c.tt = 1.4; } else if (c.tt > 0) c.tt -= dt; }
  const bl = (T * 1.5 + c.seed) % 1 < .5, haz = c.loose && c.loose.hard > 2, F = (night > .25 && !c.park ? 1 : 0) + (c.bk > .4 && !c.park ? 2 : 0) + (bl && (haz || c.tt > 0 && c.tl > 0) ? 4 : 0) + (bl && (haz || c.tt > 0 && c.tl < 0) ? 8 : 0);
  E[0] = c.roll || 0; E[1] = k.lg.x ? c.gait || 0 : c.rr !== undefined ? c.rr : c.roll || 0; E[2] = c.sa || 0; E[3] = F; const p = K.col || c.col; E[4] = p[0]; E[5] = p[1]; E[6] = p[2]; E[7] = c.pl; const q = K.col2 || p; E[8] = q[0]; E[9] = q[1]; E[10] = q[2]; E[11] = c.seed;
  for (let i = 0; i < 4; i++) { const w = K.wh[i]; E[12 + i] = w && D < 40 && (pit || ln || c.gw) ? clamp((c.gw && c.y !== undefined && (c.mine || c.loose) ? c.gw[i] - y : 0) + w[1] * pit - w[0] * ln, -.13, .13) : 0; }
  const e = M.elements; write(L, e, L.n++, E); if (l < 3 && k.S.n < k.S.cap) write(k.S, e, k.S.n++, E);
  if (D < 60 && shN < 120 && !c.fell) { const s = Math.sin(c.yaw), z = Math.cos(c.yaw), a = sh.instanceMatrix.array, i = shN * 16, f = clamp((60 - D) / 20, 0, 1); a[i] = z; a[i + 1] = 0; a[i + 2] = -s; a[i + 3] = 0; a[i + 4] = 0; a[i + 5] = 1; a[i + 6] = 0; a[i + 7] = 0; a[i + 8] = s; a[i + 9] = 0; a[i + 10] = z; a[i + 11] = 0; a[i + 12] = c.x; a[i + 13] = y + .012; a[i + 14] = c.z; a[i + 15] = 1; sh.E.array.set([K.w * (two ? .55 : .96), K.l * .94, (two ? .5 : .8) * f, 0], shN * 4); shN++; }
}
const up = (a, n, w) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; };
export function end() {
  const st = stats; st.draw = st.tri = 0; st.n.fill(0); for (const nm of NK) { const k = V[nm]; if (k.near < 1e8) k.seen = T; k.L.forEach((L, l) => { if (!L) return; const o = L.o; o.count = L.n; o.visible = L.n > 0; if (L.g) { L.g.count = L.n; L.g.visible = L.n > 0; } if (L.n) { up(o.instanceMatrix, L.n, 16); for (const a of L.A) up(a, L.n, 4); st.n[l] += L.n; st.draw += L.g ? 2 : 1; st.tri += L.n * (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); const Z = k.S; Z.o.visible = Z.n > 0; if (Z.n) { up(Z.o.instanceMatrix, Z.n, 16); for (const a of Z.A) up(a, Z.n, 4); } }
  sh.count = shN; sh.visible = shN > 0; if (shN) { up(sh.instanceMatrix, shN, 16); up(sh.E, shN, 4); } if (stream) feed();
}
// ---- streaming: one kind at a time, nearest first; geometry stays, textures of kinds not met for a while go
let busy = 0; const full = () => NK.filter(n => V[n].hi).length;
function feed() { if (busy || !R) return; let b = null; for (const n of NK) { const k = V[n]; if (!k.hi && !k.bad && k.near < 34 && (!b || k.near < b.near)) b = k; } if (b) load(b); }
export async function load(k) {
  if (typeof k === 'string') k = V[k]; if (!k || k.hi || k.bad) return; busy = 1; const rest = () => new Promise(r => setTimeout(r, 0));
  try {
    const s = small ? 1024 : 2048, [ic, inn, D] = await Promise.all([image(`tex/fl_${k.name}_c.webp`, small && 1024, 1024), image(`tex/fl_${k.name}_n.webp`, small && 1024, 3072), k.L[0] ? null : import(`./fleetdata/${k.name}.js`)]);
    if (D) { const h = D.default.h, B = await raw(D.default.b); await rest(); const v = vtx(B, h); await rest(); const i0 = att(dec(B, h.i, Uint16Array), 1), i1 = att(dec(B, h.j, Uint16Array), 1); level(k, 0, v, i0, k.gv, k.gi); level(k, 1, v, i1, k.gv, k.gi); await rest(); }
    const tc = srcTex(ic); R.initTexture(tc); await rest(); const tn = srcTex(inn, THREE.RedFormat); R.initTexture(tn); await rest(); if (ic.width < s) { k.tex = blend(tc, tn, ic.width, [0, 0, 1, 1]); } else k.tex = blend(tc, tn, s, [0, 0, 1, 1]); tc.dispose(); tn.dispose(); ic.close(); inn.close(); k.u.uFC.value = k.tex[0].texture; k.u.uFN.value = k.tex[1].texture; k.hi = 1; k.seen = T;
    const most = small ? 5 : 9; if (full() > most) { let o = null; for (const n of NK) { const q = V[n]; if (q !== k && q.hi && q.near > 60 && (!o || q.seen < o.seen)) o = q; } if (o) { o.hi = 0; o.u.uFC.value = o.base[0].texture; o.u.uFN.value = o.base[1].texture; o.tex.forEach(t => t.dispose()); o.tex = null; } }
  } catch (e) { k.bad = 1; console.warn('fleet: near detail for ' + k.name + ' did not load', e.message); setTimeout(() => { k.bad = 0; }, 30000); } busy = 0;
}
export const loaded = () => NK.filter(n => V[n].hi), kindsList = NK, info = n => BASE.k[n];
