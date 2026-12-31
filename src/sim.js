// The rules of the race. No drawing in here, so whole races can run in Node (see test/balance.mjs).
// Everything lives in road space: s = metres along the road, x = metres right of the centre, y = height.
import { ROAD_HALF, LANES, CHARS, LEVELS, ITEMS, TRAFFIC, HOLD_TIME, BLOCKS } from './config.js';
import { wayOff, NOSE, APART } from './track.js';

export const BASE_SPEED = 30;
const EDGE = ROAD_HALF - 0.7;
const STAGE = 60; // nobody may attack this close to the mandap
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted(table, rnd) {
  const keys = Object.keys(table);
  let r = rnd() * keys.reduce((n, k) => n + table[k].weight, 0);
  for (const k of keys) if ((r -= table[k].weight) <= 0) return k;
  return keys[0];
}

// Nothing turns by itself. How hard bends and side roads carry off a rider who does not steer.
const BEND = 0.42, SWERVE = 0.5;
const KERB = 0.5; // seconds of scraping along the footpath before a fall; faster when steering into it

export class Sim {
  /** curveAt(s) returns the road's bend (radians per metre) so corners push riders outward. */
  constructor({ route, mode = 'race', level = 'mid', char = 'dulha', seed = 1, curveAt = () => 0 }) {
    this.route = route;
    this.mode = mode;
    this.level = LEVELS.find((l) => l.id === level) || LEVELS[1];
    this.rnd = makeRng(seed);
    this.curveAt = curveAt;
    this.L = mode === 'hold' ? 4600 : route.length;
    this.ways = mode === 'race' ? route.ways : []; // `way` on anything: 0 = main road, 1.. = side road
    this.t = 0;
    this.phase = 'grid';
    this.events = [];
    this.traffic = [];
    this.shots = [];
    this.puddles = [];
    this.nextId = 1;
    this.result = null;
    this.stuckT = 0;

    const order = [CHARS.find((c) => c.id === char), ...CHARS.filter((c) => c.id !== char)];
    const slots = [[0, 0], [-5, 5], [5, 5], [-2.6, 10], [2.6, 10], [0, 15]];
    this.riders = order.map((c, i) => ({
      id: i, char: c, isPlayer: i === 0, way: 0, x: slots[i][0], s: 20 + slots[i][1], y: 0, vy: 0, v: 0, vx: 0, steer: 0,
      hp: 2, hpT: 0, state: 'ride', downT: 0, invT: 0, boostT: 0, shieldT: 0, blindT: 0, slipT: 0, tripT: 0, redT: 0, josh: 0.35,
      kerbT: 0, weapon: null, uses: 0, atkCd: 0, atkT: 0, atkSide: 1, hold: 0, score: 0, streak: 0, streakT: 0, kos: 0,
      ai: { think: this.rnd() * 0.2, gx: slots[i][0], mood: 0.8 + this.rnd() * 0.4, wander: this.rnd() * 9 },
    }));
    this.player = this.riders[0];
    this.garland = { way: 0, state: 'road', s: mode === 'hold' ? 260 : 520, x: (this.rnd() * 2 - 1) * 4, holder: null };

    this.pickups = [];
    for (let s = 150; s < this.L - 150; s += 120 + this.rnd() * 50) {
      const n = 2 + (this.rnd() < 0.55 ? 1 : 0);
      const x0 = -5 + this.rnd() * (10 - (n - 1) * 3.4);
      for (let k = 0; k < n; k++) this.pickups.push({ s, x: x0 + k * 3.4, type: pickWeighted(ITEMS, this.rnd), offT: 0 });
    }
    this.statics = [];
    for (let s = 230; s < this.L - 200; s += 95 + this.rnd() * 120) {
      this.statics.push({ s, x: LANES[Math.floor(this.rnd() * 4)], type: this.rnd() < 0.42 ? 'ramp' : 'hole' });
    }
    this.addWays();
    this.nextTraffic = [170, ...this.ways.map((w) => w.from + 70)];
  }

