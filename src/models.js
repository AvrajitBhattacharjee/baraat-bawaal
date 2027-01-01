// Every character, vehicle and item, built from simple shapes. All of them face -Z.
import * as THREE from 'three';
import { Kit, MAT } from './kit.js';
import { signTexture, signUv, SLOT } from './paint.js';

export const SKIN = { a: '#c98757', b: '#a9683f', c: '#dba274' };
const GOLD = '#ffc42e', INK = '#2a1330', MARI = ['#ff8a00', '#ffb300', '#ff5a1f'];
const part = (fn, mat = MAT.toon) => { const k = new Kit(); fn(k); return k.mesh(mat); };
const group = (...c) => { const g = new THREE.Group(); g.add(...c.filter(Boolean)); return g; };

export function face(k, y, o = {}) {
  for (const s of [-1, 1]) {
    k.ball(0.088, s * 0.115, y + 0.05, -0.255, '#fff', 1, 1.15, 0.6);
    k.ball(0.044, s * 0.105, y + 0.045, -0.312, INK, 1, 1.15, 0.6);
    k.box(0.15, 0.034, 0.04, s * 0.12, y + (o.angry ? 0.165 : 0.19), -0.275, o.brow || INK, 0, s * -0.3, s * (o.angry ? 0.42 : -0.14));
    k.ball(0.07, s * 0.3, y, 0, o.skin, 0.55, 1, 0.8);
  }
  k.ball(0.06, 0, y - 0.03, -0.31, o.skin, 0.9, 1, 1);
  if (o.lips) k.ball(0.07, 0, y - 0.145, -0.262, o.lips, 1.1, 0.5, 0.5);
  else if (!o.angry) k.ball(0.1, 0, y - 0.15, -0.235, '#fff', 1.15, 0.5, 0.5);
  if (o.tache) for (const s of [-1, 1]) { k.limb([0.01 * s, y - 0.095, -0.31], [0.15 * s, y - 0.115, -0.27], 0.045, o.tache, 0.03); k.limb([0.15 * s, y - 0.115, -0.27], [0.215 * s, y - 0.03, -0.235], 0.03, o.tache, 0.012); }
}

export function shades(k, y, frame, glass) {
  for (const s of [-1, 1]) { k.round(0.21, 0.15, 0.06, 0.03, s * 0.12, y + 0.05, -0.31, frame); k.round(0.16, 0.1, 0.07, 0.02, s * 0.12, y + 0.05, -0.316, glass); k.box(0.02, 0.03, 0.3, s * 0.27, y + 0.07, -0.16, frame, 0, s * -0.25); }
  k.box(0.08, 0.03, 0.04, 0, y + 0.08, -0.325, frame);
}

/** The two made-up commentators, seen only as small pictures. */
export function buildHost(id) {
  return part((k) => {
    const y = 1.06, skin = id === 'neta' ? SKIN.b : SKIN.c;
    k.ball(0.3, 0, y, 0, skin, 1.05, 1.08, 0.98, true);
    if (id === 'neta') {
      face(k, y, { skin, tache: '#5b4a44' }); k.cyl(0.24, 0.34, 0.62, 0, 0.44, 0, '#fdfbf2', 0, 0, 0, 14); k.box(0.5, 0.17, 0.42, 0, y + 0.31, 0, '#fdfbf2', -0.08); k.box(0.44, 0.1, 0.36, 0, y + 0.41, 0.01, '#fdfbf2', -0.08);
      for (let i = 0; i < 13; i++) { const a = -1.3 + (i / 12) * 2.6; k.ball(0.06, Math.sin(a) * 0.27, 0.68 - Math.cos(a) * 0.24, -0.3, MARI[i % 3]); }
      k.cyl(0.03, 0.035, 0.4, -0.3, 0.62, -0.42, '#333'); k.ball(0.085, -0.3, 0.86, -0.42, '#666');
    } else {
      face(k, y, { skin }); shades(k, y, '#111', '#27405e'); k.cyl(0.26, 0.36, 0.62, 0, 0.44, 0, '#23366b', 0, 0, 0, 14); k.box(0.16, 0.34, 0.04, 0, 0.6, -0.29, '#fff', 0.12); k.box(0.08, 0.36, 0.05, 0, 0.56, -0.31, '#12a594', 0.12);
      k.cyl(0.5, 0.52, 0.04, 0, y + 0.2, 0, '#c99a62', 0, 0, 0, 20); k.cyl(0.23, 0.29, 0.26, 0, y + 0.33, 0, '#c99a62', 0, 0, 0, 16); k.cyl(0.295, 0.3, 0.06, 0, y + 0.24, 0, '#7a1023', 0, 0, 0, 16);
    }
  });
}

