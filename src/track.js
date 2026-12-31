// The road as a curve: turns (s, x, y) road space into 3D positions.
const STEP = 2, PAD = 120;
const smooth = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Side roads. Each leaves the main road at `from`, runs beside it and joins it again at `to`, measured along the main road.
// They part at the nose: up to there it is one wide road, after it a footpath stands between them.
export const SWING = 150, APART = 42, NOSE = SWING * 0.433;
/** How far to the side of the main road a side road is at s. No way, or outside its stretch: 0. */
export const wayOff = (w, s) => (w && s > w.from && s < w.to ? w.side * APART * smooth(s, w.from, w.from + SWING) * (1 - smooth(s, w.to - SWING, w.to)) : 0);
const wayLift = (w, s) => (w.lift ? w.lift * smooth(s, w.from + 75, w.from + 190) * (1 - smooth(s, w.to - 190, w.to - 75)) : 0);

export class Track {
  constructor(route, length, ways = []) {
    this.L = length; this.ways = ways;
    this.n = Math.ceil((length + PAD * 2) / STEP) + 2;
    this.px = new Float32Array(this.n); this.pz = new Float32Array(this.n); this.py = new Float32Array(this.n); this.th = new Float32Array(this.n);
    const p = route.seed;
    let x = 0, z = 0;
    for (let i = 0; i < this.n; i++) {
      const s = i * STEP - PAD;
      const ease = smooth(s, 20, 170) * (1 - smooth(s, length - 210, length - 50));
      const th = ease * route.curve * (0.56 * Math.sin(s / 142 + p) + 0.17 * Math.sin(s / 59 + p * 2.3));
      this.th[i] = th;
      this.px[i] = x; this.pz[i] = z;
      this.py[i] = ease * route.hill * (3.2 * Math.sin(s / 96 + p) + 1.4 * Math.sin(s / 41 + p * 1.7));
      x += Math.sin(th) * STEP; z -= Math.cos(th) * STEP;
    }
  }
  at(s) {
    const f = Math.max(0, Math.min(this.n - 1.001, (s + PAD) / STEP));
    const i = Math.floor(f), t = f - i;
    const mix = (a) => a[i] + (a[i + 1] - a[i]) * t;
    return { x: mix(this.px), y: mix(this.py), z: mix(this.pz), th: mix(this.th), slope: (this.py[i + 1] - this.py[i]) / STEP };
  }
  curve(s) { return (this.at(s + 3).th - this.at(s - 3).th) / 6; }
  lift(s, way) { return way ? wayLift(this.ways[way - 1], s) : 0; }
  /** Writes the world position of (s, x, y) into v and returns the heading. `way` is 0 for the main road, else 1, 2, ... */
  place(v, s, x, y = 0, way = 0) {
    const p = this.at(s), w = way && this.ways[way - 1];
    if (w && s > w.from && s < w.to) {
      const d = wayOff(w, s) + x; // x stays square to the main road, so one spot has one place whichever road it is measured from
      v.set(p.x + Math.cos(p.th) * d, p.y + wayLift(w, s) + y, p.z + Math.sin(p.th) * d);
      return p.th + Math.atan((wayOff(w, s + 1) - wayOff(w, s - 1)) / 2);
    }
    v.set(p.x + Math.cos(p.th) * x, p.y + y, p.z + Math.sin(p.th) * x);
    return p.th;
  }
}
