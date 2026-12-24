// Animasi pembangunan GBLA — timeline 120 detik mengikuti naskah.
// window.setTime(detik) mengatur semua: kamera, tahap bangunan, properti, cuaca.
// window.renderFrame(frame) untuk render 30 fps.
import * as THREE from 'three';
import { buildStadium } from './main.js';
import { Pen, bodyFront } from './lib/toon.js';

const DUR = 120;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (v) => v * v * (3 - 2 * v);
const ease = (t, a, b) => smooth(seg(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
const sp = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const canvas = document.getElementById('c');
const q = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
const _q = new URLSearchParams(location.search);
const RW = +(_q.get('w') || 1600), RH = +(_q.get('h') || 900);
renderer.setSize(RW, RH, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc7e8);
scene.fog = new THREE.Fog(0x9fc7e8, 250, 560);

const PORTRAIT = RH > RW;
const camera = new THREE.PerspectiveCamera(PORTRAIT ? 52 : 33, RW / RH, 0.5, 1200);

scene.add(new THREE.HemisphereLight(0xdfeaf5, 0x5a5a4a, 1.15));
const sun = new THREE.DirectionalLight(0xfff2df, 2.6);
sun.position.set(90, 130, 55);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -110;
sun.shadow.camera.right = 110;
sun.shadow.camera.top = 110;
sun.shadow.camera.bottom = -110;
sun.shadow.camera.far = 380;
sun.shadow.bias = -0.0004;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xcfe0f2, 0.5);
fill.position.set(-90, 60, -70);
scene.add(fill);

const mat = (opts) => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.02, ...opts });
const box = (w, h, d, color, opts = {}) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat({ color, ...opts }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

// ---------- lingkungan ----------
const env = new THREE.Group();
scene.add(env);

const ground = new THREE.Mesh(new THREE.CircleGeometry(420, 64), mat({ color: 0x8fce62 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.35;
ground.receiveShadow = true;
env.add(ground);

// jalan melingkar
const road = new THREE.Mesh(new THREE.RingGeometry(0.94, 1.0, 96), mat({ color: 0x5a5e66 }));
road.rotation.x = -Math.PI / 2;
road.scale.set(92, 70, 1);
road.position.y = -0.28;
road.receiveShadow = true;
env.add(road);

// pegunungan Bandung di kejauhan
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2 + rnd() * 0.2;
  const r = 380 + rnd() * 80;
  const h = 42 + rnd() * 48;
  const mtn = new THREE.Mesh(
    new THREE.ConeGeometry(85 + rnd() * 60, h, 7),
    mat({ color: 0x5d7d8c, flatShading: true })
  );
  mtn.position.set(Math.cos(a) * r, h / 2 - 4, Math.sin(a) * r);
  env.add(mtn);
}

// pohon-pohon di luar plaza
{
  const trunkG = new THREE.CylinderGeometry(0.22, 0.3, 1.6, 6);
  const leafG = new THREE.ConeGeometry(1.7, 4.2, 8);
  const trunks = new THREE.InstancedMesh(trunkG, mat({ color: 0x6b4a2f }), 240);
  const leaves = new THREE.InstancedMesh(leafG, mat({ color: 0xffffff }), 240);
  const leafCols = [0x2e7d32, 0x43a047, 0x7cb342, 0xc0ca33, 0xfb8c00, 0x388e3c];
  const dummy = new THREE.Object3D();
  let placed = 0;
  while (placed < 240) {
    const a = rnd() * Math.PI * 2;
    const rx = 84 + rnd() * 95, rz = 64 + rnd() * 75;
    const x = Math.cos(a) * rx, z = Math.sin(a) * rz;
    if (Math.abs(z) < 14 && x > 70) continue;
    if (z < -78 && Math.abs(x) < 92) continue; // area parkir utara
    if (x > 104 && Math.abs(z - 8) < 48) continue; // lapangan latihan timur
    if (x < -96 && x > -112) continue; // jalan utama barat
    if (z > 96) continue; // ladang selatan & tol
    const s = 0.8 + rnd() * 0.9;
    dummy.position.set(x, 0.8 * s, z);
    dummy.scale.setScalar(s);
    dummy.rotation.y = rnd() * Math.PI;
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);
    dummy.position.y = (1.6 + 2.1) * s;
    dummy.updateMatrix();
    leaves.setMatrixAt(placed, dummy.matrix);
    leaves.setColorAt(placed, new THREE.Color(leafCols[placed % leafCols.length]));
    placed++;
  }
  leaves.castShadow = true;
  env.add(trunks, leaves);
}


// ---------- lingkungan Gedebage: permukiman, sawah, danau, lampu jalan ----------
function makeHouses(count, rMin, rMax) {
  const g = new THREE.Group();
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(4.4, 2.8, 3.6), mat({ color: 0xf2ead8 }), count);
  const roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(3.4, 1.7, 4), mat({ color: 0xb0533c, flatShading: true }), count);
  const dummy = new THREE.Object3D();
  const wallCols = [0xfff3d6, 0xffe0b2, 0xd6ecfa, 0xffd6d6, 0xe4d5e8, 0xd8f3dc];
  const roofCols = [0xe8641e, 0xb0533c, 0x2f7f7a, 0x8c4a3a, 0x5d6b7a, 0xd84a3a];
  let placed = 0, guard = 0;
  while (placed < count && guard++ < count * 40) {
    const a = rnd() * Math.PI * 2;
    const r = rMin + rnd() * (rMax - rMin);
    const x = Math.cos(a) * r * 1.18, z = Math.sin(a) * r * 0.9;
    if (Math.abs(z) < 16 && x > 80) continue; // koridor jalan masuk timur
    if (z < -78 && Math.abs(x) < 92) continue; // area parkir utara
    if (x > 104 && Math.abs(z - 8) < 48) continue; // lapangan latihan timur
    if (x < -96 && x > -112) continue; // jalan utama barat
    if (z > 96) continue; // ladang selatan & tol
    const sc = 0.8 + rnd() * 0.7;
    dummy.position.set(x, 1.4 * sc, z);
    dummy.rotation.set(0, -a + Math.PI / 2 + (rnd() - 0.5) * 0.5, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    walls.setMatrixAt(placed, dummy.matrix);
    walls.setColorAt(placed, new THREE.Color(wallCols[placed % wallCols.length]));
    dummy.position.y = (2.8 + 0.85) * sc;
    dummy.rotation.y += Math.PI / 4;
    dummy.scale.set(sc * 1.15, sc, sc * 0.95);
    dummy.updateMatrix();
    roofs.setMatrixAt(placed, dummy.matrix);
    roofs.setColorAt(placed, new THREE.Color(roofCols[placed % roofCols.length]));
    placed++;
  }
  walls.castShadow = roofs.castShadow = true;
  g.add(walls, roofs);
  return g;
}
const housesOld = makeHouses(36, 128, 185); // kampung lama, selalu ada di kejauhan
const housesNew = makeHouses(70, 104, 150); // kawasan tumbuh setelah stadion berdiri
env.add(housesOld, housesNew);
// petak sawah di barat daya
{
  const cols = [0x8fbf5a, 0xa8cc6a, 0x7db356, 0xc9d977, 0x9cc46a];
  for (let i = 0; i < 14; i++) {
    const w = 16 + rnd() * 18, d = 11 + rnd() * 12;
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat({ color: cols[i % cols.length] }));
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = (rnd() - 0.5) * 0.35;
    patch.position.set(-118 - rnd() * 55, -0.3 + i * 0.004, 42 + rnd() * 62);
    patch.receiveShadow = true;
    env.add(patch);
  }
}
// danau kecil di tenggara, sisa cekungan danau purba
{
  const lake = new THREE.Mesh(new THREE.CircleGeometry(26, 40), mat({ color: 0x6fb3d9 }));
  lake.rotation.x = -Math.PI / 2;
  lake.scale.set(1.35, 0.8, 1);
  lake.position.set(138, -0.26, 74);
  env.add(lake);
}
// lampu jalan mengelilingi jalan stadion
{
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 5.2, 6), mat({ color: 0x9aa2ab }), 28);
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.42, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8 }), 28
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const x = Math.cos(a) * 95.5, z = Math.sin(a) * 72.5;
    dummy.position.set(x, 2.6, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 5.35;
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  }
  env.add(poles, bulbs);
}
// mobil lalu-lalang di jalan melingkar (beat akhir & hook)
const cars = [];
{
  const cols = [0xd84a3a, 0x3a6fd8, 0xf2f2f2, 0xf7c948, 0x3a3f47, 0x7ac74f];
  for (let i = 0; i < 6; i++) {
    const car = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.0, 1.7), mat({ color: cols[i] }));
    body.position.y = 0.75;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 1.55), mat({ color: 0x2b3440 }));
    cabin.position.set(-0.15, 1.6, 0);
    body.castShadow = cabin.castShadow = true;
    car.add(body, cabin);
    env.add(car);
    cars.push(car);
  }
}
function updateEnv(t, hook) {
  const grow = hook ? 1 : ease(t, 90, 104);
  housesNew.visible = grow > 0.01;
  housesNew.scale.setScalar(Math.max(grow, 0.001));
  const siteK = hook ? 1 : ease(t, 88, 100);
  siteGroup.visible = siteK > 0.01;
  siteGroup.position.y = -2.5 * (1 - siteK);
  const drive = hook || t > 100;
  bus.visible = drive;
  if (drive) {
    const a = 2.2 + t * 0.1;
    bus.position.set(Math.cos(a) * 90, 0, Math.sin(a) * 68.5);
    bus.rotation.y = -a - Math.PI / 2;
  }
  tollCars.forEach((car, i) => {
    car.visible = drive;
    if (!drive) return;
    const dir = i % 2 ? -1 : 1;
    const lane = dir > 0 ? 4.2 : -4.2;
    const u = ((t * 14 * dir + i * 57) % 340 + 340) % 340 - 170;
    const ca = Math.cos(0.42), sa = Math.sin(0.42);
    car.position.set(120 + u * ca - lane * sa, 0, 205 - u * sa - lane * ca);
    car.rotation.y = 0.42 + (dir > 0 ? 0 : Math.PI);
  });
  cars.forEach((car, i) => {
    car.visible = drive;
    if (!drive) return;
    const dir = i % 2 ? -1 : 1;
    const a = i * 1.05 + t * 0.14 * dir;
    const rx = dir > 0 ? 90 : 93.5, rz = dir > 0 ? 68.5 : 71;
    car.position.set(Math.cos(a) * rx, 0, Math.sin(a) * rz);
    car.rotation.y = Math.atan2(-Math.sin(a) * rz * dir, Math.cos(a) * rx * dir) * -1 + (dir > 0 ? 0 : Math.PI);
  });
}


