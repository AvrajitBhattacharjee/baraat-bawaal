// People on foot for the story mode: everyone stands on y = 0 and faces -Z, with loose arms, legs, head and mouth.
import * as THREE from 'three';
import { Kit, MAT } from './kit.js';
import { face, shades, human, SKIN, shadow } from './models.js';
import { solid } from './look.js';

const GOLD = '#ffc42e', INK = '#2a1330', MARI = ['#ff8a00', '#ffb300', '#ff5a1f'];
const UP = 0.74, HIP = 0.84, H = 1.8; // H = middle of the head
const part = (fn) => { const k = new Kit(); fn(k); return k.mesh(MAT.toon); };

/** top, leg, skin, shoe: colours. skirt: colour of a saree or lehenga. kurta: how far the top hangs down. */
export const LOOKS = {
  hero: { top: '#1f6fd1', leg: '#f4ead6', skin: SKIN.a, shoe: '#ffffff', kurta: 0.5, vest: '#ffb300', hair: 'short' },
  halwai: { top: '#fdfbf2', leg: '#5b8fd1', skin: SKIN.b, shoe: '#6b4128', belly: 1.25, lungi: '#4f86c9', bare: true, tache: INK, hair: 'bald', cap: '#ffffff', gamcha: '#d4122f' },
  gupta: { top: '#7a9a5a', leg: '#5b4a3a', skin: SKIN.a, shoe: '#3b2314', tache: INK, hair: 'short', muffler: '#c4161c', bare: true },
  bua: { top: '#7a1fa0', leg: '#7a1fa0', skin: SKIN.c, shoe: GOLD, skirt: '#8e2bb8', trim: GOLD, drape: '#a63fd0', hair: 'bun', lips: '#b3124e', specs: true, wide: 1.12 },
  simmi: { top: '#ff4f9a', leg: '#18b39a', skin: SKIN.c, shoe: GOLD, skirt: '#18b39a', trim: '#ffd23e', drape: '#ffd23e', hair: 'braid', lips: '#e0103a', bare: true },
  current: { top: '#1f4fa8', leg: '#1f3a78', skin: SKIN.b, shoe: '#222', hair: 'short', hat: '#ffd23e', tache: INK, belt: true },
  pandit: { top: '#fdf3dc', leg: '#ff8a1f', skin: SKIN.a, shoe: '#a86a2c', lungi: '#ff8a1f', belly: 1.15, hair: 'shikha', tilak: true, beads: true, drape: '#ff8a1f' },
  dulha: { rider: 'dulha', top: '#fff0cf', leg: '#fff7e6', skin: SKIN.a, shoe: '#c4161c', kurta: 0.55, sash: '#d6006e' },
  dulhan: { rider: 'dulhan', top: '#d4122f', leg: '#d4122f', skin: SKIN.c, shoe: GOLD, skirt: '#d4122f', trim: GOLD },
  phupha: { rider: 'phupha', top: '#a08157', leg: '#8a6d48', skin: SKIN.b, shoe: '#3b2314', belly: 1.25, tie: '#7a1023' },
  bunty: { rider: 'bunty', top: '#6a35e0', leg: '#22263f', skin: SKIN.b, shoe: '#7dff6a', chain: true },
  pinku: { rider: 'pinku', top: '#0f9d74', leg: '#3c4a6b', skin: SKIN.a, shoe: '#fff', camera: true },
  g1: { top: '#c4161c', leg: '#f4ead6', skin: SKIN.a, shoe: '#a86a2c', kurta: 0.5, hair: 'short', pagdi: '#ffb300', tache: INK },
  g2: { top: '#00867f', leg: '#00867f', skin: SKIN.c, shoe: GOLD, skirt: '#0aa39a', trim: '#ffd23e', drape: '#ff8a1f', hair: 'bun', lips: '#c4161c' },
  g3: { top: '#23366b', leg: '#23366b', skin: SKIN.b, shoe: '#111', hair: 'short', tie: '#d6006e' },
  g4: { top: '#ff7a1f', leg: '#ff7a1f', skin: SKIN.a, shoe: GOLD, skirt: '#ff9a3f', trim: '#d6006e', drape: '#d6006e', hair: 'braid', lips: '#e0103a' },
  g5: { top: '#8fc2e8', leg: '#4a4a5a', skin: SKIN.c, shoe: '#333', kurta: 0.45, hair: 'short', pagdi: '#d6006e' },
};

