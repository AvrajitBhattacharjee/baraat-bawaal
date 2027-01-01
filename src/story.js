// Shaadi ki Kahani: the story mode. You are the stand-in wedding manager; seven stories, each a small job that goes wrong.
// Loaded only when somebody opens it. Every story is one async function that reads like a script.
import * as THREE from 'three';
import BOOK from './story-lines.json';
import LINES from './lines.json';
import { Kit, MAT } from './kit.js';
import { solid } from './look.js';
import { Nagar, SPOT, W, D, PX } from './nagar.js';
import { person, animate, monkey, part } from './people.js';
import { horse, garlandMesh } from './models.js';

const $ = (q) => document.querySelector(q), pick = (a) => a[Math.floor(Math.random() * a.length)], shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rupees = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const NAMES = { ann: 'SHAADI COMMENTARY', halwai: 'HALWAI JI', gupta: 'GUPTA CHAIWALA', bua: 'BUA JI', simmi: 'SIMMI, SAALI GANG', current: 'CURRENT LAL', pandit: 'PANDIT JI', dulha: 'DULHA', phupha: 'PHUPHA JI', bunty: 'DJ BUNTY', pinku: 'PINKU CAMERAMAN', bandar: 'CHOR BANDAR', ghodi: 'GHODI' };
export const TALES = [
  { name: 'Gayab Laddoo', sub: '51 laddoo gayab. Chor ghar ka hi hai.', time: 'subah', line: 'qk_in1', from: [0, 2], look: [-27, -9] },
  { name: 'Phupha ji Naraaz', sub: 'Unhe stool mila. Ab duniya bhugtegi.', time: 'dopahar', line: 'qk_in2', from: [2, 0], look: [-11, -12] },
  { name: 'Ghodi Faraar', sub: 'Gaajar lo, aur dheere chalo.', time: 'dopahar', line: 'qk_in3', from: [1, -11], look: [-41, 5] },
  { name: 'Batti Gul', sub: 'Poora mohalla andhere mein. Current Lal ne kuch kiya hai.', time: 'andhera', line: 'qk_in4', from: [0, -6], look: [-9, -21] },
  { name: 'Naagin Dance', sub: 'Stage par tum, speaker par Bunty.', time: 'raat', line: 'qk_in5', from: [14, 2], look: [30, -11] },
  { name: 'Joota Churai', sub: 'Saali gang se panga mat lo. Lena pad gaya.', time: 'raat', line: 'qk_in6', from: [2, -8], look: [-3, -19] },
  { name: 'Aakhri Baaraat', sub: 'Dulhe ko time par pahunchao. Race khud daudo.', time: 'shaam', line: 'qk_in7', from: [4, 8], look: [-3, -19] },
];
const HOME = { // where everybody stands: x, z, facing, mood
  halwai: [...SPOT.halwai, Math.PI, 'cook'], gupta: [11, 18.5, 0, ''], bua: [...SPOT.bua, 2.6, ''], simmi: [...SPOT.simmi, 2, ''], current: [...SPOT.current, Math.PI, ''], pandit: [...SPOT.pandit, 2.6, ''], dulha: [...SPOT.dulha, Math.PI, ''],
  phupha: [...SPOT.phupha, 2.6, 'angry', 1], bunty: [...SPOT.bunty, 2.7, 'dance'], pinku: [...SPOT.pinku, -1.5, ''],
};
const IDLE = { halwai: ['qh_i1', 'qh_i2'], gupta: ['qg_i1', 'qg_i2'], bua: ['qb_i1', 'qb_i2'], phupha: ['qp_i1'], bunty: ['qd_i1'], dulha: ['ql_i1'], current: ['qc_i1'], simmi: ['qy_i1'], pandit: ['qn_i1', 'qn_i2'], pinku: ['pinku_pick'] };
const GUESTS = [['g1', 12, -15, 1], ['g2', 14, -15, 1], ['g3', 16, -7, 1], ['g4', 12, -7, 1], ['g5', 18, -5, 1], ['g2', 4.5, -3, 0, -0.7], ['g3', 5.9, -3.6, 0, 1.8], ['g1', -18, 2, 0, 0.4], ['g5', -16.6, 2.5, 0, 2.2], ['g4', 32, 5, 0, 2.9, 'dance'], ['g1', 29.4, 4.8, 0, 3.4, 'dance'], ['g2', 34.4, 5.4, 0, 2.5, 'dance']];
const LIFAFE = [[-46, 12], [-34, -16.6], [44, 24.5], [25, -21.5], [38, 18], [-20, 8.5], [13, 23], [-24, -20.5], [44, -26], [-3, 37.6]];
/** Phupha ji's complaints. Three answers each: one calms him, one half works, one pours oil on the fire. */
const SHIKAYAT = {
  qp_c1: ['Number 1 pe likhte toh baaki jal jaate, Phupha ji!', 'Printer ki galti hai.', '13 se pehle 12 log zyada zaroori the.'],
  qp_c2: ['Wo auto nahi tha, aapka VIP open-roof rath tha!', 'Agli baar taxi pakka.', 'Paidal bhi aa sakte the aap.'],
  qp_c3: ['Aapki sabzi alag se ban rahi hai, desi ghee mein!', 'Aaj lauki kha lo, kal dekhte hain.', 'Lauki health ke liye achhi hai, umar dekho apni.'],
  qp_c4: ['Aapka kad hi itna ooncha hai, frame chhota pad gaya!', 'Photoshop se sir laga denge.', 'Photo toh achhi aayi hai, pehle se behtar.'],
  qp_c5: ['Wo rumaal nahi, limited edition pagdi hai. Sirf aapke liye!', 'Meri pagdi le lo.', 'Rumaal se paseena toh pochh lo.'],
};
const CULPRIT = {
  phupha: { name: 'Phupha ji', say: 'qp_conf', clue: 'Boondi laga chashme ka dabba', note: 'Chashme ka dabba, upar boondi chipki hui. Aur ek parchi: "13th number? Main dikhaunga."' },
  bunty: { name: 'DJ Bunty', say: 'qd_conf', clue: 'Chipchipa headphone', note: 'Headphone ke kaan mein ghee. Aur andar se abhi bhi bass aa raha hai.' },
  bandar: { name: 'Bandar', say: 'qh_bandar', clue: 'Kele ka chhilka', note: 'Ek kela bhi khaya gaya hai. Aur thaal par chhote chhote haath ke nishaan.' },
};
const COLORS = ['#ff3b4e', '#ffc42e', '#2fd08a', '#3fa4ff'], NOTES = [262, 330, 392, 523];

export class Story {
  constructor(ctx) {
    Object.assign(this, ctx); this.on = false; this.t = 0; this.waits = []; this.hooks = new Set(); this.keys = new Set(); this.stick = { x: 0, y: 0 }; this.things = new Set(); this.V = new THREE.Vector3(); this.V2 = new THREE.Vector3(); this.DIR = new THREE.Vector3();
    this.save = { done: 0, izzat: {}, shagun: {}, lifafe: [], ...this.store.get('kahani', {}) }; this.cam = { yaw: 0, pitch: 0.24, d: 4.8, pos: new THREE.Vector3(), look: new THREE.Vector3(), idle: 9, mode: 'walk', fov: 58 };
    this.audio.book = { ...this.audio.book, ...BOOK }; this.controls(); this.ui();
  }
  get izzat() { return clamp(50 + Object.values(this.save.izzat).reduce((a, b) => a + b, 0) + (this.run?.iz || 0), 0, 100); }
  get shagun() { return Object.values(this.save.shagun).reduce((a, b) => a + b, 0) + this.save.lifafe.length * 251 + (this.run?.sh || 0); }
  keep() { this.store.set('kahani', this.save); }

