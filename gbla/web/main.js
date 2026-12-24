// GBLA procedural — dibangun dari kode, bukan model orang.
// Tiap bagian terpisah (plaza, fasad, tribun bawah/atas, atap, lintasan,
// lapangan) supaya nanti bisa dianimasikan tahap pembangunan per bagian.
import * as THREE from 'three';

// ---------- util ----------
const sp = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p); // superellipse

// Permukaan cincin: profil = [{a (semi sumbu x), b (semi sumbu z), y, p}]
// diputar mengelilingi sumbu Y. UV: u = keliling, v = sepanjang profil.
function ringSurface(profile, seg = 220, yMod = null) {
  const pos = [], uv = [], idx = [];
  const rows = profile.length;
  for (let i = 0; i <= seg; i++) {
    const t = (i / seg) * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    for (let j = 0; j < rows; j++) {
      const pr = profile[j];
      const p = pr.p ?? 0.72;
      const mod = yMod ? yMod(t, j) : 0;
      const dy = Array.isArray(mod) ? mod[0] : mod;
      const rs = Array.isArray(mod) ? mod[1] : 1;
      pos.push(sp(c, p) * pr.a * rs, pr.y + dy, sp(s, p) * pr.b * rs);
      uv.push(i / seg, j / (rows - 1));
    }
  }
  for (let i = 0; i < seg; i++) {
    for (let j = 0; j < rows - 1; j++) {
      const a = i * rows + j, b = (i + 1) * rows + j;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function canvasTex(w, h, draw, repeatX = 1) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = repeatX;
  tex.anisotropy = 8;
  return tex;
}

// deterministik biar hasil render konsisten
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- tekstur ----------
function seatTexture(mode) {
  return canvasTex(2048, 512, (ctx, w, h) => {
    ctx.fillStyle = '#223d63';
    ctx.fillRect(0, 0, w, h);
    const rows = 30, cols = 480;
    const cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) {
      const v = r / rows;
      for (let c = 0; c < cols; c++) {
        const u = c / cols;
        const wave = Math.sin(u * Math.PI * 2 * 3 + v * 3.2)
                   + 0.45 * Math.sin(u * Math.PI * 2 * 7 - v * 2.0);
        let base;
        const yellowAt = mode === 'lower' ? 0.78 : 1.12;
        const greenAt = mode === 'lower' ? 0.5 : 0.88;
        if (wave > yellowAt) base = ['#c9b93a', '#bfae33', '#d3c24a'];
        else if (wave > greenAt) base = ['#3f9142', '#357d38', '#4aa24d'];
        else base = ['#2b4d7d', '#26466f', '#31588c', '#203c61'];
        ctx.fillStyle = base[Math.floor(rnd() * base.length)];
        ctx.fillRect(c * cw + 0.6, r * ch + 1.2, cw - 1.2, ch - 2.4);
      }
    }
    ctx.fillStyle = 'rgba(200,205,210,0.5)';
    for (let i = 0; i < 24; i++) ctx.fillRect((i / 24) * w - 2, 0, 4, h);
    ctx.fillStyle = 'rgba(20,24,29,0.7)';
    for (let i = 0; i < 12; i++) {
      const x = ((i + 0.5) / 12) * w;
      ctx.fillRect(x - 11, h * 0.44, 22, h * 0.12);
    }
  });
}

const roofTexture = () => canvasTex(2048, 256, (ctx, w, h) => {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#eef1f4');
  grad.addColorStop(0.55, '#dde3e9');
  grad.addColorStop(1, '#c3ccd5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(120,132,145,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 64; i++) {
    ctx.beginPath();
    ctx.moveTo((i / 64) * w, 0);
    ctx.lineTo((i / 64) * w, h);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120,132,145,0.10)';
  for (const y of [0.3, 0.62, 0.88]) {
    ctx.beginPath(); ctx.moveTo(0, y * h); ctx.lineTo(w, y * h); ctx.stroke();
  }
});

const facadeTexture = () => canvasTex(2048, 256, (ctx, w, h) => {
  ctx.fillStyle = '#c3c9cf';
  ctx.fillRect(0, 0, w, h);
  // louver horizontal
  ctx.strokeStyle = 'rgba(105,115,125,0.45)';
  ctx.lineWidth = 2;
  for (let y = h * 0.24; y < h * 0.92; y += 9) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // pilar miring
  ctx.strokeStyle = 'rgba(240,243,246,0.95)';
  ctx.lineWidth = 8;
  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * w;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + w / 64 * 0.55, h * 0.18);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120,130,140,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * w;
    ctx.beginPath();
    ctx.moveTo(x + 6, h);
    ctx.lineTo(x + w / 64 * 0.55 + 6, h * 0.18);
    ctx.stroke();
  }
  // pita biru di bawah atap
  ctx.fillStyle = '#1d2f9e';
  ctx.fillRect(0, h * 0.20, w, h * 0.15);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 64; i++) ctx.fillRect((i / 64) * w - 2, h * 0.20, 4, h * 0.15);
  // aksen hijau tipis
  ctx.fillStyle = 'rgba(46,125,70,0.75)';
  ctx.fillRect(0, h * 0.55, w, 3);
  ctx.fillRect(0, h * 0.78, w, 3);
  // pintu-pintu gelap di dasar fasad
  ctx.fillStyle = '#23282e';
  for (let i = 0; i < 32; i++) {
    const x = ((i + 0.5) / 32) * w;
    ctx.fillRect(x - 13, h * 0.86, 26, h * 0.14);
  }
  // bayangan dasar
  ctx.fillStyle = 'rgba(60,68,76,0.55)';
  ctx.fillRect(0, h * 0.97, w, h * 0.03);
});