function headPart(o) {
  if (o.rider) { const m = human(o.rider).userData.head; m.geometry.translate(0, -1.06, 0); return m; }
  return part((k) => {
    k.ball(0.3, 0, 0, 0, o.skin, 1, 1.08, 0.98, true); face(k, 0, { skin: o.skin, tache: o.tache, lips: o.lips });
    const hair = '#1d0f16';
    if (o.hair === 'short') { k.ball(0.318, 0, 0.09, 0.045, hair, 1, 0.95, 1, true); k.ball(0.13, 0.08, 0.3, -0.16, hair, 1.5, 0.7, 1); }
    if (o.hair === 'bald') for (const s of [-1, 1]) k.ball(0.11, s * 0.26, 0.02, 0.09, '#4a3a3a', 0.6, 1.1, 1.4);
    if (o.hair === 'shikha') { for (const s of [-1, 1]) k.ball(0.09, s * 0.27, 0.02, 0.09, '#6b5a55', 0.5, 1.1, 1.3); k.limb([0, 0.3, 0.1], [0, 0.16, 0.36], 0.05, hair, 0.03); }
    if (['bun', 'braid'].includes(o.hair)) { k.ball(0.325, 0, 0.07, 0.05, hair, 1, 0.99, 0.97, true); for (const s of [-1, 1]) { k.ball(0.15, s * 0.16, 0.19, -0.17, hair, 1, 0.6, 0.7); k.cone(0.055, 0.12, s * 0.31, -0.13, -0.02, GOLD); } k.ball(0.022, 0, 0.13, -0.3, '#d4122f'); }
    if (o.hair === 'bun') { k.ball(0.16, 0, 0.12, 0.34, hair); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; k.ball(0.045, Math.cos(a) * 0.15, 0.12 + Math.sin(a) * 0.15, 0.33, '#fff6e0'); } }
    if (o.hair === 'braid') for (let i = 0; i < 6; i++) k.ball(0.09 - i * 0.006, Math.sin(i) * 0.02, -0.06 - i * 0.13, 0.33 + Math.sin(i * 0.6) * 0.02, i === 5 ? '#ff2e7e' : hair);
    if (o.specs) for (const s of [-1, 1]) k.ring(0.1, 0.014, s * 0.12, 0.05, -0.33, '#7a1023');
    if (o.cap) { k.cyl(0.27, 0.3, 0.17, 0, 0.27, 0, o.cap, 0, 0, 0, 16); k.ball(0.27, 0, 0.35, 0, o.cap, 1, 0.3, 1, true); }
    if (o.hat) { k.ball(0.34, 0, 0.13, 0, o.hat, 1, 0.85, 1, true); k.cyl(0.38, 0.4, 0.04, 0, 0.13, -0.03, o.hat, 0, 0, 0, 18); k.box(0.07, 0.08, 0.5, 0, 0.41, 0, '#e0a800'); }
    if (o.pagdi) for (let i = 0; i < 4; i++) k.ring(0.27 - i * 0.04, 0.08, 0, 0.19 + i * 0.07, 0.02, i % 2 ? '#fff3dc' : o.pagdi, Math.PI / 2 + (i % 2 ? 0.16 : -0.12));
    if (o.tilak) { k.box(0.03, 0.14, 0.02, 0, 0.2, -0.29, '#d4122f', 0.35); for (const s of [-1, 1]) k.box(0.15, 0.02, 0.02, 0, 0.19 + s * 0.04, -0.29, '#fff3dc', 0.35); }
  });
}

