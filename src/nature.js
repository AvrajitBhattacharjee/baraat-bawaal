// Living scenery: leafy trees, palms, mustard, grass and the sea. All leaves share one picture, drawn here once.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { grainTexture } from './look.js';

/** One clock for everything the wind moves. */
export const wind = { value: 0 };
const C = 512, CELL = { leaf: [0, 0], palm: [1, 0], mustard: [0, 1], grass: [1, 1] };
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

/** A leaf with a pale midrib, drawn from its stalk outwards. */
function blade(g, x, y, a, len, w, h, s, l) {
  g.save(); g.translate(x, y); g.rotate(a);
  const f = g.createLinearGradient(0, -w, 0, w); f.addColorStop(0, hsl(h, s, l + 9)); f.addColorStop(0.5, hsl(h, s, l)); f.addColorStop(1, hsl(h, s, l - 7)); g.fillStyle = f;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.35, -w, len, 0); g.quadraticCurveTo(len * 0.35, w, 0, 0); g.fill();
  g.strokeStyle = hsl(h - 8, s * 0.8, l + 17, 0.75); g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.92, 0); g.stroke(); g.restore();
}

let atlas;
function leafTexture() {
  if (atlas) return atlas;
  const c = document.createElement('canvas'); c.width = c.height = C * 2; const g = c.getContext('2d', { willReadFrequently: true });
  let seed = 21; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cell = (k, fn) => { g.save(); g.translate(CELL[k][0] * C, CELL[k][1] * C); g.beginPath(); g.rect(6, 6, C - 12, C - 12); g.clip(); fn(); g.restore(); };
  cell('leaf', () => { // a bough seen from any side: back leaves dark, front leaves bright
    g.lineCap = 'round'; for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.28 + R() * 0.4; g.strokeStyle = '#4b3a25'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(256, 256); g.quadraticCurveTo(256 + Math.cos(a + 0.4) * 90, 256 + Math.sin(a + 0.4) * 90, 256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); g.stroke(); }
    for (let i = 0; i < 330; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 205 * (0.82 + 0.18 * Math.sin(a * 5)), t = i / 330; blade(g, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d, a + (R() - 0.5) * 2.2, 30 + R() * 22, 7 + R() * 5, 82 + R() * 26, 38 + R() * 16, 17 + t * 17 + R() * 7); }
  });
  cell('palm', () => { // one frond, stalk on the left, tip on the right
    for (let side = -1; side <= 1; side += 2) for (let i = 0; i < 62; i++) { const t = i / 62, x = 18 + t * 468, len = (70 + 168 * Math.sin(Math.min(1, t * 1.25 + 0.14) * 2.6)) * (0.9 + R() * 0.2); blade(g, x, 256, side * (1.22 - t * 0.72 + (R() - 0.5) * 0.12), len, 6.5, 80 + R() * 18 - t * 8, 40 + R() * 14, 19 + R() * 13 + (side < 0 ? 5 : 0)); }
    g.strokeStyle = '#93953f'; g.lineWidth = 7; g.beginPath(); g.moveTo(8, 256); g.lineTo(490, 256); g.stroke();
  });
  cell('mustard', () => {
    for (let i = 0; i < 26; i++) { const x = 26 + R() * 460, top = 60 + R() * 150, b = (R() - 0.5) * 60; g.strokeStyle = hsl(86, 36, 30 + R() * 12); g.lineWidth = 4; g.beginPath(); g.moveTo(x, 510); g.quadraticCurveTo(x, 300, x + b, top); g.stroke();
      for (let k = 0; k < 7; k++) blade(g, x + b * 0.2, 500 - k * 32, R() < 0.5 ? -0.5 - R() * 0.5 : -2.1 - R() * 0.5, 52 + R() * 40, 13, 90 + R() * 16, 38, 22 + k * 2 + R() * 7);
      for (let k = 0; k < 40; k++) { const a = R() * 6.28, d = R() * 40; g.fillStyle = hsl(48 + R() * 8, 96, 46 + R() * 16); g.beginPath(); g.arc(x + b + Math.cos(a) * d * 0.9, top + Math.sin(a) * d * 1.1 + 8, 5 + R() * 5, 0, 7); g.fill(); } }
  });
  cell('grass', () => { for (let i = 0; i < 210; i++) { const x = 20 + R() * 472, h = 130 + R() * 300, l = (R() - 0.5) * 150; g.fillStyle = hsl(64 + R() * 34, 34 + R() * 18, 24 + R() * 20); g.beginPath(); g.moveTo(x - 5, 512); g.quadraticCurveTo(x, 512 - h * 0.6, x + l, 512 - h); g.quadraticCurveTo(x + 5, 512 - h * 0.5, x + 6, 512); g.fill(); } });
  const im = g.getImageData(0, 0, C * 2, C * 2), d = im.data; // see-through pixels take the average leaf colour, so edges get no dark line from afar
  for (const [cx, cy] of Object.values(CELL)) {
    let r = 0, e = 0, b = 0, n = 1; const each = (fn) => { for (let y = cy * C; y < cy * C + C; y++) for (let x = cx * C; x < cx * C + C; x++) fn((y * C * 2 + x) * 4); };
    each((i) => { if (d[i + 3] > 200) { r += d[i]; e += d[i + 1]; b += d[i + 2]; n++; } }); each((i) => { if (d[i + 3] < 90) { d[i] = r / n; d[i + 1] = e / n; d[i + 2] = b / n; } });
  }
  atlas = new THREE.DataTexture(new Uint8Array(d.buffer), C * 2, C * 2); atlas.colorSpace = THREE.SRGBColorSpace; atlas.magFilter = THREE.LinearFilter; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.generateMipmaps = true; atlas.anisotropy = 4; atlas.needsUpdate = true;
  return atlas;
}