// ---------- kawasan GBLA: plaza, parkir, lapangan latihan, helipad, tol ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// plaza paving krem + trotoar + median + marka jalan lingkar
{
  const plaza = new THREE.Mesh(new THREE.RingGeometry(0.86, 0.945, 96), mat({ color: 0xf0e2c4 }));
  plaza.rotation.x = -Math.PI / 2; plaza.scale.set(92, 70, 1); plaza.position.y = -0.3;
  plaza.receiveShadow = true;
  const median = new THREE.Mesh(new THREE.RingGeometry(0.965, 0.978, 96), mat({ color: 0x7cb342 }));
  median.rotation.x = -Math.PI / 2; median.scale.set(92, 70, 1); median.position.y = -0.24;
  env.add(plaza, median);
  const dashG = new THREE.BoxGeometry(3.2, 0.06, 0.45);
  const dashes = new THREE.InstancedMesh(dashG, mat({ color: 0xffffff }), 56);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 89.5, -0.2, Math.sin(a) * 67.8);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dashes.setMatrixAt(i, dummy.matrix);
  }
  env.add(dashes);
}
const siteGroup = new THREE.Group(); // muncul di akhir pembangunan
env.add(siteGroup);
{
  // parkir luas utara bermarka kuning/putih (Gerbang Biru)
  const parkTex = canvasTex(1024, 384, (ctx, w, h) => {
    ctx.fillStyle = '#666b72'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f7c948'; ctx.lineWidth = 4;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 26; i++) {
      ctx.strokeRect(14 + i * 39, 16 + r * 92, 34, 74);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 26; i++) ctx.fillRect(14 + i * 39, 182, 20, 5);
  });
  const parking = new THREE.Mesh(new THREE.PlaneGeometry(168, 62),
    new THREE.MeshStandardMaterial({ map: parkTex, roughness: 0.95 }));
  parking.rotation.x = -Math.PI / 2;
  parking.position.set(0, -0.27, -112);
  parking.receiveShadow = true;
  siteGroup.add(parking);
  // mobil parkir warna-warni
  const carCols = [0xd84a3a, 0x3a6fd8, 0xf2f2f2, 0xf7c948, 0x3a3f47, 0x7ac74f, 0xe8641e];
  const parked = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 1.1, 1.7), mat({ color: 0xffffff }), 90);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 90; i++) {
    const row = Math.floor(rnd() * 4), col = Math.floor(rnd() * 26);
    dummy.position.set(-79 + col * 6.35, 0.55, -134 + row * 14.8);
    dummy.rotation.set(0, Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    parked.setMatrixAt(i, dummy.matrix);
    parked.setColorAt(i, new THREE.Color(carCols[i % carCols.length]));
  }
  parked.castShadow = true;
  siteGroup.add(parked);
  // helipad hitam H kuning
  const heliTex = canvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#22262b'; ctx.beginPath(); ctx.arc(128, 128, 126, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f7c948'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(128, 128, 108, 0, 7); ctx.stroke();
    ctx.fillStyle = '#f7c948'; ctx.font = 'bold 130px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('H', 128, 134);
  });
  const heli = new THREE.Mesh(new THREE.CircleGeometry(11, 36),
    new THREE.MeshStandardMaterial({ map: heliTex, transparent: true, roughness: 0.9 }));
  heli.rotation.x = -Math.PI / 2;
  heli.position.set(58, -0.2, -112);
  siteGroup.add(heli);
  // lapangan latihan timur, rumput kotak-kotak
  const trainTex = canvasTex(512, 768, (ctx, w, h) => {
    for (let y = 0; y < 12; y++) for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#66bb4a' : '#57a83e';
      ctx.fillRect(x * w / 8, y * h / 12, w / 8, h / 12);
    }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.beginPath(); ctx.moveTo(24, h / 2); ctx.lineTo(w - 24, h / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 62, 0, 7); ctx.stroke();
    ctx.strokeRect(w / 2 - 110, 24, 220, 110);
    ctx.strokeRect(w / 2 - 110, h - 134, 220, 110);
  });
  const training = new THREE.Mesh(new THREE.PlaneGeometry(52, 78),
    new THREE.MeshStandardMaterial({ map: trainTex, roughness: 0.95 }));
  training.rotation.x = -Math.PI / 2;
  training.position.set(138, -0.26, 8);
  training.receiveShadow = true;
  siteGroup.add(training);
  // kolam turquoise barat laut
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), mat({ color: 0x35b6c9 }));
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(-128, -0.25, -118);
  siteGroup.add(pond);
}
// permukiman grid barat (Cempaka Arum) + jalan utama Jl. Sor GBLA
{
  const roadMain = new THREE.Mesh(new THREE.PlaneGeometry(13, 330), mat({ color: 0x5a5e66 }));
  roadMain.rotation.x = -Math.PI / 2;
  roadMain.position.set(-104, -0.27, 0);
  roadMain.receiveShadow = true;
  env.add(roadMain);
  const dashG = new THREE.BoxGeometry(0.45, 0.06, 3.4);
  const dashes = new THREE.InstancedMesh(dashG, mat({ color: 0xffffff }), 44);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 44; i++) {
    dummy.position.set(-104, -0.2, -160 + i * 7.4);
    dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dashes.setMatrixAt(i, dummy.matrix);
  }
  env.add(dashes);
  // rumah grid rapat
  const rows = 9, cols = 7, count = rows * cols;
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(6.4, 3.2, 5.2), mat({ color: 0xffffff }), count);
  const roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(4.8, 2.0, 4), mat({ color: 0xffffff, flatShading: true }), count);
  const wallCols = [0xfff3d6, 0xffe0b2, 0xd6ecfa, 0xffd6d6, 0xd8f3dc];
  const roofCols = [0xe8641e, 0xb0533c, 0x2f7f7a, 0xd84a3a, 0x8c4a3a];
  let i = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = -126 - c * 11.5, z = -88 + r * 21 + (c % 2) * 4;
    dummy.position.set(x, 1.6, z);
    dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    walls.setMatrixAt(i, dummy.matrix);
    walls.setColorAt(i, new THREE.Color(wallCols[i % wallCols.length]));
    dummy.position.y = 4.2;
    dummy.rotation.y = Math.PI / 4;
    dummy.scale.set(1.1, 1, 0.92);
    dummy.updateMatrix();
    roofs.setMatrixAt(i, dummy.matrix);
    roofs.setColorAt(i, new THREE.Color(roofCols[i % roofCols.length]));
    i++;
  }
  walls.castShadow = roofs.castShadow = true;
  env.add(walls, roofs);
  // masjid barat laut: kubah + menara
  const mosque = new THREE.Group();
  const mBase = new THREE.Mesh(new THREE.BoxGeometry(15, 6, 12), mat({ color: 0xf7f3e8 }));
  mBase.position.y = 3;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.4, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    mat({ color: 0x2f9e7a }));
  dome.position.y = 6;
  const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 17, 10), mat({ color: 0xf7f3e8 }));
  minaret.position.set(9.5, 8.5, 0);
  const mTop = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.4, 10), mat({ color: 0x2f9e7a }));
  mTop.position.set(9.5, 18.6, 0);
  mBase.castShadow = dome.castShadow = minaret.castShadow = true;
  mosque.add(mBase, dome, minaret, mTop);
  mosque.position.set(-118, 0, -104);
  env.add(mosque);
}
// ladang/sawah selatan + jalan tol diagonal tenggara
const tollCars = [];
{
  const cols = [0xa8cc6a, 0xc9b977, 0x8fbf5a, 0xb59a63, 0x7db356, 0xd6c98a];
  for (let i = 0; i < 22; i++) {
    const w = 22 + rnd() * 26, d = 16 + rnd() * 20;
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat({ color: cols[i % cols.length] }));
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(-70 + rnd() * 230, -0.31 + i * 0.003, 112 + rnd() * 78);
    patch.receiveShadow = true;
    env.add(patch);
  }
  const toll = new THREE.Group();
  const tollRoad = new THREE.Mesh(new THREE.PlaneGeometry(340, 17), mat({ color: 0x4e5258 }));
  tollRoad.rotation.x = -Math.PI / 2;
  const tollMedian = new THREE.Mesh(new THREE.PlaneGeometry(340, 2.4), mat({ color: 0x35b65a }));
  tollMedian.rotation.x = -Math.PI / 2;
  tollMedian.position.y = 0.04;
  toll.add(tollRoad, tollMedian);
  toll.position.set(120, -0.24, 205);
  toll.rotation.y = 0.42;
  env.add(toll);
  const cols2 = [0xd84a3a, 0x3a6fd8, 0xf2f2f2, 0xf7c948, 0x7ac74f, 0xe8641e];
  for (let i = 0; i < 6; i++) {
    const car = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 1.7), mat({ color: cols2[i] }));
    body.position.y = 0.75;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 1.55), mat({ color: 0x2b3440 }));
    cabin.position.set(-0.15, 1.6, 0);
    body.castShadow = cabin.castShadow = true;
    car.add(body, cabin);
    env.add(car);
    tollCars.push(car);
  }
}
// gedung pastel latar utara-timur, jendela menyala
{
  const winTex = canvasTex(128, 256, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.clearRect(0, 0, w, h);
    for (let y = 0; y < 12; y++) for (let x = 0; x < 5; x++) {
      ctx.fillStyle = rnd() > 0.45 ? '#ffe9a8' : 'rgba(70,90,110,0.85)';
      ctx.fillRect(10 + x * 24, 12 + y * 20, 14, 12);
    }
  });
  const cols = [0xa8c8e8, 0xf2c4a0, 0xf0e2c4, 0xb8c4cc, 0xd8b8d8];
  for (let i = 0; i < 12; i++) {
    const hgt = 22 + rnd() * 30, wid = 13 + rnd() * 9;
    const b = new THREE.Mesh(new THREE.BoxGeometry(wid, hgt, wid),
      new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.9 }));
    const a = -0.5 + i * 0.16;
    b.position.set(Math.sin(a) * 265, hgt / 2, -Math.cos(a) * 235);
    b.castShadow = true;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(wid * 0.92, hgt * 0.94),
      new THREE.MeshBasicMaterial({ map: winTex, transparent: true }));
    win.position.set(b.position.x, hgt / 2, b.position.z + wid / 2 + 0.06);
    env.add(b, win);
  }
}
// bus mini di jalan lingkar
const bus = new THREE.Group();
{
  const body = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.6, 2.6), mat({ color: 0x1d4fd8 }));
  body.position.y = 1.7;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(8.55, 0.8, 2.65), mat({ color: 0xf7c948 }));
  stripe.position.y = 2.2;
  body.castShadow = true;
  bus.add(body, stripe);
  env.add(bus);
}