/** Seated rider. The origin is the seat; the right arm is its own piece so it can swing. */
export function human(id) {
  const H = 1.06;
  const L = {
    dulha: { top: '#fff0cf', leg: '#fff7e6', skin: SKIN.a, shoe: '#c4161c' }, dulhan: { top: '#d4122f', leg: '#d4122f', skin: SKIN.c, shoe: GOLD },
    phupha: { top: '#a08157', leg: '#8a6d48', skin: SKIN.b, shoe: '#3b2314' }, nani: { top: '#f7f7ff', leg: '#f7f7ff', skin: SKIN.a, shoe: '#6b4a35' },
    bunty: { top: '#6a35e0', leg: '#22263f', skin: SKIN.b, shoe: '#7dff6a' }, pinku: { top: '#0f9d74', leg: '#3c4a6b', skin: SKIN.a, shoe: '#fff' },
  }[id];
  const body = part((k) => {
    const wide = id === 'phupha' ? 1.25 : 1;
    k.ball(0.27, 0, 0.18, 0.02, L.leg, wide, 0.8, 1, true);
    k.cyl(0.21, 0.27, 0.5, 0, 0.44, 0, L.top, -0.08, 0, 0, 14); k.ball(0.235, 0, 0.68, -0.02, L.top, 1.18, 0.62, 0.9, true);
    if (id === 'phupha') k.ball(0.25, 0, 0.36, -0.1, L.top, 1.1, 1, 1, true);
    for (const s of [-1, 1]) { k.limb([s * 0.15, 0.12, -0.02], [s * 0.2, 0.06, -0.42], 0.115, L.leg, 0.1); k.limb([s * 0.2, 0.06, -0.42], [s * 0.2, -0.34, -0.36], 0.1, L.leg, 0.075); k.round(0.14, 0.1, 0.28, 0.04, s * 0.2, -0.4, -0.42, L.shoe); }
    k.limb([-0.27, 0.68, -0.02], [-0.4, 0.48, -0.3], 0.085, L.top, 0.075); k.limb([-0.4, 0.48, -0.3], [-0.34, 0.5, -0.6], 0.072, id === 'dulha' ? L.top : L.skin, 0.06); k.ball(0.075, -0.34, 0.5, -0.63, L.skin);
    k.cyl(0.09, 0.1, 0.14, 0, 0.83, 0, L.skin);
    if (id === 'dulha') { // sherwani buttons and dupatta
      for (let i = 0; i < 5; i++) k.ball(0.025, 0, 0.3 + i * 0.1, -0.265 + i * 0.012, GOLD);
      k.limb([0.22, 0.76, 0.06], [-0.2, 0.2, 0.2], 0.07, '#d6006e', 0.09); k.limb([0.22, 0.76, 0.04], [0.12, 0.25, -0.24], 0.06, '#d6006e', 0.05);
    }
    if (id === 'dulhan') { k.cyl(0.3, 0.56, 0.52, 0, -0.04, 0.04, '#d4122f', 0, 0, 0, 18); k.ring(0.5, 0.045, 0, -0.22, 0.04, GOLD, Math.PI / 2); k.ring(0.4, 0.03, 0, 0.02, 0.04, GOLD, Math.PI / 2); k.ring(0.16, 0.03, 0, 0.73, -0.05, GOLD, 1.2); }
    if (id === 'phupha') { k.box(0.09, 0.4, 0.03, 0, 0.5, -0.33, '#7a1023', 0.12); k.box(0.12, 0.1, 0.02, 0.17, 0.6, -0.225, '#84683f'); k.cyl(0.012, 0.012, 0.12, 0.17, 0.66, -0.235, '#1f3fae'); }
    if (id === 'nani') { k.limb([0.22, 0.78, 0.05], [-0.22, 0.15, 0.12], 0.1, '#fff', 0.12); k.limb([0.24, 0.76, 0], [-0.1, 0.2, -0.24], 0.045, '#1f62c9', 0.045); k.cyl(0.26, 0.4, 0.4, 0, 0.02, -0.04, '#f7f7ff', 0, 0, 0, 16); k.ring(0.38, 0.03, 0, -0.16, -0.04, '#1f62c9', Math.PI / 2); }
    if (id === 'bunty') { k.ring(0.17, 0.028, 0, 0.66, -0.13, GOLD, 1.0); k.box(0.12, 0.12, 0.03, 0, 0.5, -0.25, GOLD); k.box(0.3, 0.1, 0.02, 0, 0.42, 0.25, '#7dff6a'); }
    if (id === 'pinku') { k.box(0.36, 0.34, 0.05, 0, 0.46, 0.21, '#c9b27a'); k.box(0.11, 0.3, 0.03, -0.13, 0.48, -0.235, '#c9b27a'); k.box(0.11, 0.3, 0.03, 0.13, 0.48, -0.235, '#c9b27a'); k.round(0.24, 0.17, 0.13, 0.03, 0, 0.44, -0.31, '#1b1b22'); k.cyl(0.07, 0.08, 0.13, 0, 0.44, -0.42, '#33333d', Math.PI / 2); k.cyl(0.055, 0.055, 0.02, 0, 0.44, -0.49, '#7fd4ff', Math.PI / 2); }
  });
  const head = part((k) => {
    k.ball(0.3, 0, H, 0, L.skin, 1, 1.08, 0.98, true);
    const y = H;
    if (id === 'dulha') {
      face(k, y, { skin: L.skin, tache: INK });
      for (let i = 0; i < 4; i++) k.ring(0.27 - i * 0.035, 0.085, 0, y + 0.2 + i * 0.075, 0.02, i % 2 ? '#ff4d8d' : '#d6006e', Math.PI / 2 + (i % 2 ? 0.16 : -0.12));
      k.ball(0.2, 0, y + 0.42, 0.02, '#d6006e'); k.ball(0.06, 0, y + 0.3, -0.34, '#7dffcf'); k.cone(0.07, 0.36, 0, y + 0.56, -0.24, GOLD, -0.2); k.box(0.16, 0.55, 0.03, 0.06, y - 0.05, 0.33, '#d6006e', 0.12);
      for (const s of [-1, 1]) for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) k.ball(0.034, s * (0.225 + j * 0.055), y + 0.12 - i * 0.068, -0.25 + j * 0.05, i % 3 === 2 ? '#fff' : MARI[i % 2]);
    } else if (id === 'dulhan') {
      face(k, y, { skin: L.skin, lips: '#e0103a' }); shades(k, y, '#111', '#3a1c4d');
      k.ball(0.325, 0, y + 0.06, 0.055, '#1d0f16', 1, 1, 0.98, true); k.ball(0.35, 0, y + 0.07, 0.1, '#e3173a', 1.02, 1.06, 1, true);
      k.box(0.62, 0.85, 0.05, 0, y - 0.33, 0.33, '#e3173a', 0.16); k.box(0.62, 0.07, 0.06, 0, y - 0.74, 0.4, GOLD, 0.16);
      k.ball(0.045, 0, y + 0.2, -0.27, GOLD); k.ball(0.02, 0, y + 0.13, -0.3, '#ff2e63'); k.ring(0.05, 0.012, 0.09, y - 0.05, -0.3, GOLD);
      for (const s of [-1, 1]) k.cone(0.06, 0.12, s * 0.32, y - 0.13, -0.02, GOLD);
    } else if (id === 'phupha') {
      face(k, y, { skin: L.skin, tache: '#e9e4da', brow: '#e9e4da', angry: true });
      for (const s of [-1, 1]) { k.ball(0.12, s * 0.26, y + 0.04, 0.08, '#e9e4da', 0.6, 1.1, 1.3); k.ring(0.1, 0.014, s * 0.12, y + 0.05, -0.33, '#222'); }
      k.ball(0.2, 0, y + 0.02, 0.19, '#e9e4da', 1.2, 0.8, 0.7); k.limb([-0.09, y - 0.18, -0.28], [0.09, y - 0.18, -0.28], 0.018, '#6b1d1d');
    } else if (id === 'nani') {
      face(k, y, { skin: L.skin, brow: '#eee' });
      k.ball(0.32, 0, y + 0.08, 0.05, '#f1eef4', 1, 0.98, 0.96, true); k.ball(0.15, 0, y + 0.2, 0.32, '#f1eef4'); k.ring(0.13, 0.03, 0, y + 0.2, 0.27, '#ff8a00');
      for (const s of [-1, 1]) { k.cyl(0.13, 0.13, 0.1, s * 0.135, y + 0.06, -0.29, '#7a4a21', Math.PI / 2, 0, 0, 14); k.cyl(0.095, 0.095, 0.11, s * 0.135, y + 0.06, -0.295, '#8fe3ff', Math.PI / 2, 0, 0, 14); }
      k.ring(0.325, 0.03, 0, y + 0.07, 0.01, '#7a4a21', Math.PI / 2); k.ball(0.022, 0, y + 0.22, -0.265, '#c4161c');
    } else if (id === 'bunty') {
      face(k, y, { skin: L.skin }); shades(k, y, '#7dff6a', '#17122b');
      k.ball(0.315, 0, y + 0.08, 0.02, '#ff2e8a', 1, 0.95, 1, true); k.box(0.36, 0.04, 0.24, 0, y + 0.1, 0.37, '#ff2e8a', 0.15);
      k.ring(0.35, 0.035, 0, y + 0.03, 0, '#f4f4ff', 0, 0, 0, Math.PI); for (const s of [-1, 1]) { k.cyl(0.13, 0.13, 0.1, s * 0.34, y, 0, '#f4f4ff', 0, 0, Math.PI / 2, 14); k.cyl(0.085, 0.085, 0.12, s * 0.35, y, 0, '#7dff6a', 0, 0, Math.PI / 2, 14); }
      k.box(0.12, 0.08, 0.05, 0, y - 0.25, -0.24, INK);
    } else {
      face(k, y, { skin: L.skin, tache: '#3b2314' });
      k.ball(0.32, 0, y + 0.09, 0.02, '#ffd23e', 1, 0.95, 1, true); k.box(0.36, 0.04, 0.26, 0, y + 0.16, -0.36, '#ffb300', 0.12); k.ball(0.2, 0, y - 0.02, 0.19, '#3b2314', 1.2, 0.9, 0.7);
    }
  });
  const arm = group(part((k) => {
    k.limb([0, 0, 0], [0.13, -0.2, -0.26], 0.085, L.top, 0.075); k.limb([0.13, -0.2, -0.26], [0.07, -0.18, -0.58], 0.072, id === 'dulha' ? L.top : L.skin, 0.06); k.ball(0.09, 0.07, -0.18, -0.62, L.skin);
    if (id === 'dulhan') for (let i = 0; i < 4; i++) k.ring(0.075, 0.016, 0.09, -0.185, -0.42 - i * 0.04, i % 2 ? '#fff' : '#ff2e63');
  }));
  arm.position.set(0.27, 0.68, -0.02);
  const hand = new THREE.Group(); hand.position.set(0.07, -0.14, -0.64); arm.add(hand);
  const g = group(body, head, arm);
  g.userData = { head, arm, hand };
  return g;
}

