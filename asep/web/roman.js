FACE.snore = { eye: ["dash", "dash"], brow: [0, -1], mouth: "o" };
FACE.stubborn = { eye: ["lid", "lid"], brow: [4, -3], mouth: "frown" };
FACE.squint = { eye: ["slit", "slit"], brow: [3, -2], mouth: "dash" };

// ---------------- Roman-era cast (our own designs), built on the Pen / blob / face helpers above ----------------
const STEEL = "#aeb6bf", BRASS = "#d9a845", LEATHER = "#7a4a2a";
export const OUTFITS = {
  legion: { tunic: "#b8322f", cape: "#8f2228", skin: SKIN, helmet: true, armor: true, spear: true, shield: true },
  old: { tunic: "#9c4a3c", cape: "#6e3330", skin: "#f3d6bb", helmet: "old", armor: true, spear: true, shield: false, beard: "#f4f1ea", brows: "#f4f1ea" },
  toga: { tunic: "#f1ead8", skin: "#f5c9a0", toga: "#6b3c8f", hair: "#3b2a20", stout: true },
  civA: { tunic: "#4f7fb8", skin: "#f5c9a0", hair: "#5a3b2a" },
  civB: { tunic: "#d9a441", skin: SKIN, hair: "#2b211c", dress: "#c25a7a" },
  civC: { tunic: "#5d8a3a", skin: "#c99067", hair: "#1e1714", stout: true },
  workA: { tunic: "#8a5d3b", skin: "#f5c9a0", cap: "#c2733a", apron: "#d8c9a6" },
  workB: { tunic: "#3f6a6f", skin: "#ecd0b6", cap: "#5b4a8a", moustache: "#4a3020" },
};