// ---------- lahan rawa Gedebage ----------
const swamp = new THREE.Group();
scene.add(swamp);
{
  const land = new THREE.Mesh(new THREE.CircleGeometry(1, 72), mat({ color: 0x8a9455 }));
  land.rotation.x = -Math.PI / 2;
  land.scale.set(74, 54, 1);
  land.position.y = -0.12;
  land.receiveShadow = true;
  swamp.add(land);
  // genangan air
  for (let i = 0; i < 16; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
    const puddle = new THREE.Mesh(
      new THREE.CircleGeometry(3 + rnd() * 7, 24),
      mat({ color: 0x6fa8c8, roughness: 0.15, metalness: 0.35 })
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.scale.y = 0.55;
    puddle.position.set(Math.cos(a) * r * 58, -0.05, Math.sin(a) * r * 42);
    swamp.add(puddle);
  }
  // alang-alang
  const reedG = new THREE.ConeGeometry(0.32, 2.4, 5);
  const reeds = new THREE.InstancedMesh(reedG, mat({ color: 0x9aa855 }), 260);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 260; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
    dummy.position.set(Math.cos(a) * r * 66, 1.0, Math.sin(a) * r * 48);
    dummy.scale.setScalar(0.7 + rnd() * 0.9);
    dummy.rotation.set((rnd() - 0.5) * 0.25, 0, (rnd() - 0.5) * 0.25);
    dummy.updateMatrix();
    reeds.setMatrixAt(i, dummy.matrix);
  }
  swamp.add(reeds);
  // patok survei + garis ukur
  const stakeMat = mat({ color: 0xe8e2d2 });
  const lineMat = new THREE.LineBasicMaterial({ color: 0xff5533 });
  const corners = [[-52, -36], [52, -36], [52, 36], [-52, 36]];
  for (const [x, z] of corners) {
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.6, 6), stakeMat);
    stake.position.set(x, 1.3, z);
    swamp.add(stake);
    const flag = box(1.5, 0.8, 0.06, 0xff5533);
    flag.position.set(x + 0.75, 2.3, z);
    swamp.add(flag);
  }
  const pts = corners.map(([x, z]) => new THREE.Vector3(x, 2.45, z));
  pts.push(pts[0].clone());
  swamp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
}

// panel penampang tanah miring seperti galian, berlabel lapisan + kedalaman
const soilPanel = new THREE.Group();
{
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 460;
  const x = c.getContext('2d');
  const layers = [
    ['#6d8f4e', 0.07, 'RUMPUT'], ['#8a6b48', 0.16, 'TANAH'],
    ['#a08b62', 0.24, 'LEMPUNG LUNAK'], ['#7d7466', 0.24, 'LEMPUNG DANAU PURBA'],
    ['#4c463f', 0.29, 'TANAH KERAS'],
  ];
  let yy = 0;
  x.font = 'bold 34px Arial';
  for (const [color, frac, label] of layers) {
    const h = frac * 460;
    x.fillStyle = color;
    x.fillRect(0, yy, 1024, h);
    x.fillStyle = 'rgba(255,255,255,0.92)';
    x.fillText(label, 28, yy + h / 2 + 12);
    yy += h;
  }
  // garis air tanah
  x.fillStyle = '#4d94c4';
  x.fillRect(0, 460 * 0.47, 1024, 8);
  x.fillStyle = '#dff2ff';
  x.fillText('AIR TANAH', 28, 460 * 0.47 - 14);
  // panah kedalaman 30 meter di kanan
  x.strokeStyle = '#ffffff';
  x.lineWidth = 7;
  x.beginPath(); x.moveTo(950, 16); x.lineTo(950, 444); x.stroke();
  x.beginPath(); x.moveTo(928, 420); x.lineTo(950, 448); x.lineTo(972, 420); x.stroke();
  x.fillStyle = '#ffffff';
  x.font = 'bold 44px Arial';
  x.save();
  x.translate(905, 250); x.rotate(-Math.PI / 2);
  x.textAlign = 'center';
  x.fillText('30 METER', 0, 0);
  x.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 21.5),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })
  );
  face.position.z = 1.05;
  const back = box(48, 21.5, 2, 0x5a4a38);
  soilPanel.add(back, face);
  soilPanel.position.set(-6, 9.5, 42);
  soilPanel.rotation.set(-0.46, 0.22, 0);
}
scene.add(soilPanel);

// pipa drainase vertikal (PVD)
const PVD_N = 130;
const pvd = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.34, 0.34, 13, 8),
  mat({ color: 0xf2f4f6, roughness: 0.5 }),
  PVD_N
);
pvd.castShadow = true;
const pvdPos = [];
{
  let i = 0;
  for (let gx = -6; gx <= 6 && i < PVD_N; gx++) {
    for (let gz = -4; gz <= 4 && i < PVD_N; gz++) {
      const x = gx * 9.5 + (gz % 2) * 4;
      const z = gz * 9.5;
      if ((x / 62) ** 2 + (z / 44) ** 2 > 1) continue;
      pvdPos.push([x, z, rnd()]);
      i++;
    }
  }
  while (pvdPos.length < PVD_N) pvdPos.push([0, 0, 1]);
}
scene.add(pvd);

