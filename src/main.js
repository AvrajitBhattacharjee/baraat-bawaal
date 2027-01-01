import '@fontsource/shrikhand'; import '@fontsource-variable/baloo-2'; import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import qrcode from 'qrcode-generator';
import LINES from './lines.json';
import { CHAI, BOX, CHARS, ROUTES, LEVELS, MODES, ITEMS, POPS, MEMES } from './config.js';
import { Sim, BASE_SPEED } from './sim.js';
import { Track, wayOff } from './track.js';
import { paintSigns } from './paint.js';
import { World } from './world.js';
import { Fx } from './fx.js';
import { Audio, FALLS, TALK } from './audio.js';
import { buildHost, buildRider, itemMesh, garlandMesh, trafficMesh, shadow, buildBlock, signMat } from './models.js';
import { Kit, MAT } from './kit.js';
import { solid } from './look.js';

const $ = (q) => document.querySelector(q), body = document.body;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('bb-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bb-' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
body.classList.toggle('touch', touch);

const cfg = { char: 'dulha', route: 'gali', mode: 'race', level: 'easy', ...store.get('cfg', {}) };
const audio = new Audio(); Object.assign(audio.on, store.get('sound', {}));

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.06; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, 1, 0.1, 1200);
const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
const composer = new EffectComposer(renderer, target), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.5, 1.25);
const look3d = new RenderPass(scene, camera); composer.addPass(look3d); composer.addPass(bloom); composer.addPass(new OutputPass());
let quality = store.get('quality', touch ? 1 : 2); // 2 = glow, 1 = plain, 0 = low resolution
function resize() {
  const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio, [0.85, 1.5, 1.35][quality]);
  MAT.glow.color.setScalar(quality > 1 ? 1.9 : 1); renderer.shadowMap.enabled = quality > 0; world?.finish(renderer, quality); story?.finish(quality);
  renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer.setPixelRatio(r); composer.setSize(w, h); bloom.setSize(w * r * 0.5, h * r * 0.5);
  camera.aspect = w / h; camera.updateProjectionMatrix(); if (fx) { fx.mat.uniforms.h.value = h * r * 0.9; if (story?.fx) story.fx.mat.uniforms.h.value = h * r * 0.9; }
}

let story = null, afterRace = null, fx, world, track, sim, view, screen = 'load', time = 0, shake = 0, slowmo = 1, countT = -1, endT = 0;
const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 66 }, V = new THREE.Vector3(), V2 = new THREE.Vector3();
const pics = {};
const CHAR_OF = { DULHA: 'dulha', PHUPHA: 'phupha', DULHAN: 'dulhan', NANI: 'nani', BUNTY: 'bunty', PINKU: 'pinku' };
const HOST = { NETA: ['neta', 'NETA JI'], NRI: ['nri', 'NRI UNCLE'], ANN: ['ann', 'SHAADI COMMENTARY'] };
const chance = (p) => Math.random() < p;
/** Family mode swaps the tobacco jokes for paan and agarbatti: same trick, other name and picture. */
const look = (t) => (audio.on.spicy ? t : { gutkha: 'paan', sutta: 'agarbatti' }[t] || t), item = (t) => ({ ...ITEMS[t], ...(audio.on.spicy ? null : ITEMS[t].fam) });
/** A rider's own meme for this moment (see MEMES in config.js). */
const sig = (r, kind, rank = 1) => { const k = [].concat(MEMES[r.char.id].say[kind] || []).filter((x) => audio.on.spicy || !/^[ux]_/.test(x)); return k.length > 0 && audio.say(k, rank, 14); };

// ---------- small pictures of riders and items ----------
function takePictures() {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, 0.1, 50), r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(192, 192, false); r.toneMapping = THREE.NeutralToneMapping;
  const sun = new THREE.DirectionalLight('#fff', 2.4); sun.position.set(-2, 3, -4); s.add(new THREE.HemisphereLight('#fff', '#a86a8a', 1.7), sun);
  const snap = (key, o, from, at) => { s.add(o); c.position.set(...from); c.lookAt(...at); r.render(s, c); pics[key] = r.domElement.toDataURL('image/webp', 0.85); s.remove(o); };
  for (const ch of CHARS) { const g = buildRider(ch.id), y = g.userData.seat[1] + 1.02, z = g.userData.seat[2]; g.userData.ride.visible = false; snap(ch.id, g, [-1.0, y + 0.22, z - 2.9], [0, y, z]); }
  for (const k of [...Object.keys(ITEMS), 'paan', 'agarbatti']) snap(k, itemMesh(k), k === 'bass' ? [0.9, 0.6, 3] : k === 'kavach' ? [0.5, 0.2, 2.9] : k === 'chappal' ? [0.9, 1.45, 0.8] : [1.05, 1.45, 1.8], [0, 0, 0]);
  { const k = new Kit(); k.round(0.52, 0.5, 0.24, 0.1, 0, -0.1, 0, '#dba274'); for (let i = 0; i < 4; i++) k.limb([-0.2 + i * 0.13, 0.1, 0], [-0.25 + i * 0.165, 0.58 - Math.abs(i - 1.4) * 0.07, 0], 0.065, '#dba274', 0.055); k.limb([0.24, -0.1, 0], [0.5, 0.18, 0], 0.08, '#dba274', 0.06); k.cyl(0.2, 0.22, 0.4, 0, -0.5, 0, '#ff8a00'); snap('slap', k.mesh(MAT.toon), [0.5, 0.3, 3.1], [0.05, 0, 0]); }
  { const k = new Kit(); k.cyl(0.13, 0.16, 0.5, 0, -0.25, 0, '#333'); k.ball(0.28, 0, 0.2, 0, '#ffc42e', 1, 1.15, 1, true); k.ring(0.28, 0.05, 0, 0.12, 0, '#d6006e', Math.PI / 2); snap('ann', k.mesh(MAT.toon), [0.4, 0.4, 2.3], [0, 0, 0]); }
  for (const h of ['neta', 'nri']) snap(h, buildHost(h), [-0.9, 1.3, -2.9], [0, 1.02, 0]);
  r.dispose(); r.forceContextLoss();
}

// ---------- the moving things on screen ----------
class View {
  constructor() {
    this.root = new THREE.Group(); scene.add(this.root);
    this.riders = sim.riders.map((r) => { const g = solid(buildRider(r.char.id)); g.userData.v = { crash: 0, spin: 0, wheel: 0 }; this.root.add(g); return g; });
    this.traffic = new Map(); this.shots = new Map(); this.puddles = new Map();
    this.mala = garlandMesh(0.95, 1.9); this.root.add(this.mala);
    this.beamMat = new THREE.MeshBasicMaterial({ color: '#ffb300', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 60, 14, 1, true), this.beamMat); this.root.add(this.beam);
    const ringGood = new THREE.MeshBasicMaterial({ color: '#ffd23e', toneMapped: false }), ringBad = new THREE.MeshBasicMaterial({ color: '#ff2a4d', toneMapped: false }), rg = new THREE.TorusGeometry(0.85, 0.055, 6, 26);
    this.picks = sim.pickups.map((p) => { const g = new THREE.Group(), m = itemMesh(look(p.type)); m.scale.setScalar(1.12); g.add(m, new THREE.Mesh(rg, p.type === 'selfie' ? ringBad : ringGood)); const th = track.place(g.position, p.s, p.x, 1.35, p.way); g.rotation.y = -th; g.userData.m = m; g.visible = false; this.root.add(g); return g; });
    const fix = new Kit(); this.blocks = [];
    for (const o of sim.statics) {
      const th = track.place(V, o.s, o.x, 0, o.way); fix.origin(V.x, V.y, V.z, -th);
      if (o.type === 'block') { const g = new THREE.Group(), k = new Kit(), t = new Kit(true); buildBlock(k, t, o); g.add(k.mesh(MAT.toon), t.mesh(signMat())); g.position.copy(V); g.rotation.y = -th; this.root.add(solid(g)); this.blocks.push([o, g]); continue; }
      if (o.type === 'ramp') { fix.box(2.9, 0.12, 3.4, 0, 0.5, 0, '#ffb300', 0.3); for (let i = 0; i < 3; i++) fix.box(2.9, 0.03, 0.5, 0, 0.27 + i * 0.32, 1.02 - i * 1.02, '#d6006e', 0.3); fix.box(2.7, 0.9, 0.2, 0, 0.45, -1.55, '#8a5a2b'); }
      else { fix.cyl(1.45, 1.45, 0.02, 0, 0.02, 0, '#2a1d30', 0, 0, 0, 9); fix.cyl(1.05, 1.05, 0.02, 0.1, 0.035, 0.1, '#120a18', 0, 0, 0, 8); for (let i = 0; i < 7; i++) fix.ball(0.14, Math.cos(i * 0.9) * 1.45, 0.06, Math.sin(i * 0.9) * 1.4, '#6b6172', 1.2, 0.7, 1); fix.cone(0.2, 0.62, 1.5, 0.3, -1.1, '#ff5a1f'); }
    }
    const f = fix.mesh(MAT.flat); f.frustumCulled = false; f.receiveShadow = true; this.root.add(f);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff3df0', transparent: true, toneMapped: false })); this.ring.visible = false; this.root.add(this.ring);
  }

  rider(r, g, dt) {
    const u = g.userData, v = u.v, th = track.place(g.position, r.s, r.x, r.y, r.way), sl = track.at(r.s).slope, sp = r.v / BASE_SPEED;
    v.th = v.th === undefined ? th : v.th + (th - v.th) * (1 - Math.exp(-7 * dt)); // turn smoothly onto a side road
    g.rotation.set(Math.atan(sl) + (r.y > 0.1 ? Math.max(-0.4, Math.min(0.35, r.vy * 0.035)) : 0), -v.th, 0, 'YXZ');
    const down = r.state === 'down'; v.crash = down ? v.crash + dt : 0;
    if (down) { // rider tumbles forward, vehicle falls over
      const t = Math.min(1, v.crash / 1), up = Math.sin(t * Math.PI) * 3;
      u.man.position.set(v.dir * t * 1.1, Math.max(0.35, u.seat[1] * (1 - t) + 0.35 * t + up), u.seat[2] - t * 3.6); u.man.rotation.set(-t * Math.PI * 4.5, t * 2 * v.dir, 0);
      u.ride.rotation.z = v.dir * -Math.min(1.45, v.crash * 5); u.ride.position.y = Math.min(0.32, v.crash);
      if (v.crash > 1 && Math.random() < dt * 9) { u.man.getWorldPosition(V); fx.add(V.x + Math.sin(time * 7) * 0.5, V.y + 0.7, V.z + Math.cos(time * 7) * 0.5, 0, 0.4, 0, 0.24, 0.55, '#ffd23e'); }
    } else { u.man.position.set(...u.seat); u.man.rotation.set(0, 0, 0); u.ride.rotation.z = 0; u.ride.position.y = 0; }
    u.lean.rotation.z = down ? 0 : -r.steer * 0.36 * Math.min(1, sp * 1.4) + (r.slipT > 0 ? Math.sin(time * 16) * 0.28 : 0);
    u.lean.rotation.y = down ? 0 : -r.steer * 0.13 + (r.slipT > 0 ? Math.sin(time * 9) * 0.5 : 0);
    v.wheel += r.v * dt; for (const w of u.u.wheels) w.rotation.x = -v.wheel / u.u.r;
    if (u.u.legs) { const k = v.wheel * 0.62, amp = Math.min(0.95, sp * 1.1); u.u.legs.forEach((l, i) => { l.rotation.x = Math.sin(k + [0, 0.7, 2.7, 3.4][i]) * amp; }); if (!down) { u.ride.position.y = Math.abs(Math.sin(k)) * 0.16 * amp; u.man.position.y += Math.abs(Math.sin(k - 0.4)) * 0.18 * amp; u.ride.rotation.x = Math.sin(k + 1) * 0.06 * amp; } }
    if (u.u.flame) u.u.flame.scale.z = r.boostT > 0 ? 1.55 + Math.random() * 0.35 : 0.8 + Math.random() * 0.2;
    const a = r.atkT > 0 ? 1 - r.atkT / 0.34 : 0, sw = a ? Math.sin(a * Math.PI) : 0;
    u.arm.rotation.set(sw * 1.25, a ? (r.atkSide > 0 ? -1.5 : 1.2) * Math.sin(a * Math.PI * 0.9) : 0, 0);
    u.head.rotation.y = a ? -r.atkSide * sw * 0.5 : Math.sin(time * 1.3 + r.id) * 0.08; u.head.rotation.x = calm ? 0 : Math.sin(time * 9 + r.id) * 0.02;
    if (u.weapon !== r.weapon) { u.hand.clear(); u.weapon = r.weapon; if (r.weapon) { const w = itemMesh(look(r.weapon)); w.scale.setScalar(r.weapon === 'belan' ? 0.95 : 0.62); if (r.weapon === 'belan') { w.rotation.set(0.5, Math.PI / 2, 0); w.position.z = -0.32; } u.hand.add(w); } }
    const has = sim.holder === r; u.garlands.forEach((m) => { m.visible = has; });
    u.shield.visible = r.shieldT > 0; if (u.shield.visible) u.shield.scale.setScalar(1 + Math.sin(time * 9) * 0.04);
    u.lean.visible = !(r.invT > 0 && !has && Math.sin(time * 34) > 0.35);
    if (down || r.v < 4) return;
    if (r.boostT > 0) { V.set(0, 0.55, 1.35).applyMatrix4(g.matrixWorld); const n = Math.ceil(dt * 150), a = -g.rotation.y; for (let i = 0; i < n; i++) fx.add(V.x + Math.sin(a) * r.v * dt * (i / n - 1), V.y, V.z - Math.cos(a) * r.v * dt * (i / n - 1), (Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2, 0.42, 0.26, pick(['#ff9a1f', '#ff5a1f', '#ffd23e']), { grow: -0.8 }); }
    if (has && Math.random() < dt * 22) { V.set(0, 1.6, 0.5).applyMatrix4(g.matrixWorld); fx.add(V.x, V.y, V.z, (Math.random() - 0.5) * 2, 1, (Math.random() - 0.5) * 2, 0.2, 1, pick(['#ff8a00', '#ffb300', '#e0103a']), { g: -3 }); }
    if (r.redT > 0 && Math.random() < dt * 26) { V.set(0, 1.5, 0).applyMatrix4(g.matrixWorld); fx.add(V.x, V.y, V.z, (Math.random() - 0.5) * 2, 1, (Math.random() - 0.5) * 2, 0.24, 0.6, pick(['#d0112b', '#a30d22']), { g: -9 }); }
    if (r.slipT > 0 && Math.random() < 0.5) { V.set(0, 0.2, 0.5).applyMatrix4(g.matrixWorld); fx.add(V.x, V.y, V.z, (Math.random() - 0.5) * 3, 1.5, (Math.random() - 0.5) * 3, 0.22, 0.5, '#e8a33a', { g: -8 }); }
  }

  sync(map, list, make, place) {
    const seen = new Set();
    for (const o of list) { seen.add(o.id); let m = map.get(o.id); if (!m) { m = make(o); map.set(o.id, m); this.root.add(m); } place(o, m); }
    for (const [id, m] of map) if (!seen.has(id)) { this.root.remove(m); map.delete(id); }
  }

  update(dt) {
    sim.riders.forEach((r, i) => this.rider(r, this.riders[i], dt));
    const me = sim.player.s;
    this.sync(this.traffic, sim.traffic, (c) => solid(trafficMesh(c.kind, c.look)), (c, m) => {
      const f = c.flung, th = track.place(m.position, c.s, c.x, f ? Math.max(0, f * 11 - f * f * 9) : 0, c.way), sl = Math.atan(track.at(c.s).slope);
      m.rotation.set(sl * c.dir, -th + (c.dir < 0 ? Math.PI : 0) + (c.kind === 'cow' ? (c.vx > 0 ? -Math.PI / 2 : Math.PI / 2) : 0), 0, 'YXZ');
      if (f) { m.rotation.z = -c.side * f * 5; m.rotation.x = f * 3; } else if (c.kind === 'cow') m.position.y += Math.abs(Math.sin(time * 3 + c.id)) * 0.05;
    });
    this.sync(this.shots, sim.shots, () => { const m = itemMesh('chappal'); m.scale.setScalar(1.7); return m; }, (k, m) => { track.place(m.position, k.s, k.x, k.y, k.way); m.rotation.y += dt * 22; m.rotation.x = 0.5; fx.add(m.position.x, m.position.y, m.position.z, 0, 0, 0, 0.4, 0.28, '#7fd4ff', { grow: -1, fade: 0.6 }); });
    this.sync(this.puddles, sim.puddles, (q) => { if (q.kind === 'smoke') return new THREE.Group(); const k = new Kit(); k.cyl(2, 2, 0.02, 0, 0.03, 0, '#d98a1f', 0, 0, 0, 14); k.cyl(1.4, 1.4, 0.02, 0.15, 0.045, 0, '#ffc04a', 0, 0, 0, 12); for (const [x, z] of [[-0.6, 0.3], [0.5, -0.5], [0.3, 0.7]]) k.ball(0.32, x, 0.24, z, '#7a2f12', 1, 1, 1, true); return k.mesh(MAT.toon); }, (q, m) => {
      track.place(m.position, q.s, q.x, 0, q.way); if (q.kind !== 'smoke' || Math.abs(q.s - me) > 90) return;
      for (let n = dt * 34; n > Math.random(); n--) fx.add(m.position.x + (Math.random() - 0.5) * 6, 0.4 + m.position.y + Math.random() * 1.8, m.position.z + (Math.random() - 0.5) * 6, (Math.random() - 0.5), 0.7, (Math.random() - 0.5), 1.5, 1.3, pick(['#d9d3e0', '#b9b1c4', '#efeaf4']), { grow: 1, fade: 0.55 });
    });
    sim.pickups.forEach((p, i) => { const g = this.picks[i], on = p.offT <= 0 && p.s > me - 8 && p.s < me + 230; g.visible = on; if (on) { g.userData.m.rotation.y = time * 2 + i; g.children[1].rotation.z = time; g.children[0].position.y = Math.sin(time * 3 + i) * 0.1; } });
    for (const [b, m] of this.blocks) { if (b.gone && m.visible) { b.t = (b.t || 0) + dt; m.position.y += (9 - b.t * 14) * dt; m.rotation.x += dt * 5; m.rotation.z += dt * 3; } m.visible = b.s > me - 12 && b.s < me + 240 && !(b.t > 1.3); }
    const g = sim.garland, th = track.place(V, g.s, g.x, 0, g.way), held = !!g.holder;
    this.mala.visible = !held; this.mala.position.set(V.x, V.y + 1.75 + Math.sin(time * 3) * 0.15, V.z); this.mala.rotation.set(0, -th + Math.sin(time * 1.6) * 0.6, 0);
    this.beam.visible = g.holder !== sim.player && Math.abs(g.s - me) > 6; this.beam.position.set(V.x, V.y + 33 + (held ? 2 : 0), V.z); this.beamMat.opacity = 0.24 + Math.sin(time * 5) * 0.07; this.beamMat.color.set(held ? '#ff2e63' : '#ffb300');
    if (this.ring.visible) { const s = (this.ring.scale.x += dt * 46); this.ring.scale.set(s, 1, s); this.ring.material.opacity = Math.max(0, 1 - s / 21); if (s > 21) this.ring.visible = false; }
  }
  boom(p) { this.ring.position.copy(p); this.ring.position.y += 0.6; this.ring.scale.set(1, 1, 1); this.ring.visible = true; }
  dispose() { scene.remove(this.root); }
}

// ---------- words on screen ----------
let popN = 0;
const FLYING_WORDS = false; // comedy words over the road got in the way of playing: the voices do that job now
function popAt(r, text, color, lift = 2.6, need = FLYING_WORDS) {
  if (!need) return; // only short warnings the player has to see
  track.place(V, r.s, r.x, r.y + lift, r.way); V.project(camera); if (V.z > 1 || Math.abs(V.x) > 1.1) return;
  const box = $('#pops'); if (box.childElementCount > 5) box.firstChild.remove();
  const e = document.createElement('span'); e.textContent = text; if (color) e.style.setProperty('--c', color);
  e.style.left = `${Math.max(16, Math.min(84, (V.x * 0.5 + 0.5) * 100))}%`; e.style.top = `calc(${Math.max(38, Math.min(80, (0.5 - V.y * 0.5) * 100))}% - ${(popN++ % 3) * 1.15}em)`; e.onanimationend = () => e.remove(); box.append(e);
}
let sayT = 0, fresh = 0; const heard = new Set(store.get('heard', [])); // dialogues this player has unlocked
audio.onLine = (k, [who, , cap], len) => {
  if (['a_1', 'a_2', 'a_3', 'a_go'].includes(k) || !LINES[k] || screen === 'walk' || screen === 'tend') return; // the story has its own talking panel
  if ((screen === 'race' || screen === 'end') && !heard.has(k)) { heard.add(k); fresh++; store.set('heard', [...heard]); }
  const id = CHAR_OF[who], b = $('#says'); b.querySelector('img').src = pics[id || HOST[who][0]];
  b.querySelector('b').textContent = id ? CHARS.find((c) => c.id === id).name : HOST[who][1]; b.querySelector('span').textContent = cap; b.classList.add('on'); sayT = Math.max(1.7, len + 0.4);
};
/** Something over the player's eyes for a while: laal, dhuan or bhaang. */
function veil(id, ms) { const f = $(id); f.getAnimations().forEach((a) => a.cancel()); f.animate([{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 0.9, offset: 0.6 }, { opacity: 0 }], { duration: ms }); }
function flash(v, ms) { const f = $('#flash'); f.getAnimations().forEach((a) => a.cancel()); f.animate([{ opacity: calm ? v * 0.5 : v }, { opacity: 0 }], { duration: ms, easing: 'ease-in' }); }

/** A fall always gets its line: it cuts off whatever is playing. Only a fall line that has just begun is left to finish its joke:
 *  the player's own fall is safe for 3 seconds, any other for 1.5. The player's own fall cuts even those. */
let myFall = 0, anyFall = 0, blockHit = false;
function fallTalk(r, mine, byMe) {
  if (!mine && (time < myFall || (!byMe && time < anyFall))) return;
  sayFall(r, mine);
  // Let the line finish: somebody else's fall must not cut off the punchline. The player's own next fall always cuts in.
  const len = Math.max(0, audio.voiceEnd - (audio.ctx?.currentTime ?? 0)); anyFall = time + Math.max(1.5, len); if (mine) myFall = anyFall;
}
function sayFall(r, mine) {
  audio.cut(); const id = r.char.id, wall = mine && blockHit; blockHit = false;
  if (wall && audio.talk('block', 4)) return;
  if ((mine ? firstFall || chance(0.3) : chance(0.2)) && audio.talk(falls++ % 2 ? 'sher' : 'song', 4)) { if (mine) firstFall = false; return; }
  if (chance(mine ? 0.75 : 0.35) && sig(r, 'fall', 4)) return;
  if (chance(0.3) && audio.say(`${id}_hurt`, 4, 15)) return;
  if (audio.talk(pick(mine ? ['fly', 'crash', 'crash'] : ['fly', 'hit', 'crash']), 4, id)) return;
  audio.say(FALLS, 4, 0); // everything was said just now: repeat one
}

// ---------- what each game event looks and sounds like ----------
const near = (r, d = 55) => Math.abs(r.s - sim.player.s) < d && Math.abs(sim.rel(r, sim.player) - sim.player.x) < 24; // not somebody on the next road
function react(e) {
  const me = sim.player, r = e.r, mine = r === me, by = e.by, P = r ? track.place(V2, r.s, r.x, r.y + 0.9, r.way) && V2 : V2;
  if (e.type === 'hit') {
    if (!near(r)) return;
    const loud = mine || by === me ? 1 : 0.35; audio.fx({ slap: 'slap', belan: 'belan', chappal: 'chappal', gulab: 'splat', gutkha: 'splat', bass: 'land' }[e.how], loud);
    fx.burst(P, mine || by === me ? 16 : 7, ['#ffd23e', '#fff', '#ff8a00'], { size: 0.3 }); popAt(r, pick(POPS[e.how]), by === me ? '#ffb300' : '#fff3dc');
    if (mine || by === me) shake = Math.max(shake, 0.45);
    if (by === me) { if (me.streak >= 4) { me.streak = 0; popAt(me, '6 7! 6 7!', '#7dff6a', 3.2); audio.say('a_combo', 2, 25); audio.fx('cheer', 0.6); } else if (!e.ko && chance(0.75)) { if (chance(0.7) && sig(me, 'hit', 2)) return; if (chance(0.5)) audio.say(`${me.char.id}_hit`, 1, 14); else audio.talk('hit'); } }
    else if (!e.ko && mine && by) { if (chance(0.8) && sig(me, 'ouch', 2)) return; if (chance(0.5) && sig(by, 'hit')) return; if (chance(0.6)) audio.say(`${by.char.id}_hit`, 1, 14); else audio.talk('hit'); } else if (!e.ko && near(r, 30) && chance(0.3)) audio.talk('hit');
  } else if (e.type === 'down') {
    const g = view.riders[r.id].userData.v; g.crash = 0; g.dir = Math.random() < 0.5 ? -1 : 1; if (!near(r)) return;
    fx.burst(P, 14, ['#d9c3d6', '#b39ab0'], { speed: 4, up: 2.5, size: 0.7, life: 0.9, g: -1, grow: 0.8 });
    if (mine) { audio.fx('fall'); shake = 1; fallTalk(r, true, false); }
    else if (by === me) { popAt(r, pick(POPS.fly), '#7dffcf', 4); fallTalk(r, false, true); }
    else if (near(r) && r.s > me.s - 8) fallTalk(r, false, false); // anyone falling in view
    else if (near(r, 30) && chance(0.4)) audio.talk(pick(['fly', 'crash']), 1, r.char.id);
  } else if (e.type === 'blocked') { if (near(r)) { audio.fx('crash', mine ? 1 : 0.35); popAt(r, pick(POPS.block), '#ffd23e', 2.6, mine); shake = mine ? 1 : shake; blockHit = mine; } }
  else if (e.type === 'kerb') { if (mine) { audio.fx('land'); shake = Math.max(shake, 0.5); popAt(me, 'FOOTPATH! MUDO!', '#ffd23e', 2.6, true); } }
  else if (e.type === 'footpath') { if (near(r)) { audio.fx('crash', mine ? 1 : 0.35); popAt(r, pick(POPS.kerb), '#ff6b4a'); } }
  else if (e.type === 'smash') { if (near(r)) { audio.fx('belan'); audio.fx('cheer', 0.4); popAt(r, 'RASTA KHUL GAYA!', '#7dffcf'); fx.burst(P, 26, ['#e0103a', '#fff3dc', '#ffd23e'], { speed: 8, up: 7, size: 0.35, life: 1.1 }); } }
  else if (e.type === 'way') { if (mine && r.way) { const w = sim.ways[r.way - 1]; popAt(me, w.name, '#7dffcf', 3.4); if (w.blocks > 1) audio.say('a_r1', 2, 60); } }
  else if (e.type === 'crash') { if (near(r)) { audio.fx('crash', mine ? 1 : 0.35); popAt(r, pick(POPS.crash), '#ff6b4a'); if (e.c.kind === 'cow') { audio.fx('moo', 0.8); if (mine) audio.say('a_cow', 3, 20); } } }
  else if (e.type === 'garland') {
    audio.mode = mine ? 'hot' : 'race';
    if (mine) { audio.fx('garland'); audio.fx('cheer', 0.4); if (!(chance(0.4) && sig(me, 'grab', 3))) audio.talk('grab', 3); fx.burst(P, 46, ['#ff8a00', '#ffb300', '#e0103a', '#fff'], { speed: 7, up: 7, size: 0.28, life: 1.3 }); popAt(me, 'MAALA MERI HAI!', '#ffb300', 3); }
    else if (e.from === me) { audio.fx('lost'); popAt(me, pick(POPS.drop), '#ff6b4a', 3.4); if (!(chance(0.6) && sig(me, 'drop', 3))) audio.talk('drop', 3); } else if (near(r, 90) && !sig(r, 'grab')) audio.say(['a_other1', 'a_other2'], 1, 22);
  } else if (e.type === 'dropped') { audio.mode = 'race'; if (mine) { audio.fx('lost'); popAt(me, pick(POPS.drop), '#ff6b4a', 3.4); if (!(chance(0.6) && sig(me, 'drop', 3))) audio.talk('drop', 3); } else if (near(r, 70) && chance(0.5)) audio.talk('drop', 1); }
  else if (e.type === 'monkey') { audio.fx('monkey'); audio.say('a_monkey', 2, 20); }
  else if (e.type === 'near') { if (mine) { audio.fx('near'); popAt(me, pick(POPS.near), '#7dffcf'); if (chance(0.5) && !(chance(0.7) && sig(me, 'near', 2))) audio.talk('near'); if (['bus', 'truck', 'djtruck'].includes(e.c.kind)) audio.fx('horn', 0.7); } }
  else if (e.type === 'pickup') {
    if (!near(r, 40)) return; if (!mine) { audio.fx('pickup', 0.15); return; }
    const it = item(e.item); popAt(me, it.name, e.item === 'selfie' ? '#ff6b7e' : '#fff3dc', 3); audio.fx('pickup');
    if (e.item === 'chai') { audio.fx('sip'); audio.say(['a_chai1', 'a_chai2'], 1, 20); } if (e.item === 'bhaang') { audio.fx('trip'); veil('#trip', 4200); if (!sig(me, 'trip', 2)) audio.say(audio.on.spicy ? 'u_bhaang' : 'a_thandai', 2, 12); }
    if (e.item === 'golgappa') { audio.fx('fire'); audio.say('a_golgappa', 1, 22); } if (e.item === 'kavach') { audio.fx('shield'); audio.say('a_shield', 2, 15); } if (e.item === 'selfie' && me.blindT) { audio.fx('selfie'); flash(0.94, 1900); audio.say('a_selfie', 2, 12); }
  } else if (e.type === 'spit') {
    if (!near(r)) return; audio.fx('spit', mine || e.t === me ? 1 : 0.4); popAt(r, 'THOO!', '#ff4a5e');
    for (let i = 0; i < 30; i++) { const f = i / 30, n = e.t ? e.t.s - r.s : 13; track.place(V, r.s + 0.8 + f * n, r.x + (e.t ? (sim.rel(e.t, r) - r.x) * f : 0) + (Math.random() - 0.5) * 0.5, 1.6 + Math.sin(f * Math.PI) * 0.9, r.way); fx.add(V.x, V.y, V.z, 0, 0.5, 0, 0.3, 0.35 + f * 0.4, i % 3 ? '#d0112b' : '#ff4a5e', { g: -6 }); }
    if (e.t === me && me.redT > 0) { veil('#red', 2300); if (sig(me, 'red', 2)) return; } else if (mine && chance(0.6) && sig(me, 'spit', 2)) return; else if (e.t && chance(0.5) && sig(e.t, 'red', 1)) return;
    if (mine || e.t === me || chance(0.35)) audio.talk(audio.on.spicy ? 'spit18' : 'spit', mine ? 2 : 1);
  } else if (e.type === 'miss') { if (mine) popAt(me, e.w === 'belan' ? 'PAAS JAAKE MAARO!' : 'HAWA MEIN MAARA!', '#fff3dc', 2.6, true); }
  else if (e.type === 'truce') { if (mine) popAt(me, 'MANDAP PE MAAR-PEET NAHI!', '#fff3dc', 2.6, true); }
  else if (e.type === 'puff') { if (near(r, 40)) { audio.fx('cough', mine ? 0.8 : 0.3); if (mine) { popAt(me, 'DHUAN DHUAN!', '#e6dff0'); if (!(chance(0.6) && sig(me, 'smoke', 2))) audio.talk(audio.on.spicy ? 'smoke18' : 'smoke', 2); } } }
  else if (e.type === 'smoked') { if (near(r)) { audio.fx('cough', mine ? 1 : 0.4); popAt(r, pick(POPS.smoke), '#e6dff0'); if (mine) veil('#smoke', 2200); if (mine || by === me) { if (!sig(r, 'cough', 2)) audio.talk(audio.on.spicy ? 'smoke18' : 'smoke', 1); } } }
  else if (e.type === 'throw') { if (near(r)) { audio.fx('throw', mine ? 1 : 0.4); if (mine) audio.say(['a_throw1', 'a_throw2'], 2, 8); } }
  else if (e.type === 'swing') { if (near(r, 20)) audio.fx('swing', mine ? 0.8 : 0.3); } else if (e.type === 'drop') { if (near(r, 30)) audio.fx('splat', mine ? 0.7 : 0.3); }
  else if (e.type === 'bass') { if (near(r, 70)) { audio.fx('bass', mine ? 1 : 0.7); view.boom(P); shake = 1.2; popAt(r, pick(POPS.bass), '#ff7df5', 3.4); if (mine) audio.say('bunty_hit', 1, 12); } }
  else if (e.type === 'fling') { if (near(r)) { audio.fx('belan', 0.8); popAt(r, pick(POPS.fly), '#ffd23e'); audio.talk('fly'); if (e.c.kind === 'cow') audio.fx('moo'); } } else if (e.type === 'block') { if (near(r)) popAt(r, 'KAVACH ON!', '#ffd23e'); }
  else if (e.type === 'jump') { if (mine) { audio.fx('jump'); if (chance(0.6)) { if (chance(0.4)) audio.talk('song', 3); else audio.talk('fly', 2); } } } else if (e.type === 'land') { if (mine) audio.fx('land', 0.7); }
  else if (e.type === 'hole') { if (mine) { audio.fx('hole'); shake = Math.max(shake, 0.6); popAt(me, 'GADDHA!', '#fff3dc'); if (!(chance(0.6) && sig(me, 'hole', 3))) audio.talk('hole', 3); } }
  else if (e.type === 'scrape') { if (mine) { audio.fx('land'); shake = Math.max(shake, 0.4); } } else if (e.type === 'wait') { if (mine) audio.say('a_wait', 2, 12); }
  else if (e.type === 'finish') finish(r);
}

// ---------- screens ----------
function show(s) {
  if (s !== 'end' && s !== 'pause') { endT = 0; slowmo = 1; }
  if (screen === 'end') clearTimeout(winT);
  if (['home', 'setup', 'help'].includes(s)) $('#says').classList.remove('on');
  if (['home', 'setup'].includes(s)) $('#pops').innerHTML = '';
  if (s === 'cast') drawMemes();
  if (s === 'end') { const o = openLines(); $('#endHeard').textContent = `${fresh ? `${fresh} ${fresh === 1 ? 'naya dialogue khula' : 'naye dialogue khule'}!` : 'Is baar koi naya dialogue nahi khula.'} Ab tak ${o.filter((k) => heard.has(k)).length} / ${o.length}.`; }
  if (s === 'end') { $('#toStory').hidden = !afterRace; $('#change').hidden = !!afterRace; $('#again').className = afterRace ? 'plain' : 'big'; }
  if (s === 'tales') $('#tSpicy').setAttribute('aria-checked', audio.on.spicy);
  if (s === 'help') body.dataset.ask = helpFrom === 'start' ? 1 : 0;
  if (s !== 'race' || screen !== 'race') { letGo(); keys.clear(); pressT = -9; pad.boost = pad.brake = false; } // no finger stays stuck after a pause
  if (s !== 'pause' && screen !== 'pause') for (const v of document.querySelectorAll('.veil')) v.getAnimations().forEach((x) => x.id !== 'spin' && !x.animationName && x.cancel());
  screen = s; body.dataset.screen = s; $(`#${s} .paper`)?.scrollTo(0, 0); if (s !== 'race') audio.engine(cfg.char, 0); }
function load(mode = cfg.mode) {
  const route = ROUTES.find((r) => r.id === cfg.route); view?.dispose();
  const L = mode === 'hold' ? 4600 : route.length, ways = mode === 'hold' ? [] : route.ways;
  if (!world || world.key !== route.id + L) { world?.dispose(); track = new Track(route, L, ways); world = new World(scene, track, route); world.key = route.id + L; world.cam = camera; world.finish(renderer, quality); }
  sim = new Sim({ route, mode, level: cfg.level, char: cfg.char, seed: Date.now() % 1e9, curveAt: (s) => track.curve(s) });
  if (cfg.name) sim.player.char = { ...sim.player.char, name: cfg.name, short: cfg.name };
  view = new View(); body.dataset.mode = mode; body.dataset.hot = 0;
  drawRoads();
}
/** Menu scene: the chosen rider parked on the street. */
function park() { load(); sim.riders.forEach((r, i) => { r.s = i ? 34 + i * 7 : 24; r.x = i ? (i % 2 ? -4.6 : 4.8) : 0; r.v = 0; }); sim.garland.s = 1200; audio.mode = 'menu'; view.update(0.016); }
function startRace() {
  store.set('cfg', cfg); load(); show('race'); countT = 0; count = 9; $('#count').innerHTML = ''; audio.mode = 'race'; audio.voiceEnd = 0; hinted = finalSaid = false; fresh = 0; falls = Math.random() < 0.5 ? 0 : 1; myFall = anyFall = 0; firstFall = true; rich = 500; calmT = time + 30;
  lead = audio.talk('start', 3) ? Math.min(6, Math.max(2.2, audio.voiceEnd - audio.ctx.currentTime - 0.2)) : 2.2; // let the opening line finish before 3, 2, 1
  const p = sim.player; track.place(cam.pos, p.s + 9, 5, 2.4); track.place(cam.look, p.s, 0, 1.4);
}
let winT = 0, count = 9, lead = 2.2, falls = 0, firstFall = true, rich = 500, calmT = 0, hinted = false, finalSaid = false;
/** The last word on the player's race. Never one they heard before until all of them have had a turn. */
function lastWords(kind) {
  const seen = new Set(store.get('ends', [])), all = TALK[kind].flat().filter((k) => (audio.on.spicy || !/^[ux]_/.test(k)) && audio.buf.get(k));
  let left = all.filter((k) => !seen.has(k)); if (!left.length) { for (const k of all) seen.delete(k); left = all.filter((k) => k !== endLine); }
  endLine = pick(left.length ? left : [TALK[kind][0][0]]); seen.add(endLine); store.set('ends', [...seen]);
  audio.cut(); audio.say(endLine, 6, 0); $('#endLine').textContent = `“${LINES[endLine][2]}”`;
}
let endLine = '';
function finish(w) {
  const me = sim.player, win = w === me; endT = 0.001; slowmo = 0.35; audio.mode = win ? 'hot' : 'menu'; audio.fx('cheer'); if (win) audio.fx('garland'); else audio.fx('lost');
  const place = sim.result.indexOf(me) + 1; lastWords(win ? 'end1' : place <= 3 ? 'end2' : 'end3'); winT = setTimeout(() => audio.say(`${w.char.id}_win`, 2, 0), 6500);
  const best = store.get('best', 0), score = Math.round(me.score); if (score > best) store.set('best', score);
  const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  $('#endKicker').textContent = win ? 'Shaadi mubarak ho!' : `Maala ${w.char.short} ke paas gayi`;
  $('#endTitle').textContent = win ? pick(['Asli Baraati No. 1', 'Aura +10,000', 'Bua ji bhi impress']) : place <= 3 ? pick(['Photo mein aa jaoge', 'Paneer mil jayega']) : pick(['Bartan Department', 'Zero aura, full plate', 'Kids table pe baitho']);
  $('#endSub').textContent = score > best && best ? `Naya record! Shagun ${money(score)}.` : `Tumhara shagun ${money(score)}. Best ${money(Math.max(best, score))}.`;
  if (sim.mode === 'race') $('#endSub').textContent += win ? ` Time ${clock(sim.t)}.` : ` Tum ${me.late < 0.05 ? 'mandap pahunch gaye the, par bina maala ke' : `${me.late.toFixed(1)} second late the`}.`;
  $('#ranks').innerHTML = sim.result.map((r, i) => `<li class="${r === me ? 'me' : ''}"><span>${i + 1}</span><img alt="" src="${pics[r.char.id]}"><span>${r.char.name}</span><span>${sim.mode === 'hold' ? r.hold.toFixed(1) + 's' : r === w ? clock(sim.t) : r.late < 0.05 ? 'bina maala' : `+${r.late.toFixed(1)}s`}</span></li>`).join('');
  $('#endStats').textContent = `${me.kos} ${me.kos === 1 ? 'baraati giraya' : 'baraati giraye'}. Maala ${me.hold.toFixed(0)} second tumhare paas rahi.`;
}

// ---------- story mode ----------
/** Opens the story list. Its code and its 3D place are only fetched the first time. */
async function openTales() {
  const b = $('#bTale'); audio.start(); if (!store.get('asked18')) setSpicy(false); b.disabled = true; b.textContent = 'Mohalla saj raha hai...';
  try {
    if (!story) { const { Story } = await import('./story.js'); story = new Story({ renderer, camera, audio, store, Fx, pics, cfg, quality: () => quality, setScreen: (s) => show(s), race: raceForStory, flash: () => flash(0.6, 400) }); }
    await story.open(); resize();
  } catch (e) { console.error(e); story = null; b.textContent = 'Net slow hai, phir dabao'; b.disabled = false; return; }
  b.disabled = false; b.textContent = 'Shaadi ki Kahani';
}
$('#bTale').onclick = () => { audio.start(); audio.fx('go'); openTales(); };
/** The last story ends in a real race, as the groom. Gives back the place, or 0 when the player walks out. */
function raceForStory() {
  const mine = { char: cfg.char, route: cfg.route, mode: cfg.mode }; story.on = false; story.token = null; Object.assign(cfg, { char: 'dulha', route: 'gali', mode: 'race' });
  return new Promise((res) => { afterRace = (place) => { afterRace = null; clearTimeout(winT); Object.assign(cfg, mine); store.set('cfg', cfg); drawSetup(); endT = 0; slowmo = 1; audio.mode = 'menu'; res(place); }; startRace(); });
}
$('#toStory').onclick = () => { audio.fx('go'); afterRace(sim.result.indexOf(sim.player) + 1); };

function choose(k, v) { cfg[k] = v; store.set('cfg', cfg); drawSetup(); if (k !== 'level') park(); }
// Counted from the real lines, so the numbers are always true. The countdown does not count as a dialogue.
const openLines = () => Object.keys(LINES).filter((k) => !/^a_(\d|go)$/.test(k) && (audio.on.spicy || !/^[ux]_/.test(k)));
/** The suspense page: who has how many dialogues, and how many this player has heard. Never which ones. */
function drawMemes() {
  $('#cmood').textContent = MEMES[cfg.char].mood; const open = openLines();
  const row = (pic, name, m) => { const all = open.filter((k) => LINES[k][0] === (m.who || pic.toUpperCase())), n = all.filter((k) => heard.has(k)).length; return `<li><img alt="" src="${pics[pic]}"><div><b>${name}</b><span>${m.mood}</span><em>${n < all.length ? (all.length - n === 1 ? '1 raaz abhi baaki hai' : `${all.length - n} ${m.more} abhi raaz hain`) : 'Sab khul gaya, ustaad!'}</em><i class="meter"><i style="width:${(n / all.length) * 100}%"></i></i></div></li>`; };
  $('#castTotal').textContent = `${open.filter((k) => heard.has(k)).length} / ${open.length}`;
  $('#castRiders').innerHTML = CHARS.map((c) => row(c.id, c.name, MEMES[c.id])).join(''); $('#castBox').innerHTML = BOX.map((b) => row(b.pic, b.name, b)).join('');
  $('#itemList').innerHTML = Object.keys(ITEMS).map((k) => `<li><img alt="" src="${pics[look(k)]}"><span><b>${item(k).name}</b>${item(k).tip}</span></li>`).join('');
}
const drawName = () => { $('#cname').textContent = cfg.name || CHARS.find((x) => x.id === cfg.char).name; };
function drawSetup() {
  drawMemes();
  const seg = (id, list, key) => { $(id).innerHTML = list.map((o) => `<button data-k="${key}" data-v="${o.id}" aria-pressed="${cfg[key] === o.id}">${o.name}${key === 'route' ? `<small>${o.sub}</small>` : ''}</button>`).join(''); };
  seg('#modes', MODES, 'mode'); seg('#routes', ROUTES, 'route'); seg('#levels', LEVELS, 'level'); $('#modeSub').textContent = MODES.find((m) => m.id === cfg.mode).sub + '.';
  $('#chars').innerHTML = CHARS.map((c) => `<button role="radio" data-k="char" data-v="${c.id}" aria-checked="${c.id === cfg.char}" aria-label="${c.name}"><img alt="" src="${pics[c.id]}"></button>`).join('');
  const c = CHARS.find((x) => x.id === cfg.char); drawName(); $('#ctag').textContent = `${c.ride}. ${c.tag}`;
  $('#stats').innerHTML = [['Speed', (c.speed - 0.93) / 0.11], ['Control', (c.grip - 0.85) / 0.3], ['Thappad', (c.power - 0.6) / 0.8]].map(([n, v]) => `<dt>${n}</dt><dd><i style="width:${Math.round(Math.max(0.15, Math.min(1, v)) * 100)}%"></i></dd>`).join('');
}
$('#setup').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; const { k, v } = b.dataset; audio.fx('click'); choose(k, v); $(`[data-k="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true }); if (k === 'char') { audio.voiceEnd = 0; audio.say(`${v}_pick`, 5, 0); } });
/** The player's own name, kept only in this browser. Letters, digits, spaces and a few signs; never anything that could be page code. */
const cleanName = (t) => String(t ?? '').replace(/[^\p{L}\p{M}\p{N} .\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
cfg.name = cleanName(cfg.name); $('#myName').value = cfg.name;
$('#myName').addEventListener('input', (e) => { cfg.name = cleanName(e.target.value); store.set('cfg', cfg); drawName(); });
$('#myName').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('#myName').addEventListener('blur', (e) => { e.target.value = cfg.name; });
let helpFrom = 'home';
document.addEventListener('click', (e) => { audio.start(); const g = e.target.closest('[data-go]')?.dataset.go; if (!g) return; audio.fx('click'); if (g === 'cast') castFrom = screen; if (g === 'help') helpFrom = screen === 'help' ? 'home' : screen; show(g); });
let castFrom = 'setup';
$('#castBack').onclick = () => { audio.fx('click'); show(castFrom); };
$('#helpBack').onclick = () => { audio.fx('click'); show(helpFrom); };
const setSpicy = (on) => { audio.on.spicy = on; for (const q of ['#spicy', '#tSpicy']) $(q).setAttribute('aria-checked', on); store.set('sound', audio.on); paintSigns(on); drawMemes(); if (on && audio.out) audio.preload(); };
for (const [id, on] of [['#go18', true], ['#goClean', false]]) $(id).onclick = () => { store.set('asked18', 1); setSpicy(on); audio.fx('go'); startRace(); };
$('#startBtn').onclick = () => { audio.start(); audio.fx('go'); if (!store.get('asked18')) { helpFrom = 'start'; show('help'); } else startRace(); };
$('#again').onclick = () => { audio.fx('go'); startRace(); }; $('#change').onclick = () => { park(); show('setup'); };
let pausedIn = 'race'; const pause = () => { if ((screen === 'race' && !endT) || screen === 'walk') { pausedIn = screen; show('pause'); audio.hush(); } }, resume = () => { audio.wake(); show(pausedIn); };
$('#bPause').onclick = pause; $('#resume').onclick = resume; $('#quit').onclick = () => { audio.wake(); if (pausedIn === 'walk') return story.list(); if (afterRace) return afterRace(0); park(); show('home'); };
$('#share').onclick = async () => {
  const text = `Maine Baraat Bawaal mein ₹${Math.round(sim.player.score).toLocaleString('en-IN')} shagun kamaya! Tum kitna laoge?`, url = location.origin + location.pathname;
  try { if (navigator.share) await navigator.share({ title: 'Baraat Bawaal', text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); $('#share').textContent = 'Link copy ho gaya'; setTimeout(() => { $('#share').textContent = 'Doston ko bhejo'; }, 2000); } } catch { /* closed the share sheet */ }
};
for (const [id, k] of [['#bMusic', 'music'], ['#bVoice', 'voice']]) { const b = $(id), draw = () => b.setAttribute('aria-pressed', audio.on[k]); draw(); b.onclick = () => { audio.on[k] = !audio.on[k]; draw(); store.set('sound', audio.on); b.blur(); }; }
$('#spicy').setAttribute('aria-checked', audio.on.spicy); $('#spicy').onclick = () => { setSpicy(!audio.on.spicy); store.set('asked18', 1); audio.fx('click'); }; $('#tSpicy').onclick = () => { $('#spicy').click(); story?.voices(); };

// ---------- chai money ----------
/** On a phone, tapping an amount opens the UPI apps at once. On a computer it changes the QR to scan. */
const PHONE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let payT = 0;
const payLink = (rupees) => `upi://pay?${Object.entries({ pa: atob([...CHAI.pay].reverse().join('')), pn: 'Baraat Bawaal', am: rupees.toFixed(2), cu: 'INR', tn: CHAI.note }).map(([k, v]) => `${k}=${encodeURIComponent(v).replace('%40', '@')}`).join('&')}`;
function drawChai(rupees = 21, qr = !PHONE) {
  $('#amounts').innerHTML = [[21, 'Cutting ₹21'], [51, 'Special ₹51'], [101, 'Shagun ₹101']].map(([n, t]) => `<button data-rs="${n}"${PHONE ? '' : ` aria-pressed="${n === rupees}"`}>${t}</button>`).join('');
  $('#qr').hidden = !qr; $('#qr').innerHTML = '';
  if (qr) { const q = qrcode(0, 'M'); q.addData(payLink(rupees)); q.make(); $('#qr').innerHTML = q.createSvgTag({ scalable: true, margin: 3 }); }
  $('#payTip').textContent = !PHONE ? `Phone ke UPI app se scan karo. ₹${rupees} apne aap bhar jayega.` : qr ? `UPI app nahi khula? Doosre phone se ye QR scan karo (₹${rupees}).` : 'Shagun chuno, UPI app khul jayega.';
}
$('#amounts').onclick = (e) => {
  const n = +e.target.closest('[data-rs]')?.dataset.rs; if (!n) return; audio.fx('click');
  if (!PHONE) return drawChai(n);
  location.href = payLink(n); clearTimeout(payT);
  payT = setTimeout(() => { if (!document.hidden && document.hasFocus() && $('#chai').open) drawChai(n, true); }, 2500); // no UPI app answered
};
for (const b of document.querySelectorAll('.chai')) { b.hidden = !CHAI.pay; b.onclick = () => { drawChai(); $('#chai').showModal(); }; }

// ---------- every popup has a close button in its top right corner ----------
const closeChai = () => { clearTimeout(payT); $('#chai').close(); };
const CLOSE = { help: () => show(helpFrom === 'start' ? 'setup' : helpFrom), cast: () => show(castFrom), pause: () => resume(), end: () => { if (afterRace) return $('#toStory').click(); park(); show('home'); }, tales: () => { story?.stop(); park(); show('home'); }, tend: () => story.list(), chai: closeChai };
for (const id in CLOSE) { const b = document.createElement('button'); b.className = 'x'; b.setAttribute('aria-label', 'Band karo'); b.textContent = '✕'; b.onclick = () => { audio.fx('click'); CLOSE[id](); }; const p = $(`#${id} .paper`), w = document.createElement('div'); w.className = p.classList.contains('small') ? 'pop small' : 'pop'; p.replaceWith(w); w.append(p, b); }
$('#chai').onclick = (e) => { if (e.target === $('#chai')) closeChai(); };

document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// ---------- controls ----------
const keys = new Set(), pad = { steer: 0, hit: false, boost: false, brake: false }; let pressT = -9; // a tap counts for a second, so one made while falling or mid-swing still lands
const hit = () => { pressT = time + 1; };
const GAME = ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight', 'KeyA', 'KeyD', 'KeyS', 'KeyW'];
addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'race' || screen === 'walk') pause(); else if (CLOSE[screen] && !$('#chai').open) CLOSE[screen](); return; } if (screen !== 'race') return; if (GAME.includes(e.code)) e.preventDefault(); if (e.code === 'Space' && !e.repeat) hit(); keys.add(e.code); });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); on(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('down'); off(); }); b.addEventListener('contextmenu', (e) => e.preventDefault()); };
hold('#tHit', hit, () => {}); hold('#slotPic', hit, () => {}); // the weapon picture is a button too
 hold('#tBoost', () => { pad.boost = true; }, () => { pad.boost = false; }); hold('#tBrake', () => { pad.brake = true; }, () => { pad.brake = false; });
const V0 = $('#view'); let steerId = null, steerX = 0; const knob = $('#stick i');
V0.addEventListener('pointerdown', (e) => { if (screen !== 'race' || e.pointerType === 'mouse' || steerId !== null) return; steerId = e.pointerId; steerX = e.clientX; V0.setPointerCapture(e.pointerId); });
V0.addEventListener('pointermove', (e) => { if (e.pointerId !== steerId) return; pad.steer = Math.max(-1, Math.min(1, (e.clientX - steerX) / 46)); if (Math.abs(e.clientX - steerX) > 60) steerX = e.clientX - Math.sign(e.clientX - steerX) * 60; knob.style.transform = `translateX(${pad.steer * 42}px)`; });
const letGo = () => { steerId = null; pad.steer = 0; knob.style.transform = ''; };
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) V0.addEventListener(t, (e) => { if (e.pointerId === steerId) letGo(); });
function input() {
  const p = sim.player, attack = time < pressT && p.atkCd <= 0 && p.state === 'ride' && sim.phase === 'race'; if (attack) pressT = -9;
  const L = keys.has('ArrowLeft') || keys.has('KeyA'), R = keys.has('ArrowRight') || keys.has('KeyD');
  const o = { steer: pad.steer + (R ? 1 : 0) - (L ? 1 : 0), brake: pad.brake || keys.has('ArrowDown') || keys.has('KeyS'), boost: pad.boost || keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('ArrowUp') || keys.has('KeyW'), attack };
  return o;
}

// ---------- each frame ----------
const last = {}; const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function hud() {
  const p = sim.player, g = sim.garland, h = sim.holder, gap = Math.round(g.s - p.s), hold = sim.mode === 'hold';
  drawMap(); forkSigns(p, g); nameTag(p);
  const secs = hold ? sim.timeLeft : sim.t, rank = 1 + sim.riders.filter((r) => (hold ? r.hold > p.hold : r.s > p.s + 0.5)).length;
  put('#time', `${clock(secs)}  ${rank}/6`);
  const left = hold ? `${Math.ceil(sim.timeLeft)}s bache` : `Mandap ${Math.max(0, Math.round(sim.L - p.s))} m`;
  put('#goal', h === p ? `BHAAGO! ${left}` : h ? `${h.char.short} ke paas maala, ${Math.abs(gap)} m ${gap >= 0 ? 'aage' : 'peeche'}` : `Varmala ${Math.abs(gap)} m ${gap >= 0 ? 'aage' : 'peeche'}`); $('#goal').className = h === p ? 'mine' : '';
  put('#money', `₹${Math.round(p.score).toLocaleString('en-IN')}`); put('#speed b', String(Math.round(p.v * 3.1)));
  const w = p.weapon || 'slap'; if (last.w !== look(w)) { last.w = look(w); $('#slotPic').style.backgroundImage = `url(${pics[look(w)]})`; $('#slotName').textContent = p.weapon ? item(w).name : 'THAPPAD'; }
  const n = p.weapon ? String(p.uses) : ''; if (last.n !== n) { last.n = n; if (n) $('#slotPic').dataset.n = n; else delete $('#slotPic').dataset.n; }
  $('#josh b').style.transform = `scaleX(${p.josh.toFixed(3)})`; body.dataset.hot = h === p ? 1 : 0;
  if (h !== p && gap < -70 && !hinted && sim.phase === 'race') { hinted = true; audio.say('a_brake', 2, 20); } if (gap > 0) hinted = false;
  if (time > calmT && sim.phase === 'race' && audio.ctx && audio.ctx.currentTime > audio.voiceEnd + 1.5 && audio.talk('calm', 3)) calmT = time + 50; // a shayari for the quiet stretches
  if (p.score >= rich && audio.talk('rich', 1)) rich = p.score + 800; // shagun is piling up
  if (!hold && h === p && sim.L - p.s < 330 && !finalSaid) { finalSaid = true; audio.say('a_final1', 2, 30); }
}
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor((t * 10) % 10)}`;

// ---------- the map ----------
const map = $('#map'), roads = document.createElement('canvas'); let mapT = 0;
/** Map position of a point: the start on the left, the mandap on the right, side roads bulging out. */
const mapAt = (s, way = 0, x = 0) => { const W = map.width, H = map.height, k = H / 64, w = way && sim.ways[way - 1]; return [16 * k + (Math.max(0, Math.min(1, s / (sim.mode === 'hold' ? 3300 : sim.L)))) * (W - 38 * k), H / 2 + Math.sin(s / 210 + sim.route.seed) * 4 * k + (w ? wayOff(w, s) * 0.5 * k : 0) + x * 0.35 * k]; };
function drawRoads() {
  const r = map.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); if (r.width) { map.width = Math.round(r.width * d); map.height = Math.round(r.height * d); }
  roads.width = map.width; roads.height = map.height; const g = roads.getContext('2d'), k = map.height / 64, end = sim.mode === 'hold' ? 3300 : sim.L;
  const line = (way, a, b) => { g.beginPath(); for (let s = a; s <= b; s += 20) g.lineTo(...mapAt(s, way)); g.lineTo(...mapAt(b, way)); };
  g.lineCap = g.lineJoin = 'round';
  for (const [col, w] of [['#fff3dc', 9], ['#54336b', 6]]) { g.strokeStyle = col; g.lineWidth = w * k; line(0, 0, end); g.stroke(); sim.ways.forEach((o, i) => { line(i + 1, o.from + 1, o.to - 1); g.stroke(); }); }
  for (const b of sim.statics) if (b.type === 'block') { const [x, y] = mapAt(b.s, b.way); g.fillStyle = '#ff2e4d'; g.fillRect(x - 1.7 * k, y - 5 * k, 3.4 * k, 10 * k); }
  if (sim.mode !== 'hold') { const [x, y] = mapAt(end); g.fillStyle = '#ffb300'; g.beginPath(); g.arc(x + 7 * k, y, 8 * k, Math.PI, 0); g.lineTo(x + 15 * k, y + 8 * k); g.lineTo(x - k, y + 8 * k); g.fill(); g.fillStyle = '#d6006e'; g.fillRect(x + 4 * k, y, 6 * k, 8 * k); }
}
function drawMap() {
  if (time < mapT) return; mapT = time + 0.08; // twelve times a second is plenty
  const r = map.getBoundingClientRect(); if (Math.abs(r.width * Math.min(2, devicePixelRatio) - map.width) > 2) drawRoads();
  const g = map.getContext('2d'), k = map.height / 64; g.clearRect(0, 0, map.width, map.height); g.drawImage(roads, 0, 0);
  const dot = (o, rad, col, rim, wide) => { const [x, y] = mapAt(o.s, o.way, o.x); g.beginPath(); g.arc(x, y, rad * k, 0, 7); if (col) { g.fillStyle = col; g.fill(); } g.lineWidth = wide * k; g.strokeStyle = rim; g.stroke(); };
  for (const o of [...sim.riders].reverse()) dot(o, o.isPlayer ? 6.5 : 4.2, o.char.color, o.isPlayer ? '#fff' : '#2a0a33', o.isPlayer ? 2.6 : 1.3);
  dot(sim.garland, 9, null, '#ff8a00', 3);
}
/** The player's name, just behind their wheels. */
function nameTag(p) {
  const t = $('#tag'); if (t.hidden !== !cfg.name) t.hidden = !cfg.name; if (!cfg.name) return; put('#tag', cfg.name);
  track.place(V, p.s - 1.1, p.x, p.y, p.way); V.project(camera); // under the wheels, never in front of the road ahead
  t.style.transform = `translate(${((V.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - V.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, 15%)`;
}
let forkAt = -1;
/** Before a fork: which road is where, which one this lane leads to, and where the varmala went. */
function forkSigns(p, g) {
  const f = p.way || sim.phase !== 'race' ? null : sim.fork(p.s, 120), box = $('#fork'); box.hidden = !f; $('#goal').hidden = !!f; // the choices take the place of the distance line, so the road stays clear
  if (!f) return;
  if (forkAt !== f.from) { forkAt = f.from; box.innerHTML = [f.left, 0, f.right].map((w, i) => (i === 1 || w ? `<span data-w="${w}">${i === 0 ? '← ' : i === 1 ? '↑ ' : ''}${w ? sim.ways[w - 1].name : 'SEEDHA'}${i === 2 ? ' →' : ''}<small>${w ? sim.ways[w - 1].tip : 'Seedha rasta'}</small></span>` : '')).join(''); audio.say('a_r2', 2, 90); }
  const mine = sim.heading(f, p); for (const e of box.children) { const w = Number(e.dataset.w); e.classList.toggle('on', w === mine); e.classList.toggle('mala', w > 0 && g.way === w); }
}

function chase(dt) {
  const p = sim.player, tall = innerWidth < innerHeight, boost = p.boostT > 0, back = (tall ? 7.6 : 7.2) + (boost ? 0.9 : 0), k = 1 - Math.exp(-(p.state === 'down' ? 4 : 9) * dt);
  const wide = Math.sign(p.x) * Math.max(0, Math.abs(p.x) - 6) * 0.25; // the road opens up at a fork: stay with the rider
  track.place(V, p.s - back, p.x * 0.86 + wide * 0.5, 3.9 + p.y * 0.5 + (tall ? 0.9 : 0), p.way); track.place(V2, p.s + 9, p.x * 0.7 + wide, 1.55 + p.y * 0.35, p.way);
  cam.pos.lerp(V, k); cam.look.lerp(V2, k);
  track.place(V, p.s - back, p.x * 0.86, 3.9, p.way); if (cam.pos.distanceTo(V) > 4 && countT < 0) cam.pos.lerp(V, 0.25); // never fall behind at speed
  shake = Math.max(0, shake - dt * 2.6); const j = calm ? 0 : shake * shake * 0.28; camera.position.copy(cam.pos).add(V.set((Math.random() - 0.5) * j, (Math.random() - 0.5) * j, (Math.random() - 0.5) * j)); camera.lookAt(cam.look);
  cam.roll = (cam.roll || 0) + ((calm || p.state !== 'ride' ? 0 : -p.steer * 0.045 * Math.min(1, p.v / BASE_SPEED)) - (cam.roll || 0)) * (1 - Math.exp(-5 * dt)); camera.rotateZ(cam.roll); // lean into the turn
  const f = (tall ? 72 : 60) + Math.min(1.4, p.v / BASE_SPEED) * 9 + (boost ? 7 : 0); cam.fov += (f - cam.fov) * (1 - Math.exp(-5 * dt)); if (Math.abs(camera.fov - cam.fov) > 0.02) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
}
function showroom() {
  const wide = innerWidth > 760, setup = screen === 'setup' || screen === 'help' || screen === 'cast', a = Math.PI + (setup ? Math.sin(time * 0.35) * 0.55 - 0.45 : -0.6 + Math.sin(time * 0.2) * 0.12), d = wide ? (setup ? 7.6 : 7.4) : setup ? 8.2 : 6.4, p = sim.player; // stand in front of the rider
  track.place(V, p.s, 0, 1.45); camera.position.set(V.x + Math.sin(a) * d, V.y + 0.55, V.z + Math.cos(a) * d);
  const side = wide && !setup ? 1.45 * Math.min(1.7, innerWidth / innerHeight) : 0, dip = wide ? (setup ? -0.75 : 0) : setup ? -1.05 : 0.95; camera.lookAt(V.x + Math.cos(a) * -side, V.y + dip + 0.1, V.z + Math.sin(a) * side); if (camera.fov !== 52) { camera.fov = 52; camera.updateProjectionMatrix(); cam.fov = 60; }
}
function celebrate(dt) {
  endT += dt; if (Math.random() < dt * 5) { const w = sim.result[0]; track.place(V, w.s + 25, (Math.random() - 0.5) * 36, 13 + Math.random() * 12); const c = pick([['#ffb300', '#fff3dc'], ['#ff3d8f', '#ffd23e'], ['#3dffc0', '#59c7ff']]); for (let i = 0; i < 44; i++) { const a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1), s = 7; fx.add(V.x, V.y, V.z, Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s, 0.42, 1.2, c[i % 2], { g: -3 }); } if (endT < 6) audio.fx('firework', 0.35); }
  if (endT > 2.6 && screen === 'race') { slowmo = 1; show('end'); }
}
let then = performance.now(), slow = 0, frames = 0;
function tick(now) {
  requestAnimationFrame(tick); let dt = Math.min(0.05, (now - then) / 1000); const real = now - then; then = now; if (screen === 'pause' || screen === 'load') return;
  if ((screen === 'race' || screen === 'walk') && quality > 0 && real < 250) { slow += real > 24 ? 1 : 0; if (++frames === 100) { if (slow > 55) { quality--; store.set('quality', quality); resize(); } slow = frames = 0; } }
  if (import.meta.env.DEV && window.__bb?.hold) return draw(); // held still for a screenshot
  if (telling()) story.tick(dt); else advance(dt * slowmo);
  draw();
}
function advance(dt) {
  time += dt; if (sayT > 0 && (sayT -= dt / slowmo) <= 0) $('#says').classList.remove('on');
  if (screen === 'race') {
    if (countT >= 0) {
      countT += dt; const c = Math.ceil(3 + lead - countT);
      if (c !== count && c <= 3 && c >= 0) { count = c; $('#count').innerHTML = `<span>${c || 'BHAAGO!'}</span>`; audio.voiceEnd = 0; audio.say(c ? `a_${c}` : 'a_go', 5, 0); audio.fx(c ? 'tick' : 'go'); if (!c) { sim.start(); countT = -1; setTimeout(() => { $('#count').innerHTML = ''; }, 700); } }
    } else { const n = Math.ceil(dt / 0.0168), i = input(); for (let k = 0; k < n; k++) { sim.step(dt / n, i); i.attack = false; } }
    for (const e of sim.drain()) react(e);
    hud(); audio.engine(cfg.char, endT ? 0 : countT >= 0 ? 0.15 : sim.player.v / BASE_SPEED, sim.player.boostT > 0);
  }
  view.update(dt); if (screen === 'race' || screen === 'end') chase(dt); else showroom(); if (endT) celebrate(dt / slowmo);
  world.update(time, screen === 'race' || screen === 'end' ? sim.player.s : 20); fx.update(dt);
}
const telling = () => story?.on && (screen === 'walk' || screen === 'tend' || screen === 'tales');
function draw() { const s = telling() ? story.scene : scene; if (look3d.scene !== s) { look3d.scene = s; bloom.threshold = s === scene ? 1.25 : 2; } // faces in the sun should not glow
  if (quality > 1) composer.render(); else renderer.render(s, camera); }

// ---------- begin ----------
(async () => {
  await Promise.allSettled([document.fonts.load('40px Shrikhand', 'A'), document.fonts.load('700 30px "Baloo 2 Variable"', 'A')]);
  takePictures(); paintSigns(audio.on.spicy); fx = new Fx(scene); resize(); addEventListener('resize', resize);
  drawSetup(); park(); show('home'); requestAnimationFrame(tick);
})();
if (import.meta.env.DEV) window.__bb = { get sim() { return sim; }, get story() { return story; }, openTales, scene, camera, renderer, get world() { return world; }, cfg, audio, advance, draw, startRace, show: (s) => show(s), park, CHAI, drawChai, payLink, info: () => renderer.info.render, get quality() { return quality; }, set quality(q) { quality = q; resize(); } };
