// Canvas2D painted textures (our own). All deterministic.
import * as THREE from './lib/three.module.js';

export const rng = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const tex = (c, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const speckle = (g, w, h, r, n, cols, rad = [1, 3]) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.beginPath(); g.ellipse(r() * w, r() * h, rad[0] + r() * rad[1], rad[0] + r() * rad[1] * 0.7, r() * 3, 0, 7); g.fill(); } };

export function planks(seed = 1, rot = 0) {
  const [c, g] = cv(512, 512), r = rng(seed), n = 8, w = 512 / n;
  for (let i = 0; i < n; i++) {
    const L = 52 + r() * 10, H = 30 + r() * 6;
    g.fillStyle = hsl(H, 42, L); g.fillRect(i * w, 0, w, 512);
    for (let k = 0; k < 14; k++) { g.strokeStyle = hsl(H - 4, 40, L - 10 - r() * 8, 0.5); g.lineWidth = 1 + r() * 2; g.beginPath(); const x = i * w + 4 + r() * (w - 8); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 6 - 3, 170, x + r() * 6 - 3, 340, x + r() * 4 - 2, 512); g.stroke(); }
    const cut = r() * 512; g.fillStyle = 'rgba(40,24,14,.9)'; g.fillRect(i * w, cut, w, 4);
    for (const y of [cut - 18, cut + 18]) { g.fillStyle = '#2b2620'; g.beginPath(); g.arc(i * w + w * 0.3, y, 2.6, 0, 7); g.arc(i * w + w * 0.7, y, 2.6, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(30,18,10,.95)'; g.fillRect(i * w, 0, 3, 512);
    if (r() < 0.5) { g.fillStyle = hsl(H, 40, L - 16, .8); g.beginPath(); g.ellipse(i * w + w / 2, r() * 512, 5, 9, 0, 0, 7); g.fill(); }
  }
  return c;
}
export function beam(seed = 2, base = [30, 40, 40]) {
  const [c, g] = cv(256, 512), r = rng(seed);
  g.fillStyle = hsl(base[0], base[1], base[2]); g.fillRect(0, 0, 256, 512);
  for (let k = 0; k < 40; k++) { g.strokeStyle = hsl(base[0] - 3, base[1], base[2] - 8 - r() * 10, .45); g.lineWidth = 1 + r() * 3; g.beginPath(); const x = r() * 256; g.moveTo(x, 0); g.bezierCurveTo(x + 8, 170, x - 8, 340, x + r() * 10 - 5, 512); g.stroke(); }
  return c;
}
/** rotting pile: wet dark lower part, moss, rot holes, pale fungus streaks */
export function rotten(seed = 3) {
  const [c, g] = cv(256, 1024), r = rng(seed);
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, '#6b4a2e'); gr.addColorStop(0.45, '#4f3722'); gr.addColorStop(0.8, '#33281c'); gr.addColorStop(1, '#22231a');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 1024);
  for (let k = 0; k < 50; k++) { g.strokeStyle = `rgba(20,12,6,${.3 + r() * .4})`; g.lineWidth = 1 + r() * 3; g.beginPath(); const x = r() * 256; g.moveTo(x, 0); g.bezierCurveTo(x + 10, 300, x - 10, 700, x + r() * 10 - 5, 1024); g.stroke(); }
  // moss bands near the water line and patches
  for (let i = 0; i < 260; i++) { const y = 650 + Math.pow(r(), 0.6) * 374; g.fillStyle = hsl(85 + r() * 25, 45, 26 + r() * 14, .85); g.beginPath(); g.ellipse(r() * 256, y, 4 + r() * 12, 3 + r() * 6, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 70; i++) { g.fillStyle = hsl(95, 40, 30 + r() * 10, .8); g.beginPath(); g.ellipse(r() * 256, r() * 650, 3 + r() * 8, 2 + r() * 5, 0, 0, 7); g.fill(); }
  // rot holes with cracks
  for (let i = 0; i < 9; i++) {
    const x = r() * 256, y = 200 + r() * 760, w = 10 + r() * 26, h = 18 + r() * 50;
    g.fillStyle = '#120c08'; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill();
    g.strokeStyle = '#8a6a48'; g.lineWidth = 3; g.beginPath(); g.ellipse(x - 2, y - 2, w, h, 0, 3.6, 5.6); g.stroke();
    g.strokeStyle = '#120c08'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + 6, y - h - 40 - r() * 60); g.moveTo(x, y + h); g.lineTo(x - 5, y + h + 30 + r() * 50); g.stroke();
  }
  // pale fungus spots
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(226,214,180,${.5 + r() * .4})`; g.beginPath(); g.ellipse(r() * 256, 150 + r() * 700, 2 + r() * 4, 2 + r() * 3, 0, 0, 7); g.fill(); }
  return c;
}
export function stone(seed = 4, hue = 36, sat = 14, lig = 66, bw = 128, bh = 64) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#4a4238'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 512 / bh; row++) for (let col = -1; col < 512 / bw + 1; col++) {
    const x = col * bw + (row % 2) * bw / 2, y = row * bh, L = lig - 6 + r() * 12;
    g.fillStyle = hsl(hue + r() * 8 - 4, sat, L); g.beginPath(); g.roundRect(x + 3, y + 3, bw - 6, bh - 6, 6); g.fill();
    g.fillStyle = hsl(hue, sat, L + 7, .6); g.fillRect(x + 6, y + 5, bw - 14, 5);
    g.fillStyle = hsl(hue, sat, L - 12, .5); g.fillRect(x + 6, y + bh - 10, bw - 12, 5);
    speckle(g, 0, 0, r, 0, ['#000']);
    for (let k = 0; k < 6; k++) { g.fillStyle = hsl(hue, sat, L - 8 - r() * 8, .6); g.beginPath(); g.ellipse(x + r() * bw, y + r() * bh, 2 + r() * 5, 1 + r() * 3, 0, 0, 7); g.fill(); }
  }
  return c;
}
export function mossy(c0, seed = 5, amt = 1) {
  const [c, g] = cv(c0.width, c0.height), r = rng(seed); g.drawImage(c0, 0, 0);
  for (let i = 0; i < 500 * amt; i++) { const y = c.height * (0.4 + 0.6 * Math.pow(r(), 0.5)); g.fillStyle = hsl(90 + r() * 30, 40, 28 + r() * 16, .85); g.beginPath(); g.ellipse(r() * c.width, y, 4 + r() * 10, 3 + r() * 6, 0, 0, 7); g.fill(); }
  // ivy strands with leaves
  for (let s = 0; s < 8 * amt; s++) {
    let x = r() * c.width, y = c.height;
    for (let k = 0; k < 40; k++) { x += (r() - 0.5) * 18; y -= 8 + r() * 6; g.fillStyle = hsl(100 + r() * 20, 45, 30 + r() * 15); g.beginPath(); g.ellipse(x, y, 7, 5, r() * 3, 0, 7); g.fill(); g.strokeStyle = '#1d2b14'; g.lineWidth = 1.5; g.stroke(); }
  }
  return c;
}
export function grass(seed = 6) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#6fa04a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.fillStyle = hsl(85 + r() * 20, 42, 38 + r() * 14, .5); g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 50, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 1400; i++) { const x = r() * 512, y = r() * 512; g.strokeStyle = hsl(80 + r() * 30, 45, 30 + r() * 25, .9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y - 5 - r() * 7); g.stroke(); }
  for (let i = 0; i < 30; i++) { g.fillStyle = ['#f3e27a', '#ffffff', '#e8a0c0'][i % 3]; g.beginPath(); g.arc(r() * 512, r() * 512, 2.5, 0, 7); g.fill(); }
  return c;
}
export function dirt(seed = 7) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#a88a62'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 300; i++) { g.fillStyle = hsl(30 + r() * 10, 25, 40 + r() * 25, .6); g.beginPath(); g.ellipse(r() * 512, r() * 512, 3 + r() * 14, 2 + r() * 8, r() * 3, 0, 7); g.fill(); }
  return c;
}
export function plaster(seed = 8, hue = 40) {
  const [c, g] = cv(256, 256), r = rng(seed);
  g.fillStyle = hsl(hue, 40, 86); g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = hsl(hue, 30, 76 + r() * 8, .5); g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 30, 6 + r() * 16, 0, 0, 7); g.fill(); }
  g.fillStyle = hsl(hue, 20, 60, .5); g.fillRect(0, 236, 256, 20);
  return c;
}
export function roof(seed = 9) {
  const [c, g] = cv(256, 256), r = rng(seed);
  g.fillStyle = '#7b2e1c'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const x = col * 32 + (row % 2) * 16, y = row * 32; g.fillStyle = hsl(12 + r() * 8, 58, 42 + r() * 10);
    g.beginPath(); g.ellipse(x + 16, y + 16, 14, 17, 0, 0, Math.PI); g.lineTo(x + 2, y); g.fill();
    g.fillStyle = 'rgba(255,220,180,.25)'; g.fillRect(x + 6, y + 2, 5, 22);
  }
  return c;
}
export function marble(seed = 10) {
  const [c, g] = cv(256, 512), r = rng(seed);
  g.fillStyle = '#efe7d6'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(160,140,110,.25)'; g.fillRect(i * 32 + 2, 0, 6, 512); }
  for (let k = 0; k < 10; k++) { g.strokeStyle = 'rgba(150,140,130,.35)'; g.lineWidth = 1.5; g.beginPath(); let x = r() * 256, y = 0; g.moveTo(x, y); while (y < 512) { x += r() * 30 - 15; y += 20 + r() * 30; g.lineTo(x, y); } g.stroke(); }
  return c;
}
export function banner() {
  const [c, g] = cv(256, 512);
  g.fillStyle = '#b8282b'; g.fillRect(0, 0, 256, 512);
  g.fillStyle = '#8a1c22'; for (let i = 0; i < 5; i++) g.fillRect(20 + i * 50, 0, 12, 512);
  g.strokeStyle = '#e6b84a'; g.lineWidth = 12; g.strokeRect(14, 14, 228, 484);
  g.fillStyle = '#e6b84a'; g.font = 'bold 66px DejaVu Serif, serif'; g.textAlign = 'center'; g.fillText('SPQR', 128, 300);
  g.lineWidth = 9; g.beginPath(); g.arc(128, 180, 60, 0.4, Math.PI - 0.4, true); g.stroke();
  for (let i = 0; i < 9; i++) { const a = Math.PI + 0.35 + i * 0.3; g.beginPath(); g.ellipse(128 + Math.cos(a) * 60, 180 - Math.sin(a) * 60 * -1, 10, 5, a, 0, 7); g.fill(); }
  for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 32, 512); g.lineTo(i * 32 + 16, 470); g.lineTo(i * 32 + 32, 512); g.fillStyle = '#000'; g.globalCompositeOperation = 'destination-out'; g.fill(); g.globalCompositeOperation = 'source-over'; }
  return c;
}
/** interior of the helmet, planar-mapped: rusty iron + the carved message */
export function helmetInside(reveal = 1) {
  const [c, g] = cv(1024, 1024), r = rng(77);
  const gr = g.createRadialGradient(512, 512, 40, 512, 512, 520); gr.addColorStop(0, '#6d675e'); gr.addColorStop(0.7, '#575148'); gr.addColorStop(1, '#3a352f');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 220; i++) { g.fillStyle = hsl(22 + r() * 12, 55, 28 + r() * 16, .35 + r() * .4); g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 4 + r() * 26, 3 + r() * 14, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(30,26,22,${.2 + r() * .3})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const x = r() * 1024, y = r() * 1024; g.moveTo(x, y); g.lineTo(x + r() * 60 - 30, y + r() * 60 - 30); g.stroke(); }
  const lines = ['THE BRIDGE', 'IS NOT', 'SAFE'], ys = [400, 530, 670], sz = [104, 112, 150];
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, li) => {
    g.font = `bold ${sz[li]}px DejaVu Serif, serif`;
    const w = g.measureText(t).width; let x = 512 - w / 2;
    for (const ch of t) {
      const cw = g.measureText(ch).width, a = (r() - 0.5) * 0.12, dy = (r() - 0.5) * 10;
      g.save(); g.translate(x + cw / 2, ys[li] + dy); g.rotate(a);
      g.fillStyle = '#d6cdbd'; g.fillText(ch, 3, 4);       // lit lower lip of the groove
      g.fillStyle = '#16120f'; g.fillText(ch, 0, 0);       // groove
      g.fillStyle = 'rgba(70,60,50,.9)'; g.fillText(ch, -2, -3);
      g.restore(); x += cw;
    }
  });
  // scratch-out flourish under the words
  g.strokeStyle = '#16120f'; g.lineWidth = 7; g.beginPath(); g.moveTo(330, 765); g.lineTo(700, 760); g.stroke();
  g.strokeStyle = '#cbbfa9'; g.lineWidth = 3; g.beginPath(); g.moveTo(332, 772); g.lineTo(702, 767); g.stroke();
  return c;
}
export function radial(col = '0,0,0', a = 0.55) {
  const [c, g] = cv(128, 128), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.55, `rgba(${col},${a * 0.6})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
}