function torso(o) {
  return part((k) => {
    const b = o.belly || 1, w = o.wide || 1, y = (v) => v + UP;
    k.ball(0.26, 0, y(0.16), 0.01, o.skirt || o.lungi || (o.kurta ? o.top : o.leg), w * b * 0.98, 0.8, 0.92, true);
    k.cyl(0.21, 0.26, 0.5, 0, y(0.42), 0, o.top, 0, 0, 0, 16); k.ball(0.235, 0, y(0.67), 0, o.top, 1.16 * w, 0.62, 0.88, true);
    if (o.belly) k.ball(0.25, 0, y(0.34), -0.08, o.top, 1.1, 1, 1, true);
    if (o.kurta) { k.cyl(0.26, 0.34, o.kurta, 0, y(0.2) - o.kurta / 2, 0, o.top, 0, 0, 0, 16); for (let i = 0; i < 5; i++) k.ball(0.022, 0, y(0.3 + i * 0.09), -0.255 + i * 0.008, GOLD); }
    if (o.skirt) { k.cyl(0.27, 0.56, 0.78, 0, 0.47, 0, o.skirt, 0, 0, 0, 20); k.ring(0.55, 0.035, 0, 0.11, 0, o.trim, Math.PI / 2, 0, 0, Math.PI * 2, 26); k.ring(0.47, 0.022, 0, 0.3, 0, o.trim, Math.PI / 2, 0, 0, Math.PI * 2, 26); }
    if (o.lungi) { k.cyl(0.27, 0.33, 0.6, 0, 0.58, 0, o.lungi, 0, 0, 0, 16); k.ring(0.33, 0.02, 0, 0.3, 0, '#fff3dc', Math.PI / 2); }
    if (o.drape) { k.limb([0.23, y(0.77), 0.02], [-0.2, y(0.2), -0.2], 0.08, o.drape, 0.1); k.limb([0.23, y(0.78), 0.05], [0.16, y(0.05), 0.27], 0.085, o.drape, 0.11); }
    if (o.sash) { k.limb([0.22, y(0.77), 0.05], [-0.2, y(0.2), 0.16], 0.07, o.sash, 0.09); k.limb([0.22, y(0.77), 0.03], [0.12, y(0.1), -0.25], 0.06, o.sash, 0.05); }
    if (o.vest) { k.cyl(0.235, 0.285, 0.46, 0, y(0.41), 0.01, o.vest, 0, 0, 0, 16); k.ball(0.245, 0, y(0.655), 0.01, o.vest, 1.1, 0.58, 0.88, true); k.box(0.07, 0.44, 0.05, 0, y(0.44), -0.255, o.top, 0.06); k.box(0.09, 0.06, 0.02, 0.15, y(0.55), -0.235, '#d6006e'); }
    if (o.gamcha) { k.limb([0.2, y(0.78), -0.05], [0.17, y(0.28), -0.27], 0.055, o.gamcha, 0.06); k.limb([0.2, y(0.78), 0.05], [0.19, y(0.3), 0.24], 0.055, o.gamcha, 0.06); }
    if (o.muffler) { k.ring(0.17, 0.06, 0, y(0.79), 0, o.muffler, Math.PI / 2); k.limb([0.09, y(0.77), -0.18], [0.11, y(0.42), -0.28], 0.05, o.muffler); }
    if (o.tie) { k.box(0.09, 0.4, 0.03, 0, y(0.5), o.belly ? -0.34 : -0.25, o.tie, 0.1); k.box(0.16, 0.06, 0.04, 0, y(0.74), -0.19, '#fff'); }
    if (o.chain) { k.ring(0.17, 0.028, 0, y(0.66), -0.13, GOLD, 1.0); k.box(0.12, 0.12, 0.03, 0, y(0.5), -0.25, GOLD); }
    if (o.camera) { k.round(0.26, 0.18, 0.13, 0.03, 0, y(0.42), -0.31, '#1b1b22'); k.cyl(0.07, 0.08, 0.13, 0, y(0.42), -0.42, '#33333d', Math.PI / 2); k.cyl(0.055, 0.055, 0.02, 0, y(0.42), -0.49, '#7fd4ff', Math.PI / 2); }
    if (o.belt) { k.ring(0.27, 0.035, 0, y(0.2), 0, '#5b3a1c', Math.PI / 2); for (const s of [-1, 1]) k.round(0.12, 0.17, 0.1, 0.03, s * 0.24, y(0.12), -0.13, '#8a5a2b'); k.ring(0.16, 0.03, 0.3, y(0.1), 0.05, '#e0103a', 0, Math.PI / 2); }
    if (o.beads) for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28; k.ball(0.035, Math.sin(a) * 0.18, y(0.62) - Math.cos(a) * 0.2, -0.19 - Math.cos(a) * 0.05, '#7a2f12'); }
    k.cyl(0.09, 0.1, 0.16, 0, y(0.83), 0, o.skin);
  });
}

