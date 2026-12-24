// Shot plan Hujan Uang Cuma di Rumahnya v6 — voice.wav FINAL 65.04 s, 134 kata, 30 fps, 1951 frames.
// NGARANG. VO = jam utama; satu tabel EVENTS (frame VO) dibaca shot/subtitle/popup/SFX.
// Internal actor/cam logic v5 di-warp proporsional ke timeline VO baru (anchor di bawah).
import { M, camFromKeys, idle, blinkAt, q, clamp, lerp, ramp } from './motion.js';

export const FPS = 30, TOTAL = 1951;
export const EVENTS = {
  hookMiliar: 74, kertas: 146, sampaiNol: 215, tengahMalamAturan: 246, gagal: 274, lenyapAturan: 305,
  pengangguran: 406, ibuMenyuruh: 504, beliMotor: 588, motorMahal: 613, pulang: 635, secuil: 724,
  melongo: 760, susahHabis: 827, atap: 896, utangWarung: 959, borongPasar: 981, tumpukanRaksasa: 1020,
  panik: 1111, borongWarung: 1131, kontrakan: 1171, tanahTunai: 1266, malamBagi: 1344,
  tengahMalam: 1419, sisaSekarung: 1460, teng: 1508, semuanyaLenyap: 1536, motorHilang: 1579,
  atapHilang: 1603, warungHilang: 1632, semula: 1653, pagiRapi: 1724, mapLamaran: 1787,
  ibuMembukaMulut: 1839, berangkat: 1915,
};
export const SHOTS = [
  { id: 'hook', a: 0, b: 111, light: 'golden', zone: 'yard' },
  { id: 'paper', a: 112, b: 383, light: 'day', zone: 'yard' },
  { id: 'unemployed', a: 384, b: 562, light: 'golden', zone: 'yard' },
  { id: 'motor', a: 563, b: 642, light: 'day', zone: 'yard' },
  { id: 'pulang', a: 643, b: 755, light: 'day', zone: 'yard' },
  { id: 'melongo', a: 756, b: 876, light: 'day', zone: 'yard' },
  { id: 'atap', a: 877, b: 941, light: 'day', zone: 'yard' },
  { id: 'pasar', a: 942, b: 1019, light: 'day', zone: 'yard' },
  { id: 'raksasa', a: 1020, b: 1099, light: 'day', zone: 'yard' },
  { id: 'warung', a: 1100, b: 1165, light: 'golden', zone: 'yard' },
  { id: 'kontrakan', a: 1166, b: 1226, light: 'golden', zone: 'yard' },
  { id: 'tanah', a: 1227, b: 1298, light: 'golden', zone: 'yard' },
  { id: 'malam', a: 1299, b: 1418, light: 'night', zone: 'yard' },
  { id: 'hilang', a: 1419, b: 1723, light: 'night', zone: 'yard' },
  { id: 'berangkat', a: 1724, b: 1950, light: 'golden', zone: 'yard' },
];
const shotAtOld = (f) => OLD_SHOTS.find((s) => f >= s.a && f <= s.b) || OLD_SHOTS[OLD_SHOTS.length - 1];
// warp frame VO baru -> frame logika v5 (anchor per beat; lompatan di cut shot disengaja)
const ANCH = [[0,0],[111,155],[112,278],[383,541],[384,542],[562,683],[563,684],[642,800],
  [643,838],[755,900],[756,900],[876,924],[877,925],[941,1009],[942,1021],[1019,1135],
  [1020,838],[1099,924],[1100,1136],[1165,1209],[1166,1210],[1226,1259],[1227,1260],[1298,1330],
  [1299,1331],[1418,1465],[1419,1466],[1723,1630],[1724,1631],[1827,1696],[1850,1718],[1914,1776],[1950,1816]];
