// Terrain mesh with LOD, splat shading, road ribbons, lake + river
import { THREE, G, A, U, Q, V3, tex, hook, hTer, roads, clamp, smooth, FOGFN, rng } from './core.js';
let chunks = [], waterMat, reflRT, reflCam;
export function buildTerrain(scene) {
  const m = A.map, [NX, NZ] = m.n, C = m.cell, H = A.H, S = A.S;
  // packed control textures
  const a = new Uint8Array(NX * NZ * 4), b = new Uint8Array(NX * NZ * 4);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, q = k * 4, f = Math.round(S[q + 1] / 50); a[q] = S[q]; a[q + 1] = f === 1 ? 255 : 0; a[q + 2] = f === 2 || f === 3 ? 255 : 0; a[q + 3] = f === 4 ? 255 : 0;
    const l = H[k - (i > 0 ? 1 : 0)], r = H[k + (i < NX - 1 ? 1 : 0)], u = H[k - (j > 0 ? NX : 0)], d = H[k + (j < NZ - 1 ? NX : 0)]; const n = V3(l - r, 2 * C, u - d).normalize(); b[q] = n.x * 127.5 + 127.5; b[q + 1] = n.z * 127.5 + 127.5; b[q + 2] = S[q + 2]; b[q + 3] = S[q + 3]; }
  const dt = (d) => { const t = new THREE.DataTexture(d, NX, NZ); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
  const ta = dt(a), tb = dt(b); const ht = new THREE.DataTexture(H, NX, NZ, THREE.RedFormat, THREE.FloatType); ht.needsUpdate = true; A.hTex = ht; A.sA = ta; A.sB = tb;
  A.gridU = { uSA: { value: ta }, uSB: { value: tb }, uHT: { value: ht }, uGrid: { value: new THREE.Vector4(m.x0, m.z0, C, 0) }, uGN: { value: new THREE.Vector2(NX, NZ) } };
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); G.terMat = mat;
  const setup = () => { hook(mat, 'ter' + G.q.det, s => {
    Object.assign(s.uniforms, A.gridU, { tG: { value: tex('grass') }, tF: { value: tex('forest') }, tD: { value: tex('dirt') }, tR: { value: tex('rock') }, tGn: { value: tex('grass_n') }, tFn: { value: tex('forest_n') }, tDn: { value: tex('dirt_n') } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW;uniform sampler2D uSA,uSB,tG,tF,tD,tR,tGn,tFn,tDn;uniform vec4 uGrid;uniform vec2 uGN;vec3 gN;vec3 gT;float gRo;float gT0;uniform float uWet;
float hh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <map_fragment>', `
vec2 guv=((vW.xz-uGrid.xy)/uGrid.z+.5)/uGN;vec4 A4=texture2D(uSA,guv),B4=texture2D(uSB,guv);vec2 nz=B4.xy*2.-1.;gN=normalize(vec3(nz.x,sqrt(max(1.-dot(nz,nz),.05)),nz.y));
float dc=length(vFogV);vec2 p=vW.xz;float mac=vn(p*.013)*.6+vn(p*.05)*.4,mic=vn(p*.35);float far=smoothstep(25.,160.,dc);
vec3 g1=texture2D(tG,p*.23).rgb;vec3 g2=texture2D(tG,p*.031+.37).rgb;vec3 grass=mix(g1,g2,.35+.5*far);grass=mix(vec3(dot(grass,vec3(.33))),grass,.72)*vec3(1.32,1.17,1.02);
grass*=mix(vec3(.74,.80,.62),vec3(1.20,1.10,.80),mac);grass=mix(grass,grass*vec3(1.35,1.12,.66),smoothstep(.55,.9,mic*.5+mac*.6)*.6);
vec3 hay=grass*vec3(1.75,1.42,.92)*(.86+.14*sin(dot(p,vec2(.31,.95))*2.6));
vec3 past=grass*vec3(1.08,1.12,.82);
vec3 dirt=mix(texture2D(tD,p*.29).rgb,texture2D(tD,p*.047).rgb,.35+.4*far);
dirt=mix(vec3(dot(dirt,vec3(.4,.4,.2))),dirt,.66);vec3 crop=dirt*vec3(.80,.76,.72)*(.78+.3*smoothstep(-.4,.6,sin(p.x*6.28)));
vec3 fo=mix(texture2D(tF,p*.26).rgb,texture2D(tF,p*.041).rgb,.3+.45*far);
vec3 rk=texture2D(tR,(abs(gN.x)>abs(gN.z)?vW.zy:vW.xy)*vec2(.11,.16)).rgb;
float edge=(mic-.5)*.5;float wF=smoothstep(.25,.62,A4.r+edge*.7);float wear=smoothstep(.30,.62,B4.b+edge);
vec3 c=grass;c=mix(c,past,A4.a);c=mix(c,hay,A4.g);c=mix(c,crop,smoothstep(.35,.65,A4.b));c=mix(c,fo*1.05,wF*.86);c=mix(c,dirt*vec3(1.02,.98,.92),wear);
float sl=1.-gN.y;float wR=smoothstep(.17,.31,sl+edge*.12);c=mix(c,rk*.86,wR*.9);
float sh=smoothstep(2.4,.25,vW.y+edge*1.4);c=mix(c,dirt*vec3(.86,.80,.70),sh);c*=mix(1.,.42,smoothstep(.35,-.35,vW.y));
c*=mix(1.,.60,smoothstep(.3,.95,A4.r)*(1.-.35*far));
gRo=mix(.96,.55,smoothstep(.7,.1,vW.y));float wm=max(wear,smoothstep(.35,.65,A4.b));float pud=smoothstep(.55,.72,vn(p*.3+3.)*.6+vn(p*1.1)*.4+.12*uWet)*uWet*wm*step(sl,.05);c*=mix(1.,.62,uWet*mix(.6,1.,wm));c=mix(c,c*.6,pud);gRo=mix(gRo,.6,uWet*.7*mix(.4,1.,wm));gRo=mix(gRo,.05,pud);gT0=1.-pud;diffuseColor.rgb=c;
${G.q.det ? `if(dc<70.){vec3 tn=mix(texture2D(tGn,p*.23).xyz,texture2D(tFn,p*.26).xyz,wF);tn=mix(tn,texture2D(tDn,p*.29).xyz,max(wear,sh));gT=(tn*2.-1.)*(1.-smoothstep(40.,70.,dc));}else gT=vec3(0,0,1);` : 'gT=vec3(0,0,1);'}`)
    .replace('#include <normal_fragment_begin>', 'vec3 wn=normalize(gN+vec3(gT.x,0.,-gT.y)*.85*gT0);vec3 normal=normalize((viewMatrix*vec4(wn,0.)).xyz);vec3 nonPerturbedNormal=normal;').replace('#include <normal_fragment_maps>', '')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;');
  }); mat.needsUpdate = true; }; setup(); G.reTerrain = setup;
  // chunk geometry
  const N = 32, W = N + 1; const idx = {};
  for (const st of [1, 2, 4, 8]) { const I = []; for (let j = 0; j < N; j += st) for (let i = 0; i < N; i += st) { const p = j * W + i, q = p + st, r = p + st * W, t = r + st; I.push(p, r, q, q, r, t); }
    const sk = (o, f) => { for (let i = 0; i < N; i += st) { const p = f(i), q = f(i + st), P = W * W + o * W + i, R = P + st; I.push(p, q, P, q, R, P, p, P, q, q, P, R); } }; sk(0, i => i); sk(1, i => N * W + i); sk(2, i => i * W); sk(3, i => i * W + N); idx[st] = new THREE.BufferAttribute(new Uint16Array(I), 1); }
  for (let cj = 0; cj < (NZ - 1) / N; cj++) for (let ci = 0; ci < (NX - 1) / N; ci++) { let mx = -99, mn = 99; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const h = H[(cj * N + j) * NX + ci * N + i]; mx = Math.max(mx, h); mn = Math.min(mn, h); } if (mx < -6.5) continue;
    const P = new Float32Array((W * W + 4 * W) * 3); const ox = m.x0 + ci * N * C, oz = m.z0 + cj * N * C; let k = 0; const put = (i, j, dy) => { P[k++] = i * C; P[k++] = H[Math.min((cj * N + j) * NX + ci * N + i, H.length - 1)] - dy; P[k++] = j * C; };
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) put(i, j, 0); for (let i = 0; i <= N; i++) put(i, 0, 5); for (let i = 0; i <= N; i++) put(i, N, 5); for (let i = 0; i <= N; i++) put(0, i, 5); for (let i = 0; i <= N; i++) put(N, i, 5);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.boundingSphere = new THREE.Sphere(V3(N * C / 2, (mx + mn) / 2, N * C / 2), Math.hypot(N * C * .72, (mx - mn) / 2 + 3)); const me = new THREE.Mesh(g, mat); me.position.set(ox, 0, oz); me.receiveShadow = true; me.layers.enable(2); me.matrixAutoUpdate = false; me.updateMatrix(); scene.add(me);
    let road = 0; for (const r of roads) for (const q of r.pts) if (q.x > ox - 9 && q.x < ox + N * C + 9 && q.z > oz - 9 && q.z < oz + N * C + 9) { road = 1; break; } chunks.push({ me, x: ox + N * C / 2, z: oz + N * C / 2, road, st: 0 }); }
  G.terLOD = (cx, cz) => { const k = G.qn === 'low' ? .65 : G.qn === 'medium' ? .85 : 1.2; for (const c of chunks) { const d = Math.max(0, Math.hypot(c.x - cx, c.z - cz) - 90) / k; const st = d < (c.road ? 420 : 170) ? 1 : d < 520 ? 2 : d < 1000 ? 4 : 8; if (st !== c.st) { c.st = st; c.me.geometry.setIndex(idx[st]); } } }; G.terLOD(0, 0);
  // far shore hills all round the lake
  { const R = rng(5), P = [], I = [], n = 160, rows = 7; const nz = (a, f, s) => Math.sin(a * f + s) * .5 + Math.sin(a * f * 2.3 + s * 3) * .3 + Math.sin(a * f * 5.1 + s * 7) * .2; for (let r = 0; r < rows; r++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, d = 2350 + r * 330 + 160 * nz(a, 5, 1), hh = r === 0 ? -6 : (r / rows) * 210 * (.75 + .5 * nz(a, 4, r * .6 + 2)) + 38 * nz(a, 17, r * 2); P.push(Math.cos(a) * d * 1.12, hh, Math.sin(a) * d * .98); }
    for (let r = 0; r < rows - 1; r++) for (let i = 0; i < n; i++) { const p = r * (n + 1) + i; I.push(p, p + 1, p + n + 1, p + 1, p + n + 2, p + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const hm = hook(new THREE.MeshLambertMaterial({ color: 0x3a4a26, side: 2 }), 'hills', s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=transformed;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;float hh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}').replace('#include <map_fragment>', 'float q=vn(vW.xz*.07)*.5+vn(vW.xz*.021+vW.y*.05)*.5;diffuseColor.rgb*=.5+1.0*q;'); }); const h = new THREE.Mesh(g, hm); h.frustumCulled = false; scene.add(h); }
  G.buildRoads = () => buildRoads(scene); buildWater(scene);
}
function buildRoads(scene) {
  const mk = (t, key, shoulder) => { const mt = new THREE.MeshStandardMaterial({ map: tex(t), normalMap: tex(t + '_n'), roughness: .93, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
    return hook(mt, 'road' + key, s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 edge;varying vec2 vE;varying vec2 vWx;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvE=edge;vWx=(modelMatrix*vec4(transformed,1.)).xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vE;varying vec2 vWx;uniform float uWet;float hh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}')
        .replace('#include <roughnessmap_fragment>', 'float rp=smoothstep(.55,.70,vn(vWx*.19)*.62+vn(vWx*.7)*.38+.14*uWet)*uWet;float roughnessFactor=mix(mix(roughness,.40,uWet),.05,rp);diffuseColor.rgb*=mix(1.,.55,uWet)*mix(1.,.7,rp);').replace('#include <map_fragment>', `#include <map_fragment>\nfloat e=abs(vE.x);float nn=vn(vWx*1.7)*.6+vn(vWx*6.)*.4;` + (shoulder ? `float a=smoothstep(1.,.97,e+nn*.035);diffuseColor.rgb*=.88+.24*vn(vWx*.12);diffuseColor.a=a*vE.y;` : `float ruts=smoothstep(.16,.0,abs(e-.52));float mid=smoothstep(.3,.0,e);diffuseColor.rgb*=1.02+.12*ruts-.10*mid;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.20,.07),mid*smoothstep(.42,.7,nn)*${key === 'd' ? '.85' : '.45'});diffuseColor.a=smoothstep(1.,.68,e+(nn-.5)*.42)*vE.y;`)); }); };
  const mats = { p: mk('road', 'p', 1), g: mk('gravel', 'g', 0), d: mk('dirt', 'd', 0) };
  const order = { d: 1, g: 2, p: 3 };
  for (const r of roads) { const P = [], T = [], E = [], I = [], cols = 6; const pts = r.pts, w = r.type === 'p' ? r.hw : r.hw + .9; let row = 0; const fl = r.type === 'p' ? r.hw * 4 : 5; const n = Math.floor(r.len / 2); let k = 0;
    for (let i = 0; i <= n; i++) { const s = i / n * r.len; while (k < pts.length - 2 && pts[k + 1].s < s) k++; const a = pts[k], b = pts[k + 1], t = clamp((s - a.s) / (b.s - a.s)), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; const pa = pts[Math.max(0, k - 1)], pb = pts[Math.min(pts.length - 1, k + 2)]; let dx = (pb.x - pa.x), dz = (pb.z - pa.z); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const ry = a.y + (b.y - a.y) * t; const fade = r.tw && r.tw.some(q => s > q[0] && s < q[1]) ? 0 : r.name === 'Route 9' ? 1 : r.type === 'p' ? clamp((Math.min(s, r.len - s) - 2.6) / 1.4) : clamp(Math.min(s, r.len - s) / 4);
      for (let c = 0; c <= cols; c++) { const u = c / cols * 2 - 1, X = x - dz * u * w, Z = z + dx * u * w; P.push(X, Math.max(hTer(X, Z), ry - .3) + .045, Z); T.push(r.type === 'p' ? c / cols : u * w / 2.5, s / fl); E.push(u, fade); } if (i) for (let c = 0; c < cols; c++) { const p = (i - 1) * (cols + 1) + c, q = p + cols + 1; I.push(p, p + 1, q, p + 1, q + 1, q); } }
    const seg = 120; for (let i0 = 0; i0 < n; i0 += seg) { const g = new THREE.BufferGeometry(); g.setAttribute('position', r._p || (r._p = new THREE.Float32BufferAttribute(P, 3))); g.setAttribute('uv', r._t || (r._t = new THREE.Float32BufferAttribute(T, 2))); g.setAttribute('edge', r._e || (r._e = new THREE.Float32BufferAttribute(E, 2))); if (!r._n) { const N = new Float32Array(P.length); for (let i = 0; i < N.length; i += 3) N[i + 1] = 1; r._n = new THREE.BufferAttribute(N, 3); } g.setAttribute('normal', r._n);
      const ii = I.slice(i0 * cols * 6, (i0 + seg) * cols * 6); g.setIndex(ii); const bb = new THREE.Box3(), v = V3(); for (const q of ii) bb.expandByPoint(v.set(P[q * 3], P[q * 3 + 1], P[q * 3 + 2])); g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); const me = new THREE.Mesh(g, mats[r.type]); me.receiveShadow = true; me.renderOrder = r.name === 'Route 9' ? 4 : order[r.type]; scene.add(me); } }
}
function buildWater(scene) {
  const u = { ...U, ...G.skyU, ...A.gridU, wn1: { value: tex("water1") }, wn2: { value: tex('water2') }, tRef: { value: null }, uRef: { value: 0 }, uRM: { value: new THREE.Matrix4() }, fogDensity: { value: .001 } };
  waterMat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: true, vertexShader: 'varying vec3 vW;varying vec4 vR;uniform mat4 uRM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uRM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vW;varying vec4 vR;uniform sampler2D wn1,wn2,uSB,uHT,tRef;uniform vec4 uGrid;uniform vec2 uGN;uniform float uRef,fogDensity;${FOGFN}${G.SKY}
void main(){vec3 V=vW-cameraPosition;float d=length(V);V/=d;vec2 p=vW.xz;float t=uTime;
 vec2 g=(p-uGrid.xy)/uGrid.z;float dep=8.;if(g.x>0.&&g.y>0.&&g.x<uGN.x-1.&&g.y<uGN.y-1.){vec2 i=floor(g),f=fract(g);ivec2 I=ivec2(i);float a=texelFetch(uHT,I,0).r,b=texelFetch(uHT,I+ivec2(1,0),0).r,c=texelFetch(uHT,I+ivec2(0,1),0).r,e=texelFetch(uHT,I+ivec2(1,1),0).r;dep=vW.y-mix(mix(a,b,f.x),mix(c,e,f.x),f.y);}
 vec3 a=texture2D(wn1,p*.045+vec2(t*.011,t*.017)).xyz*2.-1.,b=texture2D(wn2,p*.11+vec2(-t*.019,t*.013)).xyz*2.-1.,c=texture2D(wn1,p*.006+vec2(t*.002,-t*.003)).xyz*2.-1.;
 float fl=1./(1.+d*.012);vec3 N=normalize(vec3((a.xy*.10+b.xy*.09)*fl+c.xy*.03,1.).xzy);
 float F=.02+.98*pow(1.-max(dot(-V,N),0.),5.);vec3 R=reflect(V,N);R.y=abs(R.y);vec3 sky=skyCol(R,0.);
 vec3 ref=sky*mix(.55,1.,smoothstep(.02,.16,R.y));if(uRef>.5){vec2 q=vR.xy/vR.w+N.xz*vec2(.55,.9)*min(.6,6./d+.12);ref=mix(sky,texture2D(tRef,clamp(q,.002,.998)).rgb,.94);}
 float k=1.-exp(-max(dep,0.)*.62);vec3 amb=uZen*.55+uHor*.35+uSunCol*.055*max(uSunDir.y,0.)*2.;vec3 deep=vec3(.050,.085,.058)*amb*2.4,shal=vec3(.19,.175,.105)*amb*2.2;vec3 body=mix(shal,deep,k);
 vec3 col=mix(body,ref,clamp(F,0.,1.));float sp=pow(max(dot(R,uSunDir),0.),420.)*step(.0,uSunDir.y);col+=uSunCol*sp*1.6;
 float fo=smoothstep(.34,.0,dep+.10*sin(t*.9+p.x*.6+p.y*.4)+b.x*.16)*smoothstep(-.12,.04,dep);col=mix(col,amb*1.25,fo*.28);
 float al=mix(clamp(k*1.25+.30,0.,1.),1.,F);al*=smoothstep(-.02,.10,dep);
 gl_FragColor=vec4(airFog(col,vW-cameraPosition,fogDensity),al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), waterMat); w.renderOrder = 6; w.frustumCulled = false; scene.add(w); G.water = w; reflCam = new THREE.PerspectiveCamera();
  const plane = new THREE.Plane(), q4 = new THREE.Vector4(), cp = new THREE.Vector4();
  G.reflect = (renderer, scene, cam) => { const sz = G.q.refl; waterMat.uniforms.fogDensity.value = scene.fog.density; if (!sz || cam.position.y < .05) { waterMat.uniforms.uRef.value = 0; return; }
    if (G.frame % (G.qn === 'ultra' ? 1 : 2) && reflRT) return; // half-rate reflections
    if (!reflRT || reflRT.width !== sz) { if (reflRT) reflRT.dispose(); reflRT = new THREE.WebGLRenderTarget(sz, sz >> 1, { type: THREE.HalfFloatType }); }
    // mirrored camera
    const e = cam.matrixWorld.elements; const pos = V3(cam.position.x, -cam.position.y, cam.position.z), f = V3(-e[8], e[9], -e[10]), up = V3(-e[4], e[5], -e[6]); reflCam.position.copy(pos); reflCam.up.set(-up.x, up.y, -up.z); reflCam.lookAt(pos.clone().add(f)); reflCam.projectionMatrix.copy(cam.projectionMatrix); reflCam.updateMatrixWorld(); 
    waterMat.uniforms.uRM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(reflCam.projectionMatrix).multiply(reflCam.matrixWorldInverse);
    plane.setComponents(0, 1, 0, .05).applyMatrix4(reflCam.matrixWorldInverse); cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const p = reflCam.projectionMatrix; q4.x = (Math.sign(cp.x) + p.elements[8]) / p.elements[0]; q4.y = (Math.sign(cp.y) + p.elements[9]) / p.elements[5]; q4.z = -1; q4.w = (1 + p.elements[10]) / p.elements[14]; cp.multiplyScalar(2 / cp.dot(q4)); p.elements[2] = cp.x; p.elements[6] = cp.y; p.elements[10] = cp.z + 1; p.elements[14] = cp.w; reflCam.projectionMatrixInverse.copy(p).invert();
    const hide = [w, ...(G.noReflect || []), ...(G.nearVeg || [])]; const nr = G.impMat && G.impMat.uniforms.uNR.value, ox = nr && nr.x; if (nr) nr.x = -1; const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false); const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; const tm = renderer.toneMapping; renderer.toneMapping = 0; renderer.setRenderTarget(reflRT); renderer.clear(); renderer.render(scene, reflCam); renderer.setRenderTarget(null); renderer.toneMapping = tm; renderer.shadowMap.autoUpdate = sh; hide.forEach((o, i) => o.visible = vis[i]); if (nr) nr.x = ox;
    waterMat.uniforms.tRef.value = reflRT.texture; waterMat.uniforms.uRef.value = 1; };
}