// lembaran geotextile
const geotextile = new THREE.Mesh(
  new THREE.PlaneGeometry(122, 86),
  mat({ color: 0xe9e6da, side: THREE.DoubleSide })
);
geotextile.rotation.x = -Math.PI / 2;
geotextile.position.y = 0.22;
geotextile.receiveShadow = true;
scene.add(geotextile);

// timbunan tanah urug
const fillMound = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, 1, 72), mat({ color: 0x9c8461 }));
fillMound.scale.set(70, 1, 50);
fillMound.position.y = -0.5;
fillMound.receiveShadow = true;
scene.add(fillMound);

// ---------- stadion + jendela pembangunan tiap bagian ----------
const stadium = buildStadium();
scene.add(stadium);
const parts = stadium.userData.parts;
const partHome = new Map();
for (const [name, obj] of Object.entries(parts)) {
  partHome.set(name, obj.position.clone());
}
// [mulai, selesai, cara muncul: naik | turun | skala]
const BUILD = {
  frontWall: [65, 69, 'naik'], lowerTier: [67, 72, 'naik'], walkway: [71, 74, 'naik'],
  upperTier: [73, 78, 'naik'], backWall: [77, 80, 'naik'],
  facade: [74, 80, 'naik'], vip: [80, 83, 'naik'], scoreboard: [81, 84, 'naik'],
  trussL: [80, 84, 'turun'], trussR: [80, 84, 'turun'],
  roof: [83, 89, 'turun'],
  innerApron: [88, 91, 'naik'], apron: [88, 91, 'naik'],
  track: [89, 92, 'naik'], trackExtFar: [89, 92, 'naik'], trackExtNear: [89, 92, 'naik'],
  pitch: [90, 93, 'naik'], goalL: [92, 94, 'naik'], goalR: [92, 94, 'naik'],
  plaza: [88, 93, 'naik'],
};
for (let i = 0; i < 10; i++) BUILD['entry' + i] = [78 + i * 0.4, 82 + i * 0.4, 'naik'];

// kolom-kolom struktur yang naik duluan
const columns = new THREE.Group();
{
  const colG = new THREE.BoxGeometry(1.1, 1, 1.1);
  const cols = new THREE.InstancedMesh(colG, mat({ color: 0xd8dde2 }), 44);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 44; i++) {
    const t = (i / 44) * Math.PI * 2;
    dummy.position.set(sp(Math.cos(t), 0.72) * 61, 5.5, sp(Math.sin(t), 0.72) * 43);
    dummy.scale.set(1.3, 11, 1.3);
    dummy.rotation.y = -t;
    dummy.updateMatrix();
    cols.setMatrixAt(i, dummy.matrix);
  }
  cols.castShadow = true;
  columns.add(cols);
}
scene.add(columns);


// ---------- pondasi & struktur ----------
const foundation = new THREE.Group();
scene.add(foundation);
const pilePos = [];
for (const [a, b, n] of [[59, 42, 40], [49, 34.5, 32]]) {
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    pilePos.push([sp(Math.cos(t), 0.72) * a, sp(Math.sin(t), 0.72) * b, rnd()]);
  }
}
const piles = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.55, 0.55, 9, 10),
  mat({ color: 0xb9c0c7 }), pilePos.length
);
piles.castShadow = true;
foundation.add(piles);
const caps = new THREE.InstancedMesh(
  new THREE.BoxGeometry(2.6, 1.3, 2.6),
  mat({ color: 0xd3d8dd }), pilePos.length
);
caps.castShadow = true;
foundation.add(caps);
function ringBeam(a, b, y, tube, color) {
  const pts = [];
  for (let i = 0; i < 72; i++) {
    const t = (i / 72) * Math.PI * 2;
    pts.push(new THREE.Vector3(sp(Math.cos(t), 0.72) * a, y, sp(Math.sin(t), 0.72) * b));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 144, tube, 8, true), mat({ color }));
  mesh.castShadow = true;
  return mesh;
}
const beamLow = ringBeam(59, 42, 1.5, 0.85, 0xd3d8dd);
const beamMid = ringBeam(54, 38, 10.6, 0.7, 0xc7ced6);
foundation.add(beamLow, beamMid);
// balok miring penopang tribun atas
const rakers = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1.0, 13, 1.0), mat({ color: 0xc7ced6 }), 40
);
{
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    const x = sp(Math.cos(t), 0.72) * 54, z = sp(Math.sin(t), 0.72) * 38;
    dummy.position.set(x, 8.2, z);
    dummy.rotation.set(Math.sin(t) * 0.62, 0, -Math.cos(t) * 0.62);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rakers.setMatrixAt(i, dummy.matrix);
  }
}
rakers.castShadow = true;
foundation.add(rakers);

// ---------- crane, truk, ekskavator ----------
function makeCrane(color) {
  const g = new THREE.Group();
  const mast = box(1.4, 34, 1.4, color);
  mast.position.y = 17;
  g.add(mast);
  const jib = new THREE.Group();
  jib.position.y = 34;
  const arm = box(30, 1.1, 1.1, color);
  arm.position.x = 12;
  jib.add(arm);
  const counter = box(8, 1.6, 1.6, 0x555b61);
  counter.position.x = -6;
  jib.add(counter);
  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 16, 4),
    mat({ color: 0x33383d })
  );
  cable.position.set(24, -8, 0);
  jib.add(cable);
  const load = box(4.5, 2.2, 2.2, 0xd8dde2);
  load.position.set(24, -17, 0);
  jib.add(load);
  g.add(jib);
  g.userData.jib = jib;
  g.userData.load = load;
  g.userData.cable = cable;
  return g;
}
const crane1 = makeCrane(0xf2b01e);
crane1.position.set(-58, 0, -34);
const crane2 = makeCrane(0xe8641e);
crane2.position.set(60, 0, 30);
scene.add(crane1, crane2);

function makeTruck(color) {
  const g = new THREE.Group();
  const bed = box(6.4, 1.9, 2.6, color);
  bed.position.y = 1.7;
  g.add(bed);
  const cab = box(2.0, 1.9, 2.5, 0xeef1f4);
  cab.position.set(4.1, 1.65, 0);
  g.add(cab);
  const wheelG = new THREE.CylinderGeometry(0.62, 0.62, 0.4, 12);
  const wheelM = mat({ color: 0x22262a });
  for (const [x, z] of [[-2.2, 1.25], [-2.2, -1.25], [2.6, 1.25], [2.6, -1.25], [4.3, 1.25], [4.3, -1.25]]) {
    const w = new THREE.Mesh(wheelG, wheelM);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.62, z);
    g.add(w);
  }
  return g;
}
const trucks = [makeTruck(0xd8542e), makeTruck(0x2e6fd8), makeTruck(0x3f9142), makeTruck(0xf2b01e)];
trucks.forEach((t) => scene.add(t));

const excavator = new THREE.Group();
{
  const base = box(4.6, 1.4, 3.0, 0x3a3f45);
  base.position.y = 0.9;
  excavator.add(base);
  const body = box(3.6, 1.9, 2.7, 0xf2b01e);
  body.position.y = 2.6;
  excavator.add(body);
  const armPivot = new THREE.Group();
  armPivot.position.set(1.7, 3.2, 0);
  const arm = box(5.2, 0.8, 0.8, 0xf2b01e);
  arm.position.x = 2.4;
  armPivot.add(arm);
  const bucket = box(1.5, 1.1, 1.6, 0x555b61);
  bucket.position.set(5.1, -0.7, 0);
  armPivot.add(bucket);
  excavator.add(armPivot);
  excavator.userData.arm = armPivot;
  excavator.position.set(-34, 0, 30);
  excavator.rotation.y = 0.7;
}
scene.add(excavator);

