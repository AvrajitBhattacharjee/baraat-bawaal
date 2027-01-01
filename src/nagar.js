// Bawaal Nagar: the wedding neighbourhood you walk through in story mode. East is +x, south is +z, metres everywhere.
import * as THREE from 'three';
import { Kit, MAT } from './kit.js';
import { rough, makeSky, makeSun, skyLight, solid } from './look.js';
import { Leaves, tree, palm, leafMat, wind } from './nature.js';
import { frontTextures, signTexture, signUv, SLOT, dotTexture } from './paint.js';
import { trafficMesh } from './models.js';

const LIGHTS = ['#ffd23e', '#ff3d8f', '#3dffc0', '#59c7ff', '#ff8a1f'], MARI = ['#ff8a00', '#ffb300', '#ff5a1f'];
export const W = 120, D = 100, PX = 2048 / W; // the painted ground, also used as the map
export const SPOT = {
  halwai: [-31, -10.4], kitchen: [-27.2, -8.2], gupta: [11, 17.6], tapri: [11, 20.4], bua: [6, -14], simmi: [16.5, -2.5], current: [-9, -21], pandit: [-22.4, 11.6], dulha: [-3, -19], phupha: [-11, -12], bunty: [27.5, 8.4], pinku: [21, -7],
  stage: [28.4, -11], vip: [21.4, -18], tree: [-25, 13], truck: [30, 13], hay: [-41, 5], fuse: [[-14.5, -25.6], [21.5, 21.6], [-42, -7]],
};
/** Morning, noon, evening, night. */
const TIME = {
  subah: { sky: ['#4f86c0', '#b9cfdb', '#ffd3a6'], fog: '#e3c7a8', orb: [0.9, 0.24, -0.5], orbC: '#ffe2b0', cloud: 0.7, hemi: ['#dfe9f5', '#7d6c54', 1.15], sun: ['#ffdcae', 4.0, [0.8, 0.62, -0.3]], lamp: 0, front: 0.05 },
  dopahar: { sky: ['#2f74c4', '#86b4dc', '#dbe6ea'], fog: '#cfdde0', orb: [0.3, 0.8, -0.3], orbC: '#fff6de', cloud: 0.62, hemi: ['#e3eefb', '#85765c', 1.3], sun: ['#fff1da', 4.2, [0.4, 0.95, 0.32]], lamp: 0, front: 0.03 },
  shaam: { sky: ['#2c427c', '#9a7792', '#ffb273'], fog: '#c68f73', orb: [-1, 0.16, -0.25], orbC: '#ffbd70', cloud: 0.82, hemi: ['#ffe0cf', '#65525a', 1.2], sun: ['#ffb474', 3.9, [-0.85, 0.52, -0.1]], lamp: 0.55, front: 0.55, stars: 0.2 },
  raat: { sky: ['#02040c', '#081430', '#1a3352'], fog: '#101d2e', orb: [-0.45, 0.5, -1], orbC: '#dfe6f5', cloud: 0.32, hemi: ['#a8bfe8', '#3a3238', 1.15], sun: ['#bcd0f7', 1.7, [-0.5, 0.85, 0.35]], lamp: 1, front: 0.95, stars: 1, moon: 1, lit: 0.5 },
  andhera: { sky: ['#02030a', '#060f22', '#0c1a2c'], fog: '#090f19', orb: [-0.45, 0.5, -1], orbC: '#cfd9ef', cloud: 0.4, hemi: ['#8fa8d6', '#20222c', 0.55], sun: ['#a9c0ee', 1.0, [-0.5, 0.85, 0.35]], lamp: -1, front: 0, stars: 1, moon: 1, lit: 0 },
};