/** galea: iron bowl, brass brow band, cheek guards, transverse red crest */
const galea = (p, H, cx, hc, light, thick, ow, old, u) => {
  const crest = old ? "#8d4b3f" : "#d2372f", bowl = old ? "#8f8a7e" : STEEL;
  // crest (behind the bowl top)
  const cy0 = hc - H.b * 0.98;
  const cr = ellPts(cx, cy0, 0.66 * 2 * H.a, 0.42 * 2 * H.b, 180, 360, 0, 40);
  cr.push([cx + 0.66 * 2 * H.a * 0.98, cy0 + 4 * u], [cx - 0.66 * 2 * H.a * 0.98, cy0 + 4 * u]);
  const crP = [...ellPts(cx, cy0 + 2 * u, 0.62 * 2 * H.a, 0.36 * 2 * H.b, 180, 360, 0, 40)];
  p.shadedFill(crP, crest, mul(crest, [0.7, 0.62, 0.7]), light, 0.62 * 2 * H.a, 0.3);
  p.clip(crP, () => { for (let i = -9; i <= 9; i++) p.stroke([[cx + i * 7.4 * u, cy0], [cx + i * 9.4 * u, cy0 - 0.62 * H.b * Math.cos(i / 11)]], 1.4 * u, mul(crest, [0.62, 0.55, 0.62])); });
  if (old) p.clip(crP, () => { for (let i = 0; i < 6; i++) p.ell(cx + (i - 3) * 22 * u, cy0 - 18 * u - (i % 2) * 10 * u, 9 * u, 5 * u, "#6f6a5e", 0); });
  p.inkRing(crP, ow * 0.85, thick);
  p.poly(rrect(cx - 10 * u, cy0 - 6 * u, cx + 10 * u, cy0 + 6 * u, 3 * u), BRASS, 2 * u);
  // bowl: upper head cap
  const bandY = hc - H.b * 0.42;
  const bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  p.shadedFill(bp, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => {
    p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 4 * u, "#ffffff55");
    if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (3 + (i % 3) * 2) * u, (2 + (i % 2)) * u, "#8a4b22", 0);
  });
  p.inkRing(bp, ow * 0.9, thick);
  p.band([[cx - H.a * 1.04, bandY], [cx + H.a * 1.04, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
  for (const s of [-1, 1]) p.dot(cx + s * 0.55 * H.a, bandY, 2.2 * u, "#fff3c4");
};
const cheeks = (p, H, cx, hc, light, ow, old, u) => {
  const bowl = old ? "#8f8a7e" : STEEL;
  for (const s of [-1, 1]) {
    const x0 = cx + s * 0.78 * H.a, x1 = cx + s * 1.07 * H.a, y0 = hc - H.b * 0.42, y1 = hc + H.b * 0.48;
    const pts = [[x0, y0], [x1, y0], [x1 - s * 0.04 * H.a, y1 - 0.1 * H.b], [x0 + s * 0.06 * H.a, y1], [x0 - s * 0.05 * H.a, (y0 + y1) / 2]];
    p.shadedFill(pts, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, 0.2 * H.a, 0.3);
    p.poly(pts, null, ow * 0.8);
    p.dot((x0 + x1) / 2, (y0 + y1) / 2 - 0.05 * H.b, 2.2 * u, BRASS);
  }
};
const cobweb = (p, cx, cy, r, u) => {
  const g = p.g; g.save(); g.globalAlpha = 0.8;
  for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); p.stroke([[cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 1.1 * u, "#f2f2f2"); }
  for (let k = 1; k <= 4; k++) { const rr = r * k / 4.3, pts = []; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } p.stroke(pts, 1 * u, "#f2f2f2"); }
  g.restore();
};

/** front-facing Roman-era character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, nohelmet, light */
export const romanFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = O.spear ? "spear" : "hang", tilt = 0, headTilt = 0,
    bob = 0, nohelmet = false, light = rad(-120), web = false, step = 0 } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = O.stout ? 1.12 : 1.08, legsL = 1.38, sole = 975;
  const torsoBot = sole - legsL * HH - bob * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = mix(O.tunic, INK, 0.62), armCol = mix(O.tunic, INK, 0.5);
  const helmet = !!O.helmet && !nohelmet, old = O.helmet === "old";
  p.rot = null;
  // ---- cape behind everything ----
  if (O.cape) {
    const cp = [[cx - 0.48 * W, chin + 0.08 * HH], [cx + 0.48 * W, chin + 0.08 * HH], [cx + 0.62 * W, sole - 0.55 * HH], [cx + 0.2 * W, sole - 0.45 * HH], [cx - 0.2 * W, sole - 0.5 * HH], [cx - 0.62 * W, sole - 0.55 * HH]];
    p.gradFill(cp, O.cape, mul(O.cape, [0.6, 0.6, 0.7]), light); p.inkRing(cp, ow * 0.8, thick);
  }
  // ---- legs ----
  const dress = !!O.dress;
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 * (step ? 1 : 0);
    const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
    const sandal = O.helmet ? LEATHER : "#5a3b2a";
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u, sandal);
    if (O.helmet) for (let k = 1; k <= 3; k++) p.stroke([[fx - 4 * u, fy - k * 0.07 * HH], [fx + 4 * u, fy - k * 0.07 * HH - 2 * u]], 2 * u, LEATHER);
  }
  // ---- upper body ----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06 * (O.stout ? 1.12 : 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: O.stout ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "spear": return { pts: [s, [X(6), s[1] + 0.42 * HH], [X(10), s[1] + 0.2 * HH]], front: false };
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(14), s[1] - 0.3 * HH], [X(22), s[1] - 0.75 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "hip": return { pts: [s, [X(22), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]], front: false };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      case "temple": return { pts: [s, [X(26), s[1] + 0.05 * HH], [cx + side * (H.a + 16 * u), hc - 0.1 * HH]], front: false, swirl: true };
      case "lift": return { pts: [s, [X(20), s[1] - 0.25 * HH], [X(4), s[1] - 0.82 * HH]], front: false };
      case "shield": return { pts: [s, [X(4), s[1] + 0.4 * HH], [tcx + side * 0.6 * T.a, torsoBot - 0.1 * HH]], front: true };
      case "cross": return { pts: [s, [X(2), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.32 * HH]], front: true };
      case "reach": { const lf = (opts.lift || 0) * 0.62 * HH; return { pts: [s, [X(42), s[1] - 0.12 * HH - lf * 0.6], [X(82), s[1] - 0.5 * HH - lf]], front: false }; }
      case "cheek": return { pts: [s, [X(16), s[1] + 0.05 * HH], [cx + side * (H.a + 2 * u), hc + 0.25 * H.b]], front: false };
      case "thumb": return { pts: [s, [X(20), s[1] + 0.12 * HH], [X(44), s[1] - 0.12 * HH]], front: false, thumb: true };
      default: return { pts: [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 5.5 * u);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
    if (a.thumb) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 6 * u, hy - 12 * u]], 2.6 * u);
  };
  // spear behind
  if (O.spear && R === "spear") {
    const [hx, hy] = arms[1].pts[2], s0 = [hx + 2 * u, sole - 2 * u], s1 = [hx - 3 * u, 70];
    p.band([s0, s1], old ? "#6d5236" : "#8a5a34", 4.2 * u, 1.4 * u, "round");
    const tip = [[s1[0] - 7 * u, s1[1] + 6 * u], [s1[0], s1[1] - 34 * u], [s1[0] + 7 * u, s1[1] + 6 * u], [s1[0], s1[1] + 14 * u]];
    p.poly(tip, old ? "#8b7c6a" : "#c9cfd6", 2 * u);
    if (web) cobweb(p, s1[0] - 2 * u, s1[1] + 60 * u, 70 * u, u);
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso
  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light); p.inkRing(dp, ow, thick);
  }
  // skirt / pteruges below the torso
  if (!dress) {
    const sk = [[tcx - 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 1.0 * T.a, torsoBot + 0.3 * HH], [tcx - 1.0 * T.a, torsoBot + 0.3 * HH]];
    p.gradFill(sk, O.tunic, mul(O.tunic, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    if (O.armor) for (let i = -3; i <= 3; i++) { const x = tcx + i * 0.27 * T.a, st = [[x - 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot + 0.22 * HH], [x - 9 * u, torsoBot + 0.22 * HH]]; p.poly(st, old ? "#5e4632" : LEATHER, 1.6 * u); }
  }
  p.gradFill(tp, O.tunic, mul(O.tunic, SH_CLOTH), light);
  p.clip(tp, () => {
    if (O.armor) {
      const top = chin - 0.1 * HH, bot = torsoBot - 0.25 * HH, n = 5;
      for (let i = 0; i < n; i++) {
        const y0 = top + (bot - top) * i / n, y1 = top + (bot - top) * (i + 1) / n;
        const c = old ? (i % 2 ? "#8d8679" : "#9a9384") : (i % 2 ? "#a7b0ba" : "#bcc4cc");
        p.poly([[tcx - 1.5 * T.a, y0], [tcx + 1.5 * T.a, y0 + 3 * u], [tcx + 1.5 * T.a, y1 + 3 * u], [tcx - 1.5 * T.a, y1]], c, 1.8 * u);
      }
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.2 * HH], [tcx + 1.4 * T.a, torsoBot - 0.2 * HH]], LEATHER, 0.08 * HH, 1.5 * u);
      for (let i = -2; i <= 2; i++) p.dot(tcx + i * 0.3 * T.a, torsoBot - 0.2 * HH, 2.4 * u, BRASS);
      if (old) for (let i = 0; i < 5; i++) p.ell(tcx + Math.sin(i * 1.7) * 0.7 * T.a, top + (bot - top) * ((i * 0.31) % 1), 6 * u, 3 * u, "#8a4b22", 0);
    } else {
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.24 * HH], [tcx + 1.4 * T.a, torsoBot - 0.24 * HH]], O.apron ? "#5a3b2a" : "#e2c27a", 0.05 * HH, 1.2 * u);
      if (O.toga) p.band([[tcx - 1.0 * T.a, chin - 0.1 * HH], [tcx + 1.1 * T.a, torsoBot - 0.1 * HH]], O.toga, 0.16 * HH, 1.6 * u);
      if (O.apron) p.poly([[tcx - 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.6 * T.a, torsoBot + 0.2 * HH], [tcx - 0.6 * T.a, torsoBot + 0.2 * HH]], O.apron, 1.6 * u);
      p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
    }
  });
  p.inkRing(tp, ow, thick);
  if (O.armor) for (const s of [-1, 1]) { // shoulder plates
    const sp = ellPts(tcx + s * 0.72 * T.a, chin + 0.1 * HH, 0.42 * T.a, 0.13 * HH, 180, 360, s * 8, 20);
    p.poly(sp, old ? "#9a9384" : "#c5ccd3", 1.8 * u);
  }
  if (O.moss) {/* reserved */}
  for (const a of arms) if (a.front) drawArm(a);
  // shield in front, held by the left hand
  if (O.shield && L === "shield") {
    const sx = tcx - 0.55 * T.a, sy = torsoBot + 0.05 * HH, sw = 0.36 * W, sh = 0.78 * HH;
    const sp = rrect(sx - sw, sy - sh, sx + sw, sy + sh, 8 * u);
    p.gradFill(sp, "#c0302c", "#7d1d22", light);
    p.clip(sp, () => {
      p.band([[sx - sw, sy], [sx + sw, sy]], BRASS, 6 * u, 1.2 * u);
      p.band([[sx, sy - sh], [sx, sy + sh]], BRASS, 6 * u, 1.2 * u);
      for (const s of [-1, 1]) { p.stroke([[sx + s * 12 * u, sy - 14 * u], [sx + s * 34 * u, sy - 46 * u], [sx + s * 22 * u, sy - 44 * u], [sx + s * 46 * u, sy - 74 * u]], 3.5 * u, BRASS); p.stroke([[sx + s * 12 * u, sy + 14 * u], [sx + s * 34 * u, sy + 46 * u], [sx + s * 22 * u, sy + 44 * u], [sx + s * 46 * u, sy + 74 * u]], 3.5 * u, BRASS); }
      p.stroke(ellPts(sx - sw * 0.5, sy - sh * 0.7, sw * 0.3, sh * 0.1, 200, 320, 0, 10), 3 * u, "#ffffff44");
    });
    p.ell(sx, sy, 13 * u, 13 * u, "#e6c068", 2.2 * u);
    p.inkRing(sp, ow, thick);
  }
  // ---- head ----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  if (helmet) galea(p, H, cx, hc, light, thick, ow, old, u);
  const hp = blobPts(cx, hc, H);
  if (O.hair && !helmet) { const hb = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 }); p.poly(hb, O.hair, 0); }
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (helmet) {
    const bandY = hc - H.b * 0.42, bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
    p.shadedFill(bp, old ? "#8f8a7e" : STEEL, mul(old ? "#8f8a7e" : STEEL, [0.62, 0.64, 0.72]), light, H.a, 0.4);
    p.clip(bp, () => { p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 5 * u, "#ffffff66");
      if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
    p.poly(bp, null, ow * 0.9);
    p.band([[cx - H.a * 1.05, bandY], [cx + H.a * 1.05, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
    p.poly(rrect(cx - 4 * u, bandY - 0.55 * H.b, cx + 4 * u, bandY - 3 * u, 2 * u), old ? "#a88a4a" : BRASS, 1.5 * u);
    cheeks(p, H, cx, hc, light, ow, old, u);
  } else if (O.cap) hatOn(p, { hat: "cap", cap: O.cap, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.helmet && nohelmet) { // bald old head with white side tufts
    for (const s of [-1, 1]) p.ell(cx + s * 0.9 * H.a, hc - 0.1 * H.b, 0.22 * H.a, 0.3 * H.b, "#f4f1ea", 3 * u);
  }
  if (O.beard) {
    const bd = blobPts(cx + 6 * u * facing, hc + 0.85 * H.b, { a: 0.62 * H.a, b: 0.75 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, O.beard, mul(O.beard, [0.86, 0.86, 0.92]), light, 0.6 * H.a, 0.3);
    p.clip(bd, () => { for (let i = -3; i <= 3; i++) p.stroke([[cx + i * 9 * u, hc + 0.45 * H.b], [cx + i * 7 * u, hc + 1.35 * H.b]], 1.2 * u, "#c9c4bb"); });
    p.inkRing(bd, ow * 0.8, thick);
  }
  faceFront(p, cx, hc, W, expr, facing, look, lid, helmet, skin, O.beard ? O.beard : O.moustache, !!O.stout);
  if (O.brows) for (const s of [-1, 1]) p.ell(cx + 7 * u * facing + s * 14 * u, hc - 20 * u, 11 * u, 5 * u, O.brows, 2 * u);
  if (O.beard) { // re-draw the mouth over the beard for open mouths
    if (expr === "shock" || expr === "snore") p.ell(cx + 8 * u * facing, hc + 22 * u, 6 * u, 7 * u, "#5a1e28", 2 * u);
  }
  p.rot = null;
  if (arms.some((a) => a.swirl)) { // cuckoo swirl next to the temple
    const a = arms.find((x) => x.swirl), [hx, hy] = a.pts[2], ph = opts.swirl || 0, pts = [];
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 4 + ph, r = (4 + i * 0.7) * u; pts.push([hx + Math.cos(t) * r, hy - 40 * u + Math.sin(t) * r]); }
    p.stroke(pts, 3 * u, "#ffffff"); p.stroke(pts, 1.4 * u, INK);
  }
};

/** loose helmet prop card (lifted off the old soldier) */
export const helmetCard = (p) => {
  const H = headBlob(3, 118, 0), u = 2 * H.a / 100, hc = 560, light = rad(-120), thick = thickAngle(light), ow = 5 * u;
  galea(p, H, 300, hc, light, thick, ow, true, u);
  const bandY = hc - H.b * 0.42, bp = ellPts(300, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  // dark inside visible from below
  p.ell(300, bandY, H.a * 1.05, 0.12 * H.b, "#2a221e", 0);
  p.shadedFill(bp, "#8f8a7e", mul("#8f8a7e", [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => { for (let i = 0; i < 9; i++) p.ell(300 + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
  p.poly(bp, null, ow * 0.9);
  p.band([[300 - H.a * 1.05, bandY], [300 + H.a * 1.05, bandY]], "#a88a4a", 7 * u, 1.8 * u, "round");
  cheeks(p, H, 300, hc, light, ow, true, u);
};

/** ZZZ for the sleeping guard */
export const fxZ = (p, t) => {
  const g = p.g; g.save(); g.font = "900 120px Arial Black, Arial"; g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1, x = 220 + i * 70 + Math.sin(k * 6) * 20, y = 700 - k * 500, s = 0.5 + k * 0.7;
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, (1 - k) * 2.5);
    g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("Z", 0, 0); g.fillStyle = "#ffffff"; g.fillText("Z", 0, 0); g.restore();
  }
  g.restore();
};
/** falling leaf */
export const fxLeaf = (p, col) => { p.poly([[300, 380], [420, 470], [300, 620], [180, 470]], col, 14); p.stroke([[300, 400], [300, 600]], 8); };
/** dust cloud puff (k 0..1 growth) */
export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 90 + 150 * k; p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12); }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};
export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
export const fxWood = (p, seed) => { p.poly([[200, 420], [400, 400], [420, 560], [230, 600]], "#5b3d22", 14); p.stroke([[240, 450], [380, 440]], 6, "#3a2614"); p.ell(330, 520, 26, 18, "#4d7a32", 0); };

export const headCenter = (seed = 3) => { const H = headBlob(seed, 118, 0), HH = 2 * H.b; return 975 - 1.38 * HH - 1.08 * HH - H.b; };

// ---------------- Wojtek cast (original designs, same Pen library) ----------------
FACE.proud = { eye: ["lid", "lid"], brow: [-1, -2], mouth: "smile" };
FACE.joy = { eye: ["arc", "arc"], brow: [-2, -2], mouth: "laugh" };
FACE.smile = { eye: ["lid", "lid"], brow: [0, -1], mouth: "smile" };
FACE.determined = { eye: ["slit", "slit"], brow: [4, -4], mouth: "dash" };
const KHAKI = "#8a7a4e", KHAKI_D = "#6d5f3a", FUR = "#8a5a34", FUR_D = "#6b4226", CREAM = "#e8cf9f";

export const polishSoldier = (p, o = {}) => {
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 5, L = "hang", R = "hang",
    tilt = 0, headTilt = 0, bob = 0, step = 0, variant = "cap", skin = "#f5c9a0", moustache = null, wv = 0 } = o;
  const lid = lidOf(blink);
  const H = headBlob(seed, 112, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const sole = 975, torsoBot = sole - 1.32 * HH - bob * HH, chin = torsoBot - 1.05 * HH, hc = chin - H.b, hipY = torsoBot - 0.1 * HH, cx = 300;
  const thick = thickAngle(rad(-120)), ow = 5 * u, light = rad(-120);
  p.rot = null;
  // backpack behind
  p.poly(rrect(cx - 0.52 * W, chin + 0.15 * HH, cx + 0.52 * W, torsoBot - 0.05 * HH, 18 * u), "#5d5136", ow * 0.8);
  p.poly(rrect(cx - 0.52 * W, chin + 0.15 * HH, cx + 0.52 * W, chin + 0.42 * HH, 14 * u), "#6d5f3a", ow * 0.6);
  // legs: khaki trousers + boots
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 34 * (step ? 1 : 0);
    const swing = step ? Math.cos(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0))) * 26 : 0;
    const hx = cx + side * 17 * u, fx = cx + side * 23 * u + swing * u * 0.4, fy = sole - 6 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 3 * u, (hipY + fy) / 2], [fx, fy]), 13 * u, KHAKI_D);
    p.stroke([[fx - 4 * u, fy], [fx + side * 15 * u, fy]], 11 * u, "#3a2c1e");
    p.stroke([[fx, fy - 0.16 * HH], [fx, fy - 2 * u]], 12 * u, "#4a3826");
  }
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: 0.42 * W, b: 0.52 * (torsoBot - chin + 0.25 * HH), nTop: 2.2, nBot: 2.6, egg: 0.1, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b + 0.1 * HH, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.88 * T.a, chin + 0.14 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.08 + k * u);
    switch (pose) {
      case "salute": return { pts: [s, [X(24), s[1] - 0.08 * HH], [cx + side * 0.72 * H.a, hc - 0.52 * H.b]], front: true };
      case "point": return { pts: [s, [X(30), s[1]], [X(66), s[1] - 0.08 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(14), s[1] - 0.32 * HH], [X(20), s[1] - 0.78 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.22 * HH], [X(28 + 12 * Math.sin(wv)), s[1] - 0.64 * HH]], front: false };
      case "hip": return { pts: [s, [X(24), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.28 * HH]], front: false };
      case "lift": return { pts: [s, [X(22), s[1] - 0.28 * HH], [X(2), s[1] - 0.86 * HH]], front: false };
      case "carry": return { pts: [s, [X(26), s[1] + 0.3 * HH], [tcx + side * 0.55 * T.a, torsoBot - 0.32 * HH]], front: true };
      case "hold": return { pts: [s, [X(18), s[1] + 0.34 * HH], [tcx + side * 0.3 * T.a, torsoBot - 0.42 * HH]], front: true };
      case "wrestle": return { pts: [s, [X(34), s[1] - 0.18 * HH], [X(58), s[1] - 0.55 * HH]], front: false };
      case "drink": return { pts: [s, [X(20), s[1] + 0.1 * HH], [cx + side * 0.4 * H.a, hc + 0.62 * H.b]], front: true };
      case "write": return { pts: [s, [X(16), s[1] + 0.4 * HH], [tcx + side * 0.42 * T.a, torsoBot - 0.3 * HH]], front: true };
      case "stamp": return { pts: [s, [X(20), s[1] - 0.3 * HH], [tcx + side * 0.35 * T.a, torsoBot - 0.55 * HH]], front: true };
      case "cross": return { pts: [s, [X(2), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.3 * HH]], front: true };
      case "cheek": return { pts: [s, [X(16), s[1] + 0.05 * HH], [cx + side * (H.a + 2 * u), hc + 0.25 * H.b]], front: false };
      default: return { pts: [s, [X(5), s[1] + 0.48 * HH], [X(4), chin + 1.02 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 11 * u, KHAKI);
    const [hx, hy] = a.pts[2]; p.dot(hx, hy, 6 * u, skin);
    if (a.finger) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 15 * u, hy - 2 * u]], 2.6 * u, skin);
  };
  for (const a of arms) if (!a.front) drawArm(a);
  // torso jacket
  p.gradFill(tp, KHAKI, mul(KHAKI, SH_CLOTH), light);
  p.clip(tp, () => {
    p.band([[tcx, chin - 0.05 * HH], [tcx, torsoBot]], KHAKI_D, 3 * u, 0);
    for (let i = 0; i < 4; i++) p.dot(tcx + 8 * u, chin + (0.12 + i * 0.2) * HH, 2.6 * u, "#e8c45a");
    for (const s of [-1, 1]) { // chest pockets + backpack straps
      p.poly(rrect(tcx + s * 0.62 * T.a - 13 * u, chin + 0.3 * HH, tcx + s * 0.62 * T.a + 13 * u, chin + 0.52 * HH, 3 * u), KHAKI_D, 1.6 * u);
      p.band([[tcx + s * 0.78 * T.a, chin + 0.02 * HH], [tcx + s * 0.55 * T.a, torsoBot - 0.18 * HH]], "#5d5136", 7 * u, 1.2 * u);
    }
    p.band([[tcx - 1.4 * T.a, torsoBot - 0.16 * HH], [tcx + 1.4 * T.a, torsoBot - 0.16 * HH]], "#4a3826", 0.09 * HH, 1.5 * u);
    p.poly(rrect(tcx - 9 * u, torsoBot - 0.21 * HH, tcx + 9 * u, torsoBot - 0.11 * HH, 2 * u), "#e8c45a", 1.6 * u);
  });
  p.inkRing(tp, ow, thick);
  for (const a of arms) if (a.front) drawArm(a);
  // head
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  for (const s of [-1, 1]) p.ell(cx + s * 0.98 * H.a, hc + 0.08 * H.b, 0.14 * H.a, 0.2 * H.b, skin, ow * 0.7);
  if (variant === "helmet") {
    const bp = ellPts(cx, hc - 0.28 * H.b, H.a * 1.12, H.b * 0.82, 180, 360, 0, 48);
    p.shadedFill(bp, "#6d6a55", mul("#6d6a55", [0.62, 0.64, 0.72]), light, H.a, 0.4);
    p.clip(bp, () => p.stroke(ellPts(cx - 22 * u, hc - 0.62 * H.b, 0.26 * H.a, 0.16 * H.b, 200, 320, 0, 12), 5 * u, "#ffffff55"));
    p.poly(bp, null, ow * 0.9);
    p.ell(cx, hc - 0.26 * H.b, H.a * 1.18, 0.13 * H.b, "#5d5a48", ow * 0.7);
  } else { // peaked cap
    const bp = ellPts(cx, hc - 0.34 * H.b, H.a * 1.04, H.b * 0.72, 180, 360, 0, 48);
    p.shadedFill(bp, variant === "officer" ? "#5d5136" : KHAKI_D, mul(KHAKI_D, SH_CLOTH), light, H.a, 0.4);
    p.poly(bp, null, ow * 0.9);
    p.ell(cx + 6 * u * facing, hc - 0.3 * H.b, H.a * 1.16, 0.14 * H.b, "#3f3626", ow * 0.7);
    p.dot(cx, hc - 0.62 * H.b, 5 * u, "#e8c45a");
    if (variant === "officer") p.band([[cx - H.a, hc - 0.42 * H.b], [cx + H.a, hc - 0.42 * H.b]], "#c0353a", 4 * u, 1 * u);
  }
  faceFront(p, cx, hc, W, expr, facing, look, lid, false, skin, moustache, false);
  p.rot = null;
};

export const bear = (p, o = {}) => {
  const { expr = "happy", blink = 0, look = 0, tilt = 0, headTilt = 0, bob = 0, step = 0,
    L = "hang", R = "hang", cub = false, rank = false, crate = false, wv = 0 } = o;
  const sole = 975, cx = 300, light = rad(-120), thick = thickAngle(light);
  const headR = cub ? 128 : 118, hc = cub ? 330 : 300, u = headR / 55;
  const ow = 5.2 * u * 0.55 + 3;
  const bodyTop = hc + headR * 0.72, hipY = sole - (cub ? 165 : 235) - bob * 60;
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  // legs + paws
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 * (step ? 1 : 0);
    const swing = step ? Math.cos(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0))) * 22 : 0;
    const hx = cx + side * (cub ? 42 : 54), fx = cx + side * (cub ? 50 : 66) + swing, fy = sole - 8 - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 8, (hipY + fy) / 2], [fx, fy]), cub ? 34 : 46, FUR_D);
    p.ell(fx + side * 8, fy - 4, cub ? 30 : 40, cub ? 17 : 22, FUR, ow * 0.8);
    for (let k = -1; k <= 1; k++) p.stroke([[fx + side * 8 + k * 13, fy - 16], [fx + side * 8 + k * 13, fy - 4]], 3, INK);
  }
  // body
  const B = { a: cub ? 108 : 152, b: (hipY - bodyTop) / 2 + 46, nTop: 2.1, nBot: 2.5, egg: 0.16, asym: 0, rot: 0, noise: 0.01, seed: 21 };
  const bp = blobPts(cx, (bodyTop + hipY) / 2 + 8, B);
  const armPt = (side, pose) => {
    const s = [cx + side * B.a * 0.92, bodyTop + 44];
    switch (pose) {
      case "salute": return { pts: [s, [cx + side * (B.a + 44), bodyTop - 6], [cx + side * headR * 0.98, hc - headR * 0.6]], front: true };
      case "lift": return { pts: [s, [cx + side * (B.a + 40), bodyTop - 60], [cx + side * 62, hc - headR - 66]], front: false };
      case "carry": return { pts: [s, [cx + side * (B.a + 30), hipY - 90], [cx + side * 88, hipY - 118]], front: true };
      case "wrestle": return { pts: [s, [cx + side * (B.a + 58), bodyTop + 6], [cx + side * (B.a + 96), bodyTop - 66]], front: false };
      case "drink": return { pts: [s, [cx + side * (B.a + 34), bodyTop + 70], [cx + side * 44, hc + headR * 0.52]], front: true };
      case "eat": return { pts: [s, [cx + side * (B.a + 26), bodyTop + 84], [cx + side * 30, hc + headR * 0.6]], front: true };
      case "reach": return { pts: [s, [cx + side * (B.a + 52), bodyTop + 40], [cx + side * (B.a + 104), bodyTop + 10]], front: false };
      case "wave": return { pts: [s, [cx + side * (B.a + 36), bodyTop - 40], [cx + side * (B.a + 58 + 14 * Math.sin(wv)), bodyTop - 128]], front: false };
      case "belly": return { pts: [s, [cx + side * (B.a + 18), hipY - 70], [cx + side * 44, hipY - 44]], front: true };
      case "point": return { pts: [s, [cx + side * (B.a + 44), bodyTop + 30], [cx + side * (B.a + 108), bodyTop + 6]], front: false };
      default: return { pts: [s, [cx + side * (B.a + 26), (bodyTop + hipY) / 2], [cx + side * (B.a + 12), hipY - 26]], front: false };
    }
  };
  const arms = [armPt(-1, L), armPt(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), cub ? 32 : 42, FUR);
    const [hx, hy] = a.pts[2];
    p.ell(hx, hy, cub ? 24 : 30, cub ? 20 : 25, FUR_D, ow * 0.7);
    for (let k = -1; k <= 1; k++) p.stroke([[hx + k * 11, hy - 12], [hx + k * 11, hy - 2]], 2.6, INK);
  };
  for (const a of arms) if (!a.front) drawArm(a);
  p.gradFill(bp, FUR, mul(FUR, SH_CLOTH), light);
  p.clip(bp, () => { // fur strokes
    for (let i = 0; i < 26; i++) { const x = cx - B.a + (i * 37) % (2 * B.a), y = bodyTop + 30 + (i * 53) % Math.max(40, hipY - bodyTop); p.stroke([[x, y], [x + 5, y + 17]], 2.4, "rgba(60,36,18,.35)"); }
  });
  p.inkRing(bp, ow, thick);
  p.ell(cx, hipY - 58, B.a * 0.52, (hipY - bodyTop) * 0.3, CREAM, ow * 0.55); // belly
  if (rank) for (let i = 0; i < 2; i++) p.band([[cx + B.a * 0.55, bodyTop + 58 + i * 20], [cx + B.a * 0.92, bodyTop + 46 + i * 20]], "#e8c45a", 8, 1.6);
  for (const a of arms) if (a.front) drawArm(a);
  if (crate) propCrate(p, cx, hipY - 150, 1.05);
  // head
  p.rot = (tilt + headTilt) ? [rad(tilt + headTilt), cx, bodyTop] : null;
  for (const side of [-1, 1]) {
    p.ell(cx + side * headR * 0.78, hc - headR * 0.78, headR * 0.34, headR * 0.34, FUR, ow * 0.85);
    p.ell(cx + side * headR * 0.78, hc - headR * 0.78, headR * 0.17, headR * 0.17, "#c98d5f", ow * 0.4);
  }
  const hp = blobPts(cx, hc, { a: headR, b: headR * 0.96, nTop: 2.0, nBot: 2.3, egg: -0.06, asym: 0, rot: 0, noise: 0.01, seed: 33 });
  p.shadedFill(hp, FUR, mul(FUR, SH_SKIN), light, headR);
  p.clip(hp, () => { for (let i = 0; i < 14; i++) { const x = cx - headR + (i * 41) % (2 * headR), y = hc - headR + (i * 29) % headR; p.stroke([[x, y], [x + 4, y + 13]], 2.2, "rgba(60,36,18,.3)"); } });
  p.inkRing(hp, ow, thick);
  // muzzle
  p.ell(cx + look * 8, hc + headR * 0.42, headR * 0.52, headR * 0.38, CREAM, ow * 0.65);
  p.ell(cx + look * 8, hc + headR * 0.24, headR * 0.2, headR * 0.13, "#2b1c14", ow * 0.4);
  p.stroke([[cx + look * 8, hc + headR * 0.37], [cx + look * 8, hc + headR * 0.52]], 3.4);
  const mouthY = hc + headR * 0.56;
  if (expr === "happy" || expr === "joy" || expr === "proud") p.arc(cx + look * 8, mouthY - 12, 30, 22, 15, 165, 4.5);
  else if (expr === "sad") p.arc(cx + look * 8, mouthY + 20, 26, 18, 195, 345, 4.5);
  else if (expr === "shock") p.ell(cx + look * 8, mouthY + 4, 15, 19, "#5a1e28", 3);
  else if (expr === "sleep") p.ell(cx + look * 8, mouthY + 2, 11, 13, "#5a1e28", 3);
  else if (expr === "eat") { p.ell(cx + look * 8, mouthY + 2, 24, 15, "#5a1e28", 3); p.ell(cx + look * 8, mouthY + 8, 15, 7, "#e86e78", 0); }
  else p.stroke([[cx - 20 + look * 8, mouthY], [cx + 20 + look * 8, mouthY]], 4.5);
  // eyes + brows
  const lid = blink ? 1 : 0;
  for (const side of [-1, 1]) {
    const ex = cx + side * headR * 0.42 + look * 10, ey = hc - headR * 0.12;
    if (expr === "sleep" || expr === "joy" || lid) p.arc(ex, ey - 4, 17, 13, 15, 165, 5);
    else { p.ell(ex, ey, 14, 17, "#241726", 0); p.dot(ex + 5, ey - 6, 4.6, "#ffffff"); }
    const browY = ey - 34 + (expr === "sad" ? side * -4 : 0);
    p.stroke([[ex - 19, browY + (expr === "determined" ? side * 7 : expr === "sad" ? -side * 8 : 0)], [ex + 19, browY + (expr === "determined" ? -side * 7 : expr === "sad" ? side * 8 : 0)]], 6, FUR_D);
  }
  p.rot = null;
};

export const propCrate = (p, cx = 300, cy = 560, s = 1) => {
  const w = 210 * s, h = 150 * s;
  p.poly(rrect(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, 8), "#8a6a3e", 9);
  p.poly(rrect(cx - w / 2, cy - h / 2, cx + w / 2, cy - h / 2 + 30 * s, 8), "#a37c46", 6);
  for (const yy of [-0.18, 0.14]) p.stroke([[cx - w / 2 + 6, cy + yy * h], [cx + w / 2 - 6, cy + yy * h]], 5, "#5d4426");
  for (const xx of [-0.32, 0.32]) p.stroke([[cx + xx * w, cy - h / 2 + 6], [cx + xx * w, cy + h / 2 - 6]], 5, "#5d4426");
  p.stroke([[cx - w / 2 + 8, cy + h / 2 - 8], [cx + w / 2 - 8, cy - h / 2 + 8]], 6, "#6d5230");
  for (const [dx, dy] of [[-0.44, -0.4], [0.44, -0.4], [-0.44, 0.4], [0.44, 0.4]]) p.dot(cx + dx * w, cy + dy * h, 4.5, "#3a2c1e");
  // shell stencil mark (no text)
  p.ell(cx, cy + 6 * s, 15 * s, 30 * s, "#4a3a22", 0);
  p.poly([[cx - 15 * s, cy - 18 * s], [cx, cy - 46 * s], [cx + 15 * s, cy - 18 * s]], "#4a3a22", 0);
};