function wheel(r, w = 0.12, rim = '#d8d8e4') {
  return part((k) => { k.ring(r - w / 2, w / 2, 0, 0, 0, '#1c1822', 0, Math.PI / 2); k.cyl(r * 0.45, r * 0.45, w * 0.8, 0, 0, 0, rim, 0, 0, Math.PI / 2, 12); for (let i = 0; i < 3; i++) k.box(0.03, r * 1.7, 0.05, 0, 0, 0, rim, (i * Math.PI) / 3); });
}
/** The maker's name on the back: just the name row of that company's board, cut to `part` of its width so it stays readable. */
const plate = (k, y, z, name, part) => { const uv = signUv(SLOT.shop(name)), h = 0.24; k.box(h * 6.65 * part + 0.06, h + 0.06, 0.02, 0, y, z - 0.015, '#ffffff', 0, 0, 0, () => uv(0.017, 0.5)); k.box(h * 6.65 * part, h, 0.03, 0, y, z, '#ffffff', 0, 0, 0, (u, v) => uv(0.5 + (u - 0.5) * part, 0.3 + v * 0.6)); };

function scooter(col, trim, id) {
  const body = part((k) => {
    k.round(0.46, 0.5, 0.95, 0.16, 0, 0.62, 0.42, col); k.round(0.38, 0.14, 0.86, 0.06, 0, 0.91, 0.36, '#3a2230');
    k.round(0.5, 0.1, 0.62, 0.04, 0, 0.36, -0.24, trim); k.round(0.52, 0.74, 0.13, 0.05, 0, 0.72, -0.6, col, 0.2); k.round(0.3, 0.2, 0.42, 0.08, 0, 0.5, -0.86, col);
    k.limb([0, 0.4, -0.86], [0, 1.18, -0.6], 0.05, '#ccc'); k.round(0.34, 0.24, 0.22, 0.08, 0, 1.18, -0.64, col); k.limb([-0.38, 1.3, -0.52], [0.38, 1.3, -0.52], 0.032, '#333');
    for (const s of [-1, 1]) { k.limb([s * 0.3, 1.3, -0.54], [s * 0.42, 1.6, -0.56], 0.014, '#ccc'); k.ball(0.09, s * 0.43, 1.63, -0.55, '#9be7e0', 1.1, 0.9, 0.3); k.ball(0.09, s * 0.26, 0.62, 0.42, trim, 0.3, 1.6, 3.6); }
    if (id === 'phupha') { k.round(0.42, 0.34, 0.12, 0.04, 0, 0.86, 1.0, '#8a5a2b'); k.cyl(0.19, 0.19, 0.1, 0, 0.92, 1.12, '#222', Math.PI / 2, 0, 0, 14); k.box(0.36, 0.26, 0.3, 0, 0.5, -0.33, '#d9c7a0'); }
    if (id === 'bunty') for (const s of [-1, 1]) { k.round(0.5, 1.0, 0.44, 0.04, s * 0.4, 1.32, 1.02, '#1c1430'); for (const y of [1.1, 1.56]) k.cyl(0.17, 0.17, 0.03, s * 0.4, y, 1.25, '#e9e4ff', Math.PI / 2, 0, 0, 16); }
    if (id === 'pinku') { k.limb([0, 0.9, 0.86], [0, 2.1, 0.92], 0.025, '#222'); k.round(0.4, 0.34, 0.3, 0.05, 0, 1.06, 0.92, '#ff5fa2'); }
  });
  const glow = part((k) => {
    k.ball(0.11, 0, 1.2, -0.75, '#fff6c8', 1, 1, 0.4); k.box(0.28, 0.08, 0.03, 0, 0.74, 0.9, '#ff2a2a');
    if (id === 'bunty') for (const s of [-1, 1]) for (const y of [1.1, 1.56]) { k.ring(0.185, 0.022, s * 0.4, y, 1.26, y > 1.3 ? '#39ffb0' : '#ff3df0'); k.ball(0.06, s * 0.4, y, 1.27, '#ffd23e', 1, 1, 0.4); }
    if (id === 'pinku') k.ring(0.34, 0.045, 0, 2.3, 0.92, '#fff3da');
  }, MAT.glow);
  const w1 = wheel(0.3), w2 = wheel(0.3); w1.position.set(0, 0.3, -0.9); w2.position.set(0, 0.3, 0.6);
  const g = group(body, glow, w1, w2, plateMesh(0.58, 0.95, ...{ phupha: ['DD SCOOTERS', 0.92], bunty: ['BC MOTORS', 0.75], pinku: ['DD BIKES', 0.68] }[id]));
  g.userData = { wheels: [w1, w2], r: 0.3, seat: [0, 0.94, 0.22] };
  return g;
}
const signMat = () => (signMat.m ||= new THREE.MeshBasicMaterial({ map: signTexture(), toneMapped: false }));
function plateMesh(y, z, name, part) { const k = new Kit(); plate(k, y, z, name, part); return k.mesh(signMat()); }

