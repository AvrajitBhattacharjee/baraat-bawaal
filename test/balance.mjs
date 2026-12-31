// Runs whole races without graphics and checks that they always end and stay fair.
import { Sim } from '../src/sim.js';
import { ROUTES, LEVELS, CHARS } from '../src/config.js';

// node test/balance.mjs [races per setup] [route id]   (one process per route keeps it quick)
const N = Number(process.argv[2] || 25);
const only = process.argv[3];
let bad = 0;
const line = [], took = {};
for (const mode of ['race', 'hold']) for (const route of ROUTES.filter((r) => !only || r.id === only)) for (const level of LEVELS) {
  const sum = { n: 0, time: 0, win: 0, swaps: 0, crashes: 0, kos: 0, blocked: 0, kerb: 0, monkey: 0, playerDown: 0, stuck: 0 };
  const wins = {};
  for (let i = 0; i < N; i++) {
    const char = CHARS[i % CHARS.length].id;
    const sim = new Sim({ route, mode, level: level.id, char, seed: i * 97 + 5, curveAt: (s) => Math.sin(s / 90) * 0.0055 * route.curve });
    sim.player.auto = true; // an average player, driven by the "BARAATI" brain
    sim.start();
    while (sim.phase === 'race' && sim.t < 260) {
      sim.step(1 / 60);
      for (const e of sim.drain()) {
        if (e.type === 'garland') sum.swaps++;
        if (e.type === 'crash') sum.crashes++;
        if (e.type === 'blocked') sum.blocked++;
        if (e.type === 'footpath') sum.kerb++;
        if (e.type === 'way') { e.r.t0 = [e.way, sim.t, e.r.s]; }
        if (e.type === 'monkey') sum.monkey++;
        if (e.type === 'down') { if (e.by) sum.kos++; if (e.r.isPlayer) sum.playerDown++; }
      }
      for (const r of sim.riders) if (r.t0) { // time from the fork to where the roads meet again
        const f = sim.ways.find((w) => r.t0[2] > w.from && r.t0[2] < w.to); if (f && r.s >= f.to) { const k = f.from + (r.t0[0] ? ' ' + sim.ways[r.t0[0] - 1].name : ' SEEDHA'); (took[k] ||= []).push(sim.t - r.t0[1]); r.t0 = null; }
      }
      for (const r of sim.riders) if (![r.s, r.x, r.v, r.y].every(Number.isFinite)) throw new Error(`NaN ${route.id} seed ${i} ${r.char.id}`);
    }
    if (sim.phase !== 'done') { sum.stuck++; bad++; continue; }
    sum.n++; sum.time += sim.t;
    const w = sim.result[0];
    if (w.isPlayer) sum.win++;
    wins[w.char.id] = (wins[w.char.id] || 0) + 1;
  }
  const a = (k) => (sum[k] / N).toFixed(1);
  line.push({ mode, route: route.id, level: level.id, secs: (sum.time / sum.n).toFixed(0), playerWins: `${Math.round(100 * sum.win / N)}%`, swaps: a('swaps'), crashes: a('crashes'), kos: a('kos'), blocked: a('blocked'), kerb: a('kerb'), monkey: a('monkey'), playerDown: a('playerDown'), stuck: sum.stuck });
}
console.table(line);
for (const k of Object.keys(took).sort()) console.log(`${only || ''} ${k}: ${took[k].length} times, ${(took[k].reduce((x, y) => x + y, 0) / took[k].length).toFixed(1)} s`);
if (bad) { console.error(`${bad} races never finished`); process.exit(1); }