export const propCard = (p, kind, o = {}) => {
  const cx = 300, cy = o.cy ?? 520, s = o.s ?? 1, g = p.g;
  if (kind === "crate") return propCrate(p, cx, cy, s);
  if (kind === "badge") {
    p.ell(cx, cy, 150 * s, 170 * s, "#7a2e2e", 12);
    p.ell(cx, cy, 128 * s, 148 * s, "#f0e2c4", 6);
    // bear carrying a shell, simplified emblem
    p.ell(cx - 18 * s, cy + 34 * s, 56 * s, 74 * s, FUR, 8);
    p.ell(cx - 18 * s, cy - 62 * s, 44 * s, 42 * s, FUR, 8);
    for (const sd of [-1, 1]) p.ell(cx - 18 * s + sd * 34 * s, cy - 96 * s, 15 * s, 15 * s, FUR, 6);
    p.ell(cx - 18 * s, cy - 44 * s, 22 * s, 16 * s, CREAM, 5);
    p.dot(cx - 34 * s, cy - 70 * s, 5 * s); p.dot(cx - 2 * s, cy - 70 * s, 5 * s);
    p.stroke([[cx + 26 * s, cy - 6 * s], [cx + 66 * s, cy - 30 * s]], 26 * s, FUR);
    p.ell(cx + 74 * s, cy - 52 * s, 19 * s, 46 * s, "#5d6b4a", 7);
    p.poly([[cx + 55 * s, cy - 88 * s], [cx + 74 * s, cy - 128 * s], [cx + 93 * s, cy - 88 * s]], "#8a5a34", 6);
    for (const sd of [-1, 1]) p.stroke([[cx - 18 * s + sd * 30 * s, cy + 96 * s], [cx - 18 * s + sd * 38 * s, cy + 132 * s]], 30 * s, FUR_D);
    return;
  }
  if (kind === "sign") {
    p.poly(rrect(cx - 205 * s, cy - 165 * s, cx + 205 * s, cy + 165 * s, 14), "#f4ead2", 11);
    p.poly(rrect(cx - 205 * s, cy - 165 * s, cx + 205 * s, cy - 108 * s, 14), "#b8282b", 0);
    // bear head + red slash
    p.ell(cx, cy + 8 * s, 62 * s, 58 * s, FUR, 8);
    for (const sd of [-1, 1]) p.ell(cx + sd * 46 * s, cy - 38 * s, 19 * s, 19 * s, FUR, 6);
    p.ell(cx, cy + 30 * s, 30 * s, 22 * s, CREAM, 5);
    p.dot(cx - 22 * s, cy - 8 * s, 6 * s); p.dot(cx + 22 * s, cy - 8 * s, 6 * s);
    p.ell(cx, cy, 88 * s, 88 * s, null, 13);
    p.stroke([[cx - 62 * s, cy + 62 * s], [cx + 62 * s, cy - 62 * s]], 15 * s, "#b8282b");
    g.save(); g.fillStyle = "#2b2118"; g.textAlign = "center"; g.font = `900 ${37 * s}px Arial, sans-serif`;
    g.fillText("DILARANG MEMBAWA", cx, cy + 112 * s); g.fillText("HEWAN", cx, cy + 148 * s); g.restore();
    return;
  }
  if (kind === "paybook") {
    p.poly(rrect(cx - 130 * s, cy - 175 * s, cx + 130 * s, cy + 175 * s, 12), "#5d6b4a", 10);
    p.poly(rrect(cx - 104 * s, cy - 148 * s, cx + 104 * s, cy + 148 * s, 8), "#f4ead2", 5);
    p.ell(cx, cy - 66 * s, 44 * s, 42 * s, FUR, 7);
    for (const sd of [-1, 1]) p.ell(cx + sd * 34 * s, cy - 96 * s, 14 * s, 14 * s, FUR, 5);
    p.ell(cx, cy - 48 * s, 21 * s, 15 * s, CREAM, 4);
    g.save(); g.fillStyle = "#2b2118"; g.textAlign = "center";
    g.font = `900 ${40 * s}px Arial, sans-serif`; g.fillText("WOJTEK", cx, cy + 34 * s);
    g.font = `700 ${30 * s}px Arial, sans-serif`; g.fillText("No. 3522", cx, cy + 78 * s);
    g.strokeStyle = "#b8282b"; g.lineWidth = 6 * s; g.beginPath(); g.arc(cx + 52 * s, cy + 118 * s, 34 * s, 0, 7); g.stroke();
    g.fillStyle = "#b8282b"; g.font = `900 ${24 * s}px Arial, sans-serif`; g.fillText("SAH", cx + 52 * s, cy + 126 * s); g.restore();
    return;
  }
  if (kind === "chocolate") {
    p.poly(rrect(cx - 78 * s, cy - 120 * s, cx + 78 * s, cy + 120 * s, 10), "#5a3421", 9);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++)
      p.poly(rrect(cx - 62 * s + j * 66 * s, cy - 104 * s + i * 56 * s, cx - 8 * s + j * 66 * s, cy - 58 * s + i * 56 * s, 7), "#7a4a2c", 4);
    p.poly([[cx - 78 * s, cy + 62 * s], [cx + 78 * s, cy + 62 * s], [cx + 78 * s, cy + 120 * s], [cx - 78 * s, cy + 120 * s]], "#c9a227", 6);
    return;
  }
  if (kind === "can") {
    p.poly(rrect(cx - 72 * s, cy - 105 * s, cx + 72 * s, cy + 105 * s, 12), "#b8bcc0", 9);
    p.ell(cx, cy - 105 * s, 72 * s, 20 * s, "#d4d8dc", 7);
    p.poly([[cx - 72 * s, cy - 46 * s], [cx + 72 * s, cy - 46 * s], [cx + 72 * s, cy + 52 * s], [cx - 72 * s, cy + 52 * s]], "#b8282b", 5);
    p.ell(cx, cy + 2 * s, 34 * s, 26 * s, "#f4ead2", 4);
    return;
  }
  if (kind === "knife") {
    p.poly([[cx - 16 * s, cy - 170 * s], [cx + 30 * s, cy - 60 * s], [cx + 18 * s, cy + 40 * s], [cx - 18 * s, cy + 40 * s]], "#cfd6dd", 8);
    p.poly(rrect(cx - 24 * s, cy + 40 * s, cx + 24 * s, cy + 66 * s, 6), "#8a6a3e", 6);
    p.poly(rrect(cx - 17 * s, cy + 66 * s, cx + 17 * s, cy + 168 * s, 10), "#5a3b2a", 8);
    return;
  }
  if (kind === "mug") {
    p.poly(rrect(cx - 76 * s, cy - 92 * s, cx + 76 * s, cy + 100 * s, 12), "#c98d3f", 9);
    p.ell(cx, cy - 92 * s, 76 * s, 20 * s, "#f7ead0", 7);
    for (const dx of [-40, 0, 42]) p.ell(cx + dx * s, cy - 104 * s, 24 * s, 15 * s, "#fff6e2", 5);
    p.arc(cx + 96 * s, cy, 34 * s, 52 * s, -80, 80, 13 * s, "#8a5a24");
    return;
  }
};