function bullet() {
  const body = part((k) => {
    k.round(0.34, 0.34, 0.66, 0.14, 0, 1.0, -0.2, '#17131c'); k.box(0.36, 0.05, 0.4, 0, 1.03, -0.2, GOLD); k.round(0.36, 0.13, 0.8, 0.06, 0, 0.96, 0.46, '#6b2a1d');
    k.round(0.36, 0.42, 0.5, 0.06, 0, 0.56, -0.08, '#b9bcc8'); for (let i = 0; i < 5; i++) k.box(0.42, 0.025, 0.4, 0, 0.6 + i * 0.05, -0.1, '#8b8f9e');
    k.limb([0, 0.4, 1.0], [0, 1.1, -0.5], 0.045, '#17131c'); k.limb([0.26, 0.42, -0.1], [0.26, 0.36, 1.15], 0.065, '#d8dbe6', 0.08);
    for (const s of [-1, 1]) { k.limb([s * 0.12, 0.36, -1.02], [s * 0.14, 1.16, -0.6], 0.035, '#d8dbe6'); k.ring(0.45, 0.05, s * 0.02, 0.38, 0.86, '#d4122f', 0, Math.PI / 2, 0, Math.PI); k.ring(0.45, 0.05, s * 0.02, 0.38, -1.02, '#d4122f', 0, Math.PI / 2, 0, Math.PI); k.box(0.07, 0.2, 0.32, s * 0.3, 0.72, 0.6, '#d4122f'); }
    k.limb([-0.44, 1.3, -0.46], [0.44, 1.3, -0.46], 0.03, '#d8dbe6'); k.cyl(0.17, 0.12, 0.18, 0, 1.18, -0.72, '#d8dbe6', Math.PI / 2);
  });
  const glow = part((k) => { k.ball(0.14, 0, 1.18, -0.82, '#fff6c8', 1, 1, 0.3); k.ball(0.07, 0, 0.88, 1.02, '#ff2a2a', 1.4, 1, 0.5); }, MAT.glow);
  const w1 = wheel(0.38), w2 = wheel(0.38); w1.position.set(0, 0.38, -1.02); w2.position.set(0, 0.38, 0.86);
  const g = group(body, glow, w1, w2, plateMesh(0.68, 1.16, 'AB MOTORS', 0.77));
  g.userData = { wheels: [w1, w2], r: 0.38, seat: [0, 0.98, 0.32] };
  return g;
}

function wheelchair() {
  const body = part((k) => {
    k.round(0.66, 0.12, 0.62, 0.05, 0, 0.74, 0.14, '#0d5fa8'); k.round(0.66, 0.72, 0.12, 0.05, 0, 1.08, 0.46, '#0d5fa8', -0.1);
    for (const s of [-1, 1]) { k.limb([s * 0.36, 0.78, 0.4], [s * 0.36, 1.02, 0.36], 0.03, '#dfe6f2'); k.limb([s * 0.36, 1.02, 0.4], [s * 0.36, 1.02, -0.3], 0.045, '#222'); k.limb([s * 0.33, 0.72, -0.14], [s * 0.26, 0.34, -0.56], 0.03, '#dfe6f2'); }
    k.box(0.6, 0.04, 0.26, 0, 0.32, -0.62, '#dfe6f2'); k.limb([-0.36, 1.24, -0.42], [0.36, 1.24, -0.42], 0.03, '#222'); k.limb([0, 0.6, -0.3], [0, 1.24, -0.42], 0.035, '#dfe6f2');
    k.round(0.5, 0.26, 0.2, 0.06, 0, 1.0, -0.56, '#c99a62'); // knitting basket
    k.ball(0.09, -0.12, 1.15, -0.56, '#ff2e8a'); k.ball(0.09, 0.05, 1.16, -0.58, '#ffd23e'); k.ball(0.08, 0.17, 1.14, -0.55, '#37d39a');
    for (const s of [-1, 1]) { k.cyl(0.15, 0.17, 0.72, s * 0.22, 0.62, 0.86, '#ff4a2a', Math.PI / 2, 0, 0, 14); k.cone(0.15, 0.24, s * 0.22, 0.62, 0.38, '#fff', -Math.PI / 2, 0, 0, 14); k.ring(0.16, 0.03, s * 0.22, 0.62, 1.1, GOLD); k.box(0.03, 0.26, 0.26, s * 0.42, 0.62, 1.06, '#fff'); }
  });
  const flame = part((k) => { for (const s of [-1, 1]) { k.cone(0.13, 0.62, s * 0.22, 0.62, 1.54, '#ff9a1f', Math.PI / 2); k.cone(0.075, 0.42, s * 0.22, 0.62, 1.42, '#fff3b0', Math.PI / 2); } }, MAT.glow);
  const wh = [[-0.42, 0.42, 0.32, 0.42], [0.42, 0.42, 0.32, 0.42], [-0.3, 0.17, -0.5, 0.17], [0.3, 0.17, -0.5, 0.17]].map(([x, y, z, r]) => { const w = wheel(r, 0.09); w.position.set(x, y, z); return w; });
  const g = group(body, flame, ...wh, plateMesh(0.92, 0.64, 'AB ROCKETS', 0.85));
  g.userData = { wheels: wh, r: 0.35, seat: [0, 0.82, 0.18], flame };
  return g;
}