  /** What lies on the side roads, and the roadblocks everywhere. */
  addWays() {
    const block = (way, s) => {
      const k = Math.floor(this.rnd() * 3), kind = Object.keys(BLOCKS)[Math.floor(this.rnd() * 3)];
      const b = { type: 'block', kind, way, s, x: [-3.3, 3.3, 0][k], hw: k === 2 ? 3 : 4.7, gap: [4.7, -4.7, this.rnd() < 0.5 ? 5.6 : -5.6][k] };
      const clear = (o) => (o.way || 0) !== way || o.s < s - 26 || o.s > s + 9; // room to see it and to get round it
      this.statics = this.statics.filter(clear); this.pickups = this.pickups.filter(clear); this.statics.push(b);
      if (this.rnd() < 0.4) this.statics.push({ type: 'ramp', way, s: s - 13, x: b.x + (this.rnd() - 0.5) * 2 }); // or fly over it
    };
    this.ways.forEach((w, i) => {
      const way = i + 1, a = w.from + 90, z = w.to - 90;
      for (let s = a; s < z; s += 105 / w.loot) for (let k = 0, x0 = -5 + this.rnd() * 6; k < 2; k++) this.pickups.push({ s, way, x: x0 + k * 3.4, type: pickWeighted(ITEMS, this.rnd), offT: 0 });
      for (let s = a + 30; s < z; s += 110 + this.rnd() * 80) this.statics.push({ s, way, x: LANES[Math.floor(this.rnd() * 4)], type: this.rnd() < 0.42 ? 'ramp' : 'hole' });
      for (let k = 0; k < w.blocks; k++) block(way, a + 40 + ((k + 0.3 + this.rnd() * 0.4) * (z - a - 60)) / w.blocks);
    });
    if (!this.ways.length) return;
    const forks = [...new Set(this.ways.map((w) => w.from))];
    for (const f of forks) { const to = this.ways.find((w) => w.from === f).to; block(0, f + (to - f) * (0.4 + this.rnd() * 0.25)); }
    block(0, this.L - 330 - this.rnd() * 60);
  }

