// Builds the whole street for a route: road, shops, lights, crowd, mandap, sky.
import * as THREE from 'three';
import { Kit, MAT } from './kit.js';
import { ROAD_HALF, SIGNS } from './config.js';
import { wayOff, NOSE } from './track.js';
import { makeRng } from './sim.js';
import { signTexture, signUv, SLOT, frontTextures, roadTexture } from './paint.js';
import { signMat } from './models.js';

const CHUNK = 100;
const LIGHTS = ['#ffd23e', '#ff3d8f', '#3dffc0', '#59c7ff', '#ff8a1f'];
const WALLS = ['#e8829a', '#f0a94e', '#5fb3a5', '#f3d9b0', '#b58ae0', '#e56a4b', '#8fc2e8', '#d9c06a'];
const MARI = ['#ff8a00', '#ffb300', '#ff5a1f'];

export class World {
  constructor(scene, track, route) {
    this.scene = scene; this.track = track; this.route = route;
    this.root = new THREE.Group(); scene.add(this.root); this.parts = [];
    this.rnd = makeRng(route.seed * 31);
    this.v = new THREE.Vector3();
    const [front, frontGlow] = frontTextures();
    this.frontMat = new THREE.MeshLambertMaterial({ map: front, emissiveMap: frontGlow, emissive: '#ffffff', emissiveIntensity: route.id === 'dhaba' ? 0.35 : 0.85, vertexColors: true });
    this.own = [this.frontMat];
    this.light(); this.sky(); this.road(); this.crowdSpots = [];
    for (let s = -100; s < track.L + 100; s += CHUNK) this.chunk(s);
    this.mandap(); this.crowd();
  }

  light() {
    const r = this.route;
    this.scene.fog = new THREE.Fog(r.fog, r.near, r.far);
    this.scene.background = new THREE.Color(r.fog);
    const h = new THREE.HemisphereLight(r.hemi[0], r.hemi[1], r.hemi[2]);
    const d = new THREE.DirectionalLight(r.sun[0], r.sun[1]); d.position.set(...r.sun[2]).multiplyScalar(50);
    this.root.add(h, d);
  }

