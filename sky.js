// Day cycle, sky dome, sun/moon light, image-based ambient
import { THREE, G, U, V3, clamp, lerp, smooth, FOGFN } from './core.js'; import { noise3 } from './weather.js';
const K = [ // sun elevation (sin) , zenith, horizon, sun colour, sun power, fog sun, ambient
  [-.35, [.006, .010, .024], [.014, .020, .038], [.45, .55, .85], .0, [.02, .026, .045], .3],
  [-.12, [.018, .035, .09], [.11, .085, .115], [.6, .4, .4], .0, [.3, .15, .11], .55],
  [.0, [.07, .13, .30], [.56, .33, .23], [1, .42, .16], .35, [1.25, .52, .2], .85],
  [.13, [.11, .22, .47], [.70, .53, .39], [1, .66, .36], 2.1, [1.3, .8, .42], 1],
  [.35, [.10, .25, .58], [.57, .65, .72], [1, .87, .68], 3.5, [1.05, .9, .68], 1],
  [.8, [.085, .23, .58], [.50, .64, .80], [1, .95, .86], 4.2, [.88, .88, .84], 1]];
const mixK = e => { let i = 0; while (i < K.length - 2 && e > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = clamp((e - a[0]) / (b[0] - a[0])); return a.map((v, k) => Array.isArray(v) ? v.map((x, j) => lerp(x, b[k][j], t)) : lerp(v, b[k], t)); };
const SKY = `
uniform vec3 uZen,uHor;uniform float uTime,uNight,uCloud,uClouds;uniform vec3 uSunCol,uMoon;
float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 skyCol(vec3 d,float full){float y=max(d.y,0.);float s=max(dot(d,uSunDir),0.);vec3 c=mix(uHor,uZen,1.-pow(1.-min(y*1.05,1.),3.2));
 c=mix(c,uFogSun,(.62*pow(s,5.)+.18*s)*exp(-y*4.5));c+=uFogSun*(.35*pow(s,90.)+.10*pow(s,14.));
 if(full>.5&&d.y>.01){vec2 p=d.xz/(d.y+.09);float w=uTime*.004;
  if(uClouds>.5){float q=fb(p*.55+w+vec2(3.,1.));float cu=fb(p*1.1+q*1.1+w*1.6);float dn=smoothstep(uCloud,uCloud+.32,cu);float lit=fb(p*1.1+q*1.1+w*1.6+uSunDir.xz*.13);float sh=clamp((cu-lit)*4.+.62,0.,1.);
   vec3 base=mix(uZen*1.1+uHor*.42,uHor*.35+uFogSun*.95,sh);base+=uFogSun*pow(s,7.)*.6*(1.-dn*.5);c=mix(c,base,dn*smoothstep(.015,.2,d.y)*.92);
   float ci=fb(vec2(p.x*.35,p.y*1.6)+w*.7+9.);c=mix(c,uHor*.5+uFogSun*.6,.28*smoothstep(.5,.85,ci)*smoothstep(.05,.3,d.y)*(1.-dn));}
  if(uNight>.02){vec2 g=d.xz/(d.y+.35)*150.;vec2 i=floor(g);float r=h2(i);float st=step(.9925,r)*smoothstep(.45,.0,length(fract(g)-.5))*(.4+.6*fract(r*91.));c+=st*uNight*smoothstep(.18,.42,uCloud)*vec3(.8,.9,1.)*1.2*smoothstep(.02,.25,d.y);
   float m=dot(d,uMoon);c+=uNight*smoothstep(.18,.42,uCloud)*(smoothstep(.99965,.99978,m)*vec3(1.6,1.6,1.45)+pow(max(m,0.),220.)*.16);}}
 return c;}`;
const VOL = `uniform sampler3D tN3;uniform float uFl;
float cd(vec3 p,float fine){float h=(p.y-950.)/1250.;if(h<0.||h>1.)return 0.;vec3 q=p+vec3(uTime*7.,0.,uTime*3.);float b=texture(tN3,q*vec3(.000135,.00022,.000135)).r*.68+texture(tN3,q*vec3(.00041,.0006,.00041)+.3).r*.32;float cv=mix(.70,.30,smoothstep(.62,.08,uCloud));float s=smoothstep(0.,.16,h)*smoothstep(1.,.45,h);float d=b*mix(.86,1.,s)-cv-(1.-s)*.20;if(d<=0.)return 0.;if(fine>.5)d-=(1.-texture(tN3,q*vec3(.0021,.0026,.0021)).r)*.11*(1.-d*2.);return clamp(d*5.5,0.,1.);}
vec4 clouds(vec3 d,vec3 cam,float j){float t0=(950.-cam.y)/d.y,t1=min((2200.-cam.y)/d.y,t0+9000.);if(t0>42000.)return vec4(0,0,0,1);const int N=26;float st=(t1-t0)/float(N),t=t0+st*j,T=1.;vec3 L=vec3(0);float mu=dot(d,uSunDir);float ph=.62*(1.-.55*.55)/pow(1.+.55*.55-2.*.55*mu,1.5)*.5+.38*.5+.55*pow(max(mu,0.),40.);vec3 sl=uFogSun*1.55+uSunCol*.13;vec3 am=uZen*1.05+uHor*.55+uFl*.8;
 for(int i=0;i<N;i++){vec3 p=cam+d*t;float n=cd(p,1.);if(n>.004){float ls=0.;for(int k=1;k<4;k++)ls+=cd(p+uSunDir*float(k*k)*62.,0.)*float(k);float be=exp(-ls*.62),pw=1.-exp(-n*5.);float hh=clamp((p.y-950.)/1250.,0.,1.);vec3 c=sl*ph*(be*.85+.15*exp(-ls*.16))*mix(1.,pw,.5)*1.25+am*(.38+.62*hh);float a=1.-exp(-n*st*.0062);L+=T*a*c;T*=1.-a;if(T<.02)break;}t+=st;}
 float f=exp(-t0*.000055);return vec4(mix(mix(uHor,uFogSun,.25*pow(max(mu,0.),4.))*(1.-T),L,f),T);}`;
export function initSky(scene, renderer) {
  const u = { ...U, uZen: { value: V3() }, uHor: { value: V3() }, uNight: { value: 0 }, uCloud: { value: .47 }, uClouds: { value: 1 }, uMoon: { value: V3(-.4, .6, -.5).normalize() } };
  G.skyU = u; G.SKY = SKY;
  const mk = full => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: u, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*1000.,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;${FOGFN}${SKY}void main(){vec3 d=normalize(vD);vec3 c=skyCol(d,${full}.);${full ? 'float s=dot(d,uSunDir);c+=uSunCol*smoothstep(.99985,.99994,s)*14.*smoothstep(-.02,.02,d.y);' : 'if(d.y<0.)c=mix(uHor,vec3(.082,.080,.052)*(uZen.b*2.+uSunCol*.22),smoothstep(0.,-.12,d.y));c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.5);'}gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), mk(1)); dome.frustumCulled = false; dome.renderOrder = 5; scene.add(dome); G.dome = dome;
  const vu = { ...u, tN3: { value: null }, uFl: { value: 0 } }; let vm = null; const flat = dome.material; G.skyMode = () => { if (G.q.film) { if (!vm) { vu.tN3.value = noise3(); vm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: vu, vertexShader: flat.vertexShader, fragmentShader: `precision highp sampler3D;varying vec3 vD;${FOGFN}${SKY.replace('if(uClouds>.5)', 'if(uClouds>1.5)')}${VOL}void main(){vec3 d=normalize(vD);vec3 c=skyCol(d,1.);float s=dot(d,uSunDir);c+=uSunCol*smoothstep(.99985,.99994,s)*14.*smoothstep(-.02,.02,d.y);if(d.y>.022){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec4 q=clouds(d,vec3(cameraPosition.x,max(cameraPosition.y,0.),cameraPosition.z),j);float k=smoothstep(.022,.10,d.y);c=mix(c,c*q.a+q.rgb,k);}gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }); } dome.material = vm; } else dome.material = flat; }; G.skyMode();
  const es = new THREE.Scene(); const ed = new THREE.Mesh(dome.geometry, mk(0)); ed.frustumCulled = false; es.add(ed);
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; scene.add(sun, sun.target); G.sun = sun; setShadow();
  const pm = new THREE.PMREMGenerator(renderer); let rt = null, last = -99; scene.fog = new THREE.FogExp2(0xffffff, .0011);
  const P = { ground: V3() };
  G.updateSky = (dt, focus, force) => {
    if (!G.paused) G.time += dt / 90; if (G.time >= 24) { G.time -= 24; G.day++; }
    const a = (G.time - 6.2) / 12.9 * Math.PI, el = Math.sin(a) * .86, sd = U.uSunDir.value; sd.set(Math.cos(a), Math.sin(a) * .86, .38).normalize(); const e = G.time > 5 && G.time < 20.6 ? sd.y : Math.min(sd.y, -.12 - Math.abs(Math.sin(a)) * .3);
    const k = mixK(e), [, z, h, sc, sp, fs, am] = k; u.uZen.value.set(...z); u.uHor.value.set(...h); U.uFogCol.value.set(...h).multiplyScalar(.92); U.uFogSun.value.set(...fs); const W = G.wx || { gl: 0, fog: 0, flash: 0 }, gm = W.gl, gz = (v, k) => { const l = v[0] * .3 + v[1] * .5 + v[2] * .2; return v.map(x => lerp(x, l * k, gm * .9)); }; { const q = u.uZen.value; q.set(...gz(z, .86)); u.uHor.value.set(...gz(h, .66)); if (W.flash) { q.addScalar(W.flash * .35); u.uHor.value.addScalar(W.flash * .4); } const hh = u.uHor.value; U.uFogCol.value.copy(hh).multiplyScalar(.92); U.uFogSun.value.set(...fs).lerp(hh, gm * .93); vu.uFl.value = W.flash; } const night = smooth(.02, -.16, e); u.uNight.value = night; G.night = night; G.elev = e; G.exposure = 1 + .42 * smooth(.30, -.02, e) + .55 * night; u.uMoon.value.set(-.45, .62, -.4).normalize();
    const moon = e < -.03; sun.color.setRGB(...(moon ? [.55, .68, 1] : sc)); const sk = 1 - .9 * smooth(.1, .85, gm); sun.intensity = (moon ? .85 * night : sp) * sk; U.uSunCol.value.set(...sc).multiplyScalar(moon ? 0 : sp * sk); U.uSkyAmb.value.set(...z).lerp(V3(...h), .5);
    const L = moon ? u.uMoon.value : sd; const R = G.q.shR, tx = 2 * R / G.q.shadow; const f = P.ground.copy(focus); // texel snapped so shadows do not crawl
    sun.position.copy(L).multiplyScalar(180); sun.target.position.set(0, 0, 0); const right = V3(0, 1, 0).cross(L).normalize(), up = L.clone().cross(right); const px = f.dot(right), py = f.dot(up); f.addScaledVector(right, Math.round(px / tx) * tx - px).addScaledVector(up, Math.round(py / tx) * tx - py); sun.position.add(f); sun.target.position.copy(f);
    scene.fog.density = lerp(.00095, .0024, Math.max(smooth(7.6, 5.6, G.time) * smooth(4.5, 5.6, G.time), smooth(18, 21, G.time) * .35)) * (1 + (W.fog || 0));
    if (force || G.t - last > (Math.abs((G._gl ?? 9) - gm) > .06 ? 1.2 : 9)) { last = G.t; G._gl = gm; const o = rt; rt = pm.fromScene(es, 0, .1, 100); scene.environment = rt.texture; if (o) o.dispose(); scene.environmentIntensity = lerp(.95, 1.2, night) * am * (1 + .35 * gm); }
  };
}
export function setShadow() { const s = G.sun; if (!s) return; s.shadow.mapSize.set(G.q.shadow, G.q.shadow); const R = G.q.shR, c = s.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.near = 20; c.far = 420; c.updateProjectionMatrix(); s.shadow.bias = -.0004; s.shadow.normalBias = .05 * R / 60; if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } }
