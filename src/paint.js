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
  const [c, g] = canvas(2048, 1024), [e, h] = canvas(1024, 512); g.scale(2, 2);
  g.fillStyle = '#f4f0ea'; g.fillRect(0, 0, 1024, 512); h.fillStyle = '#000'; h.fillRect(0, 0, 1024, 512);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lit = ['#ffd08a', '#ffc070', '#fff0cf', '#e9f1ff'];
  for (let i = 0; i < 240; i++) { const x = rnd() * 1024, y = rnd() * 512, l = 20 + rnd() * 90, d = g.createLinearGradient(0, y, 0, y + l); d.addColorStop(0, `rgba(70,58,48,${0.05 + rnd() * 0.1})`); d.addColorStop(1, 'rgba(70,58,48,0)'); g.fillStyle = d; g.fillRect(x, y, 1 + rnd() * 7, l); } // rain streaks
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,250,240' : '120,100,84'},.16)`; g.beginPath(); for (let j = 0; j < 9; j++) g.lineTo(rnd() * 34 + (i % 13) * 78, rnd() * 26 + (i * 97) % 480); g.fill(); } // patched plaster
  for (let col = 0; col < 4; col++) for (let f = 0; f < 4; f++) {
    const x0 = col * 256, y0 = f * 128;
    g.fillStyle = 'rgba(60,45,40,.3)'; g.fillRect(x0, y0 + 124, 256, 4); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x0, y0 + 117, 256, 7);
    if (col === 2) { g.fillStyle = 'rgba(40,32,36,.5)'; g.fillRect(x0, y0 + 94, 256, 4); for (let b = 0; b < 32; b++) g.fillRect(x0 + b * 8 + 3, y0 + 94, 1.6, 26); }
    if (f % 2 === 0) { g.fillStyle = 'rgba(70,64,60,.55)'; g.fillRect(x0 + 248, y0, 3, 128); } // drain pipe
    for (let w = 0; w < 3; w++) {
      const x = x0 + 22 + w * 78, y = y0 + 26, on = rnd() < 0.5, k = lit[Math.floor(rnd() * 4)], X = col === 3 ? x - 14 : x, W = col === 3 ? 74 : 56, Y = col === 3 ? y - 4 : y, Hh = col === 3 ? 72 : 66;
      const shape = (t) => {
        t.beginPath();
        if (col === 0) { t.moveTo(x, y + 74); t.lineTo(x, y + 22); t.quadraticCurveTo(x, y, x + 28, y - 10); t.quadraticCurveTo(x + 56, y, x + 56, y + 22); t.lineTo(x + 56, y + 74); } else t.rect(X, Y, W, Hh);
        t.closePath();
      };
      g.fillStyle = 'rgba(40,28,30,.4)'; g.save(); g.translate(3, 5); shape(g); g.fill(); g.restore();
      for (const t of on ? [g, h] : [g]) {
        t.save(); shape(t); t.clip();
        if (on) { const d = t.createRadialGradient(X + W / 2, Y + 12, 4, X + W / 2, Y + 30, 62); d.addColorStop(0, '#fff6df'); d.addColorStop(0.4, k); d.addColorStop(1, '#8a5a34'); t.fillStyle = d; } else { const d = t.createLinearGradient(X, Y - 10, X + W * 0.6, Y + Hh); d.addColorStop(0, '#74889a'); d.addColorStop(0.45, '#2c3742'); d.addColorStop(0.5, '#4d5f6e'); d.addColorStop(1, '#171c23'); t.fillStyle = d; }
        t.fillRect(X - 4, Y - 16, W + 8, Hh + 24);
        const cur = on ? 'rgba(150,62,48,.62)' : 'rgba(150,140,130,.35)'; for (let q = 0; q < 5; q++) { t.fillStyle = cur; t.globalAlpha = 0.6 + (q % 2) * 0.4; t.fillRect(X + q * 3.2, Y - 16, 3.2, Hh + 24); t.fillRect(X + W - 3.2 - q * 3.2, Y - 16, 3.2, Hh + 24); } t.globalAlpha = 1; // curtains
        t.fillStyle = on ? 'rgba(30,18,16,.8)' : 'rgba(18,18,22,.75)'; t.fillRect(X + W / 2 - 1.5, Y - 16, 3, Hh + 24); t.fillRect(X, Y + Hh * 0.33, W, 2); for (let q = 1; q < 8; q++) t.fillRect(X + (q * W) / 8, Y - 16, 0.9, Hh + 24); // frame and grill
        t.restore();
      }
      g.strokeStyle = '#6b5a4c'; g.lineWidth = 3; shape(g); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; shape(g); g.stroke();
      g.fillStyle = '#d9d2c7'; g.fillRect(X - 4, Y + Hh + (col === 0 ? 8 : 0), W + 8, 4); g.fillStyle = 'rgba(40,28,30,.35)'; g.fillRect(X - 3, Y + Hh + (col === 0 ? 12 : 4), W + 8, 3); if (col !== 0) { g.fillStyle = '#cfc7ba'; g.fillRect(X - 5, Y - 8, W + 10, 4); g.fillStyle = 'rgba(40,28,30,.4)'; g.fillRect(X - 3, Y - 4, W + 6, 4); } // sill and sunshade
    }
  }
  const a = tex(c), b = tex(e);
  for (const t of [a, b]) t.wrapT = THREE.RepeatWrapping;
  return (fronts = [a, b]);
}

