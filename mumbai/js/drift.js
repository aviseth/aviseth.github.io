// How far everything that moves by itself has moved since the last picture. The smoothing over time (Post.mT) finds last picture's colours again from the movement of the camera,
// which is right for walls but not for people and cars. Each of those is noted here as a box, where it is now and where it was; the boxes are drawn once, at half size, and every
// point of the picture that lies inside one is told where it was. No figure is drawn a second time.
import * as THREE from 'three';
const MAX = 220, SLOTS = 8192, was = new Float32Array(SLOTS * 4), seen = new Int32Array(SLOTS).fill(-9); let n = 0, now = 0, cars = 4096;
const geo = new THREE.InstancedBufferGeometry(); { const b = new THREE.BoxGeometry(2, 1, 2).translate(0, .5, 0); geo.setAttribute('position', b.attributes.position); geo.setIndex(b.index); } const A = ['iA', 'iB', 'iC'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; }), [a0, a1, a2] = A.map(a => a.array);
export const un = { tD: { value: null }, iVP: { value: new THREE.Matrix4() }, VP: { value: new THREE.Matrix4() }, pVP: { value: new THREE.Matrix4() }, sz: { value: new THREE.Vector2() } };
const mat = new THREE.ShaderMaterial({ uniforms: un, depthTest: false, depthWrite: false, side: THREE.BackSide,
  vertexShader: `attribute vec4 iA,iB,iC; uniform mat4 VP; flat varying vec4 vA,vB,vC; void main(){ vA=iA; vB=iB; vC=iC; vec3 p=position*(vec3(iC.x,iC.z-iC.w,iC.y)+vec3(.04,.04,.04)); float s=sin(iA.w),c=cos(iA.w); gl_Position=VP*vec4(iA.x+p.x*c+p.z*s,iA.y+iC.w+p.y,iA.z-p.x*s+p.z*c,1.); }`,
  fragmentShader: `flat varying vec4 vA,vB,vC; uniform sampler2D tD; uniform mat4 iVP,pVP; uniform vec2 sz; void main(){ vec2 u=gl_FragCoord.xy/sz; float d=texture2D(tD,u+.25/vec2(textureSize(tD,0))).r; if(d>=1.) discard; vec4 w=iVP*vec4(vec3(u,d)*2.-1.,1.); vec3 p=w.xyz/w.w-vA.xyz; float s=sin(vA.w),c=cos(vA.w); vec3 q=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c); if(abs(q.x)>vC.x||abs(q.z)>vC.y||q.y<vC.w||q.y>vC.z) discard;
    s=sin(vB.w); c=cos(vB.w); vec4 o=pVP*vec4(vB.x+q.x*c+q.z*s,vB.y+q.y,vB.z-q.x*s+q.z*c,1.); if(o.w<=0.) discard; gl_FragColor=vec4(u-(o.xy/o.w*.5+.5),1.,1.); }` });
const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; export const scene = new THREE.Scene(); scene.add(mesh); scene.matrixWorldAutoUpdate = false;
/* on: only when somebody looks at the result */ let on = false; export const begin = v => { on = v; n = 0; now++; }, count = () => n, slot = () => cars < SLOTS ? cars++ : SLOTS - 1;
/** slot: a number that stays with the thing. hw, hl: half its width and length; lo, hi: from where to where it reaches above y */
export function add(k, x, y, z, yaw, hw, hl, lo, hi) { if (!on) return;
  const i = k * 4, known = seen[k] === now - 1, X = was[i], Y = was[i + 1], Z = was[i + 2], W = was[i + 3]; if (seen[k] === now) return; seen[k] = now; was[i] = x; was[i + 1] = y; was[i + 2] = z; was[i + 3] = yaw; if (!known || n >= MAX) return; const dx = x - X, dy = y - Y, dz = z - Z, m = dx * dx + dy * dy + dz * dz; if (m > 9 || m < 1e-7 && Math.abs(yaw - W) < 5e-4) return;
  const j = n++ * 4; a0[j] = x; a0[j + 1] = y; a0[j + 2] = z; a0[j + 3] = yaw; a1[j] = X; a1[j + 1] = Y; a1[j + 2] = Z; a1[j + 3] = W; a2[j] = hw; a2[j + 1] = hl; a2[j + 2] = hi; a2[j + 3] = lo;
}
export const ready = () => { geo.instanceCount = n; for (const a of A) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } return n; };