export function horse() {
  const W = '#fbf6ee', M = '#e8d9c4';
  const body = part((k) => {
    k.ball(0.36, 0, 1.12, 0.1, W, 0.95, 0.95, 2.1, true); k.ball(0.35, 0, 1.12, 0.6, W, 1, 1, 1, true); k.ball(0.33, 0, 1.14, -0.45, W, 1, 1, 1, true);
    k.limb([0, 1.25, -0.58], [0, 1.82, -0.98], 0.23, W, 0.15); k.limb([0, 1.88, -0.98], [0, 1.68, -1.42], 0.165, W, 0.11); k.ball(0.115, 0, 1.66, -1.46, '#eab9a6', 1, 0.95, 0.9);
    for (const s of [-1, 1]) { k.cone(0.06, 0.2, s * 0.1, 2.1, -0.95, W); k.ball(0.035, s * 0.135, 1.88, -1.14, INK); k.limb([s * 0.12, 1.68, -1.38], [s * 0.3, 1.5, -0.4], 0.016, '#8a1538'); }
    for (let i = 0; i < 6; i++) k.ball(0.1, 0, 2.05 - i * 0.12, -0.84 + i * 0.085, M, 0.6, 1, 1);
    k.limb([0, 1.3, 0.92], [0, 0.75, 1.2], 0.09, M, 0.05);
    k.cyl(0.4, 0.47, 0.62, 0, 1.06, 0.12, '#d6006e', 0, 0, 0, 16); k.ring(0.46, 0.045, 0, 0.78, 0.12, GOLD, Math.PI / 2); k.round(0.5, 0.12, 0.56, 0.05, 0, 1.44, 0.14, GOLD); // saddle cloth
    k.cone(0.06, 0.4, 0, 2.28, -0.98, '#ff2e8a'); k.box(0.24, 0.05, 0.05, 0, 1.96, -1.1, GOLD);
  });
  const glow = part((k) => {
    const c = ['#ff3df0', '#39ffb0', '#ffd23e', '#4cc9ff'];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.ball(0.036, Math.sin(a) * 0.48, 0.84, 0.12 + Math.cos(a) * 0.48, c[i % 4]); }
    for (let i = 0; i < 9; i++) { const a = -0.3 + (i / 8) * (Math.PI + 0.6); k.ball(0.034, Math.cos(a) * 0.26, 1.42 - Math.sin(a) * 0.24, -0.72, c[i % 4]); }
  }, MAT.glow);
  const legs = [[-0.2, -0.42], [0.2, -0.42], [-0.2, 0.62], [0.2, 0.62]].map(([x, z]) => {
    const l = group(part((k) => { k.limb([0, 0, 0], [0, -0.45, 0], 0.12, W, 0.075); k.limb([0, -0.45, 0], [0, -0.86, 0.02], 0.07, W, 0.055); k.cyl(0.075, 0.095, 0.13, 0, -0.93, 0, '#4a3328'); }));
    l.position.set(x, 1.0, z); return l;
  });
  const g = group(body, glow, ...legs);
  g.userData = { legs, seat: [0, 1.5, 0.16], wheels: [], r: 1 };
  return g;
}

export function garlandMesh(r = 0.42, scale = 1) {
  return part((k) => { const n = 26; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; k.ball(0.075 * scale, Math.sin(a) * r, Math.cos(a) * r * 1.25, 0, i % 6 === 0 ? '#fff6e0' : i % 6 === 3 ? '#e0103a' : MARI[i % 2]); } k.ball(0.13 * scale, 0, -r * 1.25, 0, '#e0103a'); });
}