let leafMaterial;
export function leafMat() {
  if (leafMaterial) return leafMaterial;
  const m = new THREE.MeshLambertMaterial({ map: leafTexture(), alphaTest: 0.42, vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.wT = wind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway; uniform float wT;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float wA = wT * 1.5 + position.x * .3 + position.z * .23; transformed += vec3(sin(wA) + .4 * sin(wA * 2.7), .25 * sin(wA * 1.9), cos(wA * .8)) * sway;`);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.a *= 1. + .3 * max(0., log2(max(length(dFdx(vMapUv)), length(dFdy(vMapUv))) * 1024.));`) // leaves do not thin out far away
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;') // both sides of a leaf card are lit like the crown
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * .035;');
  };
  m.customProgramCacheKey = () => 'leaf'; m.userData.keep = true; return (leafMaterial = m);
}

const M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), E = new THREE.Euler(), P = new THREE.Vector3(), Q = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), K = new THREE.Color();
/** Collects leaf cards the way Kit collects boxes. */
export class Leaves {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.sway = []; this.idx = []; this.base = new THREE.Matrix4(); }
  origin(x, y, z, ry = 0) { this.base.makeRotationFromEuler(E.set(0, ry, 0, 'YXZ')).setPosition(x, y, z); return this; }
  point(x, y, z, n, c, u, v, cell, sway) {
    P.set(x, y, z).applyMatrix4(this.base); this.pos.push(P.x, P.y, P.z); Q.copy(n).applyMatrix3(N3.setFromMatrix4(this.base)).normalize(); this.nor.push(Q.x, Q.y, Q.z);
    this.col.push(c.r, c.g, c.b); this.uv.push((CELL[cell][0] + 0.014 + u * 0.972) / 2, (CELL[cell][1] + 0.986 - v * 0.972) / 2); this.sway.push(sway); return this.pos.length / 3 - 1;
  }
  quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  /** A card standing on the ground: mustard, grass. */
  stand(x, y, z, w, h, turn, color, cell, sway = 0.07) {
    const c = Math.cos(turn) * w / 2, s = Math.sin(turn) * w / 2, n = A.set(0, 1, 0.25); K.set(color);
    this.quad(this.point(x - c, y, z - s, n, K, 0, 0, cell, 0), this.point(x + c, y, z + s, n, K, 1, 0, cell, 0), this.point(x + c, y + h, z + s, n, K, 1, 1, cell, sway), this.point(x - c, y + h, z - s, n, K, 0, 1, cell, sway));
  }
  get empty() { return !this.idx.length; }
  geometry() {
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['uv', this.uv, 2], ['sway', this.sway, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx); return g;
  }
  mesh() { return new THREE.Mesh(this.geometry(), leafMat()); }
}

