// Builds the whole street for a route: road, shops, lights, crowd, mandap, sky.
import * as THREE from 'three';
import { Kit, MAT } from './kit.js';
import { ROAD_HALF, SIGNS } from './config.js';
import { wayOff, NOSE } from './track.js';
import { makeRng } from './sim.js';
import { signUv, SLOT, frontTextures, roadTexture, dotTexture } from './paint.js';
import { signMat } from './models.js';
import { rough, makeSky, makeSun, skyLight } from './look.js';
import { Leaves, tree, palm, seaMat, wind } from './nature.js';

const CHUNK = 100;
const LIGHTS = ['#ffd23e', '#ff3d8f', '#3dffc0', '#59c7ff', '#ff8a1f'];
const WALLS = ['#c98f86', '#cfa267', '#86a497', '#dccaa6', '#a99ab5', '#b9735a', '#96aebf', '#c4b27f', '#b7c2a4', '#d8b6a2'];
const MARI = ['#ff8a00', '#ffb300', '#ff5a1f'];

export class World {
  constructor(scene, track, route) {
    this.scene = scene; this.track = track; this.route = route;
    this.root = new THREE.Group(); scene.add(this.root); this.parts = [];
    this.rnd = makeRng(route.seed * 31);
    this.v = new THREE.Vector3();
    const [front, frontGlow] = frontTextures();
    this.frontMat = rough(new THREE.MeshLambertMaterial({ map: front, emissiveMap: frontGlow, emissive: '#ffffff', emissiveIntensity: route.id === 'dhaba' ? 0.35 : 0.85, vertexColors: true }));
    this.own = [this.frontMat];
    this.earth = rough(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.5, route.soil || '#6d5a46');
    this.poolMat = new THREE.MeshBasicMaterial({ map: dotTexture(true), color: '#ffb668', vertexColors: false, transparent: true, opacity: route.pool, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.own.push(this.earth, this.poolMat, this.poolMat.map);
    this.light(); this.sky(); this.road(); this.crowdSpots = [];
    for (let s = -100; s < track.L + 100; s += CHUNK) this.chunk(s);
    this.mandap(); this.crowd();
  }

  light() {
    const r = this.route;
    this.scene.fog = new THREE.Fog(r.fog, r.near, r.far);
    this.scene.background = new THREE.Color(r.fog);
    this.sun = makeSun(r.sun[0], r.sun[1] * 1.7, r.sun[2], 44, 0.9);
    this.root.add(new THREE.HemisphereLight(r.hemi[0], r.hemi[1], r.hemi[2] * 0.62), this.sun, this.sun.target);
  }

  sky() {
    const r = this.route, night = r.id === 'marine', day = r.id === 'dhaba';
    this.dome = makeSky(); this.dome.userData.set({ sky: r.sky, fog: r.fog, orb: r.orb, orbC: r.orbC, moon: night ? 1 : 0, stars: day ? 0 : night ? 1 : 0.3, cloud: night ? 0.3 : day ? 0.72 : 0.8, line: day ? 2 : 1, lit: night ? 0.6 : 0.3 });
    this.root.add(this.dome); this.own.push(this.dome.material);
  }
  /** Shadows and reflections, as much as this device can take. */
  finish(renderer, quality) {
    if (!this.env) { this.env = skyLight(renderer, this.dome); this.scene.environment = this.env.texture; this.scene.environmentIntensity = 0.5; this.own.push(this.env); }
    this.sun.userData.quality(quality);
    for (const m of this.parts) { const b = m.material.isMeshBasicMaterial; m.castShadow = !b && quality > 1; m.receiveShadow = !b; }
    for (const m of this.people) m.castShadow = quality > 1;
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
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; this.root.add(m); return m;
  }

  road() {
    const r = this.route, W = ROAD_HALF + 0.4;
    const rt = roadTexture(), rm = rough(new THREE.MeshLambertMaterial({ map: rt, color: r.id === 'marine' ? '#c6cad2' : '#ffffff' }), 0.42); this.own.push(rt, rm);
    this.ribbon(-W, W, 0, 0, rm);
    const sea = r.left === 'sea';
    const cut = (side) => (s) => this.mouth(side, s);
    this.ribbon(-W - 5.2, -W, 0.22, 0.22, MAT.flat, { color: r.walk, cut: cut(-1) }); this.ribbon(W, W + 5.2, 0.22, 0.22, MAT.flat, { color: r.walk, cut: cut(1) });
    const dbl = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); this.own.push(dbl);
    for (const s of [-1, 1]) this.ribbon(s * W, s * W, 0, 0.23, dbl, { color: '#d8ccb0', cut: cut(s) });
    this.ribbon(W + 5.2, W + 130, 0.1, -1.4, this.earth, { color: r.ground });
    if (!sea) this.ribbon(-W - 130, -W - 5.2, -1.4, 0.1, this.earth, { color: r.ground });
    else {
      const water = seaMat(this.dome, { near: 120, far: 760, city: 0.9, deep: '#03101c', shore: '#0f3a44' }); this.own.push(water);
      this.ribbon(-900, -W - 5.2, -3.2, -3.2, water, { step: 8 }); this.ribbon(-W - 5.3, -W - 5.2, -3.5, 0.9, dbl, { color: '#a3a39f', cut: cut(-1) });
    }
    this.track.ways.forEach((w, i) => {
      const o = { way: i + 1, from: w.from, to: w.to }, inner = (s) => Math.abs(wayOff(w, s)) < 22; // the side facing the main road
      this.ribbon(-W, W, -0.02, -0.02, rm, o);
      for (const s of [-1, 1]) {
        const c = s === w.side ? undefined : inner, a = s * W, b = s * (W + (w.lift ? 0.5 : 5.2));
        this.ribbon(Math.min(a, b), Math.max(a, b), 0.22, 0.22, MAT.flat, { ...o, color: w.lift ? '#b9b2a4' : r.walk, cut: c });
        this.ribbon(a, a, -0.02, w.lift ? 0.75 : 0.23, dbl, { ...o, color: '#d8ccb0', cut: c });
        if (w.lift || (sea && w.side < 0)) this.ribbon(b, b, 0.75, -8, dbl, { ...o, color: '#9a9690', cut: c }); // the wall of a flyover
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
    const leaf = new Leaves(), pool = new Kit(true), K = { flat, glow, sign, front, leaf }, v = this.v; this.pools = pool;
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
        at(s, side * 9.3); flat.limb([0, 0, 0], [0, 6.4, 0], 0.09, '#4b3358', 0.06); flat.limb([0, 6.4, 0], [-side * 1.9, 6.9, 0], 0.05, '#4b3358'); glow.ball(0.24, -side * 1.95, 6.8, 0, '#ffe2a0', 1.4, 0.6, 1); this.pool(s, side * 6.9, 0);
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
        at(s, k * 9.1); flat.limb([0, 0, 0], [0, 6.4, 0], 0.09, '#4b3358', 0.06); flat.limb([0, 6.4, 0], [-k * 1.9, 6.9, 0], 0.05, '#4b3358'); glow.ball(0.24, -k * 1.95, 6.8, 0, '#ffe2a0', 1.4, 0.6, 1); this.pool(s, k * 6.8, way);
        if (w.lift) for (let j = 0; j < 12; j++) { at(s + j * 2.5, k * 8.65); glow.ball(0.09, 0, 0.9, 0, LIGHTS[j % 5]); }
      }
    });
    for (const [k, mat] of [[flat, MAT.flat], [glow, MAT.glow], [sign, signMat()], [front, this.frontMat], [leaf], [pool, this.poolMat]]) if (!k.empty) { const m = k.mesh(mat); m.userData.s = s0; this.root.add(m); this.parts.push(m); }
  }

  /** Lamp light lying on the road, following every bend and hump. */
  pool(s, x, way) {
    const R = 7.5, n = 6, k = this.pools, v = this.v, pt = (i, j) => { const a = s + (i / n - 0.5) * 2 * R, b = x + (j / n - 0.5) * 1.7 * R; this.track.place(v, a, b, Math.abs(b) > ROAD_HALF + 0.4 ? 0.26 : 0.04, way); return [v.x, v.y, v.z, i / n, j / n]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)]; for (const t of [0, 1, 2, 0, 2, 3]) { const p = q[t]; k.pos.push(p[0], p[1], p[2]); k.nor.push(0, 1, 0); k.col.push(1, 1, 1); k.uv.push(p[3], p[4]); } } k.hasUv = true;
  }

  shop({ flat, glow, sign, front, leaf }, at, s, side, kind, way = 0, scale = 1) {
    const rnd = this.rnd, city = kind === 'city', dh = kind === 'dhaba';
    const w = 9 + rnd() * 4.5, floors = dh ? 1 : city ? 4 + Math.floor(rnd() * 8) : 2 + Math.floor(rnd() * 3), d = 8 + rnd() * 3;
    const wall = WALLS[Math.floor(rnd() * WALLS.length)], col = Math.floor(rnd() * 4), h = floors * 3.3, base = 3.9;
    at(s + w / 2 / scale, side * (ROAD_HALF + 6.2), 0, side * -Math.PI / 2); // local +Z now points at the road
    flat.box(w, base, d, 0, base / 2, -d / 2, wall);
    if (!dh) front.box(w, h, d, 0, base + h / 2, -d / 2, wall, 0, 0, 0, (u, y, nx, ny) => (Math.abs(ny) > 0.5 ? [0.001, 0.02] : [(col + 0.01 + u * 0.98) / 4, y * (floors / 4)]));
    flat.box(w + 0.4, 0.35, d + 0.4, 0, base + (dh ? 0 : h) + 0.15, -d / 2, '#fff0d6');
    if (!dh && !city) for (let i = 0; i < 5; i++) flat.ball(0.38, -w / 2 + 0.6 + (i * (w - 1.2)) / 4, base + h + 0.5, 0, '#fff0d6', 1, 1.2, 0.6);
    if (!dh && rnd() < 0.55) { const x = (rnd() - 0.5) * w * 0.6, z = -2 - rnd() * 3, y = base + h + 0.3; flat.cyl(0.75, 0.8, 1.5, x, y + 1.05, z, '#23232a', 0, 0, 0, 12); flat.cyl(0.3, 0.75, 0.25, x, y + 1.92, z, '#2b2b33', 0, 0, 0, 12); for (const q of [-0.5, 0.5]) flat.box(0.12, 0.35, 1, x + q, y + 0.15, z, '#8b8378'); } // water tank on the roof
    if (!dh) for (let f = 0; f < floors; f++) if (rnd() < 0.34) { const x = [-0.33, 0, 0.33][Math.floor(rnd() * 3)] * w; flat.box(0.95, 0.62, 0.42, x + 0.5, base + f * 3.3 + 0.55, 0.22, '#d8d6cf'); flat.cyl(0.22, 0.22, 0.03, x + 0.38, base + f * 3.3 + 0.55, 0.44, '#77797c', Math.PI / 2); } // air conditioners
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
    if (rnd() < (city ? 0.3 : 0.24)) { const side2 = w / 2 + 2.2; tree(flat, leaf, rnd, side2, 1.2, 0.95 + rnd() * 0.3, rnd() < 0.35 ? 'ashoka' : 'neem'); return w + 4.6; } // a neem squeezed between two houses
    return w + 0.35;
  }

  cart(flat, glow, x, z) {
    flat.box(1.9, 0.5, 1.1, x, 0.95, z, '#c4161c'); flat.box(2.0, 0.08, 1.2, x, 1.22, z, '#ffd23e'); for (const a of [-0.7, 0.7]) { flat.cyl(0.32, 0.32, 0.08, x + a, 0.5, z + 0.6, '#2a1330', Math.PI / 2, 0, 0, 12); flat.limb([x + a * 1.25, 1.2, z], [x + a * 1.25, 2.5, z], 0.04, '#ddd'); }
    for (let i = 0; i < 6; i++) flat.box(0.36, 0.06, 1.5, x - 0.9 + i * 0.36, 2.55, z, i % 2 ? '#fff3dc' : '#d6006e'); for (let i = 0; i < 8; i++) flat.ball(0.15, x - 0.7 + i * 0.2, 1.38, z + (i % 2 ? 0.2 : -0.2), '#e8ad55'); glow.ball(0.12, x, 2.35, z, '#fff0b0');
  }

  field({ flat, glow, leaf }, at, s, side) {
    const rnd = this.rnd; at(s + 8, side * 16, 0, side * -Math.PI / 2);
    tree(flat, leaf, rnd, rnd() * 4 - 2, -0.5, 1.0 + rnd() * 0.5, ['mango', 'mango', 'neem'][Math.floor(rnd() * 3)]);
    for (let r = 0; r < 13; r++) { const z = -3.2 - r * (1.25 + r * 0.11); for (let i = 0; i < 9; i++) leaf.stand(-7.6 + i * 1.9 + rnd() * 0.7, -0.1 - r * 0.05, z - rnd(), 2.3, 1.25 + rnd() * 0.35, (rnd() - 0.5) * 0.7, ['#ffffff', '#f1eedb', '#e2e6c8'][i % 3], 'mustard'); }
    for (let i = 0; i < 16; i++) leaf.stand(-8 + rnd() * 16.5, 0.05, 2.6 - rnd() * 5, 1.1 + rnd() * 0.7, 0.35 + rnd() * 0.45, rnd() * 3, '#f2ecd0', 'grass', 0.04);
    if (rnd() < 0.28) { flat.cyl(1.5, 1.7, 2, 3, 1, -3, '#c39a52', 0, 0, 0, 14); flat.cone(1.9, 1.7, 3, 2.8, -3, '#a57a38', 0, 0, 0, 14); for (let i = 0; i < 22; i++) leaf.stand(3 + Math.cos(i) * 1.75, 0.1 + (i % 3) * 0.6, -3 + Math.sin(i) * 1.75, 1, 0.9, i + 1.57, '#ffe2a0', 'grass', 0.01); }
    if (rnd() < 0.2) { flat.box(5, 3, 4, -3, 1.5, -9, '#d8c4a2'); flat.cone(4.1, 1.9, -3, 3.9, -9, '#9a4f31', 0, Math.PI / 4, 0, 4); glow.box(0.9, 0.9, 0.05, -3, 1.8, -6.98, '#ffcf80'); }
    if (rnd() < 0.3) this.crowdSpots.push([s + 6, side * (10 + rnd() * 2)]);
    return 16.5;
  }

  seaside({ flat, glow, leaf }, at, s, side) {
    const rnd = this.rnd; at(s + 4, side * 11.6, 0.2, side * -Math.PI / 2);
    palm(flat, leaf, rnd, 0, 0, 6.2 + rnd() * 1.8);
    for (let i = 0; i < 7; i++) glow.ball(0.07, Math.sin(i * 1.9) * 0.26, 0.5 + i * 0.36, Math.cos(i * 1.9) * 0.24, LIGHTS[i % 5]);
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
    if (this.cam) this.dome.position.copy(this.cam.position); this.dome.userData.u.t.value = wind.value = t;
    this.track.place(this.v, s + 24, 0); this.sun.userData.aim(this.v.x, this.v.y, this.v.z);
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