/** A roadblock, 2 * hw metres wide, drawn into a flat kit and a sign kit that already stand at its place. */
export function buildBlock(k, sign, b) {
  const w = b.hw, bars = (n) => { for (let i = 0; i < n; i++) { const x = -w + (i + 0.5) * (2 * w / n), len = 2 * w / n - 0.3; for (const y of [0.55, 1.05]) for (let j = 0; j < 4; j++) k.box(len / 4, 0.32, 0.12, x - len / 2 + (j + 0.5) * len / 4, y, 0, j % 2 ? '#fff3dc' : '#e0103a'); for (const e of [-1, 1]) { k.limb([x + e * len / 2, 0, 0.4], [x + e * len / 2, 1.3, 0], 0.06, '#ffd23e'); k.limb([x + e * len / 2, 0, -0.4], [x + e * len / 2, 1.3, 0], 0.06, '#ffd23e'); } } };
  if (b.kind === 'police') bars(3);
  else if (b.kind === 'khudai') { bars(2); for (let i = 0; i < 9; i++) k.ball(0.75 + (i % 3) * 0.25, -w + 0.6 + (i * (2 * w - 1.2)) / 8, 0.2, -1.7 - (i % 2) * 0.7, i % 2 ? '#8a5a2b' : '#6b4128', 1.2, 0.8, 1); k.limb([w * 0.5, 0.5, -1.5], [w * 0.2, 2.6, -1.2], 0.05, '#d9a05b'); }
  else { for (const x of [-w, 0, w]) for (const z of [0, -5]) k.limb([x, 0, z], [x, 3.2, z], 0.09, '#ffd23e'); for (let i = 0; i < 8; i++) k.box(2 * w / 8, 0.1, 5.4, -w + (i + 0.5) * 2 * w / 8, 3.25, -2.5, i % 2 ? '#fff3dc' : '#d6006e'); for (let i = 0; i < 5; i++) { k.box(0.6, 0.08, 0.6, -w + 0.9 + i * (2 * w - 1.8) / 4, 0.6, -0.6, '#e0103a'); k.box(0.6, 0.7, 0.08, -w + 0.9 + i * (2 * w - 1.8) / 4, 0.95, -0.9, '#e0103a'); } bars(2); }
  const y = b.kind === 'tent' ? 3.9 : 2.25; if (b.kind !== 'tent') for (const x of [-1.6, 1.6]) k.limb([x, 0, -0.2], [x, 2.6, -0.2], 0.07, '#5b6478');
  sign.box(4.6, 1.15, 0.12, 0, y, 0, '#fff', 0, 0, 0, signUv(SLOT.block(b.kind)));
}
export function itemMesh(type) {
  if (type === 'gutkha') return part((k) => { k.round(0.56, 0.74, 0.07, 0.03, 0, 0, 0, '#c4161c'); k.box(0.57, 0.2, 0.08, 0, 0.02, 0, '#ffd23e'); k.box(0.56, 0.06, 0.085, 0, 0.33, 0, '#fff3c4'); for (const s of [-1, 1]) k.round(0.09, 0.15, 0.09, 0.03, s * 0.055, 0.02, 0, '#fffaf0'); k.ball(0.07, 0.14, -0.22, 0.04, '#7a2f12'); k.ball(0.06, -0.12, -0.24, 0.04, '#8d3a18'); });
  if (type === 'paan') return part((k) => { k.ball(0.4, 0, 0, 0, '#2f9e44', 1, 0.5, 0.85, true); k.ball(0.27, 0, 0.13, 0, '#51c46a', 1, 0.5, 0.85, true); k.limb([0, 0.2, 0], [0, 0.42, 0], 0.03, '#5b3216'); k.ball(0.075, 0, 0.44, 0, '#e0103a'); });
  if (type === 'sutta') return part((k) => { k.limb([-0.5, -0.12, 0], [-0.16, -0.03, 0], 0.095, '#e08a2e'); k.limb([-0.16, -0.03, 0], [0.42, 0.12, 0], 0.095, '#fbfbf6'); k.limb([0.42, 0.12, 0], [0.5, 0.14, 0], 0.1, '#ff4a1c'); for (let i = 0; i < 3; i++) k.ball(0.08 + i * 0.03, 0.55 + Math.sin(i * 2) * 0.05, 0.3 + i * 0.15, 0, '#cfc8d6'); });
  if (type === 'agarbatti') return part((k) => { k.cyl(0.24, 0.3, 0.2, 0, -0.34, 0, GOLD, 0, 0, 0, 16); for (const [x, z] of [[-0.16, 0], [0, 0.05], [0.16, 0]]) { k.limb([x * 0.4, -0.26, 0], [x * 1.4, 0.4, z], 0.026, '#6b3a1e'); k.ball(0.045, x * 1.4, 0.42, z, '#ff4a1c'); } });
  if (type === 'bhaang') return part((k) => { k.cyl(0.3, 0.22, 0.66, 0, -0.05, 0, '#cfd8e6', 0, 0, 0, 18); k.cyl(0.27, 0.27, 0.05, 0, 0.28, 0, '#a8d96b', 0, 0, 0, 18); for (const [x, z] of [[-0.1, 0.05], [0.09, -0.06], [0.03, 0.12]]) k.ball(0.05, x, 0.32, z, '#2f9e44'); k.ball(0.05, -0.02, 0.33, -0.1, '#ff8fb8'); });
  if (type === 'chai') return part((k) => { k.cyl(0.27, 0.19, 0.52, 0, -0.05, 0, '#b8692e', 0, 0, 0, 12); k.cyl(0.285, 0.275, 0.1, 0, 0.24, 0, '#eaf6ff', 0, 0, 0, 12); k.cyl(0.24, 0.24, 0.03, 0, 0.27, 0, '#d9935a', 0, 0, 0, 12); for (let i = 0; i < 2; i++) k.ball(0.06, -0.06 + i * 0.13, 0.45 + i * 0.12, 0, '#f3ecf6'); });
  if (type === 'belan') return part((k) => { k.cyl(0.13, 0.13, 0.78, 0, 0, 0, '#d9a05b', 0, 0, Math.PI / 2, 14); for (const s of [-1, 1]) k.limb([s * 0.39, 0, 0], [s * 0.62, 0, 0], 0.05, '#a86a2c', 0.065); });
  if (type === 'chappal') return part((k) => { k.round(0.34, 0.08, 0.78, 0.035, 0, 0, 0, '#f7f7ff'); k.round(0.36, 0.05, 0.8, 0.02, 0, -0.05, 0, '#1565d8'); for (const s of [-1, 1]) k.limb([0, 0.06, -0.24], [s * 0.15, 0.13, 0.05], 0.034, '#1565d8'); });
  if (type === 'gulab') return part((k) => { k.cyl(0.42, 0.26, 0.24, 0, -0.12, 0, '#dfe6f2', 0, 0, 0, 18); k.cyl(0.38, 0.38, 0.03, 0, 0, 0, '#e8a33a', 0, 0, 0, 18); for (const [x, z] of [[-0.14, -0.1], [0.15, -0.08], [0, 0.14]]) k.ball(0.16, x, 0.06, z, '#7a2f12', 1, 1, 1, true); k.ball(0.17, 0, 0.24, 0, '#8d3a18', 1, 1, 1, true); });
  if (type === 'bass') return part((k) => { k.round(0.66, 0.86, 0.4, 0.05, 0, 0, 0, '#2b1a4d'); k.cyl(0.24, 0.24, 0.06, 0, -0.14, 0.2, '#e9e4ff', Math.PI / 2, 0, 0, 18); k.cyl(0.13, 0.13, 0.08, 0, -0.14, 0.21, '#ff3df0', Math.PI / 2, 0, 0, 14); k.cyl(0.11, 0.11, 0.06, 0, 0.25, 0.2, '#39ffb0', Math.PI / 2, 0, 0, 14); });
  if (type === 'golgappa') return part((k) => { k.ball(0.4, 0, 0, 0, '#e8ad55', 1, 0.95, 1, true); k.cyl(0.2, 0.17, 0.08, 0, 0.34, 0, '#8a5a1f', 0, 0, 0, 14); k.cyl(0.17, 0.17, 0.05, 0, 0.38, 0, '#4fae3a', 0, 0, 0, 14); k.ball(0.07, 0.06, 0.42, 0.04, '#e0103a'); k.ball(0.06, -0.07, 0.42, -0.03, '#fff3c4'); });
  if (type === 'kavach') return part((k) => { k.round(0.3, 0.34, 0.12, 0.05, 0, -0.06, 0, SKIN.c); for (let i = 0; i < 4; i++) k.limb([-0.11 + i * 0.074, 0.1, 0], [-0.125 + i * 0.084, 0.36 - Math.abs(i - 1.4) * 0.04, 0], 0.036, SKIN.c, 0.03); k.limb([0.14, -0.06, 0], [0.27, 0.12, 0], 0.045, SKIN.c, 0.035); k.cyl(0.13, 0.13, 0.2, 0, -0.3, 0, '#d6006e'); k.ring(0.13, 0.03, 0, -0.22, 0, GOLD, Math.PI / 2); k.ring(0.44, 0.035, 0, 0.06, -0.06, GOLD); k.ball(0.06, 0, -0.04, 0.07, '#e0103a', 1, 1, 0.3); });
  return part((k) => { k.round(0.42, 0.78, 0.08, 0.035, 0, 0.12, 0, '#1b1b22', 0, 0, 0.12); k.box(0.36, 0.66, 0.09, 0, 0.12, 0, '#8fe3ff', 0, 0, 0.12); k.ball(0.11, -0.03, 0.12, 0.05, '#ffcf9e', 1, 1.1, 0.3); k.ball(0.09, 0.1, -0.02, 0.05, '#c98757', 1, 1.1, 0.3); k.limb([0.05, -0.28, 0], [0.12, -0.72, 0], 0.03, '#ff2e8a'); });
}