// ---------- papan nama / polling ----------
function signTexture(title, lines, accent) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 512;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#14213d';
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, 988, 476);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px Arial';
  const words = title.split('\n');
  words.forEach((w, i) => ctx.fillText(w, 512, 150 + i * 105));
  ctx.font = `bold ${PORTRAIT ? 56 : 54}px Arial`;
  lines.forEach((ln, i) => {
    ctx.fillStyle = ln.color || '#ffd94d';
    ctx.fillText(ln.text, 512, 150 + words.length * 105 + 30 + i * 72);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const signTexA = signTexture('GELORA\nROSADA?', [{ text: 'usul nama stadion', color: '#9fb6d8' }], '#8a94a6');
const signTexB = signTexture('GELORA BANDUNG\nLAUTAN API', [
  { text: 'polling SMS warga: 83,3%', color: '#ffd94d' },
], '#ffd94d');
const sign = new THREE.Group();
{
  const boardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(34, 17, 1),
    mat({ map: signTexA, roughness: 0.6 })
  );
  boardMesh.position.y = 13;
  sign.add(boardMesh);
  sign.userData.board = boardMesh;
  for (const sx of [-1, 1]) {
    const leg = box(1.2, 9, 1.2, 0x555b61);
    leg.position.set(sx * 12, 2.5, 0);
    sign.add(leg);
  }
  sign.position.set(0, 0, 63);
}
scene.add(sign);

// ---------- hujan & penonton ----------
const RAIN_N = 2600;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(RAIN_N * 3);
const rainSeed = new Float32Array(RAIN_N);
for (let i = 0; i < RAIN_N; i++) {
  rainPos[i * 3] = (rnd() - 0.5) * 190;
  rainPos[i * 3 + 1] = rnd() * 46;
  rainPos[i * 3 + 2] = (rnd() - 0.5) * 150;
  rainSeed[i] = rnd();
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({
  color: 0xd8ecfa, size: 0.95, transparent: true, opacity: 0,
}));
scene.add(rain);

const CROWD_N = 7000;
const crowdGeo = new THREE.BufferGeometry();
{
  const pos = new Float32Array(CROWD_N * 3);
  const col = new Float32Array(CROWD_N * 3);
  const blues = [[0.10, 0.25, 0.75], [0.15, 0.35, 0.95], [0.05, 0.15, 0.55], [0.9, 0.92, 0.95], [0.95, 0.8, 0.2]];
  for (let i = 0; i < CROWD_N; i++) {
    const t = rnd() * Math.PI * 2;
    const upper = rnd() > 0.45;
    const k = rnd();
    const a = upper ? lerp(51.5, 58.5, k) : lerp(41.5, 48, k);
    const b = upper ? lerp(36.5, 41, k) : lerp(29.5, 33.6, k);
    const y = upper ? lerp(11, 19, k) : lerp(2.6, 9.2, k);
    pos[i * 3] = sp(Math.cos(t), 0.68) * a;
    pos[i * 3 + 1] = y + 0.55;
    pos[i * 3 + 2] = sp(Math.sin(t), 0.68) * b;
    const c = blues[Math.floor(rnd() * (rnd() > 0.82 ? blues.length : 3))];
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
  }
  crowdGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  crowdGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
const crowd = new THREE.Points(crowdGeo, new THREE.PointsMaterial({
  size: 1.15, vertexColors: true, transparent: true, opacity: 0,
}));
scene.add(crowd);

// bendera biru di tepi atap (final)
const flags = new THREE.Group();
for (let i = 0; i < 18; i++) {
  const t = (i / 18) * Math.PI * 2;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.4, 5), mat({ color: 0xd8dde2 }));
  const x = sp(Math.cos(t), 0.72) * 57, z = sp(Math.sin(t), 0.72) * 39.5;
  pole.position.set(x, 25.4, z);
  flags.add(pole);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.5),
    mat({ color: 0x1d4fd8, side: THREE.DoubleSide })
  );
  flag.position.set(x + 1.3, 26.9, z);
  flag.userData.phase = i * 0.7;
  flags.add(flag);
}
scene.add(flags);


// ---------- karakter cartoon-short-kit (kartu bean-head) ----------
const WORKER = (v) => ({
  jacket: ['#e8641e', '#f08a2c', '#d8542e'][v % 3], pants: '#3b3f52',
  boots: '#2b211c', hat: 'cap', cap: '#f7c948',
  skin: ['#ffe2c2', '#f5c9a0', '#c99067', '#ecd0b6'][v % 4],
});
const SURVEYOR = { jacket: '#2f7f7a', pants: '#3b3f52', boots: '#2b211c', hat: 'cap', cap: '#f4f1ea', skin: '#f5c9a0' };
const BOBOTOH = (v) => ({
  jacket: ['#1d4fd8', '#2e6fd8', '#173a8f'][v % 3], pants: '#2b3040',
  boots: '#f4f1ea', hat: 'cap', cap: '#1d4fd8',
  skin: ['#ffe2c2', '#f5c9a0', '#c99067', '#ecd0b6'][v % 4],
});
const cardGeo = new THREE.PlaneGeometry(3.3, 5.5);
cardGeo.translate(0, 2.75, 0);
class CastCard {
  constructor() {
    this.c = document.createElement('canvas');
    this.c.width = 384; this.c.height = 640;
    this.g = this.c.getContext('2d');
    this.t = new THREE.CanvasTexture(this.c);
    this.t.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({
      map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true,
    }));
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5,
    });
    this.blob = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 20),
      new THREE.MeshBasicMaterial({ color: 0x1c2416, transparent: true, opacity: 0.28, depthWrite: false })
    );
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.scale.y = 0.55;
    scene.add(this.mesh, this.blob);
    this.key = '';
  }
  draw(key, outfit, opts) {
    if (key === this.key) return;
    this.key = key;
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 384, 640);
    g.setTransform(384 / 600, 0, 0, 640 / 1000, 0, 0);
    bodyFront(new Pen(g), outfit, opts);
    this.t.needsUpdate = true;
  }
}
const castCards = Array.from({ length: 16 }, () => new CastCard());
function actorsAt(t, hook) {
  const list = [];
  if (hook || t > 103) {
    // Bobotoh jalan masuk di plaza depan
    for (let i = 0; i < 8; i++) {
      const a = -0.9 + i * 0.26 + Math.sin(t * 0.11 + i) * 0.05;
      const r = 1 - ((t * 0.018 + i * 0.13) % 0.35);
      list.push({
        outfit: BOBOTOH(i), mode: 'stroll', phase: t * 0.55 + i * 0.7, seed: i + 2,
        x: Math.sin(a) * 74 * r, y: 0, z: Math.cos(a) * 56 * r, expr: 'grin',
      });
    }
    return list;
  }
  if (t > 11 && t < 42) {
    // surveyor di lahan rawa
    list.push({ outfit: SURVEYOR, mode: 'stand', phase: 0, seed: 5, x: -30, y: 0, z: 26, expr: 'neutral' });
    list.push({
      outfit: WORKER(1), mode: 'stroll', phase: t * 0.5, seed: 7,
      x: -44 + ((t * 1.6) % 52), y: 0, z: 34, expr: 'neutral',
    });
  }
  if (t > 55 && t < 93) {
    // pekerja jalan keliling pondasi / plaza
    for (let i = 0; i < 10; i++) {
      const dir = i % 2 ? -1 : 1;
      const a = i * 0.63 + t * 0.045 * dir;
      const ra = 67 + (i % 3) * 4.5, rb = 49 + (i % 3) * 3.5;
      list.push({
        outfit: WORKER(i), mode: i % 3 ? 'stroll' : 'march', phase: t * 0.6 + i * 0.9, seed: i + 3,
        x: Math.cos(a) * ra, y: 0, z: Math.sin(a) * rb,
        flip: dir < 0, expr: i % 4 === 0 ? 'smile' : 'neutral',
      });
    }
    // dua pekerja berdiri mengawasi di dekat pondasi
    list.push({ outfit: WORKER(2), mode: 'stand', phase: 0, seed: 9, x: 38, y: 0, z: 40, expr: 'neutral' });
    list.push({ outfit: SURVEYOR, mode: 'stand', phase: 0, seed: 4, x: -52, y: 0, z: 22, expr: 'neutral' });
  }
  return list;
}
function drawCast(t, hook) {
  const list = actorsAt(t, hook);
  castCards.forEach((card, i) => {
    const a = list[i];
    card.mesh.visible = card.blob.visible = !!a;
    if (!a) return;
    const phaseQ = Math.round(a.phase * 8) / 8;
    card.draw(
      [a.outfit.jacket, a.outfit.cap, a.mode, phaseQ, a.expr, a.seed].join('|'),
      a.outfit,
      { mode: a.mode, phase: phaseQ, expr: a.expr, seed: a.seed }
    );
    card.mesh.position.set(a.x, a.y, a.z);
    card.mesh.scale.set(a.flip ? -1 : 1, 1, 1);
    card.mesh.rotation.y = Math.atan2(camera.position.x - a.x, camera.position.z - a.z);
    card.blob.position.set(a.x, a.y + 0.06, a.z);
  });
}