export const fxSparkle = (p, t) => {
  const g = p.g; g.save();
  for (let i = 0; i < 6; i++) {
    const k = (t + i / 6) % 1, x = 130 + ((i * 137) % 340), y = 760 - k * 520, s = (0.4 + k) * 34;
    g.globalAlpha = Math.min(1, (1 - k) * 2);
    p.poly([[x, y - s], [x + s * 0.24, y - s * 0.24], [x + s, y], [x + s * 0.24, y + s * 0.24], [x, y + s], [x - s * 0.24, y + s * 0.24], [x - s, y], [x - s * 0.24, y - s * 0.24]], "#ffe27a", 4);
  }
  g.restore();
};
export const fxBird = (p, t) => {
  const flap = Math.sin(t * 40) * 26;
  p.stroke([[190, 520 - flap], [290, 470], [300, 520]], 13);
  p.stroke([[410, 520 - flap], [310, 470], [300, 520]], 13);
  p.ell(300, 535, 42, 26, "#f4f6fa", 7);
  p.ell(348, 518, 20, 18, "#f4f6fa", 6);
  p.poly([[364, 514], [396, 522], [364, 530]], "#e8a13a", 4);
  p.dot(352, 514, 4);
};

// ---------------- Pohon Mangga Langit cast (original designs) ----------------
FACE.shock2 = { eye: ["wide", "wide"], brow: [-4, -4], mouth: "o" };
const PINK = "#f27bb5", PINK_D = "#d6539a";

