// Small modelling kit: glue many coloured primitives into one mesh, so a whole street is a few draw calls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rough, rim } from './look.js';

const cache = new Map();
const geo = (key, make) => {
  if (!cache.has(key)) { const g = make(); cache.set(key, g.index ? g.toNonIndexed() : g); }
  return cache.get(key);
};
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), k = new THREE.Vector3();
const v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();

export class Kit {
  /** near: scenery you can walk right up to. low = scenery: small round things use very few triangles, since a street has thousands of bulbs. */
  constructor(low = false, near = false) { this.low = low; this.near = near; this.pos = []; this.nor = []; this.col = []; this.uv = []; this.base = new THREE.Matrix4(); this.hasUv = false; }
  /** Everything added after this is placed relative to the given spot. */
  origin(x, y, z, ry = 0, rx = 0) { this.base.makeRotationFromEuler(e.set(rx, ry, 0, 'YXZ')).setPosition(x, y, z); return this; }
  push(g, matrix, color, uvFn, shade = 0) { // shade: how much darker the foot of a tall thing is
    m.multiplyMatrices(this.base, matrix); nm.getNormalMatrix(m); c.set(color);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i);
      const n0 = v.x, n1 = v.y, n2 = v.z;
      v.applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z);
      { const f = shade ? 1 - shade * (0.5 - P.getY(i)) : 1; this.col.push(c.r * f, c.g * f, c.b * f); }
      if (uvFn) { this.hasUv = true; const t = uvFn(U.getX(i), U.getY(i), n0, n1, n2); this.uv.push(t[0], t[1]); } else this.uv.push(0, 0);
    }
    return this;
  }
  mat(x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    return new THREE.Matrix4().compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), k.set(sx, sy, sz));
  }
  box(w, h, l, x, y, z, color, rx, ry, rz, uvFn) { return this.push(geo('box', () => new THREE.BoxGeometry(1, 1, 1)), this.mat(x, y, z, w, h, l, rx, ry, rz), color, uvFn, this.low && h > 1.2 ? 0.38 : 0); }
  round(w, h, l, r, x, y, z, color, rx, ry, rz) { return this.push(geo(`r${w},${h},${l},${r}`, () => new RoundedBoxGeometry(w, h, l, 2, r)), this.mat(x, y, z, 1, 1, 1, rx, ry, rz), color); }
  ball(r, x, y, z, color, sx = 1, sy = 1, sz = 1, fine = false) {
    if (this.low && !fine) { const n = this.near ? (r < 0.09 ? 3 : r < 0.3 ? 4 : 5) : r < 0.2 ? 0 : r < 0.7 ? 1 : 2; return this.push(geo('low' + n, () => (n > 2 ? new THREE.SphereGeometry(1, [5, 8, 12][n - 3], [4, 6, 9][n - 3]) : n ? new THREE.SphereGeometry(1, 5 + n * 2, 3 + n) : new THREE.OctahedronGeometry(1, 0))), this.mat(x, y, z, r * sx, r * sy, r * sz), color); }
    return this.push(geo(fine ? 'ballF' : 'ball', () => new THREE.SphereGeometry(1, fine ? 20 : 10, fine ? 14 : 7)), this.mat(x, y, z, r * sx, r * sy, r * sz), color); }
  dome(r, x, y, z, color, sy = 1) { return this.push(geo('dome', () => new THREE.SphereGeometry(1, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2)), this.mat(x, y, z, r, r * sy, r), color); }
  cyl(rt, rb, h, x, y, z, color, rx, ry, rz, seg = 10) { return this.push(geo(`c${(rt / rb).toFixed(3)},${seg}`, () => new THREE.CylinderGeometry(rt / rb, 1, 1, seg)), this.mat(x, y, z, rb, h, rb, rx, ry, rz), color); }
  cone(r, h, x, y, z, color, rx, ry, rz, seg = 8) { return this.push(geo('cone' + seg, () => new THREE.ConeGeometry(1, 1, seg)), this.mat(x, y, z, r, h, r, rx, ry, rz), color); }
  ring(r, tube, x, y, z, color, rx, ry, rz, arc = Math.PI * 2, seg = 18) { return this.push(geo(`t${r},${tube},${arc},${seg}`, () => new THREE.TorusGeometry(r, tube, 6, seg, arc)), this.mat(x, y, z, 1, 1, 1, rx, ry, rz), color); }
  /** A round limb from point a to point b. */
  limb(a, b, r, color, r2 = r) {
    d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const h = d.length(); q.setFromUnitVectors(up, d.normalize());
    const mt = new THREE.Matrix4().compose(p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, k.set(r, h, r));
    const seg = this.near ? 9 : this.low ? 5 : 8;
    this.push(geo(`c${(r2 / r).toFixed(3)},${seg}`, () => new THREE.CylinderGeometry(r2 / r, 1, 1, seg)), mt, color);
    if (this.low) return this;
    this.ball(r2, b[0], b[1], b[2], color); return this.ball(r, a[0], a[1], a[2], color);
  }
  get empty() { return !this.pos.length; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.hasUv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
  mesh(material) { return new THREE.Mesh(this.geometry(), material); }
}

export const MAT = {
  toon: rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0 })), // riders, vehicles, items
  flat: rough(new THREE.MeshLambertMaterial({ vertexColors: true })),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(1.9, 1.9, 1.9) }), // above 1 so only lights bloom
};