const BARK = ['#6b5442', '#5d4a3a', '#7a6450'];
/** kind: 'mango' wide and round, 'neem' loose and taller, 'ashoka' a tall spire. size 1 is about 6 metres. */
export function tree(wood, leaf, rnd, x, z, size = 1, kind = 'mango', y = 0) {
  const k = { mango: { h: 2.3, r: 2.3, up: 0.78, n: 9, c: 9, hue: [0.99, 1, 0.9] }, neem: { h: 2.9, r: 2.0, up: 1.05, n: 9, c: 7, hue: [1.1, 1.08, 0.86] }, ashoka: { h: 1.1, r: 0.95, up: 3.1, n: 9, c: 7, hue: [0.82, 0.95, 0.82] } }[kind];
  const bark = BARK[Math.floor(rnd() * 3)], h = k.h * size, r = k.r * size, bx = (rnd() - 0.5) * 0.5 * size, bz = (rnd() - 0.5) * 0.4 * size, cx = x + bx, cy = y + h + r * k.up * 0.72, cz = z + bz;
  wood.limb([x, y - 0.3, z], [x + bx * 0.25, y + h * 0.45, z + bz * 0.3], 0.27 * size, bark, 0.18 * size); wood.limb([x + bx * 0.25, y + h * 0.45, z + bz * 0.3], [cx, y + h, cz], 0.18 * size, bark, 0.14 * size); wood.limb([cx, y + h, cz], [cx, cy + r * k.up * 0.35, cz], 0.14 * size, bark, 0.05 * size); wood.ball(0.18 * size, x + bx * 0.25, y + h * 0.45, z + bz * 0.3, bark); wood.ball(0.142 * size, cx, y + h, cz, bark); // smooth joints
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28 + rnd(); wood.limb([x + bx * 0.4, y - 0.2, z + bz * 0.4], [x + Math.cos(a) * 0.5 * size, y - 0.15, z + Math.sin(a) * 0.5 * size], 0.14 * size, bark, 0.04 * size); } // roots
  const tone = 0.86 + rnd() * 0.3;
  for (let i = 0; i < k.n; i++) {
    const a = i * 2.4 + rnd() * 0.5, e = k.n > 1 ? 1 - (i / (k.n - 1)) * 1.65 : 0, ring = Math.sqrt(Math.max(0, 1 - e * e)) * (0.62 + rnd() * 0.2), px = cx + Math.cos(a) * ring * r, py = cy + e * r * k.up * 0.7, pz = cz + Math.sin(a) * ring * r, cr = r * (kind === 'ashoka' ? 0.72 : 0.56);
    if (kind !== 'ashoka') wood.limb([cx, y + h * (0.9 + rnd() * 0.15), cz], [px, py - cr * 0.3, pz], 0.085 * size, bark, 0.025 * size);
    for (let j = 0; j < k.c; j++) {
      const u = rnd() * 6.28, w = rnd() * 2 - 1, q = Math.sqrt(1 - w * w), d = cr * (0.35 + rnd() * 0.5), X = px + Math.cos(u) * q * d, Y = py + w * d * 0.85, Z = pz + Math.sin(u) * q * d, s = cr * (0.72 + rnd() * 0.3);
      const out = Q.set((X - cx) / r, (Y - cy) / (r * k.up), (Z - cz) / r), depth = Math.min(1, out.length()), n = new THREE.Vector3(out.x, out.y * 0.9 + 0.35, out.z), lit = tone * (0.42 + 0.5 * depth + 0.28 * Math.max(-0.5, out.y)) * (0.9 + rnd() * 0.2);
      const c = new THREE.Color(k.hue[0] * lit, k.hue[1] * lit, k.hue[2] * lit); E.set(rnd() * 3, rnd() * 6.28, rnd() * 6.28); const a1 = new THREE.Vector3(s, 0, 0).applyEuler(E), b1 = new THREE.Vector3(0, s, 0).applyEuler(E);
      const v = (m, o, uu, vv) => leaf.point(X + a1.x * m + b1.x * o, Y + a1.y * m + b1.y * o, Z + a1.z * m + b1.z * o, n, c, uu, vv, 'leaf', 0.035 + 0.05 * depth);
      leaf.quad(v(-1, -1, 0, 0), v(1, -1, 1, 0), v(1, 1, 1, 1), v(-1, 1, 0, 1));
    }
  }
}