// generic bean-head person; kind: 'climber' (hair, tee+shorts) | 'villager' (bald shiny,
// big black headphones, pink scarf, light dark eye makeup). Original faces only.
const person = (p, o = {}, kind = "climber") => {
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 5, L = "hang", R = "hang",
    tilt = 0, headTilt = 0, bob = 0, step = 0, skin = "#e8a87c", shirt = "#2e9e8f", pants = "#3c4a6b",
    wv = 0, mouthOpen = 0, scarfWave = 0, sweat = 0, blush = 0, tired = 0, hijab = null, cap = null, bun = 0, neat = 0 } = o;
  const lid = lidOf(blink);
  const H = headBlob(seed, 116, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const sole = 975, torsoBot = sole - 1.30 * HH - bob * HH, chin = torsoBot - 1.02 * HH, hc = chin - H.b, hipY = torsoBot - 0.1 * HH, cx = 300;
  const thick = thickAngle(rad(-120)), ow = 5 * u, light = rad(-120);
  const shirtC = kind === "villager" ? (o.shirt || "#7a6fd0") : shirt;
  p.rot = null;
  // scarf tail behind (villager), waving
  if (kind === "villager") {
    const sw = Math.sin(scarfWave) * 16 * u;
    p.poly([[cx + 0.30 * W, chin + 0.10 * HH], [cx + 0.62 * W + sw, chin + 0.55 * HH],
            [cx + 0.50 * W + sw * 1.4, chin + 1.05 * HH], [cx + 0.18 * W, chin + 0.62 * HH]], PINK, ow * 0.8);
    p.poly([[cx + 0.50 * W + sw * 1.4, chin + 1.05 * HH], [cx + 0.18 * W, chin + 0.62 * HH],
            [cx + 0.30 * W + sw, chin + 1.12 * HH]], PINK_D, ow * 0.6);
  }
  // legs
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 58 * (step ? 1 : 0);
    const swing = step ? Math.cos(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0))) * 52 : 0;
    const hx = cx + side * 17 * u, fx = cx + side * 23 * u + swing * u * 0.5, fy = sole - 6 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 3 * u, (hipY + fy) / 2], [fx, fy]), 13 * u, kind === "villager" ? "#4a4468" : pants);
    p.stroke([[fx - 4 * u, fy], [fx + side * 16 * u, fy]], 11 * u, kind === "villager" ? "#ffffff" : "#5a3a24");
  }
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: 0.42 * W, b: 0.52 * (torsoBot - chin + 0.25 * HH), nTop: 2.2, nBot: 2.6, egg: 0.1, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b + 0.1 * HH, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.88 * T.a, chin + 0.14 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.08 + k * u);
    switch (pose) {
      case "point": return { pts: [s, [X(30), s[1]], [X(66), s[1] - 0.08 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(14), s[1] - 0.32 * HH], [X(20), s[1] - 0.80 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.22 * HH], [X(28 + 12 * Math.sin(wv)), s[1] - 0.66 * HH]], front: false };
      case "hip": return { pts: [s, [X(26), s[1] + 0.32 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.26 * HH]], front: false };
      case "cheek": return { pts: [s, [X(16), s[1] + 0.05 * HH], [cx + side * (H.a + 4 * u), hc + 0.30 * H.b]], front: false };
      case "cross": return { pts: [s, [X(2), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.30 * HH]], front: true };
      case "carry": case "hold": return { pts: [s, [X(24), s[1] + 0.34 * HH], [tcx + side * 0.5 * T.a, torsoBot - 0.34 * HH]], front: true };
      case "push": return { pts: [s, [X(34), s[1] - 0.05 * HH], [X(72), s[1] - 0.12 * HH]], front: false };
      case "hammer": return { pts: [s, [X(22), s[1] - 0.30 * HH], [X(30 + 14 * Math.sin(wv)), s[1] - 0.72 * HH]], front: false, hammer: true };
      case "phone": return { pts: [s, [X(18), s[1] + 0.36 * HH], [tcx + side * 0.28 * T.a, torsoBot - 0.40 * HH]], front: true, phone: true };
      case "coffee": return { pts: [s, [X(20), s[1] + 0.28 * HH], [cx + side * 0.55 * H.a, hc + 0.78 * H.b]], front: true, cup: true };
      case "climb": return { pts: [s, [X(10), s[1] - 0.38 * HH], [tcx + side * 0.25 * T.a, s[1] - 0.92 * HH]], front: false };
      case "shake": return { pts: [s, [X(26), s[1] + 0.1 * HH], [X(44), s[1] - 0.28 * HH]], front: false };
      case "scratch": return { pts: [s, [X(24), s[1] - 0.25 * HH], [cx + side * 0.75 * H.a, hc - 0.55 * H.b]], front: false };
      case "behind": return { pts: [s, [X(20), s[1] - 0.18 * HH], [cx + side * 0.9 * H.a, hc - 0.1 * H.b]], front: false };
      case "swing": { const sw = Math.sin(wv + (side > 0 ? Math.PI : 0)); // walk/run arm swing, opposite legs
        return { pts: [s, [X(10 + sw * 16), s[1] + 0.42 * HH], [X(6 + sw * 34), s[1] + 0.78 * HH]], front: false }; }
      case "climbA": { const k = 0.5 + 0.5 * Math.sin(wv + (side > 0 ? Math.PI : 0)); // alternating reach up the trunk
        return { pts: [s, [X(12), s[1] - (0.15 + 0.35 * k) * HH], [tcx + side * 0.30 * T.a, s[1] - (0.55 + 0.55 * k) * HH]], front: false }; }
      case "shrug": return { pts: [s, [X(30), s[1] + 0.30 * HH], [X(52), s[1] - 0.02 * HH]], front: false };
      case "reachDown": return { pts: [s, [X(22), s[1] + 0.45 * HH], [X(30), s[1] + 0.85 * HH]], front: false };
      case "pump": { const k = Math.sin(wv + (side > 0 ? Math.PI : 0)); // hammering / pushing pump
        return { pts: [s, [X(28), s[1] + k * 0.08 * HH], [X(64), s[1] - 0.1 * HH + k * 0.14 * HH]], front: false }; }
      default: return { pts: [s, [X(5), s[1] + 0.48 * HH], [X(4), chin + 1.02 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 11 * u, shirtC);
    const [hx, hy] = a.pts[2]; p.dot(hx, hy, 6 * u, skin);
    if (a.finger) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 15 * u, hy - 2 * u]], 2.6 * u, skin);
    if (a.phone) { p.poly(rrect(hx - 11 * u, hy - 20 * u, hx + 11 * u, hy + 6 * u, 3 * u), "#22222e", 2 * u);
      p.poly(rrect(hx - 8 * u, hy - 17 * u, hx + 8 * u, hy + 2 * u, 2 * u), "#bfe8ff", 0); }
    if (a.cup) { p.poly([[hx - 10 * u, hy - 12 * u], [hx + 10 * u, hy - 12 * u], [hx + 7 * u, hy + 10 * u], [hx - 7 * u, hy + 10 * u]], "#ffffff", 2.4 * u);
      p.stroke([[hx - 10 * u, hy - 6 * u], [hx + 10 * u, hy - 6 * u]], 4 * u, "#8a5a34"); }
    if (a.hammer) { p.stroke([[hx, hy], [hx + 16 * u, hy - 34 * u]], 6 * u, "#8a5a34");
      p.poly(rrect(hx + 2 * u, hy - 48 * u, hx + 34 * u, hy - 32 * u, 3 * u), "#5c5a57", 2.4 * u); }
  };
  for (const a of arms) if (!a.front) drawArm(a);
  // torso
  p.gradFill(tp, shirtC, mul(shirtC, SH_CLOTH), light);
  p.clip(tp, () => {
    p.band([[tcx - 1.4 * T.a, torsoBot - 0.14 * HH], [tcx + 1.4 * T.a, torsoBot - 0.14 * HH]], mul(shirtC, [0.7,0.7,0.75]), 0.1 * HH, 1.5 * u);
    if (kind === "climber") p.dot(tcx, chin + 0.42 * HH, 10 * u, "#ffd23e");
  });
  p.inkRing(tp, ow, thick);
  for (const a of arms) if (a.front) drawArm(a);
  // head
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  for (const s of [-1, 1]) p.ell(cx + s * 0.98 * H.a, hc + 0.08 * H.b, 0.14 * H.a, 0.2 * H.b, skin, ow * 0.7);
  if (kind === "climber") { // hair cap
    const bp = ellPts(cx, hc - 0.30 * H.b, H.a * 1.02, H.b * 0.80, 180, 360, 0, 48);
    p.shadedFill(bp, "#2b2118", mul("#2b2118", [0.6,0.6,0.7]), light, H.a, 0.4);
    p.poly(bp, null, ow * 0.9);
    p.ell(cx, hc - 0.30 * H.b, H.a * 1.0, 0.16 * H.b, "#2b2118", 0);
  } else { // bald shine
    p.stroke(ellPts(cx - 0.34 * H.a, hc - 0.52 * H.b, 0.30 * H.a, 0.18 * H.b, 190, 320, 0, 14), 6 * u, "#ffffff88");
    p.dot(cx - 0.52 * H.a, hc - 0.66 * H.b, 4 * u, "#ffffffaa");
  }
  faceFront(p, cx, hc, W, expr, facing, look, lid, false, skin, null, false);
  if (kind === "villager") { // light dark eye makeup: soft shadow arcs above eyes
    for (const s of [-1, 1])
      p.stroke(ellPts(cx + s * 0.36 * H.a, hc - 0.10 * H.b, 0.20 * H.a, 0.13 * H.b, 200, 340, 0, 12), 5.5 * u, "#3a2b4acc");
  }
  if (mouthOpen > 0.05) p.ell(cx, hc + 0.52 * H.b, 0.16 * H.a, 0.13 * H.b * mouthOpen + 2, "#7a2e2e", 2 * u);
  // richer faces: blush, tired eye-bags, sweat drops (quality upgrade 2026-12-24)
  if (blush) for (const sd of [-1, 1]) p.ell(cx + sd * 0.62 * H.a, hc + 0.34 * H.b, 0.20 * H.a, 0.11 * H.b, "#f28a8a88", 0);
  if (tired) for (const sd of [-1, 1]) p.stroke(ellPts(cx + sd * 0.36 * H.a, hc + 0.16 * H.b, 0.19 * H.a, 0.10 * H.b, 20, 160, 0, 12), 4.5 * u, "#6a4a5a99");
  if (sweat) for (const [dx, dy, k] of [[-1.02, -0.42, 1], [1.04, -0.30, 0.8], [-0.92, 0.02, 0.65]]) {
    const sx = cx + dx * H.a, sy = hc + dy * H.b + ((sweat * 37) % 14) * u;
    p.poly([[sx, sy - 16 * u * k], [sx + 9 * u * k, sy + 8 * u * k], [sx - 9 * u * k, sy + 8 * u * k]], "#8fd4ff", 2.2 * u);
    p.ell(sx, sy + 8 * u * k, 9 * u * k, 8 * u * k, "#8fd4ff", 0);
  }
  if (hijab) { // ibu/warga: headscarf framing the face + shoulder drape
    p.stroke(ellPts(cx, hc - 0.02 * H.b, H.a * 1.06, H.b * 1.04, 165, 375, 0, 44), 17 * u, hijab);
    p.poly([[cx - 0.98 * H.a, hc + 0.28 * H.b], [cx + 0.98 * H.a, hc + 0.28 * H.b],
            [cx + 0.78 * H.a, chin + 0.55 * HH], [cx - 0.78 * H.a, chin + 0.55 * HH]], hijab, ow * 0.8);
    p.ell(cx, hc + 0.06 * H.b, H.a * 0.86, H.b * 0.88, skin, 0); // reopen face
    faceFront(p, cx, hc, W, expr, facing, look, lid, false, skin, null, false);
    if (mouthOpen > 0.05) p.ell(cx, hc + 0.52 * H.b, 0.16 * H.a, 0.13 * H.b * mouthOpen + 2, "#7a2e2e", 2 * u);
    if (blush) for (const sd of [-1, 1]) p.ell(cx + sd * 0.58 * H.a, hc + 0.34 * H.b, 0.18 * H.a, 0.10 * H.b, "#f28a8a88", 0);
  }
  if (bun) p.ell(cx, hc - 1.02 * H.b, 0.34 * H.a, 0.28 * H.b, "#4a3626", ow * 0.7);
  if (cap) { // warga cap with brim
    const bp2 = ellPts(cx, hc - 0.34 * H.b, H.a * 1.04, H.b * 0.78, 180, 360, 0, 40);
    p.shadedFill(bp2, cap, mul(cap, [0.65, 0.65, 0.7]), light, H.a, 0.4); p.poly(bp2, null, ow * 0.9);
    p.ell(cx + 0.55 * H.a, hc - 0.34 * H.b, 0.62 * H.a, 0.13 * H.b, cap, ow * 0.8);
  }
  if (neat) { // Asep rapi: white shirt collar + tie hint
    p.poly([[tcx - 0.34 * T.a, chin + 0.10 * HH], [tcx + 0.34 * T.a, chin + 0.10 * HH], [tcx, chin + 0.42 * HH]], "#ffffff", ow * 0.7);
    p.poly([[tcx - 7 * u, chin + 0.34 * HH], [tcx + 7 * u, chin + 0.34 * HH], [tcx + 10 * u, chin + 0.85 * HH], [tcx, chin + 1.0 * HH], [tcx - 10 * u, chin + 0.85 * HH]], "#b8282b", ow * 0.6);
  }
  if (kind === "villager") { // big black headphones over ears + band
    p.stroke(ellPts(cx, hc - 0.06 * H.b, H.a * 1.10, H.b * 1.02, 185, 355, 0, 40), 9 * u, "#1c1c26");
    for (const s of [-1, 1]) {
      p.ell(cx + s * 1.02 * H.a, hc + 0.06 * H.b, 0.24 * H.a, 0.34 * H.b, "#1c1c26", ow * 0.8);
      p.ell(cx + s * 1.02 * H.a, hc + 0.06 * H.b, 0.13 * H.a, 0.20 * H.b, "#3d3d52", 0);
    }
    // pink scarf wrap at neck
    p.ell(cx, chin + 0.13 * HH, 0.50 * W, 0.16 * HH, PINK, ow * 0.9);
    p.stroke([[cx - 0.5 * W, chin + 0.02 * HH], [cx + 0.5 * W, chin + 0.10 * HH]], 4 * u, PINK_D);
  }
  p.rot = null;
};
export const climber = (p, o = {}) => person(p, o, "climber");
export const villager = (p, o = {}) => person(p, { skin: "#f2c49b", ...o }, "villager");

