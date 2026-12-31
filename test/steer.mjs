// Nothing may turn by itself: a rider who never steers must end up on the footpath, one who steers must get where they want.
import { Sim } from '../src/sim.js';
import { Track, NOSE } from '../src/track.js';
import { ROUTES, CHARS } from '../src/config.js';
let bad = 0; const ok = (name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', name, more); };
for (const route of ROUTES) for (const [i, w] of route.ways.entries()) for (const c of CHARS) {
  const track = new Track(route, route.length, route.ways);
  const ride = (steer, at = w.from - 60, x = 0, way = 0, until = w.from + NOSE + 5) => {
    const s = new Sim({ route, char: c.id, seed: 3, curveAt: (q) => track.curve(q) }); s.start(); s.traffic = []; s.stepTraffic = () => {}; s.statics = []; s.pickups = [];
    s.riders.slice(1).forEach((r) => { r.s = 20; r.state = 'down'; r.downT = 999; }); const p = s.player; Object.assign(p, { s: at, x, way, v: 29 }); let fell = 0;
    for (let n = 0; n < 60 * 40 && p.s < until; n++) { s.step(1 / 60, { steer: steer(s, p) }); for (const e of s.drain()) if (e.type === 'footpath' || e.type === 'blocked') fell++; }
    return { way: p.way, fell, x: p.x };
  };
  const straight = ride(() => 0), turn = ride((s, p) => (p.s < w.from ? 0 : p.x * w.side < Math.abs(s.off(i + 1, p.s)) - 1 || p.x * w.side < 3 ? w.side : 0));
  if (c.id === 'dulha' || straight.way || turn.way !== i + 1 || turn.fell) { ok(`${w.name} ${c.id}: hands off stays on the main road`, straight.way === 0); ok(`${w.name} ${c.id}: steering ${w.side > 0 ? 'right' : 'left'} takes it`, turn.way === i + 1 && !turn.fell, JSON.stringify(turn)); }
  const idle = ride(() => 0, w.from + NOSE + 3, 0, i + 1, w.to), hold = ride((s, p) => Math.max(-1, Math.min(1, -p.x * 0.5 - s.drift(p) / 10)), w.from + NOSE + 3, 0, i + 1, w.to);
  if (c.id === 'dulha' || !idle.fell || hold.fell) { ok(`${w.name} ${c.id}: hands off on it hits the footpath`, idle.fell > 0, `${idle.fell} falls`); ok(`${w.name} ${c.id}: steering keeps it on the road`, hold.fell === 0); }
}
for (const route of ROUTES) { const track = new Track(route, route.length, []); const s = new Sim({ route: { ...route, ways: [] }, char: 'dulha', seed: 3, curveAt: (q) => track.curve(q) }); s.start(); s.stepTraffic = () => {}; s.statics = []; s.pickups = []; s.riders.slice(1).forEach((r) => { r.state = 'down'; r.downT = 999; }); let n = 0; for (let k = 0; k < 60 * 90; k++) { s.step(1 / 60, { steer: 0 }); for (const e of s.drain()) if (e.type === 'footpath') n++; } ok(`${route.name}: hands off on the main road's bends hits the footpath`, n > 0, `${n} falls`); }
process.exit(bad ? 1 : 0);