/** A coconut palm with a ringed, leaning trunk. */
export function palm(wood, leaf, rnd, x, z, h = 7, y = 0) {
  const a = rnd() * 6.28, lean = 0.5 + rnd() * 0.9, at = (t) => [x + Math.cos(a) * lean * t * t, y + h * t, z + Math.sin(a) * lean * t * t], n = 9;
  for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), r = 0.2 - (i / n) * 0.08 + (i ? 0 : 0.07); wood.limb(p, q, r, i % 2 ? '#86705a' : '#75614d', r * 0.84); }
  const [tx, ty, tz] = at(1); for (let i = 0; i < 5; i++) wood.ball(0.15, tx + Math.cos(i * 1.3) * 0.22, ty - 0.18, tz + Math.sin(i * 1.3) * 0.22, ['#6f7d2e', '#8a6a35'][i % 2], 1, 1.15, 1, true);
  for (let i = 0; i < 17; i++) {
    const t = i * 2.4 + rnd() * 0.3, old = i / 17, len = 2.9 + rnd() * 0.7, up = 1.05 - old * 1.35, c = Math.cos(t), s = Math.sin(t), S = 5, wide = 0.78, lit = 1.12 - old * 0.42; K.setRGB(lit * (1 + old * 0.16), lit, lit * 0.86); const col = K.clone(); let L;
    for (let j = 0; j <= S; j++) {
      const f = j / S, ang = up - f * 1.55, d = len * (f * 0.97 - 0.1 * f * f * (old + 0.2)), yy = ty + Math.sin(up) * d - f * f * (1.1 + old * 1.1), nn = new THREE.Vector3(-Math.sin(ang) * c * 0.6, 1, -Math.sin(ang) * s * 0.6), dx = tx + c * d * Math.cos(up * 0.7), dz = tz + s * d * Math.cos(up * 0.7), sw = f * f * 0.13;
      const m = leaf.point(dx, yy, dz, nn, col, f, 0.5, 'palm', sw), l = leaf.point(dx - s * wide, yy - 0.34, dz + c * wide, nn, col, f, 0, 'palm', sw), r = leaf.point(dx + s * wide, yy - 0.34, dz - c * wide, nn, col, f, 1, 'palm', sw);
      if (L) { leaf.quad(L[1], L[0], m, l); leaf.quad(L[0], L[2], r, m); } L = [m, l, r];
    }
  }
}

/** The sea. It reflects the same sky, sun or moon. Give it a strip whose uv.x runs from the open sea (0) to the shore (1). */
export function seaMat(dome, { near = 90, far = 700, width = 880, deep = '#06202e', shore = '#1c5a5e', city = 0 } = {}) {
  const s = dome.userData.u;
  return new THREE.ShaderMaterial({
    uniforms: { a: s.a, b: s.b, c: s.c, f: s.f, orb: s.orb, orbC: s.orbC, t: wind, gMap: { value: grainTexture() }, deep: { value: new THREE.Color(deep) }, shore: { value: new THREE.Color(shore) }, k: { value: new THREE.Vector4(near, far, width, city) } },
    vertexShader: 'varying vec3 w; varying float e; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; e=uv.x; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; varying float e; uniform vec3 a,b,c,f,orb,orbC,deep,shore; uniform vec4 k; uniform float t; uniform sampler2D gMap;
      float H(vec2 p){ return texture2D(gMap,p*.021+vec2(t*.006,t*.003)).r*1.5+texture2D(gMap,p*.06+vec2(-t*.011,t*.008)).r*.62+texture2D(gMap,p*.19+vec2(t*.021,-t*.017)).r*.2; }
      vec3 sky(vec3 n){ float y=n.y; vec3 q=mix(c,b,smoothstep(.02,.24,y)); q=mix(q,a,smoothstep(.18,.62,y)); return mix(f,q,smoothstep(-.02,.1,y)); }
      void main(){ vec3 V=cameraPosition-w; float d=length(V); V/=d; vec2 p=w.xz; float h=H(p), s=3.4/(1.+d*.016);
        vec3 N=normalize(vec3(h-H(p+vec2(.5,0.)),.34/s*.5,h-H(p+vec2(0.,.5)))); float F=.03+.9*pow(1.-max(dot(N,V),0.),4.5);
        vec3 R=reflect(-V,N); R.y=abs(R.y); float off=(1.-e)*k.z, o=max(dot(R,normalize(orb)),0.);
        vec3 q=mix(mix(deep,shore,exp(-off*.045)),sky(R),F); q+=mix(c,shore,.6)*max(0.,h-1.28)*.22;
        q+=orbC*(pow(o,420.)*2.6+pow(o,38.)*.2)*(.35+F);
        if(k.w>0.){ float az=atan(R.x,-R.z); float l=smoothstep(.55,.72,texture2D(gMap,vec2(az*2.3,.37)).r)*smoothstep(.16,.0,R.y); q+=vec3(1.,.62,.3)*l*k.w*F; }
        float n=texture2D(gMap,p*.12+t*.01).r, m=sin(off*1.1+t*.9+n*5.); float foam=smoothstep(7.,0.,off)*smoothstep(.25,.95,m*.5+n)+smoothstep(1.3,0.,off)*.7*smoothstep(.3,.6,n); foam+=smoothstep(1.62,1.78,h)*.35/(1.+d*.02);
        q=mix(q,mix(f,vec3(1.),.45)*(.4+.6*length(orbC)/1.7),clamp(foam,0.,.85)*.75);
        gl_FragColor=vec4(mix(q,f,smoothstep(k.x,k.y,d)*.85),1.);
      #include <colorspace_fragment>
      }`,
  });
}