  // ---------- making the place ----------
  build() {
    if (this.scene) return; const s = (this.scene = new THREE.Scene()); this.place = new Nagar(s, this.renderer); this.fx = new this.Fx(s);
    this.me = { p: new THREE.Vector3(0, 0, 4), h: 0, v: 0, g: person('hero') }; s.add(this.me.g); this.npc = {};
    for (const [id, [x, z, ry, mood, sit]] of Object.entries(HOME)) { const g = person(id); s.add(g); this.npc[id] = { id, g, x, z, ry, mood, sit: !!sit, r: 0.4 }; }
    this.crowd = GUESTS.map(([id, x, z, sit, ry = -Math.PI / 2, mood = '']) => { const g = person(id); g.position.set(x + (sit ? -0.02 : 0), 0, z); g.rotation.y = ry; g.userData.sit = sit; s.add(g); return { g, mood, x, z, r: 0.34 }; });
    const m = monkey(); m.position.set(-22.6, 0.52, 14.9); m.rotation.y = 2.6; s.add(m); this.npc.bandar = { id: 'bandar', g: m, x: -22.6, z: 14.9, ry: 2.6, beast: true, mute: true, r: 0.3 };
    const h = solid(horse()); s.add(h); this.npc.ghodi = { id: 'ghodi', g: h, x: -38.6, z: 7.2, ry: 1.9, beast: true, mute: true, r: 0.75, v: 0, step: 0 };
    this.stool = part((k) => { k.cyl(0.2, 0.2, 0.06, 0, 0.44, 0, '#8a6038', 0, 0, 0, 14); for (let i = 0; i < 3; i++) k.limb([Math.cos(i * 2.1) * 0.13, 0.44, Math.sin(i * 2.1) * 0.13], [Math.cos(i * 2.1) * 0.2, 0, Math.sin(i * 2.1) * 0.2], 0.025, '#6b4728'); }); this.stool.position.set(SPOT.phupha[0], 0, SPOT.phupha[1]); s.add(solid(this.stool));
    this.throne = part((k) => { k.round(0.72, 0.16, 0.66, 0.05, 0, 0.46, 0, '#a3182f'); k.round(0.76, 1.05, 0.12, 0.05, 0, 0.98, 0.34, '#d9a43a'); k.round(0.56, 0.78, 0.1, 0.04, 0, 0.98, 0.27, '#a3182f'); for (const q of [-1, 1]) { k.round(0.1, 0.1, 0.6, 0.04, q * 0.36, 0.74, 0, '#d9a43a'); k.ball(0.09, q * 0.33, 1.56, 0.34, '#ffc42e'); for (const z of [-0.26, 0.26]) k.limb([q * 0.3, 0.4, z], [q * 0.32, 0, z], 0.045, '#d9a43a'); } k.ball(0.12, 0, 1.6, 0.34, '#d6006e'); }); s.add(solid(this.throne));
    // the floating arrow over whatever comes next
    this.mark = new THREE.Group(); const a = new Kit(); a.cone(0.26, 0.5, 0, 0, 0, '#ffb300', Math.PI, 0, 0, 4); a.cone(0.15, 0.28, 0, 0.02, 0, '#fff3dc', Math.PI, 0, 0, 4); this.mark.add(a.mesh(MAT.glow)); this.beamMat = new THREE.MeshBasicMaterial({ color: '#ffc42e', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 14, 12, 1, true), this.beamMat); b.position.y = 7; this.mark.add(b); s.add(this.mark);
    this.env = LIFAFE.map(([x, z], i) => { const g = part((k) => { k.box(0.34, 0.5, 0.04, 0, 0, 0, '#c4161c'); k.box(0.35, 0.05, 0.05, 0, 0.08, 0, '#ffc42e'); k.ball(0.06, 0, 0.08, 0.03, '#ffc42e'); k.ball(0.06, 0, 0.08, -0.03, '#ffc42e'); }); g.position.set(x, 0.9, z); g.userData.i = i; s.add(g); return g; });
    this.faces();
  }
  /** Portraits for the talking panel. */
  faces() {
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, 0.1, 30), r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), sun = new THREE.DirectionalLight('#fff', 2.6); this.pic = { ann: this.pics.ann };
    r.setSize(192, 192, false); r.toneMapping = THREE.NeutralToneMapping; sun.position.set(-2, 3, -4); s.add(new THREE.HemisphereLight('#fff', '#a8887a', 1.9), sun);
    const snap = (id, o, y, d, from = -0.9) => { const par = o.parent, p = o.position.clone(), q = o.rotation.y; o.position.set(0, 0, 0); o.rotation.y = 0; s.add(o); c.position.set(from, y + 0.15, -d); c.lookAt(0, y - 0.04, 0); r.render(s, c); this.pic[id] = r.domElement.toDataURL('image/webp', 0.85); s.remove(o); par.add(o); o.position.copy(p); o.rotation.y = q; };
    for (const id in this.npc) id === 'ghodi' ? snap(id, this.npc[id].g, 1.75, 3.4, -2) : id === 'bandar' ? snap(id, this.npc[id].g, 0.55, 1.9) : snap(id, this.npc[id].g, 1.68, 2.1);
    snap('me', this.me.g, 1.68, 2.1); r.dispose(); r.forceContextLoss();
  }
  finish(q) { this.place?.finish(q); }

  // ---------- starting and stopping ----------
  async open() { this.drawList(); this.setScreen('tales'); await new Promise((r) => setTimeout(r, 30)); this.build(); this.finish(this.quality()); this.voices(); }
  async voices() { const todo = Object.keys(BOOK).filter((k) => this.audio.on.spicy || !k.startsWith('u_')); if (!this.audio.ctx) return; await Promise.all([1, 2, 3, 4].map(async () => { while (todo.length) await this.audio.load(todo.shift()); })); }
  reset() {
    this.waits = []; this.hooks.clear(); this.quests = []; this.goal = null; this.free(); this.meter(); this.hold = null; this.busy = false; this.cam.mode = 'walk'; for (const o of this.things) this.scene.remove(o); this.things.clear(); $('#wGame').innerHTML = ''; $('#wGame').hidden = true; $('#wToast').innerHTML = ''; $('#wBook').hidden = true; this.place.torch.intensity = 0; this.talker = null; this.numbers = this.arrows = this.notes = null; this.mood = ''; this.crowd.forEach((c, i) => { c.mood = GUESTS[i][5] || ''; c.g.userData.sit = GUESTS[i][3]; });
    for (const [id, [x, z, ry, mood, sit]] of Object.entries(HOME)) Object.assign(this.npc[id], { x, z, ry, mood, sit: !!sit, hide: false }); Object.assign(this.npc.ghodi, { x: -38.6, z: 7.2, ry: 1.9, v: 0, hide: false, r: 0.75, want: 0 }); Object.assign(this.npc.bandar, { x: -22.6, z: 14.9, ry: 2.6, hide: false });
    this.stool.visible = true; this.throne.position.set(SPOT.vip[0], 0, SPOT.vip[1]); this.throne.rotation.y = -Math.PI / 2; this.throne.visible = true; this.mark.visible = false; for (const e of this.env) e.visible = !this.save.lifafe.includes(e.userData.i); this.keys.clear(); this.stick.x = this.stick.y = 0;
  }
  stop() { if (!this.on) return; this.on = false; this.waits = []; this.hooks.clear(); this.audio.mode = 'menu'; $('#wPanel').hidden = true; }
  enter(i) {
    this.build(); this.reset(); this.on = true; this.tale = i; this.run = { iz: 0, sh: 0 }; const T = TALES[i] || { time: pick(['subah', 'dopahar', 'shaam', 'raat']), from: [0, 4], look: [0, -20] };
    this.place.time(T.time); this.me.p.set(T.from[0], 0, T.from[1]); this.me.h = Math.atan2(-(T.look[0] - T.from[0]), -(T.look[1] - T.from[1])); this.me.v = 0; this.cam.yaw = this.me.h; this.cam.pitch = 0.24; this.cam.cut = true; this.audio.mode = 'menu'; this.audio.cut(); this.setScreen('walk');
  }
  /** Just walking about, looking for envelopes and gossip. */
  roam() { this.enter(-1); this.title('Mohalla ghoomo', 'Lifafe dhoondo, gossip suno'); this.goal = { text: `Chhupe hue lifafe: ${this.save.lifafe.length} / ${LIFAFE.length}` }; }
  async play(i) {
    this.enter(i); const me = (this.token = {}), T = TALES[i]; if (i === 0 && !this.save.met) { this.fly(T); await this.line('ann', BOOK.qk_hello[2], 'qk_hello'); this.save.met = 1; this.keep(); }
    this.title(T.name, `Kahani ${i + 1}`); this.fly(T); await this.line('ann', BOOK[T.line][2], T.line); this.cam.mode = 'walk'; this.cam.cut = true; this.free();
    await [this.laddoo, this.phupha, this.ghodi, this.batti, this.naagin, this.joota, this.baaraat][i].call(this); if (this.token !== me) return; if (i < 6) this.won(i);
  }
  fly(T) { const a = this.t, [x, z] = T.look; this.cam.mode = (c) => { const k = Math.min(1, (this.t - a) / 5.5), e = 1 - (1 - k) ** 2, q = this.me.h + 1.1 * (1 - e); c.pos.set(x + Math.sin(q) * (19 - e * 8), 11 - e * 7, z + Math.cos(q) * (19 - e * 8)); c.look.set(x, 1.4, z); c.fov = 56; }; }
  won(i) {
    const { iz, sh } = this.run; this.save.izzat[i] = iz; this.save.shagun[i] = sh; this.run = { iz: 0, sh: 0 }; this.save.done = Math.max(this.save.done, i + 1); this.keep(); this.free(); this.goal = null; this.mark.visible = false; this.audio.mode = 'menu'; this.audio.fx(iz >= 0 ? 'garland' : 'lost');
    this.card(iz > 5 ? 'Shabaash, manager!' : iz >= 0 ? 'Kaam ho gaya' : 'Shaadi ka bawaal', `“${BOOK[this.pickLine(iz >= 0 ? 'qk_ok' : 'qk_bad')][2]}”`, `Izzat ${iz >= 0 ? '+' : ''}${iz}. Shagun ${rupees(sh)}.`, i + 1); this.audio.cut(); this.audio.say(this.pickLine(iz >= 0 ? 'qk_ok' : 'qk_bad'), 9, 0);
  }
  card(title, line, sub, next) { $('#tKicker').textContent = TALES[this.tale]?.name || ''; $('#tTitle').textContent = title; $('#tLine').textContent = line; $('#tSub').textContent = sub; const b = $('#tNext'); b.textContent = next > 6 ? 'Kahaniyan dekho' : `Agli: ${TALES[next].name}`; b.onclick = () => { this.audio.fx('click'); next > 6 ? this.list() : this.play(next); }; $('#tIz').style.width = `${this.izzat}%`; $('#tMoney').textContent = `Kul shagun ${rupees(this.shagun)}`; this.on = true; this.setScreen('tend'); }
  list() { this.stop(); this.drawList(); this.setScreen('tales'); }

  // ---------- words for writing a story ----------
  wait(fn) { return new Promise((res) => this.waits.push({ fn, res })); }
  sleep(s) { const a = this.t + s; return this.wait(() => this.t > a); }
  pickLine(k) { return this.audio.on.spicy && BOOK[`u_${k}`] ? `u_${k}` : k; }
  say(id, k) { const key = this.pickLine(k); return this.line(id, (BOOK[key] || LINES[key])[2], key); }
  async line(id, text, k) {
    this.panel(id, text); this.talker = id; this.frozen = true; const b = k && this.audio.buf.get(k); let len = Math.max(1.6, text.length * 0.055); if (b) { this.audio.cut(); this.audio.say(k, 9, 0); len = b.duration; } const n = this.npc?.[id]; if (n && !n.beast) n.g.userData.talk = len; if (id === 'bandar') this.audio.fx('monkey');
    const a = this.t; this.tapped = false; await this.wait(() => (this.tapped && this.t - a > 0.3) || this.t - a > len + (b && this.audio.on.voice ? 0.7 : 1.6)); if (n && !n.beast) n.g.userData.talk = 0;
  }
  /** Replies to choose from. Returns the value of the chosen one. */
  async ask(id, text, options) {
    this.panel(id, text, options); this.talker = id; this.frozen = true; this.chosen = null; await this.wait(() => this.chosen !== null); this.audio.fx('click'); return options[this.chosen][1];
  }
  panel(id, text, options) {
    $('#wPanel').hidden = false; $('#wPanel img').src = this.pic?.[id] || this.pics.ann; $('#wPanel b').textContent = id === 'me' ? (this.cfg.name || 'TUM') : NAMES[id]; $('#wPanel p').textContent = text; const o = $('#wOpts'); o.innerHTML = ''; $('#wPanel').dataset.ask = options ? 1 : 0;
    (options || []).forEach(([t], i) => { const b = document.createElement('button'); b.innerHTML = '<kbd></kbd><span></span>'; b.firstChild.textContent = i + 1; b.lastChild.textContent = t; b.onclick = (e) => { e.stopPropagation(); this.chosen = i; }; o.append(b); });
  }
  free() { $('#wPanel').hidden = true; this.frozen = false; this.talker = null; }
  /** Waits until the player does one of these. Each: { npc } or { at, label, r }, plus text for the goal. Returns its place in the list. */
  async any(list, text) { this.free(); this.pressed = null; this.quests = list; this.goal = { text, list }; await this.wait(() => this.pressed); const i = list.indexOf(this.pressed); this.pressed = null; this.quests = []; this.goal = null; if (list[i].npc) this.face(list[i].npc); return i; }
  talkTo(npc, text) { return this.any([{ npc }], text); }
  use(at, label, text, o = {}) { return this.any([{ at, label, ...o }], text); }
  face(id) { const n = this.npc[id], p = this.me.p, a = Math.atan2(-(n.x - p.x), -(n.z - p.z)); this.me.h = a; if (!n.beast) n.g.rotation.y = a + Math.PI; }
  add(iz, sh = 0, why = '') { this.run.iz = clamp(this.run.iz + iz, -10, 8); this.run.sh += sh; if (why) this.toast(why, iz < 0); if (iz) this.audio.fx(iz > 0 ? 'pickup' : 'lost'); }
  toast(t, bad) { const e = document.createElement('span'); e.textContent = t; if (bad) e.className = 'bad'; $('#wToast').append(e); setTimeout(() => e.remove(), 2600); }
  title(t, k) { const e = $('#wTitle'); e.innerHTML = '<small></small><b></b>'; e.firstChild.textContent = k; e.lastChild.textContent = t; e.getAnimations().forEach((a) => a.cancel()); e.animate([{ opacity: 0, transform: 'translate(-50%,-30%)' }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: 0.12 }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: 0.8 }, { opacity: 0, transform: 'translate(-50%,-60%)' }], { duration: 3800, easing: 'ease-out' }); }
  meter(label, v = 0, color = 'var(--rani)') { const m = $('#wMeter'); m.hidden = !label; if (!label) return; m.querySelector('span').textContent = label; const i = m.querySelector('i b'); i.style.width = `${clamp(v, 0, 100)}%`; i.style.background = color; }
  put(o, x, z, y = 0) { o.position.set(x, this.place.groundY(x, z) + y, z); this.scene.add(solid(o)); this.things.add(o); return o; }
  carry(o) { this.hold = o; if (o) { this.things.add(o); this.scene.add(o); } }
  tone(f, len = 0.3) { const a = this.audio; if (a.out && a.on.sfx) a.tone('triangle', f, a.ctx.currentTime, len, 0.4, a.sfx, { lp: 3000 }); }

  // ---------- the seven stories ----------
  async laddoo() {
    await this.talkTo('halwai', 'Halwai ji se milo'); await this.say('halwai', 'qh_1'); await this.say('halwai', 'qh_2');
    const who = pick(Object.keys(CULPRIT)), c = CULPRIT[who], at = [-24.2, -6.6], left = ['gupta', 'bua', 'clue'], drop = this.put(part((k) => { if (who === 'phupha') { k.round(0.34, 0.1, 0.16, 0.04, 0, 0.06, 0, '#5b3a1c'); for (let i = 0; i < 9; i++) k.ball(0.03, Math.sin(i * 2) * 0.15, 0.13, Math.cos(i * 3) * 0.07, '#ffb300'); } else if (who === 'bunty') { k.ring(0.16, 0.03, 0, 0.18, 0, '#22222a', 0, 0, 0, Math.PI); for (const s of [-1, 1]) k.round(0.07, 0.15, 0.13, 0.03, s * 0.16, 0.14, 0, '#7dff6a'); } else for (let i = 0; i < 4; i++) k.limb([0, 0.07, 0], [Math.cos(i * 1.57) * 0.22, 0.03, Math.sin(i * 1.57) * 0.22], 0.05, '#ffd23e', 0.02); }), ...at); drop.scale.setScalar(1.5);
    for (let i = 0; i < 14; i++) this.put(part((k) => k.ball(0.05, 0, 0.04, 0, '#ffb300')), at[0] - i * 0.24 + Math.sin(i) * 0.2, at[1] - i * 0.12);
    $('#wBook').hidden = false; $('#wBook').innerHTML = '<b>Suraag</b>'; const note = (t) => { const e = document.createElement('p'); e.textContent = t; $('#wBook').append(e); };
    while (left.length) {
      const i = await this.any(left.map((k) => (k === 'clue' ? { at, label: 'Nishaan dekho' } : { npc: k })), `Suraag dhoondo, ${left.length} baaki`), k = left.splice(i, 1)[0];
      if (k === 'clue') { await this.line('me', c.note); note(c.clue); drop.visible = false; } else { await this.say(k, `q${k[0]}_${who}`); note(k === 'gupta' ? { phupha: 'Gupta: chashme wala, moochh mein boondi', bunty: 'Gupta: beat pe chal raha tha', bandar: 'Gupta: ped se gaya' }[who] : { phupha: 'Bua: jo har shaadi mein naraaz hota hai', bunty: 'Bua: kaan pe tawa', bandar: 'Bua: chor ki poonchh thi' }[who]); } this.audio.fx('pickup');
    }
    await this.talkTo('halwai', 'Halwai ji ko chor ka naam batao'); let names = shuffle(Object.keys(CULPRIT)), first = true;
    for (;;) {
      const g = await this.ask('halwai', 'Toh batao, kisne khaaye mere laddoo?', names.map((n) => [CULPRIT[n].name, n]));
      if (g === who) { await this.line(who === 'bandar' ? 'bandar' : who, who === 'bandar' ? 'Khee khee khee!' : BOOK[c.say][2], who === 'bandar' ? null : c.say); if (who === 'bandar') await this.say('halwai', 'qh_bandar'); await this.say('halwai', 'qh_ok'); this.add(first ? 8 : 3, first ? 1100 : 501, first ? 'Jasoos No. 1!' : 'Der se sahi, pakda toh!'); break; }
      first = false; names = names.filter((n) => n !== g); this.add(-4, 0, 'Galat aadmi! Izzat gayi.'); await this.say('halwai', 'qh_no');
    }
    await this.sleep(1);
  }

  async phupha() {
    await this.talkTo('phupha', 'Phupha ji ko manao'); await this.say('phupha', 'qp_1');
    await this.use(SPOT.vip, 'VIP kursi uthao', 'Stage ke paas se VIP kursi lao'); this.audio.fx('land'); this.carry(this.throne);
    await this.talkTo('phupha', 'Kursi Phupha ji tak pahunchao'); this.carry(null); const n = this.npc.phupha; this.stool.visible = false; this.throne.position.set(n.x, 0, n.z); this.throne.rotation.y = n.g.rotation.y; this.audio.fx('land');
    let v = 78; const show = () => this.meter('Naraazgi', v, v > 60 ? '#e0103a' : v > 30 ? '#ffb300' : '#2fd08a'); show(); const list = shuffle(Object.keys(SHIKAYAT));
    for (const k of list) {
      await this.say('phupha', k); const a = shuffle(SHIKAYAT[k].map((t, i) => [t, i])), g = await this.ask('phupha', BOOK[k][2], a); v = clamp(v + [-27, -9, 16][g], 0, 100); show(); if (g === 2) { n.g.userData.rig.rotation.y = 0.5; this.audio.fx('slap', 0.5); }
      await this.say('phupha', ['qp_good', 'qp_mid', 'qp_bad'][g]); if (v <= 8 || v >= 100) break;
    }
    const ok = v <= 45; n.mood = ok ? '' : 'angry'; if (!ok) n.sit = false; await this.say('phupha', ok ? 'qp_win' : 'qp_lose'); this.meter(); this.add(v <= 12 ? 8 : ok ? 4 : -7, v <= 12 ? 2100 : ok ? 501 : 0, ok ? 'Phupha ji maan gaye!' : 'Phupha ji plate lekar nikal gaye!'); await this.sleep(1);
  }

  async ghodi() {
    await this.talkTo('dulha', 'Dulha pareshaan hai, baat karo'); await this.say('dulha', 'ql_1'); await this.say('dulha', 'ql_2');
    const h = this.npc.ghodi, carrot = () => part((k) => { k.cone(0.09, 0.46, 0, 0.3, 0, '#ff7a1f', Math.PI, 0, 0, 10); for (let i = 0; i < 4; i++) k.limb([0, 0.5, 0], [Math.cos(i * 1.6) * 0.1, 0.74, Math.sin(i * 1.6) * 0.1], 0.025, '#3f8f3a'); }), runs = [[-40, 12], [-37, -2], [-30, 21], [-18, 7.5], [-43, 21]]; let leg = 0; [h.x, h.z] = runs[0];
    let got = 0; const spots = shuffle([[-29, -7.2], [14.4, 17], [7.5, -12], [-16, 21.6], [24, 20]]).slice(0, 3).map(([x, z]) => ({ at: [x, z], label: 'Gaajar uthao', o: this.put(carrot(), x, z, 0.15) })); this.hooks.add(() => spots.forEach((s) => { s.o.rotation.y = this.t * 2; }));
    while (spots.length) { const i = await this.any(spots, `Gaajar jama karo, ${got} / 3`); spots[i].o.visible = false; spots.splice(i, 1); got++; this.audio.fx('pickup'); }
    await this.talkTo('pandit', 'Pandit ji se poochho, ghodi kidhar gayi'); await this.say('pandit', 'qn_ghodi'); this.free();
    // She bolts when somebody runs at her, and comes closer to somebody who walks.
    let calm = 0, spooks = 0, caught = false; const go = { x: h.x, z: h.z };
    const mind = (dt) => {
      const d = Math.hypot(h.x - this.me.p.x, h.z - this.me.p.z); if (caught) { const T = this.me.p; if (d > 2.3) { go.x = T.x; go.z = T.z; h.want = Math.min(6, 1.5 + (d - 2.3) * 2.4); } else h.want = 0; } else if (d < 9 && this.me.v > 4.3 && h.want !== 8) { spooks++; calm = 0; leg = (leg + 1) % runs.length; [go.x, go.z] = runs[leg]; h.want = 8; this.toast('Bhaag gayi! Daudna mat, dheere chalo.', true); this.audio.fx('moo', 0.3); }
      const gx = go.x - h.x, gz = go.z - h.z, gd = Math.hypot(gx, gz); if (!caught && gd < 0.6) h.want = 0; const a = Math.atan2(-gx, -gz); if (gd > 0.3 && h.want) { h.ry += turn(a - h.ry) * Math.min(1, dt * 5); this.place.move(h, (gx / gd) * h.v * dt, (gz / gd) * h.v * dt, 0.6); } else if (!caught && d < 7) h.ry += turn(Math.atan2(-(this.me.p.x - h.x), -(this.me.p.z - h.z)) - h.ry) * dt * 2; h.v += ((h.want || 0) - h.v) * Math.min(1, dt * 4);
      if (!caught) { if (d < 6 && this.me.v < 4.3) calm += dt * (d < 3.4 ? 42 : 16); else calm = Math.max(0, calm - dt * 8); calm = Math.min(100, calm); this.meter('Ghodi ka bharosa', calm, calm > 65 ? '#2fd08a' : '#ffb300'); }
    }; h.y = 0; this.hooks.add(mind);
    await this.any([{ npc: 'ghodi', when: () => calm >= 100 || Math.hypot(h.x - this.me.p.x, h.z - this.me.p.z) < 2.6 && calm > 60, label: 'Gaajar khilao' }], 'Ghodi ke paas DHEERE jao, daudna mana hai'); caught = true; h.r = 0; this.meter(); this.audio.fx('cheer', 0.5); await this.line('me', 'Le, gaajar kha. Aur chal, tera dulha ro raha hai.'); this.free();
    await this.any([{ npc: 'dulha', when: () => Math.hypot(h.x - this.npc.dulha.x, h.z - this.npc.dulha.z) < 7 }], 'Ghodi ko Dulhe tak le jao'); await this.say('dulha', 'ql_ok'); this.add(spooks < 2 ? 8 : spooks < 4 ? 4 : 1, 1100, 'Ghodi wapas, dulha khush!'); await this.sleep(1);
  }

  async batti() {
    this.place.torch.intensity = 60; await this.talkTo('current', 'Torch leke Current Lal ko dhoondo'); await this.say('current', 'qc_1'); await this.say('current', 'qc_2');
    const left = SPOT.fuse.map(([x, z], i) => ({ at: [x + [0, 0, 1][i], z + [1, -1, 0][i]], label: 'Fuse box kholo' })), start = this.t; let n = 0, shocks = 0;
    while (left.length) { const i = await this.any(left, `Fuse box theek karo, ${n} / 3`); this.frozen = true; shocks += await this.fuse(3 + n); left.splice(i, 1); n++; this.audio.fx('shield'); this.toast(`Fuse ${n} theek!`); if (n === 2 && this.t - start > 75) await this.say('current', 'qc_slow'); this.free(); }
    this.place.torch.intensity = 0; this.place.time('raat'); this.audio.fx('cheer'); this.party(5); this.cam.mode = (c) => { const q = this.t * 0.12; c.pos.set(Math.sin(q) * 22, 13, 8 + Math.cos(q) * 20); c.look.set(0, 3, -12); c.fov = 58; }; await this.say('current', 'qc_ok'); this.cam.mode = 'walk'; this.cam.cut = true; this.add(shocks === 0 ? 8 : shocks < 3 ? 4 : 0, 1100, 'Batti aa gayi!'); await this.sleep(1);
  }
  /** Watch the lights, press the same order. Returns how many shocks it took. */
  async fuse(n) {
    const box = $('#wGame'); box.hidden = false; box.innerHTML = '<div class="fuse"><p></p><div></div></div>'; const p = box.querySelector('p'), pad = box.querySelector('.fuse div'); const hits = []; let shocks = 0;
    const b = COLORS.map((c, i) => { const e = document.createElement('button'); e.style.setProperty('--c', c); e.setAttribute('aria-label', ['Laal', 'Peela', 'Hara', 'Neela'][i]); e.textContent = i + 1; e.onclick = () => hits.push(i); pad.append(e); return e; }); this.numbers = (i) => hits.push(i); // quick presses wait in line
    const glow = async (i, s) => { b[i].classList.add('on'); this.tone(NOTES[i], s); await this.sleep(s); b[i].classList.remove('on'); await this.sleep(0.12); };
    for (;;) {
      const seq = (this.seq = Array.from({ length: n }, () => Math.floor(Math.random() * 4))); p.textContent = 'Dhyaan se dekho'; box.dataset.go = 0; await this.sleep(0.7); for (const i of seq) await glow(i, 0.42); p.textContent = 'Ab wahi kram dabao'; box.dataset.go = 1; hits.length = 0; let ok = true;
      for (const i of seq) { await this.wait(() => hits.length); const h = hits.shift(); await glow(h, hits.length ? 0.05 : 0.16); if (h !== i) { ok = false; break; } } if (ok) break;
      shocks++; this.audio.fx('crash', 0.6); this.flash?.(); for (let i = 0; i < 26; i++) this.fx.add(this.me.p.x, 1.5, this.me.p.z, (Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6, 0.14, 0.5, pick(['#7fd4ff', '#fff', '#ffe06b']), { g: -9 }); this.run.iz = clamp(this.run.iz - 1, -10, 8); box.hidden = true; await this.say('current', 'qc_bad'); $('#wPanel').hidden = true; this.talker = null; box.hidden = false;
    }
    box.hidden = true; box.innerHTML = ''; this.numbers = null; return shocks;
  }

  async naagin() {
    await this.talkTo('bunty', 'DJ Bunty se milo'); await this.say('bunty', 'qd_1'); await this.use(SPOT.stage, 'Stage sambhaalo', 'Stage par chadho', { r: 1.6 });
    for (;;) {
      const score = await this.dance(), g = score >= 0.72 ? 0 : score >= 0.42 ? 1 : 2; await this.say('bunty', ['qd_good', 'qd_mid', 'qd_bad'][g]);
      if (g === 2 && (await this.ask('bunty', 'Ek aur mauka?', [['Haan, bhidne do!', 1], ['Nahi bhai, kamar gayi', 0]]))) continue; this.add([8, 3, -5][g], [2500, 1100, 51][g], ['Stage hila diya!', 'Uncle ne bhi taali bajayi.', 'Video viral. Galat wajah se.'][g]); break;
    }
    await this.sleep(1);
  }
  /** Arrows fall in time with the band. Returns 0 to 1. */
  async dance() {
    const A = this.audio, spb = 60 / 152, box = $('#wGame'); this.frozen = true; $('#wPanel').hidden = true; this.talker = null; this.me.p.set(28.4, 0.84, -11); this.me.h = Math.PI / 2; this.mood = 'dance'; for (const c of this.crowd) c.old = c.mood; for (const c of this.crowd) { c.g.userData.sit = 0; c.mood = pick(['cheer', 'dance']); }
    this.cam.mode = (c) => { const tall = innerWidth < innerHeight, q = Math.sin(this.t * 0.35) * 0.45; c.pos.set(28.4 - Math.cos(q) * (tall ? 7 : 5.4), tall ? 2.7 : 2.3, -11 + Math.sin(q) * 5); c.look.set(28.6, tall ? 1.1 : 1.75, tall ? -11 : -9.5); c.fov = 52; }; this.cam.cut = true;
    box.hidden = false; box.innerHTML = '<div class="dance"><canvas aria-hidden="true"></canvas><div></div><p></p></div>'; const cv = box.querySelector('canvas'), pads = box.querySelector('.dance div'), word = box.querySelector('p'), d = Math.min(2, devicePixelRatio), g = cv.getContext('2d'), R = cv.getBoundingClientRect(); cv.width = R.width * d; cv.height = R.height * d;
    const press = [], ARROWS = ['←', '↓', '↑', '→'], down = (i) => press.push(i); ARROWS.forEach((a, i) => { const b = document.createElement('button'); b.textContent = a; b.style.setProperty('--c', COLORS[i]); b.addEventListener('pointerdown', (e) => { e.preventDefault(); down(i); }); pads.append(b); }); this.numbers = down; this.arrows = down;
    A.mode = 'hot'; const live = A.ctx?.state === 'running', now = () => (live ? A.ctx.currentTime : this.t), beat0 = live ? A.next + ((16 - (A.step % 16)) % 16) * (60 / 152 / 4) + spb * 4 : this.t + 2, notes = []; let lane = 1;
    for (let b = 0; b < 52; b++) if (b < 16 ? b % 2 === 0 : b < 32 ? b % 4 !== 3 : b % 8 !== 7) { lane = (lane + 1 + Math.floor(Math.random() * 3)) % 4; notes.push({ at: beat0 + b * spb, lane, s: null }); }
    this.notes = notes; this.now = now; const end = beat0 + 53 * spb, shine = [0, 0, 0, 0]; let sum = 0, combo = 0;
    await this.wait((dt) => {
      const t = now(), w = cv.width / 4, H = cv.height, line = H - w * 0.55, fall = 1.5;
      while (press.length) { const i = press.shift(); shine[i] = 1; const n = notes.find((q) => q.s === null && q.lane === i && Math.abs(q.at - t) < 0.24); if (!n) continue; const e = Math.abs(n.at - t); n.s = e < 0.11 ? 1 : 0.6; n.hit = t; sum += n.s; combo++; word.textContent = n.s === 1 ? pick(['EK NUMBER!', 'AAG!', 'NAAGIN!']) : 'THEEK THEEK'; this.fx.burst(this.V.set(this.me.p.x, 2, this.me.p.z), 8, ['#ffb300', '#ff3d8f', '#3dffc0'], { size: 0.2 }); }
      for (const n of notes) if (n.s === null && t - n.at > 0.24) { n.s = 0; combo = 0; word.textContent = 'MISS!'; }
      g.clearRect(0, 0, cv.width, H); g.fillStyle = 'rgba(30,10,38,.62)'; g.fillRect(0, 0, cv.width, H); g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 4; i++) { shine[i] = Math.max(0, shine[i] - dt * 5); g.globalAlpha = 0.28 + shine[i] * 0.7; g.strokeStyle = COLORS[i]; g.lineWidth = 3 * d; g.beginPath(); g.arc((i + 0.5) * w, line, w * 0.38, 0, 7); g.stroke(); } g.globalAlpha = 1;
      for (const n of notes) { const y = line - ((n.at - t) / fall) * line; if (n.s > 0 || y < -w || y > H + w) continue; g.globalAlpha = n.s === 0 ? 0.3 : 1; g.fillStyle = COLORS[n.lane]; g.beginPath(); g.arc((n.lane + 0.5) * w, y, w * 0.35, 0, 7); g.fill(); g.fillStyle = '#1c0a22'; g.font = `800 ${w * 0.46}px "Baloo 2 Variable", sans-serif`; g.fillText(ARROWS[n.lane], (n.lane + 0.5) * w, y + w * 0.03); } g.globalAlpha = 1;
      const seen = notes.filter((n) => n.s !== null).length; this.meter('Josh', seen ? (sum / seen) * 100 : 50, '#ffb300'); return t > end;
    });
    box.hidden = true; box.innerHTML = ''; this.numbers = this.arrows = null; this.mood = ''; A.mode = 'menu'; this.meter(); A.fx('cheer'); this.crowd.forEach((c, i) => { c.mood = c.old; c.g.userData.sit = GUESTS[i][3]; }); this.cam.mode = 'walk'; this.cam.cut = true; return sum / notes.length;
  }

  async joota() {
    await this.talkTo('dulha', 'Dulha nange paaon hai. Baat karo'); await this.say('dulha', 'ql_shoe'); await this.talkTo('simmi', 'Saali gang ki leader Simmi se milo'); await this.say('simmi', 'qy_1');
    const places = { tree: [-21, 10.5], dj: [27, 11.4], tapri: [7.6, 19.6], kitchen: [-37, -10.5], hay: [-39.4, 6.6] }, k = pick(Object.keys(places)), ids = Object.keys(places); await this.say('simmi', `qy_${k}`);
    const list = ids.map((id) => ({ at: places[id], label: 'Yahan dhoondo', id, quiet: true })), [x, z] = places[k]; let wrong = 0; const warm = () => { const q = Math.hypot(this.me.p.x - x, this.me.p.z - z), v = clamp(100 - q * 2.1, 4, 100); this.meter(q < 6 ? 'Aag lagi hai!' : q < 16 ? 'Garam' : q < 32 ? 'Gunguna' : 'Ekdum thanda', v, v > 85 ? '#ff3b4e' : v > 62 ? '#ff8a1f' : '#3fa4ff'); }; this.hooks.add(warm);
    for (;;) { const i = await this.any(list, BOOK[`qy_${k}`][2]), id = list[i].id; list.splice(i, 1); if (id === k) break; wrong++; await this.line('me', pick(['Yahan sirf ek akela moza mila. Zinda hai shayad.', 'Yahan kuch nahi, bas kisi ka purana lifafa. Khaali.', 'Joote nahi, ek baraati mila. So raha tha.'])); }
    this.hooks.delete(warm); this.meter(); this.audio.fx('garland'); const shoes = part((q) => { for (const s of [-1, 1]) { q.round(0.13, 0.09, 0.34, 0.04, s * 0.1, 0.06, 0, '#c98a1c'); q.cone(0.05, 0.14, s * 0.1, 0.12, -0.2, '#ffc42e', -0.9); q.ball(0.03, s * 0.1, 0.12, -0.08, '#d6006e'); } }); this.carry(shoes); await this.line('me', 'Mil gaye! Aur mehek... gulaab nahi hai.');
    await this.talkTo('simmi', 'Joote leke Simmi ke paas jao'); await this.say('simmi', 'qy_2'); let price = 51000, mood = 3, threat = false, paid = 0; const floor = 6500 + Math.floor(Math.random() * 5) * 1000;
    while (!paid) {
      this.meter(`Simmi maangti hai ${rupees(price)}`, (mood / 3) * 100, '#ff4f9a'); const low = Math.round((price * 0.12) / 100) * 100 + 1, mid = Math.round((price * 0.38) / 100) * 100 + 1, high = Math.round((price * 0.72) / 100) * 100 + 1;
      const a = await this.ask('simmi', `Bolo, kitna doge? ${rupees(price)} se kam mat bolna!`, [[`${rupees(low)}, aur ek selfie`, low], [`${rupees(mid)}, final`, mid], [`${rupees(high)}, chalo khush raho`, high], ...(threat ? [] : [['Phupha ji ko bula lun kya?', -1]])]);
      if (a < 0) { threat = true; price = Math.round((price * 0.5) / 1000) * 1000; await this.line('simmi', `Phupha ji?! Nahi nahi! Achha ${rupees(price)}, par unko mat bulana!`); continue; }
      if (a >= floor && a >= price * 0.35) { paid = a; break; } mood -= a < floor * 0.6 ? 2 : 1; if (mood <= 0) { await this.say('simmi', 'qy_angry'); paid = Math.max(price, 21000); this.toast(`Simmi ne zabardasti ${rupees(paid)} nikalwa liye!`, true); break; } price = Math.max(floor, Math.round((price * 0.68) / 1000) * 1000); await this.say('simmi', a < floor * 0.6 ? 'qy_hi' : 'qy_mid');
    }
    this.meter(); if (mood > 0) await this.say('simmi', 'qy_deal'); await this.talkTo('dulha', 'Dulhe ko joote pehnao'); this.carry(null); this.scene.remove(shoes); await this.say('dulha', 'ql_last'); this.add((paid <= 12001 ? 8 : paid <= 20001 ? 4 : -4) - Math.min(3, wrong), Math.max(0, 21000 - paid) / 10, paid <= 12001 ? 'Sasta soda!' : paid <= 20001 ? 'Joote wapas!' : 'Joote wapas, jeb khaali!'); await this.sleep(1);
  }

  async baaraat() {
    Object.assign(this.npc.ghodi, { x: -5.2, z: -18.4, ry: Math.PI }); await this.talkTo('pandit', 'Pandit ji se aakhri ijaazat lo'); await this.say('pandit', 'qn_last'); await this.talkTo('dulha', 'Ghodi par baitho, baaraat nikaalo'); await this.say('dulha', 'ql_last'); this.free();
    const place = await this.race(); if (!place) return this.list(); // they closed the race
    const iz = (this.run.iz = { 1: 8, 2: 4, 3: 2 }[place] || -5); this.save.izzat[6] = iz; this.save.shagun[6] = place === 1 ? 5100 : 1100; this.run = { iz: 0, sh: 0 }; this.save.done = 7; this.keep();
    this.reset(); this.on = true; this.place.time('raat'); this.setScreen('walk'); const z = this.izzat, e = z >= 72 && place <= 3 ? 'a' : z >= 45 ? 'b' : 'c'; Object.assign(this.npc.dulha, { x: 30.4, z: -11.9, ry: Math.PI / 2, mood: 'cheer' }); this.bride ||= person('dulhan'); this.bride.position.set(30.4, 0.84, -10.3); this.bride.rotation.y = Math.PI / 2; this.scene.add(this.bride); this.things.add(this.bride); this.me.p.set(28.6, 0.84, -8.2); this.me.h = 1.1; this.mood = 'dance';
    for (const c of this.crowd) { c.g.userData.sit = 0; c.mood = e === 'c' ? '' : pick(['cheer', 'dance']); } Object.assign(this.npc.phupha, { x: 22, z: -9, ry: -1.4, sit: false, mood: e === 'a' ? 'dance' : 'angry' }); this.stool.visible = false;
    this.party(14); this.frozen = true; this.audio.mode = 'hot'; this.title({ a: 'Shaadi of the Century', b: 'Shaadi Mubarak', c: 'Shaadi... ho gayi' }[e], 'Anjaam'); this.cam.mode = (c) => { const q = -Math.PI / 2 + Math.sin(this.t * 0.16) * 0.7; c.pos.set(30 + Math.sin(q) * 12, 4.6, -11 + Math.cos(q) * 12); c.look.set(30.4, 2, -11); c.fov = 54; };
    this.audio.cut(); await this.line('ann', BOOK[`qk_end${e}`][2], `qk_end${e}`); await this.sleep(1.5); $('#wPanel').hidden = true; this.mood = ''; this.card({ a: 'Shaadi of the Century', b: 'Shaadi Mubarak!', c: 'Group chat ka legend' }[e], `“${BOOK[`qk_end${e}`][2]}”`, `Race mein number ${place}. Izzat ${z} / 100. ${e === 'a' ? 'Isse achha anjaam nahi hai.' : 'Kahaniyan dobara khelo, doosra anjaam dekho.'}`, 7); this.frozen = true;
  }
  /** Fireworks over the yard for a few seconds. */
  party(s) { const end = this.t + s, f = (dt) => { if (this.t > end) return this.hooks.delete(f); if (Math.random() > dt * 5) return; const x = (Math.random() - 0.5) * 50, y = 12 + Math.random() * 9, z = -22 + Math.random() * 22, c = pick([['#ffb300', '#fff3dc'], ['#ff3d8f', '#ffd23e'], ['#3dffc0', '#59c7ff']]); for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1); this.fx.add(x, y, z, Math.sin(b) * Math.cos(a) * 6, Math.cos(b) * 6, Math.sin(b) * Math.sin(a) * 6, 0.4, 1.2, c[i % 2], { g: -3 }); } this.audio.fx('firework', 0.3); }; this.hooks.add(f); }

  // ---------- each frame ----------
  tick(dt) {
    this.t += dt; const P = this.place, me = this.me; for (const h of [...this.hooks]) h(dt); this.walk(dt);
    for (const w of [...this.waits]) { let v; if (this.waits.includes(w) && (v = w.fn(dt))) { this.waits = this.waits.filter((q) => q !== w); w.res(v); } }
    for (const n of Object.values(this.npc)) this.npcStep(n, dt); this.crowd.forEach((c) => { const near = c.g.position.distanceTo(this.camera.position) < 45; c.g.visible = near || this.quality() > 1; if (near) animate(c.g, dt, this.t, 0, c.mood); });
    me.g.position.copy(me.p); me.g.rotation.y += turn(me.h - me.g.rotation.y) * (1 - Math.exp(-12 * dt)); animate(me.g, dt, this.t, me.v, this.mood || (this.hold ? 'carry' : ''));
    if (this.hold) { const big = this.hold === this.throne; this.hold.position.set(me.p.x - Math.sin(me.h) * (big ? 0.62 : 0.46), me.p.y + (big ? 0.55 : 1.05), me.p.z - Math.cos(me.h) * (big ? 0.62 : 0.46)); this.hold.rotation.y = me.h; }
    if (P.torch.intensity) { P.torch.position.set(me.p.x - Math.sin(me.h) * 0.3, me.p.y + 1.3, me.p.z - Math.cos(me.h) * 0.3); P.torch.target.position.set(me.p.x - Math.sin(me.h) * 8, 0.4, me.p.z - Math.cos(me.h) * 8); P.torch.target.updateMatrixWorld(); }
    for (const e of this.env) if (e.visible) { e.rotation.y = this.t * 2; e.position.y = 0.9 + Math.sin(this.t * 3 + e.userData.i) * 0.1; if (!this.frozen && e.position.distanceTo(this.V.set(me.p.x, 0.9, me.p.z)) < 1.1) { e.visible = false; this.save.lifafe.push(e.userData.i); this.keep(); this.audio.fx('garland', 0.5); this.fx.burst(e.position, 22, ['#ffc42e', '#c4161c', '#fff3dc'], { size: 0.2 }); this.toast(`Lifafa mila! ${rupees(251)}. ${this.save.lifafe.length} / ${LIFAFE.length}`); if (this.tale < 0) this.goal = { text: this.save.lifafe.length === LIFAFE.length ? 'Saare lifafe mil gaye, lifafa king!' : `Chhupe hue lifafe: ${this.save.lifafe.length} / ${LIFAFE.length}` }; } }
    this.near(); this.view(dt); P.update(this.t, me.p, this.camera); this.fx.update(dt); this.hud(dt);
  }
  npcStep(n, dt) {
    const g = n.g, d = Math.hypot(n.x - this.camera.position.x, n.z - this.camera.position.z); g.visible = !n.hide; g.position.set(n.x, this.place.groundY(n.x, n.z), n.z); if (this.talker !== n.id) g.rotation.y += turn(n.ry - g.rotation.y) * Math.min(1, dt * 5);
    if (n.id === 'ghodi') { n.step += n.v * dt * 1.5; const a = Math.min(0.75, n.v * 0.16); g.userData.legs.forEach((l, i) => { l.rotation.x = Math.sin(n.step + [0, 0.7, 2.7, 3.4][i]) * a; }); g.position.y += Math.abs(Math.sin(n.step)) * 0.1 * a; return; }
    if (n.id === 'bandar') { g.position.y += Math.abs(Math.sin(this.t * 3)) * 0.05; g.rotation.z = Math.sin(this.t * 2) * 0.06; return; }
    g.userData.sit = n.sit ? 1 : 0; if (d < 45) animate(g, dt, this.t, 0, this.talker === n.id && n.mood !== 'angry' ? '' : n.mood);
  }
  walk(dt) {
    const k = this.keys, me = this.me, s = this.stick; let x = s.x, y = s.y, run = Math.hypot(x, y) > 0.93 || k.has('ShiftLeft') || k.has('ShiftRight'); if (k.has('KeyA') || k.has('ArrowLeft')) x = -1; if (k.has('KeyD') || k.has('ArrowRight')) x = 1; if (k.has('KeyW') || k.has('ArrowUp')) y = 1; if (k.has('KeyS') || k.has('ArrowDown')) y = -1;
    const m = Math.min(1, Math.hypot(x, y)); if (this.frozen || m < 0.12) { me.v += (0 - me.v) * Math.min(1, dt * 12); return; }
    const q = this.cam.yaw, fx = -Math.sin(q) * y + Math.cos(q) * x, fz = -Math.cos(q) * y - Math.sin(q) * x, want = this.hold === this.throne ? 3 : run ? 6.8 : 1.4 + m * 2; me.h = Math.atan2(-fx, -fz); me.v += (want - me.v) * Math.min(1, dt * 9);
    const l = Math.hypot(fx, fz); this.place.move(me.p, (fx / l) * me.v * dt, (fz / l) * me.v * dt, 0.34, [...Object.values(this.npc).filter((n) => !n.hide).map((n) => [n.x, n.z, n.r]), ...this.crowd.map((c) => [c.x, c.z, c.r])]);
    if (this.cam.idle > 1) this.cam.yaw += turn(me.h - this.cam.yaw) * dt * 1.25 * Math.max(0, 0.45 + Math.cos(turn(me.h - this.cam.yaw)) * 0.55); // the camera drifts round behind you
    const step = Math.floor(me.g.userData.step * 1.35 / Math.PI); if (step !== this.foot) { this.foot = step; if (me.v > 1 && this.audio.out && this.audio.on.sfx) this.audio.hiss(this.audio.ctx.currentTime, 0.05, me.v > 5 ? 0.12 : 0.06, 700, 1, this.audio.sfx); if (me.v > 5) this.fx.add(me.p.x, me.p.y + 0.08, me.p.z, 0, 0.5, 0, 0.3, 0.5, '#c9b08c', { grow: 0.7, fade: 0.35 }); }
  }
  /** What can be used from here, and the button for it. */
  near() {
    let best = null, d0 = 99; const p = this.me.p; if (!this.frozen && !this.busy) {
      for (const q of this.quests) { const n = q.npc && this.npc[q.npc], [x, z] = n ? [n.x, n.z] : q.at, d = Math.hypot(x - p.x, z - p.z) - 0.6; if (d < (q.r || (n ? 2.5 : 1.7)) && d < d0 && (!q.when || q.when())) { d0 = d; best = { q, text: q.label || `Baat karo: ${NAMES[q.npc]}` }; } }
      if (!best) for (const n of Object.values(this.npc)) { const d = Math.hypot(n.x - p.x, n.z - p.z); if (!n.mute && !n.hide && d < 2.1 && d < d0) { d0 = d; best = { idle: n.id, text: `Gappe maaro: ${NAMES[n.id]}` }; } }
    }
    this.can = best; const b = $('#wTalk'); b.hidden = !best; if (best && this.canText !== best.text) { this.canText = best.text; b.querySelector('span').textContent = best.text; }
  }
  async act() {
    if (this.frozen) { this.tapped = true; return; } const c = this.can; if (!c) return; this.audio.fx('click'); if (c.q) { this.pressed = c.q; this.can = null; this.frozen = true; return; }
    this.busy = true; this.face(c.idle); await this.say(c.idle, pick(IDLE[c.idle])); this.free(); this.busy = false;
  }
  view(dt) {
    const c = this.cam, me = this.me, tall = innerWidth < innerHeight; c.idle += dt; const V = this.V, n = this.talker && this.npc[this.talker];
    if (typeof c.mode === 'function') c.mode(c); else if (n) { // close-up of whoever is talking, over the player's shoulder when they stand together
      const y = this.place.groundY(n.x, n.z), far = Math.hypot(n.x - me.p.x, n.z - me.p.z) > 5, a = n.beast && !far ? me.h + Math.PI : n.g.rotation.y + Math.PI + 0.0, s = Math.sin(a), k = Math.cos(a), d = n.id === 'ghodi' ? 4.2 : n.beast ? 1.9 : tall ? 2.7 : 2.25, hh = n.id === 'ghodi' ? 1.7 : n.beast ? 0.62 : n.sit ? 1.3 : 1.62, side = tall ? 0.55 : 0.95;
      c.pos.set(n.x + s * d + k * side, y + hh + 0.12, n.z + k * d - s * side); c.look.set(n.x - k * (tall ? 0 : 0.28), y + hh - (tall ? 0.34 : 0.2), n.z + s * (tall ? 0 : 0.28)); c.fov = tall ? 46 : 40;
    } else {
      const h = V.set(me.p.x, me.p.y + 1.55, me.p.z), cp = Math.cos(c.pitch), dir = this.DIR.set(Math.sin(c.yaw) * cp, Math.sin(c.pitch), Math.cos(c.yaw) * cp), max = (tall ? 5.6 : 4.7) + me.v * 0.12, d = this.place.clear(h, dir, max); c.d += (d - c.d) * (d < c.d && !this.place.soft ? 1 : Math.min(1, dt * (d < c.d ? 9 : 4))); c.pos.copy(h).addScaledVector(dir, c.d); c.look.copy(h); c.look.y += 0.1; c.fov = (tall ? 66 : 58) + me.v * 0.7;
    }
    const near = n || typeof c.mode === 'function', kk = c.cut || (near && c.was !== this.talker) ? 1 : 1 - Math.exp(-(near ? 7 : 16) * dt); c.was = this.talker; c.cut = false; c.at ||= c.look.clone(); this.camera.position.lerp(c.pos, kk); c.at.lerp(c.look, kk); this.camera.lookAt(c.at); this.camera.fov += (c.fov - this.camera.fov) * (kk === 1 ? 1 : Math.min(1, dt * 6)); this.camera.updateProjectionMatrix(); me.g.visible = !(n && Math.hypot(this.camera.position.x - me.p.x, this.camera.position.z - me.p.z) < 1.9); document.body.dataset.film = near ? 1 : 0;
  }
  hud(dt) {
    const g = this.goal, p = this.me.p; let to = null, best = 1e9; if (g?.list) for (const q of g.list) { if (q.quiet) continue; const n = q.npc && this.npc[q.npc], [x, z] = n ? [n.x, n.z] : q.at, d = Math.hypot(x - p.x, z - p.z); if (d < best) { best = d; to = [x, z, n ? (n.sit ? 1.75 : n.id === 'ghodi' ? 2.6 : 2.3) : 1.3]; } }
    this.mark.visible = !!to && !this.talker; if (to) { this.mark.position.set(to[0], this.place.groundY(to[0], to[1]), to[1]); this.mark.children[0].position.y = to[2] + 0.35 + Math.sin(this.t * 4) * 0.12; this.mark.children[0].rotation.y = this.t * 2; this.beamMat.opacity = Math.min(0.2, best * 0.012); }
    if ((this.slow = (this.slow || 0) - dt) > 0) return; this.slow = 0.08; const put = (q, v) => { const e = $(q); if (e.textContent !== v) e.textContent = v; };
    $('#wGoal').hidden = !g; if (g) { put('#wGoal b', g.text); put('#wGoal span', to ? `${Math.round(best)} m` : ''); } put('#wMoney', rupees(this.shagun)); $('#wIz b').style.width = `${this.izzat}%`; $('#wIz').style.setProperty('--c', this.izzat > 60 ? '#2fd08a' : this.izzat > 38 ? '#ffb300' : '#ff3b4e');
    // round map, turned so that forward is up
    const c = $('#wMap'), S = c.width, m = c.getContext('2d'), z = (S / 2) / 26, map = this.place.map; m.clearRect(0, 0, S, S); m.save(); m.beginPath(); m.arc(S / 2, S / 2, S / 2, 0, 7); m.clip(); m.fillStyle = '#7f7f42'; m.fillRect(0, 0, S, S); m.translate(S / 2, S / 2); m.rotate(this.cam.yaw); m.scale(z, z); m.translate(-p.x, -p.z); m.drawImage(map, -W / 2, -D / 2, map.width / PX, map.height / PX);
    m.fillStyle = 'rgba(92,46,66,.82)'; for (const b of this.place.boxes) if (b[4] > 2.3) m.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); m.fillStyle = '#4f7a35'; for (const r of this.place.rounds) if (r[3] >= 3) { m.beginPath(); m.arc(r[0], r[1], 1.5, 0, 7); m.fill(); } m.fillStyle = '#fff3dc'; for (const n of Object.values(this.npc)) if (!n.mute) { m.beginPath(); m.arc(n.x, n.z, 0.75, 0, 7); m.fill(); } m.restore();
    const dot = (x, zz, r, col) => { const dx = (x - p.x) * z, dz = (zz - p.z) * z, q = this.cam.yaw, X = dx * Math.cos(q) - dz * Math.sin(q), Y = dx * Math.sin(q) + dz * Math.cos(q), l = Math.hypot(X, Y), f = Math.min(1, (S / 2 - r * 1.6) / (l || 1)); m.beginPath(); m.arc(S / 2 + X * f, S / 2 + Y * f, r, 0, 7); m.fillStyle = col; m.fill(); m.lineWidth = r * 0.4; m.strokeStyle = '#2a0a33'; m.stroke(); }; if (g?.list) for (const q of g.list) { if (q.quiet) continue; const n = q.npc && this.npc[q.npc]; dot(n ? n.x : q.at[0], n ? n.z : q.at[1], S * 0.05, '#ffb300'); }
    m.save(); m.translate(S / 2, S / 2); m.rotate(this.cam.yaw - this.me.h); m.beginPath(); m.moveTo(0, -S * 0.075); m.lineTo(S * 0.052, S * 0.055); m.lineTo(0, S * 0.025); m.lineTo(-S * 0.052, S * 0.055); m.closePath(); m.fillStyle = '#fff'; m.fill(); m.lineWidth = S * 0.014; m.strokeStyle = '#d6006e'; m.stroke(); m.restore();
  }

  // ---------- hands ----------
  controls() {
    const on = () => document.body.dataset.screen === 'walk', V = $('#view'), knob = $('#wStick i'); let sid = null, sx = 0, sy = 0, cid = null, cx = 0, cy = 0, moved = 0;
    addEventListener('keydown', (e) => {
      if (!on() || e.target.closest?.('input')) return; const n = /^(Digit|Numpad)([1-4])$/.exec(e.code), a = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'].indexOf(e.code); if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return;
      if (n) { const i = n[2] - 1; if (this.numbers) this.numbers(i); else if ($('#wOpts').children[i]) this.chosen = i; return; } if (this.arrows && a >= 0) return this.arrows(a); if (['KeyE', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); this.act(); return; } this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    V.addEventListener('pointerdown', (e) => { if (!on()) return; V.setPointerCapture(e.pointerId); if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.5 && sid === null && !this.frozen) { sid = e.pointerId; sx = e.clientX; sy = e.clientY; } else if (cid === null) { cid = e.pointerId; cx = e.clientX; cy = e.clientY; moved = 0; } });
    V.addEventListener('pointermove', (e) => {
      if (e.pointerId === sid) { const dx = (e.clientX - sx) / 52, dy = (sy - e.clientY) / 52, l = Math.max(1, Math.hypot(dx, dy)); this.stick.x = dx / l; this.stick.y = dy / l; if (l > 1.25) { sx = e.clientX - this.stick.x * 65; sy = e.clientY + this.stick.y * 65; } knob.style.transform = `translate(${this.stick.x * 36}px, ${-this.stick.y * 36}px)`; }
      else if (e.pointerId === cid) { const dx = e.clientX - cx, dy = e.clientY - cy; cx = e.clientX; cy = e.clientY; moved += Math.abs(dx) + Math.abs(dy); this.cam.yaw -= dx * 0.0062; this.cam.pitch = clamp(this.cam.pitch + dy * 0.0042, -0.12, 1.05); this.cam.idle = 0; }
    });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) V.addEventListener(t, (e) => { if (e.pointerId === sid) { sid = null; this.stick.x = this.stick.y = 0; knob.style.transform = ''; } else if (e.pointerId === cid) { cid = null; if (t === 'pointerup' && moved < 8 && this.frozen) this.tapped = true; } });
  }
  ui() {
    $('#wTalk').onclick = (e) => { this.act(); e.currentTarget.blur(); }; $('#wPanel').onclick = () => { this.tapped = true; };
    $('#tList').onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b || b.disabled) return; this.audio.start(); this.audio.fx('go'); this.voices(); const i = +b.dataset.i; i < 0 ? this.roam() : this.play(i); }; $('#tRoam').onclick = () => { this.audio.fx('click'); this.roam(); };
    $('#tFresh').onclick = (e) => { const b = e.currentTarget; if (b.dataset.sure !== '1') { b.dataset.sure = 1; b.textContent = 'Pakka? Sab mit jayega'; setTimeout(() => { b.dataset.sure = 0; b.textContent = 'Nayi shaadi shuru karo'; }, 3000); return; } this.save = { done: 0, izzat: {}, shagun: {}, lifafe: [] }; this.run = null; this.keep(); this.drawList(); };
  }
  drawList() {
    this.run = null; const d = this.save.done; $('#tList').innerHTML = TALES.map((t, i) => { const z = this.save.izzat[i], open = i <= d; return `<li><button data-i="${i}" ${open ? '' : 'disabled'}><i>${i + 1}</i><span><b>${open ? t.name : 'Abhi raaz hai'}</b><small>${open ? t.sub : 'Pehle upar wali kahani khelo.'}</small></span><em>${z === undefined ? (open ? 'Khelo' : '') : z > 5 ? '★★★' : z >= 1 ? '★★' : '★'}</em></button></li>`; }).join('');
    $('#tStat').textContent = `Izzat ${this.izzat} / 100, shagun ${rupees(this.shagun)}, lifafe ${this.save.lifafe.length}\u00a0/\u00a0${LIFAFE.length}`; $('#tFresh').hidden = !d;
  }
}