export const warp = (f) => {
  for (let i = 0; i < ANCH.length - 1; i++) {
    const [a, oa] = ANCH[i], [b, ob] = ANCH[i + 1];
    if (f >= a && f <= b) return b === a ? oa : oa + (ob - oa) * (f - a) / (b - a);
  }
  return ANCH[ANCH.length - 1][1];
};
const OLD_SHOTS = [
  { id: 'hook', a: 0, b: 155, light: 'golden', zone: 'yard' },
  { id: 'rain', a: 156, b: 277, light: 'day', zone: 'yard' },
  { id: 'paper', a: 278, b: 541, light: 'day', zone: 'yard' },
  { id: 'unemployed', a: 542, b: 683, light: 'golden', zone: 'yard' },
  { id: 'motor', a: 684, b: 837, light: 'day', zone: 'yard' },
  { id: 'susah', a: 838, b: 924, light: 'day', zone: 'yard' },
  { id: 'atap', a: 925, b: 1020, light: 'day', zone: 'yard' },
  { id: 'pasar', a: 1021, b: 1135, light: 'day', zone: 'yard' },
  { id: 'warung', a: 1136, b: 1209, light: 'golden', zone: 'yard' },
  { id: 'kontrakan', a: 1210, b: 1259, light: 'golden', zone: 'yard' },
  { id: 'tanah', a: 1260, b: 1330, light: 'golden', zone: 'yard' },
  { id: 'malam', a: 1331, b: 1465, light: 'night', zone: 'yard' },
  { id: 'hilang', a: 1466, b: 1630, light: 'night', zone: 'yard' },
  { id: 'berangkat', a: 1631, b: 1816, light: 'golden', zone: 'yard' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

export const LIGHTS = {
  day: { az: 135, el: 52, sky: '#cfe4ff', ground: '#7d9a5e', hemi: 1.2, sun: '#fff3da', sunI: 2.5, fog: '#cfe2f6', fogNear: 70, fogFar: 700,
    skyTop: '#3a7bd5', skyHor: '#cfe6f7', sat: 1.14, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.18, shadowExt: 24 },
  golden: { az: 20, el: 18, sky: '#c9b4dc', ground: '#7a5c48', hemi: 1.12, sun: '#ffc98f', sunI: 2.7, fog: '#e9c9a2', fogNear: 60, fogFar: 620,
    skyTop: '#5f74b8', skyHor: '#ffd9a8', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.08, gain: '#fff6ea', waterDeep: '#3d6a86', waterShal: '#d9a86e', glint: '#ffe2a8', vig: 0.24, shadowExt: 24 },
  night: { az: 300, el: 38, sky: '#7a8fc0', ground: '#3a4666', hemi: 1.05, sun: '#bcd2ff', sunI: 1.7, fog: '#1d2c52', fogNear: 42, fogFar: 520,
    skyTop: '#16264d', skyHor: '#46629e', sat: 1.04, lift: '#060a18', waterDeep: '#1d3a52', waterShal: '#33506e', glint: '#cfe2ff', vig: 0.3, shadowExt: 24 },
};
const lightForOld = (S, f) => {
  if (S.id === 'hook') {
    const k = ramp(f, 60, 144), a = LIGHTS.golden, b = LIGHTS.day;
    return { ...a, el: lerp(a.el, b.el, k), hemi: lerp(a.hemi, b.hemi, k),
      skyTop: k > 0.5 ? b.skyTop : a.skyTop, skyHor: k > 0.5 ? b.skyHor : a.skyHor, sunSize: a.sunSize * (1 - k) };
  }
  if (S.id === 'hilang' && f >= 1571) {
    const k = ramp(f, 1571, 1630), a = LIGHTS.night, b = LIGHTS.golden;
    return { ...a, hemi: lerp(a.hemi, b.hemi, k), skyTop: k > 0.5 ? b.skyTop : a.skyTop,
      skyHor: k > 0.5 ? b.skyHor : a.skyHor, fog: k > 0.5 ? b.fog : a.fog };
  }
  return { ...LIGHTS[S.light] };
};

const CAMS = {
  hook: [ { f: 0, pos: [-0.1, 1.85, 6.6], look: [0.3, 1.45, -0.5], fov: 43 },
          { f: 55, pos: [0.5, 2.1, 7.4], look: [0.4, 1.7, -1.0], fov: 45 },
          { f: 155, pos: [2.4, 2.8, 10.2], look: [0.2, 1.7, -2.0], fov: 47 } ],
  rain: [ { f: 156, pos: [2.4, 2.8, 10.2], look: [0.2, 1.7, -2.0], fov: 47 },
          { f: 226, pos: [5.6, 2.4, 8.2], look: [5.6, 1.5, -2.2], fov: 46 },
          { f: 277, pos: [6.9, 2.0, 5.4], look: [7.9, 1.35, -2.0], fov: 44 } ],
  paper: [ { f: 278, pos: [-0.2, 1.95, 8.2], look: [-0.1, 1.3, -0.2], fov: 44 },
           { f: 371, pos: [-0.3, 1.8, 7.6], look: [-0.1, 1.3, 0.0], fov: 42 },
           { f: 481, pos: [-0.5, 1.85, 7.8], look: [-0.1, 1.3, 0.0], fov: 43 },
           { f: 541, pos: [-0.7, 1.9, 7.0], look: [-0.05, 1.3, -0.6], fov: 42 } ],
  unemployed: [ { f: 542, pos: [-1.2, 1.8, 6.8], look: [-1.8, 1.35, -2.4], fov: 42 },
                { f: 683, pos: [-3.2, 2.0, 8.2], look: [-2.6, 1.4, -3.0], fov: 44 } ],
  motor: [ { f: 684, pos: [21.9, 2.2, 7.4], look: [24.2, 1.55, -1.7], fov: 44 },
           { f: 771, pos: [26.2, 2.4, 7.8], look: [24.3, 1.45, -1.8], fov: 44 },
           { f: 837, pos: [24.5, 2.0, 6.8], look: [24.1, 1.5, -1.7], fov: 42 } ],
  susah: [ { f: 838, pos: [-0.5, 2.0, 7.8], look: [0.2, 1.35, -0.6], fov: 45 },
           { f: 924, pos: [-2.4, 2.5, 10.2], look: [0.4, 1.6, -1.6], fov: 46 } ],
  atap: [ { f: 925, pos: [-0.3, 3.1, 6.2], look: [-2.1, 3.1, -3.9], fov: 44 },
          { f: 1020, pos: [1.2, 3.5, 7.2], look: [-2.0, 2.9, -3.9], fov: 45 } ],
  pasar: [ { f: 1021, pos: [45.6, 2.2, 6.4], look: [48.2, 1.5, -2.4], fov: 44 },
           { f: 1135, pos: [51.6, 2.6, 8.2], look: [48.6, 1.6, -2.8], fov: 46 } ],
  warung: [ { f: 1136, pos: [43.4, 2.0, 6.0], look: [44.8, 1.5, -2.2], fov: 43 },
            { f: 1209, pos: [46.2, 2.4, 7.6], look: [44.9, 1.7, -2.4], fov: 45 } ],
  kontrakan: [ { f: 1210, pos: [69.2, 2.4, 8.2], look: [72.2, 1.8, -2.8], fov: 45 },
               { f: 1259, pos: [74.8, 2.5, 8.0], look: [72.0, 1.8, -3.0], fov: 46 } ],
  tanah: [ { f: 1260, pos: [93.4, 2.1, 6.8], look: [96.2, 1.5, -1.8], fov: 44 },
           { f: 1330, pos: [98.8, 2.6, 8.6], look: [96.0, 1.6, -2.2], fov: 46 } ],
  malam: [ { f: 1331, pos: [44.8, 2.4, 8.2], look: [48.0, 1.6, -1.5], fov: 46 },
           { f: 1401, pos: [52.0, 2.3, 7.8], look: [49.8, 1.5, -1.2], fov: 45 },
           { f: 1465, pos: [56.0, 2.6, 9.2], look: [52.4, 1.7, -2.0], fov: 46 } ],
  hilang: [ { f: 1466, pos: [3.4, 2.9, 11.6], look: [0.2, 1.7, -1.8], fov: 47, roll: 0 },
            { f: 1546, pos: [1.2, 2.3, 9.4], look: [0.3, 1.5, -1.2], fov: 44, roll: 2 },
            { f: 1570, pos: [1.0, 2.3, 9.2], look: [0.2, 1.6, -1.4], fov: 44, roll: 0 },
            { f: 1571, pos: [43.2, 2.1, 6.4], look: [44.7, 1.7, -2.2], fov: 43, roll: 0 },
            { f: 1600, pos: [43.6, 2.1, 6.2], look: [44.7, 1.7, -2.2], fov: 43, roll: 0 },
            { f: 1601, pos: [-0.6, 2.1, 9.6], look: [-0.4, 1.5, -1.8], fov: 44, roll: 0 },
            { f: 1630, pos: [-1.8, 2.0, 8.8], look: [-0.6, 1.4, -2.0], fov: 44, roll: 0 } ],
  berangkat: [ { f: 1631, pos: [-2.6, 2.0, 8.8], look: [-0.6, 1.35, -1.0], fov: 45 },
               { f: 1696, pos: [0.4, 2.05, 9.4], look: [2.3, 1.3, 0.4], fov: 46 },
               { f: 1746, pos: [1.0, 2.5, 9.8], look: [3.1, 1.25, 0.8], fov: 46 },
               { f: 1780, pos: [3.4, 2.5, 9.8], look: [5.8, 1.2, 1.8], fov: 46 },
               { f: 1816, pos: [5.8, 2.25, 10.2], look: [8.4, 1.25, 3.4], fov: 46 } ],
};
const KICKS = [ { f: 12, a: 0.05 }, { f: 357, a: 0.035 }, { f: 711, a: 0.04 }, { f: 814, a: 0.045 },
  { f: 1139, a: 0.04 }, { f: 1469, a: 0.06 }, { f: 1488, a: 0.05 } ];
const camAtOld = (f) => {
  const S = shotAtOld(f), c = camFromKeys(CAMS[S.id], f, { kicks: KICKS });
  c.shadowAt = c.look;
  const flashAt = [542, 684, 1021, 1331, 1466, 1631].find((t) => f >= t && f < t + 6);
  c.flash = flashAt !== undefined ? (1 - (f - flashAt) / 6) * 0.75 : 0;
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const dofAtOld = (f) => {
  const S = shotAtOld(f), C = camAtOld(f);
  const hero = { hook: [0.4, 1.4, -0.4], rain: [4, 1.4, -2], paper: [1.05, 1.3, 0.4],
    unemployed: [-2.2, 1.4, -2.6], motor: [24.2, 1.3, -1.8], susah: [0.4, 1.4, -0.6],
    atap: [-2.4, 3.2, -4.2], pasar: [48.4, 1.5, -2.2], warung: [44.8, 1.5, -2.2],
    kontrakan: [72.2, 1.6, -2.6], tanah: [96.2, 1.5, -1.8], malam: [49, 1.5, -1.2],
    hilang: [0.6, 1.3, -0.8], berangkat: [2.2, 1.4, 0.2] }[S.id];
  const wide = ['rain', 'susah', 'malam', 'hilang'].includes(S.id);
  const cinf = wide ? 5 : (S.id === 'paper' || S.id === 'motor' ? 13 : 10);
  return { focus: dist(C.pos, hero), cinf, near: 1 };
};

// Family bebek butut: parked all day; ending Asep mounts, ibu opens mouth first, rides off at "berangkat".
export const bebekAt = (f) => {
  if (f < 1914) return { x: 3.95, z: 1.95, heading: 0.12, riding: f >= 1846 ? 1 : 0 };
  const k = Math.pow(ramp(f, 1914, 1950), 1.15);
  return { x: lerp(3.95, 10.6, k), z: lerp(1.95, 4.7, M.smooth(ramp(f, 1920, 1948))),
           heading: lerp(0.12, -0.18, M.smooth(ramp(f, 1914, 1942))), riding: 1 };
};

const worldAtOld = (f) => {
  const S = shotAtOld(f);
  const vanish = S.id === 'hilang' ? M.smooth(ramp(f, 1495, 1558)) : (f > 1630 ? 1 : 0);
  return {
    zone: 'yard', grow: 0.12, ladder: false, rain: false, night: S.light === 'night',
    moneyRain: S.id === 'hook' ? 1 : (S.id === 'rain' ? 0.55 * (1 - ramp(f, 201, 273)) : 0),
    pile: S.id === 'hook' ? 0.35 + 0.65 * M.smooth(ramp(f, 0, 130))
      : (['rain', 'paper', 'susah'].includes(S.id) ? 1
      : (['atap', 'pasar', 'warung', 'kontrakan', 'tanah', 'malam'].includes(S.id) ? 0.92 : 1)),
    paper: !['unemployed', 'berangkat'].includes(S.id),
    sport: f >= 684, roofNew: f >= 966, soldWarung: f >= 1171, soldLand: f >= 1296,
    kontrakan: S.id === 'kontrakan' || f > 1259, vanish, bebek: bebekAt(f),
  };
};

const idl = (f, seed) => { const i = idle(f, seed); return { bob: q(i.bob, 3), tilt: q(i.tilt, 1), headTilt: q(i.headTilt, 1) }; };
const mk = (kind) => (T, f, o, x, y, z, s = 0.85, extra = {}) => {
  const opts = { blink: blinkAt(f, o.seed || 5), ...idl(f, o.seed || 5), ...o };
  if (o.tilt !== undefined) opts.tilt = q((o.tilt || 0) + idl(f, o.seed || 5).tilt * 0.4, 1);
  if (o.step !== undefined) opts.step = q(o.step, 2);
  if (o.wv !== undefined) opts.wv = q(o.wv, 1);
  if (o.sweat !== undefined) opts.sweat = q(o.sweat, 1);
  if (o.mouthOpen !== undefined) opts.mouthOpen = q(o.mouthOpen, 2);
  return { key: kind + JSON.stringify(opts), draw: (p) => T[kind](p, opts), x, y, z, s, ...extra };
};
const asepA = mk('asep'), ibuA = mk('ibu'), wargaA = mk('warga');
const propA = (T, kind, x, y, z, s = 0.8, extra = {}) => ({
  key: 'prop' + kind + JSON.stringify(extra.o || {}), draw: (p) => T[kind](p, extra.o || {}), x, y, z, s, blob: false, ...extra,
});
const stepPhase = (f, f0, period = 18) => ((f - f0) % period) / period;
const talk = (f, a, b) => (f >= a && f <= b) ? 0.35 + 0.45 * Math.abs(Math.sin(f * 0.55)) : 0;

const actorsAtOld = (f, T) => {
  const S = shotAtOld(f), out = [];
  const A = (o, x, y, z, s, e) => out.push(asepA(T, f, o, x, y, z, s, e));
  const I = (o, x, y, z, s, e) => out.push(ibuA(T, f, o, x, y, z, s, e));
  const W = (o, x, y, z, s, e) => out.push(wargaA(T, f, o, x, y, z, s, e));
  const Pr = (kind, x, y, z, s, e) => out.push(propA(T, kind, x, y, z, s, e));
  switch (S.id) {
    case 'hook': {
      const jump = f < 70 ? Math.abs(Math.sin(f * 0.34)) * 0.22 : Math.abs(Math.sin(f * 0.2)) * 0.08;
      A({ expr: 'shock', L: 'up', R: 'up', seed: 5, blush: 1, headTilt: Math.sin(f * 0.14) * 7,
          mouthOpen: 0.75, tilt: Math.sin(f * 0.3) * 4 }, -0.55, jump, 0.9, 0.98);
      I({ expr: 'shock', L: 'cheek', R: 'cheek', seed: 31, mouthOpen: 0.5 }, -3.1, Math.abs(Math.sin(f * 0.26 + 2)) * 0.1, -1.7, 0.86);
      W({ expr: 'shock', L: 'point', R: 'scratch', seed: 41, cap: '#e8a13a', shirt: '#d97a4a' }, 4.9, 0, -0.9, 0.84);
      break;
    }
    case 'rain': {
      A({ expr: 'laugh', L: 'wave', R: 'wave', seed: 5, wv: f * 0.42, blush: 1 },
        lerp(-0.9, 1.8, ramp(f, 156, 241)), Math.abs(Math.sin(f * 0.36)) * 0.16, 0.7, 0.9);
      W({ expr: 'nervous', L: 'scratch', R: 'shrug', seed: 41, cap: '#e8a13a', shirt: '#d97a4a',
          headTilt: -18 + Math.sin(f * 0.09) * 6, sweat: f > 236 ? f * 0.1 : 0 }, 7.6, 0, -2.0, 0.94);
      W({ expr: 'shock', L: 'cheek', R: 'point', seed: 43, hijab: '#2e9e8f', shirt: '#57a83e', mouthOpen: talk(f, 231, 273) },
        8.95, Math.abs(Math.sin(f * 0.3)) * 0.07, -2.9, 0.9);
      break;
    }
    case 'paper': {
      const read = f >= 351;
      A({ expr: f < 351 ? 'nervous' : (f < 441 ? 'shock' : 'stern'), L: 'hold', R: f < 351 ? 'point' : 'scratch',
          seed: 5, headTilt: read ? Math.sin(f * 0.07) * 5 : 8, mouthOpen: talk(f, 357, 533) * 0.7,
          sweat: f >= 441 ? f * 0.1 : 0, tilt: f >= 495 ? Math.sin(f * 0.22) * 3 : 0 },
        -1.05, f >= 495 ? Math.abs(Math.sin(f * 0.3)) * 0.06 : 0, 0.55, 0.98);
      I({ expr: 'nervous', L: 'hold', R: 'cheek', seed: 31, headTilt: Math.sin(f * 0.08) * 4 }, -2.9, 0, -1.5, 0.85);
      Pr('propSack', 2.9, -0.25, 1.15, 0.72, { o: { dollar: 1 } });
      break;
    }
    case 'unemployed': {
      const slump = ramp(f, 576, 651);
      A({ expr: 'dazed', L: 'reachDown', R: 'reachDown', seed: 5, tired: 1,
          tilt: 9 * slump + Math.sin(f * 0.06) * 2, headTilt: 13 * slump }, -1.55, 0, -1.7, 0.88);
      I({ expr: 'stern', L: 'hip', R: 'point', seed: 31, mouthOpen: talk(f, 619, 679),
          tilt: Math.sin(f * 0.28) * 3.5, headTilt: Math.sin(f * 0.2) * 4 }, -3.35, Math.abs(Math.sin(f * 0.28)) * 0.05, -2.5, 0.88);
      W({ expr: 'grin', L: 'wave', R: 'hang', seed: 47, cap: '#4a7ad9', shirt: '#e8a13a', wv: f * 0.3 }, 1.8, 0, -3.6, 0.8);
      break;
    }
    case 'motor': {
      const rev = f >= 711 && f < 811;
      A({ expr: f >= 811 ? 'shock' : 'laugh', L: 'grip', R: 'grip', sit: 1, seed: 5, blush: 1,
          tilt: rev ? 7 + Math.sin(f * 0.9) * 2.5 : 0, mouthOpen: f >= 811 ? 0.8 : 0.3,
          headTilt: f >= 811 ? -10 : Math.sin(f * 0.3) * 5, sweat: f >= 814 ? f * 0.1 : 0 },
        24.32, 0.35 + (rev ? Math.abs(Math.sin(f * 0.9)) * 0.045 : 0), -1.66, 0.92, { blob: false });
      W({ expr: 'laugh', L: 'up', R: 'up', seed: 47, cap: '#4a7ad9', shirt: '#e8a13a' },
        21.9, Math.abs(Math.sin(f * 0.38)) * 0.18, -0.6, 0.85);
      W({ expr: 'grin', L: 'wave', R: 'wave', seed: 49, shirt: '#57a83e', wv: f * 0.45 },
        26.6, Math.abs(Math.cos(f * 0.34)) * 0.16, -0.8, 0.85);
      W({ expr: 'smile', L: 'hold', R: 'hold', seed: 51, shirt: '#b8282b' }, 27.6, 0, -2.8, 0.8);
      Pr('propSack', 22.7, -0.3, 0.75, 0.68, { o: { dollar: 1 } });
      break;
    }
    case 'susah': {
      const pace = Math.sin((f - 838) * 0.055);
      A({ expr: 'nervous', L: 'swing', R: 'scratch', seed: 5, sweat: f * 0.1, tired: 1,
          step: stepPhase(f, 838, 16), wv: f * 0.5, headTilt: Math.sin(f * 0.16) * 8, mouthOpen: talk(f, 838, 911) * 0.6 },
        0.1 + pace * 1.9, Math.abs(Math.sin(f * 0.5)) * 0.09, 1.15, 0.92);
      I({ expr: 'nervous', L: 'shrug', R: 'shrug', seed: 31, headTilt: Math.sin(f * 0.12) * 6 }, -3.2, 0, -1.9, 0.85);
      Pr('propSack', 3.15, -0.25, 1.35, 0.74, { o: { dollar: 1 } });
      Pr('propBill', 1.3, 1.55 + Math.sin(f * 0.2) * 0.18, 0.9, 0.5, { roll: Math.sin(f * 0.23) * 0.5 });
      break;
    }
    case 'atap': {
      const hammering = f >= 941;
      A({ expr: 'stern', L: 'climbA', R: 'hammer', seed: 5, sweat: f * 0.1, wv: f * 0.62,
          step: stepPhase(f, 925, 22), tilt: hammering ? Math.sin(f * 0.62) * 4 : 6, headTilt: 8 },
        -2.45, 3.55 + Math.abs(Math.sin(f * 0.62)) * 0.05, -4.15, 1.0, { ground: 3.55 });
      I({ expr: f >= 976 ? 'laugh' : 'smile', L: 'hold', R: f >= 976 ? 'wave' : 'hold', seed: 31,
          wv: f * 0.4, blush: 1, headTilt: -13, mouthOpen: talk(f, 971, 1016) * 0.6 },
        -1.15, f >= 976 ? Math.abs(Math.sin(f * 0.36)) * 0.1 : 0, -1.65, 0.88);
      W({ expr: 'grin', L: 'point', R: 'hold', seed: 53, cap: '#57a83e', shirt: '#4a7ad9' }, 0.9, 0, -2.7, 0.82);
      Pr('propSack', 0.15, -0.3, -0.9, 0.66, { o: { dollar: 1 } });
      break;
    }
    case 'pasar': {
      const run = ramp(f, 1021, 1111);
      A({ expr: 'laugh', L: 'carry', R: 'carry', seed: 5, sweat: f * 0.08, blush: 1,
          step: stepPhase(f, 1021, 15), wv: f * 0.55, tilt: 6 },
        lerp(45.9, 50.6, M.smooth(run)), Math.abs(Math.sin(f * 0.55)) * 0.1, 0.55, 0.9);
      const cols = [['#c94a7a', '#7a4a9e'], ['#e8a13a', '#2e9e8f'], ['#57a83e', '#b8282b'], ['#4a7ad9', '#e84a4a']];
      cols.forEach(([shirt, hijab], i) => {
        W({ expr: i % 2 ? 'laugh' : 'grin', L: 'wave', R: 'wave', seed: 57 + i * 2, shirt, hijab,
            wv: f * 0.48 + i * 1.7, blush: 1 },
          46.3 + i * 2.15, Math.abs(Math.sin(f * 0.42 + i * 1.9)) * 0.17, -1.35 - (i % 2) * 0.8, 0.85);
      });
      Pr('propSack', 44.9, -0.28, 1.25, 0.72, { o: { dollar: 1 } });
      Pr('propBill', 48.6, 2.15 + Math.sin(f * 0.25) * 0.2, 0.4, 0.52, { roll: Math.sin(f * 0.3) * 0.6 });
      break;
    }
    case 'warung': {
      A({ expr: 'stern', L: 'pump', R: 'pump', seed: 5, sweat: f * 0.12, tired: 1,
          step: stepPhase(f, 1136, 14), wv: f * 0.65, tilt: 9, mouthOpen: talk(f, 1136, 1206) * 0.7 },
        lerp(43.2, 44.5, ramp(f, 1136, 1191)), Math.abs(Math.sin(f * 0.65)) * 0.09, 0.7, 0.92);
      W({ expr: f >= 1171 ? 'laugh' : 'shock', L: f >= 1171 ? 'up' : 'cheek', R: f >= 1171 ? 'up' : 'cheek',
          seed: 67, cap: '#2e9e8f', shirt: '#ffd23e', mouthOpen: f >= 1171 ? 0.5 : 0.8 },
        45.9, f >= 1171 ? Math.abs(Math.sin(f * 0.4)) * 0.16 : 0, -1.5, 0.88);
      W({ expr: 'grin', L: 'wave', R: 'hang', seed: 69, hijab: '#c94a7a', shirt: '#f27bb5', wv: f * 0.4 },
        42.9, Math.abs(Math.cos(f * 0.36)) * 0.12, -2.3, 0.82);
      Pr('propSack', 44.35, 0.75 + Math.abs(Math.sin(f * 0.33)) * 0.55, -0.35, 0.66, { o: { dollar: 1 }, roll: Math.sin(f * 0.33) * 0.4 });
      Pr('propSack', 43.5, -0.3, 1.45, 0.7, { o: { dollar: 1 } });
      break;
    }
    case 'kontrakan': {
      A({ expr: 'grin', L: 'hold', R: 'point', seed: 5, sweat: f * 0.08, blush: 1,
          tilt: Math.sin(f * 0.3) * 3, mouthOpen: talk(f, 1210, 1256) * 0.6 },
        70.7, Math.abs(Math.sin(f * 0.34)) * 0.07, 0.35, 0.9);
      W({ expr: 'laugh', L: 'wave', R: 'hold', seed: 71, cap: '#b8282b', shirt: '#2e5aa8', wv: f * 0.44 },
        73.6, Math.abs(Math.sin(f * 0.4)) * 0.15, -0.9, 0.88);
      W({ expr: 'grin', L: 'up', R: 'up', seed: 73, hijab: '#e8a13a', shirt: '#57a83e' },
        75.3, Math.abs(Math.cos(f * 0.38)) * 0.14, -2.2, 0.82);
      Pr('propKey', 72.25, 0.55 + Math.sin(f * 0.28) * 0.12, 0.55, 0.72, { roll: Math.sin(f * 0.28) * 0.25 });
      Pr('propSack', 71.7, -0.3, 1.35, 0.7, { o: { dollar: 1 } });
      break;
    }
    case 'tanah': {
      const accept = f >= 1296;
      A({ expr: accept ? 'laugh' : 'stern', L: 'push', R: 'push', seed: 5, sweat: f * 0.1,
          step: stepPhase(f, 1260, 16), wv: f * 0.55, tilt: 8, mouthOpen: talk(f, 1260, 1316) * 0.7 },
        lerp(93.9, 95.1, ramp(f, 1260, 1301)), Math.abs(Math.sin(f * 0.55)) * 0.08, 0.85, 0.92);
      W({ expr: accept ? 'grin' : 'nervous', L: accept ? 'wave' : 'cross', R: accept ? 'wave' : 'cross',
          seed: 41, cap: '#e8a13a', shirt: '#d97a4a', wv: f * 0.42,
          headTilt: accept ? Math.sin(f * 0.3) * 5 : Math.sin(f * 0.42) * 13 },
        97.9, accept ? Math.abs(Math.sin(f * 0.4)) * 0.15 : 0, -0.7, 0.88);
      Pr('propSack', 96.35, -0.22, 1.15, 0.78, { o: { dollar: 1 } });
      Pr('propSack', 95.55, -0.3, 1.7, 0.68, { o: { col: '#b8a078' } });
      Pr('propBill', 96.4, 2.0 + Math.sin(f * 0.24) * 0.18, 0.2, 0.5, { roll: Math.sin(f * 0.27) * 0.55 });
      break;
    }
    case 'malam': {
      const runK = ramp(f, 1331, 1465);
      A({ expr: 'nervous', L: 'swing', R: 'swing', seed: 5, sweat: f * 0.12, tired: 1,
          step: stepPhase(f, 1331, 13), wv: f * 0.72, tilt: 10, mouthOpen: talk(f, 1331, 1456) * 0.65 },
        lerp(45.2, 54.8, M.smooth(runK)), Math.abs(Math.sin(f * 0.72)) * 0.13, 1.25, 1.04);
      const wargaCols = [['#e8a13a', '#4a7ad9', null], ['#57a83e', null, '#c94a7a'], ['#c94a7a', null, '#2e9e8f'],
        ['#4a7ad9', '#b8282b', null], ['#f27bb5', null, '#7a4a9e']];
      wargaCols.forEach(([shirt, cap, hijab], i) => {
        const chase = clamp(runK * 1.25 - i * 0.07);
        W({ expr: i % 2 ? 'laugh' : 'grin', L: 'wave', R: 'wave', seed: 79 + i * 2, shirt,
            ...(cap ? { cap } : {}), ...(hijab ? { hijab } : {}), wv: f * 0.55 + i * 1.6, blush: 1 },
          lerp(43.6 + i * 1.15, 52.6 + i * 1.05, M.smooth(chase)),
          Math.abs(Math.sin(f * 0.52 + i * 2.1)) * 0.19, -0.5 - (i % 3) * 0.85, 0.85);
      });
      Pr('propSack', lerp(45.9, 55.5, M.smooth(runK)), 0.15, 1.95, 0.62, { o: { dollar: 1 }, roll: Math.sin(f * 0.72) * 0.3 });
      Pr('propBill', lerp(46.5, 55.8, M.smooth(runK)), 2.3 + Math.sin(f * 0.3) * 0.22, 0.7, 0.54, { roll: Math.sin(f * 0.34) * 0.7 });
      break;
    }
    case 'hilang': {
      const gone = f >= 1516;
      A({ expr: gone ? 'dazed' : 'shock', L: gone ? 'reachDown' : 'up', R: gone ? 'reachDown' : 'up',
          seed: 5, tired: 1, sweat: gone ? 0 : f * 0.1, mouthOpen: gone ? 0 : 0.85,
          tilt: gone ? 11 + Math.sin(f * 0.07) * 2.5 : Math.sin(f * 0.4) * 4,
          headTilt: gone ? 14 : Math.sin(f * 0.25) * 7 },
        -0.75, gone ? 0 : Math.abs(Math.sin(f * 0.42)) * 0.12, 0.85, 0.92);
      I({ expr: gone ? 'nervous' : 'shock', L: 'cheek', R: 'cheek', seed: 31,
          headTilt: Math.sin(f * 0.1) * 5, mouthOpen: gone ? 0.2 : 0.6 }, -3.15, 0, -1.7, 0.87);
      break;
    }
    case 'berangkat': {
      // Asep hurries to the family bebek butut, mounts, rides off to the road.
      const bk = bebekAt(f);
      const seatX = bk.x - Math.cos(bk.heading) * 0.30, seatZ = bk.z + Math.sin(bk.heading) * 0.30;
      const baskX = bk.x + Math.cos(bk.heading) * 0.80, baskZ = bk.z - Math.sin(bk.heading) * 0.80;
      if (f < 1696) {
        const wk = M.smooth(ramp(f, 1631, 1696));
        A({ expr: 'smile', L: 'swing', R: 'hold', seed: 5, neat: 1, shirt: '#ffffff', pants: '#2b3a4a',
            step: stepPhase(f, 1631, 14), wv: f * 0.55, blush: 1, tilt: 5, headTilt: Math.sin(f * 0.1) * 3 },
          lerp(-1.7, 3.85, wk), Math.abs(Math.sin(f * 0.55)) * 0.09, lerp(0.75, 1.30, wk), 0.92);
      } else {
        const mk2 = ramp(f, 1696, 1706); // mount blend onto the seat
        A({ expr: 'smile', L: 'gripBebek', R: 'gripBebek', sit: 2, seed: 5, neat: 1, shirt: '#ffffff', pants: '#2b3a4a',
            blush: 1, tilt: 6, headTilt: Math.sin(f * 0.12) * 3,
            mouthOpen: f >= 1776 ? 0.35 : 0 },
          lerp(3.85, seatX, mk2), lerp(0, 0.40, mk2) + (bk.riding ? Math.abs(Math.sin(f * 0.9)) * 0.025 : 0),
          lerp(1.30, seatZ, mk2), 0.92, { blob: false });
      }
      const ibuTalk = f >= 1718 && f < 1776;
      I({ expr: ibuTalk ? 'stern' : (f >= 1776 ? 'shock' : 'smile'), L: 'hip',
          R: ibuTalk ? 'point' : 'wave', seed: 31, wv: f * 0.38,
          mouthOpen: ibuTalk ? talk(f, 1718, 1773) : (f >= 1776 ? 0.55 : 0),
          tilt: ibuTalk ? Math.sin(f * 0.3) * 3 : 0, headTilt: f >= 1776 ? Math.sin(f * 0.14) * 6 : 0 },
        lerp(-2.55, 1.75, M.smooth(ramp(f, 1656, 1726))), 0,
        lerp(-1.85, 0.95, M.smooth(ramp(f, 1656, 1726))), 0.98); // ibu stops at gate, reaction stays in frame
      break;
    }
  }
  return out;
};

const fxAtOld = (f, T) => {
  const S = shotAtOld(f), out = [];
  const fx = (key, draw, x, y, z, s = 0.8, alpha = 1) =>
    out.push({ key, draw, x, y, z, s, alpha, blob: false, shadow: false, order: 3 });
  if (S.id === 'hook') fx('spark' + q(f / 3, 0), (p) => T.fxSparkle(p, f / 40), 0.9, 2.2, 0.9, 0.85);
  if (S.id === 'paper' && f >= 351) fx('spark' + q(f / 3, 0), (p) => T.fxSparkle(p, f / 38), 1.1, 2.1, 0.9, 0.7);
  if (S.id === 'motor') {
    fx('dust' + q(f / 4, 0), (p) => T.fxDust(p, (f / 30) % 1, '#d8cbb2'), 23.1, 0.15, -1.0, 0.62, 0.4);
    if (f >= 711 && f < 811 && f % 24 < 5) fx('spark' + q(f / 2, 0), (p) => T.fxSparkle(p, f / 26), 25.6, 1.5, -0.8, 0.6);
  }
  if (S.id === 'atap' && f % 30 < 6) fx('spark' + q(f / 2, 0), (p) => T.fxSparkle(p, f / 24), -2.0, 4.6, -3.9, 0.55);
  if (['pasar', 'warung', 'kontrakan', 'tanah'].includes(S.id))
    fx('spark' + q(f / 3, 0), (p) => T.fxSparkle(p, f / 36), { pasar: 48.6, warung: 44.9, kontrakan: 72.3, tanah: 96.4 }[S.id], 2.5, 0.3, 0.75);
  if (S.id === 'malam') fx('dust' + q(f / 4, 0), (p) => T.fxDust(p, (f / 28) % 1, '#cfd8ea'),
    lerp(46, 55, ramp(f, 1331, 1465)), 0.12, 1.2, 0.6, 0.35);
  if (S.id === 'hilang' && f >= 1485 && f < 1571)
    fx('spark' + q(f / 2, 0), (p) => T.fxSparkle(p, f / 22), 0.9, 1.9, 0.5, 0.95);
  if (S.id === 'berangkat') {
    const bx = -8 + ((f * 0.05) % 18);
    fx('bird' + q(f / 2, 0), (p) => T.fxBird(p, f / 30), bx, 6.2 + Math.sin(f * 0.06) * 0.4, -9, 0.55);
    if (f >= 1776) fx('spark' + q(f / 3, 0), (p) => T.fxSparkle(p, f / 40), 3.4, 2.0, 1.0, 0.65);
  }
  return out;
};

// ---------- v6 wrappers: timeline VO baru di atas logika v5 ----------
export const camAt = (f) => {
  if (shotAt(f).id === 'berangkat') {
    const c = camFromKeys([
      { f:1724, pos:[-2.6,2.0,8.8], look:[-0.6,1.35,-1.0], fov:45 },
      { f:1827, pos:[0.0,2.05,9.8], look:[2.2,1.3,0.6], fov:46 },
      { f:1865, pos:[1.0,2.2,10.4], look:[3.3,1.25,0.9], fov:46 },
      { f:1914, pos:[1.3,2.2,10.4], look:[3.6,1.25,1.1], fov:46 },
      { f:1950, pos:[5.8,2.25,10.2], look:[8.4,1.25,3.4], fov:46 },
    ], f, { kicks: [] });
    c.shadowAt = c.look; c.flash = f < 1730 ? (1-(f-1724)/6)*0.75 : 0; return c;
  }
  if (shotAt(f).id === 'hilang') {
    const keys = f < 1613 ? [
      { f:1419, pos:[2.6,3.0,12.8], look:[0.9,1.6,-1.4], fov:47 },
      { f:1508, pos:[1.8,2.6,11.8], look:[0.8,1.5,-1.2], fov:45 },
      { f:1612, pos:[1.4,2.5,11.2], look:[0.7,1.5,-1.2], fov:44 },
    ] : f < 1668 ? [
      { f:1613, pos:[43.2,2.1,6.4], look:[44.7,1.7,-2.2], fov:43 },
      { f:1667, pos:[43.6,2.1,6.2], look:[44.7,1.7,-2.2], fov:43 },
    ] : [
      { f:1668, pos:[-0.4,2.2,11.0], look:[0.4,1.5,-1.6], fov:45 },
      { f:1723, pos:[-1.4,2.1,10.2], look:[0.2,1.45,-1.8], fov:44 },
    ];
    const c = camFromKeys(keys, f, { kicks: f===1508 ? [{f:1508,a:0.06}] : [] });
    c.shadowAt = c.look; c.flash = 0; return c;
  }
  return camAtOld(warp(f));
};
export const dofAt = (f) => dofAtOld(warp(f));
export const lightFor = (S, f) => lightForOld(shotAtOld(warp(f)), warp(f));
export const worldAt = (f) => {
  const fo = warp(f), S = shotAt(f), w = worldAtOld(fo);
  const vanish = f < EVENTS.teng ? 0 : M.smooth(ramp(f, EVENTS.teng, 1565));
  return { ...w, night: S.light === 'night',
    moneyRain: S.id === 'hook' ? 1 : 0,
    pile: S.id === 'hook' ? 0.35 + 0.65 * M.smooth(ramp(f, 0, 100))
      : S.id === 'malam' ? 0.55 : S.id === 'hilang' ? 0.22
      : ['atap','pasar','raksasa','warung','kontrakan','tanah'].includes(S.id) ? 0.92 : 1,
    paper: f >= 104 && !['unemployed','berangkat'].includes(S.id),
    sport: f >= EVENTS.beliMotor, vanish, bebek: bebekAt(f) };
};
export const actorsAt = (f, T) => {
  const S = shotAt(f);
  if (S.id === 'berangkat') {
    const out = [];
    const A = (o,x,y,z,s,e) => out.push(asepA(T,f,o,x,y,z,s,e));
    const I = (o,x,y,z,s,e) => out.push(ibuA(T,f,o,x,y,z,s,e));
    const Pr = (kind,x,y,z,s,e) => out.push(propA(T,kind,x,y,z,s,e));
    const bk = bebekAt(f);
    const seatX = bk.x - Math.cos(bk.heading)*0.30, seatZ = bk.z + Math.sin(bk.heading)*0.30;
    const baskX = bk.x + Math.cos(bk.heading)*0.80, baskZ = bk.z - Math.sin(bk.heading)*0.80;
    if (f < 1827) { // pagi rapi, menenteng map cokelat yang sama dari adegan pengangguran
      const wk = M.smooth(ramp(f, 1724, 1827));
      A({ expr:'smile', L:'swing', R:'hold', seed:5, neat:1, shirt:'#ffffff', pants:'#2b3a4a',
          step: stepPhase(f,1724,14), wv:f*0.55, blush:1, tilt:5, headTilt:Math.sin(f*0.1)*3 },
        lerp(-1.7,3.25,wk), Math.abs(Math.sin(f*0.55))*0.09, lerp(0.75,1.30,wk), 0.92);
    } else { // naik bebek, map masuk keranjang depan; ibu membuka mulut dulu, baru berangkat di kata "berangkat"
      const mk2 = ramp(f, 1827, 1846);
      A({ expr:'smile', L:'gripBebek', R:'gripBebek', sit:2, seed:5, neat:1, shirt:'#ffffff', pants:'#2b3a4a',
          blush:1, tilt:6, headTilt:Math.sin(f*0.12)*3, mouthOpen: f>=1915 ? 0.35 : 0 },
        lerp(3.25,seatX,mk2), lerp(0,0.40,mk2)+(bk.riding?Math.abs(Math.sin(f*0.9))*0.025:0),
        lerp(1.30,seatZ,mk2), 0.92, { blob:false });
    }
    const ibuTalk = f >= EVENTS.ibuMembukaMulut && f < 1892;
    I({ expr: ibuTalk ? 'stern' : (f >= 1892 ? 'shock' : 'smile'), L:'hip',
        R: ibuTalk ? 'point' : 'wave', seed:31, wv:f*0.38,
        mouthOpen: ibuTalk ? talk(f, EVENTS.ibuMembukaMulut, 1890) : (f >= 1892 ? 0.6 : 0),
        tilt: ibuTalk ? Math.sin(f*0.3)*3 : 0, headTilt: f >= 1892 ? Math.sin(f*0.14)*6 : 0 },
      lerp(-2.55,1.75,M.smooth(ramp(f,1760,1845))), 0,
      lerp(-1.85,0.95,M.smooth(ramp(f,1760,1845))), 0.98);
    return out;
  }
  const out = actorsAtOld(warp(f), T);
  // tanam map: 3D map lamaran (dyn.mapFolder di main.js) bersandar di bangku teras,
  // Asep mengabaikannya; map yang sama ditenteng + masuk keranjang bebek di ending.
  if (S.id === 'melongo' && f < 832 && out[0]) { // melongo terbaca: kaget tangan di pipi menghadap gunungan
    const o0 = out[0];
    out[0] = asepA(T, f, { expr:'shock', L:'cheek', R:'cheek', seed:5, mouthOpen:0.85,
      sweat:f*0.1, headTilt:-8, blush:1 }, o0.x, o0.y, o0.z, 1.0);
  }
  if (S.id === 'hilang' && f < 1570) { // sisa sekarung hero sebelum Teng, menyusut lenyap sesudahnya
    const v = 1 - M.smooth(ramp(f, EVENTS.teng, 1565));
    if (v > 0.05) out.push(propA(T, 'propSack', 0.95, -0.18, 1.85, 1.18 * Math.max(0.05, v), { o:{ dollar:1 } }));
  }
  return out;
};
export const fxAt = (f, T) => {
  const out = fxAtOld(warp(f), T), S = shotAt(f);
  if (S.id === 'unemployed' && f % 45 < 8) // debu di sekitar map yang tergeletak
    out.push({ key:'mapdust'+q(f/3,0), draw:(p)=>T.fxDust(p,(f/30)%1,'#cbb894'), x:-2.3, y:0.45, z:-1.55, s:0.4, alpha:0.35, blob:false, shadow:false, order:3 });
  if (f >= EVENTS.teng && f < 1570)
    out.push({ key:'tengspark'+q(f/2,0), draw:(p)=>T.fxSparkle(p,f/22), x:1.2, y:1.9, z:0.8, s:1.0, alpha:1, blob:false, shadow:false, order:3 });
  return out;
};