const plazaTexture = () => canvasTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#9aa0a4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(70,74,78,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath(); ctx.moveTo((i / 8) * w, 0); ctx.lineTo((i / 8) * w, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, (i / 8) * h); ctx.lineTo(w, (i / 8) * h); ctx.stroke();
  }
}, 10);

const pitchTexture = () => canvasTex(1024, 640, (ctx, w, h) => {
  const cols = 12, rows = 8;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#4c9434' : '#589f3d';
      ctx.fillRect((i / cols) * w, (j / rows) * h, w / cols + 1, h / rows + 1);
    }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 4;
  const m = 26;
  ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
  ctx.beginPath(); ctx.moveTo(w / 2, m); ctx.lineTo(w / 2, h - m); ctx.stroke();
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 5, 0, Math.PI * 2); ctx.fill();
  for (const side of [0, 1]) {
    const x = side ? w - m : m;
    const dir = side ? -1 : 1;
    ctx.strokeRect(Math.min(x, x + dir * 130), h / 2 - 150, 130, 300);
    ctx.strokeRect(Math.min(x, x + dir * 52), h / 2 - 76, 52, 152);
    ctx.beginPath();
    ctx.arc(x + dir * 92, h / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
});

const trackTexture = () => canvasTex(1024, 128, (ctx, w, h) => {
  ctx.fillStyle = '#e58b96';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(190,90,105,${0.05 + rnd() * 0.1})`;
    ctx.fillRect(rnd() * w, rnd() * h, 3, 2);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath(); ctx.moveTo(0, (i / 8) * h); ctx.lineTo(w, (i / 8) * h); ctx.stroke();
  }
});

// ---------- bangunan ----------
export function buildStadium() {
  const g = new THREE.Group();
  const parts = {};
  const add = (name, mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parts[name] = mesh;
    g.add(mesh);
    return mesh;
  };
  const mat = (opts) => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.02, ...opts });

  // plaza / alas
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(1, 96),
    mat({ map: plazaTexture() })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.scale.set(72, 52, 1);
  plaza.position.y = -0.05;
  add('plaza', plaza);

  // alas hijau muda di dalam bowl
  const innerApron = new THREE.Mesh(
    new THREE.CircleGeometry(1, 96),
    mat({ color: 0xa9d69a })
  );
  innerApron.rotation.x = -Math.PI / 2;
  innerApron.scale.set(40.5, 28.6, 1);
  innerApron.position.y = 0.03;
  add('innerApron', innerApron);

  // apron hijau muda di sekeliling lintasan
  add('apron', new THREE.Mesh(
    ringSurface([
      { a: 37.5, b: 25.8, y: 0.02, p: 0.62 },
      { a: 40.5, b: 28.6, y: 0.02, p: 0.66 },
    ]),
    mat({ color: 0xa9d69a, side: THREE.DoubleSide })
  ));

  // lintasan atletik pink
  add('track', new THREE.Mesh(
    ringSurface([
      { a: 29.5, b: 19.8, y: 0.06, p: 0.6 },
      { a: 33.5, b: 22.8, y: 0.06, p: 0.6 },
      { a: 37.5, b: 25.8, y: 0.06, p: 0.62 },
    ]),
    mat({ map: trackTexture(), side: THREE.DoubleSide })
  ));


  // ekstensi lintasan lurus di sisi panjang
  for (const sz of [-1, 1]) {
    const ext = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 5.2),
      mat({ map: trackTexture() })
    );
    ext.rotation.x = -Math.PI / 2;
    ext.position.set(0, 0.07, sz * 27.6);
    add(sz < 0 ? 'trackExtFar' : 'trackExtNear', ext);
  }

  // lapangan
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 33),
    mat({ map: pitchTexture() })
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.1;
  add('pitch', pitch);

  // gawang
  const goalMat = mat({ color: 0xf4f6f8, roughness: 0.4 });
  for (const sx of [-1, 1]) {
    const goal = new THREE.Group();
    const post = new THREE.CylinderGeometry(0.09, 0.09, 1.5, 8);
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(post, goalMat);
      p.position.set(0, 0.75, sz * 2.2);
      goal.add(p);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.5, 8), goalMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.y = 1.5;
    goal.add(bar);
    goal.position.set(sx * 26.4, 0.1, 0);
    add(sx < 0 ? 'goalL' : 'goalR', goal);
  }

  // tribun bertangga: profil anak tangga
  const tierProfile = (a0, b0, y0, a1, b1, y1, steps) => {
    const prof = [];
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps, t1 = (i + 0.72) / steps;
      prof.push({ a: a0 + (a1 - a0) * t0, b: b0 + (b1 - b0) * t0, y: y0 + (y1 - y0) * t0, p: 0.68 });
      prof.push({ a: a0 + (a1 - a0) * t1, b: b0 + (b1 - b0) * t1, y: y0 + (y1 - y0) * t0, p: 0.68 });
    }
    prof.push({ a: a1, b: b1, y: y1, p: 0.68 });
    return prof;
  };

  // dinding rendah di depan tribun bawah
  add('frontWall', new THREE.Mesh(
    ringSurface([
      { a: 40.5, b: 28.6, y: 0, p: 0.66 },
      { a: 40.5, b: 28.6, y: 1.6, p: 0.66 },
    ]),
    mat({ color: 0xd4d9de, side: THREE.DoubleSide })
  ));

  // tribun bawah — blok kuning lebih banyak (sesuai referensi)
  add('lowerTier', new THREE.Mesh(
    ringSurface(tierProfile(40.5, 28.6, 1.6, 49, 34.6, 9.6, 15)),
    mat({
      map: seatTexture('lower'),
      side: THREE.DoubleSide,
    })
  ));

  // selasar tengah + pagar
  add('walkway', new THREE.Mesh(
    ringSurface([
      { a: 49, b: 34.6, y: 9.6, p: 0.68 },
      { a: 50.6, b: 35.8, y: 10.1, p: 0.68 },
    ]),
    mat({ color: 0xb4bac2, side: THREE.DoubleSide })
  ));

  // tribun atas — dominan biru
  add('upperTier', new THREE.Mesh(
    ringSurface(tierProfile(50.6, 35.8, 10.1, 59.5, 42, 19.4, 16)),
    mat({
      map: seatTexture('upper'),
      side: THREE.DoubleSide,
    })
  ));

  // dinding belakang tribun atas
  add('backWall', new THREE.Mesh(
    ringSurface([
      { a: 59.5, b: 42, y: 19.4, p: 0.7 },
      { a: 60.5, b: 42.8, y: 22.6, p: 0.7 },
    ]),
    mat({ color: 0x9fb0c0, side: THREE.DoubleSide })
  ));

  // kotak VVIP di sisi jauh
  const vip = new THREE.Group();
  const vipBody = new THREE.Mesh(
    new THREE.BoxGeometry(17, 3.0, 3.4),
    mat({ color: 0xe8ebee })
  );
  vip.add(vipBody);
  const vipGlass = new THREE.Mesh(
    new THREE.BoxGeometry(19, 1.5, 0.2),
    mat({ color: 0x1d2f6e, roughness: 0.25, metalness: 0.4 })
  );
  vipGlass.position.set(0, 0.5, 1.85);
  vip.add(vipGlass);
  const vipSeats = new THREE.Mesh(
    new THREE.BoxGeometry(19, 0.9, 1.6),
    mat({ color: 0x9c2b2e })
  );
  vipSeats.position.set(0, -1.9, 2.2);
  vip.add(vipSeats);
  vip.position.set(0, 12.2, -35.8);
  add('vip', vip);

  // papan skor
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.6, 0.5),
    mat({ color: 0x1b2129, roughness: 0.5 })
  );
  board.position.set(0, 21.6, -40.5);
  add('scoreboard', board);

  // fasad luar
  add('facade', new THREE.Mesh(
    ringSurface([
      { a: 65.5, b: 45.5, y: 0, p: 0.74 },
      { a: 65.5, b: 45.5, y: 7, p: 0.74 },
      { a: 64.6, b: 44.8, y: 13.5, p: 0.74 },
    ]),
    mat({ map: facadeTexture(), side: THREE.DoubleSide })
  ));

  // pintu masuk hijau di sisi depan
  const entryMat = mat({ color: 0x2e7d46 });
  const entryTopMat = mat({ color: 0xe8ebee });
  for (let i = 0; i < 10; i++) {
    const t = Math.PI * (0.18 + (i % 5) * 0.16) + (i >= 5 ? Math.PI : 0); // kedua sisi panjang
    if (i < 5 && Math.sin(t) > 0.92) continue;
    const x = sp(Math.cos(t), 0.74) * 65.9;
    const z = sp(Math.sin(t), 0.74) * 45.9;
    const entry = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(6, 3.6, 2.4), entryMat);
    body.position.y = 1.8;
    entry.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.35, 2.8), entryTopMat);
    top.position.y = 3.8;
    entry.add(top);
    entry.position.set(x, 0, z);
    entry.rotation.y = -t + Math.PI / 2;
    add('entry' + i, entry);
  }

  // atap: cangkang putih pipih, sisi utama (+Z) turun jadi canopy
  add('roof', new THREE.Mesh(
    ringSurface([
      { a: 52.5, b: 36.2, y: 22.6, p: 0.7 },
      { a: 56, b: 38.8, y: 23.4, p: 0.72 },
      { a: 60.5, b: 42.2, y: 22.2, p: 0.74 },
      { a: 64, b: 45, y: 19.2, p: 0.76 },
      { a: 66.2, b: 46.4, y: 15.2, p: 0.76 },
      { a: 66.6, b: 46.8, y: 11.8, p: 0.76 },
      { a: 65.2, b: 45.4, y: 11.0, p: 0.76 },
    ], 260, (t, j) => {
      if (j < 2) return 0;
      const f = Math.pow(Math.max(0, Math.sin(t)), 3); // 1 di tengah sisi depan, 0 di belakang
      const k = Math.pow((j - 1) / 5, 1.15);
      return [-9.9 * f * k, 1 + 0.035 * f * (j / 6)];
    }),
    mat({ map: roofTexture(), side: THREE.DoubleSide, roughness: 0.55 })
  ));

  // truss biru di kedua ujung stadion
  const trussMat = mat({ color: 0x1d2f9e, roughness: 0.5 });
  const beam = (p1, p2, r = 0.16) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), trussMat);
    m.position.copy(p1).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  };
  for (const sx of [-1, 1]) {
    const truss = new THREE.Group();
    const x0 = sx * 61.5, x1 = sx * 66.5;
    const topY = 15.2, botY = 7.6, halfW = 10.5;
    // rangka trapesium miring ke luar
    truss.add(beam(new THREE.Vector3(x0, topY, -halfW), new THREE.Vector3(x0, topY, halfW), 0.22));
    truss.add(beam(new THREE.Vector3(x1, botY, -halfW * 0.55), new THREE.Vector3(x1, botY, halfW * 0.55), 0.22));
    const n = 7;
    for (let i = 0; i < n; i++) {
      const zA = -halfW + (2 * halfW * i) / n;
      const zB = -halfW + (2 * halfW * (i + 1)) / n;
      const zA2 = zA * 0.55, zB2 = zB * 0.55;
      truss.add(beam(new THREE.Vector3(x0, topY, zA), new THREE.Vector3(x1, botY, zB2)));
      truss.add(beam(new THREE.Vector3(x0, topY, zB), new THREE.Vector3(x1, botY, zA2)));
    }
    add(sx < 0 ? 'trussL' : 'trussR', truss);
  }

  g.userData.parts = parts;
  return g;
}

// ---------- scene preview ----------
const canvas = document.getElementById('c');
if (canvas && new URLSearchParams(location.search).has('preview')) {
  const q = new URLSearchParams(location.search);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1600, 900, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x5f5f5f);

  const camera = new THREE.PerspectiveCamera(33, 1600 / 900, 0.5, 600);
  const az = THREE.MathUtils.degToRad(parseFloat(q.get('az') ?? '-42'));
  const el = THREE.MathUtils.degToRad(parseFloat(q.get('el') ?? '35'));
  const dist = parseFloat(q.get('dist') ?? '174');
  camera.position.set(
    Math.sin(az) * Math.cos(el) * dist,
    Math.sin(el) * dist,
    Math.cos(az) * Math.cos(el) * dist
  );
  camera.lookAt(0, 3, 0);

  scene.add(new THREE.HemisphereLight(0xdfeaf5, 0x55504a, 1.15));
  const sun = new THREE.DirectionalLight(0xfff2df, 2.6);
  sun.position.set(70, 110, 45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -95;
  sun.shadow.camera.right = 95;
  sun.shadow.camera.top = 95;
  sun.shadow.camera.bottom = -95;
  sun.shadow.camera.far = 320;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xcfe0f2, 0.55);
  fill.position.set(-80, 50, -60);
  scene.add(fill);

  const stadium = buildStadium();
  scene.add(stadium);

  window.renderFrame = () => renderer.render(scene, camera);
  window.renderFrame();
  window.ready = true;
}