/** Cuts one big mesh into ground tiles, so whatever is behind the camera (or outside the shadows) is never drawn. */
function tiles(mesh, size = 20) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, p = g.attributes.position, cells = new Map();
  for (let i = 0; i < p.count; i += 3) { const k = `${Math.floor((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 / size)},${Math.floor((p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 / size)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i, i + 1, i + 2); }
  const out = [...cells.values()].map((list) => { const n = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) { const w = a.itemSize, to = new a.array.constructor(list.length * w); list.forEach((i, j) => { for (let c = 0; c < w; c++) to[j * w + c] = a.array[i * w + c]; }); n.setAttribute(name, new THREE.BufferAttribute(to, w, a.normalized)); } return new THREE.Mesh(n, mesh.material); }); mesh.geometry.dispose(); return out;
}

export class Nagar {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.boxes = []; this.rounds = []; let seed = 77; this.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const [map, glow] = frontTextures(); this.front = rough(new THREE.MeshLambertMaterial({ map, emissiveMap: glow, emissive: '#ffffff', vertexColors: true }));
    this.signs = new THREE.MeshLambertMaterial({ map: signTexture(), emissiveMap: signTexture(), emissive: '#ffffff', vertexColors: true }); this.bulb = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    this.poolMat = new THREE.MeshBasicMaterial({ map: dotTexture(true), color: '#ffb668', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.fire = MAT.glow; this.hemi = new THREE.HemisphereLight('#fff', '#888', 1); this.sun = makeSun('#fff', 2, [0.5, 0.8, 0.3], 30, 0.94); this.dome = makeSky(); scene.fog = new THREE.Fog('#fff', 45, 240); scene.add(this.hemi, this.sun, this.sun.target, this.dome);
    this.torch = new THREE.SpotLight('#fff3d6', 0, 26, 0.5, 0.6, 1.2); scene.add(this.torch, this.torch.target);
    Object.assign(this, { K: new Kit(true, true), G: new Kit(true, true), B: new Kit(true, true), S: new Kit(true), F: new Kit(true), P: new Kit(true), L: new Leaves() });
    this.ground(); this.build();
    for (const [k, m] of [[this.K, MAT.flat], [this.G, this.fire], [this.B, this.bulb], [this.S, this.signs], [this.F, this.front], [this.P, this.poolMat], [this.L]]) { const o = k.mesh(m); if (m === this.poolMat) o.renderOrder = 1; for (const q of k === this.K ? tiles(o) : [o]) scene.add(solid(q)); }
    this.time('subah');
  }
  at(x, z, ry = 0, y = 0) { for (const k of [this.K, this.G, this.B, this.S, this.F, this.L]) k.origin(x, y, z, ry); }
  /** Something you cannot walk through. h: how tall, so the camera knows too. */
  wall(x0, z0, x1, z1, h = 4) { this.boxes.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), h]); }
  post(x, z, r = 0.4, h = 2) { this.rounds.push([x, z, r, h]); }
  pool(x, z, R) { const k = this.P, y = 0.035 + this.groundY(x, z); for (const [i, j] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { k.pos.push(x + (i - 0.5) * 2 * R, y, z + (j - 0.5) * 2 * R); k.nor.push(0, 1, 0); k.col.push(1, 1, 1); k.uv.push(i, j); } k.hasUv = true; }

  // ---------- the ground, painted from above ----------
  ground() {
    const c = document.createElement('canvas'), g = c.getContext('2d'), R = this.rnd; c.width = W * PX; c.height = Math.round(D * PX); this.map = c; g.scale(PX, PX); g.translate(W / 2, D / 2);
    g.fillStyle = '#a58a68'; g.fillRect(-W / 2, -D / 2, W, D);
    const blot = (x, z, r, col) => { const q = g.createRadialGradient(x, z, r * 0.1, x, z, r); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(x - r, z - r, r * 2, r * 2); };
    for (let i = 0; i < 260; i++) blot(-60 + R() * 120, -50 + R() * 100, 2 + R() * 6, R() < 0.5 ? 'rgba(126,100,72,.35)' : 'rgba(196,170,132,.32)');
    for (let i = 0; i < 330; i++) { const x = -60 + R() * 120, z = -50 + R() * 100; if (Math.abs(x) > 42 || z < -27 || (x < -14 && z > 4) || (z > 20 && z < 25) || R() < 0.1) blot(x, z, 2 + R() * 4, 'rgba(98,118,56,.5)'); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(70,54,40,.2)' : 'rgba(232,214,182,.22)'; g.fillRect(-60 + R() * 120, -50 + R() * 100, 0.06 + R() * 0.12, 0.06 + R() * 0.12); }
    // trodden paths
    g.lineCap = 'round'; for (const [w, a] of [[3.6, 0.16], [2.4, 0.2], [1.2, 0.2]]) { g.lineWidth = w; g.strokeStyle = `rgba(214,190,150,${a})`; for (const p of [[0, -14, 0, 25], [-30, -8, 0, 0], [-25, 8, 0, 4], [0, 4, 24, 8], [11, 16, 0, 6], [-40, 4, -24, 2]]) { g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo((p[0] + p[2]) / 2 + 2, (p[1] + p[3]) / 2 + 1, p[2], p[3]); g.stroke(); } }
    // paved yard in front of the wedding house
    g.fillStyle = '#b7a58e'; g.fillRect(-13, -27, 26, 15); for (let x = 0; x < 26; x++) for (let z = 0; z < 15; z++) { g.fillStyle = `rgba(${R() < 0.5 ? '90,70,56' : '235,222,200'},${0.05 + R() * 0.16})`; g.fillRect(-13 + x + 0.03, -27 + z + 0.03, 0.94, 0.94); } g.strokeStyle = '#8f6a50'; g.lineWidth = 0.35; g.strokeRect(-13, -27, 26, 15);
    // rangoli
    g.save(); g.translate(0, -15.6); for (let r = 7; r > 0; r--) { const n = 8 + (r % 2) * 8; g.fillStyle = ['#d6006e', '#ffb300', '#ffffff', '#00867f', '#ff5a1f', '#7a1fa0', '#ffd23e'][r - 1]; for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * 6.283 + r * 0.2); g.beginPath(); g.ellipse(r * 0.3, 0, 0.34, 0.15, 0, 0, 7); g.fill(); g.restore(); } } g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 0.24, 0, 7); g.fill(); g.restore();
    // carpet to the stage
    g.fillStyle = '#8f1230'; g.fillRect(6, -12.4, 19, 2.8); g.strokeStyle = '#d9a43a'; g.lineWidth = 0.14; g.strokeRect(6.2, -12.2, 18.6, 2.4); g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 120; i++) g.fillRect(6 + R() * 19, -12.4 + R() * 2.8, 0.7, 0.08);
    // road and footpath
    g.fillStyle = '#a39c92'; g.fillRect(-60, 24.4, 120, 2.6); for (let x = -60; x < 60; x += 1.2) { g.fillStyle = `rgba(60,50,44,${0.06 + R() * 0.1})`; g.fillRect(x, 24.4, 1.14, 2.54); }
    g.fillStyle = '#5f5d5d'; g.fillRect(-60, 27, 120, 9.5); for (let i = 0; i < 9000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(220,214,206,.16)' : 'rgba(10,10,12,.2)'; g.fillRect(-60 + R() * 120, 27 + R() * 9.5, 0.05 + R() * 0.09, 0.05 + R() * 0.09); } g.fillStyle = '#ded6c6'; for (let x = -60; x < 60; x += 5) g.fillRect(x, 31.7, 2.6, 0.15); g.fillStyle = '#d8a52c'; g.fillRect(-60, 27.2, 120, 0.12); g.fillRect(-60, 36.1, 120, 0.12);
    g.fillStyle = '#a39c92'; g.fillRect(-60, 36.5, 120, 3);
    blot(-31, -11, 6, 'rgba(60,46,36,.5)'); blot(11, 19, 4, 'rgba(70,52,40,.45)'); blot(-14, 20, 2.4, 'rgba(56,48,42,.6)'); blot(-41, 4, 5, 'rgba(206,172,96,.55)');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = rough(new THREE.MeshLambertMaterial({ map: t }), 0.46), p = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), m); p.receiveShadow = true; this.scene.add(p);
    const far = new THREE.Mesh(new THREE.RingGeometry(1, 700, 40, 6).rotateX(-Math.PI / 2), rough(new THREE.MeshLambertMaterial({ color: '#7f7f42' }), 0.5, '#8a6f4c')); far.position.y = -0.06; this.scene.add(far);
  }

  // ---------- buildings and things ----------
  house({ x, z, ry = 0, w = 12, d = 9, floors = 2, wall = '#dccaa6', col = 0, sign = -1, lights = false, door = true }) {
    const { K, F, S, G, B, rnd } = this, h = floors * 3.3, base = 3.6; this.at(x, z, ry);
    K.box(w, base, d, 0, base / 2, -d / 2, wall); K.box(w + 0.3, 0.35, d + 0.3, 0, 0.12, -d / 2, '#8d8071'); K.box(w + 0.35, 0.16, 0.5, 0, base, 0.1, '#e9dfcc');
    if (floors) F.box(w, h, d, 0, base + h / 2, -d / 2, wall, 0, 0, 0, (u, y, nx, ny) => (Math.abs(ny) > 0.5 ? [0.001, 0.02] : [(col + 0.01 + u * 0.98) / 4, y * (floors / 4)]));
    const top = base + h; K.box(w + 0.3, 0.9, 0.18, 0, top + 0.4, -0.05, '#e6dac4'); K.box(w + 0.3, 0.9, 0.18, 0, top + 0.4, -d, '#e6dac4'); for (const s of [-1, 1]) K.box(0.18, 0.9, d, (s * w) / 2, top + 0.4, -d / 2, '#e6dac4');
    if (floors) { const tx = (rnd() - 0.5) * w * 0.5; K.cyl(0.8, 0.85, 1.5, tx, top + 1.3, -d * 0.6, '#25252c', 0, 0, 0, 12); K.cyl(0.3, 0.8, 0.26, tx, top + 2.18, -d * 0.6, '#2d2d35', 0, 0, 0, 12); }
    if (sign >= 0) {
      S.box(w * 0.86, 1.3, 0.12, 0, 3.0, 0.34, '#fff', 0, 0, 0, signUv(sign)); const aw = ['#b3273f', '#c98a1c', '#1f7a72', '#5a3f93'][Math.floor(rnd() * 4)]; for (let i = 0; i < 8; i++) K.box((w * 0.86) / 8, 0.06, 1.5, -w * 0.43 + ((i + 0.5) * w * 0.86) / 8, 2.2, 0.85, i % 2 ? '#efe4cc' : aw, 0.3);
      if (rnd() < 0.65) { K.box(w * 0.5, 2, 0.05, -w * 0.16, 1.15, 0.02, '#4a3424'); for (let r = 0; r < 4; r++) { K.box(w * 0.48, 0.06, 0.35, -w * 0.16, 0.5 + r * 0.48, 0.18, '#7a5638'); for (let i = 0; i < 8; i++) K.round(0.3, 0.26, 0.2, 0.05, -w * 0.36 + i * w * 0.058, 0.68 + r * 0.48, 0.2, [...MARI, '#2f8f6a', '#b3406a', '#4a76b0'][(i + r) % 6]); } } else for (let i = 0; i < 10; i++) K.box(w * 0.5, 0.17, 0.07, -w * 0.16, 0.25 + i * 0.2, 0.03, i % 2 ? '#7f858c' : '#9aa0a6');
      K.box(w * 0.24, 2.1, 0.08, w * 0.29, 1.15, 0.02, '#4b5a52');
    } else if (door) { K.box(1.5, 2.3, 0.1, 0, 1.3, 0.02, '#6a4226'); K.box(1.8, 0.16, 0.5, 0, 2.55, 0.15, '#e9dfcc'); for (const s of [-1, 1]) { K.box(1.3, 1.2, 0.06, s * w * 0.3, 1.8, 0.01, '#33424e'); for (let i = 0; i < 6; i++) K.box(0.04, 1.2, 0.05, s * w * 0.3 - 0.55 + i * 0.22, 1.8, 0.06, '#6b5a4c'); K.box(1.5, 0.1, 0.25, s * w * 0.3, 1.15, 0.1, '#e9dfcc'); } }
    if (lights) for (let j = 0; j < 9; j++) for (let i = 0; i < Math.floor((h + base - 2.6) / 0.5); i++) B.ball(0.055, -w / 2 + 0.5 + (j * (w - 1)) / 8, top - i * 0.5, 0.14, LIGHTS[(i + j) % 5]);
    const q = Math.abs(Math.sin(ry)) > 0.5, hw = (q ? d : w) / 2, hd = (q ? w : d) / 2, cx = x - Math.sin(ry) * (d / 2), cz = z - Math.cos(ry) * (d / 2); this.wall(cx - hw, cz - hd, cx + hw, cz + hd, top);
  }
  chain(a, b, sag, n, flags = false) { // fairy lights or paper flags between two points
    this.at(0, 0); for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag; if (flags) this.K.cone(0.2, 0.4, x, y - 0.2, z, [...MARI, '#d6006e', '#1f7a72'][i % 5], Math.PI, 0, 0, 3); else this.B.ball(0.06, x, y, z, LIGHTS[i % 5]); }
  }
  lamp(x, z) { const { K, B } = this; this.at(x, z); K.cyl(0.2, 0.26, 0.5, 0, 0.25, 0, '#77716a'); K.limb([0, 0, 0], [0, 5.4, 0], 0.08, '#4d5358', 0.06); K.limb([0, 5.4, 0], [0.9, 5.8, 0], 0.045, '#4d5358'); B.ball(0.2, 0.95, 5.66, 0, '#ffe2a0', 1.5, 0.6, 1); for (let i = 0; i < 9; i++) K.ball(0.1, Math.sin(i * 1.7) * 0.12, 1.1 + i * 0.3, Math.cos(i * 1.7) * 0.12, MARI[i % 3]); this.pool(x + 0.9, z, 6.5); this.post(x, z, 0.25, 5); }

  build() {
    const { K, G, B, S, L, rnd } = this, sgn = (i) => SLOT.sign + i;
    // the wedding house and its neighbours
    this.house({ x: 0, z: -27.5, w: 23, d: 11, floors: 2, wall: '#e2c39a', col: 0, lights: true, door: false });
    K.box(3.4, 3.2, 0.3, 0, 1.75, 0.05, '#7a3f1f'); K.box(1.5, 2.8, 0.1, -0.78, 1.6, 0.22, '#8e4c26'); K.box(1.5, 2.8, 0.1, 0.78, 1.6, 0.22, '#8e4c26'); for (const s of [-1, 1]) { K.ball(0.07, s * 0.2, 1.5, 0.32, '#d9a43a'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) K.ball(0.05, s * 0.78 + (j - 1) * 0.42, 0.6 + i * 0.66, 0.28, '#d9a43a'); }
    for (const s of [-1, 1]) { K.cyl(0.26, 0.32, 3.5, s * 2.5, 1.75, 1.6, '#f2e6d0', 0, 0, 0, 14); K.cyl(0.42, 0.42, 0.3, s * 2.5, 0.15, 1.6, '#cdbb9d', 0, 0, 0, 14); this.post(s * 2.5, -25.9, 0.35); for (let i = 0; i < 15; i++) K.ball(0.13, s * 2.5 + Math.sin(i * 1.2) * 0.3, 0.6 + i * 0.2, 1.6 + Math.cos(i * 1.2) * 0.3, MARI[i % 3]); } K.box(6.4, 0.35, 2.6, 0, 3.6, 1.1, '#efe2c8'); K.box(6.4, 0.16, 2.6, 0, 0.08, 1.1, '#bfae93');
    for (let i = 0; i < 32; i++) for (let j = 0; j < 2 + (i % 3); j++) K.ball(0.1, -3.1 + i * 0.2, 3.36 - j * 0.16, 2.4, MARI[(i + j) % 3]); S.box(6, 1.3, 0.12, 0, 4.5, 2.35, '#fff', 0, 0, 0, signUv(SLOT.banner));
    this.house({ x: -21, z: -30, w: 13, d: 9, floors: 2, wall: '#a9bcae', col: 2 }); this.house({ x: 21, z: -31, w: 13, d: 9, floors: 3, wall: '#d3a08e', col: 3, lights: true }); this.house({ x: 38, z: -32, w: 14, d: 9, floors: 2, wall: '#c8b78a', col: 1 }); this.house({ x: -39, z: -31, w: 14, d: 9, floors: 1, wall: '#c6a48c', col: 1 });
    // shops across the road, houses in the east
    for (let i = 0, x = -55; x < 56; i++) { const w = 10 + rnd() * 3; this.house({ x: x + w / 2, z: 39.5, ry: Math.PI, w, d: 9, floors: 1 + Math.floor(rnd() * 3), wall: ['#dccaa6', '#a9b8a6', '#d8b09c', '#b7b4c4', '#c9b07c', '#9fb3bf'][i % 6], col: i % 4, sign: sgn((i * 5 + 2) % 16) }); x += w + (i % 3 === 2 ? 3 : 0.3); }
    for (const [z, f, w, c] of [[-18, 2, '#b7c2a4', 0], [-4, 3, '#d8b6a2', 1], [10, 2, '#a7b3c0', 2]]) this.house({ x: 48.5, z, ry: -Math.PI / 2, w: 12.5, d: 9, floors: f, wall: w, col: c });

    // the stage
    this.at(31.5, -11, 0, 0); K.box(13, 0.8, 14, 0, 0.4, 0, '#7d1633'); K.box(13.1, 0.1, 14.1, 0, 0.78, 0, '#c9a050'); K.box(12.8, 0.06, 13.8, 0, 0.82, 0, '#9c1d3e'); K.box(1.8, 0.14, 5, -7, 0.36, 0, '#9c1d3e', 0, 0, 0.42);
    for (const x of [-6, 0, 6]) for (const z of [-6.7, 6.7]) { K.cyl(0.15, 0.17, 5.2, x, 3.3, z, '#f0e3ca', 0, 0, 0, 10); for (let i = 0; i < 17; i++) K.ball(0.14, x + Math.sin(i * 1.4) * 0.17, 1 + i * 0.28, z + Math.cos(i * 1.4) * 0.17, MARI[i % 3]); this.post(31.5 + x, -11 + z, 0.3, 5); }
    for (let i = 0; i < 12; i++) { const z = -6.4 + i * 1.165; K.box(6.4, 0.06, 1.18, -3.1, 6.35, z, i % 2 ? '#f3e7cf' : '#c2264f', 0, 0, 0.14); K.box(6.4, 0.06, 1.18, 3.1, 6.35, z, i % 2 ? '#f3e7cf' : '#c2264f', 0, 0, -0.14); }
    K.box(0.25, 5.1, 13.4, 6.3, 3.3, 0, '#efd9b6'); for (let j = 0; j < 9; j++) for (let i = 0; i < 20; i++) { const r = Math.hypot(i - 9.5, (j - 4) * 1.6); K.ball(0.2, 6.1, 1.2 + j * 0.52, -6.2 + i * 0.65, r < 4 ? '#c2264f' : r < 7 ? '#ffb300' : (i + j) % 2 ? '#fbf3e2' : '#ef8fb0'); }
    for (const z of [-1.1, 1.1]) { K.round(1, 0.42, 1.7, 0.12, 4.6, 1.3, z, '#a3182f'); K.round(0.35, 1.7, 1.7, 0.14, 5.15, 1.95, z, '#d9a43a'); K.round(0.16, 1.4, 1.4, 0.07, 4.98, 1.95, z, '#a3182f'); } this.wall(35.2, -13.2, 37.9, -8.8, 2.5); this.wall(37.5, -18, 38.2, -4, 6);
    for (let j = 0; j < 30; j++) { B.ball(0.08, -6.5, 5.95 - (j % 2) * 0.16, -6.8 + j * 0.47, LIGHTS[j % 5]); B.ball(0.07, -6.55, 0.75, -6.8 + j * 0.47, LIGHTS[(j + 2) % 5]); } this.pool(30, -11, 8); this.pool(20, -11, 6);
    for (const x of [12, 14, 16, 18]) for (const z of [-17, -15, -7, -5]) this.chair(x, z); // rows of chairs facing the stage

    // the kitchen
    this.at(-32, -14); for (const x of [-6, 6]) for (const z of [-4, 4]) { K.limb([x, 0, z], [x, z < 0 ? 3.9 : 3.2, z], 0.1, '#7a5a3a', 0.09); this.post(-32 + x, -14 + z, 0.2, 3); } for (let i = 0; i < 26; i++) K.box(0.5, 0.05 + (i % 2) * 0.05, 9, -6.25 + i * 0.5, 3.62, 0, i % 7 === 3 ? '#8b5a3a' : '#8f9496', 0.088); K.box(12.4, 3.2, 0.16, 0, 1.6, -4.1, '#b08d68'); this.wall(-38.3, -18.3, -25.7, -17.9, 3.4);
    for (let i = 0; i < 3; i++) { const x = -3.6 + i * 2.7; K.cyl(0.75, 0.85, 0.7, x, 0.35, 0.6, '#a8553a', 0, 0, 0, 14); K.cyl(0.95, 0.5, 0.4, x, 0.95, 0.6, '#3a3a40', 0, 0, 0, 18); K.cyl(0.86, 0.86, 0.04, x, 1.13, 0.6, ['#e09a2c', '#b5451e', '#f2d9a2'][i], 0, 0, 0, 18); G.ball(0.3, x, 0.3, 1.36, '#ff7a1f', 1, 0.7, 0.4); for (let j = 0; j < 7; j++) K.ball(0.13, x + Math.cos(j) * 0.55, 1.17, 0.6 + Math.sin(j) * 0.55, ['#ffb300', '#8e3a1a', '#fff3dc'][i]); this.post(-32 + x, -13.4, 0.95, 1.2); } this.pool(-32.5, -12.4, 4);
    K.box(4.4, 0.1, 1.3, 4.6, 0.95, 4.6, '#8a6038'); for (const x of [2.6, 6.6]) for (const z of [4.1, 5.1]) K.box(0.1, 0.95, 0.1, x, 0.47, z, '#6b4728'); K.cyl(0.62, 0.52, 0.1, 4.4, 1.05, 4.6, '#c9ccd2', 0, 0, 0, 20); this.wall(-29.7, -10.1, -25.2, -8.7, 1.1); // the empty laddoo plate
    for (const [x, z, c] of [[5, -2.8, '#c9a878'], [4.1, -3, '#d8bb8c'], [4.6, -2, '#b99463']]) K.ball(0.55, x, 0.5, z, c, 1, 1.05, 0.85, true); for (const x of [-5.2, -4.7]) { K.cyl(0.21, 0.21, 0.75, x, 0.42, -2.6, '#b3272f', 0, 0, 0, 14); K.cyl(0.09, 0.14, 0.15, x, 0.87, -2.6, '#8f1d25'); } this.wall(-28.6, -17.8, -26, -15.4, 1);
    for (let i = 0; i < 16; i++) K.ball(0.13, 2 + (i % 4) * 0.25, 0.14 + Math.floor(i / 8) * 0.18, -2.8 + Math.floor((i % 8) / 4) * 0.3, ['#c0392b', '#8fa63a', '#7a3f6b', '#d9a43a'][i % 4]);

    // the old tree with its platform and bell
    this.at(-25, 13); K.cyl(3.1, 3.25, 0.5, 0, 0.25, 0, '#b39a7c', 0, 0, 0, 26); K.cyl(3.16, 3.16, 0.1, 0, 0.5, 0, '#cbb595', 0, 0, 0, 26); tree(K, L, rnd, 0, 0, 1.75, 'mango', 0.4); tree(K, L, rnd, 0.3, 0.2, 1.45, 'neem', 0.8); for (let i = 0; i < 7; i++) K.ring(0.5, 0.025, 0, 1 + i * 0.09, 0, i % 2 ? '#ffb300' : '#c4161c', Math.PI / 2, 0, 0, Math.PI * 2, 14); this.post(-25, 13, 0.75, 5);
    for (const s of [-1, 1]) K.limb([4.4, 0, s * 0.8], [4.4, 2.7, s * 0.8], 0.09, '#7a5a3a'); K.limb([4.4, 2.65, -1], [4.4, 2.65, 1], 0.08, '#7a5a3a'); K.limb([4.4, 2.6, 0], [4.4, 2.2, 0], 0.02, '#8a8a8a'); K.cyl(0.1, 0.24, 0.34, 4.4, 2.05, 0, '#c89b3c', 0, 0, 0, 16); K.ball(0.1, 4.4, 2.22, 0, '#c89b3c'); K.ball(0.05, 4.4, 1.86, 0, '#8f6a22'); for (const s of [-1, 1]) this.post(-20.6, 13 + s * 0.8, 0.15, 2.5);
    for (let i = 0; i < 10; i++) { const a = i * 0.628; K.ball(0.09, Math.cos(a) * 2.9, 0.56, Math.sin(a) * 2.9, '#a8553a', 1, 0.5, 1); B.ball(0.05, Math.cos(a) * 2.9, 0.66, Math.sin(a) * 2.9, '#ffc04a', 0.7, 1.4, 0.7); } this.pool(-25, 13, 4.5);
    // hand pump
    this.at(-14, 20); K.cyl(1.1, 1.2, 0.18, 0, 0.09, 0, '#a59f95', 0, 0, 0, 16); K.cyl(0.13, 0.15, 1.3, 0, 0.75, 0, '#3f6b57'); K.ball(0.16, 0, 1.45, 0, '#3f6b57'); K.limb([0, 1.05, 0], [0.4, 0.95, 0], 0.05, '#3f6b57'); K.limb([0, 1.5, 0], [-0.9, 1.1, 0], 0.035, '#55585c'); K.cyl(0.24, 0.18, 0.36, 0.5, 0.34, 0, '#4a76b0', 0, 0, 0, 12); this.post(-14, 20, 0.35, 1.4);

    // chai tapri
    this.at(11, 20.6); K.box(4.6, 1, 1.1, 0, 0.5, -1.2, '#2f6f6a'); K.box(4.8, 0.08, 1.3, 0, 1.04, -1.2, '#c9ccd2'); K.box(4.6, 2.5, 0.1, 0, 1.3, 1.3, '#a8764a'); for (const s of [-1, 1]) { K.box(0.1, 2.5, 2.4, s * 2.3, 1.3, 0.1, '#a8764a'); K.limb([s * 2.3, 0, -1.7], [s * 2.3, 2.6, -1.7], 0.06, '#6b4728'); } for (let i = 0; i < 10; i++) K.box(0.5, 0.06, 4, -2.25 + i * 0.5, 2.72, -0.4, i % 2 ? '#e8dcc2' : '#b3273f', 0.12); S.box(4.4, 0.9, 0.1, 0, 3.1, -2.3, '#fff', 0, Math.PI, 0, signUv(Math.max(0, SLOT.shop('BREAKUP CHAI POINT')))); this.wall(8.6, 18.7, 13.4, 22, 2.8);
    K.cyl(0.2, 0.26, 0.24, -1.2, 1.24, -1.2, '#8f9499', 0, 0, 0, 14); K.cyl(0.24, 0.2, 0.3, -1.2, 1.5, -1.2, '#b9bdc2', 0, 0, 0, 14); G.ball(0.12, -1.2, 1.16, -1.48, '#59a7ff', 1.4, 0.5, 0.5); for (let i = 0; i < 7; i++) { K.cyl(0.055, 0.045, 0.13, 0.1 + i * 0.16, 1.14, -1.45, '#c98a4b'); } for (let i = 0; i < 5; i++) { K.cyl(0.13, 0.13, 0.3, 0.2 + i * 0.36, 1.24, -1, ['#d9a43a', '#b5651d', '#e8cfa0', '#8e3a1a', '#e0b070'][i], 0, 0, 0, 12); K.cyl(0.11, 0.11, 0.05, 0.2 + i * 0.36, 1.42, -1, '#b3272f', 0, 0, 0, 12); } B.ball(0.12, 0, 2.35, -1.2, '#fff0b0'); this.pool(11, 17.6, 4.5);
    for (const [x, z] of [[-1.4, -4.6], [1.5, -5]]) { K.box(1.9, 0.08, 0.42, x, 0.46, z, '#8a6038'); for (const q of [-0.8, 0.8]) K.box(0.08, 0.46, 0.36, x + q, 0.23, z, '#6b4728'); this.wall(11 + x - 1, 20.6 + z - 0.25, 11 + x + 1, 20.6 + z + 0.25, 0.5); }
    // DJ: truck and speaker towers
    for (const [kind, x, z, ry, look] of [['djtruck', 31.5, 14, Math.PI / 2, 0], ['auto', -8, 29.6, -Math.PI / 2, 0], ['auto', -3.6, 29.5, -Math.PI / 2, 1]]) { const m = trafficMesh(kind, look); m.position.set(x, 0, z); m.rotation.y = ry; this.scene.add(solid(m)); const l = kind === 'auto' ? 1.5 : 3.4; this.wall(x - l, z - 1.1, x + l, z + 1.1, 2.4); }
    for (const x of [24, 38.5]) { this.at(x, 9.4, Math.PI); for (let i = 0; i < 3; i++) { K.round(1.3, 1.05, 1, 0.06, 0, 0.54 + i * 1.07, 0, '#26242c'); K.cyl(0.42, 0.42, 0.06, 0, 0.54 + i * 1.07, 0.52, '#3b3944', Math.PI / 2, 0, 0, 18); K.cyl(0.2, 0.34, 0.08, 0, 0.54 + i * 1.07, 0.55, '#15141a', Math.PI / 2, 0, 0, 18); B.ring(0.47, 0.025, 0, 0.54 + i * 1.07, 0.54, LIGHTS[i + 1]); } this.wall(x - 0.7, 8.8, x + 0.7, 10, 3.3); } this.pool(31, 9, 6.5);
    // the mare's place: straw, trough, post
    this.at(-42, 5); for (let i = 0; i < 46; i++) L.stand((rnd() - 0.5) * 3.4, 0, (rnd() - 0.5) * 2.6, 1.3, 0.9 + rnd() * 0.5, rnd() * 3, '#ffe09a', 'grass', 0.01); K.ball(1.5, 0, 0.1, 0, '#b98f48', 1.15, 0.66, 0.9, true); K.box(1.9, 0.5, 0.7, 2.6, 0.3, -2.6, '#7a5a3a'); K.box(1.7, 0.05, 0.5, 2.6, 0.5, -2.6, '#6f97a8'); K.limb([4, 0, 0], [4, 1.5, 0], 0.09, '#6b4728'); this.post(-42, 5, 1.4, 1); this.wall(-40.4, 2.1, -38.4, 2.7, 0.6); this.post(-38, 5, 0.15, 1.5);
    // generator and fuse boxes
    this.at(41.5, -23); K.round(3, 1.7, 1.5, 0.1, 0, 1, 0, '#c98a1c'); K.box(1.2, 0.9, 0.06, -0.5, 1.1, 0.77, '#3a3a40'); K.cyl(0.07, 0.07, 1, 1.1, 2.2, 0, '#5a5a60'); this.wall(40, -23.8, 43, -22.2, 1.8);
    SPOT.fuse.forEach(([x, z], i) => { this.at(x, z, [0, Math.PI, Math.PI / 2][i]); K.limb([-0.5, 0, -0.1], [-0.5, 2.6, -0.1], 0.05, '#77716a'); K.limb([0.5, 0, -0.1], [0.5, 2.6, -0.1], 0.05, '#77716a'); K.round(1.2, 1.3, 0.3, 0.05, 0, 1.6, 0, '#8d9488'); K.box(0.9, 0.3, 0.04, 0, 2.02, 0.16, '#d9a43a'); this.wall(x - 0.5, z - 0.3, x + 0.5, z + 0.3, 2.2); });

    for (const [x, z] of [[-13, -8], [9, 3], [-34, 1], [20, 23], [-8, 23.3], [40, 3], [-33, 23.3]]) this.lamp(x, z);
    for (const [a, b, f] of [[[-11, 9, -27.4], [-13, 5.4, -8], 0], [[11, 9, -27.4], [25, 6, -17.7], 0], [[-13, 5.4, -8], [9, 5.4, 3], 0], [[9, 5.4, 3], [25, 6, -4.3], 0], [[9, 5.4, 3], [20, 5.4, 23], 1], [[-13, 5.4, -8], [-34, 5.4, 1], 1], [[9, 5.4, 3], [-8, 5.4, 23.3], 1], [[20, 5.4, 23], [40, 5.4, 3], 0], [[-8, 5.4, 23.3], [-33, 5.4, 23.3], 0]]) { const n = Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / (f ? 0.7 : 0.55)); this.chain(a, b, 1.1, n, !!f); }
    // trees, grass and the mustard fields in the west
    this.at(0, 0); for (const [x, z, s, k] of [[-44, -18, 1.3, 'mango'], [-46, 18, 1.4, 'neem'], [-38, 20, 1.1, 'mango'], [13.5, -25.5, 1, 'ashoka'], [-13.8, -25, 1, 'ashoka'], [43.5, 20, 1.2, 'neem'], [2, 21.8, 1, 'neem'], [-18, -22, 1.05, 'neem'], [29.5, -25, 1.1, 'mango'], [43, -12, 0.95, 'ashoka'], [-45, -3, 1, 'neem']]) { tree(K, L, rnd, x, z, s, k); this.post(x, z, 0.35 * s, 3); }
    for (const [x, z, h] of [[-36, 12, 7.5], [-29, 22, 6.6], [41.5, 15, 7]]) { palm(K, L, rnd, x, z, h); this.post(x, z, 0.3, 4); }
    for (let i = 0; i < 24; i++) tree(K, L, rnd, -62 - rnd() * 70, -70 + i * 6 + rnd() * 4, 1 + rnd() * 0.8, ['mango', 'neem'][i % 2]); for (let i = 0; i < 16; i++) tree(K, L, rnd, -56 + i * 8 + rnd() * 4, -48 - rnd() * 14, 1.1 + rnd() * 0.7, ['neem', 'mango', 'ashoka'][i % 3]);
    for (let r = 0; r < 16; r++) for (let i = 0; i < 44; i++) L.stand(-51 - r * 1.5 - rnd(), 0, -46 + i * 2.1 + rnd(), 2.4, 1.2 + rnd() * 0.4, Math.PI / 2 + (rnd() - 0.5) * 0.7, '#f6f2e0', 'mustard');
    for (let i = 0; i < 620; i++) { const x = -48 + rnd() * 95, z = -26 + rnd() * 50; if (!(Math.abs(x) > 41 || (x < -14 && z > 5) || (z > 21 && z < 24.3)) || this.blocked(x, z, 0.3) || Math.hypot(x + 25, z - 13) < 3.4) continue; L.stand(x, -0.02, z, 0.7 + rnd() * 0.6, 0.22 + rnd() * 0.34, rnd() * 3, '#f1eccf', 'grass', 0.03); }
    for (let i = 0; i < 24; i++) { const z = -26 + i * 2.2; K.limb([-48.4, 0, z], [-48.4, 1.2, z], 0.06, '#7a5a3a'); if (i) for (const y of [0.5, 1]) K.limb([-48.4, y, z - 2.2], [-48.4, y, z], 0.035, '#8f6d48'); }
    // overhead water tank, far off
    this.at(-70, -36); for (let i = 0; i < 6; i++) { const a = i * 1.047; K.limb([Math.cos(a) * 3, 0, Math.sin(a) * 3], [Math.cos(a) * 2.6, 13, Math.sin(a) * 2.6], 0.3, '#a8a39a', 0.28); } K.cyl(4.2, 3.4, 1.6, 0, 13.8, 0, '#b9b4aa', 0, 0, 0, 18); K.cyl(4.2, 4.2, 3, 0, 16, 0, '#c9c4b8', 0, 0, 0, 18); K.dome(4.2, 0, 17.5, 0, '#b9b4aa', 0.45);
  }
  chair(x, z) { const { K } = this; this.at(x, z, -Math.PI / 2); K.box(0.5, 0.06, 0.48, 0, 0.47, 0, '#f0e7d8'); K.box(0.5, 0.62, 0.06, 0, 0.82, 0.24, '#f0e7d8', 0.12); for (const a of [-0.21, 0.21]) for (const b of [-0.2, 0.2]) K.box(0.05, 0.47, 0.05, a, 0.23, b, '#d9cdb8'); K.box(0.56, 0.14, 0.03, 0, 1, 0.3, '#c2264f', 0.12); this.wall(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 1.1); }

  // ---------- walking ----------
  groundY(x, z) { if (x > 25 && x < 38 && z > -18 && z < -4) return 0.84; if (x > 23.3 && x <= 25 && Math.abs(z + 11) < 2.5) return ((x - 23.3) / 1.7) * 0.84; if (Math.hypot(x + 25, z - 13) < 3.15) return 0.52; return 0; }
  blocked(x, z, r = 0.36) { return this.boxes.some((b) => x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) || this.rounds.some((c) => Math.hypot(x - c[0], z - c[1]) < c[2] + r); }
  /** Moves p by (dx, dz), sliding along whatever is in the way. extra: people, as [x, z, r]. */
  move(p, dx, dz, r = 0.36, extra = []) {
    const y = this.groundY(p.x, p.z); let x = p.x + dx, z = p.z + dz;
    for (const b of this.boxes) { const nx = Math.max(b[0], Math.min(b[2], x)), nz = Math.max(b[1], Math.min(b[3], z)), ex = x - nx, ez = z - nz, d = Math.hypot(ex, ez); if (d >= r) continue; if (d > 1e-4) { x = nx + (ex / d) * r; z = nz + (ez / d) * r; } else { const s = [x - b[0], b[2] - x, z - b[1], b[3] - z], i = s.indexOf(Math.min(...s)); if (i === 0) x = b[0] - r; else if (i === 1) x = b[2] + r; else if (i === 2) z = b[1] - r; else z = b[3] + r; } }
    for (const c of [...this.rounds, ...extra]) { const ex = x - c[0], ez = z - c[1], d = Math.hypot(ex, ez), q = c[2] + r; if (d < q && d > 1e-4) { x = c[0] + (ex / d) * q; z = c[1] + (ez / d) * q; } }
    x = Math.max(-47.6, Math.min(47.5, x)); z = Math.max(-26.8, Math.min(38.6, z));
    if (this.groundY(x, z) - y > 0.6) { x = p.x; z = p.z; } // too high to step onto
    p.x = x; p.z = z; p.y += (this.groundY(x, z) - p.y) * 0.35;
  }
  /** How far a camera may stand back along a line before something tall is in between. */
  clear(a, dir, max) { this.soft = false; for (let d = 0.5; d < max; d += 0.2) { const x = a.x + dir.x * d, y = a.y + dir.y * d, z = a.z + dir.z * d; if (y < this.groundY(x, z) + 0.25) return d - 0.2; for (const b of this.boxes) if (y < b[4] && x > b[0] - 0.25 && x < b[2] + 0.25 && z > b[1] - 0.25 && z < b[3] + 0.25) return d - 0.2; for (const c of this.rounds) if (c[2] > 0.5 && y < c[3] && Math.hypot(x - c[0], z - c[1]) < c[2] + 0.2) return d - 0.2; }
    for (const c of this.rounds) if (c[2] <= 0.5 && c[3] >= 3) { const d = (c[0] - a.x) * dir.x + (c[1] - a.z) * dir.z, l = Math.hypot(dir.x, dir.z), q = d / l; if (q > 1.2 && q < max * l + 0.3 && Math.abs((c[0] - a.x) * dir.z - (c[1] - a.z) * dir.x) / l < c[2] + 0.12) { this.soft = true; max = Math.min(max, (q - 0.45) / l); } } return max; } // glide in front of a tree trunk

  // ---------- light ----------
  time(k) { this.now = k; const t = TIME[k], s = this.sun; this.dome.userData.set({ ...t, line: 2 }); this.scene.fog.color.set(t.fog); this.scene.background = new THREE.Color(t.fog); this.hemi.color.set(t.hemi[0]); this.hemi.groundColor.set(t.hemi[1]); this.hemi.intensity = t.hemi[2]; s.color.set(t.sun[0]); s.intensity = t.sun[1]; s.userData.dir(...t.sun[2]); this.front.emissiveIntensity = t.front; this.signs.emissiveIntensity = t.lamp < 0 ? 0 : 0.12 + t.lamp * 0.6; this.poolMat.opacity = Math.max(0, t.lamp) * 0.62; this.glow(); this.env?.dispose(); this.env = skyLight(this.renderer, this.dome); this.scene.environment = this.env.texture; this.scene.environmentIntensity = k === 'andhera' ? 0.25 : 0.5; }
  glow() { const l = TIME[this.now].lamp, top = this.quality > 1 ? 1.9 : 1; this.bulb.color.setScalar(l < 0 ? 0.05 : l === 0 ? 0.62 : 0.7 + (top - 0.7) * l); }
  finish(quality) { this.quality = quality; this.sun.userData.quality(quality); this.glow(); }
  update(t, p, cam) { this.dome.position.copy(cam.position); this.dome.userData.u.t.value = wind.value = t; this.sun.userData.aim(p.x, 0, p.z); }
}