export function buildRider(id) {
  const ride = { dulha: horse, dulhan: bullet, nani: wheelchair, phupha: () => scooter('#7f9a86', '#d9d2bd', 'phupha'), bunty: () => scooter('#5b2be0', '#7dff6a', 'bunty'), pinku: () => scooter('#ff8a1f', '#fff3dc', 'pinku') }[id]();
  const man = human(id), u = ride.userData;
  man.position.set(...u.seat);
  const garland = garlandMesh(0.34); garland.position.set(0, 0.5, -0.12); garland.rotation.x = -0.25; garland.visible = false; man.add(garland);
  const back = garlandMesh(0.36); back.position.set(0, 0.46, 0.3); back.visible = false; man.add(back);
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.75, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffcf4a', transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false }));
  shield.position.y = 1.15; shield.visible = false;
  const lean = group(ride, man), root = group(lean, shield, shadow(1.0, 1.7));
  root.userData = { lean, ride, man, shield, garlands: [garland, back], ...man.userData, u, seat: u.seat, weapon: null };
  return root;
}

const shadowGeo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ color: '#12041c', transparent: true, opacity: 0.26, depthWrite: false });
export function shadow(w, l) { const s = new THREE.Mesh(shadowGeo, shadowMat); s.scale.set(w * 0.8, 1, l * 0.8); s.position.y = 0.04; s.renderOrder = 1; return s; }

const box4 = (k, r, pts, w = 0.2) => pts.forEach(([x, z]) => { k.cyl(r, r, w, x, r, z, '#1c1822', 0, 0, Math.PI / 2, 12); k.cyl(r * 0.5, r * 0.5, w + 0.02, x, r, z, '#d8d8e4', 0, 0, Math.PI / 2, 10); });

