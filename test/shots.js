// Dev only: puts the race at an exact spot for a screenshot. In the browser: (await import('/test/shots.js')).default('dulha', 'gali', 372, -1.2)
const errors = (window.__err ||= []);
if (!window.__errOn) { window.__errOn = 1; addEventListener('error', (e) => errors.push(e.message)); const ce = console.error; console.error = (...a) => { errors.push(a.join(' ').slice(0, 300)); ce(...a); }; }
const AROUND = [[4.5, 2.6], [8, -4], [12, 1.2], [17, 5], [23, -2]];
export default async function shot(ch, route, where, px, o = {}) {
  const B = window.__bb; B.audio.on.spicy = false; B.cfg.name = ''; if (o.q !== undefined) B.quality = o.q; Object.assign(B.cfg, { char: ch, route, mode: 'race' }); B.startRace(); document.body.classList.toggle('touch', !!o.touch);
  for (let i = 0; i < 330; i++) B.advance(0.03);
  const s = B.sim, p = s.player; p.auto = true; p.ai.turn = 0; p.s = where - 50; p.x = px; p.v = 28; p.state = 'ride'; p.score = 1240; s.garland.s = where + 45; s.garland.way = 0;
  for (let n = 0; p.s < where && n < 500; n++) { s.traffic = s.traffic.filter((c) => c.s > where + (o.t || 20) || c.s < where - 60); s.riders.slice(1).forEach((r, i) => Object.assign(r, { s: p.s + AROUND[i][0], x: AROUND[i][1], way: 0, v: 28, state: 'ride', invT: 9, y: 0 })); Object.assign(p, { x: px, invT: 9, state: 'ride' }); B.advance(0.02); }
  s.riders.forEach((r) => { r.invT = 0; }); B.advance(0.016); document.querySelector('#pops').innerHTML = document.querySelector('#count').innerHTML = ''; B.hold = true; B.draw(); const i = B.info(); return [B.quality, i.calls, i.triangles, errors];
}