  off(way, s) { return way ? wayOff(this.ways[way - 1], s) : 0; }
  /** Where o is across the road, seen from the road r is on. The same number as o.x when both are on one road. */
  rel(o, r) { return (o.way || 0) === (r.way || 0) ? o.x : o.x + this.off(o.way, o.s) - this.off(r.way, o.s); }
  /** The road that `way` leads to at s: side roads end, and the main road goes on. */
  wayAt(way, s) { const w = way && this.ways[way - 1]; return w && s > w.from && s < w.to ? way : 0; }
  /** The side roads that leave at the next fork, if it starts within `far` metres. Counts until the roads have parted. */
  fork(s, far) {
    const from = Math.min(...this.ways.map((w) => (w.from + NOSE >= s ? w.from : Infinity)));
    return from - s <= far ? { from, left: this.ways.findIndex((w) => w.from === from && w.side < 0) + 1, right: this.ways.findIndex((w) => w.from === from && w.side > 0) + 1 } : null;
  }
  /** Which road a rider at x is heading for right now: only for the signs, nobody is steered. */
  heading(f, r) {
    const k = clamp((r.s - f.from) / NOSE, 0, 1), edge = 5 + 4.5 * k;
    return r.x > edge ? f.right : r.x < -edge ? f.left : 0;
  }
  /** The kerbs left and right of a rider. Where roads split or join there is no kerb between them. `soft`: open road, not a footpath. */
  kerbs(r) {
    let lo = -EDGE, hi = EDGE, soft = 0;
    if (!this.ways.length) return { lo, hi, soft };
    this.ways.forEach((w, i) => {
      const d = this.off(i + 1, r.s), entry = r.s < w.from + NOSE;
      if (!d || Math.abs(d) >= APART * 0.4) return;
      if (r.way === i + 1) { if (w.side > 0) lo = Math.min(lo, -d - EDGE); else hi = Math.max(hi, -d + EDGE); }
      else if (!r.way && entry) { if (w.side > 0) hi = Math.max(hi, d + EDGE); else lo = Math.min(lo, d - EDGE); }
      else if (!r.way) soft = w.side;
    });
    return { lo, hi, soft };
  }
  /** How fast (m/s) the road slides away under a rider who does not steer. */
  drift(r) {
    const w = r.way && this.ways[r.way - 1];
    return -this.curveAt(r.s) * r.v * r.v * BEND - (w ? ((wayOff(w, r.s + 1) - wayOff(w, r.s - 1)) / 2) * r.v * SWERVE : 0);
  }
  /** Moves a rider along the road. At the nose their own position decides which road they are on. */
  go(r, ds) {
    const s0 = r.s, w = r.way && this.ways[r.way - 1];
    r.s += ds * (w ? w.pace : 1);
    if (w && r.s >= w.to) r.way = 0;
    if (r.way || !this.ways.length) return;
    const f = this.fork(s0, 5); if (!f || r.s <= f.from + NOSE) return;
    const way = r.x > 0 ? f.right : f.left, d = this.off(way, r.s);
    if (way && Math.abs(r.x) > Math.abs(d) / 2) { r.way = way; r.x -= d; }
    const over = Math.abs(r.x) - EDGE, hitNose = way && over > 0.45 && Math.sign(r.x) === (r.way ? -Math.sign(d) : Math.sign(d));
    r.x = clamp(r.x, -EDGE, EDGE);
    this.emit('way', { r, way: r.way });
    if (hitNose && r.state === 'ride' && r.invT <= 0 && r.shieldT <= 0) { this.emit('blocked', { r }); this.fell(null, r, 'crash'); }
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  drain() { const e = this.events; this.events = []; return e; }
  get holder() { return this.garland.holder; }
  start() { this.phase = 'race'; for (const r of this.riders) r.v = 8; }
  get timeLeft() { return Math.max(0, HOLD_TIME - this.t); }

  step(dt, input = {}) {
    if (this.phase !== 'race') return;
    this.t += dt;
    this.stepTraffic(dt);
    for (const r of this.riders) this.stepRider(r, dt, r.isPlayer && !r.auto ? input : this.think(r, dt));
    this.separate();
    this.stepShots(dt);
    this.stepGarland(dt);
    for (const p of this.pickups) if (p.offT > 0) p.offT -= dt;
    if (this.mode === 'hold' && this.t >= HOLD_TIME) {
      this.finish([...this.riders].sort((a, b) => b.hold - a.hold || b.score - a.score)[0]);
    }
  }

  // ---------- riders ----------
  stepRider(r, dt, input) {
    for (const k of ['invT', 'boostT', 'shieldT', 'blindT', 'slipT', 'tripT', 'redT', 'atkCd', 'atkT', 'streakT']) if (r[k] > 0) r[k] = Math.max(0, r[k] - dt);
    if (!r.streakT) r.streak = 0;
    if (r.hp < 2 && (r.hpT += dt) > 4) { r.hp = 2; r.hpT = 0; }

    if (r.state === 'down') {
      r.v = Math.max(0, r.v - 26 * dt);
      this.go(r, r.v * dt);
      r.y = Math.max(0, r.y + r.vy * dt); r.vy -= 25 * dt;
      if ((r.downT -= dt) <= 0) {
        r.state = 'ride'; r.v = 10; r.vx = 0; r.hp = 2; r.invT = 1.6; r.y = 0;
        const k = this.kerbs(r); r.x = clamp(r.x * 0.6, k.lo, k.hi); r.kerbT = 0;
        this.emit('up', { r });
      }
      return;
    }

    const holding = this.holder === r;
    let top = BASE_SPEED * r.char.speed * (holding ? 0.95 : 1) * (input.pace || 1);
    if (input.boost && r.josh > 0.02) { r.josh = Math.max(0, r.josh - dt * 0.34); r.boostT = Math.max(r.boostT, 0.12); }
    if (r.boostT > 0) top *= 1.32;
    if (r.tripT > 0) top *= 1.24;
    if (r.slipT > 0) top *= 0.55;
    if (r.kerbT > 0) top *= 0.78;
    if (input.brake) top *= 0.35;
    // Riders far ahead of the varmala ease off, so camping at the finish is pointless.
    if (this.mode === 'race' && !holding && r.s > this.refS() + 90) top *= 0.72;
    const rate = r.v < top ? (r.boostT > 0 ? 2.6 : 0.85) : input.brake ? 2.4 : 1.5;
    r.v += (top - r.v) * (1 - Math.exp(-rate * dt));

    let steer = clamp(input.steer || 0, -1, 1);
    if (r.slipT > 0) steer = steer * 0.25 + Math.sin(this.t * 13 + r.id) * 0.8;
    if (r.tripT > 0) steer = clamp(steer * 0.9 + Math.sin(this.t * 3.1 + r.id) * 0.5, -1, 1); // bhaang drives too
    r.steer += (steer - r.steer) * (1 - Math.exp(-11 * dt));
    const lat = r.steer * 11.5 * r.char.grip * clamp(r.v / 14, 0.25, 1);
    r.vx += (lat - r.vx) * (1 - Math.exp(-9 * dt));
    const side = r.vx + this.drift(r), kerb = this.kerbs(r), want = r.x + side * dt;
    r.x = clamp(want, kerb.lo, kerb.hi);
    if (want !== r.x && Math.sign(want) !== kerb.soft && r.y < 0.4) { // on the footpath
      if (!r.kerbT) this.emit('kerb', { r });
      r.kerbT += dt * (0.6 + Math.abs(side) / 8);
      if (r.kerbT > KERB && r.invT <= 0 && r.shieldT <= 0) { r.kerbT = 0; this.emit('footpath', { r }); this.fell(null, r, 'crash'); return; }
    } else r.kerbT = Math.max(0, r.kerbT - dt * 1.5);

    const s0 = r.s;
    this.go(r, r.v * dt);
    if (r.y > 0 || r.vy > 0) {
      r.y += r.vy * dt; r.vy -= 24 * dt;
      if (r.y <= 0) { r.y = 0; r.vy = 0; this.emit('land', { r }); }
    }
    if (holding) { r.hold += dt; r.score += 11 * dt; }

    if (this.mode === 'race') {
      if (holding && r.s >= this.L) return this.finish(r);
      if (!holding && r.s > this.L - 14) { r.s = this.L - 14; r.v = 0; if (!r.waited) { r.waited = true; this.emit('wait', { r }); } }
    } else if (r.s > this.L) r.s = this.L;

    if (input.attack && r.atkCd <= 0) this.attack(r);
    this.touchRoadThings(r, s0);
    this.touchTraffic(r, s0);
  }

  refS() { return this.holder ? this.holder.s : this.garland.s; }

  touchRoadThings(r, s0) {
    for (const p of this.pickups) {
      if (p.offT > 0 || p.s < s0 - 1.3 || p.s > r.s + 1.3 || Math.abs(this.rel(p, r) - r.x) > 1.5 || r.y > 2.4) continue;
      if (ITEMS[p.type].kind === 'weapon' && r.weapon && !r.isPlayer) continue;
      p.offT = 2.5;
      this.take(r, p.type);
    }
    for (const o of this.statics) {
      if (o.s <= s0 || o.s > r.s) continue;
      const dx = Math.abs(this.rel(o, r) - r.x);
      if (o.type === 'block') {
        if (o.gone || dx > o.hw + 0.4 || r.y > 1 || r.invT > 0) continue;
        if (r.shieldT > 0) { o.gone = true; r.score += 101; this.emit('smash', { r, o }); continue; }
        this.emit('blocked', { r, o }); this.fell(null, r, 'crash'); return;
      }
      if (dx > 1.5 || r.y > 0.2) continue;
      if (o.type === 'ramp') { r.vy = 8.5; r.y = 0.05; r.josh = Math.min(1, r.josh + 0.12); this.emit('jump', { r }); }
      else if (r.shieldT <= 0) { r.v *= 0.72; r.vy = 2.6; r.y = 0.02; this.emit('hole', { r }); }
    }
    for (const q of this.puddles) {
      if (q.owner === r && this.t - q.t0 < 1.5) continue;
      if (q.kind === 'smoke') { this.touchSmoke(q, r); continue; }
      if (Math.abs(q.s - r.s) > 2 || Math.abs(this.rel(q, r) - r.x) > 2.1 || r.y > 0.4 || r.shieldT > 0 || r.invT > 0 || r.slipT > 0) continue;
      r.slipT = 1.3;
      this.hit(q.owner, r, 1, 'gulab');
    }
  }

  touchSmoke(q, r) {
    if (q.owner === r || q.got.includes(r.id) || Math.abs(q.s - r.s) > 4 || Math.abs(this.rel(q, r) - r.x) > 3.4 || r.y > 2 || r.shieldT > 0 || r.invT > 0) return;
    q.got.push(r.id); r.blindT = Math.max(r.blindT, 1.5); r.v *= 0.8; q.owner.score += 51;
    this.emit('smoked', { r, by: q.owner });
  }

  take(r, type) {
    const it = ITEMS[type];
    if (it.kind === 'weapon') { r.weapon = type; r.uses = it.uses; }
    if (type === 'golgappa') r.boostT = 2.6;
    if (type === 'kavach') { r.shieldT = 5; r.slipT = r.blindT = 0; }
    if (type === 'bhaang') r.tripT = 4;
    if (type === 'chai') r.josh = 1;
    if (type === 'selfie' && r.shieldT <= 0) r.blindT = 1.7;
    this.emit('pickup', { r, item: type });
  }

  touchTraffic(r, s0) {
    for (const c of this.traffic) {
      if (c.flung) continue;
      const d = TRAFFIC[c.kind];
      const ds = c.s - r.s, dx = this.rel(c, r) - r.x, reach = d.hl + 0.9, wide = d.hw + 0.42;
      if (Math.abs(ds) < reach && Math.abs(dx) < wide && r.y < 1.7) {
        if (r.shieldT > 0) { c.flung = 0.01; c.side = dx >= 0 ? 1 : -1; r.score += 101; this.emit('fling', { r, c }); continue; }
        if (r.invT > 0) continue;
        if (wide - Math.abs(dx) < 0.38 || (Math.abs(ds) > reach - 0.6 && ds < 0)) { // just a scrape
          const k = this.kerbs(r); r.x = clamp(r.x + dx - Math.sign(dx || 1) * (wide + 0.02), k.lo, k.hi);
          if (!(c.scraped === r.id)) { c.scraped = r.id; r.v *= 0.86; this.emit('scrape', { r }); }
          continue;
        }
        this.emit('crash', { r, c });
        this.fell(null, r, 'crash');
        return;
      }
      const was = c.ps - s0;
      if (was > 0 && ds <= 0 && Math.abs(dx) < wide + 1.25 && r.v > 18 && r.invT <= 0) {
        r.josh = Math.min(1, r.josh + 0.16); r.score += 51;
        this.emit('near', { r, c });
      }
    }
  }

  separate() {
    const R = this.riders;
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
      const a = R[i], b = R[j];
      if (a.state !== 'ride' || b.state !== 'ride') continue;
      const dx = this.rel(b, a) - a.x;
      if (Math.abs(b.s - a.s) > 1.9 || Math.abs(dx) > 1.25 || Math.abs(a.y - b.y) > 1) continue;
      const push = (1.25 - Math.abs(dx)) * 0.25 * (dx >= 0 ? 1 : -1);
      const ka = this.kerbs(a), kb = this.kerbs(b); a.x = clamp(a.x - push, ka.lo, ka.hi); b.x = clamp(b.x + push, kb.lo, kb.hi);
    }
  }