function trafficParts(kind, look) {
  const k = new Kit(), g = new Kit(), s = new Kit();
  if (kind === 'auto') {
    const top = ['#ffc400', '#ffc400', '#ffd84a', '#ffc400'][look], low = ['#0f8a4b', '#1c1c22', '#0f8a4b', '#0b5fb0'][look];
    k.round(1.5, 0.75, 2.5, 0.16, 0, 0.75, 0.15, low); k.round(1.56, 0.62, 2.05, 0.2, 0, 1.86, 0.25, top); k.box(1.5, 0.1, 1.9, 0, 2.1, 0.25, top);
    for (const x of [-0.7, 0.7]) for (const z of [-0.72, 1.15]) k.limb([x, 1.05, z], [x, 1.7, z], 0.045, '#222'); k.round(1.3, 0.5, 0.12, 0.05, 0, 1.24, 0.95, '#7a1023');
    k.round(1.0, 0.7, 0.6, 0.2, 0, 0.8, -1.2, low); k.ball(0.25, 0, 1.52, -0.25, SKIN.b); k.cyl(0.2, 0.26, 0.5, 0, 1.12, -0.2, '#c9a36a');
    box4(k, 0.28, [[-0.62, 0.95], [0.62, 0.95]]); box4(k, 0.28, [[0, -1.35]]); g.ball(0.13, 0, 1.0, -1.5, '#fff6c8', 1, 1, 0.4);
    s.box(1.3, 0.32, 0.03, 0, 1.0, 1.42, '#fff', 0, 0, 0, signUv(SLOT.truck + look));
  } else if (kind === 'taxi') {
    const c = ['#17131c', '#f4f4ff', '#d4122f', '#2f7dd1'][look];
    k.round(1.75, 0.62, 4.1, 0.2, 0, 0.72, 0, c); k.round(1.55, 0.62, 2.1, 0.22, 0, 1.25, 0.15, look ? '#24304a' : '#24304a'); k.round(1.5, 0.12, 1.75, 0.05, 0, 1.56, 0.15, look ? c : '#ffc400');
    k.box(1.78, 0.08, 3.9, 0, 0.55, 0, '#d8d8e4'); box4(k, 0.33, [[-0.78, -1.25], [0.78, -1.25], [-0.78, 1.25], [0.78, 1.25]]);
    if (!look) { k.round(0.6, 0.2, 0.26, 0.05, 0, 1.72, 0, '#ffc400'); k.box(1.3, 0.06, 1.0, 0, 1.64, 0.35, '#8a5a2b'); k.round(0.8, 0.3, 0.6, 0.1, 0, 1.82, 0.4, '#c4161c'); }
    if (look === 1) for (let i = 0; i < 7; i++) { k.ball(0.09, -0.6 + i * 0.2, 0.98 + Math.abs(3 - i) * 0.03, -1.75, MARI[i % 3]); k.ball(0.09, 0, 1.62, -0.6 + i * 0.25, MARI[i % 3]); } // the wedding car
  } else if (kind === 'bus') {
    const c = ['#d4122f', '#1f7a4d', '#e2541b', '#1565d8'][look];
    k.round(2.6, 2.5, 10, 0.2, 0, 1.75, 0, c); k.box(2.64, 0.85, 9.2, 0, 2.2, 0, '#24304a'); for (let i = 0; i < 7; i++) k.box(2.67, 0.9, 0.14, 0, 2.2, -4 + i * 1.33, c); k.box(2.65, 0.22, 9.6, 0, 1.35, 0, '#fff3dc'); k.box(2.2, 0.9, 0.05, 0, 2.2, -5.0, '#8fc7ea');
    box4(k, 0.5, [[-1.15, -3.2], [1.15, -3.2], [-1.15, 3], [1.15, 3]], 0.3); k.box(2, 0.3, 2.6, 0, 3.15, 1, '#8a5a2b'); k.round(1.2, 0.5, 1.1, 0.1, -0.2, 3.5, 1.2, '#1f7a4d'); s.box(2.2, 0.55, 0.04, 0, 1.0, 5.02, '#fff', 0, 0, 0, signUv(SLOT.truck + look));
  } else if (kind === 'truck' || kind === 'djtruck') {
    const c = kind === 'djtruck' ? '#7a1fd1' : ['#ff7a00', '#0b8a6a', '#c4161c', '#1f5fd1'][look];
    k.round(2.5, 1.9, 1.9, 0.2, 0, 1.75, -3.4, c); k.box(2.1, 0.75, 0.05, 0, 2.15, -4.36, '#8fc7ea'); k.round(2.5, 0.5, 1.5, 0.15, 0, 2.95, -3.3, '#ffc400'); k.box(2.3, 0.3, 8.6, 0, 0.75, 0, '#2b2030');
    box4(k, 0.5, [[-1.05, -3.2], [1.05, -3.2], [-1.05, 2.2], [1.05, 2.2], [-1.05, 3.3], [1.05, 3.3]], 0.34);
    if (kind === 'truck') {
      k.box(2.6, 1.6, 6.4, 0, 1.75, 1.1, c); for (let i = 0; i < 6; i++) k.box(2.68, 1.64, 0.14, 0, 1.75, -1.8 + i * 1.15, '#ffc400'); k.box(2.66, 0.16, 6.5, 0, 2.5, 1.1, '#fff3dc');
      for (let i = 0; i < 6; i++) k.ball(0.55, (i % 2 ? 0.55 : -0.55), 2.75, -1.3 + i * 0.95, ['#e8ad55', '#d9a05b'][i % 2], 1.15, 0.8, 1); s.box(2.4, 0.6, 0.05, 0, 1.75, 4.34, '#fff', 0, 0, 0, signUv(SLOT.truck + look)); s.box(2.2, 0.42, 0.05, 0, 2.95, -4.08, '#fff', 0, Math.PI, 0, signUv(SLOT.truck + ((look + 1) % 4)));
    } else {
      k.box(2.6, 0.5, 6.4, 0, 1.15, 1.1, '#1c1430');
      for (const x of [-0.65, 0.65]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { k.round(1.2, 1.1, 0.9, 0.05, x, 2 + j * 1.15, 3.7 - i * 2, '#1c1430'); k.cyl(0.4, 0.4, 0.05, x, 2 + j * 1.15, 4.17 - i * 2, '#e9e4ff', Math.PI / 2, 0, 0, 16); g.ring(0.43, 0.05, x, 2 + j * 1.15, 4.19 - i * 2, ['#ff3df0', '#39ffb0', '#ffd23e'][(i + j) % 3]); g.ball(0.13, x, 2 + j * 1.15, 4.2 - i * 2, '#4cc9ff', 1, 1, 0.4); }
      for (let i = 0; i < 14; i++) g.ball(0.09, -1.3 + (i % 2) * 2.6, 1.45, -1.9 + i * 0.48, ['#ff3df0', '#39ffb0', '#ffd23e'][i % 3]); s.box(2.4, 0.42, 0.05, 0, 1.12, 4.34, '#fff', 0, 0, 0, signUv(SLOT.truck + 3));
    }
  } else { // cow, dressed for the wedding
    const c = ['#fbf6ee', '#c98757', '#e8d9c4', '#5b4038'][look];
    k.ball(0.45, 0, 1.0, 0.1, c, 0.95, 0.9, 1.75, true); k.ball(0.27, 0, 1.38, -0.9, c, 0.85, 0.95, 1.2, true); k.ball(0.17, 0, 1.28, -1.17, '#eab9a6', 1.1, 0.8, 0.8); k.ball(0.25, 0, 1.38, -0.35, c); k.ball(0.18, 0, 0.66, 0.5, '#eab9a6');
    for (const x of [-1, 1]) { k.limb([x * 0.13, 1.6, -0.85], [x * 0.3, 1.86, -0.95], 0.05, '#ff8a00', 0.02); k.ball(0.12, x * 0.32, 1.42, -0.8, c, 1.3, 0.5, 0.7); k.ball(0.04, x * 0.19, 1.46, -1.08, INK); for (const z of [-0.45, 0.6]) k.limb([x * 0.24, 0.8, z], [x * 0.24, 0.06, z], 0.1, c, 0.075); }
    k.limb([0, 1.2, 0.88], [0, 0.6, 1.05], 0.035, c); k.ball(0.09, 0, 0.55, 1.06, '#3b2314'); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.ball(0.075, Math.sin(a) * 0.36, 1.12 + Math.cos(a) * 0.36, -0.55, MARI[i % 3]); }
  }
  return [k, g, s];
}
const trafficCache = new Map();
export function trafficMesh(kind, look) {
  const key = kind + look;
  if (!trafficCache.has(key)) trafficCache.set(key, trafficParts(kind, look).map((k, i) => (k.empty ? null : [k.geometry(), i])));
  const g = new THREE.Group();
  for (const p of trafficCache.get(key)) if (p) g.add(new THREE.Mesh(p[0], [MAT.toon, MAT.glow, signMat()][p[1]]));
  const size = { auto: [1.1, 1.9], taxi: [1.3, 2.7], bus: [1.9, 6.2], truck: [1.9, 5.4], djtruck: [1.9, 5.4], cow: [0.8, 1.5] }[kind];
  g.add(shadow(...size));
  return g;
}
export { signMat };
