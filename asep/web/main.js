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
sun.shadow.mapSize.set(W >= 720 ? 2048 : 1024, W >= 720 ? 2048 : 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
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
  // (yard motor: sportMotor instance added in kampung block below — old bebek block removed v3)
  // neighbours, trees, bushes, pots
  tree(yard, -8.5, -5, 1.25); tree(yard, 8.6, -7.5, 1.45); tree(yard, -10, 1.5, 1.0); tree(yard, 9.5, 2.5, 1.1);
  bush(yard, -1.2, -3.4, 1.1); bush(yard, 5.8, -2.6, 1.3); bush(yard, -6.8, 3.2, 1.0); bush(yard, 1.6, 3.9, 0.75); // moved: was occluding bebek ride-off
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



// ================= HUJAN UANG ASEP sets (kampung street along +x) =================
const textTex = (lines, bg = '#fff8e6', fg = '#33241a', w = 512, h = 320, fs = 54) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((ln, i) => { let size = ln.big ? fs * 1.5 : fs;
    g.font = `bold ${size}px Arial`;
    while (g.measureText(ln.t).width > w - 48 && size > 18) { size -= 3; g.font = `bold ${size}px Arial`; }
    g.fillText(ln.t, w / 2, h * (i + 0.5) / lines.length); });
  const t = P.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
};
const signPlane = (parent, tex, w, h, x, y, z, ry = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshToonMaterial({ gradientMap: grad, map: tex, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; parent.add(m); return m;
};
const billMatA = toon({ color: '#a8d8a8' }), billMatB = toon({ color: '#f2a7c3' }), billMatC = toon({ color: '#ffe9a8' });
{
  // long kampung street ground + road
  const gnd = add(new THREE.PlaneGeometry(190, 90), M.grass, 48, -0.01, -6, yard, { cast: false });
  gnd.rotation.x = -Math.PI / 2;
  const road = add(new THREE.PlaneGeometry(190, 4.6), M.concrete, 48, 0.015, 4.9, yard, { cast: false });
  road.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 30; i++) add(box(1.6, 0.02, 0.22), toon({ color: '#f4f0e0' }), -18 + i * 4.6, 0.03, 4.9, yard, { cast: false });
  // hide pohon-mangga leftovers
  dyn.tree.visible = false; dyn.ladder.visible = false; dyn.puddle.visible = false;
  dyn.yardClouds.forEach((c) => c.visible = false);
  dyn.roofTiles.forEach((t) => t.visible = false);
  // --- home yard detail: hose, bird cage, sacks, money pile, paper ---
  const hose = add(new THREE.TorusGeometry(0.55, 0.07, 8, 22), toon({ color: '#2e7ab8' }), -5.9, 0.55, -3.6, yard);
  const cage = new THREE.Group(); cage.position.set(-5.6, 2.55, -2.9); yard.add(cage); dyn.cage = cage; swayers.push(cage);
  add(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12), M.wood, 0, -0.55, 0, cage);
  add(new THREE.ConeGeometry(0.5, 0.4, 12), M.wood, 0, 0.62, 0, cage);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
    ropeBetween(cage, [Math.cos(a) * 0.4, -0.52, Math.sin(a) * 0.4], [Math.cos(a) * 0.4, 0.45, Math.sin(a) * 0.4], 0.016, M.iron); }
  const birdB = add(new THREE.SphereGeometry(0.17, 10, 8), toon({ color: '#3e8ad9' }), 0, -0.18, 0, cage);
  birdB.scale.set(1, 0.9, 1.25); dyn.cageBird = birdB;
  add(new THREE.ConeGeometry(0.07, 0.18, 8), toon({ color: '#e8a13a' }), 0, -0.14, 0.26, cage).rotation.x = Math.PI / 2;
  // money pile: cone of bills + scattered notes (scales with S.pile, vanishes at midnight)
  const pile = new THREE.Group(); pile.position.set(1.15, 0, -0.7); yard.add(pile); dyn.pile = pile;
  const cone = add(new THREE.ConeGeometry(1.85, 1.55, 18), toon({ color: '#cfe0b0' }), 0, 0.72, 0, pile);
  cone.scale.z = 0.82;
  const pr = P.rng(4242);
  for (let i = 0; i < 90; i++) {
    const a = pr() * Math.PI * 2, d = Math.pow(pr(), 0.7) * 1.8, y = Math.max(0.06, 1.45 * (1 - d / 2.0)) + pr() * 0.12;
    const b = add(new THREE.PlaneGeometry(0.42, 0.2), [billMatA, billMatB, billMatC][i % 3],
      Math.cos(a) * d, y, Math.sin(a) * d * 0.82, pile, { cast: false });
    b.rotation.set(-Math.PI / 2 + (pr() - 0.5) * 0.9, pr() * 0.6, pr() * Math.PI);
    b.material = b.material.clone(); b.material.side = THREE.DoubleSide;
  }
  for (let i = 0; i < 26; i++) { // scattered on yard
    const b = add(new THREE.PlaneGeometry(0.42, 0.2), [billMatA, billMatB][i % 2],
      -2.6 + pr() * 6.4, 0.04, -2.4 + pr() * 4.6, yard, { cast: false });
    b.rotation.set(-Math.PI / 2, 0, pr() * Math.PI); b.material = b.material.clone(); b.material.side = THREE.DoubleSide;
    (dyn.scattered ||= []).push(b);
  }
  // mysterious paper, big and readable, stuck on pile front
  const paperTex = textTex([{ t: 'SEPULUH MILIAR', big: 1 }, { t: 'HABISKAN SAMPAI' },
    { t: 'NOL SEBELUM' }, { t: 'TENGAH MALAM' }, { t: 'GAGAL: SEMUANYA' },
    { t: 'LENYAP, TERMASUK' }, { t: 'YANG SUDAH DIBELI' }],
    '#fff8e6', '#7a1f1f', 640, 620, 40);
  const paper = signPlane(yard, paperTex, 1.28, 1.30, 0.62, 1.26, 0.62);
  paper.rotation.x = -0.16; dyn.paper = paper;
  dyn.paperBack = add(box(1.35, 1.37, 0.04), M.wood, 0.62, 1.24, 0.56, yard); dyn.paperBack.rotation.x = -0.16;
  // sacks row
  dyn.sacks = [];
  for (const [sx, sz] of [[3.35, 0.55], [4.0, 0.2], [2.7, 1.2]]) {
    const sk = new THREE.Group(); sk.position.set(sx, 0, sz); yard.add(sk);
    const body = add(new THREE.SphereGeometry(0.52, 12, 9), toon({ color: '#d9c49a' }), 0, 0.46, 0, sk);
    body.scale.set(1.05, 1.08, 0.92);
    add(new THREE.CylinderGeometry(0.20, 0.34, 0.28, 10), toon({ color: '#c9b489' }), 0, 0.98, 0, sk);
    const tie = add(new THREE.TorusGeometry(0.21, 0.035, 8, 18), toon({ color: '#8a5a34' }), 0, 0.92, 0, sk);
    tie.rotation.x = Math.PI / 2;
    for (let bi = 0; bi < 6; bi++) { // banknotes poking out of the tied neck
      const bill = add(new THREE.PlaneGeometry(0.30, 0.16), [billMatA, billMatB, billMatC][bi % 3],
        Math.cos(bi * 1.05) * 0.13, 1.16 + (bi % 2) * 0.05, Math.sin(bi * 1.05) * 0.11, sk, { cast: false });
      bill.rotation.set(-0.5 + (bi % 3) * 0.35, bi * 1.05, 0.3);
      bill.material = bill.material.clone(); bill.material.side = THREE.DoubleSide;
    }
    dyn.sacks.push(sk);
  }
  // money rain: fluttering bills only over Asep's yard
  const mr = new THREE.Group(); yard.add(mr); dyn.moneyRain = mr; dyn.rainBills = [];
  const rr2 = P.rng(777);
  for (let i = 0; i < 170; i++) {
    const b = add(new THREE.PlaneGeometry(0.4, 0.19), [billMatA, billMatB, billMatC][i % 3],
      -3.4 + rr2() * 8.6, rr2() * 8.5, -3.6 + rr2() * 6.4, mr, { cast: false });
    b.material = b.material.clone(); b.material.side = THREE.DoubleSide;
    b.userData = { ph: rr2(), sp: 0.55 + rr2() * 0.6, x0: b.position.x, z0: b.position.z, rot: rr2() * 6.28 };
    dyn.rainBills.push(b);
  }
  // roof patch (new tiles appear when Asep fixes roof; vanish at midnight)
  const patch = new THREE.Group(); patch.position.set(-3.7, 4.02, -4.55); patch.rotation.set(-0.61, 0.16, 0); yard.add(patch);
  dyn.roofPatch = patch;
  for (let i = 0; i < 6; i++) add(box(0.85, 0.06, 1.0), toon({ color: '#d96a3a' }), -0.9 + (i % 3) * 0.9, 0.05, -0.45 + Math.floor(i / 3) * 0.95, patch);
  const bucket = add(new THREE.CylinderGeometry(0.34, 0.27, 0.5, 12), toon({ color: '#3e8ad9' }), -2.2, 0.25, -2.2, yard);
  dyn.bucket = bucket;
  // lamp posts along street (warm glow at night)
  dyn.streetLamps = [];
  for (const lx of [-6.5, 6.5, 19.5, 39.5, 57.5, 66.5, 86.5, 104.5]) {
    const g = new THREE.Group(); g.position.set(lx, 0, 7.9); yard.add(g);
    add(new THREE.CylinderGeometry(0.06, 0.09, 3.4, 7), M.iron, 0, 1.7, 0, g);
    ropeBetween(g, [0, 3.35, 0], [0, 3.35, -0.85], 0.04, M.iron);
    const bulb = add(new THREE.SphereGeometry(0.19, 10, 8), M.lampGlow, 0, 3.22, -0.9, g, { cast: false });
    dyn.streetLamps.push(bulb);
  }
  // night sky for kampung
  const ns = new THREE.Group(); yard.add(ns); dyn.nightSky = ns;
  const sr2 = P.rng(3131);
  for (let i = 0; i < 110; i++) {
    const st = add(new THREE.SphereGeometry(0.5 + sr2() * 0.7, 6, 5), M.star,
      -30 + sr2() * 170, 26 + sr2() * 42, -70 - sr2() * 40, ns, { cast: false });
    st.userData.ph = sr2() * 6.28; (dyn.kampungStars ||= []).push(st);
  }
  add(new THREE.SphereGeometry(5.5, 20, 14), M.moon, 18, 34, -88, ns, { cast: false });
  add(new THREE.SphereGeometry(4.9, 18, 12), new THREE.MeshBasicMaterial({ color: '#1d2c52' }), 20.6, 35.4, -86, ns, { cast: false });
  // ---------- motor dealer x=24 ----------
  const dealer = new THREE.Group(); dealer.position.set(24, 0, -3.4); yard.add(dealer);
  add(tbox(9, 3.6, 5, 2.4), M.wallMint, 0, 1.8, -2.6, dealer);
  add(box(9.6, 0.3, 6.4), M.gentengRed, 0, 3.85, -1.6, dealer).rotation.x = 0.1;
  signPlane(dealer, textTex([{ t: 'MOTOR SPORT', big: 1 }, { t: 'PALING MAHAL' }], '#b8282b', '#ffffff', 640, 256, 62),
    3.7, 1.48, 0, 2.92, 1.78);
  for (const px of [-1.65, 1.65]) add(new THREE.CylinderGeometry(0.055, 0.055, 2.3, 7), M.iron, px, 1.15, 1.70, dealer);
  add(box(7.6, 0.22, 3.4), M.concrete, 0, 0.11, 1.4, dealer);
  // Sportbike remodel v2 (Aji: "motornya masih aneh banget" — v1 read as a red block).
  // Side-profile extruded fairing/tank/tail so the silhouette reads from side and 3/4:
  // pointed nose, sloped screen, stepped seat to a pointed tail, big spoked wheels with
  // brake discs, raked fork, clip-ons + mirrors, swingarm, side exhaust, belly pan.
  const sportMotor = (parent, x, z, col, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
    const body = toon({ color: col }), dark = toon({ color: '#23202a' }),
      seatM = toon({ color: '#1c1a20' }), silver = toon({ color: '#c9ccd2' }),
      gold = toon({ color: '#d9a83e' }), white = toon({ color: '#f4f1e8' }),
      glass = toon({ color: '#2b3a4a' }), engineM = toon({ color: '#3a3a42' });
    // extruded side profile: pts are [x,y] around the silhouette, depth across z
    const prof = (pts, depth, mat, zOff = 0) => {
      const sh = new THREE.Shape();
      sh.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true,
        bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 1, steps: 1 });
      geo.translate(0, 0, -depth / 2 + zOff);
      return add(geo, mat, 0, 0, 0, g);
    };
    // ---- wheels: thick tire, rim ring, 5 spokes, hub, brake disc + caliper ----
    const wheel = (wx) => {
      const w = new THREE.Group(); w.position.set(wx, 0.345, 0); g.add(w);
      add(new THREE.TorusGeometry(0.265, 0.082, 10, 28), M.tire, 0, 0, 0, w);
      add(new THREE.TorusGeometry(0.205, 0.026, 8, 28), dark, 0, 0, 0, w);
      for (let k = 0; k < 5; k++) {
        const sp = add(box(0.40, 0.045, 0.045), dark, 0, 0, 0, w);
        sp.rotation.z = k * Math.PI * 2 / 5 + 0.35;
      }
      add(new THREE.CylinderGeometry(0.055, 0.055, 0.13, 12), silver, 0, 0, 0, w).rotation.x = Math.PI / 2;
      const disc = add(new THREE.CylinderGeometry(0.115, 0.115, 0.022, 24), toon({ color: '#9aa1a9' }), 0, 0, 0.055, w);
      disc.rotation.x = Math.PI / 2;
      add(box(0.09, 0.13, 0.06), body, -0.10, 0.09, 0.055, w).rotation.z = 0.6; // caliper
      return w;
    };
    wheel(-0.72); wheel(0.78);
    // ---- upper body: nose -> tank -> seat base -> pointed tail (one tapered profile) ----
    prof([[1.04, 0.74], [0.94, 0.94], [0.70, 1.03], [0.34, 1.02], [0.02, 0.95],
          [-0.14, 0.90], [-0.80, 1.04], [-0.86, 0.99], [-0.58, 0.84], [-0.16, 0.79],
          [0.30, 0.77], [0.62, 0.66], [0.84, 0.55], [1.00, 0.63]], 0.27, body);
    // side fairing swoosh accent (white) + dark knee panel, both faces
    for (const sd of [-1, 1]) {
      prof([[0.84, 0.78], [0.58, 0.85], [0.30, 0.79], [0.50, 0.69], [0.76, 0.68]],
        0.02, white, sd * 0.145);
      prof([[0.22, 0.92], [-0.06, 0.88], [-0.10, 0.79], [0.24, 0.79]], 0.02, dark, sd * 0.145);
      // tail number plate
      const plate = add(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 20), white, -0.62, 0.94, sd * 0.15, g);
      plate.rotation.x = Math.PI / 2;
    }
    // stepped seat: rider pad + raised pillion hump into the tail
    prof([[-0.44, 0.90], [-0.08, 0.915], [-0.06, 0.955], [-0.42, 0.945]], 0.24, seatM);
    prof([[-0.80, 1.03], [-0.46, 0.95], [-0.44, 0.99], [-0.72, 1.06]], 0.22, seatM);
    // tank cap
    add(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 14), silver, 0.30, 1.03, 0, g);
    // windscreen: small raked blade + light stripe
    prof([[0.60, 1.00], [0.76, 1.22], [0.87, 1.19], [0.74, 0.97]], 0.18, toon({ color: '#5a7d99' }));
    prof([[0.70, 1.06], [0.80, 1.20], [0.845, 1.185], [0.76, 1.04]], 0.21, toon({ color: '#7fb6d9' }));
    // angular headlight on the nose
    prof([[1.03, 0.76], [0.90, 0.90], [0.82, 0.84], [0.94, 0.68]], 0.24, M.lamp);
    for (const sd of [-1, 1])
      prof([[1.00, 0.78], [0.90, 0.89], [0.84, 0.83], [0.93, 0.70]], 0.02, M.lamp, sd * 0.145);
    // tail light
    add(box(0.05, 0.07, 0.16), toon({ color: '#e84a4a' }), -0.845, 0.985, 0, g).rotation.z = 0.5;
    // ---- belly pan + engine (gap between upper body and pan shows the motor) ----
    prof([[-0.38, 0.50], [0.52, 0.48], [0.70, 0.36], [0.42, 0.25], [-0.28, 0.27], [-0.44, 0.38]], 0.33, body);
    prof([[0.48, 0.44], [0.66, 0.35], [0.42, 0.27], [0.30, 0.40]], 0.345, dark);
    add(box(0.58, 0.36, 0.34), engineM, 0.02, 0.52, 0, g);
    for (const sd of [-1, 1]) {
      const cover = add(new THREE.CylinderGeometry(0.095, 0.095, 0.04, 18), toon({ color: '#8d949c' }), 0.10, 0.50, sd * 0.18, g);
      cover.rotation.x = Math.PI / 2;
      const cover2 = add(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 16), dark, -0.16, 0.56, sd * 0.18, g);
      cover2.rotation.x = Math.PI / 2;
    }
    // radiator behind front wheel
    add(box(0.10, 0.42, 0.34), dark, 0.58, 0.55, 0, g).rotation.z = 0.18;
    // frame spars steering head -> seat
    for (const sd of [-1, 1]) ropeBetween(g, [0.60, 0.98, sd * 0.10], [-0.28, 0.80, sd * 0.10], 0.045, dark);
    // ---- front fork (raked), fender, clip-ons, mirrors ----
    for (const sd of [-1, 1]) {
      ropeBetween(g, [0.78, 0.345, sd * 0.095], [0.66, 0.78, sd * 0.095], 0.042, gold);
      ropeBetween(g, [0.66, 0.78, sd * 0.095], [0.575, 1.05, sd * 0.095], 0.034, silver);
      // clip-on bar sweeping out and back, black grip
      ropeBetween(g, [0.575, 1.04, sd * 0.09], [0.50, 1.07, sd * 0.30], 0.026, dark);
      ropeBetween(g, [0.50, 1.07, sd * 0.30], [0.44, 1.075, sd * 0.42], 0.034, seatM);
      // mirror on a stalk
      ropeBetween(g, [0.60, 1.06, sd * 0.16], [0.52, 1.20, sd * 0.33], 0.012, dark);
      const mir = add(box(0.035, 0.07, 0.12), dark, 0.51, 1.22, sd * 0.35, g);
      mir.rotation.z = -0.25; mir.rotation.y = sd * 0.3;
    }
    const fender = add(new THREE.TorusGeometry(0.375, 0.05, 8, 18, 1.9), body, 0.78, 0.345, 0, g);
    fender.rotation.z = Math.PI / 2 - 0.95 + 0.35; fender.scale.z = 2.6;
    // ---- swingarm, chain, rear hugger ----
    for (const sd of [-1, 1]) {
      const arm = add(box(0.62, 0.09, 0.05), dark, -0.46, 0.40, sd * 0.11, g);
      arm.rotation.z = Math.atan2(0.345 - 0.46, -0.72 + 0.16);
    }
    ropeBetween(g, [-0.72, 0.40, 0.13], [-0.14, 0.50, 0.13], 0.02, seatM); // chain run
    const hugger = add(new THREE.TorusGeometry(0.375, 0.04, 8, 16, 1.5), dark, -0.72, 0.345, 0, g);
    hugger.rotation.z = Math.PI / 2 - 0.4; hugger.scale.z = 2.4;
    // ---- exhaust: header curving under engine into a tapered side muffler ----
    ropeBetween(g, [0.42, 0.42, 0.10], [0.18, 0.28, 0.16], 0.045, silver);
    ropeBetween(g, [0.18, 0.28, 0.16], [-0.18, 0.34, 0.20], 0.048, silver);
    const muff = add(new THREE.CylinderGeometry(0.048, 0.068, 0.46, 14), toon({ color: '#b4b9c0' }), -0.44, 0.46, 0.21, g);
    muff.rotation.z = Math.PI / 2 - 0.16;
    const tip = add(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 14), seatM, -0.665, 0.496, 0.21, g);
    tip.rotation.z = Math.PI / 2 - 0.16;
    add(new THREE.TorusGeometry(0.07, 0.014, 8, 18), dark, -0.28, 0.435, 0.21, g).rotation.y = Math.PI / 2 - 0.16;
    // footpegs / rearsets
    for (const sd of [-1, 1]) {
      ropeBetween(g, [-0.02, 0.52, sd * 0.14], [-0.10, 0.46, sd * 0.24], 0.028, dark);
      ropeBetween(g, [-0.10, 0.46, sd * 0.20], [-0.10, 0.46, sd * 0.34], 0.03, seatM);
    }
    // paddock stand under rear axle (dealer display / revving in place)
    for (const sd of [-1, 1]) ropeBetween(g, [-0.72, 0.345, sd * 0.14], [-0.98, 0.02, sd * 0.20], 0.028, dark);
    ropeBetween(g, [-0.98, 0.02, -0.22], [-0.98, 0.02, 0.22], 0.028, dark);
    return g;
  };
  dyn.sport = sportMotor(dealer, 0.4, 1.55, '#c0353a', 1.12);
  sportMotor(dealer, -2.9, 1.2, '#2e5aa8', 0.9).rotation.y = 0.25;
  sportMotor(dealer, 3.4, 1.15, '#e8a13a', 0.9).rotation.y = -0.22;
  // Yard parked motor: the family's old bebek (step-through), always there —
  // before the money rain and after midnight. Deliberately NOT the red
  // sportbike Asep buys, so continuity reads: bebek butut stays, sport vanishes.
  const bebekMotor = (parent, x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
    const paint = toon({ color: '#87a3b8' }), paintPale = toon({ color: '#b4c6d4' }),
      cream = toon({ color: '#d8d2c0' }), dark = toon({ color: '#2a2726' }),
      seatM = toon({ color: '#3a3330' }), silver = toon({ color: '#a8a49c' }),
      rust = toon({ color: '#8a5a34' }), engineM = toon({ color: '#5a5a58' });
    const prof = (pts, depth, mat, zOff = 0) => {
      const sh = new THREE.Shape();
      sh.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true,
        bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, steps: 1 });
      geo.translate(0, 0, -depth / 2 + zOff);
      return add(geo, mat, 0, 0, 0, g);
    };
    // slim wheels, rear slightly flat
    const wheel = (wx, flat = 1) => {
      const w = new THREE.Group(); w.position.set(wx, 0.27 * flat, 0); w.scale.y = flat; g.add(w);
      add(new THREE.TorusGeometry(0.205, 0.052, 9, 26), M.tire, 0, 0, 0, w);
      add(new THREE.TorusGeometry(0.165, 0.016, 7, 24), silver, 0, 0, 0, w);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        ropeBetween(w, [0, 0, 0], [Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0], 0.011, silver);
      }
      const hub = add(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12), engineM, 0, 0, 0, w);
      hub.rotation.x = Math.PI / 2;
      return w;
    };
    g.userData.wheels = [wheel(0.62), wheel(-0.62, 0.93)];
    // curved rear body + leg shield (step-through silhouette)
    prof([[-0.94, 0.66], [-0.90, 0.82], [-0.72, 0.90], [-0.40, 0.90], [-0.14, 0.84],
          [0.02, 0.68], [0.03, 0.46], [-0.20, 0.35], [-0.55, 0.34], [-0.82, 0.44], [-0.92, 0.55]], 0.22, paint);
    // curved side cover swoosh (bebek flank) both faces
    for (const sd of [-1, 1])
      prof([[-0.84, 0.62], [-0.60, 0.80], [-0.28, 0.80], [-0.16, 0.66], [-0.40, 0.52], [-0.72, 0.52]],
        0.02, paintPale, sd * 0.12);
    prof([[0.30, 0.38], [0.52, 0.42], [0.60, 0.68], [0.56, 0.98], [0.42, 1.04],
          [0.32, 0.82], [0.27, 0.58]], 0.28, paint);
    prof([[0.34, 0.50], [0.50, 0.54], [0.54, 0.78], [0.50, 0.94], [0.40, 0.96],
          [0.34, 0.76]], 0.30, cream); // faded cream leg-shield inset
    // low floorboard / step-through deck
    add(box(0.52, 0.055, 0.36), dark, 0.14, 0.335, 0, g);
    add(box(0.46, 0.03, 0.30), engineM, 0.14, 0.375, 0, g);
    // long flat worn seat + rear rack + tail light
    prof([[-0.90, 0.895], [-0.82, 0.945], [-0.20, 0.93], [-0.04, 0.895], [-0.20, 0.86], [-0.80, 0.86]], 0.18, seatM); // slim tapered seat
    add(box(0.30, 0.035, 0.30), silver, -0.86, 0.90, 0, g);
    for (const sd of [-1, 1]) ropeBetween(g, [-0.98, 0.88, sd * 0.13], [-0.74, 0.88, sd * 0.13], 0.014, silver);
    add(box(0.07, 0.11, 0.16), toon({ color: '#a03a34' }), -0.93, 0.74, 0, g);
    add(box(0.03, 0.16, 0.22), cream, -0.94, 0.56, 0, g); // old plate
    // engine, chain cover, rusty low exhaust
    add(box(0.42, 0.30, 0.30), engineM, -0.12, 0.34, 0, g);
    const chain = add(box(0.62, 0.13, 0.05), paintPale, -0.40, 0.34, -0.17, g); chain.rotation.z = 0.03;
    const muff = add(new THREE.CylinderGeometry(0.055, 0.065, 0.62, 12), rust, -0.42, 0.30, 0.20, g);
    muff.rotation.z = Math.PI / 2 - 0.05;
    ropeBetween(g, [0.02, 0.30, 0.16], [-0.14, 0.29, 0.20], 0.028, rust);
    // front fork, upright handlebar, mirrors, headlamp
    for (const sd of [-1, 1]) ropeBetween(g, [0.62, 0.27, sd * 0.07], [0.44, 1.02, sd * 0.07], 0.026, silver);
    ropeBetween(g, [0.44, 0.98, 0], [0.36, 1.20, 0], 0.032, dark);
    ropeBetween(g, [0.36, 1.20, -0.34], [0.36, 1.20, 0.34], 0.024, silver);
    for (const sd of [-1, 1]) {
      ropeBetween(g, [0.36, 1.20, sd * 0.24], [0.33, 1.20, sd * 0.38], 0.032, dark); // grips
      ropeBetween(g, [0.36, 1.21, sd * 0.26], [0.30, 1.42, sd * 0.34], 0.013, dark); // mirror stalk
      const mir = add(box(0.035, 0.13, 0.19), dark, 0.29, 1.46, sd * 0.36, g); mir.rotation.y = sd * 0.25;
      add(box(0.012, 0.10, 0.15), silver, 0.27, 1.46, sd * 0.36, g);
    }
    const lamp = add(new THREE.CylinderGeometry(0.095, 0.11, 0.10, 16), cream, 0.55, 1.06, 0, g);
    lamp.rotation.z = Math.PI / 2 - 0.18;
    const lens = add(new THREE.CircleGeometry(0.082, 16), toon({ color: '#f2e3ae' }), 0.605, 1.07, 0, g);
    lens.rotation.y = Math.PI / 2 - 0.18;
    // front wire basket
    const basket = new THREE.Group(); basket.position.set(0.82, 0.80, 0); g.add(basket);
    for (let i = 0; i < 5; i++) // open slat basket (wireframe box read as solid crate)
      add(box(0.02, 0.30, 0.02), silver, 0.17, 0, -0.20 + i * 0.10, basket);
    for (let i = 0; i < 4; i++)
      add(box(0.02, 0.30, 0.02), silver, -0.17 + i * 0.11, 0, 0.22, basket);
    for (const yy of [-0.14, 0, 0.14]) {
      add(box(0.36, 0.02, 0.02), silver, 0, yy, 0.22, basket);
      add(box(0.36, 0.02, 0.02), silver, 0, yy, -0.22, basket);
      add(box(0.02, 0.02, 0.46), silver, 0.17, yy, 0, basket);
    }
    add(box(0.34, 0.03, 0.44), dark, 0, -0.16, 0, basket);
    add(box(0.38, 0.02, 0.03), silver, 0, 0.16, 0.22, basket); add(box(0.38, 0.02, 0.03), silver, 0, 0.16, -0.22, basket); // open rim, no lid
    ropeBetween(g, [0.50, 0.92, -0.16], [0.68, 0.90, -0.16], 0.016, dark);
    ropeBetween(g, [0.50, 0.92, 0.16], [0.68, 0.90, 0.16], 0.016, dark);
    // fenders following the wheels
    const fender = (wx, col) => {
      const f = add(new THREE.TorusGeometry(0.30, 0.045, 8, 22, Math.PI * 0.95), col, wx, 0.28, 0, g);
      f.scale.z = 2.2; f.rotation.z = Math.PI * 0.06; return f;
    };
    fender(0.62, paint); fender(-0.62, paintPale);
    // rust / scuff patches + faded paint blotches
    const patch = (x, y, z, r, mat) => {
      const m = add(new THREE.SphereGeometry(r, 10, 8), mat, x, y, z, g);
      m.scale.set(1.5, 0.75, 0.28); return m;
    };
    patch(-0.72, 0.66, 0.13, 0.075, rust); patch(-0.30, 0.78, 0.13, 0.055, rust);
    patch(0.48, 0.62, 0.16, 0.06, rust); patch(-0.55, 0.50, -0.13, 0.065, paintPale);
    patch(0.40, 0.88, -0.16, 0.05, paintPale); patch(-0.88, 0.80, 0.10, 0.045, rust);
    // side stand, leaning on it (hidden once riding, see worldState)
    g.userData.stand = ropeBetween(g, [-0.02, 0.34, 0.14], [-0.20, 0.015, 0.44], 0.022, dark);
    // exhaust puffs for the ending ride (cycled in worldState)
    g.userData.puffs = [];
    for (let i = 0; i < 5; i++) {
      const pm = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8),
        new THREE.MeshBasicMaterial({ color: '#cfd4d8', transparent: true, opacity: 0 }));
      pm.position.set(-0.98, 0.32, 0.20); pm.visible = false; g.add(pm);
      g.userData.puffs.push(pm);
    }
    g.rotation.order = 'YXZ'; g.rotation.x = 0.065; // lean toward stand
    return g;
  };
  dyn.bebek = bebekMotor(yard, 4.6, 1.6, 0.95); dyn.bebek.rotation.y = 0.12;
  // bought sportbike comes home: parked in yard from 'susah' on, vanishes at midnight IN FRAME
  dyn.sportYard = sportMotor(yard, 3.05, 1.95, '#c0353a', 1.0); dyn.sportYard.rotation.y = -0.85;

  // ---------- map lamaran 3D (v7: Aji — kartu 2D terasa tempelan) ----------
  // Real volumetric folder in the world: rounded covers, spine, paper block
  // poking out the top, label, button+string, dust. Same object planted on
  // the terrace bench (unemployed), carried, then riding in the bebek basket.
  {
    const bench = new THREE.Group(); bench.position.set(-2.32, 0, -2.12); bench.rotation.y = 0.18; yard.add(bench);
    add(box(1.25, 0.09, 0.48), M.wood, 0, 0.44, 0, bench);
    add(box(1.25, 0.07, 0.10), M.wood, 0, 0.82, -0.20, bench); // backrest slat
    for (const lx of [-0.52, 0.52]) {
      add(box(0.09, 0.44, 0.09), M.wood, lx, 0.22, 0.16, bench);
      add(box(0.09, 0.86, 0.09), M.wood, lx, 0.43, -0.20, bench);
    }
    const mf = new THREE.Group(); mf.rotation.order = 'YXZ'; yard.add(mf); dyn.mapFolder = mf;
    const coverF = toon({ color: '#cd9248' }), coverB = toon({ color: '#a97636' }),
      spineM = toon({ color: '#7d5023' }), paperM = toon({ color: '#f1e7cd' }),
      labelM = toon({ color: '#fdfaf0' }), inkM = toon({ color: '#6a6a72' }),
      stampM = toon({ color: '#c23b34' }), dustM = toon({ color: '#d8c49a' });
    const roundedSlab = (w, h, d, r, mat, x, y, z) => {
      const sh = new THREE.Shape(), hw = w / 2, hh = h / 2;
      sh.moveTo(-hw + r, -hh); sh.lineTo(hw - r, -hh); sh.quadraticCurveTo(hw, -hh, hw, -hh + r);
      sh.lineTo(hw, hh - r); sh.quadraticCurveTo(hw, hh, hw - r, hh);
      sh.lineTo(-hw + r, hh); sh.quadraticCurveTo(-hw, hh, -hw, hh - r);
      sh.lineTo(-hw, -hh + r); sh.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true,
        bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, steps: 1 });
      g.translate(0, 0, -d / 2);
      return add(g, mat, x, y, z, mf);
    };
    // origin at folder centre; 0.46 wide x 0.64 tall x ~0.09 thick (A4-ish vs bean)
    roundedSlab(0.46, 0.64, 0.024, 0.035, coverB, 0, 0, -0.032);          // back cover
    roundedSlab(0.415, 0.60, 0.038, 0.02, paperM, 0.012, 0.045, -0.002);  // paper block, pokes out top
    roundedSlab(0.46, 0.64, 0.024, 0.035, coverF, 0, 0, 0.032);           // front cover
    add(box(0.055, 0.64, 0.092), spineM, -0.225, 0, 0, mf);               // spine
    add(box(0.46, 0.035, 0.088), spineM, 0, -0.315, 0, mf);               // bottom edge band
    // paper page lines on the exposed top edge
    for (let i = 0; i < 3; i++) add(box(0.38, 0.006, 0.008), inkM, 0.012, 0.335 - i * 0.014, 0.012 - i * 0.014, mf, { cast: false });
    // white label + typed lines on the front cover
    add(box(0.24, 0.165, 0.008), labelM, -0.02, 0.14, 0.048, mf, { cast: false });
    for (let i = 0; i < 3; i++) add(box(0.155 - i * 0.03, 0.014, 0.004), inkM, -0.035 + i * 0.015, 0.165 - i * 0.04, 0.054, mf, { cast: false });
    // red stamp ring, lower right
    const stamp = add(new THREE.TorusGeometry(0.048, 0.011, 8, 22), stampM, 0.125, -0.17, 0.048, mf, { cast: false });
    add(box(0.055, 0.012, 0.004), stampM, 0.125, -0.17, 0.052, mf, { cast: false });
    // button + string closure (map Indonesia), diagonal across the front
    const btn = (x, y) => { const b = add(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 12), spineM, x, y, 0.052, mf); b.rotation.x = Math.PI / 2; };
    btn(0.10, 0.02); btn(0.10, -0.14);
    ropeBetween(mf, [0.10, 0.02, 0.062], [0.10, -0.14, 0.062], 0.006, dustM);
    ropeBetween(mf, [0.10, 0.02, 0.062], [0.165, -0.06, 0.062], 0.006, dustM);
    ropeBetween(mf, [0.165, -0.06, 0.062], [0.10, -0.14, 0.062], 0.006, dustM);
    ropeBetween(mf, [0.10, 0.02, 0.062], [0.035, -0.06, 0.062], 0.006, dustM);
    ropeBetween(mf, [0.035, -0.06, 0.062], [0.10, -0.14, 0.062], 0.006, dustM);
    // dust / wear patches, matte variation
    const dust = (x, y, z, r) => { const m = add(new THREE.SphereGeometry(r, 10, 8), dustM, x, y, z, mf, { cast: false }); m.scale.set(1.6, 0.8, 0.22); };
    dust(-0.13, -0.24, 0.046, 0.055); dust(0.16, 0.26, 0.046, 0.04); dust(-0.18, 0.05, 0.046, 0.035);
    // soft contact shadow for the planted position (real sun shadow does the rest)
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20),
      new THREE.MeshBasicMaterial({ color: '#1c140e', transparent: true, opacity: 0.24, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.set(-2.26, 0.035, -1.50); blob.scale.set(1.25, 0.75, 1);
    blob.userData.ndSkip = true; blob.renderOrder = 1; yard.add(blob); dyn.mapBlob = blob;
    mf.position.set(-2.26, 0.32, -1.58); mf.rotation.set(-0.30, 0.36, 0.05);
  }
  tree(yard, 18.5, -6, 1.2); tree(yard, 30, -6.5, 1.35);
  // ---------- warung + pasar x=48 ----------
  const pasar = new THREE.Group(); pasar.position.set(48, 0, -3.2); yard.add(pasar);
  const stall = (x, awnCol, signLines) => {
    const g = new THREE.Group(); g.position.set(x, 0, 0); pasar.add(g);
    add(tbox(3.6, 2.5, 2.6, 2.2), M.wallCream, 0, 1.25, -1.7, g);
    const awn = add(box(4.1, 0.14, 2.5), toon({ color: awnCol }), 0, 2.75, -0.15, g); awn.rotation.x = 0.32;
    for (const px of [-1.9, 1.9]) add(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 7), M.wood, px, 1.25, 0.85, g);
    add(box(3.7, 0.85, 1.1), M.wood, 0, 0.55, 0.35, g); // counter
    if (signLines) signPlane(g, textTex(signLines, '#fff8e6', '#7a1f1f', 512, 200, 72), 2.7, 1.05, 0, 3.35, 0.15);
    return g;
  };
  const warung = stall(-3.4, '#2e9e8f', [{ t: 'WARUNG' }]); dyn.warung = warung;
  const sayur = stall(1.2, '#e8a13a', [{ t: 'PASAR' }]);
  const buah = stall(5.4, '#c94a7a', null);
  const vegCols = ['#57a83e', '#e84a4a', '#ffd23e', '#f28a2e', '#7a4a9e'];
  const vr = P.rng(606);
  for (const [gx, gz] of [[-3.4, 0.35], [1.2, 0.35], [5.4, 0.35]]) {
    for (let i = 0; i < 16; i++) {
      const v = add(new THREE.SphereGeometry(0.17 + vr() * 0.1, 9, 7), toon({ color: vegCols[i % 5] }),
        gx - 1.5 + vr() * 3.0, 1.08 + (i > 11 ? 0.3 : 0), gz - 0.25 + vr() * 0.55, pasar);
      v.scale.y = 0.85;
    }
    for (const cx2 of [-1.3, 0, 1.3]) add(box(0.95, 0.5, 0.8), M.crate, gx + cx2, 0.25, 1.55, pasar);
  }
  // hanging sachets row at warung + smoke
  for (let i = 0; i < 9; i++) add(box(0.22, 0.34, 0.03), toon({ color: vegCols[i % 5] }), -5.0 + i * 0.4, 2.15 + Math.sin(i) * 0.03, 0.78, pasar, { cast: false });
  dyn.warungSold = signPlane(pasar, textTex([{ t: 'TERJUAL!', big: 1 }], '#ffd23e', '#7a1f1f', 512, 200, 84),
    3.0, 1.17, -3.4, 1.9, 1.15);
  dyn.warungSold.rotation.z = -0.09;
  tree(yard, 41.5, -6, 1.25); tree(yard, 55.5, -6.5, 1.4); bush(yard, 43, 1.8, 1.0); bush(yard, 54, 2.0, 1.1);
  // ---------- kontrakan x=72 ----------
  const kontrakan = new THREE.Group(); kontrakan.position.set(72, 0, -3.6); yard.add(kontrakan);
  add(tbox(11, 3.4, 4.4, 2.4), M.wallCream, 0, 1.7, -2.2, kontrakan);
  add(box(11.8, 0.28, 6.2), M.genteng, 0, 3.7, -1.4, kontrakan).rotation.x = 0.12;
  signPlane(kontrakan, textTex([{ t: 'KONTRAKAN', big: 1 }], '#2e5aa8', '#ffffff', 640, 200, 80),
    3.9, 1.22, 0, 3.15, 0.25);
  dyn.kontrakanDoors = [];
  for (let i = 0; i < 5; i++) {
    const dx = -4.4 + i * 2.2;
    const door = add(box(1.05, 2.2, 0.12), toon({ color: ['#2e9e8f', '#c94a7a', '#e8a13a', '#4a7ad9', '#57a83e'][i] }), dx, 1.1, 0.06, kontrakan);
    dyn.kontrakanDoors.push(door);
    add(box(0.8, 0.8, 0.1), M.window, dx + 0.75, 2.0, 0.05, kontrakan);
    add(box(1.5, 0.16, 1.0), M.concrete, dx, 0.08, 0.65, kontrakan);
  }
  tree(yard, 65, -6, 1.2); tree(yard, 79.5, -6.5, 1.3);
  // ---------- tanah dijual x=96 ----------
  const tanah = new THREE.Group(); tanah.position.set(96, 0, -2.6); yard.add(tanah);
  const plot = add(new THREE.PlaneGeometry(11, 8), M.dirt, 0, 0.03, -1.5, tanah, { cast: false });
  plot.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 10; i++) add(box(0.13, 1.0, 0.06), M.wood, -5 + i * 1.1, 0.5, 2.2, tanah);
  add(box(10.4, 0.11, 0.05), M.wood, 0, 0.82, 2.22, tanah);
  for (const [tx, tz, ts] of [[-4.2, -3.6, 1.5], [4.4, -4.0, 1.7], [0.5, -5.2, 1.3]]) tree(tanah, tx, tz, ts);
  bush(tanah, -2.5, -1, 1.2); bush(tanah, 2.8, -0.6, 1.0); bush(tanah, 0, -3, 0.9);
  signPlane(tanah, textTex([{ t: 'TANAH DIJUAL', big: 1 }], '#fff8e6', '#7a1f1f', 640, 220, 72),
    3.6, 1.24, 0, 1.75, 2.35);
  add(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 7), M.wood, -1.5, 0.85, 2.3, tanah);
  add(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 7), M.wood, 1.5, 0.85, 2.3, tanah);
  dyn.landSold = signPlane(tanah, textTex([{ t: 'TERJUAL!', big: 1 }], '#ffd23e', '#7a1f1f', 512, 200, 84),
    3.2, 1.25, 0, 1.78, 2.48);
  dyn.landSold.rotation.z = 0.08;
  // neighbour houses filler + trees between sets
  for (const [hx, hz, wall] of [[13, -8.5, M.wallMint], [36, -9, M.wallCream], [61, -8.5, M.wallMint], [85, -9, M.wallCream], [108, -8.5, M.wallMint]]) {
    const h = new THREE.Group(); h.position.set(hx, 0, hz); h.rotation.y = (hx % 3 - 1) * 0.18; yard.add(h);
    add(tbox(5.8, 3.0, 4.4, 2.4), wall, 0, 1.5, 0, h);
    quad(h, [[-3.5, 3.0, 2.6], [3.5, 3.0, 2.6], [3.5, 4.8, 0], [-3.5, 4.8, 0]], M.genteng, 4);
    quad(h, [[3.5, 3.0, -2.6], [-3.5, 3.0, -2.6], [-3.5, 4.8, 0], [3.5, 4.8, 0]], M.genteng, 4);
    add(box(1.0, 2.1, 0.12), M.door, -1.2, 1.05, 2.24, h);
    add(box(1.1, 1.1, 0.1), M.window, 1.3, 1.8, 2.24, h);
  }
  for (const tx of [10, 16, 33, 39, 58, 63, 82, 90, 104, 112]) tree(yard, tx, -5.5 - (tx % 4), 1.05 + (tx % 3) * 0.18);
  puff(yard, 24, 13, -24, 2.6); puff(yard, 52, 14.5, -26, 3.0); puff(yard, 84, 13, -24, 2.7); puff(yard, 2, 12.5, -22, 2.4);
}


