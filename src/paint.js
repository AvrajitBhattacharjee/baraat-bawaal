// Textures drawn in code: shop signs, building fronts, road, glow sprites. No image files needed.
import * as THREE from 'three';
import { SIGNS, BANNERS, TRUCKS, BLOCKS, ROUTES } from './config.js';

const ROWS = 12, WAYS = ROUTES.flatMap((r) => r.ways);

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

function fit(g, text, font, size, max) {
  do g.font = font.replace('$', size); while (g.measureText(text).width > max && (size -= 2) > 10);
}
function board(g, x, y, title, sub, bg, fg, fancy) {
  g.save(); g.translate(x, y);
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(8, 8, 496, 112);
  if (fancy) for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? '#ff8a00' : '#ffd24a'; g.beginPath(); g.arc(10 + i * 19.7, 8, 8, 0, 7); g.arc(10 + i * 19.7, 120, 8, 0, 7); g.fill(); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  fit(g, title, '$px Shrikhand', 56, 450); g.fillText(title, 256, sub ? 52 : 66);
  if (sub) { fit(g, sub, '700 $px "Baloo 2 Variable"', 30, 450); g.fillText(sub, 256, 97); }
  g.restore();
}

let signs;
/** All text boards share one picture. slot(i) gives the corner of board i. */
export function signTexture() {
  if (signs) return signs;
  const [c, g] = canvas(2048, ROWS * 128);
  signs = tex(c); signs.userData.g = g; paintSigns(true); return signs;
}
/** Writes the boards again when Unfiltered 18+ goes on or off: a few shops have a second, clean name. */
export function paintSigns(spicy) {
  if (!signs) return; const g = signs.userData.g;
  const all = [
    ...SIGNS.map((s) => [...(spicy || !s[4] ? s : s[4]).slice(0, 2), s[2], s[3], false]),
    ...BANNERS.map((s) => [s[0], s[1], '#b3124e', '#ffe9b0', true]),
    ...TRUCKS.map((s, i) => [s[0], s[1], ['#0b6e4f', '#1f3fae', '#c4161c', '#e07a00'][i], '#ffe06b', true]),
    ...Object.values(BLOCKS).map((s) => [...s, false]),
    ...WAYS.map((w) => [w.side < 0 ? `\u2190 ${w.name}` : `${w.name} \u2192`, w.tip, '#0b6e4f', '#fffdf0', false]),
    ['SEEDHA MANDAP', 'Traffic ke saath', '#0b6e4f', '#fffdf0', false],
  ];
  all.forEach((s, i) => board(g, (i % 4) * 512, Math.floor(i / 4) * 128, ...s));
  signs.needsUpdate = true;
}
const B0 = SIGNS.length + BANNERS.length + TRUCKS.length, W0 = B0 + Object.keys(BLOCKS).length;
export const SLOT = { sign: 0, banner: SIGNS.length, truck: SIGNS.length + BANNERS.length, block: (kind) => B0 + Object.keys(BLOCKS).indexOf(kind), shop: (name) => SIGNS.findIndex((s) => s[0] === name), way: (w) => W0 + (w ? WAYS.indexOf(w) : WAYS.length) };
export const signUv = (i) => {
  const col = i % 4, row = Math.floor(i / 4);
  return (u, v) => [(col + 0.004 + u * 0.992) / 4, 1 - (row + 1 - (0.01 + v * 0.98)) / ROWS];
};

let fronts;
export function frontTextures() {
  if (fronts) return fronts;
  const [c, g] = canvas(1024, 512), [e, h] = canvas(1024, 512);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 512); h.fillStyle = '#000'; h.fillRect(0, 0, 1024, 512);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lit = ['#ffd27a', '#ffb347', '#fff0b8', '#ff9ecb'];
  for (let col = 0; col < 4; col++) for (let f = 0; f < 4; f++) {
    const x0 = col * 256, y0 = f * 128;
    g.fillStyle = 'rgba(60,20,50,.20)'; g.fillRect(x0, y0 + 118, 256, 10);
    if (col === 2) { g.fillStyle = 'rgba(60,20,50,.32)'; g.fillRect(x0, y0 + 96, 256, 6); for (let b = 0; b < 16; b++) g.fillRect(x0 + b * 16 + 4, y0 + 96, 4, 24); }
    for (let w = 0; w < 3; w++) {
      const x = x0 + 22 + w * 78, y = y0 + 26, on = rnd() < 0.55, k = lit[Math.floor(rnd() * 4)];
      const shape = (t) => {
        t.beginPath();
        if (col === 0) { t.moveTo(x, y + 74); t.lineTo(x, y + 22); t.quadraticCurveTo(x, y, x + 28, y - 10); t.quadraticCurveTo(x + 56, y, x + 56, y + 22); t.lineTo(x + 56, y + 74); }
        else if (col === 3) t.rect(x - 14, y - 4, 74, 72);
        else t.rect(x, y, 56, 66);
        t.closePath();
      };
      g.fillStyle = 'rgba(70,25,60,.45)'; g.save(); g.translate(4, 5); shape(g); g.fill(); g.restore();
      g.fillStyle = on ? k : ['#2c2a5a', '#3a2350', '#24406b'][w]; shape(g); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 4; shape(g); g.stroke();
      if (on) { h.fillStyle = k; shape(h); h.fill(); }
      for (const t of on ? [g, h] : [g]) { t.fillStyle = 'rgba(60,20,40,.6)'; t.fillRect(x + 26, y, 4, 68); }
    }
  }
  const a = tex(c), b = tex(e);
  for (const t of [a, b]) t.wrapT = THREE.RepeatWrapping;
  return (fronts = [a, b]);
}

export function roadTexture() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#4a4353'; g.fillRect(0, 0, 512, 512);
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,235,255,.05)' : 'rgba(10,0,20,.09)'; g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 3); }
  for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(20,8,30,.13)'; g.fillRect(rnd() * 440, rnd() * 440, 40 + rnd() * 60, 50 + rnd() * 90); }
  g.fillStyle = '#ffc940'; g.fillRect(249, 0, 5, 512); g.fillRect(259, 0, 5, 512); g.fillRect(12, 0, 6, 512); g.fillRect(494, 0, 6, 512);
  g.fillStyle = '#fff4e0'; for (const x of [126, 382]) for (const y of [40, 296]) g.fillRect(x, y, 7, 130);
  for (let i = 0; i < 46; i++) { g.fillStyle = ['#ff9a1f', '#ff2e78', '#ffd24a'][i % 3]; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(rnd() < 0.5 ? rnd() * 60 : 452 + rnd() * 60, rnd() * 512, 3, 2, rnd() * 3, 0, 7); g.fill(); }
  const t = tex(c); t.wrapT = THREE.RepeatWrapping; return t;
}

export function dotTexture() {
  const [c, g] = canvas(64, 64);
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return tex(c, false);
}
