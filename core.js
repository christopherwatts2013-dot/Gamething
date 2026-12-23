// Shared state, quality presets, asset loading, height lookup, atmosphere uniforms
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bytes, blobURL } from './assets.js';
export { THREE };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const angDiff = (a, b) => { let d = (b - a) % 6.283185307; if (d > Math.PI) d -= 6.283185307; if (d < -Math.PI) d += 6.283185307; return d; };
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const pick = a => a[Math.random() * a.length | 0];

export const Q = {
  low:    { name: 'Low',    scale: .75, msaa: 0, post: 0, shadow: 1024, shR: 38, treeR: 26, impR: 1100, impPx: 128, grass: 3500,  grassR: 22, bushR: 40,  crop: .35, npc: 7,  cars: 4, env: 1, refl: 0, ao: 0, rays: 0, aniso: 1, det: 0, props: 170, tex: .5 },
  medium: { name: 'Medium', scale: 1,   msaa: 0, post: 1, shadow: 2048, shR: 55, treeR: 42, impR: 1700, impPx: 192, grass: 11000, grassR: 32, bushR: 70,  crop: .6,  npc: 12, cars: 6, env: 1, refl: 0, ao: 0, rays: 0, aniso: 4, det: 1, props: 260, tex: 1 },
  ps5:    { name: 'PS5 Mode', scale: 1, msaa: 4, post: 1, shadow: 3072, shR: 82, treeR: 68, impR: 3200, impPx: 256, grass: 22000, grassR: 48, bushR: 118, crop: 1, npc: 16, cars: 8, env: 1, refl: 512, ao: 1, rays: 0, aniso: 8, det: 1, props: 380, tex: 1, far: 1 },
  high:   { name: 'High',   scale: 1,   msaa: 4, post: 1, shadow: 2048, shR: 75, treeR: 60, impR: 3000, impPx: 256, grass: 26000, grassR: 46, bushR: 110, crop: 1,   npc: 18, cars: 8, env: 1, refl: 512, ao: 1, rays: 1, aniso: 8, det: 1, props: 420, tex: 1, far: 1 },
  ultra:  { name: 'Ultra',  scale: 1,   msaa: 4, post: 1, shadow: 4096, shR: 110, treeR: 88, impR: 4000, impPx: 256, grass: 52000, grassR: 64, bushR: 150, crop: 1,  npc: 24, cars: 10, env: 1, refl: 1024, ao: 1, rays: 1, aniso: 16, det: 1, props: 700, tex: 1, far: 1, ssr: 1 },
  cinematic: { name: 'Cinematic', scale: 1, msaa: 4, post: 1, shadow: 4096, shR: 115, treeR: 125, impR: 4500, impPx: 256, grass: 92000, grassR: 82, bushR: 190, crop: 1, npc: 30, cars: 12, env: 1, refl: 1024, ao: 2, rays: 0, aniso: 16, det: 1, props: 900, tex: 1, far: 1, ssr: 1, film: 1 },
};
export const G = { q: Q.medium, qn: 'medium', t: 0, dt: 0, time: 17.1, day: 1, tick: [], wind: .5, wet: 0, paused: true };