export const propBasket = (p, o = {}) => {
  p.poly([[215, 520], [385, 520], [360, 700], [240, 700]], "#b07a3e", 12);
  for (let i = 0; i < 4; i++) p.stroke([[222 + i * 4, 565 + i * 42], [378 - i * 4, 565 + i * 42]], 7, "#7a4f24");
  for (let i = 0; i < 5; i++) p.stroke([[245 + i * 28, 525], [252 + i * 24, 695]], 6, "#8a5f2e");
  p.stroke(curve([225, 525], [300, 400], [375, 525]), 11, "#7a4f24");
  if (o.mango) { p.ell(300, 505, 52, 66, "#ffc93e", 10); p.ell(282, 478, 16, 24, "#fff3b0", 0);
    p.poly([[300, 440], [345, 405], [352, 452], [308, 462]], "#4d9a3a", 7); }
};
export const propMango = (p, o = {}) => {
  p.ell(300, 560, 95, 125, "#ffc93e", 14); p.ell(262, 505, 30, 46, "#fff3b0", 0);
  p.stroke([[300, 440], [312, 395]], 10, "#5a3a24");
  p.poly([[312, 400], [400, 345], [410, 425], [325, 440]], "#4d9a3a", 9);
};
export const fxRainDrop = (p) => { p.stroke([[300, 420], [282, 580]], 13, "#9fd4ff"); };

// ---------------- Hujan Uang Asep cast/props (original) ----------------
export const asep = (p, o = {}) => person(p, { skin: "#e8a87c", shirt: "#2e9e8f", pants: "#3c4a6b", ...o }, "climber");
export const ibu = (p, o = {}) => person(p, { skin: "#f0b98a", shirt: "#c94a7a", pants: "#6a3a5a", hijab: "#7a4a9e", blush: 1, ...o }, "climber");
export const warga = (p, o = {}) => person(p, { skin: "#e8a87c", shirt: "#4a7ad9", pants: "#4a4468", ...o }, "climber");
export const propSack = (p, o = {}) => { // karung uang, bills poking out
  p.poly([[225, 560], [375, 560], [405, 790], [195, 790]], o.col || "#c9b489", 13);
  p.stroke([[228, 610], [372, 610]], 8, "#9a7f52"); p.stroke([[215, 700], [388, 700]], 8, "#9a7f52");
  p.ell(300, 555, 78, 30, "#8a6f42", 10);
  for (let i = 0; i < 5; i++) { const x = 245 + i * 28, tilt = (i - 2) * 9;
    p.poly([[x, 560], [x + 34, 560], [x + 34 + tilt, 478], [x + tilt, 478]], i % 2 ? "#f2a7c3" : "#a8d8a8", 6);
    p.ell(x + 17 + tilt / 2, 520, 10, 13, "#ffffff88", 0); }
  if (o.dollar) { p.g.fillStyle = "#5a4632"; p.g.font = "bold 74px Arial"; p.g.textAlign = "center"; p.g.fillText("Rp", 300, 725); }
};
export const propFolder = (p, o = {}) => { // map lamaran cokelat
  p.poly([[205, 500], [395, 470], [410, 760], [220, 790]], "#c98a4a", 13);
  p.poly([[205, 500], [300, 488], [300, 775], [220, 790]], "#b57a3e", 8);
  p.poly([[250, 545], [360, 535], [365, 640], [255, 650]], "#ffffff", 7);
  for (let i = 0; i < 4; i++) p.stroke([[268, 568 + i * 20], [348, 560 + i * 20]], 6, "#8a8a9a");
  p.ell(335, 700, 30, 24, "#e84a4a", 6);
};
export const propBill = (p, o = {}) => { // single fluttering banknote (generic, no portrait/logo)
  const c = o.col || "#a8d8a8";
  p.poly([[150, 500], [450, 455], [465, 625], [165, 670]], c, 12);
  p.poly([[185, 522], [420, 485], [430, 600], [195, 638]], "#ffffff55", 5);
  p.ell(305, 562, 52, 44, "#ffffff99", 7);
  p.g.fillStyle = "#3a6a3a"; p.g.font = "bold 58px Arial"; p.g.textAlign = "center"; p.g.fillText("100", 305, 582);
};
export const propKey = (p, o = {}) => {
  p.stroke([[255, 520], [255, 700]], 22, "#d9a83e");
  p.ell(255, 480, 58, 58, null, 20);
  p.stroke([[255, 640], [330, 640]], 20, "#d9a83e"); p.stroke([[255, 700], [345, 700]], 20, "#d9a83e");
};