// ---------- kamera & langit per beat ----------
// [detik, azimuth, elevasi, jarak, lookY, lookX, lookZ]
// Gerakan bervariasi: sapuan lebar, push-in dekat, sudut rendah, top-down.
const CAM = [
  [0, -72, 17, 214, 4, 0, 0], [4, -38, 25, 148, 4, 0, 0],
  [8, -8, 39, 118, 2, 0, 0],
  [12, -82, 10, 122, 2, -10, 0], [18, -30, 13, 92, 2, 0, 6],
  [24, 22, 31, 162, 3, 0, 0],
  [30, 18, 14, 96, 8, -6, 20], [36, 12, 46, 192, 0, 0, 0],
  [42, -62, 16, 108, 2, 0, 0], [48, -14, 8, 74, 3, 6, 4],
  [55, 36, 29, 172, 3, 0, 0],
  [60, 72, 17, 102, 3, 10, 0], [66, 18, 11, 88, 5, 0, 8],
  [72, -36, 25, 138, 5, 0, 0], [78, -78, 31, 166, 5, 0, 0],
  [84, -18, 41, 148, 6, 0, 0], [90, 26, 19, 128, 3, 0, 0],
  [94, 0, 10, 152, 9, 0, 10], [98, 0, 15, 108, 9, 0, 12],
  [103, -32, 23, 176, 5, 0, 0], [108, 32, 15, 138, 4, 0, 0],
  [113, 68, 31, 192, 3, 0, 0], [117, 8, 23, 148, 3, 0, 0],
  [120, -42, 33, 164, 3, 0, 0],
];
const SKY = [
  [0, 0xa8d8f0, 2.7], [22, 0xb0dcf2, 2.7], [32, 0xf2c48d, 2.2],
  [58, 0xa8d8f0, 2.7], [96, 0xf5b97e, 2.3], [104, 0x77879a, 1.25],
  [110, 0x8fa5ba, 1.6], [114, 0xa8d8f0, 2.7], [120, 0x9fd2f2, 2.8],
];
function keyLerp(keys, t, idx) {
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, t1] = [keys[i][0], keys[i + 1][0]];
    if (t >= t0 && t <= t1) return lerp(keys[i][idx], keys[i + 1][idx], smooth((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][idx];
}
const skyColor = new THREE.Color();
const skyA = new THREE.Color();
const skyB = new THREE.Color();
function skyAt(t) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [t0, t1] = [SKY[i][0], SKY[i + 1][0]];
    if (t >= t0 && t <= t1) {
      skyA.setHex(SKY[i][1]);
      skyB.setHex(SKY[i + 1][1]);
      skyColor.lerpColors(skyA, skyB, smooth((t - t0) / (t1 - t0)));
      return [skyColor, lerp(SKY[i][2], SKY[i + 1][2], (t - t0) / (t1 - t0))];
    }
  }
  skyColor.setHex(SKY[SKY.length - 1][1]);
  return [skyColor, SKY[SKY.length - 1][2]];
}


// ---------- subtitle karaoke (diminta Aji; timing dikunci ke VO nanti) ----------
const PHRASES = ["Stadion ini dibangun di atas bekas danau purba.", "Dan hampir saja, namanya bukan GBLA.", "Dulu, Persib main di Stadion Siliwangi yang sudah tua dan sempit.", "Bandung butuh rumah baru.", "Tahun 2008, Wali Kota Dada Rosada janji bangun stadion megah bertaraf internasional.", "Lokasinya dipilih di Gedebage, Bandung timur.", "Masalahnya, tanah di sana bukan tanah biasa.", "Gedebage ada di cekungan Danau Purba Bandung.", "Di bawahnya, tanah lempung lunak tebalnya sampai tiga puluh meter.", "Kalau asal cor beton, stadionnya bisa pelan-pelan ambles.", "Jadi sebelum bangunannya berdiri, tanahnya harus dijinakkan dulu.", "Pekerja memasang pipa drainase vertikal sedalam dua puluh meter, berjajar rapat, lalu melapisinya dengan geotextile.", "Tujuannya, air di dalam tanah dipaksa keluar, supaya tanahnya padat dan kuat menahan beban.", "Lapangannya pun dibuat lebih tinggi dari tanah aslinya.", "Pembangunan mulai Oktober 2009, dikerjakan PT Adhi Karya.", "Awalnya, anggaran cuma dua ratus tujuh puluh delapan miliar rupiah.", "Tapi di tengah jalan, biayanya membengkak hampir dua kali lipat, jadi sekitar lima ratus empat puluh lima miliar.", "Target selesai pun molor.", "Lalu muncul drama lain: namanya apa?", "Ada usulan Gelora Rosada, dari nama wali kotanya.", "Bobotoh menolak.", "Stadion ini milik warga, bukan monumen pribadi.", "Akhirnya dibuat polling SMS.", "Hasilnya telak.", "Delapan puluh tiga persen warga memilih satu nama: Gelora Bandung Lautan Api, mengenang peristiwa 24 Maret 1946, saat warga membakar Bandung agar tidak jatuh ke tangan penjajah.", "Tanggal 10 Mei 2013, di bawah guyuran hujan, stadion ini akhirnya diresmikan.", "Kapasitasnya sekitar tiga puluh delapan ribu penonton, dan tribunnya beratap.", "Tapi ceritanya belum selesai.", "Bertahun-tahun stadion ini lebih sering jadi bahan perdebatan daripada kandang yang hidup, sampai akhirnya Persib benar-benar pulang dan menjadikannya rumah.", "Dari bekas danau purba, dari tanah yang nyaris menelan bangunannya sendiri, berdirilah rumah Persib.", "Dan setiap kali Bobotoh memenuhi tribun, lautan api itu berubah jadi lautan biru."];
let phraseTiming = [{"start": 0.0, "end": 3.208, "text": "Stadion ini dibangun di atas bekas danau purba."}, {"start": 4.043, "end": 5.157, "text": "Dan hampir saja,"}, {"start": 5.298, "end": 6.433, "text": "namanya bukan GBLA."}, {"start": 8.01, "end": 8.371, "text": "Dulu,"}, {"start": 8.583, "end": 11.639, "text": "Persib main di Stadion Siliwangi yang sudah tua dan sempit."}, {"start": 12.206, "end": 14.188, "text": "Bandung butuh rumah baru."}, {"start": 15.064, "end": 16.174, "text": "Tahun 2008,"}, {"start": 16.445, "end": 20.827, "text": "Wali Kota Dada Rosada janji bangun stadion megah bertaraf internasional."}, {"start": 21.588, "end": 23.128, "text": "Lokasinya dipilih di Gedebage,"}, {"start": 23.339, "end": 24.037, "text": "Bandung timur."}, {"start": 25.216, "end": 26.005, "text": "Masalahnya,"}, {"start": 26.231, "end": 27.727, "text": "tanah di sana bukan tanah biasa."}, {"start": 28.421, "end": 31.078, "text": "Gedebage ada di cekungan Danau Purba Bandung."}, {"start": 31.739, "end": 32.375, "text": "Di bawahnya,"}, {"start": 32.858, "end": 35.698, "text": "tanah lempung lunak tebalnya sampai tiga puluh meter."}, {"start": 36.732, "end": 37.875, "text": "Kalau asal cor beton,"}, {"start": 38.138, "end": 39.849, "text": "stadionnya bisa pelan-pelan ambles."}, {"start": 40.8, "end": 42.502, "text": "Jadi sebelum bangunannya berdiri,"}, {"start": 42.826, "end": 44.27, "text": "tanahnya harus dijinakkan dulu."}, {"start": 45.1, "end": 48.7, "text": "Pekerja memasang pipa drainase vertikal sedalam dua puluh meter,"}, {"start": 49.002, "end": 49.771, "text": "berjajar rapat,"}, {"start": 50.335, "end": 52.319, "text": "lalu melapisinya dengan geotextile."}, {"start": 53.134, "end": 53.69, "text": "Tujuannya,"}, {"start": 54.026, "end": 56.032, "text": "air di dalam tanah dipaksa keluar,"}, {"start": 56.385, "end": 58.766, "text": "supaya tanahnya padat dan kuat menahan beban."}, {"start": 59.558, "end": 62.356, "text": "Lapangannya pun dibuat lebih tinggi dari tanah aslinya."}, {"start": 63.549, "end": 65.755, "text": "Pembangunan mulai Oktober 2009,"}, {"start": 66.114, "end": 67.409, "text": "dikerjakan PT Adhi Karya."}, {"start": 68.201, "end": 68.794, "text": "Awalnya,"}, {"start": 68.92, "end": 71.57, "text": "anggaran cuma dua ratus tujuh puluh delapan miliar rupiah."}, {"start": 72.391, "end": 73.348, "text": "Tapi di tengah jalan,"}, {"start": 73.506, "end": 75.962, "text": "biayanya membengkak hampir dua kali lipat,"}, {"start": 76.336, "end": 78.688, "text": "jadi sekitar lima ratus empat puluh lima miliar."}, {"start": 79.313, "end": 80.518, "text": "Target selesai pun molor."}, {"start": 81.547, "end": 83.182, "text": "Lalu muncul drama lain:"}, {"start": 83.814, "end": 84.515, "text": "namanya apa?"}, {"start": 85.328, "end": 87.308, "text": "Ada usulan Gelora Rosada,"}, {"start": 87.678, "end": 88.722, "text": "dari nama wali kotanya."}, {"start": 89.441, "end": 90.248, "text": "Bobotoh menolak."}, {"start": 90.703, "end": 92.025, "text": "Stadion ini milik warga,"}, {"start": 92.27, "end": 93.362, "text": "bukan monumen pribadi."}, {"start": 94.277, "end": 96.112, "text": "Akhirnya dibuat polling SMS."}, {"start": 96.655, "end": 97.514, "text": "Hasilnya telak."}, {"start": 98.093, "end": 101.002, "text": "Delapan puluh tiga persen warga memilih satu nama:"}, {"start": 101.638, "end": 103.55, "text": "Gelora Bandung Lautan Api,"}, {"start": 104.297, "end": 106.934, "text": "mengenang peristiwa 24 Maret 1946,"}, {"start": 107.422, "end": 111.078, "text": "saat warga membakar Bandung agar tidak jatuh ke tangan penjajah."}, {"start": 112.217, "end": 114.124, "text": "Tanggal 10 Mei 2013,"}, {"start": 114.256, "end": 115.435, "text": "di bawah guyuran hujan,"}, {"start": 115.848, "end": 117.671, "text": "stadion ini akhirnya diresmikan."}, {"start": 118.415, "end": 121.046, "text": "Kapasitasnya sekitar tiga puluh delapan ribu penonton,"}, {"start": 121.205, "end": 122.244, "text": "dan tribunnya beratap."}, {"start": 123.627, "end": 124.953, "text": "Tapi ceritanya belum selesai."}, {"start": 125.406, "end": 131.476, "text": "Bertahun-tahun stadion ini lebih sering jadi bahan perdebatan daripada kandang yang hidup,"}, {"start": 131.672, "end": 134.509, "text": "sampai akhirnya Persib benar-benar pulang dan menjadikannya rumah."}, {"start": 135.054, "end": 136.794, "text": "Dari bekas danau purba,"}, {"start": 137.4, "end": 140.364, "text": "dari tanah yang nyaris menelan bangunannya sendiri,"}, {"start": 140.847, "end": 142.551, "text": "berdirilah rumah Persib."}, {"start": 143.414, "end": 145.819, "text": "Dan setiap kali Bobotoh memenuhi tribun,"}, {"start": 145.99, "end": 148.8, "text": "lautan api itu berubah jadi lautan biru."}]; // timing frasa asli VO (timing.py)
window.setPhraseTiming = (timing) => { phraseTiming = timing; };
function phraseAt(t) {
  if (phraseTiming) {
    const i = phraseTiming.findIndex((p) => t >= p.start && t < p.end);
    if (i < 0) return null;
    const p = phraseTiming[i];
    return { text: p.text, k: (t - p.start) / (p.end - p.start) };
  }
  // patokan sementara: sebanding jumlah kata sepanjang DUR
  const total = PHRASES.reduce((n, p) => n + p.split(' ').length, 0);
  let acc = 0;
  for (const p of PHRASES) {
    const dur = DUR * p.split(' ').length / total;
    if (t < acc + dur) return { text: p, k: (t - acc) / dur };
    acc += dur;
  }
  return null;
}
const subCanvas = document.createElement('canvas');
const SW = PORTRAIT ? 900 : 1600, SH = PORTRAIT ? 1600 : 900;
subCanvas.width = SW; subCanvas.height = SH;
const subCtx = subCanvas.getContext('2d');
const subTex = new THREE.CanvasTexture(subCanvas);
subTex.colorSpace = THREE.SRGBColorSpace;
const subPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 10 * (RW / RH), 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 10),
  new THREE.MeshBasicMaterial({ map: subTex, transparent: true, depthTest: false, depthWrite: false })
);
subPlane.position.z = -10;
subPlane.renderOrder = 99;
camera.add(subPlane);
scene.add(camera);