export function roadTexture() {
  const [c, g] = canvas(1024, 1024);
  g.scale(2, 2); g.fillStyle = '#74716f'; g.fillRect(0, 0, 512, 512);
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const x of [66, 186, 322, 446]) { const d = g.createLinearGradient(x - 40, 0, x + 40, 0); d.addColorStop(0, 'rgba(40,38,38,0)'); d.addColorStop(0.5, 'rgba(40,38,38,.26)'); d.addColorStop(1, 'rgba(40,38,38,0)'); g.fillStyle = d; g.fillRect(x - 40, 0, 80, 512); } // where wheels run
  for (let i = 0; i < 15000; i++) { g.fillStyle = rnd() < 0.45 ? `rgba(235,228,218,${0.05 + rnd() * 0.16})` : `rgba(12,12,14,${0.08 + rnd() * 0.18})`; g.fillRect(rnd() * 512, rnd() * 512, 0.6 + rnd() * 1.5, 0.6 + rnd() * 1.5); }
  for (let i = 0; i < 4; i++) { const x = rnd() * 420, y = rnd() * 400, w = 40 + rnd() * 50, l = 40 + rnd() * 70; g.fillStyle = 'rgba(28,27,29,.11)'; g.fillRect(x, y, w, l); g.strokeStyle = 'rgba(14,14,16,.2)'; g.lineWidth = 1.2; g.strokeRect(x, y, w, l); } // repairs
  g.strokeStyle = 'rgba(16,15,17,.5)'; g.lineWidth = 0.9; for (let i = 0; i < 9; i++) { let x = rnd() * 512, y = rnd() * 470; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) g.lineTo((x += (rnd() - 0.5) * 22), (y += rnd() * 7)); g.stroke(); } // cracks
  g.fillStyle = '#e0a92c'; g.fillRect(249, 0, 5, 512); g.fillRect(259, 0, 5, 512); g.fillRect(12, 0, 6, 512); g.fillRect(494, 0, 6, 512);
  g.fillStyle = '#ece6da'; for (const x of [126, 382]) for (const y of [40, 296]) g.fillRect(x, y, 7, 130);
  for (let i = 0; i < 2600; i++) { g.fillStyle = 'rgba(86,82,80,.5)'; const x = [249, 259, 12, 494, 126, 382][i % 6]; g.fillRect(x + rnd() * 7, rnd() * 512, 0.8 + rnd() * 1.6, 0.8 + rnd() * 2); } // worn paint
  for (let i = 0; i < 46; i++) { g.fillStyle = ['#ff9a1f', '#ff2e78', '#ffd24a'][i % 3]; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(rnd() < 0.5 ? rnd() * 60 : 452 + rnd() * 60, rnd() * 512, 3, 2, rnd() * 3, 0, 7); g.fill(); }
  const t = tex(c); t.wrapT = THREE.RepeatWrapping; return t;
}

/** soft = the slow fade of lamp light on a road. */
export function dotTexture(soft = false) {
  const [c, g] = canvas(64, 64);
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  for (const [a, o] of soft ? [[0, 1], [0.2, 0.74], [0.4, 0.42], [0.6, 0.19], [0.8, 0.05], [1, 0]] : [[0, 1], [0.45, 0.75], [1, 0]]) r.addColorStop(a, `rgba(255,255,255,${o})`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return tex(c, false);
}