export const U = { // uniforms shared by every material
  uTime: { value: 0 }, uSunDir: { value: V3(0, 1, 0) }, uSunCol: { value: V3(1, 1, 1) }, uFogCol: { value: V3(.6, .7, .8) }, uFogSun: { value: V3(1, .8, .6) }, uWind: { value: .5 }, uSkyAmb: { value: V3(.3, .4, .5) }, uWet: { value: 0 }, uRain: { value: 0 },
};
export const FOGFN = `
uniform vec3 uFogCol,uFogSun,uSunDir;
vec3 airFog(vec3 col, vec3 wd, float dens){float d=length(wd);vec3 r=wd/max(d,.001);float b=.011;float k=abs(r.y)<1e-3?d:(1.-exp(-b*r.y*d))/(b*r.y);
 float a=1.-exp(-dens*exp(-b*max(cameraPosition.y,0.))*k*1.4-dens*.12*d);float s=max(dot(r,uSunDir),0.);
 return mix(col,mix(uFogCol,uFogSun,.75*pow(s,6.)+.2*s),clamp(a,0.,1.));}`;
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogV=mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform float fogDensity;\nvarying vec3 vFogV;\n' + FOGFN + '\n#endif';
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=airFog(gl_FragColor.rgb,vFogV*mat3(viewMatrix),fogDensity);\n#endif';
// fog has to happen before tone mapping so that both render paths match
for (const k of ['meshstandard', 'meshphysical', 'meshbasic', 'meshlambert', 'points', 'sprite'].map(s => s + '_frag').concat(['meshphysical_frag'])) {
  const s = THREE.ShaderChunk[k]; if (!s) continue;
  THREE.ShaderChunk[k] = s.replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '#include <fog_fragment>\n#include <tonemapping_fragment>');
}
for (const k in THREE.ShaderLib) { const L = THREE.ShaderLib[k]; if (L.fragmentShader && L.fragmentShader.includes('fog_fragment') && L.fragmentShader.includes('tonemapping')) L.fragmentShader = L.fragmentShader.replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '#include <fog_fragment>\n#include <tonemapping_fragment>'); }
THREE.Material.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, U); };
export function hook(mat, key, fn) { mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); fn(s); }; mat.customProgramCacheKey = typeof key === 'function' ? key : () => key; return mat; }

/* ---------- assets ---------- */
const gl = new GLTFLoader(), tl = new THREE.TextureLoader();
export const A = { tex: {}, glb: {}, map: null, H: null };
let total = 0, done = 0; export const progress = { cb: null };
const track = p => { total++; return p.then(r => { done++; progress.cb && progress.cb(done / total); return r; }); };
async function retry(f, n = 3) { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i >= n - 1) throw e; await new Promise(r => setTimeout(r, 400 * (i + 1))); } }
export function tex(name, { srgb = !/_n$|normal|water/.test(name), wrap = true, scale = 1 } = {}) {
  if (A.tex[name]) return A.tex[name];
  const t = new THREE.Texture(); A.tex[name] = t; t.name = name;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = G.q.aniso;
  t.ready = track(retry(() => tl.loadAsync(blobURL(name + '.webp'))).then(r => {
    let im = r.image; if (scale < 1 || (G.q.tex < 1 && im.width > 512)) { const s = Math.min(scale, G.q.tex), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height); im = c; }
    t.image = im; t.needsUpdate = true; return t;
  }));
  return t;
}
export const glb = name => A.glb[name] || (A.glb[name] = track(retry(() => gl.parseAsync(bytes(name + '.glb'), ''))));
export const buf = name => track(Promise.resolve(bytes(name)));
export const json = name => track(Promise.resolve(JSON.parse(new TextDecoder().decode(bytes(name)))));