  sky() {
    const r = this.route, c = r.sky.map((x) => new THREE.Color(x)), night = r.id === 'marine';
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { a: { value: c[0] }, b: { value: c[1] }, c: { value: c[2] }, f: { value: new THREE.Color(r.fog) }, stars: { value: r.id === 'dhaba' ? 0 : night ? 1 : 0.5 }, orb: { value: new THREE.Vector3(night ? -0.35 : 0.25, night ? 0.3 : 0.13, -1).normalize() }, orbC: { value: new THREE.Color(night ? '#fff7df' : '#ffe08a') } },
      vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 a,b,c,f,orb,orbC; uniform float stars;
        float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.55); }
        void main(){ vec3 n=normalize(d); float y=n.y; vec3 k=mix(c,b,smoothstep(.02,.24,y)); k=mix(k,a,smoothstep(.18,.62,y)); k=mix(f,k,smoothstep(-.02,.1,y));
          float o=dot(n,orb); k=mix(k,orbC,smoothstep(.9962,.9968,o)); k+=orbC*.38*pow(max(o,0.),60.);
          vec3 g=floor(n*330.); float s=step(.9986,h(g))*(1.-smoothstep(.2,.5,length(fract(n*330.)-.5)))*smoothstep(.18,.5,y)*stars; k+=s*(.5+.5*h(g+3.)); gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), mat); this.dome.renderOrder = -10; this.dome.frustumCulled = false;
    this.root.add(this.dome); this.own.push(mat);
  }

  /** A strip that follows the road between two sideways offsets. */
  ribbon(x0, x1, y0, y1, mat, { from = -110, to = this.track.L + 110, step = 4, vLen = 16, color, way = 0, cut } = {}) {
    const pos = [], uv = [], idx = [], col = [], c = new THREE.Color(color || '#fff'), v = this.v; let i = 0, gap = false;
    for (let s = from; s <= to; s += step, i++) {
      this.track.place(v, s, x0, y0, way); pos.push(v.x, v.y, v.z); this.track.place(v, s, x1, y1, way); pos.push(v.x, v.y, v.z);
      uv.push(0, s / vLen, 1, s / vLen); col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      const open = cut?.(s); // no pavement where another road crosses it
      if (i && !open && !gap) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      gap = open;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; this.root.add(m); return m;
  }

  road() {
    const r = this.route, W = ROAD_HALF + 0.4;
    const rt = roadTexture(), rm = new THREE.MeshLambertMaterial({ map: rt, color: r.id === 'marine' ? '#b8c2e6' : '#ffffff' }); this.own.push(rt, rm);
    this.ribbon(-W, W, 0, 0, rm);
    const sea = r.left === 'sea';
    const cut = (side) => (s) => this.mouth(side, s);
    this.ribbon(-W - 5.2, -W, 0.22, 0.22, MAT.flat, { color: r.walk, cut: cut(-1) }); this.ribbon(W, W + 5.2, 0.22, 0.22, MAT.flat, { color: r.walk, cut: cut(1) });
    const dbl = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); this.own.push(dbl);
    for (const s of [-1, 1]) this.ribbon(s * W, s * W, 0, 0.23, dbl, { color: '#ffe9c0', cut: cut(s) });
    this.ribbon(W + 5.2, W + 130, -0.25, -1.4, MAT.flat, { color: r.ground });
    if (!sea) this.ribbon(-W - 130, -W - 5.2, -1.4, -0.25, MAT.flat, { color: r.ground });
    else {
      const water = new THREE.MeshLambertMaterial({ color: '#1f6f96', emissive: '#0a2f52' }); this.own.push(water);
      this.ribbon(-900, -W - 5.2, -3.2, -3.2, water, { step: 8 }); this.ribbon(-W - 5.3, -W - 5.2, -3.5, 0.9, dbl, { color: '#cfd6ea', cut: cut(-1) });
    }
    this.track.ways.forEach((w, i) => {
      const o = { way: i + 1, from: w.from, to: w.to }, inner = (s) => Math.abs(wayOff(w, s)) < 22; // the side facing the main road
      this.ribbon(-W, W, -0.02, -0.02, rm, o);
      for (const s of [-1, 1]) {
        const c = s === w.side ? undefined : inner, a = s * W, b = s * (W + (w.lift ? 0.5 : 5.2));
        this.ribbon(Math.min(a, b), Math.max(a, b), 0.22, 0.22, MAT.flat, { ...o, color: w.lift ? '#fff0d6' : r.walk, cut: c });
        this.ribbon(a, a, -0.02, w.lift ? 0.75 : 0.23, dbl, { ...o, color: '#ffe9c0', cut: c });
        if (w.lift || (sea && w.side < 0)) this.ribbon(b, b, 0.75, -8, dbl, { ...o, color: '#a893b8', cut: c }); // the wall of a flyover
      }
    });
  }

  /** How far a side road on this side is from the main road at s (0: there is none). */
  gapAt(side, s) { let d = 0; for (const w of this.track.ways) if (w.side === side) d = Math.max(d, Math.abs(wayOff(w, s))); return d; }
  /** Where a side road opens out of the main road and the pavement has to stop. */
  mouth(side, s) { const d = this.gapAt(side, s); return d > 0.2 && d < 22.5; }
  /** Room for a building of the main road here? Not where a side road swings across. */
  free(side, s, w = 0) { for (const q of [s, s + w / 2, s + w]) { const d = this.gapAt(side, q); if (d > 0 && d < 40.5) return false; } return true; }
  /** The big road signs before a fork and the striped nose where the roads part. */
  fork({ flat, glow, sign }, at, from) {
    const side = (k) => this.track.ways.find((w) => w.from === from && w.side === k), boards = [side(-1), null, side(1)];
    // Boards stand on the pavement of their own side. Nothing hangs across the road: the player has to see what is coming.
    for (const s of [from - 84, from - 34]) for (const w of boards) if (w) {
      at(s, w.side * 12.4, 0, w.side * -0.3); for (const x of [-1.9, 1.9]) flat.limb([x, 0, 0], [x, 5.4, 0], 0.11, '#5b6478'); sign.box(4.9, 1.75, 0.16, 0, 4.7, 0.1, '#fff', 0, 0, 0, signUv(SLOT.way(w)));
    }
    for (const d of [-60, -45, -33]) boards.forEach((w, i) => { // arrows painted on the road
      if (i !== 1 && !w) return; at(from + d, (i - 1) * 5.3, 0.03); const c = w ? '#ffd23e' : '#fff4e0', t = (i - 1) * -0.6;
      flat.box(0.4, 0.02, 3, 0, 0, 0, c, 0, t); const hx = Math.sin(-t) * 1.5, hz = -Math.cos(t) * 1.5; for (const k of [-1, 1]) flat.box(0.35, 0.02, 1.5, hx + Math.sin(-t + k * 2.5) * 0.6, 0, hz - Math.cos(-t + k * 2.5) * 0.6, c, 0, t - k * 2.5);
    });
    for (const w of boards) if (w) {
      at(from + NOSE + 2, w.side * 8.6); // right where the roads part for (let i = 0; i < 6; i++) flat.box(0.62, 1.5, 0.3, -1.55 + i * 0.62, 1.1, 0, i % 2 ? '#fff3dc' : '#e0103a'); for (const x of [-1.6, 0, 1.6]) glow.ball(0.17, x, 2.05, 0, '#ff7a1f');
    }
  }

  chunk(s0) {
    const flat = new Kit(true), glow = new Kit(true), sign = new Kit(true), front = new Kit(true), rnd = this.rnd, L = this.track.L;
    const K = { flat, glow, sign, front }, v = this.v;
    let way = 0; const at = (s, x, y = 0, turn = 0) => { const th = this.track.place(v, s, x, y, way); for (const k of Object.values(K)) k.origin(v.x, v.y, v.z, -th + turn); };
    for (const [side, kind] of [[-1, this.route.left], [1, this.route.right]]) {
      for (let s = s0 + 3; s < s0 + CHUNK - 3;) {
        if ((s > L - 45 && kind !== 'sea') || !this.free(side, s, 14)) { s += 4; continue; } // leave room for the mandap and for side roads
        if (this.gapAt(side, s) && (kind === 'fields' || kind === 'dhaba')) { s += this.shop(K, at, s, side, 'dhaba'); continue; }
        if (kind === 'market' || kind === 'city') s += this.shop(K, at, s, side, kind);
        else if (kind === 'dhaba') s += rnd() < 0.42 ? this.shop(K, at, s, side, 'dhaba') : this.field(K, at, s, side);
        else if (kind === 'fields') s += this.field(K, at, s, side);
        else s += this.seaside(K, at, s, side);
      }
      for (let s = s0 + 12; s < s0 + CHUNK; s += 33) { // street lamps
        if (this.mouth(side, s)) continue;
        at(s, side * 9.3); flat.limb([0, 0, 0], [0, 6.4, 0], 0.09, '#4b3358', 0.06); flat.limb([0, 6.4, 0], [-side * 1.9, 6.9, 0], 0.05, '#4b3358'); glow.ball(0.24, -side * 1.95, 6.8, 0, '#ffe2a0', 1.4, 0.6, 1);
        for (let i = 0; i < 8; i++) flat.ball(0.11, Math.sin(i * 1.7) * 0.14, 1.2 + i * 0.34, Math.cos(i * 1.7) * 0.14, MARI[i % 3]);
      }
    }
    const gap = this.route.id === 'gali' ? 25 : 50;
    for (let s = s0 + 20; s < s0 + CHUNK && s < L - 60; s += gap) { // fairy lights over the road
      if (s < 40 || this.mouth(1, s) || this.mouth(-1, s)) continue;
      at(s, 0);
      for (const lean of [-3, 3]) for (let i = 0; i <= 20; i++) { const t = i / 20, x = -9.3 + t * 18.6; glow.ball(0.065, x, 6.3 - Math.sin(t * Math.PI) * 1.5, lean * (t - 0.5), LIGHTS[i % 5]); }
    }
    if (s0 % 400 === 0 && s0 > 0 && s0 < L - 150 && [-1, 1].every((k) => this.free(k, s0 + 50) && this.free(k, s0 + 140))) this.gate(K, at, s0 + 50, Math.floor(s0 / 400) % 4);
    const board = this.route.left === 'sea' ? 1 : rnd() < 0.5 ? -1 : 1;
    if (s0 % 300 === 200 && s0 < L - 150 && this.free(board, s0 + 60)) { // hoarding
      const side = board; at(s0 + 60, side * 13.4, 0, side * -0.35);
      flat.limb([-2.6, 0, 0], [-2.6, 9, 0], 0.13, '#4b3358'); flat.limb([2.6, 0, 0], [2.6, 9, 0], 0.13, '#4b3358'); flat.box(8.6, 2.5, 0.2, 0, 8.8, 0, '#2a1330'); sign.box(8.2, 2.05, 0.24, 0, 8.8, 0.03, '#fff', 0, 0, 0, signUv(Math.floor(rnd() * SIGNS.length)));
    }
    this.track.ways.forEach((w, i) => {
      if (w.from >= s0 && w.from < s0 + CHUNK && w === this.track.ways.find((o) => o.from === w.from)) this.fork(K, at, w.from);
      way = i + 1; const side = w.side, kind = side < 0 ? this.route.left : this.route.right, one = new THREE.Vector3();
      const a = Math.max(s0, w.from + 4), z = Math.min(s0 + CHUNK, w.to - 4);
      for (let s = a; s < z && !w.lift;) { // only the outer side has room for shops
        at(s, side * 14.6); this.track.place(one, s + 1, side * 14.6, 0, way); const scale = Math.max(0.5, one.distanceTo(v)); // tight or wide on the bends
        s += this.shop(K, at, s, side, kind === 'city' ? 'city' : kind === 'market' ? 'market' : 'dhaba', way, scale) / scale;
      }
      for (let s = a + 10; s < z; s += 30) for (const k of [-1, 1]) {
        if (k !== side && Math.abs(wayOff(w, s)) < 26) continue;
        at(s, k * 9.1); flat.limb([0, 0, 0], [0, 6.4, 0], 0.09, '#4b3358', 0.06); flat.limb([0, 6.4, 0], [-k * 1.9, 6.9, 0], 0.05, '#4b3358'); glow.ball(0.24, -k * 1.95, 6.8, 0, '#ffe2a0', 1.4, 0.6, 1);
        if (w.lift) for (let j = 0; j < 12; j++) { at(s + j * 2.5, k * 8.65); glow.ball(0.09, 0, 0.9, 0, LIGHTS[j % 5]); }
      }
    });
    for (const [k, mat] of [[flat, MAT.flat], [glow, MAT.glow], [sign, signMat()], [front, this.frontMat]]) if (!k.empty) { const m = k.mesh(mat); m.userData.s = s0; this.root.add(m); this.parts.push(m); }
  }

  shop({ flat, glow, sign, front }, at, s, side, kind, way = 0, scale = 1) {
    const rnd = this.rnd, city = kind === 'city', dh = kind === 'dhaba';
    const w = 9 + rnd() * 4.5, floors = dh ? 1 : city ? 4 + Math.floor(rnd() * 8) : 2 + Math.floor(rnd() * 3), d = 8 + rnd() * 3;
    const wall = WALLS[Math.floor(rnd() * WALLS.length)], col = Math.floor(rnd() * 4), h = floors * 3.3, base = 3.9;
    at(s + w / 2 / scale, side * (ROAD_HALF + 6.2), 0, side * -Math.PI / 2); // local +Z now points at the road
    flat.box(w, base, d, 0, base / 2, -d / 2, wall);
    if (!dh) front.box(w, h, d, 0, base + h / 2, -d / 2, wall, 0, 0, 0, (u, y, nx, ny) => (Math.abs(ny) > 0.5 ? [0.001, 0.02] : [(col + 0.01 + u * 0.98) / 4, y * (floors / 4)]));
    flat.box(w + 0.4, 0.35, d + 0.4, 0, base + (dh ? 0 : h) + 0.15, -d / 2, '#fff0d6');
    if (!dh && !city) for (let i = 0; i < 5; i++) flat.ball(0.38, -w / 2 + 0.6 + (i * (w - 1.2)) / 4, base + h + 0.5, 0, '#fff0d6', 1, 1.2, 0.6);
    // shop front
    const open = rnd() < 0.7;
    if (open) { glow.box(w * 0.42, 2.2, 0.05, -w * 0.22, 1.35, 0.02, ['#ffcf80', '#ffb0c8', '#ffe9b0'][Math.floor(rnd() * 3)]); for (let i = 0; i < 4; i++) flat.box(w * 0.4, 0.07, 0.4, -w * 0.22, 0.7 + i * 0.5, 0.12, '#7a3a2a'); for (let i = 0; i < 9; i++) flat.ball(0.14, -w * 0.4 + i * w * 0.045, 0.86 + (i % 3) * 0.5, 0.24, [...MARI, '#37d39a', '#ff5fa2'][i % 5]); }
    else flat.box(w * 0.42, 2.3, 0.08, -w * 0.22, 1.35, 0.02, '#8b93a8');
    flat.box(w * 0.3, 2.3, 0.08, w * 0.27, 1.35, 0.02, ['#1f7a6d', '#8a1538', '#2f5fb5'][Math.floor(rnd() * 3)]);
    sign.box(w * 0.94, Math.min(1.75, w * 0.18), 0.14, 0, 3.28, 0.32, '#fff', 0, 0, 0, signUv(SLOT.sign + Math.floor(rnd() * SIGNS.length)));
    const aw = ['#ff2e63', '#ffb300', '#00a19a', '#7a3ff0'][Math.floor(rnd() * 4)], n = 7;
    for (let i = 0; i < n; i++) flat.box((w * 0.94) / n, 0.07, 1.5, -w * 0.47 + ((i + 0.5) * w * 0.94) / n, 2.42, 0.85, i % 2 ? '#fff3dc' : aw, 0.32);
    if (rnd() < 0.75) for (let i = 0; i < 12; i++) glow.ball(0.075, -w / 2 + 0.4 + (i * (w - 0.8)) / 11, 4.35, 0.35, LIGHTS[i % 5]);
    if (!city && !dh && rnd() < 0.55) for (let j = 0; j < 5; j++) for (let i = 0; i < Math.floor(h / 0.75); i++) glow.ball(0.065, -w / 2 + 0.7 + (j * (w - 1.4)) / 4, base + h - i * 0.75, 0.1, LIGHTS[(i + j) % 5]); // house of the wedding
    if (city && rnd() < 0.6) glow.box(0.3, h * 0.8, 0.1, w / 2 - 0.3, base + h / 2, 0.08, LIGHTS[Math.floor(rnd() * 5)]);
    if (dh) { for (let i = 0; i < 2; i++) { const x = -2.4 + i * 4.4; flat.box(2.1, 0.12, 1.1, x, 0.75, 3.4, '#8a5a2b'); for (const a of [-0.9, 0.9]) for (const b of [2.95, 3.85]) flat.box(0.1, 0.5, 0.1, x + a, 0.45, b, '#5b3a1c'); flat.ball(0.14, x, 0.9, 3.4, '#ffb300'); } flat.cyl(0.6, 0.5, 0.9, w * 0.4, 0.7, 1.6, '#b5532a'); glow.ball(0.42, w * 0.4, 1.15, 1.6, '#ff7a1f', 1, 0.3, 1); }
    if (rnd() < 0.4) this.cart(flat, glow, w * 0.25, 3.1);
    if (rnd() < 0.8) this.crowdSpots.push([s + rnd() * w, side * (9.6 + rnd() * 2.6), way]);
    return w + (rnd() < 0.18 ? 3.5 : 0.35);
  }

  cart(flat, glow, x, z) {
    flat.box(1.9, 0.5, 1.1, x, 0.95, z, '#c4161c'); flat.box(2.0, 0.08, 1.2, x, 1.22, z, '#ffd23e'); for (const a of [-0.7, 0.7]) { flat.cyl(0.32, 0.32, 0.08, x + a, 0.5, z + 0.6, '#2a1330', Math.PI / 2, 0, 0, 12); flat.limb([x + a * 1.25, 1.2, z], [x + a * 1.25, 2.5, z], 0.04, '#ddd'); }
    for (let i = 0; i < 6; i++) flat.box(0.36, 0.06, 1.5, x - 0.9 + i * 0.36, 2.55, z, i % 2 ? '#fff3dc' : '#d6006e'); for (let i = 0; i < 8; i++) flat.ball(0.15, x - 0.7 + i * 0.2, 1.38, z + (i % 2 ? 0.2 : -0.2), '#e8ad55'); glow.ball(0.12, x, 2.35, z, '#fff0b0');
  }

  tree(flat, x, z, sc, col) { flat.limb([x, 0, z], [x + 0.1, 2.4 * sc, z], 0.22 * sc, '#6b4128', 0.14 * sc); for (const [a, b, c, r] of [[0, 3.2, 0, 1.5], [1, 2.7, 0.4, 1.05], [-0.9, 2.8, -0.3, 1.1], [0.2, 4.1, 0.1, 1]]) flat.ball(r * sc, x + a * sc, b * sc, z + c * sc, col, 1, 0.82, 1); }

  field({ flat, glow }, at, s, side) {
    const rnd = this.rnd; at(s + 8, side * 16, 0, side * -Math.PI / 2);
    this.tree(flat, rnd() * 4 - 2, 0, 0.9 + rnd() * 0.7, ['#5f8a2f', '#7da33a', '#3f7a3a'][Math.floor(rnd() * 3)]);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const x = -7.5 + i * 1.85 + rnd(), z = -4 - r * 3.4 - rnd(); flat.cone(0.62, 1.3, x, 0.6, z, r % 2 ? '#7da33a' : '#93a83a', 0, 0, 0, 5); flat.ball(0.42, x, 1.35, z, '#ffd21f', 1.2, 0.6, 1.2); }
    if (rnd() < 0.28) { flat.cyl(1.5, 1.7, 2, 3, 1, -3, '#d9a94e', 0, 0, 0, 12); flat.cone(1.9, 1.7, 3, 2.8, -3, '#c08a35', 0, 0, 0, 12); }
    if (rnd() < 0.2) { flat.box(5, 3, 4, -3, 1.5, -9, '#e8d2ae'); flat.cone(4.1, 1.9, -3, 3.9, -9, '#b5532a', 0, Math.PI / 4, 0, 4); glow.box(0.9, 0.9, 0.05, -3, 1.8, -6.98, '#ffcf80'); }
    if (rnd() < 0.3) this.crowdSpots.push([s + 6, side * (10 + rnd() * 2)]);
    return 16.5;
  }

  seaside({ flat, glow }, at, s, side) {
    const rnd = this.rnd; at(s + 4, side * 11.6, 0.2, side * -Math.PI / 2);
    const b = (rnd() - 0.5) * 1.4; flat.limb([0, 0, 0], [b * 0.5, 3, 0], 0.2, '#8a6242', 0.16); flat.limb([b * 0.5, 3, 0], [b, 6.2, 0], 0.16, '#8a6242', 0.12);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); flat.limb([b, 6.2, 0], [b + x * 1.5, 6.5, z * 1.5], 0.07, '#2f9a6a', 0.2); flat.limb([b + x * 1.5, 6.5, z * 1.5], [b + x * 2.7, 5.5, z * 2.7], 0.2, '#2f9a6a', 0.02); }
    for (let i = 0; i < 9; i++) glow.ball(0.075, Math.sin(i * 1.9) * 0.24 + (b * i) / 9, 0.6 + i * 0.6, Math.cos(i * 1.9) * 0.24, LIGHTS[i % 5]);
    if (rnd() < 0.5) { flat.box(2.2, 0.14, 0.6, 3.4, 0.5, 0.4, '#d9a05b'); flat.box(2.2, 0.55, 0.1, 3.4, 0.85, 0.12, '#d9a05b'); }
    if (rnd() < 0.3) this.cart(flat, glow, 4, 1.4);
    if (rnd() < 0.45 && !this.gapAt(side, s)) { const z = -40 - rnd() * 90; flat.round(5, 1, 1.8, 0.4, 0, -2.6, z, '#b5532a'); flat.limb([0, -2, z], [0, 3, z], 0.1, '#ddd'); glow.ball(0.3, 0, 3.1, z, '#ffd23e'); }
    if (rnd() < 0.4) this.crowdSpots.push([s + 7, side * (9.8 + rnd())]);
    return 11 + rnd() * 5;
  }

  gate({ flat, glow, sign }, at, s, i) {
    at(s, 0);
    const c = ['#d6006e', '#ff8a00', '#7a3ff0', '#00a19a'][i];
    for (const x of [-1, 1]) {
      flat.cyl(0.55, 0.7, 10, x * 9.6, 5, 0, c, 0, 0, 0, 12); flat.ball(0.95, x * 9.6, 10.4, 0, '#ffc42e', 1, 1.1, 1); flat.cone(0.25, 1.1, x * 9.6, 11.7, 0, '#ffc42e');
      for (let j = 0; j < 12; j++) { flat.ring(0.68, 0.11, x * 9.6, 0.8 + j * 0.78, 0, j % 2 ? '#ffb300' : '#fff3dc', Math.PI / 2 + 0.2); glow.ball(0.1, x * 9.6, 0.8 + j * 0.78, 0.78, LIGHTS[j % 5]); }
    }
    flat.box(19.4, 1.9, 0.5, 0, 11.2, 0, c); sign.box(7, 1.7, 0.6, 0, 11.2, 0, '#fff', 0, 0, 0, signUv(SLOT.banner + i));
    for (let j = 0; j < 38; j++) { const x = -9.25 + j * 0.5; for (let k = 0; k < 2 + (j % 3); k++) flat.ball(0.17, x, 10.1 - k * 0.24, 0, MARI[(j + k) % 3]); glow.ball(0.1, x, 12.3, 0.1, LIGHTS[j % 5]); }
  }

  mandap() {
    const flat = new Kit(true), glow = new Kit(true), sign = new Kit(true), s = this.track.L + 12, th = this.track.place(this.v, s, 0, 0);
    for (const k of [flat, glow, sign]) k.origin(this.v.x, this.v.y, this.v.z, -th);
    flat.box(24, 0.7, 14, 0, 0.1, -5, '#a3123f'); flat.box(5, 0.08, 32, 0, 0.05, 12, '#d6006e'); flat.box(20, 0.6, 10, 0, 0.6, -5, '#ffc42e');
    for (const x of [-8.5, -4.2, 4.2, 8.5]) for (const z of [-1.2, -9]) {
      flat.cyl(0.4, 0.5, 8, x, 4.6, z, '#fff3dc', 0, 0, 0, 12); for (let j = 0; j < 12; j++) flat.ball(0.3, x + Math.sin(j * 1.3) * 0.42, 1.3 + j * 0.62, z + Math.cos(j * 1.3) * 0.42, MARI[j % 3]); flat.ball(0.65, x, 8.9, z, '#ffc42e');
    }
    flat.box(19.5, 1.3, 9.6, 0, 9.3, -5, '#d6006e'); flat.dome(4.4, 0, 9.9, -5, '#ff2e7e', 1.1); flat.cone(0.6, 3.2, 0, 15.9, -5, '#ffc42e'); for (const x of [-6.7, 6.7]) { flat.dome(2.2, x, 9.9, -5, '#ffb300', 1.15); flat.cone(0.35, 1.9, x, 12.9, -5, '#ffc42e'); }
    sign.box(9, 2.2, 0.3, 0, 9.4, 0, '#fff', 0, 0, 0, signUv(SLOT.banner));
    for (let j = 0; j < 40; j++) { const x = -9.6 + j * 0.49; for (let k = 0; k < 3 + (j % 4); k++) flat.ball(0.18, x, 8.5 - k * 0.31, 0, MARI[(j + k) % 3]); glow.ball(0.13, x, 10.1, 0.1, LIGHTS[j % 5]); }
    for (const x of [-1.6, 1.6]) { flat.round(1.9, 0.5, 1.4, 0.1, x, 1.4, -5.5, '#c4161c'); flat.round(1.9, 2.4, 0.4, 0.15, x, 2.5, -6.2, '#ffc42e'); } flat.box(1.3, 0.5, 1.3, 0, 1.1, -3, '#b5532a'); glow.cone(0.42, 1.1, 0, 1.8, -3, '#ff9a1f'); glow.cone(0.22, 0.7, 0, 1.7, -2.9, '#fff3b0');
    for (let j = 0; j < 60; j++) { const x = j % 2 ? 1 : -1; glow.ball(0.12, x * 2.7, 0.2, 27 - j * 0.45, LIGHTS[j % 5]); }
    for (const [k, m] of [[flat, MAT.flat], [glow, MAT.glow], [sign, signMat()]]) { const q = k.mesh(m); q.userData.s = this.track.L - 20; this.root.add(q); this.parts.push(q); }
    for (let i = 0; i < 46; i++) this.crowdSpots.push([this.track.L - 34 + this.rnd() * 42, (i % 2 ? 1 : -1) * (9.4 + this.rnd() * 5)]);
  }

  crowd() {
    const n = this.crowdSpots.length, cloth = new Kit(true), skin = new Kit(true);
    cloth.cyl(0.2, 0.42, 0.95, 0, 0.5, 0, '#fff', 0, 0, 0, 10); cloth.ball(0.23, 0, 1.02, 0, '#fff', 1.15, 0.8, 0.9); for (const x of [-1, 1]) cloth.limb([x * 0.24, 1.05, 0], [x * 0.5, 1.5, 0], 0.075, '#fff', 0.06);
    skin.ball(0.23, 0, 1.42, 0, '#c98757'); skin.ball(0.235, 0, 1.49, 0.05, '#2a1330', 1, 0.95, 1); for (const x of [-1, 1]) { skin.ball(0.07, x * 0.52, 1.56, 0, '#c98757'); skin.ball(0.03, x * 0.08, 1.45, -0.215, '#2a1330'); }
    this.people = [cloth, skin].map((k) => { const m = new THREE.InstancedMesh(k.geometry(), MAT.flat, n); m.frustumCulled = false; this.root.add(m); return m; });
    const pal = ['#ff2e63', '#ffb300', '#00a19a', '#7a3ff0', '#ff7a1f', '#fff3dc', '#37d39a', '#1f6fd1'];
    this.spots = this.crowdSpots.map(([s, x, way = 0], i) => {
      const p = new THREE.Vector3(), th = this.track.place(p, s, x, 0.22, way);
            return { p, s, c: new THREE.Color(pal[i % 8]), ry: -th + (x > 0 ? Math.PI / 2 : -Math.PI / 2) + (this.rnd() - 0.5), ph: this.rnd() * 6, h: 0.95 + this.rnd() * 0.3 };
    });
    this.tmp = new THREE.Object3D(); this.people[0].setColorAt(0, this.spots[0].c); this.update(0, 0);
  }

  update(t, s) {
    if (this.cam) this.dome.position.copy(this.cam.position);
    for (const m of this.parts) m.visible = m.userData.s > s - 135 && m.userData.s < s + this.route.far + 10;
    let n = 0;
    for (const q of this.spots) {
      if (q.s < s - 20 || q.s > s + 170) continue;
      const b = Math.abs(Math.sin(t * 6.8 + q.ph)), o = this.tmp;
      o.position.copy(q.p); o.position.y += b * 0.3; o.rotation.set(0, q.ry + Math.sin(t * 3.4 + q.ph) * 0.5, Math.sin(t * 6.8 + q.ph) * 0.14); o.scale.setScalar(q.h); o.updateMatrix();
      this.people[0].setColorAt(n, q.c); for (const m of this.people) m.setMatrixAt(n, o.matrix);
      n++;
    }
    for (const m of this.people) m.count = n;
    this.people[0].instanceColor.needsUpdate = true;
    for (const m of this.people) m.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.root);
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    for (const x of this.own) x.dispose();
  }
}