// ---- detail pass (referensi Aji: tekstur permukaan + properti penanda padat) ----
{
  const paveTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = '#cbb59a'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = (x + y) % 2 ? '#bfa586' : '#d8c2a4'; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
      g.fillStyle = '#a8906e'; for (let i = 0; i < 14; i++) g.fillRect(x * 64 + 6 + (i * 37) % 50, y * 64 + 6 + (i * 53) % 50, 3, 3); }
    const t = P.tex(c, 8, 5); return t; })();
  const pave = add(new THREE.PlaneGeometry(13, 7.5),
    new THREE.MeshToonMaterial({ gradientMap: grad, map: paveTex }), -0.5, 0.028, -0.6, yard, { cast: false });
  pave.rotation.x = -Math.PI / 2;
  const asphTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = '#4a4d55'; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 900; i++) { g.fillStyle = i % 3 ? '#5a5e68' : '#3c3f47';
      g.fillRect((i * 67) % 512, (i * 41) % 128, 3, 2); }
    g.fillStyle = '#33363e'; g.fillRect(0, 18, 512, 10); g.fillRect(0, 100, 512, 10);
    return P.tex(c, 24, 1); })();
  const asph = add(new THREE.PlaneGeometry(190, 4.6),
    new THREE.MeshToonMaterial({ gradientMap: grad, map: asphTex }), 48, 0.032, 4.9, yard, { cast: false });
  asph.rotation.x = -Math.PI / 2;
  // traffic cones + drums along street
  for (const cx of [5.8, 20.5, 29.5, 42.5, 58.5, 69.5, 92.5]) {
    add(new THREE.ConeGeometry(0.24, 0.62, 12), toon({ color: '#f26a2e' }), cx, 0.31, 3.1, yard);
    add(new THREE.CylinderGeometry(0.17, 0.20, 0.16, 12), toon({ color: '#ffffff' }), cx, 0.34, 3.1, yard);
    add(box(0.55, 0.06, 0.55), toon({ color: '#d9551e' }), cx, 0.03, 3.1, yard);
  }
  for (const [dx, dz, col] of [[-6.8, -3.9, '#2e5aa8'], [40.8, -0.6, '#b8282b'], [64.8, -1.2, '#2e9e8f'], [90.8, -0.8, '#e8a13a']]) {
    add(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 14), toon({ color: col }), dx, 0.48, dz, yard);
    add(new THREE.TorusGeometry(0.34, 0.035, 7, 18), M.iron, dx, 0.72, dz, yard).rotation.x = Math.PI / 2;
  }
  // tiang listrik + kabel melengkung sepanjang jalan
  const poleTops = [];
  for (const px of [-9, 9, 27, 45, 63, 81, 99, 114]) {
    add(new THREE.CylinderGeometry(0.09, 0.13, 6.4, 8), toon({ color: '#6a5a48' }), px, 3.2, -7.6, yard);
    add(box(1.7, 0.12, 0.12), M.wood, px, 5.9, -7.6, yard);
    poleTops.push(px);
  }
  for (let i = 0; i < poleTops.length - 1; i++) for (const off of [-0.7, 0, 0.7]) {
    const a = [poleTops[i] + off, 5.95, -7.6], b = [poleTops[i + 1] + off, 5.95, -7.6];
    const mid = [(a[0] + b[0]) / 2, 5.15, -7.6];
    ropeBetween(yard, a, mid, 0.022, toon({ color: '#2b2622' }));
    ropeBetween(yard, mid, b, 0.022, toon({ color: '#2b2622' }));
  }
  // bendera segitiga warna-warni di pekarangan + pasar
  const flagCols = ['#e84a4a', '#ffd23e', '#3e8ad9', '#57a83e', '#f27bb5'];
  const flagLine = (x0, x1, y, z) => {
    ropeBetween(yard, [x0, y, z], [(x0 + x1) / 2, y - 0.45, z], 0.016, M.rope);
    ropeBetween(yard, [(x0 + x1) / 2, y - 0.45, z], [x1, y, z], 0.016, M.rope);
    for (let i = 0; i < 9; i++) {
      const k = (i + 0.5) / 9, fx = x0 + (x1 - x0) * k, fy = y - Math.sin(k * Math.PI) * 0.45;
      const tri = triFace(yard, 0.32, 0.38, 0, toon({ color: flagCols[i % 5] }));
      tri.position.set(fx, fy - 0.38, z); tri.rotation.z = Math.PI; tri.rotation.y = Math.sin(i * 2.1) * 0.3;
      flagCloths.length; swayers.push(tri);
    }
  };
  flagLine(-6.4, 4.8, 3.9, -1.6); flagLine(43.2, 54.8, 4.1, -0.9); flagLine(20.2, 28.4, 4.3, -0.8);
  // gerobak bakso + payung pasar + etalase warung + galon/tabung gas
  const gerobak = new THREE.Group(); gerobak.position.set(56.8, 0, 0.9); gerobak.rotation.y = -0.35; yard.add(gerobak);
  add(box(1.7, 1.05, 0.95), toon({ color: '#2e9e8f' }), 0, 0.95, 0, gerobak);
  add(box(1.8, 0.1, 1.05), M.iron, 0, 1.52, 0, gerobak);
  add(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 14), M.iron, -0.4, 1.8, 0, gerobak);
  for (const wx of [-0.6, 0.6]) add(new THREE.TorusGeometry(0.3, 0.07, 8, 16), M.tire, wx, 0.3, 0.52, gerobak);
  ropeBetween(gerobak, [0.85, 0.8, -0.3], [1.55, 0.55, -0.3], 0.035, M.wood);
  ropeBetween(gerobak, [0.85, 0.8, 0.3], [1.55, 0.55, 0.3], 0.035, M.wood);
  signPlane(gerobak, textTex([{ t: 'BAKSO' }], '#fff8e6', '#b8282b', 384, 160, 84), 1.25, 0.52, 0, 1.0, 0.5);
  for (const [ux, uz, col] of [[50.6, 1.7, '#e84a4a'], [46.0, 2.0, '#3e8ad9'], [-4.9, 2.6, '#ffd23e']]) {
    add(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 7), M.wood, ux, 1.25, uz, yard);
    const umb = add(new THREE.ConeGeometry(1.55, 0.55, 10), toon({ color: col }), ux, 2.65, uz, yard);
    umb.scale.z = 0.9; swayers.push(umb);
  }
  const etalase = add(box(1.9, 1.25, 0.7),
    new THREE.MeshToonMaterial({ gradientMap: grad, color: '#bfe8ff', transparent: true, opacity: 0.55 }),
    42.6, 0.95, -1.15, yard, { cast: false });
  add(box(2.0, 0.1, 0.8), M.wood, 42.6, 1.62, -1.15, yard);
  for (let i = 0; i < 4; i++) { // galon air
    const gx = 41.2 + (i % 2) * 0.55, gz = -0.35 + Math.floor(i / 2) * 0.55;
    add(new THREE.CylinderGeometry(0.24, 0.27, 0.72, 12),
      new THREE.MeshToonMaterial({ gradientMap: grad, color: '#7fc4e8', transparent: true, opacity: 0.8 }), gx, 0.36, gz, yard);
    add(new THREE.CylinderGeometry(0.09, 0.13, 0.2, 9), toon({ color: '#2e5aa8' }), gx, 0.8, gz, yard);
  }
  for (let i = 0; i < 3; i++) { // tabung gas hijau
    add(new THREE.CylinderGeometry(0.21, 0.21, 0.62, 12), toon({ color: '#3e9e4e' }), 46.9 + i * 0.5, 0.31, -0.5, yard);
    add(new THREE.TorusGeometry(0.11, 0.03, 6, 12), M.iron, 46.9 + i * 0.5, 0.68, -0.5, yard);
  }
  // pot tanaman berderet + ban bekas jadi pot
  for (let i = 0; i < 7; i++) {
    const px = -6.2 + i * 0.85;
    add(new THREE.CylinderGeometry(0.24, 0.18, 0.38, 10), toon({ color: ['#b85c38', '#2e5aa8', '#c94a7a'][i % 3] }), px, 0.19, 2.75, yard);
    bush(yard, px, 2.75, 0.42).position.y = 0.52;
  }
  for (const [bx, bz] of [[7.4, 1.9], [33.5, 1.6], [78.5, 1.8]]) {
    add(new THREE.TorusGeometry(0.42, 0.16, 9, 18), toon({ color: '#e8a13a' }), bx, 0.2, bz, yard).rotation.x = Math.PI / 2;
    bush(yard, bx, bz, 0.55).position.y = 0.45;
  }
  // sepeda sandar di pagar
  const bike = new THREE.Group(); bike.position.set(-7.6, 0, 2.2); bike.rotation.y = 0.5; yard.add(bike);
  for (const wx of [-0.55, 0.55]) add(new THREE.TorusGeometry(0.34, 0.045, 8, 20), M.tire, wx, 0.35, 0, bike);
  ropeBetween(bike, [-0.55, 0.35, 0], [0.05, 0.85, 0], 0.035, toon({ color: '#b8282b' }));
  ropeBetween(bike, [0.05, 0.85, 0], [0.55, 0.35, 0], 0.035, toon({ color: '#b8282b' }));
  ropeBetween(bike, [-0.2, 0.92, 0], [0.05, 0.85, 0], 0.035, M.iron);
  add(box(0.34, 0.08, 0.22), toon({ color: '#5a3a24' }), -0.28, 0.96, 0, bike);
  ropeBetween(bike, [0.5, 1.0, -0.26], [0.5, 1.0, 0.26], 0.03, M.iron);
}