/* ---------- ground ---------- */
let H, S, NX, NZ, X0, Z0, C, BR;
export function initGround(map, h16, splat) {
  [NX, NZ] = map.n; X0 = map.x0; Z0 = map.z0; C = map.cell; const u = new Uint16Array(h16); H = new Float32Array(u.length); for (let i = 0; i < u.length; i++) H[i] = u[i] / 65535 * map.hr + map.hmin;
  S = new Uint8Array(splat); A.H = H; A.S = S; const { a, b, y } = map.bridge, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); BR = { ax: a[0], az: a[1], dx: dx / l, dz: dz / l, l, y, hw: 4.6 }; A.br = BR;
}
export function hTer(x, z) { // same triangle split as the mesh
  let u = (x - X0) / C, v = (z - Z0) / C; if (u < 0 || v < 0 || u >= NX - 1 || v >= NZ - 1) return -8;
  const i = u | 0, j = v | 0; u -= i; v -= j; const k = j * NX + i, a = H[k], b = H[k + 1], c = H[k + NX], d = H[k + NX + 1];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export function onBridge(x, z) { const t = (x - BR.ax) * BR.dx + (z - BR.az) * BR.dz, s = -(x - BR.ax) * BR.dz + (z - BR.az) * BR.dx; return t > -9 && t < BR.l + 9 && Math.abs(s) < BR.hw; }
export const floors = []; // raised platforms: {x,z,c,s,hw,hd,y}
const fgrid = new Map();
export function addFloor(x, z, rot, hw, hd, y) { const f = { x, z, c: Math.cos(rot), s: Math.sin(rot), hw, hd, y }; const R = Math.hypot(hw, hd); for (let i = Math.floor((x - R) / 16); i <= Math.floor((x + R) / 16); i++) for (let j = Math.floor((z - R) / 16); j <= Math.floor((z + R) / 16); j++) { const k = i * 4096 + j; (fgrid.get(k) || fgrid.set(k, []).get(k)).push(f); } }
export function ground(x, z, y = 1e9) {
  let h = hTer(x, z); if (y > BR.y - 1.6 && onBridge(x, z)) h = Math.max(h, BR.y);
  const l = fgrid.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16));
  if (l) for (const f of l) { const dx = x - f.x, dz = z - f.z, a = dx * f.c - dz * f.s, b = dx * f.s + dz * f.c; if (Math.abs(a) < f.hw && Math.abs(b) < f.hd && y > f.y - .75 && f.y > h) h = f.y; }
  return h;
}
export function gNormal(x, z, out = V3()) { const e = 1.2; return out.set(hTer(x - e, z) - hTer(x + e, z), 2 * e, hTer(x, z - e) - hTer(x, z + e)).normalize(); }
export function splatAt(x, z) { const i = clamp(Math.round((x - X0) / C), 0, NX - 1), j = clamp(Math.round((z - Z0) / C), 0, NZ - 1), k = (j * NX + i) * 4; return { forest: S[k] / 255, field: Math.round(S[k + 1] / 50), wear: S[k + 2] / 255, shore: (S[k + 3] / 255 - .5) * 40 }; }

/* ---------- roads ---------- */
export const roads = []; const rgrid = new Map();
export function initRoads(map) {
  for (const r of map.roads) { const p = []; for (let i = 0; i < r.p.length; i += 3) p.push({ x: r.p[i], z: r.p[i + 1], y: r.p[i + 2] }); let s = 0; p.forEach((q, i) => { if (i) s += Math.hypot(q.x - p[i - 1].x, q.z - p[i - 1].z); q.s = s; q.r = r; q.i = i; const k = Math.floor(q.x / 32) * 4096 + Math.floor(q.z / 32); (rgrid.get(k) || rgrid.set(k, []).get(k)).push(q); }); r.pts = p; r.len = s; roads.push(r); }
}
export function nearRoad(x, z, max = 60, filt) { let b = null, bd = max * max; const n = Math.ceil(max / 32), ci = Math.floor(x / 32), cj = Math.floor(z / 32); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const l = rgrid.get((ci + i) * 4096 + cj + j); if (l) for (const q of l) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd && (!filt || filt(q.r))) { bd = d; b = q; } } } return b && { p: b, r: b.r, d: Math.sqrt(bd) }; }
export function surface(x, z, y = 1e9) { if (y > BR.y - 1.6 && onBridge(x, z)) return 'paved'; const n = nearRoad(x, z, 12); if (n && n.d < n.r.hw + 1.4) return n.r.type === 'p' ? 'paved' : n.r.type === 'g' ? 'gravel' : 'dirt'; if (hTer(x, z) < .1) return 'water'; const s = splatAt(x, z); return s.wear > .4 ? 'gravel' : s.field === 2 || s.field === 3 ? 'dirt' : 'grass'; }