// kata penting popup: muncul membesar pas kata itu diucapkan VO
const POPUPS = [ // [mulai, selesai, teks, warna latar]
  [1.9, 3.6, 'DANAU PURBA', '#1d4fd8'],
  [5.6, 7.6, 'GBLA?', '#e8641e'],
  [21.8, 24.4, 'GEDEBAGE', '#2f7f7a'],
  [33.8, 36.2, 'LEMPUNG 30 METER', '#8c5a2b'],
  [50.6, 52.8, 'GEOTEXTILE', '#2f7f7a'],
  [63.8, 66.2, 'OKTOBER 2009', '#1d4fd8'],
  [76.6, 79.4, 'RP545 MILIAR', '#c0392b'],
  [85.6, 88.6, 'GELORA ROSADA?', '#e8641e'],
  [98.4, 101.2, '83% WARGA MEMILIH', '#1d4fd8'],
  [101.8, 104.6, 'GELORA BANDUNG LAUTAN API', '#1d4fd8'],
  [112.5, 115.2, '10 MEI 2013', '#5d6b7a'],
  [119.2, 121.8, '38.000 PENONTON', '#1d4fd8'],
  [145.2, 148.8, 'LAUTAN BIRU', '#1d4fd8'],
];
function drawPopup(ctx, t) {
  const p = POPUPS.find(([a, b]) => t >= a && t < b);
  if (!p) return false;
  const [a, b, text, bg] = p;
  const age = t - a;
  const pop = Math.min(1, age / 0.28);
  const back = 1 + 2.2 * Math.pow(pop - 1, 3) + 1.2 * Math.pow(pop - 1, 2); // easeOutBack-ish
  const scale = 0.4 + 0.6 * back;
  const fade = Math.min(1, (b - t) / 0.35);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(SW / 2, PORTRAIT ? 230 : 150);
  ctx.rotate(-0.02);
  ctx.scale(scale, scale);
  ctx.font = `bold ${PORTRAIT ? 54 : 64}px Arial`;
  const w = ctx.measureText(text).width + 72;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -52, w, 104, 26);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 4);
  ctx.restore();
  return true;
}

let subKey = '';
function drawSubtitle(t) {
  const cur = phraseAt(t);
  const popupActive = POPUPS.some(([a, b]) => t >= a && t < b);
  const key = (cur ? cur.text + '|' + Math.floor(cur.k * cur.text.split(' ').length) : '')
    + (popupActive ? '|' + Math.round(t * 30) : '');
  if (key === subKey) return;
  subKey = key;
  const ctx = subCtx;
  ctx.clearRect(0, 0, SW, SH);
  if (cur) {
    const words = cur.text.split(' ');
    const active = Math.min(words.length - 1, Math.floor(cur.k * words.length));
    // pecah jadi baris maks 7 kata, tampilkan jendela di sekitar kata aktif
    const lines = [];
    const perLine = PORTRAIT ? 4 : 7;
    for (let i = 0; i < words.length; i += perLine) lines.push(words.slice(i, i + perLine));
    const lineIdx = Math.floor(active / perLine);
    const show = lines.slice(Math.max(0, lineIdx - 0), lineIdx + 2);
    ctx.font = `bold ${PORTRAIT ? 56 : 54}px Arial`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    show.forEach((line, li) => {
      const widths = line.map((w) => ctx.measureText(w + ' ').width);
      const totalW = widths.reduce((a, b) => a + b, 0);
      let x = SW / 2 - totalW / 2;
      const y = (PORTRAIT ? SH - 300 : 790) + li * 72 - (show.length - 1) * 36;
      line.forEach((w, wi) => {
        const globalIdx = (Math.max(0, lineIdx) + li) * perLine + wi;
        ctx.lineWidth = 10;
        ctx.strokeStyle = 'rgba(10,14,24,0.92)';
        ctx.strokeText(w, x, y);
        ctx.fillStyle = globalIdx === active ? '#ffd94d' : '#ffffff';
        ctx.fillText(w, x, y);
        x += widths[wi];
      });
    });
  }
  drawPopup(ctx, t);
  subTex.needsUpdate = true;
}