// ---- Wojtek painters (same flat-with-dark-seams style) ----
export function canvasTent(seed = 51) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#8f8a54'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { g.fillStyle = hsl(54 + r() * 10, 26, 44 + r() * 11, .5); g.fillRect(i * 64, 0, 32, 512); }
  g.strokeStyle = 'rgba(58,56,32,.6)'; g.lineWidth = 2.5;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); }
  g.setLineDash([8, 7]); g.strokeStyle = 'rgba(240,230,200,.55)'; g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64 + 7, 0); g.lineTo(i * 64 + 7, 512); g.stroke(); }
  g.setLineDash([]);
  speckle(g, 512, 512, r, 260, ['rgba(56,54,28,.5)', 'rgba(196,190,140,.45)'], [2, 7]);
  for (let i = 0; i < 5; i++) { const x = r() * 440, y = r() * 380; g.fillStyle = hsl(48, 22, 30 + r() * 8, .8); g.fillRect(x, y, 46 + r() * 40, 38 + r() * 34);
    g.setLineDash([6, 5]); g.strokeStyle = 'rgba(235,228,190,.7)'; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, 38 + r() * 40, 30 + r() * 34); g.setLineDash([]); }
  for (let i = 0; i < 16; i++) { const x = r() * 512; g.fillStyle = `rgba(66,64,36,${.10 + r() * .16})`; g.fillRect(x, 0, 5 + r() * 16, 512); }
  g.fillStyle = 'rgba(52,42,24,.55)'; g.fillRect(0, 452, 512, 60);
  return c;
}
export function sand(seed = 52) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#d9bd8f'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { g.fillStyle = hsl(36 + r() * 10, 34, 56 + r() * 13, .5); g.beginPath(); g.ellipse(r() * 512, r() * 512, 24 + r() * 60, 8 + r() * 16, r() * 0.6 - 0.3, 0, 7); g.fill(); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(150,112,58,.28)'; g.lineWidth = 2; g.beginPath(); const y = r() * 512; g.moveTo(0, y); g.bezierCurveTo(150, y - 14 + r() * 28, 350, y - 14 + r() * 28, 512, y); g.stroke(); }
  speckle(g, 512, 512, r, 500, ['rgba(140,104,52,.6)', 'rgba(246,226,170,.7)', 'rgba(110,84,44,.5)'], [1, 3]);
  return c;
}
export function rock(seed = 53) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#8d8578'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 46; i++) {
    const x = r() * 512, y = r() * 512, w = 40 + r() * 110, h = 26 + r() * 70;
    g.fillStyle = hsl(36 + r() * 14, 12 + r() * 10, 44 + r() * 20);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h * 0.2); g.lineTo(x + w * 0.8, y + h); g.lineTo(x + w * 0.15, y + h * 0.9); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,34,26,.8)'; g.lineWidth = 3; g.stroke();
  }
  speckle(g, 512, 512, r, 300, ['rgba(60,52,40,.55)', 'rgba(220,210,190,.5)'], [1, 4]);
  return c;
}
export function shipHull(seed = 54) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#4d5a63'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 6; row++) for (let col = 0; col < 4; col++) {
    g.fillStyle = hsl(205, 12, 32 + r() * 9); g.fillRect(col * 128 + 3, row * 86 + 3, 122, 80);
    g.strokeStyle = 'rgba(18,24,30,.9)'; g.lineWidth = 3; g.strokeRect(col * 128 + 3, row * 86 + 3, 122, 80);
    g.fillStyle = 'rgba(230,238,244,.75)';
    for (const [dx, dy] of [[12, 12], [116, 12], [12, 74], [116, 74]]) { g.beginPath(); g.arc(col * 128 + dx, row * 86 + dy, 3.4, 0, 7); g.fill(); }
  }
  for (let i = 0; i < 26; i++) { const x = r() * 512; g.fillStyle = `rgba(150,84,44,${.18 + r() * .3})`; g.fillRect(x, r() * 300, 3 + r() * 5, 60 + r() * 160); }
  g.fillStyle = '#8a2f2b'; g.fillRect(0, 448, 512, 64);
  g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, 0, 512, 26);
  return c;
}
export function flagPL() {
  const [c, g] = cv(256, 160);
  g.fillStyle = '#f6f2e8'; g.fillRect(0, 0, 256, 80);
  g.fillStyle = '#c22f37'; g.fillRect(0, 80, 256, 80);
  g.fillStyle = 'rgba(60,40,30,.14)'; for (let i = 0; i < 5; i++) g.fillRect(18 + i * 52, 0, 13, 160);
  g.strokeStyle = 'rgba(40,26,20,.65)'; g.lineWidth = 5; g.strokeRect(2, 2, 252, 156);
  return c;
}
export function crateWood(seed = 55) {
  const c = planks(seed), g = c.getContext('2d');
  g.strokeStyle = 'rgba(52,36,18,.95)'; g.lineWidth = 26; g.strokeRect(13, 13, 486, 486);
  g.lineWidth = 18; g.beginPath(); g.moveTo(20, 492); g.lineTo(492, 20); g.stroke();
  // stencilled shell mark + band (no readable text)
  g.fillStyle = 'rgba(58,44,24,.88)';
  g.beginPath(); g.ellipse(256, 286, 34, 66, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(222, 238); g.lineTo(256, 168); g.lineTo(290, 238); g.closePath(); g.fill();
  g.fillRect(150, 392, 212, 20); g.fillRect(186, 430, 140, 14);
  return c;
}

export function cracked(seed = 57) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#c8a878'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.fillStyle = hsl(34 + r() * 10, 30, 48 + r() * 16, .55);
    g.beginPath(); const x = r() * 512, y = r() * 512; g.moveTo(x, y);
    for (let k = 0; k < 6; k++) g.lineTo(x + (r() - .5) * 130, y + (r() - .5) * 100);
    g.closePath(); g.fill(); g.strokeStyle = 'rgba(96,70,40,.75)'; g.lineWidth = 3; g.stroke(); }
  speckle(g, 512, 512, r, 420, ['rgba(120,92,52,.6)', 'rgba(238,216,170,.65)'], [1, 3]);
  return c;
}
export function building(seed = 58, hue = 32) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = hsl(hue, 20, 62); g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let col = 0; col < 6; col++) {
    g.fillStyle = hsl(hue + r() * 8 - 4, 18, 54 + r() * 14);
    g.fillRect(col * 86 + (row % 2) * 42 - 40, row * 32 + 2, 80, 28); }
  for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
    const x = 52 + fx * 122, y = 44 + fy * 122;
    g.fillStyle = '#e8ddc4'; g.fillRect(x - 5, y - 5, 58, 82);
    g.fillStyle = r() < .22 ? '#f2c96e' : '#2e3440'; g.fillRect(x, y, 48, 72);
    g.strokeStyle = '#e8ddc4'; g.lineWidth = 4; g.beginPath();
    g.moveTo(x + 24, y); g.lineTo(x + 24, y + 72); g.moveTo(x, y + 36); g.lineTo(x + 48, y + 36); g.stroke(); }
  speckle(g, 512, 512, r, 160, ['rgba(70,58,44,.4)', 'rgba(240,230,205,.35)'], [2, 6]);
  return c;
}