/* ---------- static colliders (spatial hash) ---------- */
const cgrid = new Map(); const CC = 12;
export function addCol(c) { // {t:'c',x,z,r,h,y} circle or {t:'b',x,z,hw,hd,rot,y,h} box
  if (c.t === 'b') { c.c = Math.cos(c.rot); c.s = Math.sin(c.rot); } const R = c.t === 'c' ? c.r : Math.hypot(c.hw, c.hd);
  for (let i = Math.floor((c.x - R) / CC); i <= Math.floor((c.x + R) / CC); i++) for (let j = Math.floor((c.z - R) / CC); j <= Math.floor((c.z + R) / CC); j++) { const k = i * 8192 + j; (cgrid.get(k) || cgrid.set(k, []).get(k)).push(c); } return c;
}
const seen = new Set();
export function nearCols(x, z, r, f) { seen.clear(); for (let i = Math.floor((x - r) / CC); i <= Math.floor((x + r) / CC); i++) for (let j = Math.floor((z - r) / CC); j <= Math.floor((z + r) / CC); j++) { const l = cgrid.get(i * 8192 + j); if (l) for (const c of l) if (!c.off && !seen.has(c)) { seen.add(c); f(c); } } }
// push a vertical capsule out of static geometry
export function pushOut(p, r, h = 1.7) { let hit = null; nearCols(p.x, p.z, r + 1, c => { if (p.y > c.y + c.h - .3 || p.y + h < c.y) return;
  if (c.t === 'c') { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = r + c.r; if (d < m && d > 1e-4) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); hit = c; } }
  else { const dx = p.x - c.x, dz = p.z - c.z, a = dx * c.c - dz * c.s, b = dx * c.s + dz * c.c, px = clamp(a, -c.hw, c.hw), pz = clamp(b, -c.hd, c.hd); let ex = a - px, ez = b - pz; const d = Math.hypot(ex, ez); if (d < r) { if (d > 1e-4) { const k = (r - d) / d; ex *= k; ez *= k; } else { const u = c.hw - Math.abs(a), v = c.hd - Math.abs(b); if (u < v) { ex = Math.sign(a) * (u + r); ez = 0; } else { ex = 0; ez = Math.sign(b) * (v + r); } } p.x += ex * c.c + ez * c.s; p.z += -ex * c.s + ez * c.c; hit = c; } } }); return hit; }
// segment against colliders + terrain; returns distance fraction 0..1 or 1
export function rayStatic(o, d, len, skip) { let best = len; const step = CC * .8, n = Math.ceil(len / step), done = new Set();
  for (let s = 0; s <= n; s++) { const x = o.x + d.x * s * step, z = o.z + d.z * s * step; if (s * step > best + step) break; nearCols(x, z, step * .75, c => { if (done.has(c) || c === skip) return; done.add(c); let t0 = 0, t1 = best;
    if (c.t === 'c') { const ox = o.x - c.x, oz = o.z - c.z, a = d.x * d.x + d.z * d.z, b = ox * d.x + oz * d.z, q = ox * ox + oz * oz - c.r * c.r, D = b * b - a * q; if (D < 0 || a < 1e-8) return; const t = (-b - Math.sqrt(D)) / a; if (t > 0 && t < best) { const y = o.y + d.y * t; if (y > c.y && y < c.y + c.h) best = t; } }
    else { const ox = o.x - c.x, oz = o.z - c.z, a = ox * c.c - oz * c.s, b = ox * c.s + oz * c.c, da = d.x * c.c - d.z * c.s, db = d.x * c.s + d.z * c.c; for (const [p, v, h0, h1] of [[a, da, -c.hw, c.hw], [b, db, -c.hd, c.hd], [o.y, d.y, c.y, c.y + c.h]]) { if (Math.abs(v) < 1e-7) { if (p < h0 || p > h1) return; } else { let u = (h0 - p) / v, w = (h1 - p) / v; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); if (t0 > t1) return; } } if (t0 > 0 && t0 < best) best = t0; } }); }
  for (let t = 1; t < best; t += Math.max(1, t * .03)) if (o.y + d.y * t < hTer(o.x + d.x * t, o.z + d.z * t)) { best = t; break; }
  return best; }
export const los = (a, b) => { const d = b.clone().sub(a), l = d.length(); d.divideScalar(l || 1); return rayStatic(a, d, l) > l - .6; };
