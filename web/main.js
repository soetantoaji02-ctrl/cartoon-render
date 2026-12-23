import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const _qs = new URLSearchParams(location.search);
const W = +(_qs.get('w') || 1080), H = +(_qs.get('h') || 1920); // preview override, default full
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
  tent: texM(P.canvasTent(51), 1, 1), tentDark: toon({ color: '#4c4a2c' }), tentInner: toon({ color: '#241f14' }), tentFlap: texM(P.canvasTent(59), 1, 1), sand: texM(P.sand(52), 42, 42),
  rock: texM(P.rock(53), 10, 10), rockHill: texM(P.rock(63), 6, 6), hull: texM(P.shipHull(54), 5, 1),
  crate: texM(P.crateWood(55), 1, 1), concrete: texM(P.stone(56, 210, 6, 62, 170, 128), 22, 22),
  dune: toon({ color: '#dcbd8d' }), duneFar: toon({ color: '#e7d0a4' }), ridge: toon({ color: '#a58a72' }), ridgeFar: toon({ color: '#bda58c' }), dryBush: toon({ color: '#a8894e' }),
  acacia: toon({ color: '#6d8a3e' }), khaki: toon({ color: '#8a7a4e' }), khakiDark: toon({ color: '#66582f' }),
  rope: toon({ color: '#c9b489' }), tire: toon({ color: '#2b2622' }), sandbag: toon({ color: '#9a8a62' }),
  lamp: toon({ color: '#ffe9a8' }), flame: toon({ color: '#f28a2e' }),
  building: texM(P.building(58, 32), 1, 1, '#ddd6ca'), building2: texM(P.building(60, 24), 1, 1, '#d2c2ae'),
  cracked: texM(P.cracked(57), 9, 9), foam: toon({ color: '#eef7f4' }), slate: toon({ color: '#4c5462' }),
  hullRed: toon({ color: '#8a2f2b' }), hullWhite: toon({ color: '#e9e2d2' }),
};
M.flag = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.flagPL()), side: THREE.DoubleSide });
M.smoke = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#cfd4d8', transparent: true, opacity: 0.55 });
// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world ----------
const DECK = 0;
const world = new THREE.Group(); scene.add(world);
const zones = {};
const zone = (name, x) => { const g = new THREE.Group(); g.position.x = x; world.add(g); zones[name] = g; return g; };
const yard = zone('yard', 0), cloud = zone('cloud', 140);
const flagCloths = [], swayers = [], smokes = [];

