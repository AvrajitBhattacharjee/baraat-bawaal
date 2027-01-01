// Original baraat band, sound effects and the voice player. Music is played live by code, so it adds no download.
import LINES from './lines.json';

// Commentary by moment: clean lines, then the 18+ ones used only when Unfiltered is on.
export const TALK = {
  start: [['a_start1', 'a_start2', 'a_start3'], ['u_start', 'x_start']],
  hit: [['n_hit', 't_hit'], ['u_ko', 'x_hit1', 'x_hit2', 'x_hit3']],
  rich: [['m_dhan', 'm_paisa'], []],
  crash: [['m_khatam', 'n_crash', 't_crash', 'a_crash1', 'a_crash2', 'a_crash3'], ['u_crash1', 'u_crash2', 'u_crash3', 'x_crash1', 'x_crash2', 'x_crash3']],
  fly: [['n_fly', 't_fly', 'a_fly'], ['x_fly1', 'x_fly2']],
  spit: [['a_paan1', 'a_paan2'], []], spit18: [[], ['u_gutkha1', 'u_gutkha2', 'x_gutkha', 'u_warn1']], // Family and 18+ show different items
  smoke: [['a_dhoop'], []], smoke18: [[], ['u_sutta1', 'u_sutta2', 'u_warn2']],
  song: [['n_song1', 'n_song2'], []], // tools/make_songs.py
  sher: [['a_sher', 's_dost'], ['x_maut1', 'x_maut2', 'x_shakal', 'x_zindagi']],
  calm: [['s_phone', 's_thar', 's_alarm', 's_party', 's_gyaan'], ['x_padhai', 'x_shakal']], // nothing much is happening
  drop: [['n_drop', 't_drop', 'a_lost1', 'a_lost2'], ['u_lost', 'x_drop1', 'x_drop2']],
  grab: [['m_paisa', 't_grab', 'a_grab1', 'a_grab2'], ['u_grab']],
  near: [['a_near1', 'a_near2', 't_near'], ['u_near', 'x_near']],
  hole: [['a_pothole1', 'a_pothole2', 'n_hole'], ['u_hole', 'x_hole']],
  block: [['a_b1', 'a_b2', 'n_b1'], ['u_b1']],
  // The last word at the end: came first, came second or third, came late.
  end1: [['a_e1', 'a_e2', 'n_e1', 't_e1', 'a_win1', 'a_win2', 'n_win'], ['u_e1', 'x_e1', 'u_win', 'x_win']],
  end2: [['a_m1', 'a_m2', 'n_m1', 'a_lose2'], ['u_m1']],
  end3: [['a_l1', 'a_l2', 'a_l3', 'a_l4', 'n_l1', 't_l1', 'a_lose1', 's_pyaar', 'm_khatam'], ['u_l1', 'u_l2', 'x_l1', 'x_l2', 'u_lose', 'x_lose']],
};
// Character line -> the spicier ones that may replace it.
const SPICY = { a_throw1: ['u_throw', 'x_throw'] };
for (const c of ['dulha', 'dulhan', 'phupha', 'nani', 'bunty', 'pinku']) for (const w of ['hit', 'hurt']) SPICY[`${c}_${w}`] = [`u_${c}_${w}`];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const BPM = { menu: 104, race: 138, hot: 152 };
// Sixteen steps a bar. D = deep dhol, t = stick side, T = accented stick.
const DHOL = ['D.tTD.tTD.tTDDtT', 'D.tTD.tTD.tTtTDD', 'D.ttDtT.D.ttDtTT'];
// [step, note, length in steps] over four bars. Written for this game.
const LEAD_A = [[0, 74, 3], [3, 75, 1], [4, 78, 3], [7, 79, 1], [8, 81, 4], [12, 79, 2], [14, 78, 2], [16, 79, 3], [19, 78, 1], [20, 75, 3], [23, 74, 1], [24, 75, 6], [32, 74, 2], [34, 78, 2], [36, 81, 3], [39, 82, 1], [40, 81, 2], [42, 79, 2], [44, 78, 2], [46, 79, 2], [48, 78, 2], [50, 75, 2], [52, 74, 2], [54, 72, 2], [56, 74, 7]];
const LEAD_B = [[0, 81, 2], [2, 81, 1], [4, 82, 2], [6, 81, 2], [8, 86, 5], [14, 84, 2], [16, 82, 2], [18, 81, 1], [20, 79, 2], [22, 78, 2], [24, 79, 6], [32, 78, 1], [33, 79, 1], [34, 81, 2], [36, 78, 1], [37, 79, 1], [38, 81, 2], [40, 84, 2], [42, 82, 2], [44, 81, 2], [46, 79, 2], [48, 78, 3], [51, 75, 1], [52, 78, 2], [54, 75, 2], [56, 74, 7]];
const ROOTS = [50, 50, 51, 50, 50, 55, 51, 50];