/** One person. `still` glues everything into fewer pieces, for guests in the crowd. */
export function person(id, { still = false } = {}) {
  const o = LOOKS[id], g = new THREE.Group(), u = { v: 0, step: 0, talk: 0, sit: 0, ph: Math.random() * 6 };
  const body = torso(o), head = headPart(o); head.position.y = H;
  const limb = (x, y, fn) => { const q = new THREE.Group(); q.add(part(fn)); q.position.set(x, y, 0); return q; };
  const arm = (s) => limb(s * 0.27, UP + 0.68, (k) => { k.ball(0.095, 0, 0, 0, o.top); k.limb([0, 0, 0], [s * 0.07, -0.28, 0], 0.088, o.top, 0.075); k.limb([s * 0.07, -0.28, 0], [s * 0.06, -0.53, -0.08], o.bare ? 0.056 : 0.07, o.bare ? o.skin : o.top, 0.056); k.ball(0.08, s * 0.06, -0.6, -0.1, o.skin); if (o.skirt) for (let i = 0; i < 3; i++) k.ring(0.072, 0.015, s * 0.062, -0.47 + i * 0.035, -0.06, i % 2 ? '#fff' : GOLD, Math.PI / 2); });
  const leg = (s) => limb(s * 0.13, HIP, (k) => { k.limb([0, 0, 0], [0, -0.4, 0], 0.115, o.leg, 0.095); k.limb([0, -0.4, 0], [0, -0.74, 0.01], 0.09, o.leg, 0.07); k.round(0.16, 0.12, 0.3, 0.05, 0, -0.78, -0.05, o.shoe); });
  Object.assign(u, { body, head, armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1) });
  u.mouth = part((k) => k.ball(0.075, 0, 0, 0, '#5b0f1e', 1, 0.7, 0.4)); u.mouth.position.set(0, -0.15, -0.275); u.mouth.visible = false; head.add(u.mouth);
  u.rig = new THREE.Group(); u.rig.add(body, head, u.armL, u.armR, u.legL, u.legR); g.add(u.rig);
  g.userData = u; g.scale.setScalar(0.94); solid(g); g.add(shadow(0.55, 0.55)); u.still = still; return g;
}