const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#2f6f8f') }, shal: { value: new THREE.Color('#5fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
const waterMat = new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waterU }, fog: true,
  vertexShader: `#include <fog_pars_vertex>
    varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `#include <fog_pars_fragment>
    uniform float t; uniform vec3 deep, shal, glint; varying vec3 vW;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){ vec2 p = vW.xz*vec2(.35,.12) + vec2(0., -t*.25);
      float n = noise(p) * .6 + noise(p*2.3 + 7.) * .4; float edge = smoothstep(10., 17., abs(vW.x));
      vec3 c = mix(deep, shal, .35 + .4*n + .4*edge);
      float streak = smoothstep(.72, .78, noise(vW.xz*vec2(.8,.09) + vec2(0., -t*.6))) * (1.-edge*.5);
      c = mix(c, glint, streak*.75);
      gl_FragColor = vec4(c,1.);
      #include <fog_fragment>
    }`,
});
// ---------- shared builders ----------
const ground = (parent, mat, w = 150, d = 150) => {
  const g = add(new THREE.PlaneGeometry(w, d), mat, 0, 0, 0, parent, { cast: false });
  g.rotation.x = -Math.PI / 2; return g;
};
const pathStrip = (parent, w, d, x, z, rot = 0) => {
  const mat = M.dirt.clone(); mat.map = M.dirt.map.clone(); mat.map.repeat.set(w / 3.2, d / 3.2); mat.map.needsUpdate = true;
  const g = add(new THREE.PlaneGeometry(w, d), mat, x, 0.02, z, parent, { cast: false });
  g.rotation.x = -Math.PI / 2; g.rotation.z = rot; return g;
};
const hills = (parent, seed, matA = M.hill, matB = M.hillFar, dist = 95) => {
  const r = P.rng(seed);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + r() * 0.4, d = dist + r() * 55;
    const h = add(new THREE.SphereGeometry(26 + r() * 26, 18, 10), i % 2 ? matA : matB, Math.cos(a) * d, -9, Math.sin(a) * d - 18, parent, { cast: false });
    h.scale.y = 0.42 + r() * 0.3;
  }
};
const tree = (parent, x, z, s = 1, leafMat = M.pine) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g); swayers.push(g);
  const t = add(new THREE.CylinderGeometry(0.16, 0.26, 2.6, 7), M.trunk, 0, 1.3, 0, g); t.rotation.z = 0.05;
  add(new THREE.SphereGeometry(1.55, 12, 9), leafMat, 0, 3.6, 0, g).scale.set(1.15, 0.95, 1.15);
  add(new THREE.SphereGeometry(1.05, 11, 8), leafMat, 1.0, 3.0, 0.3, g);
  add(new THREE.SphereGeometry(0.9, 11, 8), M.bush, -1.0, 3.1, -0.2, g);
  return g;
};
const bush = (parent, x, z, s = 1, mat = M.bush) => {
  const b = add(new THREE.SphereGeometry(0.75, 10, 8), mat, x, 0.42 * s, z, parent);
  b.scale.set(s * 1.25, s * 0.75, s); swayers.push(b); return b;
};
const ropeBetween = (parent, a, b, r = 0.022, mat = M.rope) => {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
  const len = A.distanceTo(Bv);
  const m = add(new THREE.CylinderGeometry(r, r, len, 5), mat, 0, 0, 0, parent, { cast: false });
  m.position.copy(A).add(Bv).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.sub(A).normalize());
  return m;
};
const quad = (parent, pts, mat, uRep = 3) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, uRep, 0, uRep, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};
const triFace = (parent, w, h, z, mat, flip = false) => {
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath();
  const g = new THREE.ShapeGeometry(sh);
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) / w + 0.5) * 1.25, pos.getY(i) / h * 0.9);
  const m = new THREE.Mesh(g, mat); m.position.z = z; if (flip) m.rotation.y = Math.PI;
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};

// ---------- extra materials ----------
Object.assign(M, {
  cloud: toon({ color: '#ffffff' }), cloudShade: toon({ color: '#dbe7f5' }), cloudGrey: toon({ color: '#8d99ad' }),
  cloudDark: toon({ color: '#5d6a82' }), pink: toon({ color: '#f27bb5' }), pinkDark: toon({ color: '#d6539a' }),
  mango: toon({ color: '#ffc93e' }), mangoGlow: new THREE.MeshBasicMaterial({ color: '#ffe27a' }),
  leaf: toon({ color: '#3e8a34' }), leafLight: toon({ color: '#57a83e' }), bark: texM(P.beam(7, [62, 44, 30]), 2, 8),
  wallCream: texM(P.plaster(21, 40), 1, 1), wallMint: texM(P.plaster(22, 130), 1, 1),
  genteng: texM(P.roof(31), 3, 2), gentengRed: toon({ color: '#a8482f' }),
  lampGlow: new THREE.MeshBasicMaterial({ color: '#ffedb0' }), star: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  moon: new THREE.MeshBasicMaterial({ color: '#f6efce' }), patch: toon({ color: '#e8b04a' }),
  rainMat: new THREE.MeshBasicMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.75 }),
  puddle: toon({ color: '#7fb6d9' }),
});
const dyn = { }; // animated refs filled below

// cloud puff cluster
const puff = (parent, x, y, z, s = 1, mat = M.cloud) => {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const r = P.rng(Math.floor(x * 13 + z * 7 + s * 100) + 500);
  for (let i = 0; i < 6; i++) {
    const b = add(new THREE.SphereGeometry((0.7 + r() * 0.7) * s, 12, 9), i % 3 ? mat : M.cloudShade,
      (r() - 0.5) * 2.4 * s, (r() - 0.5) * 0.55 * s, (r() - 0.5) * 1.4 * s, g, { cast: false });
    b.scale.y = 0.62;
  }
  swayers.push(g); return g;
};

// ================= YARD (halaman rumah) =================
{
  ground(yard, M.grass, 220, 220); hills(yard, 41);
  pathStrip(yard, 2.2, 16, 0.4, 2.5, 0.06);
  // house: simple Indonesian kampung house, genteng roof
  const house = new THREE.Group(); house.position.set(-3.4, 0, -6.5); house.rotation.y = 0.16; yard.add(house);
  add(tbox(6.4, 3.1, 4.6, 2.4), M.wallCream, 0, 1.55, 0, house);
  add(tbox(6.7, 0.35, 4.9, 2), M.concrete, 0, 0.17, 0, house);
  const roofG = new THREE.Group(); roofG.position.y = 3.1; house.add(roofG); dyn.roof = roofG;
  quad(roofG, [[-3.7, 0, 2.7], [3.7, 0, 2.7], [3.7, 1.9, 0], [-3.7, 1.9, 0]], M.genteng, 4);
  quad(roofG, [[3.7, 0, -2.7], [-3.7, 0, -2.7], [-3.7, 1.9, 0], [3.7, 1.9, 0]], M.genteng, 4);
  const gable = triFace(roofG, 4.6, 1.9, 0, M.wallCream); gable.rotation.y = Math.PI / 2; gable.position.x = 3.2;
  const gable2 = triFace(roofG, 4.6, 1.9, 0, M.wallCream); gable2.rotation.y = -Math.PI / 2; gable2.position.x = -3.2;
  add(box(7.6, 0.22, 0.5), M.gentengRed, 0, 1.95, 0, roofG);
  dyn.roofTiles = [];
  for (let i = 0; i < 7; i++) { // loose tiles that lift/crack as tree grows
    const t = add(box(0.62, 0.035, 0.8), toon({ color: '#6e3524' }), 1.7 + (i % 3) * 0.68, 0.42 + Math.floor(i / 3) * 0.5, 2.25 - Math.floor(i / 3) * 0.72, roofG);
    t.rotation.x = -0.61; t.userData.base = t.position.clone(); dyn.roofTiles.push(t);
  }
  add(box(1.05, 2.15, 0.12), M.door, -1.5, 1.08, 2.34, house);
  add(new THREE.SphereGeometry(0.06, 8, 6), M.bronze, -1.12, 1.08, 2.44, house);
  for (const wx of [0.7, 2.3]) {
    add(box(1.15, 1.15, 0.1), M.wood, wx, 1.85, 2.33, house);
    add(box(0.95, 0.95, 0.12), M.window, wx, 1.85, 2.35, house);
    add(box(0.08, 0.95, 0.13), M.wood, wx, 1.85, 2.36, house);
  }
  add(box(4.6, 0.14, 1.5), M.genteng, -0.4, 2.62, 3.0, house).rotation.x = 0.28; // porch awning
  for (const px of [-2.4, 1.6]) add(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 7), M.wood, px, 1.2, 3.55, house);
  // giant mango tree (trunk scales with grow)
  const tg = new THREE.Group(); tg.position.set(2.2, 0, -3.2); yard.add(tg); dyn.tree = tg;
  const trunk = add(new THREE.CylinderGeometry(0.55, 0.95, 30, 10), M.bark, 0, 15, 0, tg);
  dyn.trunk = trunk;
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2;
    const br = add(new THREE.CylinderGeometry(0.16, 0.3, 4.6, 7), M.bark, Math.cos(a) * 1.7, 8.6 + (i % 2) * 1.6, Math.sin(a) * 1.7, tg);
    br.rotation.z = Math.cos(a) * 0.85; br.rotation.x = -Math.sin(a) * 0.85; }
  const canopy = new THREE.Group(); canopy.position.y = 11.5; tg.add(canopy); dyn.canopy = canopy; swayers.push(canopy);
  const cr = P.rng(77);
  for (let i = 0; i < 11; i++) {
    const a = cr() * Math.PI * 2, d = cr() * 3.4;
    const b = add(new THREE.SphereGeometry(1.7 + cr() * 1.5, 12, 9), i % 2 ? M.leaf : M.leafLight,
      Math.cos(a) * d, (cr() - 0.3) * 2.6, Math.sin(a) * d, canopy);
    b.scale.y = 0.8;
  }
  dyn.mangoes = [];
  for (let i = 0; i < 16; i++) {
    const a = cr() * Math.PI * 2, d = 1.6 + cr() * 3.0;
    const mg = add(new THREE.SphereGeometry(0.30, 10, 8), i < 5 ? M.mangoGlow : M.mango,
      Math.cos(a) * d, -1.2 - cr() * 1.4, Math.sin(a) * d, canopy, { cast: false });
    mg.scale.y = 1.3; dyn.mangoes.push(mg);
  }
  // ladder leaning on trunk (only 1/3 up)
  const lad = new THREE.Group(); lad.position.set(1.15, 0, -1.55); lad.rotation.x = -0.30; yard.add(lad); dyn.ladder = lad;
  for (const lx of [-0.32, 0.32]) add(new THREE.CylinderGeometry(0.055, 0.055, 4.6, 7), M.wood, lx, 2.3, 0, lad);
  for (let i = 0; i < 8; i++) { const rung = add(new THREE.CylinderGeometry(0.04, 0.04, 0.68, 6), M.wood, 0, 0.45 + i * 0.55, 0, lad); rung.rotation.z = Math.PI / 2; }
  // jemuran (clothes line) with waving cloths
  const jem = new THREE.Group(); jem.position.set(-5.6, 0, -1.2); jem.rotation.y = 0.5; yard.add(jem);
  for (const px of [-2.2, 2.2]) add(new THREE.CylinderGeometry(0.06, 0.08, 2.5, 7), M.wood, px, 1.25, 0, jem);
  ropeBetween(jem, [-2.2, 2.42, 0], [2.2, 2.42, 0], 0.018);
  const clothCols = ['#e84a4a', '#3e8ad9', '#ffd23e', '#57a83e', '#f27bb5'];
  clothCols.forEach((col, i) => {
    const c = add(new THREE.PlaneGeometry(0.78, 0.95, 8, 5),
      new THREE.MeshToonMaterial({ gradientMap: grad, color: col, side: THREE.DoubleSide }),
      -1.75 + i * 0.88, 1.92, 0, jem);
    c.userData.base = c.geometry.attributes.position.array.slice(); flagCloths.push(c);
  });
  // fence + gate
  for (let i = 0; i < 15; i++) {
    if (i === 7) continue;
    add(box(0.14, 1.15, 0.06), M.wood, -7 + i * 1.0, 0.58, 4.6, yard);
  }
  add(box(15, 0.12, 0.05), M.wood, 0, 0.95, 4.62, yard);
  add(box(15, 0.12, 0.05), M.wood, 0, 0.4, 4.62, yard);
  // motor bebek (no logo): body, wheels, seat, handlebar
  const mot = new THREE.Group(); mot.position.set(4.6, 0, 1.6); mot.rotation.y = -0.7; yard.add(mot);
  add(box(1.55, 0.42, 0.34), toon({ color: '#c0353a' }), 0, 0.62, 0, mot);
  add(box(0.85, 0.16, 0.4), toon({ color: '#2b2622' }), -0.25, 0.95, 0, mot);
  add(box(0.5, 0.55, 0.3), toon({ color: '#c0353a' }), 0.72, 0.85, 0, mot).rotation.z = -0.35;
  for (const wx of [-0.68, 0.72]) {
    const wh = add(new THREE.TorusGeometry(0.30, 0.09, 8, 18), M.tire, wx, 0.32, 0, mot);
    add(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 10), M.iron, wx, 0.32, 0, mot).rotation.x = Math.PI / 2;
  }
  ropeBetween(mot, [0.85, 1.05, 0], [0.95, 1.28, 0], 0.035, M.iron);
  ropeBetween(mot, [0.95, 1.28, -0.34], [0.95, 1.28, 0.34], 0.03, M.iron);
  add(new THREE.SphereGeometry(0.11, 10, 8), M.lamp, 0.98, 1.02, 0, mot);
  // neighbours, trees, bushes, pots
  tree(yard, -8.5, -5, 1.25); tree(yard, 8.6, -7.5, 1.45); tree(yard, -10, 1.5, 1.0); tree(yard, 9.5, 2.5, 1.1);
  bush(yard, -1.2, -3.4, 1.1); bush(yard, 5.8, -2.6, 1.3); bush(yard, -6.8, 3.2, 1.0); bush(yard, 3.4, 3.6, 0.9);
  for (const [px, pz] of [[-0.6, -3.9], [0.2, -4.1], [5.2, 0.4]]) {
    add(new THREE.CylinderGeometry(0.30, 0.22, 0.45, 10), toon({ color: '#b85c38' }), px, 0.23, pz, yard);
    bush(yard, px, pz, 0.55).position.y = 0.62;
  }
  const nb = new THREE.Group(); nb.position.set(11.5, 0, -11); nb.rotation.y = -0.4; yard.add(nb);
  add(tbox(5.6, 2.9, 4.2, 2.4), M.wallMint, 0, 1.45, 0, nb);
  quad(nb, [[-3.3, 2.9, 2.45], [3.3, 2.9, 2.45], [3.3, 4.6, 0], [-3.3, 4.6, 0]], M.genteng, 4);
  quad(nb, [[3.3, 2.9, -2.45], [-3.3, 2.9, -2.45], [-3.3, 4.6, 0], [3.3, 4.6, 0]], M.genteng, 4);
  // cloud layer high above yard (climb-through) + drifting puffs
  dyn.yardClouds = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    dyn.yardClouds.push(puff(yard, 2.2 + Math.cos(a) * (3.5 + (i % 3) * 2.2), 15.5 + (i % 2) * 1.2, -3.2 + Math.sin(a) * 3.4, 1.5));
  }
  puff(yard, -9, 12, -16, 2.2); puff(yard, 12, 13.5, -18, 2.6); puff(yard, 0, 17, -26, 3.0);
  // rain (thin streaks, animated) + puddle
  const rain = new THREE.Group(); rain.visible = false; yard.add(rain); dyn.rain = rain;
  const rr = P.rng(123);
  dyn.rainDrops = [];
  for (let i = 0; i < 130; i++) {
    const d = add(box(0.022, 0.55, 0.022), M.rainMat, -8 + rr() * 16, rr() * 9, -7 + rr() * 12, rain, { cast: false });
    d.rotation.z = 0.16; d.userData.ph = rr(); dyn.rainDrops.push(d);
  }
  const pud = add(new THREE.CircleGeometry(1.5, 20), M.puddle, 0.6, 0.035, 0.8, yard, { cast: false });
  pud.rotation.x = -Math.PI / 2; pud.scale.set(1.4, 0.8, 1); dyn.puddle = pud;
}

// ================= CLOUD VILLAGE (kampung awan) =================
{
  // cloud ground: overlapping flattened puffs, no hard floor
  const gr = P.rng(9);
  for (let i = 0; i < 46; i++) {
    const a = gr() * Math.PI * 2, d = Math.pow(gr(), 0.6) * 17;
    const b = add(new THREE.SphereGeometry(1.6 + gr() * 2.4, 13, 9), i % 3 ? M.cloud : M.cloudShade,
      Math.cos(a) * d, -1.15 - gr() * 0.5, Math.min(Math.sin(a) * d * 0.8 - 2, 0.8), cloud, { cast: false });
    b.scale.y = 0.45;
  }
  const deck = add(new THREE.CylinderGeometry(15, 11, 1.6, 28), M.cloud, 0, -1.55, -2, cloud, { cast: false });
  deck.scale.z = 0.82;
  // mango tree top emerging centre-back
  const tg = new THREE.Group(); tg.position.set(0.4, -0.4, -11.5); cloud.add(tg); swayers.push(tg);
  add(new THREE.CylinderGeometry(0.5, 0.8, 7, 10), M.bark, 0, 1.6, 0, tg);
  const canopy = new THREE.Group(); canopy.position.y = 6.9; canopy.scale.setScalar(0.85); tg.add(canopy); swayers.push(canopy);
  const cr = P.rng(31);
  for (let i = 0; i < 10; i++) {
    const a = cr() * Math.PI * 2, d = cr() * 3.0;
    const b = add(new THREE.SphereGeometry(1.5 + cr() * 1.3, 12, 9), i % 2 ? M.leaf : M.leafLight,
      Math.cos(a) * d, (cr() - 0.3) * 2.2, Math.sin(a) * d, canopy);
    b.scale.y = 0.8;
  }
  dyn.cloudMangoes = [];
  for (let i = 0; i < 12; i++) {
    const a = cr() * Math.PI * 2, d = 1.4 + cr() * 2.6;
    const mg = add(new THREE.SphereGeometry(0.3, 10, 8), i < 4 ? M.mangoGlow : M.mango,
      Math.cos(a) * d, -1.1 - cr() * 1.2, Math.sin(a) * d, canopy, { cast: false });
    mg.scale.y = 1.3; dyn.cloudMangoes.push(mg);
  }
  // cloud houses: puffy white walls, pink-trim roofs, glowing windows
  const cloudHouse = (x, z, s, rot, roofMat) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(s); cloud.add(g);
    const body = add(new THREE.SphereGeometry(1.65, 14, 10), M.cloud, 0, 1.25, 0, g); body.scale.set(1.25, 0.95, 1.05);
    add(new THREE.SphereGeometry(1.0, 12, 9), M.cloudShade, -1.35, 0.75, 0.4, g).scale.y = 0.75;
    add(new THREE.SphereGeometry(0.9, 12, 9), M.cloud, 1.4, 0.7, -0.3, g).scale.y = 0.75;
    const roof = add(new THREE.ConeGeometry(2.35, 1.5, 9), roofMat, 0, 3.15, 0, g); roof.scale.z = 0.85;
    add(new THREE.SphereGeometry(0.34, 10, 8), M.cloud, 0, 4.0, 0, g).scale.y = 0.7;
    add(box(0.78, 1.35, 0.14), M.pinkDark, 0, 0.95, 1.62, g);
    add(new THREE.SphereGeometry(0.06, 8, 6), M.bronze, 0.28, 0.95, 1.72, g);
    for (const wx of [-1.05, 1.05]) {
      add(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 14), M.wood, wx, 1.75, 1.42, g).rotation.x = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 14), M.lampGlow, wx, 1.75, 1.44, g, { cast: false }).rotation.x = Math.PI / 2;
    }
    puff(g, 0, -0.15, 1.5, 0.55);
    return g;
  };
  cloudHouse(-5.6, -6.5, 1.15, 0.35, M.pink);
  cloudHouse(6.0, -7.0, 1.3, -0.3, M.pinkDark);
  cloudHouse(-8.6, -1.5, 0.95, 0.8, M.pinkDark);
  cloudHouse(8.8, -1.0, 1.0, -0.85, M.pink);
  cloudHouse(-3.4, -11.5, 1.4, 0.15, M.pink);
  cloudHouse(4.2, -12.0, 1.25, -0.12, M.pinkDark);
  // lamp posts with pink shades
  dyn.lamps = [];
  for (const [lx, lz] of [[-3.6, 0.8], [3.8, 0.4], [-6.4, -4.2], [6.6, -4.6]]) {
    const g = new THREE.Group(); g.position.set(lx, 0, lz); cloud.add(g);
    add(new THREE.CylinderGeometry(0.06, 0.09, 2.7, 7), M.iron, 0, 1.35, 0, g);
    add(new THREE.ConeGeometry(0.42, 0.4, 10), M.pink, 0, 2.95, 0, g);
    const bulb = add(new THREE.SphereGeometry(0.20, 10, 8), M.lampGlow, 0, 2.72, 0, g, { cast: false });
    dyn.lamps.push(bulb); puff(g, 0, -0.1, 0, 0.4);
  }
  // hammock / lounge puffs
  puff(cloud, -2.6, 0.15, 1.8, 0.9); puff(cloud, 2.9, 0.1, 2.2, 0.8); puff(cloud, 0.2, 0.05, 3.4, 0.7);
  // big grey rain cloud (pushed at night)
  const rc = new THREE.Group(); rc.position.set(-5.2, 3.6, -5.8); cloud.add(rc); dyn.rainCloud = rc;
  const rcr = P.rng(55);
  for (let i = 0; i < 9; i++) {
    const b = add(new THREE.SphereGeometry(1.1 + rcr() * 1.1, 12, 9), i % 2 ? M.cloudGrey : M.cloudDark,
      (rcr() - 0.5) * 4.4, (rcr() - 0.5) * 1.1, (rcr() - 0.5) * 2.0, rc, { cast: false });
    b.scale.y = 0.62;
  }
  dyn.rcDrops = [];
  for (let i = 0; i < 26; i++) {
    const d = add(box(0.03, 0.6, 0.03), M.rainMat, (rcr() - 0.5) * 4.2, -1.3 - rcr() * 1.6, (rcr() - 0.5) * 1.8, rc, { cast: false });
    d.userData.ph = rcr(); dyn.rcDrops.push(d);
  }
  // leaking sky: glowing crack + patch board with stitches (night work)
  const leak = new THREE.Group(); leak.position.set(5.6, 4.6, -6.2); leak.rotation.y = -0.5; cloud.add(leak); dyn.leak = leak;
  add(box(2.6, 2.0, 0.1), toon({ color: '#1d2c52' }), 0, 0, 0, leak, { cast: false });
  const crack = add(box(0.16, 1.7, 0.12), M.lampGlow, -0.3, 0, 0.04, leak, { cast: false }); crack.rotation.z = 0.4;
  const crack2 = add(box(0.12, 1.1, 0.12), M.lampGlow, 0.35, 0.25, 0.04, leak, { cast: false }); crack2.rotation.z = -0.55;
  const patchG = new THREE.Group(); patchG.position.set(0.9, -0.4, 0.22); patchG.rotation.z = 0.12; leak.add(patchG); dyn.patch = patchG;
  add(box(1.5, 1.25, 0.09), M.patch, 0, 0, 0, patchG);
  for (let i = 0; i < 5; i++) {
    add(box(0.3, 0.07, 0.05), M.pinkDark, -0.62 + i * 0.31, 0.66, 0.07, patchG, { cast: false }).rotation.z = 0.7;
    add(box(0.3, 0.07, 0.05), M.pinkDark, -0.62 + i * 0.31, -0.66, 0.07, patchG, { cast: false }).rotation.z = -0.7;
  }
  ropeBetween(cloud, [4.4, 0.2, -5.2], [5.2, 3.8, -6.0], 0.035, M.wood); // scaffold pole
  ropeBetween(cloud, [6.8, 0.2, -5.0], [6.0, 3.8, -6.0], 0.035, M.wood);
  add(box(2.2, 0.12, 0.7), M.wood, 5.6, 3.35, -5.7, cloud); // scaffold plank
  // stars + moon (night)
  const stars = new THREE.Group(); cloud.add(stars); dyn.stars = stars;
  const sr = P.rng(2024);
  dyn.starMeshes = [];
  for (let i = 0; i < 90; i++) {
    const a = sr() * Math.PI * 2, el = 0.25 + sr() * 1.1, d = 130 + sr() * 60;
    const st = add(new THREE.SphereGeometry(0.55 + sr() * 0.8, 6, 5), M.star,
      Math.cos(a) * Math.cos(el) * d, Math.sin(el) * d * 0.55 + 8, Math.sin(a) * Math.cos(el) * d - 20, stars, { cast: false });
    st.userData.ph = sr() * 6.28; dyn.starMeshes.push(st);
  }
  const moon = add(new THREE.SphereGeometry(7, 20, 14), M.moon, -52, 44, -95, cloud, { cast: false });
  add(new THREE.SphereGeometry(6.2, 18, 12), toon({ color: '#16264d' }), -48.5, 46, -93, cloud, { cast: false });
  dyn.moon = moon;
  // distant puffs + a second tiny village silhouette
  puff(cloud, -16, 3, -22, 3.2); puff(cloud, 17, 4.5, -24, 3.6); puff(cloud, 0, 7, -34, 4.2);
  puff(cloud, -13, -1, 6, 2.0); puff(cloud, 14, -0.5, 7, 2.2);
  // hook cloud ring (foreground puffs the climber head pokes through)
  dyn.hookPuffs = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    dyn.hookPuffs.push(puff(cloud, Math.cos(a) * 1.7, -0.05 + (i % 2) * 0.14, 1.5 + Math.sin(a) * 0.7, 0.48));
  }
}

const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }


// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function worldState(S, f) {
  for (const [name, g] of Object.entries(zones)) g.visible = (S.zone === name);
  for (const cloth of flagCloths) {
    const pa = cloth.geometry.attributes.position, base = cloth.userData.base;
    const w = cloth.geometry.parameters.width;
    for (let i = 0; i < pa.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      const k = (x + w / 2) / w;
      pa.setZ(i, Math.sin(f * 0.22 + x * 3.4 + y * 1.6) * 0.13 * k);
      pa.setY(i, y + Math.sin(f * 0.17 + x * 2.2) * 0.045 * k);
    }
    pa.needsUpdate = true; cloth.geometry.computeVertexNormals();
  }
  swayers.forEach((g, i) => { g.rotation.z = Math.sin(f * 0.045 + i * 1.7) * 0.012; g.position.y += Math.sin(f * 0.03 + i * 2.3) * 0.0006; });
  const grow = S.grow ?? 1;
  dyn.trunk.scale.y = 0.16 + 0.84 * grow;
  dyn.trunk.position.y = 15 * dyn.trunk.scale.y;
  dyn.canopy.position.y = 3.4 + 8.1 * grow;
  dyn.canopy.scale.setScalar(0.55 + 0.45 * grow);
  dyn.roofTiles.forEach((t, i) => {
    const k = Math.max(0, Math.min(1, (grow - 0.35 - i * 0.05) * 3));
    t.position.copy(t.userData.base); t.position.y += k * (0.35 + i * 0.09); t.position.z += k * 0.3;
    t.rotation.x = -0.61 - k * 0.7; t.rotation.z = k * (i % 2 ? 0.5 : -0.4);
  });
  dyn.ladder.visible = !!S.ladder;
  const pulse = 1 + Math.sin(f * 0.16) * 0.16;
  for (const m of [...dyn.mangoes.slice(0, 5), ...dyn.cloudMangoes.slice(0, 4)]) m.scale.set(pulse, 1.3 * pulse, pulse);
  dyn.rain.visible = !!S.rain;
  if (S.rain) for (const d of dyn.rainDrops) {
    const k = ((f / 16) + d.userData.ph) % 1;
    d.position.y = 9 - k * 9.4; d.position.x += Math.sin(f * 0.1 + d.userData.ph * 9) * 0.004;
  }
  dyn.puddle.visible = !!S.rain;
  if (dyn.rainCloud) {
    dyn.rainCloud.position.x = -5.2 + (S.pushX ?? 0);
    dyn.rainCloud.position.y = 3.6 + Math.sin(f * 0.05) * 0.12;
    for (const d of dyn.rcDrops) { const k = ((f / 20) + d.userData.ph) % 1; d.position.y = -1.1 - k * 2.0; }
  }
  if (dyn.patch) {
    const pk = S.patch ?? 0;
    dyn.patch.position.set(0.9 - pk * 0.85, -0.4 + pk * 0.4, 0.22);
    dyn.patch.rotation.z = 0.12 - pk * 0.12;
  }
  if (dyn.stars) {
    dyn.stars.visible = !!S.night;
    if (S.night) for (const st of dyn.starMeshes) { const s = 0.75 + 0.45 * Math.sin(f * 0.14 + st.userData.ph); st.scale.setScalar(s); }
  }
  if (dyn.moon) dyn.moon.visible = !!S.night;
  waterU.t.value = f / 30;
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}


const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
