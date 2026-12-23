// Small particles for the things to do: fireworks and sparks that glow, and powder, spray and curd that take the daylight.
import { THREE, U } from './core.js';
import { scene } from './world.js';
const VS = 'attribute vec4 aC; attribute float aS; uniform float uH; varying vec4 vC; void main(){ vC=aC; vec4 mv=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(aS*uH*projectionMatrix[1][1]/max(.1,-mv.z),1.,220.); }';
class Pool {
  constructor(n, glow) {
    this.n = n; this.k = 0; this.P = new Float32Array(n * 3); this.C = new Float32Array(n * 4); this.S = new Float32Array(n); this.V = new Float32Array(n * 3); this.L = new Float32Array(n * 4); this.c0 = new Float32Array(n * 4); this.G = new Float32Array(n); // L: life, span, gravity, drag
    const g = this.g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.P, 3], ['aC', this.C, 4], ['aS', this.S, 1]]) { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } g.setDrawRange(0, 0);
    this.u = { uH: { value: 360 }, uNight: U.uNight, uFogC: U.uFogC };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: this.u, vertexShader: VS, fragmentShader: glow ? 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.0,d); gl_FragColor=vec4(vC.rgb*(a*a*1.6+smoothstep(.35,0.,d)*2.)*vC.a,1.); }' : 'uniform float uNight; uniform vec3 uFogC; varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,d)*vC.a; if(a<.01) discard; gl_FragColor=vec4(vC.rgb*mix(1.,.22,uNight)*(1.-.25*gl_PointCoord.y)+uFogC*.04,a); }' });
    this.o = new THREE.Points(g, m); this.o.frustumCulled = false; this.o.layers.set(1); this.o.renderOrder = glow ? 7 : 5; this.o.visible = false; scene.add(this.o);
  }
  // grow: metres a second added to the size; fade: 0 fades all the way through life, 1 holds then drops
  add(x, y, z, vx, vy, vz, life, size, r, g, b, a = 1, grav = 9.8, drag = 0, grow = 0) { if (this.k >= this.n) return -1; const i = this.k++, P = this.P, V = this.V, L = this.L, C = this.c0; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; V[i * 3] = vx; V[i * 3 + 1] = vy; V[i * 3 + 2] = vz; L[i * 4] = life; L[i * 4 + 1] = life; L[i * 4 + 2] = grav; L[i * 4 + 3] = drag; C[i * 4] = r; C[i * 4 + 1] = g; C[i * 4 + 2] = b; C[i * 4 + 3] = a; this.S[i] = size; this.G[i] = grow; return i; }
  step(dt, floor) {
    const { P, V, L, C, c0, S, G } = this; let k = this.k; for (let i = 0; i < k; i++) { const l = (L[i * 4] -= dt); if (l <= 0) { k--; if (i < k) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = P[k * 3 + j]; V[i * 3 + j] = V[k * 3 + j]; } for (let j = 0; j < 4; j++) { L[i * 4 + j] = L[k * 4 + j]; c0[i * 4 + j] = c0[k * 4 + j]; } S[i] = S[k]; G[i] = G[k]; } i--; continue; }
      const d = Math.max(0, 1 - L[i * 4 + 3] * dt); V[i * 3] *= d; V[i * 3 + 1] = V[i * 3 + 1] * d - L[i * 4 + 2] * dt; V[i * 3 + 2] *= d; P[i * 3] += V[i * 3] * dt; P[i * 3 + 1] += V[i * 3 + 1] * dt; P[i * 3 + 2] += V[i * 3 + 2] * dt; if (floor !== undefined && P[i * 3 + 1] < floor) { P[i * 3 + 1] = floor; V[i * 3 + 1] = 0; V[i * 3] *= .5; V[i * 3 + 2] *= .5; } S[i] += G[i] * dt; const f = Math.min(1, l / L[i * 4 + 1] * 2.2); C[i * 4] = c0[i * 4]; C[i * 4 + 1] = c0[i * 4 + 1]; C[i * 4 + 2] = c0[i * 4 + 2]; C[i * 4 + 3] = c0[i * 4 + 3] * f; }
    this.k = k; this.o.visible = k > 0; if (!k) return; const g = this.g; g.setDrawRange(0, k); for (const a of ['position', 'aC', 'aS']) { const b = g.attributes[a]; b.clearUpdateRanges(); b.addUpdateRange(0, k * b.itemSize); b.needsUpdate = true; }
  }
}
export let glow, dust; let cv;
export function init(low) { glow = new Pool(low ? 2600 : 5200, true); dust = new Pool(low ? 1600 : 3200, false); cv = document.getElementById('view'); }
export function step(dt) { if (!glow.k && !dust.k) { if (glow.o.visible) glow.o.visible = dust.o.visible = false; return; } const h = cv.height * .5; glow.u.uH.value = dust.u.uH.value = h; glow.step(dt); dust.step(dt); }
const rn = (a = 1, b = 0) => b + Math.random() * (a - b); const T = new THREE.Color();
export const rgb = h => { T.set(h); return [T.r, T.g, T.b]; };
// a cloud of powder or spray: n grains thrown from a point inside a cone round (dx,dy,dz)
export function burst(x, y, z, n, c, o = {}) { const { v = 3, up = 1.5, spread = 1, life = 1.6, size = .22, grav = 2.5, drag = 1.6, grow = .35, a = .75, dx = 0, dz = 0, pool = dust } = o; for (let i = 0; i < n; i++) { const t = rn(6.283), s = Math.sqrt(rn()) * spread, k = rn(1, .35); pool.add(x + rn(.2, -.2), y + rn(.2, -.2), z + rn(.2, -.2), (dx * v + Math.sin(t) * s * v * .6) * k, rn(up, up * .2) * k, (dz * v + Math.cos(t) * s * v * .6) * k, life * rn(1.2, .6), size * rn(1.3, .7), c[0] * rn(1.1, .85), c[1] * rn(1.1, .85), c[2] * rn(1.1, .85), a, grav, drag, grow); } }