/** Moves the limbs. speed in metres a second; mood: '', 'angry', 'dance', 'cheer', 'carry', 'cook' */
export function animate(g, dt, t, speed = 0, mood = '') {
  const u = g.userData, k = 1 - Math.exp(-10 * dt); u.v += (speed - u.v) * k; u.step += u.v * dt * 1.75;
  const run = Math.min(1, u.v / 7.5), a = Math.min(0.95, u.v * 0.16 + run * 0.15), s = Math.sin(u.step * 1.35), b = Math.sin(t * 1.9 + u.ph), to = (o, x, y = 0, z = 0) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; };
  let sit = u.sit, y = Math.abs(s) * a * 0.09;
  to(u.legL, sit ? 1.45 : s * a); to(u.legR, sit ? 1.45 : -s * a); u.rig.rotation.x = -run * 0.13;
  if (sit) y = -0.36;
  if (mood === 'dance') { const d = Math.sin(t * 7.2 + u.ph), e = Math.sin(t * 3.6 + u.ph); y += Math.abs(d) * 0.13; to(u.armL, 2.5 + d * 0.35, 0, -0.35 - e * 0.3); to(u.armR, 2.5 - d * 0.35, 0, 0.35 - e * 0.3); u.rig.rotation.z = e * 0.13; u.rig.rotation.y = e * 0.45; to(u.legL, Math.max(0, d) * 0.5); to(u.legR, Math.max(0, -d) * 0.5); }
  else if (mood === 'cheer') { y += Math.abs(Math.sin(t * 6 + u.ph)) * 0.2; to(u.armL, 2.7, 0, -0.3 + b * 0.2); to(u.armR, 2.7, 0, 0.3 + b * 0.2); }
  else {
    u.rig.rotation.z *= 1 - k; u.rig.rotation.y *= 1 - k;
    if (mood === 'angry') { to(u.armL, 1.05, 0, 0.75); to(u.armR, 1.05, 0, -0.75); } // folded arms
    else if (mood === 'carry') { to(u.armL, 1.35, 0, 0.1); to(u.armR, 1.35, 0, -0.1); }
    else if (mood === 'cook') { to(u.armR, 1.1 + Math.sin(t * 3) * 0.2, Math.cos(t * 3) * 0.4, 0); to(u.armL, 0.2, 0, -0.5); }
    else if (u.talk > 0 && !u.v2) { to(u.armR, 0.9 + Math.sin(t * 5.1) * 0.5, 0, 0.15 + Math.sin(t * 3.3) * 0.2); to(u.armL, 0.3 + Math.sin(t * 2.7) * 0.25, 0, -0.1); }
    else { to(u.armL, -s * a * 0.9, 0, -0.06 - b * 0.02); to(u.armR, s * a * 0.9, 0, 0.06 + b * 0.02); }
  }
  u.rig.position.y += (y - u.rig.position.y) * (sit ? 1 : 0.6); u.head.rotation.z = u.talk > 0 ? Math.sin(t * 4.3) * 0.07 : b * 0.02; u.head.rotation.x = u.talk > 0 ? Math.sin(t * 6.1) * 0.06 : 0;
  u.mouth.visible = u.talk > 0; if (u.talk > 0) { u.talk -= dt; u.mouth.scale.y = 0.35 + Math.abs(Math.sin(t * 13) * Math.sin(t * 7.3)) * 1.5; }
  u.body.scale.y = 1 + b * 0.006;
}

export function monkey() {
  const g = new THREE.Group(), F = '#8a5a33', S = '#dba274';
  g.add(part((k) => { k.ball(0.2, 0, 0.36, 0.03, F, 1, 1.2, 1, true); k.ball(0.13, 0, 0.36, -0.1, S, 1, 1.1, 0.7); k.ball(0.19, 0, 0.72, -0.06, F, 1, 1, 1, true); k.ball(0.13, 0, 0.69, -0.17, S, 1.1, 0.95, 0.7);
    for (const s of [-1, 1]) { k.ball(0.075, s * 0.19, 0.74, -0.04, S, 0.5, 1, 1); k.ball(0.032, s * 0.055, 0.75, -0.245, INK); k.limb([s * 0.16, 0.5, 0], [s * 0.26, 0.2, -0.16], 0.05, F, 0.045); k.limb([s * 0.12, 0.22, 0.05], [s * 0.2, 0.04, -0.14], 0.07, F, 0.05); }
    for (let i = 0; i < 7; i++) k.limb([Math.sin(i * 0.5) * 0.12, 0.2 + i * 0.11, 0.22 + Math.sin(i * 0.55) * 0.16], [Math.sin(i * 0.5 + 0.5) * 0.12, 0.31 + i * 0.11, 0.22 + Math.sin(i * 0.55 + 0.55) * 0.16], 0.035, F); k.ball(0.11, 0.22, 0.24, -0.22, '#ffb300'); }));
  return solid(g);
}
export { MARI, GOLD, part };
