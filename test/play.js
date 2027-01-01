// Dev only: a bot that plays the stories to the end. good = 1 plays well, 0 plays badly. stop: a word; the bot halts when a line or goal contains it.
async function play(i, { good = 1, stop = '', max = 4000 } = {}) {
  const B = window.__bb, S = B.story, log = [], body = document.body; B.hold = true; S.token = null; await B.audio.ctx?.suspend(); // or the dance would wait for real music
  const run = S.play(i); let said = '', goal = '', fuse = -1, n = 0;
  const beat = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  for (; n < max && body.dataset.screen === 'walk'; n++) {
    S.tick(0.05); if (n % 3 === 0) await beat();
    const text = document.querySelector('#wPanel').hidden ? '' : `${document.querySelector('#wPanel b').textContent}: ${document.querySelector('#wPanel p').textContent}`; if (text && text !== said) { said = text; log.push(text); } const g = S.goal?.text || ''; if (g !== goal) { goal = g; if (g) log.push(`-> ${g}`); }
    if (stop && (said.includes(stop) || goal.includes(stop)) ) break;
    const opts = [...document.querySelectorAll('#wOpts button')]; if (!document.querySelector('#wPanel').hidden && opts.length && S.chosen === null) { const q = window.__pick?.(said, opts.map((o) => o.textContent.slice(1))) ?? 0; log.push(`   [${opts[q].textContent.slice(1)}]`); opts[q].click(); continue; }
    if (S.talker && opts.length === 0) S.tapped = true;
    if (S.notes && S.arrows) { for (const k of S.notes) if (k.s === null && Math.abs(k.at - S.now()) < 0.05 && !k.b) { k.b = 1; if (good || Math.random() < 0.2) S.arrows(k.lane); } continue; }
    if (S.numbers && !S.arrows) { const box = document.querySelector('#wGame'); if (box.dataset.go === '1') { if (S.seq !== fuse) { fuse = S.seq; S.k = 0; S.tries = (S.tries || 0) + 1; } if (n % 3 === 0) { const want = S.seq[S.k++]; if (want !== undefined) S.numbers(!good && S.tries % 3 === 1 && S.k === 2 ? (want + 1) % 4 : want); } } continue; }
    if (S.quests.length && !S.frozen) { // walk straight to the nearest thing to do, slowly
      const quiet = S.quests[0].quiet, list = S.quests.map((q) => { const o = q.npc && S.npc[q.npc]; return { q, x: o ? o.x : q.at[0], z: o ? o.z : q.at[1] }; }).sort((a, b) => Math.hypot(a.x - S.me.p.x, a.z - S.me.p.z) - Math.hypot(b.x - S.me.p.x, b.z - S.me.p.z)), to = list[quiet ? Math.floor(Math.random() * list.length) : 0], d = Math.hypot(to.x - S.me.p.x, to.z - S.me.p.z);
      const near = to.q.npc ? 2.3 : 1.5; if (d > near) { const k = Math.min(1, (d - near + 0.3) / d, 0.4 / d + (to.q.npc === 'ghodi' ? 0 : 0.2)); S.me.p.x += (to.x - S.me.p.x) * k; S.me.p.z += (to.z - S.me.p.z) * k; } S.me.v = 2; if (S.can?.q) S.act();
    }
  }
  return { n, screen: body.dataset.screen, iz: S.run?.iz, izzat: S.izzat, card: body.dataset.screen === 'tend' ? document.querySelector('#tTitle').textContent + ' | ' + document.querySelector('#tSub').textContent : '', log };
}
/** Plays story i until a line or goal contains `stop`, lets it settle and draws one picture. */
export async function see(i, stop, n = 30, o = {}) { const r = await play(i, { stop, ...o }), S = window.__bb.story; for (let k = 0; k < n; k++) S.tick(0.02); window.__bb.draw(); return [r.log.slice(-1), window.__bb.quality, window.__err]; }
export async function ready(quality) {
  window.__err = []; addEventListener('error', (e) => window.__err.push(e.message + e.filename + e.lineno)); addEventListener('unhandledrejection', (e) => window.__err.push(String(e.reason?.stack || e.reason)));
  const B = window.__bb; B.quality = quality; await B.openTales(); B.story.save.done = 7; window.see = see; window.play = play; return 'ready';
}
export default play;
