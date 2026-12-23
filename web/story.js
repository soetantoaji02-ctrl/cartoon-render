// Shot plan Pohon Mangga Langit — voice-final.wav 99.74 s, 30 fps, 2992 frames.
// Prikitiw clips (original audio) at ~54.7 / 61.5 / 66.6 / 97.6 s.
import { M, camFromKeys, idle, blinkAt, q, clamp, lerp, ramp } from './motion.js';

export const FPS = 30, TOTAL = 2992;
export const SHOTS = [
  { id: 'hook', a: 0, b: 180, light: 'day', zone: 'cloud' },
  { id: 'yardtree', a: 181, b: 464, light: 'golden', zone: 'yard' },
  { id: 'think', a: 465, b: 807, light: 'day', zone: 'yard' },
  { id: 'climb', a: 808, b: 1167, light: 'day', zone: 'yard' },
  { id: 'arrive', a: 1168, b: 1469, light: 'day', zone: 'cloud' },
  { id: 'ask1', a: 1470, b: 1744, light: 'day', zone: 'cloud' },
  { id: 'ask2', a: 1745, b: 1936, light: 'day', zone: 'cloud' },
  { id: 'ask3', a: 1937, b: 2230, light: 'day', zone: 'cloud' },
  { id: 'night', a: 2231, b: 2560, light: 'night', zone: 'cloud' },
  { id: 'twist', a: 2561, b: 2712, light: 'night', zone: 'cloud' },
  { id: 'down', a: 2713, b: 2991, light: 'golden', zone: 'yard' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const ZONE_X = { yard: 0, cloud: 140 };

export const LIGHTS = {
  day: { az: 135, el: 52, sky: '#cfe4ff', ground: '#7d9a5e', hemi: 1.2, sun: '#fff3da', sunI: 2.5, fog: '#cfe2f6', fogNear: 70, fogFar: 700,
    skyTop: '#3a7bd5', skyHor: '#cfe6f7', sat: 1.12, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.18, shadowExt: 22 },
  golden: { az: 20, el: 18, sky: '#c9b4dc', ground: '#7a5c48', hemi: 1.1, sun: '#ffc98f', sunI: 2.7, fog: '#e9c9a2', fogNear: 60, fogFar: 620,
    skyTop: '#5f74b8', skyHor: '#ffd9a8', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.05, gain: '#fff6ea', waterDeep: '#3d6a86', waterShal: '#d9a86e', glint: '#ffe2a8', vig: 0.24, shadowExt: 22 },
  night: { az: 300, el: 38, sky: '#7a8fc0', ground: '#3a4666', hemi: 1.12, sun: '#bcd2ff', sunI: 1.8, fog: '#1d2c52', fogNear: 45, fogFar: 520,
    skyTop: '#16264d', skyHor: '#46629e', sat: 1.02, lift: '#060a18', waterDeep: '#1d3a52', waterShal: '#33506e', glint: '#cfe2ff', vig: 0.3, shadowExt: 22 },
};
export const lightFor = (S, f) => {
  if (S.id === 'yardtree' && f > 300) { // dawn breaking as tree grows
    const k = ramp(f, 300, 464), a = LIGHTS.golden, b = LIGHTS.day;
    return { ...a, el: lerp(a.el, b.el, k), hemi: lerp(a.hemi, b.hemi, k), fog: k > 0.5 ? b.fog : a.fog,
      skyTop: k > 0.5 ? b.skyTop : a.skyTop, skyHor: k > 0.5 ? b.skyHor : a.skyHor, sunSize: a.sunSize * (1 - k) };
  }
  return { ...LIGHTS[S.light] };
};

const CAMS = {
  hook: [ { f: 0, pos: [0.25, 1.9, 5.2], look: [0, 1.15, 0.6], fov: 37 },
          { f: 80, pos: [0.7, 2.1, 6.4], look: [0, 1.1, 0.2], fov: 39 },
          { f: 180, pos: [1.8, 2.7, 9.6], look: [0, 1.2, -1.2], fov: 43 } ],
  yardtree: [ { f: 181, pos: [-1.2, 1.7, 7.6], look: [0.4, 1.5, -3.4], fov: 42 },
              { f: 320, pos: [0.6, 2.6, 10.5], look: [1.2, 3.2, -3.6], fov: 45 },
              { f: 464, pos: [2.6, 4.6, 13.5], look: [1.6, 5.4, -3.8], fov: 47 } ],
  think: [ { f: 465, pos: [0.2, 1.6, 6.4], look: [0.7, 1.5, -1.6], fov: 41 },
           { f: 640, pos: [-1.4, 2.0, 7.8], look: [0.9, 2.2, -2.2], fov: 43 },
           { f: 807, pos: [0.4, 1.75, 6.8], look: [0.9, 1.9, -2.0], fov: 42 } ],
  climb: [ { f: 808, pos: [0.3, 1.7, 6.6], look: [1.1, 1.8, -2.2], fov: 41 },
           { f: 980, pos: [0.2, 4.4, 8.6], look: [1.9, 4.6, -3.0], fov: 44 },
           { f: 1167, pos: [0.6, 10.5, 9.5], look: [2.1, 11.6, -3.2], fov: 45 } ],
  arrive: [ { f: 1168, pos: [0.3, 2.0, 6.2], look: [0, 1.2, 0.4], fov: 39 },
            { f: 1330, pos: [1.6, 2.6, 9.6], look: [0, 1.4, -2.4], fov: 44 },
            { f: 1469, pos: [2.4, 3.0, 11.5], look: [0, 1.5, -3.2], fov: 45 } ],
  ask1: [ { f: 1470, pos: [0.2, 2.0, 7.4], look: [0, 1.2, 0], fov: 40 },
          { f: 1744, pos: [-0.8, 2.1, 7.8], look: [-0.1, 1.2, -0.3], fov: 41 } ],
  ask2: [ { f: 1745, pos: [-0.8, 2.1, 7.8], look: [-0.1, 1.2, -0.3], fov: 41 },
          { f: 1936, pos: [0.9, 2.0, 7.5], look: [0.1, 1.2, -0.2], fov: 40 } ],
  ask3: [ { f: 1937, pos: [0.9, 2.0, 7.5], look: [0.1, 1.2, -0.2], fov: 40 },
          { f: 2100, pos: [0.2, 1.9, 6.6], look: [0.5, 1.1, -0.4], fov: 38 },
          { f: 2230, pos: [1.4, 2.2, 8.2], look: [0.2, 1.2, -1.4], fov: 42 } ],
  night: [ { f: 2231, pos: [2.2, 2.6, 10.5], look: [0, 1.5, -3.0], fov: 45 },
           { f: 2400, pos: [-2.6, 2.3, 9.2], look: [-0.6, 1.6, -3.2], fov: 44 },
           { f: 2560, pos: [1.8, 2.4, 9.8], look: [0.8, 1.7, -3.4], fov: 44 } ],
  twist: [ { f: 2561, pos: [0.4, 2.1, 7.8], look: [0, 1.15, -0.6], fov: 40, roll: 0 },
           { f: 2712, pos: [0.15, 1.95, 6.4], look: [0, 1.2, -0.6], fov: 37, roll: 3 } ],
  down: [ { f: 2713, pos: [0.4, 3.4, 9.0], look: [1.2, 2.6, -2.6], fov: 44 },
          { f: 2850, pos: [-0.6, 1.9, 7.4], look: [0.6, 1.5, -1.8], fov: 42 },
          { f: 2991, pos: [-0.6, 2.1, 11.5], look: [1.1, 4.8, -3.4], fov: 44 } ],
};
const KICKS = [ { f: 330, a: 0.04 }, { f: 735, a: 0.03 }, { f: 1640, a: 0.035 }, { f: 1850, a: 0.035 },
  { f: 2000, a: 0.04 }, { f: 2237, a: 0.045 }, { f: 2567, a: 0.04 }, { f: 2935, a: 0.035 } ];
export const camAt = (f) => {
  const S = shotAt(f), c = camFromKeys(CAMS[S.id], f, { kicks: KICKS });
  const X = ZONE_X[S.zone];
  c.pos = [c.pos[0] + X, c.pos[1], c.pos[2]];
  c.look = [c.look[0] + X, c.look[1], c.look[2]];
  c.shadowAt = c.look;
  const flashAt = [181, 1168, 2231, 2713].find((t) => f >= t && f < t + 6);
  c.flash = flashAt !== undefined ? (1 - (f - flashAt) / 6) * 0.8 : 0;
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f), X = ZONE_X[S.zone];
  const hero = { hook: [0, 1.2, 0.6], yardtree: [1, 2.4, -3], think: [0.8, 1.4, -1.6], climb: [1.6, 4, -2.6],
    arrive: [0, 1.3, -0.6], ask1: [0, 1.2, 0], ask2: [0, 1.2, 0], ask3: [0.3, 1.15, -0.3],
    night: [0, 1.6, -3], twist: [0, 1.2, -0.6], down: [0.8, 1.6, -2] }[S.id];
  const wide = ['yardtree', 'night', 'arrive'].includes(S.id);
  const cinf = wide ? 5 : (S.id === 'hook' || S.id === 'twist' ? 13 : 10);
  return { focus: dist(C.pos, [hero[0] + X, hero[1], hero[2]]), cinf, near: 1 };
};
export const worldAt = (f) => {
  const S = shotAt(f);
  const grow = S.id === 'yardtree' ? 0.25 + 0.75 * M.smooth(ramp(f, 280, 450)) : (f < 181 ? 1 : 1);
  return {
    zone: S.zone, grow: f < 181 ? 1 : grow,
    ladder: ['think', 'climb'].includes(S.id),
    rain: S.id === 'down' && f >= 2810,
    night: S.light === 'night',
    pushX: S.id === 'night' ? 5.5 * M.smooth(ramp(f, 2310, 2520)) : (f > 2560 ? 5.5 : 0),
    patch: S.id === 'night' ? M.smooth(ramp(f, 2360, 2540)) : (f > 2560 ? 1 : 0),
  };
};

// ---- actor helpers ----
const idl = (f, seed) => { const i = idle(f, seed); return { bob: q(i.bob, 3), tilt: q(i.tilt, 1), headTilt: q(i.headTilt, 1) }; };
const mk = (kind) => (T, f, o, x, y, z, s = 0.82, extra = {}) => {
  const opts = { blink: blinkAt(f, o.seed || 5), ...idl(f, o.seed || 5), ...o };
  if (o.tilt !== undefined) opts.tilt = q((o.tilt || 0) + idl(f, o.seed || 5).tilt * 0.4, 1);
  if (o.step !== undefined) opts.step = q(o.step, 2);
  if (o.wv !== undefined) opts.wv = q(o.wv, 1);
  if (o.scarfWave !== undefined) opts.scarfWave = q(o.scarfWave, 1);
  if (o.mouthOpen !== undefined) opts.mouthOpen = q(o.mouthOpen, 2);
  return { key: kind + JSON.stringify(opts), draw: (p) => T[kind](p, opts), x, y, z, s, ...extra };
};
const climberA = mk('climber'), villagerA = mk('villager');
const propA = (T, kind, x, y, z, s = 0.8, extra = {}) => ({
  key: 'prop' + kind + JSON.stringify(extra.o || {}), draw: (p) => T[kind](p, extra.o || {}), x, y, z, s, blob: false, ...extra,
});
const stepPhase = (f, f0, period = 20) => ((f - f0) % period) / period;
// prikitiw clip windows (frames): mouth/gesture lands 2 frames before clip start
const CLIPS = [[1639, 1704], [1843, 1908], [1996, 2061], [2927, 2991]];
const inClip = (f) => CLIPS.some(([a, b]) => f >= a - 2 && f <= b);
const mouthPulse = (f) => inClip(f) ? 0.55 + 0.45 * Math.sin(f * 0.9) : 0;
const talkPulse = (f, a, b) => (f >= a && f <= b) ? 0.4 + 0.4 * Math.abs(Math.sin(f * 0.55)) : 0;

export const actorsAt = (f, T) => {
  const S = shotAt(f), X = ZONE_X[S.zone], out = [];
  const C = (o, x, y, z, s, e) => out.push(climberA(T, f, o, x + X, y, z, s, e));
  const V = (o, x, y, z, s, e) => out.push(villagerA(T, f, { scarfWave: f * 0.14 + (o.seed || 5), ...o }, x + X, y, z, s, e));
  const Pr = (kind, x, y, z, s, e) => out.push(propA(T, kind, x + X, y, z, s, e));
  switch (S.id) {
    case 'hook': { // head through cloud ring, villagers peek behind
      const rise = 0.55 + 0.45 * M.back(ramp(f, 0, 55));
      C({ expr: 'shock', L: 'up', R: 'up', seed: 5, headTilt: Math.sin(f * 0.08) * 4 },
        0, -1.45 + 1.55 * rise, 1.3, 0.88, { ground: 0.1 });
      V({ expr: 'grin', L: 'wave', R: 'hang', seed: 11, wv: f * 0.3 }, -1.75, 0, -0.7, 0.82);
      V({ expr: 'smile', L: 'hang', R: 'cheek', seed: 13, shirt: '#d97a4a' }, 1.8, 0, -0.85, 0.82);
      V({ expr: 'laugh', L: 'up', R: 'up', seed: 17, shirt: '#4aa87a' }, -0.75, Math.abs(Math.sin(f * 0.3)) * 0.15, -2.5, 0.8);
      V({ expr: 'grin', L: 'hip', R: 'wave', seed: 19, wv: f * 0.34 + 2, shirt: '#4a7ad9' }, 0.95, 0, -2.7, 0.78);
      break;
    }
    case 'yardtree': {
      const watch = ramp(f, 300, 380);
      C({ expr: f < 300 ? 'smile' : 'shock', L: 'hang', R: f < 300 ? 'hang' : 'point', seed: 5,
          headTilt: -14 * watch, mouthOpen: talkPulse(f, 320, 360) * 0.6 }, -0.7, 0, 0.6, 0.84);
      break;
    }
    case 'think': {
      if (f < 605) { // staring up, thinking beat
        const pace = Math.sin((f - 465) * 0.022);
        C({ expr: 'nervous', L: 'swing', R: 'scratch', seed: 5, headTilt: -16 + Math.sin(f * 0.05) * 3,
            step: stepPhase(f, 465, 26), wv: f * 0.24,
            tilt: Math.sin(f * 0.04) * 2 }, -0.35 + pace * 0.55, Math.abs(Math.sin(f * 0.24)) * 0.05, -0.4, 0.9);
      } else if (f < 718) { // ladder only a third
        const up = M.smooth(ramp(f, 620, 675));
        C({ expr: 'nervous', L: 'climbA', R: 'climbA', seed: 5, headTilt: -18, wv: f * 0.3, step: stepPhase(f, 620, 22) },
          0.95, 1.55 * up, -1.35, 0.84, { ground: 1.55 * up });
      } else { // shake tree, only leaves fall
        const shake = f >= 722 && f < 790 ? Math.sin(f * 0.85) * 5 : 0;
        C({ expr: f < 790 ? 'stern' : 'dazed', L: 'push', R: 'push', seed: 5,
            tilt: shake, headTilt: -10 }, 0.75, 0, -1.15, 0.84);
      }
      break;
    }
    case 'climb': {
      if (f < 950) { // glowing mangoes, grab rope+basket
        C({ expr: 'grin', L: 'hold', R: 'point', seed: 5, headTilt: -15 }, -0.2, 0, -0.5, 0.84);
        Pr('propBasket', 0.55, -0.15, 0.35, 0.62);
      } else { // climbing, house shrinks below
        const k = M.smooth(ramp(f, 960, 1160));
        const ph = stepPhase(f, 960, 24);
        C({ expr: k > 0.85 ? 'shock' : 'stern', L: 'climbA', R: 'climbA', seed: 5, step: ph, wv: f * 0.32,
            tilt: Math.sin(ph * 6.28) * 3, headTilt: -12 },
          lerp(0.95, 1.45, k), lerp(0.4, 10.6, k) + Math.abs(Math.sin(f * 0.32)) * 0.14, lerp(-1.15, -1.75, k), 0.86, { ground: lerp(0.4, 10.6, k) });
        Pr('propBasket', lerp(1.6, 2.1, k), lerp(0.1, 10.3, k), lerp(-0.8, -1.35, k), 0.55);
      }
      break;
    }
    case 'arrive': {
      const rise = 0.45 + 0.55 * M.back(ramp(f, 1168, 1245));
      C({ expr: 'shock', L: 'up', R: 'up', seed: 5 }, 0, -1.4 + 1.55 * rise, 1.3, 0.88, { ground: 0.15 });
      Pr('propBasket', 0.85, -0.1, 1.7, 0.55);
      // villagers relaxing: coffee, phone, napping, waving
      V({ expr: 'smile_closed', L: 'hang', R: 'coffee', seed: 11 }, -2.6, 0.28, 1.55, 0.8, { ground: 0.28 });
      V({ expr: 'grin', L: 'phone', R: 'phone', seed: 13, shirt: '#d97a4a', headTilt: 9 }, 2.9, 0.22, 1.95, 0.8, { ground: 0.22 });
      V({ expr: 'smile_closed', L: 'behind', R: 'behind', seed: 17, shirt: '#4aa87a', tilt: 13, headTilt: 8 }, -1.5, 0, -2.9, 0.8);
      V({ expr: 'laugh', L: 'wave', R: 'wave', seed: 19, wv: f * 0.32, shirt: '#4a7ad9' }, 1.7, Math.abs(Math.sin(f * 0.28)) * 0.14, -3.1, 0.82);
      V({ expr: 'smile', L: 'hip', R: 'hang', seed: 23, shirt: '#c94a7a' }, 3.9, 0, -1.6, 0.78);
      break;
    }
    case 'ask1': case 'ask2': case 'ask3': {
      const asking = (S.id === 'ask1' && f >= 1505 && f < 1560) || (S.id === 'ask2' && f >= 1785 && f < 1825)
        || (S.id === 'ask3' && f >= 1935 && f < 1980);
      const answering = inClip(f);
      const santai = S.id === 'ask3' && f >= 2090;
      const gesture = asking ? 'point' : (Math.floor(f / 55) % 3 === 0 ? 'shrug' : Math.floor(f / 55) % 3 === 1 ? 'scratch' : 'point');
      C({ expr: answering ? 'shock' : 'smile', L: gesture === 'shrug' ? 'shrug' : 'hang', R: gesture, seed: 5,
          headTilt: answering ? Math.sin(f * 0.2) * 6 : Math.sin(f * 0.09) * 5,
          tilt: asking ? Math.sin(f * 0.3) * 3 : 0,
          mouthOpen: asking ? talkPulse(f, f - 1, f + 1) : 0 },
        -1.05, answering ? Math.abs(Math.sin(f * 0.35)) * 0.09 : 0, 1.05, 0.88);
      const shakeHead = santai ? Math.sin(f * 0.16) * 13 : (answering ? Math.sin(f * 0.3) * 7 : 0);
      V({ expr: answering ? 'whistle' : (santai ? 'smile_closed' : 'grin'),
          L: santai ? 'behind' : (answering ? 'shrug' : 'hip'), R: santai ? 'behind' : (answering ? 'wave' : 'shrug'),
          seed: 11, wv: f * 0.45, headTilt: shakeHead, mouthOpen: mouthPulse(f),
          tilt: santai ? 8 + Math.sin(f * 0.07) * 3 : Math.sin(f * 0.12) * 3 },
        0.95, (santai ? 0.18 : 0) + (answering ? Math.abs(Math.sin(f * 0.4)) * 0.13 : 0), 0.55, 0.88,
        { ground: santai ? 0.18 : 0 });
      V({ expr: answering ? 'whistle' : 'smile', L: 'hang', R: 'coffee', seed: 13, shirt: '#d97a4a',
          headTilt: shakeHead * 0.7, mouthOpen: mouthPulse(f) * 0.8 }, 2.45, 0, -1.5, 0.8);
      V({ expr: answering ? 'laugh' : 'grin', L: 'wave', R: 'hang', seed: 17, wv: f * 0.36, shirt: '#4aa87a',
          mouthOpen: mouthPulse(f) * 0.7 }, -2.85, 0, -1.7, 0.8);
      break;
    }
    case 'night': { // overtime: push rain cloud, hammer patch, run with lamp
      const pushK = M.smooth(ramp(f, 2310, 2520));
      const ph = stepPhase(f, 2231, 17);
      V({ expr: 'stern', L: 'pump', R: 'pump', seed: 11, step: ph, tilt: 11, wv: f * 0.4 },
        lerp(-7.3, -1.8, pushK), 2.35 + Math.abs(Math.sin(f * 0.4)) * 0.08, -4.6, 0.84, { ground: 2.35 });
      V({ expr: 'nervous', L: 'pump', R: 'pump', seed: 13, step: (ph + 0.5) % 1, tilt: 11, shirt: '#d97a4a', wv: f * 0.4 + 2 },
        lerp(-6.9, -1.4, pushK), 1.45 + Math.abs(Math.cos(f * 0.4)) * 0.08, -6.4, 0.82, { ground: 1.45 });
      V({ expr: 'stern', L: 'hang', R: 'hammer', seed: 17, wv: f * 0.55, shirt: '#4aa87a' },
        5.35, 3.42, -5.55, 0.8, { ground: 3.42 });
      const runK = ((f - 2231) / 330) % 1;
      V({ expr: 'nervous', L: 'swing', R: 'swing', seed: 19, step: stepPhase(f, 2231, 15), shirt: '#4a7ad9', wv: f * 0.42 },
        lerp(-4.5, 4.5, runK < 0.5 ? runK * 2 : 2 - runK * 2), Math.abs(Math.sin(f * 0.42)) * 0.11, 0.9, 0.84);
      V({ expr: 'dazed', L: 'swing', R: 'carry', seed: 23, step: (ph + 0.3) % 1, shirt: '#c94a7a', wv: f * 0.36, tilt: 6 },
        lerp(3.8, -3.8, ramp(f, 2280, 2540)), 0, -1.2, 0.78);
      C({ expr: 'shock', L: 'cheek', R: 'cheek', seed: 5, headTilt: Math.sin(f * 0.1) * 6 }, -0.4, 0, 2.1, 0.84);
      break;
    }
    case 'twist': { // exhausted villagers, climber understands
      V({ expr: 'dazed', L: 'reachDown', R: 'reachDown', seed: 11, tilt: 13 + Math.sin(f * 0.06) * 4, headTilt: 14 }, -1.5, 0, -0.2, 0.88);
      V({ expr: 'pained', L: 'cheek', R: 'reachDown', seed: 13, shirt: '#d97a4a', tilt: 10 + Math.sin(f * 0.05 + 2) * 4, headTilt: 12 }, 0.15, 0, -0.5, 0.86);
      V({ expr: 'smile_closed', L: 'behind', R: 'behind', seed: 17, shirt: '#4aa87a', tilt: 15, headTilt: 9 }, 1.75, 0.15, -0.8, 0.8, { ground: 0.15 });
      C({ expr: 'relief', L: 'hip', R: 'hang', seed: 5, headTilt: 5 }, -2.9, 0, 0.5, 0.84);
      break;
    }
    case 'down': {
      if (f < 2780) { // descending with cloud mango in basket
        const k = M.smooth(ramp(f, 2713, 2775));
        C({ expr: 'grin', L: 'climb', R: 'climb', seed: 5, step: stepPhase(f, 2713, 24) },
          lerp(1.9, 1.2, k), lerp(5.2, 0.4, k), lerp(-2.8, -1.8, k), 0.84, { ground: lerp(5.2, 0.4, k) });
        Pr('propBasket', lerp(2.5, 1.85, k), lerp(4.9, 0.1, k), lerp(-2.4, -1.4, k), 0.58, { o: { mango: true } });
      } else { // rain in the yard, holding glowing mango, look up at final word
        const lookUp = ramp(f, 2900, 2945);
        C({ expr: f >= 2927 ? 'shock' : 'smile', L: 'hold', R: 'hold', seed: 5,
            headTilt: -17 * lookUp + Math.sin(f * 0.1) * 3, mouthOpen: f >= 2927 ? 0.5 : 0 }, 0.35, Math.abs(Math.sin(f * 0.22)) * 0.06, -0.6, 0.9);
        Pr('propMango', 0.35, 0.28, 0.28, 0.6);
        Pr('propBasket', 1.35, -0.18, 0.15, 0.6);
      }
      break;
    }
  }
  return out;
};

export const fxAt = (f, T) => {
  const S = shotAt(f), X = ZONE_X[S.zone], out = [];
  const fx = (key, draw, x, y, z, s = 0.8, alpha = 1) =>
    out.push({ key, draw, x: x + X, y, z, s, alpha, blob: false, shadow: false, order: 3 });
  if (S.id === 'hook') fx('spark' + q(f / 3, 0), (p) => T.fxSparkle(p, f / 45), 0.8, 1.3, 1.6, 0.7);
  if (S.id === 'think' && f >= 722) {
    for (let i = 0; i < 4; i++) {
      const k = ((f - 722) / 85 + i / 4) % 1;
      fx('leaf' + i + q(f / 3, 0), (p) => T.fxLeaf(p, i % 2 ? '#57a83e' : '#3e8a34'),
        1.4 + i * 0.55 + Math.sin(f * 0.07 + i * 2) * 0.45, 4.6 - k * 4.4, -1.6, 0.36, 0.95);
    }
  }
  if (S.id === 'climb' && f < 980) fx('spark' + q(f / 3, 0), (p) => T.fxSparkle(p, f / 40), 2.2, 9.8, -2.6, 1.1);
  if (S.id === 'arrive') {
    fx('zzz' + q(f / 3, 0), (p) => T.fxZ(p, f / 60), -1.35, 1.5, -2.4, 0.7);
    fx('spark' + q(f / 3, 0), (p) => T.fxSparkle(p, f / 45), 0.4, 4.6, -3.6, 0.9);
  }
  if (['ask1', 'ask2', 'ask3'].includes(S.id) && inClip(f))
    fx('spark' + q(f / 2, 0), (p) => T.fxSparkle(p, f / 30), 1.0, 1.75, 0.35, 0.65);
  if (S.id === 'night') {
    fx('dust' + q(f / 4, 0), (p) => T.fxDust(p, ((f / 36) % 1), '#cfd8ea'), 0.5, 0.05, 0.8, 0.5, 0.35);
    if (f % 30 < 4) fx('spark' + q(f / 2, 0), (p) => T.fxSparkle(p, f / 25), 5.7, 4.9, -5.2, 0.6);
  }
  if (S.id === 'down' && f >= 2810) {
    for (let i = 0; i < 3; i++) {
      const k = ((f / 26) + i / 3) % 1;
      fx('drop' + i + q(f / 2, 0), (p) => T.fxDrip(p), -1.6 + i * 1.7, 3.4 - k * 3.2, 0.7, 0.4, 0.8);
    }
    fx('spark' + q(f / 3, 0), (p) => T.fxSparkle(p, f / 45), 0.35, 1.05, 0.75, 0.6);
  }
  const bx = -8 + ((f * 0.04) % 17);
  if (['yardtree', 'think', 'arrive'].includes(S.id))
    fx('bird' + q(f / 2, 0), (p) => T.fxBird(p, f / 30), bx, 6.4 + Math.sin(f * 0.06) * 0.4, -9, 0.55);
  return out;
};