// ---------- cards ----------
const CW = W >= 720 ? 1200 : 600, CH = W >= 720 ? 2000 : 1000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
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
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: W >= 720 ? 4 : 1, type: THREE.HalfFloatType });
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
  // hujan uang state
  if (dyn.moneyRain) {
    const inten = S.moneyRain ?? 0;
    dyn.moneyRain.visible = inten > 0;
    if (inten > 0) for (const b of dyn.rainBills) {
      const k = ((f / 34) * b.userData.sp + b.userData.ph) % 1;
      b.position.y = 8.6 - k * 8.8;
      b.position.x = b.userData.x0 + Math.sin(f * 0.16 + b.userData.rot * 3) * 0.35;
      b.rotation.set(f * 0.14 * b.userData.sp + b.userData.rot, b.userData.rot + f * 0.05, Math.sin(f * 0.2 + b.userData.rot) * 0.7);
      b.visible = b.userData.ph < inten;
    }
  }
  if (dyn.pile) { const ps = (S.pile ?? 1) * (1 - (S.vanish ?? 0)); dyn.pile.visible = ps > 0.02; dyn.pile.scale.setScalar(Math.max(0.02, ps)); }
  if (dyn.paper) { const pv = (S.paper ?? true) && (S.vanish ?? 0) < 0.5; dyn.paper.visible = pv; if (dyn.paperBack) dyn.paperBack.visible = pv; }
  if (dyn.scattered) dyn.scattered.forEach((b) => b.visible = (S.vanish ?? 0) < 0.5);
  if (dyn.sacks) dyn.sacks.forEach((sk) => { const v = 1 - (S.vanish ?? 0); sk.visible = v > 0.05; sk.scale.setScalar(Math.max(0.05, v)); });
  if (dyn.sport) { const v = (S.sport ?? true) ? 1 - (S.vanish ?? 0) : 0; dyn.sport.visible = v > 0.05; dyn.sport.scale.setScalar(1.12 * Math.max(0.05, v)); }
  if (dyn.bebek && S.bebek) {
    const bk = S.bebek;
    dyn.bebek.position.x = bk.x; dyn.bebek.position.z = bk.z;
    dyn.bebek.position.y = bk.riding ? Math.abs(Math.sin(f * 0.9)) * 0.02 : 0; // butut judder
    dyn.bebek.rotation.y = bk.heading;
    dyn.bebek.rotation.x = bk.riding ? Math.sin(f * 0.9) * 0.012 : 0.065; // upright once riding
    if (dyn.bebek.userData.stand) dyn.bebek.userData.stand.visible = !bk.riding;
    if (dyn.bebek.userData.wheels) for (const w of dyn.bebek.userData.wheels)
      w.rotation.z = f >= 1914 ? -(f - 1914) * 0.22 : 0;
    if (dyn.bebek.userData.puffs) dyn.bebek.userData.puffs.forEach((pm, i) => {
      if (f < 1914) { pm.visible = false; return; }
      const k = ((Math.max(0, f - 1914)) / 26 + i / 5) % 1;
      pm.visible = true;
      pm.position.set(-0.98 - k * 0.85, 0.32 + k * 0.30, 0.20 + k * 0.10);
      pm.scale.setScalar(0.6 + k * 1.9);
      pm.material.opacity = 0.42 * (1 - k);
    });
  }

  if (dyn.mapFolder) {
    // 3D map lamaran: planted leaning on the terrace bench (unemployed),
    // carried by the hand (berangkat walk), then in the bebek front basket.
    const mf = dyn.mapFolder, cl01 = (v) => Math.max(0, Math.min(1, v));
    const lp = (a, b, t) => a + (b - a) * t, sm = (t) => { t = cl01(t); return t * t * (3 - 2 * t); };
    if (f >= 384 && f <= 562) {
      mf.visible = true; if (dyn.mapBlob) dyn.mapBlob.visible = true;
      mf.position.set(-2.26, 0.32, -1.58); mf.rotation.set(-0.30, 0.36, 0.05);
    } else if (f >= 1724 && f <= 1950 && S.bebek) {
      mf.visible = true; if (dyn.mapBlob) dyn.mapBlob.visible = false;
      const bk = S.bebek;
      const baskX = bk.x + Math.cos(bk.heading) * 0.78, baskZ = bk.z - Math.sin(bk.heading) * 0.78;
      const basketPos = [baskX, 1.00 + (bk.riding ? Math.abs(Math.sin(f * 0.9)) * 0.02 : 0), baskZ];
      const basketRot = [-0.20, bk.heading + 0.22, Math.sin(f * 0.9) * 0.03];
      if (f < 1827) {
        const wk = sm((f - 1724) / 103), bob = Math.abs(Math.sin(f * 0.55)) * 0.09;
        const ax = lp(-1.7, 3.25, wk), az = lp(0.75, 1.30, wk);
        mf.position.set(ax + 0.40, 0.60 + bob * 0.75, az + 0.27);
        mf.rotation.set(0.10, 0.30, Math.sin(f * 0.55) * 0.10 - 0.04);
      } else {
        const mk = sm((f - 1827) / 19);
        const from = [3.69, 0.62, 1.52], fromRot = [0.10, 0.30, -0.04];
        mf.position.set(lp(from[0], basketPos[0], mk), lp(from[1], basketPos[1], mk) + Math.sin(mk * Math.PI) * 0.22,
          lp(from[2], basketPos[2], mk));
        mf.rotation.set(lp(fromRot[0], basketRot[0], mk), lp(fromRot[1], basketRot[1], mk), lp(fromRot[2], basketRot[2], mk));
      }
    } else { mf.visible = false; if (dyn.mapBlob) dyn.mapBlob.visible = false; }
  }
  if (dyn.roofPatch) { const rv = 1 - (S.vanish ?? 0);
    dyn.roofPatch.visible = !!S.roofNew && rv > 0.05; dyn.roofPatch.scale.setScalar(Math.max(0.05, rv)); }
  if (dyn.sportYard) { const v = f >= 643 ? 1 - (S.vanish ?? 0) : 0;
    dyn.sportYard.visible = v > 0.05; dyn.sportYard.scale.setScalar(Math.max(0.05, v)); }
  // TERJUAL signs vanish on their own word during hilang cutaway (warung word f1632)
  if (dyn.warungSold) { const wv2 = f >= 1632 ? Math.max(0, 1 - (f - 1632) / 29) : 1;
    dyn.warungSold.visible = !!S.soldWarung && wv2 > 0.05;
    dyn.warungSold.scale.setScalar(Math.max(0.05, wv2)); }
  if (dyn.landSold) dyn.landSold.visible = !!S.soldLand && f < 1613;
  if (dyn.nightSky) dyn.nightSky.visible = !!S.night;
  if (dyn.kampungStars && S.night) for (const st of dyn.kampungStars) st.scale.setScalar(0.75 + 0.45 * Math.sin(f * 0.14 + st.userData.ph));
  if (dyn.streetLamps) dyn.streetLamps.forEach((b, i) => b.scale.setScalar(S.night ? 1.5 + Math.sin(f * 0.3 + i * 2) * 0.18 : 0.8));
  if (dyn.cageBird) dyn.cageBird.position.y = -0.18 + Math.abs(Math.sin(f * 0.32)) * 0.09;
  if (dyn.kontrakanDoors) dyn.kontrakanDoors.forEach((d, i) => { d.rotation.y = S.kontrakan ? Math.sin(Math.min(1, Math.max(0, (f - 1205 - i * 7) / 18)) * Math.PI) * 0.85 : 0; });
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


let _meshCache = null;
const swapForNd = (on) => {
  if (!_meshCache) { _meshCache = []; scene.traverse((o) => { if (o.isMesh) _meshCache.push(o); }); }
  for (const o of _meshCache) {
    if (!o.isMesh) continue;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; continue; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; continue; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  }
};

let _cullCache = null;
const cullByCamera = (lookX) => {
  if (!_cullCache) {
    _cullCache = [];
    const v = new THREE.Vector3();
    scene.traverse((o) => {
      if (!o.isMesh || o.userData.nd || o.userData.ndSkip || o === sky) return;
      o.getWorldPosition(v);
      _cullCache.push([o, v.x]);
    });
  }
  for (const [o, x] of _cullCache) o.visible = Math.abs(x - lookX) < 30;
};
window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  cullByCamera(C.look[0]);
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