  // ---------- fighting ----------
  canFight(r) { return this.mode === 'hold' || r.s < this.L - STAGE; }

  target(r, ahead, behind, wide) {
    let best = null, bd = 1e9;
    for (const o of this.riders) {
      if (o === r || o.state !== 'ride' || o.invT > 0 || !this.canFight(o)) continue;
      const ds = o.s - r.s, dx = this.rel(o, r) - r.x;
      if (ds > ahead || ds < -behind || Math.abs(dx) > wide) continue;
      const d = Math.abs(ds) + Math.abs(dx) - (this.holder === o ? 4 : 0);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  attack(r) {
    if (!this.canFight(r)) { this.emit('truce', { r }); return; }
    const w = r.weapon;
    r.atkT = 0.34; r.atkCd = 0.55;
    if (w === 'chappal') {
      const t = this.target(r, 85, -3, 20);
      this.shots.push({ id: this.nextId++, owner: r, target: t, way: r.way, s: r.s + 1.5, x: r.x, y: 1.4 + r.y, v: r.v + 30, life: 3 });
      this.emit('throw', { r });
    } else if (w === 'gulab') {
      this.puddles.push({ id: this.nextId++, owner: r, way: r.way, s: r.s - 3, x: r.x, t0: this.t });
      this.emit('drop', { r });
    } else if (w === 'gutkha') {
      const t = this.target(r, 18, -1, 4.5);
      this.emit('spit', { r, t });
      if (t) { if (t.shieldT <= 0) { t.blindT = Math.max(t.blindT, 1.5); t.redT = 5; } this.hit(r, t, 1, 'gutkha'); }
    } else if (w === 'sutta') {
      this.puddles.push({ id: this.nextId++, kind: 'smoke', got: [], owner: r, way: r.way, s: r.s - 5, x: r.x, t0: this.t });
      r.v *= 0.93; // the smoker coughs too
      this.emit('puff', { r });
    } else if (w === 'bass') {
      this.emit('bass', { r });
      for (const o of this.riders) {
        if (o !== r && o.state === 'ride' && Math.abs(o.s - r.s) < 20 && Math.abs(this.rel(o, r) - r.x) < 20 && this.canFight(o)) this.hit(r, o, 2, 'bass');
      }
      for (const c of this.traffic) if (Math.abs(c.s - r.s) < 17 && Math.abs(this.rel(c, r) - r.x) < 18 && !c.flung) { c.flung = 0.01; c.side = this.rel(c, r) >= r.x ? 1 : -1; }
    } else {
      const far = w === 'belan';
      const t = this.target(r, far ? 6 : 4.2, far ? 3.6 : 3, far ? 4.2 : 3.4);
      if (t) r.atkSide = this.rel(t, r) >= r.x ? 1 : -1;
      this.emit('swing', { r, w });
      if (t) this.hit(r, t, far ? 2 : 1, far ? 'belan' : 'slap');
      else { this.emit('miss', { r, w }); if (far) return; } // a missed belan is not used up
    }
    if (w && --r.uses <= 0) { r.weapon = null; r.uses = 0; }
  }

  hit(by, r, dmg, how) {
    if (r.state !== 'ride' || r.invT > 0) return;
    if (r.shieldT > 0) { this.emit('block', { r, by }); return; }
    // Heavy hitters sometimes fell a rider with a single slap.
    if (how === 'slap' && this.rnd() < (by.char.power - 0.85) * 0.7) dmg = 2;
    r.hp -= dmg; r.hpT = 0;
    if (by) { by.score += 101; by.josh = Math.min(1, by.josh + 0.14); by.streak++; by.streakT = 7; }
    const ko = r.hp <= 0;
    this.emit('hit', { by, r, how, ko });
    if (ko) this.fell(by, r, how);
    else { r.v *= 0.7; if (by) { const away = r.x >= this.rel(by, r) ? 1 : -1; r.vx = away * 9; } }
  }

  fell(by, r, how) {
    const had = this.holder === r;
    r.state = 'down'; r.downT = r.isPlayer ? 1.7 : 2.1; r.vy = 6; r.y = 0.1; r.v *= 0.75;
    r.weapon = null; r.uses = 0; r.boostT = r.slipT = r.blindT = 0;
    if (by) { by.score += 251; by.kos++; }
    this.emit('down', { r, by, how });
    if (!had) return;
    if (by && (how === 'slap' || how === 'belan')) this.give(by, r);
    else {
      const g = this.garland;
      g.holder = null; g.state = 'road';
      g.s = r.s + 45; g.way = this.wayAt(r.way, g.s); g.x = (this.rnd() * 2 - 1) * 4.5;
      this.emit('dropped', { r });
      if (this.mode === 'race' && g.s > this.L - 220) this.giveNearest(r.s, r);
    }
  }

  give(r, from = null) {
    this.garland.state = 'held'; this.garland.holder = r; this.stuckT = 0;
    r.score += 501; r.invT = Math.max(r.invT, 0.9);
    this.emit('garland', { r, from });
  }

  giveNearest(s, not) {
    const free = this.riders.filter((r) => r.state === 'ride' && r !== not).sort((a, b) => Math.abs(a.s - s) - Math.abs(b.s - s));
    if (free[0]) { this.emit('monkey', { to: free[0] }); this.give(free[0]); }
  }

  stepShots(dt) {
    for (const k of this.shots) {
      k.life -= dt;
      const t = k.target;
      if (t && t.state === 'ride') {
        k.v = Math.max(k.v, t.v + 22);
        k.x += clamp(this.rel(t, k) - k.x, -16 * dt, 16 * dt);
        k.s += k.v * dt;
        if (k.s >= t.s - 0.8) { k.life = 0; this.hit(k.owner, t, 2, 'chappal'); }
      } else k.s += k.v * dt;
      k.way = this.wayAt(k.way, k.s);
    }
    this.shots = this.shots.filter((k) => k.life > 0);
    this.puddles = this.puddles.filter((q) => this.t - q.t0 < (q.kind === 'smoke' ? 6 : 11));
  }

  stepGarland(dt) {
    const g = this.garland;
    if (g.holder) { g.s = g.holder.s; g.x = g.holder.x; g.way = g.holder.way; return; }
    let best = null, bd = 9;
    for (const r of this.riders) {
      if (r.state !== 'ride') continue;
      const d = Math.abs(this.rel(g, r) - r.x);
      if (r.s >= g.s - 1.4 && r.s - r.v * dt <= g.s + 1.6 && d < 1.9 && r.y < 3 && d < bd) { bd = d; best = r; }
    }
    if (best) return this.give(best);
    // Everyone rode past it: the monkey carries it back in front of the pack.
    const up = this.riders.filter((r) => r.state === 'ride');
    this.stuckT = up.length && up.every((r) => r.s > g.s + 8) ? this.stuckT + dt : 0;
    if (this.stuckT > 0.8) {
      this.stuckT = 0;
      const first = up.reduce((a, b) => (b.s > a.s ? b : a)), lead = first.s;
      if (this.mode === 'race' && lead > this.L - 260) return this.giveNearest(g.s, null);
      g.s = lead + 110; g.way = this.wayAt(first.way, g.s); g.x = (this.rnd() * 2 - 1) * 4.5;
      this.emit('monkey', { to: null });
    }
  }

  finish(r) {
    if (this.phase === 'done') return;
    this.phase = 'done';
    r.score += 2100;
    // How long after the winner each of the others would have reached the mandap at their own speed.
    if (this.mode === 'race') for (const o of this.riders) o.late = o === r ? 0 : Math.max(0, this.L - 14 - o.s) / (BASE_SPEED * o.char.speed * 0.9) + (o.state === 'down' ? o.downT : 0);
    const rest = this.riders.filter((o) => o !== r).sort((a, b) => (this.mode === 'hold' ? b.hold - a.hold : a.late - b.late) || b.score - a.score);
    this.result = [r, ...rest];
    this.emit('finish', { r });
  }

  // ---------- traffic ----------
  stepTraffic(dt) {
    const from = this.player.s - 70, to = this.player.s + 290;
    this.nextTraffic.forEach((next, way) => {
     const w = way && this.ways[way - 1], end = w ? w.to - 60 : this.L - 90, busy = w ? w.traffic : 1;
     while (busy && this.nextTraffic[way] < to && this.nextTraffic[way] < end) {
      const s = this.nextTraffic[way];
      const kind = pickWeighted(TRAFFIC, this.rnd), d = TRAFFIC[kind];
      const lane = Math.floor(this.rnd() * 4), oncoming = lane >= 2 && kind !== 'cow';
      const x = kind === 'cow' ? this.rnd() * 13 - 6.5 : LANES[lane] + (this.rnd() - 0.5) * 0.8;
      this.traffic.push({
        id: this.nextId++, kind, way, s: oncoming ? s + 40 : s, ps: s, x, dir: oncoming ? -1 : 1,
        v: kind === 'cow' ? 0 : d.v * (0.85 + this.rnd() * 0.3), vx: kind === 'cow' ? (this.rnd() < 0.5 ? -d.v : d.v) : 0,
        flung: 0, side: 1, look: Math.floor(this.rnd() * 4), scraped: -1,
      });
      const ramp = 1.6 - 0.75 * Math.min(1, s / (this.L * 0.6)); // the road fills up as the race goes on
      this.nextTraffic[way] += (20 + this.rnd() * 26) * ramp / this.route.traffic / busy;
     }
    });
    for (const c of this.traffic) {
      c.ps = c.s;
      if (c.flung) { c.flung += dt; c.s += 20 * dt; c.x += c.side * 15 * dt; continue; }
      c.s += c.v * c.dir * dt; c.way = this.wayAt(c.way, c.s);
      for (const b of this.statics) { // squeeze through the gap in a roadblock like everybody else
        const ahead = (b.s - c.s) * c.dir;
        if (b.type === 'block' && !b.gone && b.way === c.way && ahead > -6 && ahead < 45 && Math.abs(c.x - b.x) < b.hw + TRAFFIC[c.kind].hw + 0.2) c.x += Math.sign(b.gap - c.x) * 7 * dt;
      }
      c.x += c.vx * dt;
      if (Math.abs(c.x) > 7) c.vx = -Math.sign(c.x) * Math.abs(c.vx);
      if (c.kind === 'cow') continue;
      for (const o of this.traffic) { // no driving through each other
        if (o === c || o.dir !== c.dir || o.flung || Math.abs(this.rel(o, c) - c.x) > 1.8) continue;
        const gap = (o.s - c.s) * c.dir;
        if (gap > 0 && gap < TRAFFIC[o.kind].hl + TRAFFIC[c.kind].hl + 3) c.v = Math.min(c.v, o.v);
      }
    }
    this.traffic = this.traffic.filter((c) => c.s > from && c.flung < 1.6 && c.s < this.L - 40);
  }

  // ---------- rival brains ----------
  think(r, dt) {
    const a = r.ai, g = this.garland, h = this.holder, lv = r.isPlayer ? LEVELS[1] : this.level;
    const out = { steer: 0, pace: lv.pace };
    const holderGap = h && h !== r ? h.s - r.s : null;

    // Pace: stay near the action, and near the player so the race stays close.
    if (!r.isPlayer) {
      const d = r.s - this.player.s;
      out.pace *= d < 0 ? 1 + Math.min(0.14, -d / 700) : 1 - Math.min(0.13, d / 900);
      if (h === r) out.pace *= 0.985;
    }
    if (holderGap !== null && holderGap < -6 && this.mode === 'race' && r.s < this.L - 80) out.pace *= holderGap < -25 ? 0.62 : 0.86;
    if (holderGap !== null && holderGap < -6 && this.mode === 'hold') out.pace *= 0.75;
    if (g.state === 'road' && g.s < r.s - 8) out.pace *= 0.7;

    if ((a.think -= dt) <= 0) {
      a.think = 0.1 + this.rnd() * 0.08;
      let goal = Math.sin(this.t * 0.35 + a.wander) * 4.5, pull = 0.12;
      const fk = r.way ? null : this.fork(r.s, 190);
      if (fk && a.fork !== fk.from) { a.fork = fk.from; a.turn = this.choose(r, fk); }
      const gx = this.rel(g, r), hx = h ? this.rel(h, r) : 0;
      if (fk && fk.from - r.s < 110) { const m = a.turn === fk.right ? 1 : -1; goal = a.turn === 0 ? clamp(r.x, -1.2, 1.2) : m * Math.max(4.8, Math.min(14.5, Math.abs(this.off(a.turn, r.s + 40)))); pull = 0.9; }
      else if (g.state === 'road' && g.s > r.s && g.s - r.s < 130 && Math.abs(gx) < 9) { goal = gx; pull = 0.7; }
      else if (holderGap !== null && Math.abs(holderGap) < 22 && Math.abs(hx) < 9) { goal = hx + (r.x > hx ? 1.7 : -1.7); pull = 0.5 * lv.aggro; }
      else {
        for (const p of this.pickups) {
          const ds = p.s - r.s;
          if (p.offT > 0 || ds < 6 || ds > 55 || p.type === 'selfie') continue;
          if (ITEMS[p.type].kind === 'weapon' && r.weapon) continue;
          const px = this.rel(p, r); if (Math.abs(px - r.x) < 5) { goal = px; pull = 0.35; break; }
        }
      }
      let best = r.x, bc = 1e9;
      const kerb = this.kerbs(r);
      for (let x = kerb.lo + 0.4; x <= kerb.hi - 0.3; x += 1.35) {
        const c = Math.abs(x - r.x) * 0.1 + Math.abs(x - goal) * pull + this.danger(r, x) * lv.skill;
        if (c < bc) { bc = c; best = x; }
      }
      a.gx = best;
    }
    const hold = -this.drift(r) / (11.5 * r.char.grip * clamp(r.v / 14, 0.25, 1)); // steering into the bend
    out.steer = clamp((a.gx - r.x) * 0.75 + hold, -1, 1);
    if (r.blindT > 0) out.steer = clamp(Math.sin(this.t * 5) * 0.5 + hold, -1, 1);

    // Boost to catch the holder, or to get away with the varmala.
    if (r.josh > 0.45 && (h === r || (holderGap !== null && holderGap > 12))) a.push = true;
    if (r.josh < 0.05) a.push = false;
    out.boost = a.push && this.danger(r, r.x) < 2;

    if (this.t > 7 && r.atkCd <= 0 && this.rnd() < dt * 2.5 * lv.aggro * a.mood) {
      const w = r.weapon;
      if (w === 'chappal') { const t = this.target(r, 60, -6, 9); out.attack = !!t && (t === h || this.rnd() < 0.3); }
      else if (w === 'gutkha') { const t = this.target(r, 14, -1, 3.6); out.attack = !!t && (t === h || this.rnd() < 0.4); }
      else if (w === 'gulab' || w === 'sutta') out.attack = this.riders.some((o) => o !== r && o.way === r.way && r.s - o.s > 5 && r.s - o.s < 30);
      else if (w === 'bass') out.attack = this.riders.filter((o) => o !== r && o.way === r.way && Math.abs(o.s - r.s) < 16).length >= (h && h !== r && Math.abs(h.s - r.s) < 16 ? 1 : 2);
      else {
        const t = this.target(r, 3.4, 2.4, 3);
        out.attack = !!t && (t === h || this.rnd() < 0.55);
      }
    }
    return out;
  }

  /** Which way a rival takes at a fork: after the varmala if it went that way, else as the mood takes them. */
  choose(r, f) {
    const all = [0, f.left, f.right].filter((w, i) => !i || w), g = this.garland;
    if (g.holder !== r && g.way && all.includes(g.way) && this.rnd() < 0.75) return g.way;
    return all[Math.floor(this.rnd() * all.length)];
  }

  /** How bad is lane x over the next two seconds or so. */
  danger(r, x) {
    let c = 0;
    for (const o of this.traffic) {
      if (o.flung) continue;
      const d = TRAFFIC[o.kind], ds = o.s - r.s;
      if (ds < -d.hl - 1 || ds > 95) continue;
      const close = r.v - o.v * o.dir;
      const tt = Math.max(0, ds - d.hl) / Math.max(4, close);
      if (tt > 2.4) continue;
      const ox = this.rel(o, r), off = Math.abs(ox + o.vx * tt - x) - d.hw - 0.75;
      if (off < 0) c += 9 * (1.25 - tt / 2.4);
      else if (off < 0.6) c += 1.2;
      // Swerving through a vehicle that is right beside us is as bad as hitting it.
      if (tt < 0.35 && (ox - r.x) * (x - r.x) > 0 && Math.abs(x - r.x) > Math.abs(ox - r.x) - d.hw - 0.6) c += 8;
    }
    for (const q of this.puddles) if (q.owner !== r && q.s > r.s && q.s - r.s < 40 && Math.abs(this.rel(q, r) - x) < 2.4) c += 3;
    for (const h of this.statics) {
      if (h.type === 'ramp' || h.gone || h.s <= r.s || h.s - r.s > 75) continue;
      const dx = Math.abs(this.rel(h, r) - x);
      if (h.type === 'hole') { if (h.s - r.s < 40 && dx < 1.7) c += 1.6; } else if (dx < h.hw + 0.9) c += 11 * (1.3 - (h.s - r.s) / 75);
    }
    return c;
  }
}