/** Always loaded first and always allowed, so there is something to say at every fall. */
export const FALLS = ['a_crash1', 'a_crash2', 'a_crash3', 'n_crash', 'm_khatam', 'a_fly'];

export class Audio {
  constructor(ctx) {
    this.ctx = ctx || null; this.mode = 'menu'; this.on = { music: true, sfx: true, voice: true, spicy: true };
    this.buf = new Map(); this.voiceQ = null; this.voiceEnd = 0; this.lastSaid = {}; this.onLine = () => {}; this.book = {}; // book: the lines of the story mode, once it is open
  }
  start() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.out) return;
    this.wire(); this.preload(); this.next = this.ctx.currentTime + 0.1; this.step = 0;
    this.timer = setInterval(() => this.schedule(this.ctx.currentTime + 0.28), 60);
  }
  wire() {
    const c = this.ctx, gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16; comp.connect(c.destination);
    this.out = gain(0.85, comp);
    this.music = gain(0.42, this.out); this.sfx = gain(1.5, this.out); this.voice = gain(1.35, this.out);
    const len = c.sampleRate; this.noise = c.createBuffer(1, len, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, len * 0.9, c.sampleRate); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3; }
    const rev = c.createConvolver(); rev.buffer = ir; this.wet = gain(0.22, rev); rev.connect(this.music);
  }
  // ---- building blocks ----
  tone(type, f, t, len, vol, to, { f2, a = 0.004, lp, q = 1, det = 0, vib = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    if (vib) { const l = c.createOscillator(), m = c.createGain(); l.frequency.value = 6.2; m.gain.setValueAtTime(0, t); m.gain.linearRampToValueAtTime(f * 0.012 * vib, t + Math.min(0.25, len)); l.connect(m).connect(o.frequency); l.start(t); l.stop(t + len + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    let n = o; if (lp) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(lp, t); b.frequency.exponentialRampToValueAtTime(Math.max(200, lp * 0.35), t + len); o.connect(b); n = b; }
    n.connect(g); for (const x of [].concat(to)) g.connect(x); o.start(t); o.stop(t + len + 0.05);
  }
  hiss(t, len, vol, f, q, to, type = 'bandpass', f2) {
    const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(b).connect(g); for (const x of [].concat(to)) g.connect(x); s.start(t, Math.random() * 0.7); s.stop(t + len + 0.02);
  }
  // ---- the band ----
  schedule(until) {
    if (this.next < this.ctx.currentTime - 0.3) this.next = this.ctx.currentTime + 0.05;
    while (this.next < until) {
      const spb = 60 / BPM[this.mode] / 4, swing = this.step % 2 ? spb * 0.2 : 0;
      if (this.on.music && this.mode !== 'off') this.play16(this.step, this.next + swing, spb);
      this.next += spb; this.step = (this.step + 1) % 512;
    }
  }
  play16(n, t, spb) {
    const M = this.music, W = [this.music, this.wet], bar = Math.floor(n / 16), i = n % 16, calm = this.mode === 'menu', hot = this.mode === 'hot', part = Math.floor(bar / 4) % 4;
    const hit = DHOL[bar % 4 === 3 ? 1 : hot ? 2 : 0][i];
    if (hit === 'D') { this.tone('sine', 150, t, 0.26, calm ? 0.55 : 0.85, M, { f2: 52 }); this.hiss(t, 0.05, 0.25, 300, 0.8, M); }
    if (hit === 't' || hit === 'T') { const v = (hit === 'T' ? 0.34 : 0.17) * (calm ? 0.6 : 1); this.hiss(t, 0.055, v, 2300, 2.2, W); this.tone('triangle', 430, t, 0.06, v * 0.7, W, { f2: 330 }); }
    if (!calm && i % 4 === 2) this.hiss(t, 0.045, 0.1, 8200, 1, M, 'highpass');
    if (!calm && (i === 4 || i === 12)) for (const k of [0, 0.011, 0.024]) this.hiss(t + k, 0.09, 0.17, 1350, 1.4, W); // baraati claps
    const root = ROOTS[bar % 8] - 12;
    if (hit === 'D') this.tone('sawtooth', hz(root), t, spb * 1.9, 0.2, M, { lp: 420, q: 3 });
    if (!calm && [3, 6, 11, 14].includes(i)) for (const k of [0, 4, 7]) this.tone('sawtooth', hz(root + 24 + k), t, spb * 1.1, 0.05, W, { lp: 2400, a: 0.01, det: k * 2 - 6 }); // brass stabs
    if ((calm && i % 4 === 0) || (hot && i % 2 === 0)) this.tone('triangle', hz(root + 36 + [0, 7, 4, 12][(i / 2) % 4 | 0]), t, 0.16, 0.09, W, { a: 0.002 }); // tumbi pluck
    if (part === 2 && !hot) return;
    const q = n % 64;
    for (const [s, note, len] of (part % 2 ? LEAD_B : LEAD_A)) if (s === q) {
      const L = len * spb * 1.02;
      this.tone('sawtooth', hz(note), t, L, 0.1, W, { a: 0.02, lp: 3600, q: 4, vib: 1 }); this.tone('square', hz(note), t, L, 0.045, W, { a: 0.02, lp: 2600, q: 5, vib: 1.2, det: 7 });
      if (!calm) this.tone('sawtooth', hz(note - 12), t, L, 0.06, W, { a: 0.03, lp: 1500, det: -8 });
    }
  }
  // ---- effects ----
  fx(name, vol = 1) {
    if (!this.out || !this.on.sfx) return;
    const t = this.ctx.currentTime, g = this.ctx.createGain(); g.gain.value = vol; g.connect(this.sfx);
    const T = (...a) => this.tone(...a.slice(0, 5), g, a[5]), H = (a, b, c, d, e, f, h) => this.hiss(a, b, c, d, e, g, f, h);
    ({
      slap: () => { H(t, 0.1, 3, 1500, 0.5); H(t, 0.04, 1.6, 3600, 0.6); T('sine', 190, t, 0.12, 0.8, { f2: 70 }); T('triangle', 260, t, 0.1, 0.6, { f2: 90 }); T('square', 620, t + 0.05, 0.16, 0.1, { f2: 1300 }); },
      belan: () => { T('square', 720, t, 0.07, 0.4, { f2: 480 }); T('sine', 210, t, 0.3, 0.9, { f2: 60 }); H(t, 0.08, 0.6, 900, 1); T('triangle', 1250, t + 0.09, 0.4, 0.22, { f2: 1180 }); },
      swing: () => H(t, 0.18, 0.35, 500, 1.4, 'bandpass', 2400),
      throw: () => { H(t, 0.35, 0.4, 700, 2, 'bandpass', 3200); T('sine', 420, t, 0.35, 0.2, { f2: 1250 }); },
      chappal: () => { H(t, 0.12, 1.1, 1000, 0.6); T('sine', 180, t, 0.25, 0.9, { f2: 55 }); T('sawtooth', 900, t + 0.06, 0.35, 0.16, { f2: 220 }); },
      splat: () => { H(t, 0.25, 0.7, 520, 3, 'lowpass', 160); T('sine', 520, t, 0.22, 0.4, { f2: 110 }); },
      bass: () => { T('sine', 118, t, 1.3, 1.5, { f2: 27 }); T('sawtooth', 58, t, 0.9, 0.5, { f2: 29, lp: 260 }); H(t, 0.35, 0.6, 250, 0.7, 'lowpass'); for (const k of [0, 0.13, 0.26]) for (const d of [0, 9, -9]) T('sawtooth', 466, t + 0.12 + k, 0.13, 0.13, { det: d * 3, lp: 2600 }); },
      crash: () => { H(t, 0.5, 1, 1800, 0.5, 'bandpass', 260); T('sine', 130, t, 0.4, 1, { f2: 38 }); for (let i = 0; i < 5; i++) T('triangle', 900 + Math.random() * 1700, t + 0.05 + i * 0.07, 0.16, 0.16); },
      fall: () => T('sine', 980, t, 0.75, 0.24, { f2: 150, vib: 3 }),
      pickup: () => [76, 81, 88].forEach((n, i) => T('triangle', hz(n), t + i * 0.055, 0.17, 0.3)),
      garland: () => { [74, 78, 81, 86, 90].forEach((n, i) => { T('sawtooth', hz(n), t + i * 0.07, 0.4, 0.13, { lp: 4200 }); T('triangle', hz(n + 12), t + i * 0.07, 0.5, 0.17); }); H(t + 0.3, 0.7, 0.14, 7000, 1, 'highpass'); },
      lost: () => [62, 61, 60, 59].forEach((n, i) => T('sawtooth', hz(n), t + i * 0.19, i === 3 ? 0.75 : 0.2, 0.22, { lp: 1100, vib: i === 3 ? 3 : 0 })),
      spit: () => { H(t, 0.07, 1.2, 2600, 1.2); H(t + 0.05, 0.22, 1.3, 900, 0.8, 'bandpass', 2400); T('sine', 300, t, 0.1, 0.4, { f2: 140 }); H(t + 0.24, 0.2, 0.9, 480, 2, 'lowpass', 170); },
      cough: () => { for (const [d, v] of [[0, 1], [0.24, 0.8], [0.62, 1.1]]) { H(t + d, 0.13, 1.5 * v, 950, 0.9, 'bandpass', 420); T('sawtooth', 175, t + d, 0.13, 0.3 * v, { f2: 95, lp: 900 }); } },
      sip: () => { H(t, 0.42, 0.8, 1500, 5, 'bandpass', 3600); T('sine', 520, t + 0.46, 0.22, 0.3, { f2: 880 }); },
      trip: () => [62, 66, 69, 73, 76].forEach((n, i) => T('sine', hz(n), t + i * 0.12, 0.9, 0.2, { vib: 5 })),
      near: () => H(t, 0.3, 2.2, 2600, 1.5, 'bandpass', 420),
      jump: () => T('sine', 240, t, 0.4, 0.4, { f2: 900 }),
      land: () => { T('sine', 120, t, 0.16, 0.7, { f2: 50 }); H(t, 0.08, 0.3, 700, 1); },
      hole: () => { T('sine', 90, t, 0.22, 1, { f2: 42 }); T('triangle', 700, t + 0.04, 0.2, 0.22, { f2: 420, vib: 4 }); },
      fire: () => { H(t, 1, 0.55, 400, 0.8, 'bandpass', 1700); T('sawtooth', 80, t, 0.8, 0.3, { f2: 210, lp: 700 }); },
      shield: () => [69, 74, 78, 81, 86].forEach((n, i) => T('sine', hz(n), t + i * 0.05, 1.1, 0.16, { vib: 0.6 })),
      selfie: () => { H(t, 0.05, 0.7, 5200, 1, 'highpass'); H(t + 0.09, 0.07, 0.6, 3300, 1); },
      moo: () => { T('sawtooth', 155, t, 1.0, 0.5, { f2: 104, lp: 620, q: 5, a: 0.1, vib: 1 }); T('sawtooth', 157, t, 1.0, 0.3, { f2: 106, lp: 950, q: 8, a: 0.12 }); },
      horn: () => { for (const [d, l] of [[0, 0.1], [0.14, 0.1], [0.28, 0.34]]) { T('square', 523, t + d, l, 0.16, { lp: 2600 }); T('square', 659, t + d, l, 0.13, { lp: 2600 }); } },
      monkey: () => { for (let i = 0; i < 6; i++) T('square', 720 + (i % 2) * 420, t + i * 0.09, 0.08, 0.13, { f2: 1250, lp: 3200 }); },
      tick: () => T('square', 660, t, 0.13, 0.25, { lp: 2600 }),
      go: () => { for (const n of [62, 66, 69, 74]) T('sawtooth', hz(n), t, 0.75, 0.17, { lp: 3400 }); T('sine', 130, t, 0.5, 1, { f2: 45 }); },
      click: () => T('triangle', 520, t, 0.07, 0.25, { f2: 760 }),
      cheer: () => { H(t, 2.6, 0.45, 1300, 0.6, 'bandpass', 900); H(t + 0.2, 2.2, 0.35, 2300, 0.8); for (let i = 0; i < 6; i++) T('sine', 900 + Math.random() * 600, t + Math.random() * 1.6, 0.3, 0.05, { f2: 1700 }); },
      firework: () => { T('sine', 400, t, 0.5, 0.1, { f2: 1900 }); H(t + 0.5, 0.8, 0.7, 900, 0.5, 'lowpass', 120); for (let i = 0; i < 9; i++) H(t + 0.6 + Math.random() * 0.6, 0.04, 0.25, 4200, 2); },
    })[name]?.();
  }
  /** Engine or hooves under the player. speed is 0 to about 1.3. */
  engine(kind, speed, boost) {
    if (!this.out) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.eng) { const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.Q.value = 2; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(this.sfx); o.start(); o2.start(); this.eng = { o, o2, f, g }; this.clopT = 0; }
    const e = this.eng, quiet = !this.on.sfx || speed <= 0.01, base = { dulhan: 34, nani: 95, dulha: 40 }[kind] || 58;
    e.o.frequency.setTargetAtTime(base * (0.7 + speed * 1.5), t, 0.06); e.o2.frequency.setTargetAtTime(base * (0.7 + speed * 1.5) * 0.502, t, 0.06); e.f.frequency.setTargetAtTime(260 + speed * 620 + (boost ? 700 : 0), t, 0.08);
    e.g.gain.setTargetAtTime(quiet || kind === 'dulha' ? 0 : 0.05 + speed * 0.035 + (boost ? 0.03 : 0), t, 0.08);
    if (kind === 'dulha' && !quiet && t > this.clopT) { this.clopT = t + 0.34 / (0.6 + speed); for (const [d, v] of [[0, 1], [0.07, 0.7], [0.13, 0.85]]) { this.tone('sine', 760, t + d, 0.045, 0.16 * v, this.sfx, { f2: 420 }); this.hiss(t + d, 0.03, 0.14 * v, 1700, 2, this.sfx); } }
  }
  // ---- voices ----
  async preload() { // a few at a time, clean lines first, so the first race starts quickly
    // Countdown and fall lines come first: a race must never have a silent fall.
    const need = new Set(['a_1', 'a_2', 'a_3', 'a_go', ...FALLS, ...TALK.start[0]]);
    const todo = Object.keys(LINES).filter((k) => this.on.spicy || !/^[ux]_/.test(k)).sort((a, b) => need.has(b) - need.has(a));
    await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) await this.load(todo.shift()); }));
  }
  async load(k) {
    if (this.buf.has(k)) return; this.buf.set(k, null);
    try { const r = await fetch(`voices/${k}.mp3?v=${__VOICES__}`); this.buf.set(k, await this.ctx.decodeAudioData(await r.arrayBuffer())); } catch { this.buf.delete(k); }
  }
  /** Says one line from the list. A higher rank cuts in; an equal or lower one waits its turn by being dropped. */
  say(keys, rank = 1, gap = 9) {
    if (!this.out) return false;
    const t = this.ctx.currentTime, fresh = (k) => t - (this.lastSaid[k] ?? -99) > gap;
    let list = [].concat(keys).filter((k) => fresh(k) && this.buf.get(k)); // never a line that is still downloading
    if (this.on.spicy && Math.random() < 0.65) { const hot = [].concat(keys).flatMap((k) => SPICY[k] || []).filter((k) => fresh(k) && this.buf.get(k)); if (hot.length) list = hot; }
    if (!list.length) return false;
    if (t < this.voiceEnd && rank <= this.rank) return false;
    const k = list[Math.floor(Math.random() * list.length)], b = this.buf.get(k);
    this.lastSaid[k] = t; this.rank = rank; const len = b ? b.duration : 1.8; this.voiceEnd = t + len + 0.45;
    if (this.cur) { try { this.cur.stop(); } catch { /* already over */ } this.cur = null; }
    if (b && this.on.voice) {
      const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.voice); s.start(); this.cur = s;
      const g = this.music.gain; g.cancelScheduledValues(t); g.setTargetAtTime(/^n_song|^s_|^x_(maut|padhai|shakal|zindagi)|^a_sher/.test(k) ? 0.04 : 0.17, t, 0.05); g.setTargetAtTime(0.42, t + len, 0.25);
    }
    this.onLine(k, LINES[k] || this.book[k], len); return true;
  }
  /** Commentary for a moment. Prefers lines not heard lately; `not` is the rider who must not comment on their own fall. */
  talk(kind, rank = 1, not = '') {
    if (!this.out) return false;
    const [clean, hot] = TALK[kind], t = this.ctx.currentTime, ago = (k) => t - (this.lastSaid[k] ?? -999);
    const ready = (l) => l.filter((k) => LINES[k][0] !== not.toUpperCase() && ago(k) > 18 && this.buf.get(k)).map((k) => [k, ago(k) + Math.random()]).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]);
    const a = this.on.spicy ? ready(hot).filter((k) => this.buf.get(k)) : [], b = ready(clean);
    const hosts = ready(clean.filter((k) => /^[nt]_/.test(k))); // Neta Ji and NRI Uncle get a steady share in both modes
    const list = hosts.length && Math.random() < 0.4 ? hosts : a.length && (!b.length || Math.random() < 0.65) ? a : b;
    return list.length ? this.say(list, rank, 0) : false;
  }
  /** Lets the next line start at once, whatever is playing. */
  cut() { this.voiceEnd = 0; this.rank = 0; }
  hush() { if (this.ctx) this.ctx.suspend(); }
  wake() { if (this.ctx) this.ctx.resume(); }
}