// ---------- timeline ----------
const dummy = new THREE.Object3D();
const VO_DUR = 148.8;
const TIME_MAP = [ // [detik VO, detik animasi] dikunci ke frasa narasi
  [0, 0], [6.4, 9], [24, 24], [40, 40], [62.4, 55],
  [80.5, 94], [111, 103], [122, 110], [148.8, 120],
];
function mapTime(rt) {
  for (let i = 1; i < TIME_MAP.length; i++) {
    const [x1, y1] = TIME_MAP[i - 1], [x2, y2] = TIME_MAP[i];
    if (rt <= x2) return y1 + (y2 - y1) * (rt - x1) / (x2 - x1);
  }
  return DUR;
}
function setTime(rt) {
  rt = Math.min(VO_DUR, Math.max(0, rt));
  const t = mapTime(rt);
  const hook = t < 10; // pembuka: stadion jadi, lalu mundur ke lahan kosong

  // bagian stadion
  for (const [name, obj] of Object.entries(parts)) {
    const home = partHome.get(name);
    if (hook) {
      obj.visible = true;
      obj.position.copy(home);
      continue;
    }
    const win = BUILD[name];
    if (!win) { obj.visible = true; obj.position.copy(home); continue; }
    const raw = seg(t, win[0], win[1]);
    const k = 1 - Math.pow(1 - raw, 3); // ease-out cepat di awal
    const settle = raw > 0.75 && raw < 1 ? Math.sin((raw - 0.75) / 0.25 * Math.PI) * 0.35 : 0;
    obj.visible = raw > 0;
    obj.position.copy(home);
    if (win[2] === 'naik') obj.position.y = home.y - (1 - k) * 13 + settle;
    if (win[2] === 'turun') obj.position.y = home.y + (1 - k) * 17 - settle;
  }
  columns.visible = !hook && t > 62 && t < 86;
  if (columns.visible) columns.position.y = -11 * Math.pow(1 - seg(t, 61, 64.5), 3);
  // pondasi: pancang turun, pile cap muncul, balok cincin, balok miring
  foundation.visible = !hook && t > 56;
  if (foundation.visible) {
    const pileK = seg(t, 56, 60);
    const capK = seg(t, 58.5, 61.5);
    for (let i = 0; i < pilePos.length; i++) {
      const [x, z, delay] = pilePos[i];
      const k = clamp01(pileK * 1.7 - delay * 0.7);
      const bounce = k >= 1 ? Math.abs(Math.sin((pileK * 1.7 - delay * 0.7 - 1) * 14)) * Math.max(0, 0.5 - (pileK * 1.7 - delay * 0.7 - 1)) : 0;
      dummy.position.set(x, lerp(13, -2.6, k * k) + bounce, z);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      piles.setMatrixAt(i, dummy.matrix);
      const ck = clamp01(capK * 1.7 - delay * 0.7);
      const pop = ck <= 0 ? 0.001 : 1 + Math.sin(Math.min(1, ck) * Math.PI) * 0.25;
      dummy.position.set(x, lerp(-1.2, 0.85, 1 - Math.pow(1 - ck, 3)), z);
      dummy.scale.setScalar(Math.max(ck, 0.001) * pop);
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
    }
    piles.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    beamLow.visible = t > 59.5;
    beamLow.position.y = -3.2 * Math.pow(1 - seg(t, 59.5, 62), 3);
    beamMid.visible = t > 69;
    beamMid.position.y = -11 * Math.pow(1 - seg(t, 69, 71.5), 3);
    rakers.visible = t > 71 && t < 88;
    if (rakers.visible) rakers.position.y = -13 * Math.pow(1 - seg(t, 71, 73.5), 3);
  }

  // lahan rawa -> geotextile -> timbunan -> plaza
  swamp.visible = !hook && t < 60;
  if (swamp.visible) swamp.position.y = -1.6 * ease(t, 54, 60);
  soilPanel.visible = !hook && t > 23 && t < 44;
  if (soilPanel.visible) {
    const k = ease(t, 23, 27) * (1 - ease(t, 40, 44));
    soilPanel.position.y = 9.5 - (1 - k) * 16;
  }
  const pvdK = hook ? 0 : seg(t, 40, 50);
  pvd.visible = pvdK > 0 && t < 62;
  if (pvd.visible) {
    for (let i = 0; i < PVD_N; i++) {
      const [x, z, delay] = pvdPos[i];
      const k = clamp01(pvdK * 1.35 - delay * 0.35);
      dummy.position.set(x, lerp(15, 0.4, smooth(k)), z);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pvd.setMatrixAt(i, dummy.matrix);
    }
    pvd.instanceMatrix.needsUpdate = true;
  }
  const geoK = hook ? 0 : ease(t, 49, 56);
  geotextile.visible = geoK > 0 && t < 63;
  geotextile.scale.set(Math.max(geoK, 0.001), 1, 1);
  const fillK = hook ? 0 : ease(t, 53, 60);
  fillMound.visible = fillK > 0 && t < 68;
  fillMound.scale.y = Math.max(fillK * 1.7, 0.001);
  fillMound.position.y = -0.5 + fillK * 0.85;

  // alat berat
  const workK = hook ? 0 : ease(t, 56, 60) * (1 - ease(t, 88, 92));
  crane1.visible = crane2.visible = workK > 0;
  if (workK > 0) {
    crane1.userData.jib.rotation.y = t * 0.22;
    crane2.userData.jib.rotation.y = -t * 0.17 + 2;
    const bob = Math.sin(t * 0.9) * 2.4;
    crane1.userData.load.position.y = -17 + bob;
    crane1.userData.cable.scale.y = 1 - bob / 16;
    crane2.userData.load.position.y = -17 - bob;
    crane2.userData.cable.scale.y = 1 + bob / 16;
  }
  excavator.visible = !hook && t > 20 && t < 58;
  if (excavator.visible) {
    excavator.userData.arm.rotation.z = -0.25 + Math.sin(t * 1.4) * 0.3;
    excavator.rotation.y = 0.7 + Math.sin(t * 0.35) * 0.5;
  }
  trucks.forEach((truck, i) => {
    const active = (!hook && t > 56 && t < 92) || t > 112;
    truck.visible = active;
    if (!active) return;
    const a = t * 0.055 * (i % 2 ? -1 : 1) + i * 1.7;
    const x = Math.cos(a) * 88, z = Math.sin(a) * 66;
    truck.position.set(x, 0, z);
    truck.rotation.y = -a + (i % 2 ? Math.PI : 0);
  });

  // papan nama: usulan -> hasil polling
  const signK = hook ? 0 : ease(t, 93, 95.5) * (1 - ease(t, 101, 103.5));
  sign.visible = signK > 0;
  if (sign.visible) {
    sign.position.y = -24 * (1 - signK);
    const won = t >= 97.5;
    const boardMesh = sign.userData.board;
    const tex = won ? signTexB : signTexA;
    if (boardMesh.material.map !== tex) {
      boardMesh.material.map = tex;
      boardMesh.material.needsUpdate = true;
    }
    const pop = won ? 1 + Math.max(0, 0.12 - (t - 97.5) * 0.08) : 1;
    sign.scale.setScalar(pop);
  }

  // hujan peresmian + penonton + bendera
  const rainK = ease(t, 102, 105) * (1 - ease(t, 109, 112));
  rain.material.opacity = rainK * 0.9;
  rain.visible = rainK > 0;
  if (rain.visible) {
    const pos = rainGeo.attributes.position;
    for (let i = 0; i < RAIN_N; i++) {
      pos.array[i * 3 + 1] = 46 - ((rainSeed[i] * 46 + t * 34) % 46);
    }
    pos.needsUpdate = true;
  }
  crowd.material.opacity = hook ? 0.9 : ease(t, 104, 112);
  crowd.visible = crowd.material.opacity > 0;
  flags.visible = hook || t > 110;
  if (flags.visible) {
    flags.children.forEach((f) => {
      if (f.userData.phase !== undefined) f.rotation.y = Math.sin(t * 3.2 + f.userData.phase) * 0.45;
    });
  }

  // kamera & langit
  const az = THREE.MathUtils.degToRad(keyLerp(CAM, t, 1) + Math.sin(t * 0.45) * 1.4);
  const el = THREE.MathUtils.degToRad(keyLerp(CAM, t, 2) + Math.sin(t * 0.33 + 1) * 0.8);
  const dist = keyLerp(CAM, t, 3) * (PORTRAIT ? 1.42 : 1) * (1 + Math.sin(t * 0.28) * 0.012);
  const lookY = keyLerp(CAM, t, 4);
  const lookX = keyLerp(CAM, t, 5);
  const lookZ = keyLerp(CAM, t, 6);
  camera.position.set(
    lookX + Math.sin(az) * Math.cos(el) * dist,
    Math.sin(el) * dist,
    lookZ + Math.cos(az) * Math.cos(el) * dist
  );
  camera.lookAt(lookX, lookY, lookZ);
  drawCast(t, hook);
  updateEnv(t, hook);
  drawSubtitle(rt);
  const [sky, sunI] = skyAt(t);
  scene.background.copy(sky);
  scene.fog.color.copy(sky);
  sun.intensity = sunI;
}

window.setTime = setTime;
window.duration = VO_DUR;
window.renderFrame = (frame) => {
  if (frame !== undefined && frame !== null) setTime(frame / 30);
  renderer.render(scene, camera);
};

setTime(parseFloat(q.get('t') ?? '120'));
renderer.render(scene, camera);
window.ready = true;
