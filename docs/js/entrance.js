// 玄関ホールの扉（トップページの入館演出）
// 見た目は css/entrance.css にある。
// ・扉をクリック／タップ（または Enter キー）で扉が開き、約3秒でトップページに入る
// ・「扉を開けずに入る」ボタンまたは Esc キーで、演出なしで入る
// ・扉は three.js で3D表示する。読み込めない端末では平面の扉で同じように開く
(() => {
"use strict";
/* ============================================================
   共通の道具
============================================================ */
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function makeCanvas(w, h) { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function speckle(x, w, h, n, size, alpha, lightRatio, rnd) {
  for (let i = 0; i < n; i++) {
    x.fillStyle = (rnd() < lightRatio ? "rgba(255,240,220," : "rgba(0,0,0,") + (rnd() * alpha).toFixed(3) + ")";
    x.fillRect(rnd() * w, rnd() * h, rnd() * size + .4, rnd() * size + .4);
  }
}
const DPR = Math.min(window.devicePixelRatio || 1, 2);

/* ============================================================
   素材の質感（木目・石・型板ガラス）を一度だけ作る
============================================================ */
// 木目（縦目）。板目の流れ、細かい導管、ときどき節
function woodGrain(seed, base = [58, 33, 19]) {
  const W = 400, H = 1200, c = makeCanvas(W, H), x = c.getContext("2d"), rnd = rng(seed);
  const [r, g, b] = base;
  const grad = x.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, `rgb(${r - 6},${g - 4},${b - 3})`); grad.addColorStop(.5, `rgb(${r + 8},${g + 5},${b + 3})`); grad.addColorStop(1, `rgb(${r - 4},${g - 3},${b - 2})`);
  x.fillStyle = grad; x.fillRect(0, 0, W, H);
  // 板目の山形（中央で大きくうねる線）
  for (let k = 0; k < 26; k++) {
    const cx = W * (.3 + rnd() * .4), top = rnd() * H, span = 300 + rnd() * 500, wide = 30 + k * 7 + rnd() * 10;
    x.strokeStyle = `rgba(20,8,2,${.10 + rnd() * .14})`; x.lineWidth = 1 + rnd() * 2.5;
    x.beginPath();
    for (let y = top - 40; y < top + span; y += 6) {
      const t = (y - top) / span, bend = Math.sin(t * Math.PI) * wide * .5;
      const px = cx - wide / 2 + bend * .2 + Math.sin(y * .01 + k) * 4;
      y === top - 40 ? x.moveTo(px, y) : x.lineTo(px, y);
    }
    x.stroke();
    x.beginPath();
    for (let y = top - 40; y < top + span; y += 6) {
      const t = (y - top) / span, bend = Math.sin(t * Math.PI) * wide * .5;
      const px = cx + wide / 2 - bend * .2 + Math.sin(y * .01 + k) * 4;
      y === top - 40 ? x.moveTo(px, y) : x.lineTo(px, y);
    }
    x.stroke();
  }
  // まっすぐな柾目の線
  for (let i = 0; i < 260; i++) {
    const bx = rnd() * W, amp = 1 + rnd() * 5, fr = .002 + rnd() * .006, ph = rnd() * 6;
    x.strokeStyle = rnd() < .25 ? `rgba(150,95,55,${.06 + rnd() * .12})` : `rgba(18,7,2,${.08 + rnd() * .22})`;
    x.lineWidth = .4 + rnd() * 1.6; x.beginPath();
    for (let y = 0; y <= H; y += 10) { const px = bx + Math.sin(y * fr + ph) * amp; y ? x.lineTo(px, y) : x.moveTo(px, y); }
    x.stroke();
  }
  // 節
  for (let k = 0; k < 2; k++) {
    const kx = W * (.2 + rnd() * .6), ky = rnd() * H;
    for (let j = 9; j > 0; j--) { x.strokeStyle = `rgba(20,8,2,${.08 + (9 - j) * .02})`; x.lineWidth = 1.2; x.beginPath(); x.ellipse(kx, ky, j * 2.2, j * 5.5, 0, 0, Math.PI * 2); x.stroke(); }
    x.fillStyle = "rgba(15,5,0,.45)"; x.beginPath(); x.ellipse(kx, ky, 3, 7, 0, 0, Math.PI * 2); x.fill();
  }
  // 導管（細かい筋）
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(10,4,0,${rnd() * .25})`; x.fillRect(rnd() * W, rnd() * H, .7, 3 + rnd() * 9); }
  speckle(x, W, H, 6000, 1.2, .12, .35, rnd);
  return c;
}
// 型板ガラスの凹凸（参考画像のような、細かい粒が並んだガラス）
function hammeredGlass(seed) {
  const S = 220, c = makeCanvas(S, S), x = c.getContext("2d"), rnd = rng(seed);
  x.fillStyle = "rgb(128,128,128)"; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const px = rnd() * S, py = rnd() * S, r = 3 + rnd() * 6;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const g = x.createRadialGradient(px + ox - r * .35, py + oy - r * .35, 0, px + ox, py + oy, r);
      g.addColorStop(0, "rgba(255,255,255,.38)"); g.addColorStop(.55, "rgba(128,128,128,0)"); g.addColorStop(1, "rgba(0,0,0,.30)");
      x.fillStyle = g; x.beginPath(); x.arc(px + ox, py + oy, r, 0, Math.PI * 2); x.fill();
    }
  }
  return c;
}
const TEX = {};
function textures() {
  if (TEX.ready) return TEX;
  TEX.wood = woodGrain(11); TEX.woodDark = woodGrain(29, [44, 24, 14]);
  TEX.glass = hammeredGlass(4);
  TEX.ready = true; return TEX;
}

/* ============================================================
   ステンドグラスの1ピース
   色ガラス＋型板の凹凸＋光の当たり方＋鉛線（つやのある太い線）
============================================================ */
function glassPiece(x, path, color, o = {}) {
  const T = textures();
  const b = o.bounds || [0, 0, x.canvas.width, x.canvas.height];
  x.save(); x.clip(path);
  x.fillStyle = color; x.fillRect(b[0], b[1], b[2], b[3]);
  // ガラスの厚みのムラ（左上が明るく、右下が濃い）
  const g = x.createLinearGradient(b[0], b[1], b[0] + b[2], b[1] + b[3]);
  g.addColorStop(0, "rgba(255,255,240,.22)"); g.addColorStop(.55, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,30,.28)");
  x.fillStyle = g; x.fillRect(b[0], b[1], b[2], b[3]);
  // 型板の凹凸
  const pat = x.createPattern(T.glass, "repeat");
  const m = new DOMMatrix(); m.scaleSelf(o.grain || .5, o.grain || .5); pat.setTransform(m);
  x.globalCompositeOperation = "overlay"; x.globalAlpha = o.texture ?? .9;
  x.fillStyle = pat; x.fillRect(b[0], b[1], b[2], b[3]);
  x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
  x.restore();
}
function lead(x, path, w) {
  x.save(); x.lineJoin = "round"; x.lineCap = "round";
  x.strokeStyle = "#141517"; x.lineWidth = w; x.stroke(path);
  x.strokeStyle = "rgba(150,155,165,.45)"; x.lineWidth = Math.max(.6, w * .22); x.stroke(path); // 鉛のつや
  x.restore();
}

/* ============================================================
   鳥（参考画像のステンドグラスの鳥）
   240×210 の座標で描き、右向き
============================================================ */
const BIRD_COLORS = {
  blue: { cap: "#5f97d4", face: "#cfe4ef", wing: "#4f86c6", wing2: "#6fa6dc", wing3: "#a9d0ec", belly: "#f1e3b4", tail: "#4a7cc0", beak: "#26272b" },
  blue2: { cap: "#4f86c8", face: "#d9ebf2", wing: "#3f74b6", wing2: "#5f97d2", wing3: "#9cc6e6", belly: "#f3e7c0", tail: "#3d6fae", beak: "#26272b" },
};
const BIRD_PATHS = {
  tail: "M72,148 L10,196 C6,201 12,206 18,203 L98,166 Z",
  belly: "M110,70 C150,96 200,92 222,56 C234,90 230,132 208,160 C188,184 150,194 112,188 C88,184 66,176 46,162 C70,140 96,110 110,70 Z",
  wing: "M130,58 C100,50 66,66 50,98 C38,122 34,148 40,166 C80,150 120,122 140,92 C138,80 134,68 130,58 Z",
  face: "M128,58 C155,50 190,48 220,52 C220,74 206,90 184,96 C160,100 140,92 128,80 C125,72 125,64 128,58 Z",
  cap: "M128,58 C126,28 150,6 178,6 C204,6 220,26 220,52 C190,48 155,50 128,58 Z",
  beak: "M216,40 L240,48 L215,56 Z",
};
function drawBird(x, pal, L) {
  const P = (s) => new Path2D(s), box = [0, 0, 250, 210], B = BIRD_PATHS;
  const tail = P(B.tail), belly = P(B.belly), wing = P(B.wing), face = P(B.face), cap = P(B.cap), beak = P(B.beak);
  glassPiece(x, tail, pal.tail, { bounds: box }); lead(x, tail, L);
  lead(x, P("M94,168 C64,182 36,194 14,200"), L * .55);
  glassPiece(x, belly, pal.belly, { bounds: box }); lead(x, belly, L);
  // 翼：青の上に、下側の羽を2本の淡い帯として重ねる
  glassPiece(x, wing, pal.wing, { bounds: box });
  x.save(); x.clip(wing);
  glassPiece(x, P("M30,140 C76,124 110,100 136,74 L250,210 L0,210 Z"), pal.wing2, { bounds: box });
  glassPiece(x, P("M32,154 C78,138 114,112 139,86 L250,210 L0,210 Z"), pal.wing3, { bounds: box });
  x.restore();
  lead(x, P("M36,141 C78,124 110,100 134,74"), L * .75);
  lead(x, P("M38,155 C80,138 114,112 138,86"), L * .75);
  lead(x, wing, L);
  glassPiece(x, face, pal.face, { bounds: box }); lead(x, face, L);
  glassPiece(x, cap, pal.cap, { bounds: box }); lead(x, cap, L);
  x.fillStyle = pal.beak; x.fill(beak); lead(x, beak, L * .55);
  // 目：黒い玉に白い光（頭頂の青の中、境目のすぐ上）
  const eg = x.createRadialGradient(183, 33, 1, 186, 36, 10);
  eg.addColorStop(0, "#5a5f66"); eg.addColorStop(.35, "#111214"); eg.addColorStop(1, "#000");
  x.fillStyle = eg; x.beginPath(); x.arc(186, 36, 9.5, 0, Math.PI * 2); x.fill();
  x.fillStyle = "rgba(255,255,255,.85)"; x.beginPath(); x.arc(182.5, 32.5, 2.4, 0, Math.PI * 2); x.fill();
  // 吊り輪の跡のような小さな輪（背中）と足
  lead(x, P("M126,188 L120,206 M148,190 L152,206"), L * .7);
}
// 頭・胴・尾を別々の層に描く（同じ大きさで重ねる）
function birdLayers(pal, widthPx) {
  const s = widthPx / 250, P = (k) => new Path2D(BIRD_PATHS[k]), box = [0, 0, 250, 210], L = 6;
  const make = (shadowKeys, draw) => {
    const c = makeCanvas(250 * s * DPR, 212 * s * DPR), x = c.getContext("2d"); x.scale(s * DPR, s * DPR);
    x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 9; x.shadowOffsetY = 4; x.fillStyle = "#000"; shadowKeys.forEach(k => x.fill(P(k))); x.restore();
    draw(x); x.setTransform(1, 0, 0, 1, 0, 0);
    settleMasked(c, c.width, c.height, [c.width * .7, c.height * .9, 0, c.width * 1.1], { desat: .2, far: "#8a8190", grain: .22 });
    return c;
  };
  const tail = make(["tail"], (x) => { glassPiece(x, P("tail"), pal.tail, { bounds: box }); lead(x, P("tail"), L); lead(x, new Path2D("M94,168 C64,182 36,194 14,200"), L * .55); });
  const body = make(["belly", "wing"], (x) => {
    lead(x, new Path2D("M126,188 L120,206 M148,190 L152,206"), L * .7);
    glassPiece(x, P("belly"), pal.belly, { bounds: box }); lead(x, P("belly"), L);
    const wing = P("wing"); glassPiece(x, wing, pal.wing, { bounds: box });
    x.save(); x.clip(wing);
    glassPiece(x, new Path2D("M30,140 C76,124 110,100 136,74 L250,210 L0,210 Z"), pal.wing2, { bounds: box });
    glassPiece(x, new Path2D("M32,154 C78,138 114,112 139,86 L250,210 L0,210 Z"), pal.wing3, { bounds: box });
    x.restore();
    lead(x, new Path2D("M36,141 C78,124 110,100 134,74"), L * .75); lead(x, new Path2D("M38,155 C80,138 114,112 138,86"), L * .75); lead(x, wing, L);
  });
  const head = make(["face", "cap"], (x) => {
    glassPiece(x, P("face"), pal.face, { bounds: box }); lead(x, P("face"), L);
    glassPiece(x, P("cap"), pal.cap, { bounds: box }); lead(x, P("cap"), L);
    x.fillStyle = pal.beak; x.fill(P("beak")); lead(x, P("beak"), L * .55);
    const eg = x.createRadialGradient(183, 33, 1, 186, 36, 10); eg.addColorStop(0, "#5a5f66"); eg.addColorStop(.35, "#111214"); eg.addColorStop(1, "#000");
    x.fillStyle = eg; x.beginPath(); x.arc(186, 36, 9.5, 0, Math.PI * 2); x.fill();
    x.fillStyle = "rgba(255,255,255,.85)"; x.beginPath(); x.arc(182.5, 32.5, 2.4, 0, Math.PI * 2); x.fill();
  });
  return { tail, body, head, h: 212 * s };
}
function birdCanvas(pal, widthPx) {
  const s = widthPx / 250, c = makeCanvas(250 * s * DPR, 212 * s * DPR), x = c.getContext("2d");
  x.scale(s * DPR, s * DPR);
  x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = 10; x.shadowOffsetY = 4; // 壁への落ち影
  x.fillStyle = "#000"; for (const k of ["tail", "belly", "wing", "face", "cap"]) x.fill(new Path2D(BIRD_PATHS[k]));
  x.shadowColor = "transparent";
  drawBird(x, pal, 6);
  x.setTransform(1, 0, 0, 1, 0, 0);
  settleMasked(c, c.width, c.height, [c.width * .7, c.height * .9, 0, c.width * 1.1], { desat: .2, far: "#8a8190", grain: .22 });
  return c;
}

/* ============================================================
   ステンドグラスのバラとツタ（アーチに沿わせる）
============================================================ */
function glassRose(x, cx, cy, r, palette, rot, L) {
  const [outer, mid, inner, core] = palette;
  const ring = (n, r0, r1, col, off) => {
    for (let i = 0; i < n; i++) {
      const a0 = rot + off + i / n * Math.PI * 2, a1 = a0 + Math.PI * 2 / n, am = (a0 + a1) / 2;
      const p = new Path2D();
      p.moveTo(cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0);
      p.bezierCurveTo(cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1, cx + Math.cos(am - .25) * r1 * 1.1, cy + Math.sin(am - .25) * r1 * 1.1, cx + Math.cos(am) * r1, cy + Math.sin(am) * r1);
      p.bezierCurveTo(cx + Math.cos(am + .25) * r1 * 1.1, cy + Math.sin(am + .25) * r1 * 1.1, cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1, cx + Math.cos(a1) * r0, cy + Math.sin(a1) * r0);
      p.arc(cx, cy, r0, a1, a0, true); p.closePath();
      glassPiece(x, p, col, { bounds: [cx - r * 1.3, cy - r * 1.3, r * 2.6, r * 2.6], grain: .35 }); lead(x, p, L);
    }
  };
  ring(5, r * .5, r, outer, 0);
  ring(5, r * .28, r * .7, mid, Math.PI / 5);
  ring(4, r * .12, r * .42, inner, .3);
  const c = new Path2D(); c.arc(cx, cy, r * .14, 0, Math.PI * 2);
  glassPiece(x, c, core, { bounds: [cx - r, cy - r, r * 2, r * 2], grain: .35 }); lead(x, c, L);
}
function glassLeaf(x, lx, ly, s, ang, col, L, ivy) {
  const ca = Math.cos(ang), sa = Math.sin(ang), Q = (u, v) => [lx + ca * u - sa * v, ly + sa * u + ca * v];
  const p = new Path2D();
  if (ivy) { // 3つに分かれたツタの葉
    p.moveTo(...Q(0, 0)); p.bezierCurveTo(...Q(s * .1, -s * .5), ...Q(s * .35, -s * .7), ...Q(s * .5, -s * .5));
    p.bezierCurveTo(...Q(s * .6, -s * .35), ...Q(s * .7, -s * .3), ...Q(s, 0));
    p.bezierCurveTo(...Q(s * .7, s * .3), ...Q(s * .6, s * .35), ...Q(s * .5, s * .5));
    p.bezierCurveTo(...Q(s * .35, s * .7), ...Q(s * .1, s * .5), ...Q(0, 0));
  } else {
    p.moveTo(...Q(0, 0)); p.bezierCurveTo(...Q(s * .3, -s * .38), ...Q(s * .75, -s * .32), ...Q(s, 0)); p.bezierCurveTo(...Q(s * .75, s * .32), ...Q(s * .3, s * .38), ...Q(0, 0));
  }
  glassPiece(x, p, col, { bounds: [lx - s, ly - s, s * 2, s * 2], grain: .3 }); lead(x, p, L);
  const v = new Path2D(); v.moveTo(...Q(s * .08, 0)); v.lineTo(...Q(s * .82, 0)); lead(x, v, L * .55);
}

/* ============================================================
   石の質感づくり：重ねたノイズ、内側の陰影、目地へ落ちる影
============================================================ */
// つなぎ目の出ないノイズ（数段の細かさを重ねる）
function fractalNoise(size, seed, octaves = [4, 8, 16, 32, 64, 128], gain = .55) {
  const rnd = rng(seed), img = new ImageData(size, size), acc = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (const f of octaves) {
    const lat = new Float32Array(f * f); for (let i = 0; i < lat.length; i++) lat[i] = rnd();
    const step = size / f;
    for (let y = 0; y < size; y++) {
      const gy = y / step, y0 = Math.floor(gy) % f, y1 = (y0 + 1) % f, ty = gy - Math.floor(gy), sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const gx = x / step, x0 = Math.floor(gx) % f, x1 = (x0 + 1) % f, tx = gx - Math.floor(gx), sx = tx * tx * (3 - 2 * tx);
        const a = lat[y0 * f + x0], b = lat[y0 * f + x1], c = lat[y1 * f + x0], d = lat[y1 * f + x1];
        acc[y * size + x] += amp * ((a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy);
      }
    }
    total += amp; amp *= gain;
  }
  for (let i = 0; i < acc.length; i++) { const v = Math.max(0, Math.min(255, (acc[i] / total - .5) * 2.2 * 255 + 128)); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  const c = makeCanvas(size, size); c.getContext("2d").putImageData(img, 0, 0); return c;
}
const NOISE = {};
function noises() {
  if (!NOISE.fine) { NOISE.fine = fractalNoise(256, 31, [16, 32, 64, 128], .6); NOISE.coarse = fractalNoise(256, 57, [2, 4, 8, 16], .55); }
  return NOISE;
}
function noiseFill(x, path, src, mode, alpha, scale, rnd, b) {
  x.save(); x.clip(path);
  const pat = x.createPattern(src, "repeat"); const m = new DOMMatrix();
  m.translateSelf(rnd() * 256, rnd() * 256); m.scaleSelf(scale, scale); pat.setTransform(m);
  x.globalCompositeOperation = mode; x.globalAlpha = alpha; x.fillStyle = pat; x.fillRect(b[0], b[1], b[2], b[3]);
  x.restore();
}
// 内側の陰影：上と左は光が当たり、下と右に影
function innerBevel(x, path, b, size, dark = .55, light = .3) {
  const ring = new Path2D(); ring.rect(b[0] - 50, b[1] - 50, b[2] + 100, b[3] + 100); ring.addPath(path);
  x.save(); x.clip(path);
  x.shadowColor = `rgba(10,6,3,${dark})`; x.shadowBlur = size * 1.6; x.shadowOffsetX = -size * .7; x.shadowOffsetY = -size * .9;
  x.fillStyle = "#000"; x.fill(ring, "evenodd");
  x.shadowColor = `rgba(255,244,225,${light})`; x.shadowBlur = size; x.shadowOffsetX = size * .5; x.shadowOffsetY = size * .6;
  x.fill(ring, "evenodd");
  x.restore();
}
// 欠けのある石の輪郭
function chippedRect(px, py, w, h, rnd, jit) {
  const p = new Path2D(), pts = [];
  const n = 3;
  for (let i = 0; i <= n; i++) pts.push([px + w * i / n + (i % n ? (rnd() - .5) * jit : 0), py + (rnd() - .5) * jit]);
  for (let i = 1; i <= n; i++) pts.push([px + w + (rnd() - .5) * jit, py + h * i / n]);
  for (let i = n - 1; i >= 0; i--) pts.push([px + w * i / n + (rnd() - .5) * jit, py + h + (rnd() - .5) * jit]);
  for (let i = n - 1; i > 0; i--) pts.push([px + (rnd() - .5) * jit, py + h * i / n]);
  const r = Math.min(w, h) * .12;
  p.moveTo((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
  for (let i = 1; i <= pts.length; i++) { const a = pts[i % pts.length], b2 = pts[(i + 1) % pts.length]; p.quadraticCurveTo(a[0], a[1], (a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2); }
  p.closePath(); return p;
}
// 外壁の切石1個
function ashlar(x, px, py, w, h, rnd, o) {
  const N = noises(), p = chippedRect(px, py, w, h, rnd, Math.min(w, h) * .06), b = [px - 4, py - 4, w + 8, h + 8];
  const hue = o.hue + (rnd() - .5) * 5, sat = o.sat + (rnd() - .5) * 5, l = o.l + (rnd() - .5) * 7;
  x.save(); x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = 3; x.shadowOffsetX = 1; x.shadowOffsetY = 2;
  x.fillStyle = `hsl(${hue} ${sat}% ${l}%)`; x.fill(p); x.restore();
  noiseFill(x, p, N.coarse, "overlay", .32, 1.2 + rnd() * .8, rnd, b);
  noiseFill(x, p, N.fine, "overlay", .3, .5, rnd, b);
  noiseFill(x, p, N.fine, "soft-light", .35, .22, rnd, b);
  // 雨だれのしみ（下に向かって暗く）
  if (rnd() < .35) { x.save(); x.clip(p); const g = x.createLinearGradient(0, py, 0, py + h); g.addColorStop(0, "rgba(40,30,20,0)"); g.addColorStop(1, `rgba(40,30,20,${.1 + rnd() * .2})`); x.fillStyle = g; x.fillRect(px, py, w, h); x.restore(); }
  // ノミの跡・小さな穴
  x.save(); x.clip(p);
  for (let i = 0; i < w * h / 90; i++) { x.fillStyle = rnd() < .55 ? `rgba(30,20,12,${rnd() * .22})` : `rgba(255,245,230,${rnd() * .12})`; x.fillRect(px + rnd() * w, py + rnd() * h, 1 + rnd() * 1.5, 1 + rnd() * 1.2); }
  x.restore();
  innerBevel(x, p, b, Math.max(2, Math.min(w, h) * .07));
}
// 角を少し丸めた多角形
function roundedPoly(pts, r) {
  const p = new Path2D(), n = pts.length;
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const p1 = lerp(b, a, Math.min(.45, r / la)), p2 = lerp(b, c, Math.min(.45, r / lc));
    i ? p.lineTo(...p1) : p.moveTo(...p1); p.quadraticCurveTo(b[0], b[1], ...p2);
  }
  p.closePath(); return p;
}
// 四角い敷石1個（遠近に合わせた台形）
function sett(x, q, rnd, light) {
  const N = noises();
  const xs = q.map(v => v[0]), ys = q.map(v => v[1]);
  const b = [Math.min(...xs) - 4, Math.min(...ys) - 4, Math.max(...xs) - Math.min(...xs) + 8, Math.max(...ys) - Math.min(...ys) + 8];
  const hgt = b[3] - 8, p = roundedPoly(q, hgt * .16);
  const tone = 40 + rnd() * 14, hue = rnd() < .55 ? 30 : 210, sat = 4 + rnd() * 4;
  x.save(); x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = hgt * .3; x.shadowOffsetY = hgt * .14;
  x.fillStyle = `hsl(${hue} ${sat}% ${tone}%)`; x.fill(p); x.restore();
  noiseFill(x, p, N.coarse, "overlay", .3, .7 + rnd() * .6, rnd, b);
  noiseFill(x, p, N.fine, "soft-light", .5, .22 + hgt * .004, rnd, b);
  x.save(); x.clip(p);
  // 手前の面（下側）は暗く、上面は奥から光を受ける
  const g = x.createLinearGradient(0, b[1], 0, b[1] + b[3]);
  g.addColorStop(0, `rgba(255,246,230,${.12 + light * .22})`); g.addColorStop(.6, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.4)");
  x.fillStyle = g; x.fillRect(b[0], b[1], b[2], b[3]);
  if (light > .25) { const cxq = (q[0][0] + q[1][0]) / 2, cyq = b[1] + b[3] * .35, sg = x.createRadialGradient(cxq, cyq, 0, cxq, cyq, b[2] * .45); sg.addColorStop(0, `rgba(255,228,170,${light * .45})`); sg.addColorStop(1, "rgba(255,228,170,0)"); x.fillStyle = sg; x.fillRect(b[0], b[1], b[2], b[3]); }
  for (let i = 0; i < b[2] * b[3] / 60; i++) { x.fillStyle = rnd() < .5 ? `rgba(20,15,10,${rnd() * .3})` : `rgba(255,250,240,${rnd() * .15})`; x.fillRect(b[0] + rnd() * b[2], b[1] + rnd() * b[3], 1.2, 1.2); }
  x.restore();
  innerBevel(x, p, b, Math.max(1.5, hgt * .12), .55, .22);
}
// 石畳の丸石1個
function cobble(x, cx0, cy0, rw, rh, rnd, light) {
  const N = noises(), n = 9, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .82 + rnd() * .28; pts.push([cx0 + Math.cos(a) * rw * k, cy0 + Math.sin(a) * rh * k]); }
  const p = new Path2D(); p.moveTo((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
  for (let i = 1; i <= n; i++) { const a = pts[i % n], b2 = pts[(i + 1) % n]; p.quadraticCurveTo(a[0], a[1], (a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2); }
  p.closePath();
  const b = [cx0 - rw * 1.3, cy0 - rh * 1.3, rw * 2.6, rh * 2.6];
  const tone = 42 + rnd() * 10, warm = rnd() < .6;
  x.save(); x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = rh * .5; x.shadowOffsetY = rh * .25;
  x.fillStyle = warm ? `hsl(32 7% ${tone}%)` : `hsl(215 5% ${tone}%)`; x.fill(p); x.restore();
  noiseFill(x, p, N.coarse, "overlay", .3, .8 + rnd() * .5, rnd, b);
  noiseFill(x, p, N.fine, "soft-light", .45, .25 + rh * .003, rnd, b);
  // 丸みの陰影：上がふくらんで明るく、下側は暗い
  x.save(); x.clip(p);
  const g = x.createRadialGradient(cx0 - rw * .2, cy0 - rh * .45, 0, cx0, cy0, Math.max(rw, rh) * 1.1);
  g.addColorStop(0, `rgba(255,248,235,${.18 + light * .25})`); g.addColorStop(.55, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.55)");
  x.fillStyle = g; x.fillRect(b[0], b[1], b[2], b[3]);
  // ろうそくの近くでは、表面に小さな光の反射
  if (light > .25) { const sg = x.createRadialGradient(cx0 - rw * .15, cy0 - rh * .4, 0, cx0 - rw * .15, cy0 - rh * .4, rw * .5); sg.addColorStop(0, `rgba(255,225,170,${light * .55})`); sg.addColorStop(1, "rgba(255,225,170,0)"); x.fillStyle = sg; x.fillRect(b[0], b[1], b[2], b[3]); }
  x.restore();
  innerBevel(x, p, b, Math.max(1.5, rh * .18), .5, .18);
}

/* ============================================================
   背景：屋敷の正面（夜空、砂岩の外壁、窓、ランタン、石段、石畳の道、芝、ろうそく）
============================================================ */
function stoneBlock(x, px, py, w, h, rnd, tone, sat = 20, hue = 34) {
  const l = tone + rnd() * 7;
  const g = x.createLinearGradient(px, py, px + w * .3, py + h);
  g.addColorStop(0, `hsl(${hue} ${sat}% ${l + 4}%)`); g.addColorStop(1, `hsl(${hue - 4} ${sat}% ${l - 5}%)`);
  x.fillStyle = g; x.fillRect(px, py, w, h);
  x.fillStyle = "rgba(255,240,220,.14)"; x.fillRect(px, py, w, 1.5); x.fillRect(px, py, 1.5, h);
  x.fillStyle = "rgba(40,25,15,.28)"; x.fillRect(px, py + h - 2, w, 2); x.fillRect(px + w - 1.5, py, 1.5, h);
}
function glow(x, gx, gy, r, color, a) {
  const g = x.createRadialGradient(gx, gy, 0, gx, gy, r);
  g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`);
  x.save(); x.globalCompositeOperation = "screen"; x.fillStyle = g; x.fillRect(gx - r, gy - r, r * 2, r * 2); x.restore();
}
// 明かりのともった窓：石の窓枠（迫石と側石）、奥行きのある窓の内側、ひだのあるカーテン、桟、ガラスの映り込み
function drawWindow(x, wx, wy, ww, wh, rnd) {
  const r = ww / 2, N = noises(), fw = ww * .16, spring = wy + r;
  const shape = (p, ox, oy, w2, h2) => { p.moveTo(ox, oy + h2); p.lineTo(ox, oy + w2 / 2); p.arc(ox + w2 / 2, oy + w2 / 2, w2 / 2, Math.PI, 0); p.lineTo(ox + w2, oy + h2); p.closePath(); };
  // 窓枠は壁から張り出しているので、まず枠全体の影を壁に落とす
  { const sil = new Path2D(); sil.moveTo(wx - fw * 1.18, wy + wh); sil.lineTo(wx - fw * 1.18, spring); sil.arc(wx + r, spring, r + fw * 1.25, Math.PI, 0); sil.lineTo(wx + ww + fw * 1.18, wy + wh); sil.closePath();
    x.save(); x.shadowColor = "rgba(0,0,0,.65)"; x.shadowBlur = fw * 1.2; x.shadowOffsetX = fw * .25; x.shadowOffsetY = fw * .55; x.fillStyle = "#5a5045"; x.fill(sil); x.restore(); }
  // 石の窓枠：側石と迫石
  for (const sd of [-1, 1]) {
    let yy = wy + wh; const n = 4, bh = (wy + wh - spring) / n;
    for (let i = 0; i < n; i++) { const w = i % 2 ? fw : fw * 1.18; ashlar(x, sd < 0 ? wx - w : wx + ww, yy - bh, w, bh, rnd, { hue: 36, sat: 13, l: 66 }); yy -= bh; }
  }
  const M = 9;
  for (let i = 0; i < M; i++) {
    const a0 = Math.PI + i / M * Math.PI, a1 = a0 + Math.PI / M, key = i === (M - 1) / 2, ro = r + fw * (key ? 1.3 : 1);
    const p = new Path2D(); p.arc(wx + r, spring, ro, a0 + .01, a1 - .01); p.arc(wx + r, spring, r, a1 - .01, a0 + .01, true); p.closePath();
    const bb = [wx - fw, wy - fw * 1.4, ww + fw * 2, r + fw * 1.4];
    x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 3; x.shadowOffsetY = 2; x.fillStyle = `hsl(36 13% ${62 + rnd() * 8}%)`; x.fill(p); x.restore();
    noiseFill(x, p, N.coarse, "overlay", .32, 1, rnd, bb); noiseFill(x, p, N.fine, "soft-light", .4, .35, rnd, bb);
    innerBevel(x, p, bb, Math.max(1.5, fw * .1));
  }
  // 窓の奥行き：枠の内側に見える石の面（左は明るく、右と上は影）
  const OX = wx, OW = ww, rv = ww * .14;
  { const op = new Path2D(); shape(op, wx, wy, ww, wh); const ob = [wx, wy, ww, wh];
    x.fillStyle = "#94877a"; x.fill(op); noiseFill(x, op, N.fine, "soft-light", .5, .35, rnd, ob);
    x.save(); x.clip(op);
    const sideG = x.createLinearGradient(wx, 0, wx + ww, 0); sideG.addColorStop(0, "rgba(255,240,220,.18)"); sideG.addColorStop(.5, "rgba(0,0,0,.1)"); sideG.addColorStop(1, "rgba(0,0,0,.5)");
    x.fillStyle = sideG; x.fillRect(wx, wy, ww, wh);
    const topG = x.createLinearGradient(0, wy, 0, wy + r * 1.4); topG.addColorStop(0, "rgba(0,0,0,.55)"); topG.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = topG; x.fillRect(wx, wy, ww, r * 1.4);
    x.restore();
    // 奥行きの面と枠の境目（角）
    x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = 1; x.stroke(op);
  }
  wx += rv; ww -= rv * 2; wy += rv; wh -= rv;
  const r2 = ww / 2;
  const gl = new Path2D(); shape(gl, wx, wy, ww, wh);
  // ガラス面の縁に落ちる影（窓枠の奥にはまっている）
  x.save(); x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = rv * .8; x.shadowOffsetX = -rv * .3; x.shadowOffsetY = rv * .4; x.fillStyle = "#3a1e10"; x.fill(gl); x.restore();
  x.save(); x.clip(gl);
  // 部屋の奥：天井付近が明るく、下に向かって落ち着く
  const room = x.createLinearGradient(0, wy, 0, wy + wh); room.addColorStop(0, "#c98d4c"); room.addColorStop(.5, "#8e5428"); room.addColorStop(1, "#3c1e10");
  x.fillStyle = room; x.fillRect(wx, wy, ww, wh);
  const pool = x.createRadialGradient(wx + r2, wy + wh * .3, 0, wx + r2, wy + wh * .3, wh * .6);
  pool.addColorStop(0, "rgba(255,226,160,.95)"); pool.addColorStop(.45, "rgba(240,170,90,.45)"); pool.addColorStop(1, "rgba(240,170,90,0)");
  x.fillStyle = pool; x.fillRect(wx, wy, ww, wh);
  noiseFill(x, gl, N.coarse, "soft-light", .35, 1.2, rnd, [wx, wy, ww, wh]);
  // 奥の壁の額縁と、シャンデリア
  x.strokeStyle = "rgba(90,50,25,.35)"; x.lineWidth = Math.max(1, ww * .02); x.strokeRect(wx + ww * .3, wy + wh * .42, ww * .4, wh * .18);
  const chx = wx + r2, chy = wy + wh * .22;
  glow(x, chx, chy, ww * .75, "255,240,200", .55);
  x.strokeStyle = "rgba(120,80,30,.6)"; x.lineWidth = 1; x.beginPath(); x.moveTo(chx, wy); x.lineTo(chx, chy); x.stroke();
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, px = chx + Math.cos(a) * ww * .14, py = chy + Math.sin(a) * ww * .04; x.fillStyle = "#fffbe8"; x.beginPath(); x.arc(px, py, Math.max(1, ww * .015), 0, Math.PI * 2); x.fill(); glow(x, px, py, ww * .07, "255,245,215", .8); }
  // カーテン（ひだを縦の濃淡で描き、下で束ねる）
  const curtain = (sd) => {
    const p = new Path2D(), ox = sd < 0 ? wx : wx + ww, inX = ox - sd * ww * .22;
    p.moveTo(ox, wy); p.lineTo(inX, wy); p.bezierCurveTo(inX, wy + wh * .4, ox - sd * ww * .05, wy + wh * .55, ox - sd * ww * .07, wy + wh * .66);
    p.bezierCurveTo(ox - sd * ww * .14, wy + wh * .8, ox - sd * ww * .14, wy + wh, ox - sd * ww * .15, wy + wh); p.lineTo(ox, wy + wh); p.closePath();
    x.save(); x.clip(p);
    const g = x.createLinearGradient(wx + (sd < 0 ? 0 : ww * .6), 0, wx + (sd < 0 ? ww * .4 : ww), 0);
    for (let k = 0; k <= 8; k++) g.addColorStop(k / 8, k % 2 ? "#8c1f2c" : "#4a0d17");
    x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
    const v = x.createLinearGradient(0, wy, 0, wy + wh); v.addColorStop(0, "rgba(0,0,0,.35)"); v.addColorStop(.6, "rgba(255,170,120,.06)"); v.addColorStop(1, "rgba(0,0,0,.4)");
    x.fillStyle = v; x.fillRect(wx, wy, ww, wh);
    noiseFill(x, p, N.fine, "soft-light", .4, .3, rnd, [wx, wy, ww, wh]);
    x.restore();
    x.strokeStyle = "#c9a35b"; x.lineWidth = Math.max(1.5, ww * .025); x.beginPath(); x.moveTo(ox - sd * ww * .02, wy + wh * .66); x.lineTo(ox - sd * ww * .16, wy + wh * .64); x.stroke();
  };
  curtain(-1); curtain(1);
  // 上部のひだ飾り

  // ガラスの映り込み（斜めの淡い光）
  const ref = x.createLinearGradient(wx, wy, wx + ww, wy + wh * .6);
  ref.addColorStop(0, "rgba(200,215,255,0)"); ref.addColorStop(.45, "rgba(200,215,255,.10)"); ref.addColorStop(.52, "rgba(200,215,255,.02)"); ref.addColorStop(.6, "rgba(200,215,255,.08)"); ref.addColorStop(1, "rgba(200,215,255,0)");
  x.fillStyle = ref; x.fillRect(wx, wy, ww, wh);
  // 窓の奥行き：枠の内側に落ちる影
  innerBevel(x, gl, [wx, wy, ww, wh], Math.max(4, ww * .08), .7, 0);
  x.restore();
  // 桟（塗装した木。片側に光、片側に影）
  const bw2 = Math.max(2.5, ww * .055);
  const bar = (x1, y1, x2, y2) => {
    x.lineCap = "butt";
    x.strokeStyle = "rgba(0,0,0,.55)"; x.lineWidth = bw2 * 1.25; x.beginPath(); x.moveTo(x1 + bw2 * .4, y1 + bw2 * .5); x.lineTo(x2 + bw2 * .4, y2 + bw2 * .5); x.stroke(); // 影
    x.strokeStyle = "#cfc3ad"; x.lineWidth = bw2; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
    const vert = Math.abs(x2 - x1) < 1;
    x.strokeStyle = "#fbf4e6"; x.lineWidth = bw2 * .3; x.beginPath(); vert ? (x.moveTo(x1 - bw2 * .3, y1), x.lineTo(x2 - bw2 * .3, y2)) : (x.moveTo(x1, y1 - bw2 * .3), x.lineTo(x2, y2 - bw2 * .3)); x.stroke(); // 光の当たる角
  };
  bar(wx + r2, wy, wx + r2, wy + wh);
  for (let k = 1; k < 4; k++) { const yy = wy + r2 + (wh - r2) * k / 4; bar(wx, yy, wx + ww, yy); }
  const arcBar = new Path2D(); arcBar.arc(wx + r2, wy + r2, r2 * .55, Math.PI, 0);
  x.strokeStyle = "#e9dfcd"; x.lineWidth = Math.max(2, ww * .035); x.stroke(arcBar);
  // 窓台（張り出した石。前面と、下から見える裏面）
  wx = OX; ww = OW;
  const sh2 = ww * .15;
  const sill = new Path2D(); sill.rect(wx - fw * 1.3, wy + wh, ww + fw * 2.6, sh2); const sb = [wx - fw * 1.3, wy + wh, ww + fw * 2.6, sh2];
  x.save(); x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = 14; x.shadowOffsetX = 3; x.shadowOffsetY = 10; x.fillStyle = "#bdae98"; x.fill(sill); x.restore();
  x.fillStyle = "#e3d8c5"; x.fillRect(sb[0], sb[1], sb[2], sb[3] * .22);
  x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(sb[0], sb[1] + sb[3] * .78, sb[2], sb[3] * .22);
  noiseFill(x, sill, N.fine, "soft-light", .45, .35, rnd, sb); innerBevel(x, sill, sb, 2);
  // 窓から壁へこぼれる明かり
  glow(x, wx + r, wy + wh * .55, ww * 1.7, "255,200,120", .16);
  glow(x, wx + r, wy + wh + ww * .4, ww * 1.1, "255,190,110", .12);
}
// 壁掛けのランタン
function drawLantern(x, lx, ly, s) {
  x.fillStyle = "#1a1715"; x.fillRect(lx - s * .04, ly - s * .55, s * .08, s * .25); // 腕
  x.beginPath(); x.moveTo(lx - s * .28, ly - s * .3); x.lineTo(lx + s * .28, ly - s * .3); x.lineTo(lx + s * .18, ly - s * .45); x.lineTo(lx - s * .18, ly - s * .45); x.closePath(); x.fill();
  const g = x.createLinearGradient(lx - s * .2, 0, lx + s * .2, 0); g.addColorStop(0, "#e9a457"); g.addColorStop(.5, "#ffe2a6"); g.addColorStop(1, "#d48b40");
  x.fillStyle = g; x.fillRect(lx - s * .2, ly - s * .3, s * .4, s * .55);
  x.strokeStyle = "#1a1715"; x.lineWidth = Math.max(1.5, s * .035);
  x.strokeRect(lx - s * .2, ly - s * .3, s * .4, s * .55); x.beginPath(); x.moveTo(lx, ly - s * .3); x.lineTo(lx, ly + s * .25); x.stroke();
  x.fillStyle = "#1a1715"; x.fillRect(lx - s * .24, ly + s * .25, s * .48, s * .07);
  x.beginPath(); x.moveTo(lx - s * .1, ly + s * .32); x.lineTo(lx + s * .1, ly + s * .32); x.lineTo(lx, ly + s * .45); x.fill();
  glow(x, lx, ly, s * 2.6, "255,180,100", .35);
}
// 鉢植えのトピアリー：小さな葉を球面の向きに合わせて明暗を付け、石の鉢に植える。壁と地面に影を落とす
function drawTopiary(x, px, py, s, rnd, lightDir) {
  const N = noises(), cy = py - s * 1.02, R = s * .5;
  // 壁と地面への影
  x.save(); x.globalAlpha = .45; x.fillStyle = "#000"; x.filter = `blur(${Math.max(4, s * .08)}px)`;
  x.beginPath(); x.ellipse(px - lightDir * s * .12, cy + s * .05, R * .95, R * .9, 0, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.ellipse(px, py + s * .02, s * .38, s * .06, 0, 0, Math.PI * 2); x.fill();
  x.restore();
  // 幹
  x.fillStyle = "#3b2a1c"; x.fillRect(px - s * .035, cy + R * .7, s * .07, py - s * .42 - (cy + R * .7));
  // 葉の玉：奥（暗い葉）から手前（明るい葉）へ
  const g0 = x.createRadialGradient(px, cy, 0, px, cy, R); g0.addColorStop(0, "#1d3a1d"); g0.addColorStop(1, "#0d1c0e");
  x.fillStyle = g0; x.beginPath(); x.arc(px, cy, R * .93, 0, Math.PI * 2); x.fill();
  const lx = lightDir * .55, ly = -.6, lz = .58;
  const leaves = [];
  for (let i = 0; i < Math.round(1200 * Math.min(1.4, s / 120)); i++) {
    const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, rr = Math.sqrt(1 - u * u);
    const nx = rr * Math.cos(th), ny = u, nz = rr * Math.sin(th);
    if (nz < -.1) continue;
    const bump = 1 + (rnd() - .5) * .12;
    leaves.push({ x: px + nx * R * bump, y: cy + ny * R * bump, z: nz, l: Math.max(0, nx * lx + ny * ly + nz * lz) });
  }
  leaves.sort((a, b) => a.z - b.z);
  for (const f of leaves) {
    const lum = 9 + f.l * 30 + rnd() * 6, hue = 88 + rnd() * 22 + f.l * 10;
    x.fillStyle = `hsl(${hue} ${24 + f.l * 14}% ${lum}%)`;
    x.save(); x.translate(f.x, f.y); x.rotate(rnd() * Math.PI);
    x.beginPath(); x.ellipse(0, 0, s * (.028 + rnd() * .018), s * (.014 + rnd() * .01), 0, 0, Math.PI * 2); x.fill();
    if (f.l > .65 && rnd() < .3) { x.fillStyle = "rgba(255,235,180,.35)"; x.beginPath(); x.ellipse(-s * .005, -s * .004, s * .01, s * .005, 0, 0, Math.PI * 2); x.fill(); }
    x.restore();
  }
  // 下側の陰り
  const ao = x.createLinearGradient(0, cy - R * .2, 0, cy + R); ao.addColorStop(0, "rgba(0,0,0,0)"); ao.addColorStop(1, "rgba(0,0,0,.45)");
  x.save(); x.beginPath(); x.arc(px, cy, R * 1.05, 0, Math.PI * 2); x.clip(); x.fillStyle = ao; x.fillRect(px - R * 1.2, cy - R * 1.2, R * 2.4, R * 2.4); x.restore();
  // 石の鉢（縁・胴・脚）
  const urn = new Path2D();
  const top = py - s * .44;
  urn.moveTo(px - s * .36, top); urn.lineTo(px + s * .36, top); urn.lineTo(px + s * .36, top + s * .05);
  urn.bezierCurveTo(px + s * .34, top + s * .2, px + s * .2, top + s * .28, px + s * .1, top + s * .31);
  urn.lineTo(px + s * .09, py - s * .06); urn.lineTo(px + s * .2, py - s * .04); urn.lineTo(px + s * .2, py); urn.lineTo(px - s * .2, py); urn.lineTo(px - s * .2, py - s * .04); urn.lineTo(px - s * .09, py - s * .06); urn.lineTo(px - s * .1, top + s * .31);
  urn.bezierCurveTo(px - s * .2, top + s * .28, px - s * .34, top + s * .2, px - s * .36, top + s * .05); urn.closePath();
  const ub = [px - s * .4, top - 4, s * .8, py - top + 8];
  const ug = x.createLinearGradient(px - s * .36, 0, px + s * .36, 0);
  ug.addColorStop(0, lightDir > 0 ? "#5d544a" : "#d8ccb7"); ug.addColorStop(.45, "#b8ab96"); ug.addColorStop(1, lightDir > 0 ? "#d8ccb7" : "#5d544a");
  x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 8; x.shadowOffsetY = 4; x.fillStyle = ug; x.fill(urn); x.restore();
  noiseFill(x, urn, N.coarse, "overlay", .35, .8, rnd, ub); noiseFill(x, urn, N.fine, "soft-light", .5, .3, rnd, ub);
  x.save(); x.clip(urn);
  x.fillStyle = "rgba(255,245,225,.25)"; x.fillRect(px - s * .36, top, s * .72, s * .03); // 縁の光
  x.fillStyle = "rgba(0,0,0,.3)"; x.fillRect(px - s * .36, top + s * .05, s * .72, s * .02);
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(70,90,40,${rnd() * .35})`; x.beginPath(); x.arc(px + (rnd() - .5) * s * .6, top + s * .1 + rnd() * s * .25, rnd() * s * .02, 0, Math.PI * 2); x.fill(); } // 苔
  x.restore();
}
function drawBackground(x, W, H, G) {
  const rnd = rng(7);
  const { cx, D, top, floor, t, pathTop, stepH, cornice } = G, R = D / 2, spring = top + R;
  // 夜空
  const sky = x.createLinearGradient(0, 0, 0, cornice); sky.addColorStop(0, "#141a33"); sky.addColorStop(1, "#2f2c47");
  x.fillStyle = sky; x.fillRect(0, 0, W, cornice);
  for (let i = 0; i < W * cornice / 1800; i++) { x.fillStyle = `rgba(255,255,240,${.3 + rnd() * .6})`; x.fillRect(rnd() * W, rnd() * cornice * .9, 1.2, 1.2); }
  glow(x, W * .82, cornice * .35, D * .6, "220,225,255", .25);
  // 外壁（砂岩の切石）
  const wallTop = cornice + D * .14;
  // 目地（奥まったモルタル）
  const mortar = new Path2D(); mortar.rect(0, wallTop, W, floor - wallTop);
  x.fillStyle = "#6b5f52"; x.fill(mortar); noiseFill(x, mortar, noises().fine, "overlay", .6, .5, rnd, [0, wallTop, W, floor - wallTop]);
  const rowH = Math.max(24, D * .15);
  let r = 0;
  for (let y = floor - rowH; y > wallTop - rowH; y -= rowH, r++) {
    let px = -rnd() * rowH * 2;
    const rh = r % 3 === 2 ? rowH * .62 : rowH; // ときどき薄い段をはさむ
    const yy = r % 3 === 2 ? y + rowH - rh : y;
    while (px < W) { const w = rowH * (1.6 + rnd() * 1.6); ashlar(x, px + 2, yy + 2, w - 4, rh - 4, rnd, { hue: 33, sat: 20, l: 50 }); px += w; }
    if (r % 3 === 2) y += rowH - rh;
  }
  // 軒の蛇腹
  const cg = x.createLinearGradient(0, cornice, 0, wallTop); cg.addColorStop(0, "#e9dcc6"); cg.addColorStop(.45, "#b9a88f"); cg.addColorStop(.55, "#8e7f6b"); cg.addColorStop(1, "#cbbca4");
  x.fillStyle = cg; x.fillRect(0, cornice, W, wallTop - cornice);
  { const cp = new Path2D(`M0 ${cornice}H${W}V${wallTop}H0Z`), bb = [0, cornice, W, wallTop - cornice]; noiseFill(x, cp, noises().coarse, "overlay", .35, 1.5, rnd, bb); noiseFill(x, cp, noises().fine, "soft-light", .4, .4, rnd, bb); }
  x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, wallTop, W, D * .03);
  for (let px = 0; px < W; px += D * .12) { x.fillStyle = "rgba(60,45,30,.35)"; x.fillRect(px, cornice + (wallTop - cornice) * .62, D * .05, (wallTop - cornice) * .3); }
  // 窓（扉の左右）
  const ww = D * .5, wh = h2 => h2;
  for (const s of [-1, 1]) for (const k of [1, 2]) {
    const wx = cx + s * (R + t + D * (.6 + (k - 1) * 1.05)) - (s < 0 ? ww : 0), wy = top + D * .2;
    if (wx + ww < -ww || wx > W + ww) continue;
    drawWindow(x, wx, wy, ww, (floor - D * .3) - wy, rnd);
  }
  // 基礎の帯
  const pg = x.createLinearGradient(0, floor, 0, pathTop); pg.addColorStop(0, "#8b7d6b"); pg.addColorStop(1, "#5b5045");
  x.fillStyle = pg; x.fillRect(0, floor, W, pathTop - floor);
  { const bp = new Path2D(`M0 ${floor}H${W}V${pathTop}H0Z`), bb = [0, floor, W, pathTop - floor]; noiseFill(x, bp, noises().coarse, "overlay", .4, 1.2, rnd, bb); noiseFill(x, bp, noises().fine, "soft-light", .45, .4, rnd, bb);
    for (let px = -rnd() * D; px < W; px += D * (.7 + rnd() * .5)) { x.fillStyle = "rgba(30,22,15,.45)"; x.fillRect(px, floor, 2, pathTop - floor); } }
  // 芝
  const lg = x.createLinearGradient(0, pathTop, 0, H); lg.addColorStop(0, "#1f3220"); lg.addColorStop(1, "#0f1a10");
  x.fillStyle = lg; x.fillRect(0, pathTop, W, H - pathTop);
  { const gp = new Path2D(`M0 ${pathTop}H${W}V${H}H0Z`), bb = [0, pathTop, W, H - pathTop]; noiseFill(x, gp, noises().coarse, "overlay", .55, 2.5, rnd, bb); noiseFill(x, gp, noises().fine, "soft-light", .5, .5, rnd, bb); }
  for (let i = 0; i < W * (H - pathTop) / 40; i++) {
    const gx = rnd() * W, gy = pathTop + rnd() * (H - pathTop), s = 2 + (gy - pathTop) / (H - pathTop) * 7;
    x.strokeStyle = `hsl(${95 + rnd() * 30} 35% ${10 + rnd() * 16}%)`; x.lineWidth = 1; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (rnd() - .5) * s, gy - s); x.stroke();
  }
  // 石畳の道（手前ほど広い）
  const half = (y) => { const k = (y - pathTop) / (H - pathTop); return D * .62 + (Math.max(W * .46, D * 1.6) - D * .62) * k; };
  x.fillStyle = "#3a3836";
  x.beginPath(); x.moveTo(cx - half(pathTop), pathTop); x.lineTo(cx + half(pathTop), pathTop); x.lineTo(cx + half(H), H); x.lineTo(cx - half(H), H); x.closePath(); x.fill();
  x.save(); x.clip();
  x.fillStyle = "#2b2723"; x.fillRect(0, pathTop, W, H - pathTop);
  noiseFill(x, new Path2D(`M0 ${pathTop}H${W}V${H}H0Z`), noises().fine, "overlay", .5, .6, rnd, [0, pathTop, W, H - pathTop]);
  const lightAt = (px, py) => { let v = Math.max(0, 1 - Math.hypot(px - cx, (py - pathTop) * 1.4) / (D * 1.6)) * .5; for (const c of G.candles) v += Math.max(0, 1 - Math.hypot(px - c.x, (py - c.y) * 1.3) / (c.s * 3.2)) * .8; return Math.min(1, v); };
  // 消失点に向かって並ぶ四角い敷石。段ごとに半個ずらす
  const hT = half(pathTop), hB = half(H), vpY = pathTop - hT * (H - pathTop) / (hB - hT);
  const X = (u, yy) => cx + u * (yy - vpY) / (H - vpY);
  const sw = hB * 2 / 9; // 手前での1個の幅（ground単位）
  let y0 = pathTop, row = 0;
  const firstH = D * .05, ratio = 1 + firstH / (pathTop - vpY);
  while (y0 < H) {
    const y1 = vpY + (y0 - vpY) * ratio, rh = y1 - y0, gap = Math.max(1.2, rh * .09);
    const off = (row % 2) * sw * .5 + (rnd() - .5) * sw * .1;
    for (let u = -hB - sw - off; u < hB + sw; ) {
      const w = sw * (.85 + rnd() * .3), u0 = u, u1 = u + w;
      const j = () => (rnd() - .5) * rh * .08;
      const q = [[X(u0, y0 + gap / 2) + gap / 2 + j(), y0 + gap / 2 + j()], [X(u1, y0 + gap / 2) - gap / 2 + j(), y0 + gap / 2 + j()], [X(u1, y1 - gap / 2) - gap / 2 + j(), y1 - gap / 2 + j()], [X(u0, y1 - gap / 2) + gap / 2 + j(), y1 - gap / 2 + j()]];
      const mx = (q[0][0] + q[2][0]) / 2, my = (y0 + y1) / 2;
      sett(x, q, rnd, lightAt(mx, my));
      u += w;
    }
    y0 = y1; row++;
  }
  x.restore();
  // 道の縁石
  x.strokeStyle = "#a59c90"; x.lineWidth = Math.max(2, D * .02);
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * half(pathTop), pathTop); x.lineTo(cx + s * half(H), H); x.stroke(); }
  // 石段（3段、下ほど広い）
  for (let i = 2; i >= 0; i--) {
    const sy = floor + i * stepH, sw = D + t * 2 + D * .3 * (i + 1);
    const sp = new Path2D(); sp.rect(cx - sw / 2, sy, sw, stepH); const sb = [cx - sw / 2, sy, sw, stepH];
    x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 6; x.shadowOffsetY = 3; x.fillStyle = "#b0a28d"; x.fill(sp); x.restore();
    x.fillStyle = "#d6c9b3"; x.fillRect(cx - sw / 2, sy, sw, stepH * .3);
    noiseFill(x, sp, noises().coarse, "overlay", .35, 1, rnd, sb); noiseFill(x, sp, noises().fine, "soft-light", .45, .35, rnd, sb);
    for (let px = cx - sw / 2 + sw * (.18 + rnd() * .1); px < cx + sw / 2; px += sw * (.22 + rnd() * .12)) { x.fillStyle = "rgba(40,30,20,.4)"; x.fillRect(px, sy, 1.5, stepH); }
    x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(cx - sw / 2, sy + stepH - 2, sw, 2);
  }
  // 扉まわりの石枠
  x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 24; x.shadowOffsetY = 8; x.fillStyle = "#6c6050";
  x.beginPath(); x.moveTo(cx - R - t, floor); x.lineTo(cx - R - t, spring); x.arc(cx, spring, R + t, Math.PI, 0); x.lineTo(cx + R + t, floor); x.closePath(); x.fill(); x.restore();
  const jamb = (sx) => { let yy = floor; const n = 5, bh = (floor - spring) / n; for (let i = 0; i < n; i++) { const w = i % 2 ? t : t * 1.12; ashlar(x, sx < 0 ? cx - R - w : cx + R, yy - bh + 1, w, bh - 2, rnd, { hue: 36, sat: 14, l: 64 }); yy -= bh; } };
  jamb(-1); jamb(1);
  const N = 15;
  for (let i = 0; i < N; i++) {
    const a0 = Math.PI + i / N * Math.PI, a1 = a0 + Math.PI / N, key = i === (N - 1) / 2;
    const ro = R + t * (key ? 1.35 : 1), ri = R;
    const p = new Path2D(); p.arc(cx, spring, ro, a0 + .004, a1 - .004); p.arc(cx, spring, ri, a1 - .004, a0 + .004, true); p.closePath();
    const am = (a0 + a1) / 2, l = 60 + rnd() * 6 + (key ? 4 : 0);
    const g = x.createLinearGradient(cx + Math.cos(am) * ri, spring + Math.sin(am) * ri, cx + Math.cos(am) * ro, spring + Math.sin(am) * ro);
    g.addColorStop(0, `hsl(34 14% ${l - 8}%)`); g.addColorStop(.3, `hsl(34 14% ${l + 2}%)`); g.addColorStop(1, `hsl(32 12% ${l - 6}%)`);
    x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 3; x.shadowOffsetY = 2; x.fillStyle = g; x.fill(p); x.restore();
    const bb = [cx - ro, spring - ro, ro * 2, ro];
    noiseFill(x, p, noises().coarse, "overlay", .5, 1, rnd, bb); noiseFill(x, p, noises().fine, "overlay", .65, .45, rnd, bb);
    innerBevel(x, p, bb, Math.max(2, t * .07));
  }
  const trim = new Path2D(); trim.moveTo(cx - R + 1, floor); trim.lineTo(cx - R + 1, spring); trim.arc(cx, spring, R - 1, Math.PI, 0); trim.lineTo(cx + R - 1, floor);
  const tg = x.createLinearGradient(cx - R, top, cx + R, floor); tg.addColorStop(0, "#f3dcae"); tg.addColorStop(.45, "#9c7a4c"); tg.addColorStop(.7, "#e3c58f"); tg.addColorStop(1, "#6e5332");
  x.strokeStyle = tg; x.lineWidth = Math.max(3, D * .018); x.stroke(trim);
  // アーチの上の石の棚（鳥の足場）。下から見上げるので、上面は見えず、前面と持ち送りが見える
  {
    const { ledgeTop: ly, ledgeH: lh, ledgeHalf: lhw } = G, lb = [cx - lhw, ly, lhw * 2, lh], N = noises();
    // 持ち送り（棚を支える小さな石）
    for (const ox of [-(R + t * 1.05), -R * .5, R * .5, R + t * 1.05]) {
      const cw = t * .55, ch = lh * 1.5, bx2 = cx + ox - cw / 2, by2 = ly + lh;
      const cp = new Path2D(); cp.moveTo(bx2, by2); cp.lineTo(bx2 + cw, by2); cp.lineTo(bx2 + cw, by2 + ch * .35); cp.bezierCurveTo(bx2 + cw, by2 + ch, bx2 + cw * .5, by2 + ch, bx2 + cw * .35, by2 + ch); cp.bezierCurveTo(bx2 + cw * .1, by2 + ch * .9, bx2, by2 + ch * .6, bx2, by2 + ch * .35); cp.closePath();
      const cb = [bx2 - 2, by2 - 2, cw + 4, ch + 4];
      x.save(); x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = 6; x.shadowOffsetY = 4; x.fillStyle = "#a6987f"; x.fill(cp); x.restore();
      noiseFill(x, cp, N.fine, "soft-light", .45, .35, rnd, cb); innerBevel(x, cp, cb, 2.5);
      if (Math.abs(ox) < R) { const g = x.createLinearGradient(0, by2, 0, by2 + ch); g.addColorStop(0, "rgba(0,0,0,.35)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.save(); x.clip(cp); x.fillStyle = g; x.fillRect(cb[0], cb[1], cb[2], cb[3]); x.restore(); }
    }
    // 棚の下の影（壁に落ちる）
    const sg = x.createLinearGradient(0, ly + lh, 0, ly + lh * 2.4); sg.addColorStop(0, "rgba(0,0,0,.5)"); sg.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = sg; x.fillRect(cx - lhw, ly + lh, lhw * 2, lh * 1.4);
    // 棚の前面：上の縁（明るい）→ 反りのある繰形 → 平らな帯 → 下面（暗い）
    const lp = new Path2D(); lp.rect(cx - lhw, ly, lhw * 2, lh);
    x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 8; x.shadowOffsetY = 5; x.fillStyle = "#b3a58d"; x.fill(lp); x.restore();
    const pg = x.createLinearGradient(0, ly, 0, ly + lh);
    pg.addColorStop(0, "#e4d8c3"); pg.addColorStop(.16, "#d2c5ae"); pg.addColorStop(.18, "#7d705f"); pg.addColorStop(.3, "#9c8f7a"); pg.addColorStop(.55, "#d0c3ab"); pg.addColorStop(.6, "#bcae96"); pg.addColorStop(.86, "#a99b83"); pg.addColorStop(.88, "#5f5447"); pg.addColorStop(1, "#4a4138");
    x.fillStyle = pg; x.fill(lp);
    noiseFill(x, lp, N.coarse, "overlay", .3, 1.2, rnd, lb); noiseFill(x, lp, N.fine, "soft-light", .45, .35, rnd, lb);
    // 両端の切り口
    for (const sd of [-1, 1]) { x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(sd < 0 ? cx - lhw : cx + lhw - 2, ly, 2, lh); }
    // 鳥の足元の接地影
    for (const sd of [-1, 1]) { const fx = cx + sd * G.birdX; const eg = x.createRadialGradient(fx, ly + 1, 0, fx, ly + 1, D * .07); eg.addColorStop(0, "rgba(0,0,0,.45)"); eg.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = eg; x.fillRect(fx - D * .08, ly - D * .02, D * .16, D * .05); }
  }
  // 扉の左右のランタンとトピアリー
  for (const s of [-1, 1]) {
    drawLantern(x, cx + s * (R + t + D * .2), top + D * .62, D * .22);
    drawTopiary(x, cx + s * (D / 2 + t + D * .32 + D * .3), pathTop + D * .02, D * .6, rnd, -s);
  }
  // 門灯の明かり
  glow(x, cx, top + D * .4, D * 1.5, "255,200,140", .22);
  // ろうそくの台（炎は別に重ねて揺らす）
  for (const c of G.candles) {
    const s = c.s;
    glow(x, c.x, c.y - s * .9, s * 4, "255,175,90", .32);
    x.fillStyle = "rgba(0,0,0,.35)"; x.beginPath(); x.ellipse(c.x + s * .15, c.y + s * .05, s * .5, s * .12, 0, 0, Math.PI * 2); x.fill();
    const bg = x.createLinearGradient(c.x - s * .4, 0, c.x + s * .4, 0); bg.addColorStop(0, "#6e5226"); bg.addColorStop(.4, "#e7c27a"); bg.addColorStop(1, "#5c4320");
    x.fillStyle = bg; x.beginPath(); x.ellipse(c.x, c.y, s * .42, s * .1, 0, 0, Math.PI * 2); x.fill();
    x.fillRect(c.x - s * .07, c.y - s * .25, s * .14, s * .25);
    x.beginPath(); x.ellipse(c.x, c.y - s * .25, s * .26, s * .07, 0, 0, Math.PI * 2); x.fill();
    const wg = x.createLinearGradient(c.x - s * .18, 0, c.x + s * .18, 0); wg.addColorStop(0, "#d9c9a6"); wg.addColorStop(.35, "#fff6e0"); wg.addColorStop(1, "#c4b08a");
    x.fillStyle = wg; x.fillRect(c.x - s * .18, c.y - s * 1.05, s * .36, s * .8);
    x.fillStyle = "#fffaf0"; x.beginPath(); x.ellipse(c.x, c.y - s * 1.05, s * .18, s * .05, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#2a1f18"; x.fillRect(c.x - .8, c.y - s * 1.16, 1.6, s * .11);
  }
  // 光源から遠いところを沈ませる
  x.save(); x.globalCompositeOperation = "multiply";
  const fall = x.createRadialGradient(cx, top + D * .9, D * .6, cx, top + D * .9, Math.max(W, H) * .75);
  fall.addColorStop(0, "#ffffff"); fall.addColorStop(1, "#6d6470"); x.fillStyle = fall; x.fillRect(0, 0, W, H);
  const topDark = x.createLinearGradient(0, cornice, 0, floor); topDark.addColorStop(0, "#8c8494"); topDark.addColorStop(.5, "#ffffff"); x.fillStyle = topDark; x.fillRect(0, cornice, W, floor - cornice);
  x.restore();
  // 画面全体の細かい粒子
  noiseFill(x, new Path2D(`M0 0H${W}V${H}H0Z`), noises().fine, "overlay", .18, .25, rnd, [0, 0, W, H]);
  // 周辺減光（弱め）
  const v = x.createRadialGradient(cx, top + D * .8, D * .8, cx, top + D * .8, Math.max(W, H) * .85);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)");
  x.fillStyle = v; x.fillRect(0, 0, W, H);
}

/* ============================================================
   周りとなじませる仕上げ：背景と同じ光の落ち方・彩度・粒子をかぶせる（ぼかしは使わない）
============================================================ */
function settle(x, W, H, light, o = {}) {
  const rnd = rng(o.seed || 99);
  x.save(); x.globalCompositeOperation = "source-atop";
  // 彩度を少し落とす
  x.globalCompositeOperation = "saturation"; x.globalAlpha = o.desat ?? .22; x.fillStyle = "#808080"; x.fillRect(0, 0, W, H);
  // 光源から遠いところを暗く
  x.globalAlpha = 1; x.globalCompositeOperation = "multiply";
  const g = x.createRadialGradient(light[0], light[1], light[2], light[0], light[1], light[3]);
  g.addColorStop(0, "#fff6ea"); g.addColorStop(1, o.far || "#7c7280"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // 細かい粒子
  const pat = x.createPattern(noises().fine, "repeat"); const m = new DOMMatrix(); m.scaleSelf(.25, .25); pat.setTransform(m);
  x.globalCompositeOperation = "overlay"; x.globalAlpha = o.grain ?? .22; x.fillStyle = pat; x.fillRect(0, 0, W, H);
  x.restore();
  // 不透明な部分以外に色がはみ出さないよう、元の形で切り抜く
}
function settleMasked(c, W, H, light, o) {
  // 元の絵の形を保ったまま settle をかける
  const tmp = makeCanvas(c.width, c.height), t = tmp.getContext("2d");
  t.drawImage(c, 0, 0); t.save(); t.scale(c.width / W, c.height / H); settle(t, W, H, light, o); t.restore();
  t.globalCompositeOperation = "destination-in"; t.setTransform(1, 0, 0, 1, 0, 0); t.drawImage(c, 0, 0);
  const x = c.getContext("2d"); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.drawImage(tmp, 0, 0); x.restore();
}

/* ============================================================
   扉（片側）。框と鏡板の段差、木目、金具、小窓のステンドグラス
============================================================ */
function drawLeaf(c, w, h, R, mirror, noKnocker) { // noKnocker: 3D版のテクスチャ用（金具は描かない）
  const x = c.getContext("2d"), T = textures(), rnd = rng(mirror ? 5 : 3);
  x.save(); x.scale(DPR, DPR);
  if (mirror) { x.translate(w, 0); x.scale(-1, 1); } // 左の扉を描き、右は反転
  const woodRect = (px, py, pw, ph, horizontal, src = T.wood) => {
    x.save(); x.beginPath(); x.rect(px, py, pw, ph); x.clip();
    if (horizontal) { x.translate(px, py + ph); x.rotate(-Math.PI / 2); x.drawImage(src, rnd() * 100, rnd() * 400, 300, 800, 0, 0, ph, Math.max(pw, 1) * 1.2); }
    else x.drawImage(src, rnd() * 100, rnd() * 400, 300, 800, px, py, pw * 1.2, Math.max(ph, 1));
    x.restore();
  };
  // 下地：框（縦の框は縦目、横の框は横目）
  const stile = w * .16, seamStile = w * .12;
  woodRect(0, 0, w, h, false);
  woodRect(stile, h * .5 - h * .03, w - stile - seamStile, h * .06, true);
  woodRect(stile, h - h * .1, w - stile - seamStile, h * .1, true);
  // 框の継ぎ目
  x.strokeStyle = "rgba(0,0,0,.45)"; x.lineWidth = 1.2;
  [[stile, 0, stile, h], [w - seamStile, 0, w - seamStile, h]].forEach(([a, b2, c2, d]) => { x.beginPath(); x.moveTo(a, b2); x.lineTo(c2, d); x.stroke(); });
  // 鏡板（段差のある板）。面取り部分を4枚の台形として明暗を付ける
  const raised = (px, py, pw, ph, archTop) => {
    const bv = Math.min(pw, ph) * .14;
    const outer = new Path2D(), inner = new Path2D();
    const shape = (p, ix, iy, iw, ih) => { if (archTop) { const rr = iw / 2; p.moveTo(ix, iy + ih); p.lineTo(ix, iy + rr); p.arc(ix + rr, iy + rr, rr, Math.PI, 0); p.lineTo(ix + iw, iy + ih); p.closePath(); } else p.rect(ix, iy, iw, ih); };
    shape(outer, px, py, pw, ph); shape(inner, px + bv, py + bv, pw - bv * 2, ph - bv * 2);
    // 溝の影
    x.save(); x.strokeStyle = "rgba(0,0,0,.75)"; x.lineWidth = 3; x.stroke(outer); x.restore();
    x.save(); x.clip(outer); woodRect(px, py, pw, ph, false, T.woodDark);
    // 面取りの明暗：上と左は明るく、下と右は暗い
    const lg = x.createLinearGradient(px, py, px + pw, py + ph);
    lg.addColorStop(0, "rgba(255,215,170,.22)"); lg.addColorStop(.5, "rgba(0,0,0,0)"); lg.addColorStop(1, "rgba(0,0,0,.45)");
    x.fillStyle = lg; x.fillRect(px, py, pw, ph);
    x.restore();
    x.save(); x.clip(inner); woodRect(px + bv, py + bv, pw - bv * 2, ph - bv * 2, false);
    const fg2 = x.createLinearGradient(px, py, px, py + ph); fg2.addColorStop(0, "rgba(255,220,180,.08)"); fg2.addColorStop(1, "rgba(0,0,0,.18)");
    x.fillStyle = fg2; x.fillRect(px, py, pw, ph); x.restore();
    x.strokeStyle = "rgba(255,220,180,.22)"; x.lineWidth = 1; x.stroke(inner);
    x.strokeStyle = "rgba(0,0,0,.4)"; x.lineWidth = 1; x.save(); x.translate(.8, .8); x.stroke(inner); x.restore();
    return inner;
  };
  const px0 = stile + w * .06, pw0 = w - stile - seamStile - w * .12;
  // 上の鏡板（上が半円）の中に小窓
  const upTop = Math.max(h * .2, R * .55), upH = h * .5 - h * .05 - upTop;
  const inner = raised(px0, upTop, pw0, upH, true);
  // 小窓のステンドグラス：菱形格子＋バラ
  x.save(); x.clip(inner);
  const ib = [px0, upTop, pw0, upH], dw = pw0 / 3.2, dh = dw * 1.4;
  for (let j = -1; j < upH / dh * 2 + 2; j++) for (let i = -1; i < 5; i++) {
    const qx = px0 + i * dw + (j % 2 ? dw / 2 : 0), qy = upTop + j * dh / 2;
    const d = new Path2D(); d.moveTo(qx, qy - dh / 2); d.lineTo(qx + dw / 2, qy); d.lineTo(qx, qy + dh / 2); d.lineTo(qx - dw / 2, qy); d.closePath();
    glassPiece(x, d, ["#cbb98a", "#b9ae86", "#d3c49a", "#aeb39a"][Math.floor(rnd() * 4)], { bounds: ib, grain: .25 }); lead(x, d, Math.max(1.6, w * .012));
  }
  const rcx = px0 + pw0 / 2, rcy = upTop + upH * .42;
  for (const [a, s2] of [[2.2, .9], [.9, .9], [1.57, 1.1]]) glassLeaf(x, rcx + Math.cos(a) * pw0 * .12, rcy + pw0 * .18 + Math.sin(a) * pw0 * .05, pw0 * .26 * s2, a, "#3c6e34", Math.max(1.6, w * .012), false);
  glassRose(x, rcx, rcy, pw0 * .22, ["#8c1430", "#b0223e", "#cc3d55", "#5d0a1d"], .4, Math.max(1.6, w * .012));
  x.restore();
  x.strokeStyle = "#0f0d0c"; x.lineWidth = Math.max(2.5, w * .02); x.stroke(inner);
  // 下の鏡板
  raised(px0, h * .5 + h * .05, pw0, h * .5 - h * .1 - h * .05 - h * .03, false);
  // 鉄の蝶番（先が尖った帯＋鋲）
  const hinge = (hy) => {
    const L = w * .5, th = Math.max(5, h * .016);
    const p = new Path2D(); p.moveTo(-2, hy - th / 2); p.lineTo(L * .8, hy - th / 2); p.quadraticCurveTo(L, hy - th * 1.4, L, hy); p.quadraticCurveTo(L, hy + th * 1.4, L * .8, hy + th / 2); p.lineTo(-2, hy + th / 2); p.closePath();
    x.save(); x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = 4; x.shadowOffsetY = 2;
    const ig = x.createLinearGradient(0, hy - th, 0, hy + th); ig.addColorStop(0, "#4a4442"); ig.addColorStop(.5, "#1e1b1a"); ig.addColorStop(1, "#0c0b0a");
    x.fillStyle = ig; x.fill(p); x.restore();
    for (let k = 1; k < 4; k++) { const rx = L * k / 4.2, rg = x.createRadialGradient(rx - 1, hy - 1, 0, rx, hy, th * .38); rg.addColorStop(0, "#8a827c"); rg.addColorStop(1, "#151312"); x.fillStyle = rg; x.beginPath(); x.arc(rx, hy, th * .36, 0, Math.PI * 2); x.fill(); }
  };
  if (!noKnocker) { hinge(h * .5); hinge(h * .93); }
  // 金のノッカー（座金＋輪）
  const kx = w - seamStile - w * .1, ky = h * .5, kr = w * .1;
  if (noKnocker) {
    // 3Dのノッカーが扉に落とす影
    x.save(); x.filter = `blur(${Math.max(2, kr * .12)}px)`; x.fillStyle = "rgba(0,0,0,.5)";
    x.beginPath(); x.arc(kx + kr * .08, ky - kr * .3, kr * .62, 0, Math.PI * 2); x.fill();
    x.lineWidth = kr * .24; x.strokeStyle = "rgba(0,0,0,.45)"; x.beginPath(); x.arc(kx + kr * .1, ky + kr * .5, kr * .66, 0, Math.PI * 2); x.stroke();
    x.restore();
  } else {
  const plate = x.createRadialGradient(kx - kr * .2, ky - kr * .2, 0, kx, ky, kr * .55);
  plate.addColorStop(0, "#fff0c8"); plate.addColorStop(.4, "#c9a15e"); plate.addColorStop(1, "#5d4424");
  x.save(); x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = 6; x.shadowOffsetY = 3;
  x.fillStyle = plate; x.beginPath();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; x.arc(kx + Math.cos(a) * kr * .32, ky - kr * .4 + Math.sin(a) * kr * .32, kr * .2, 0, Math.PI * 2); }
  x.fill();
  x.lineWidth = kr * .2; const rg2 = x.createLinearGradient(kx - kr, ky, kx + kr, ky + kr * 1.6);
  rg2.addColorStop(0, "#f8e3b0"); rg2.addColorStop(.35, "#a57d43"); rg2.addColorStop(.6, "#f0d396"); rg2.addColorStop(1, "#5a4022");
  x.strokeStyle = rg2; x.beginPath(); x.arc(kx, ky + kr * .35, kr * .62, 0, Math.PI * 2); x.stroke(); x.restore();
  x.fillStyle = "rgba(255,250,230,.8)"; x.beginPath(); x.arc(kx - kr * .45, ky - kr * .05, kr * .06, 0, Math.PI * 2); x.fill();
  }
  // 全体の光：門灯が上から当たり、下と蝶番側が暗い。ニスのつや
  const lg = x.createLinearGradient(0, 0, 0, h); lg.addColorStop(0, "rgba(255,200,140,.10)"); lg.addColorStop(.6, "rgba(0,0,0,0)"); lg.addColorStop(1, "rgba(0,0,0,.45)");
  x.fillStyle = lg; x.fillRect(0, 0, w, h);
  const sg = x.createLinearGradient(0, 0, w, 0); sg.addColorStop(0, "rgba(0,0,0,.35)"); sg.addColorStop(.85, "rgba(0,0,0,0)"); sg.addColorStop(1, "rgba(0,0,0,.3)");
  x.fillStyle = sg; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = "screen";
  const gl = x.createLinearGradient(0, h * .1, w, h * .5); gl.addColorStop(0, "rgba(255,230,200,0)"); gl.addColorStop(.5, "rgba(255,230,200,.07)"); gl.addColorStop(1, "rgba(255,230,200,0)");
  x.fillStyle = gl; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = "source-over";
  // 石枠の奥にはまっているので、上と蝶番側に影が落ちる
  const ts = x.createLinearGradient(0, 0, 0, h * .35); ts.addColorStop(0, "rgba(0,0,0,.45)"); ts.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = ts; x.fillRect(0, 0, w, h * .35);
  const hs = x.createLinearGradient(0, 0, w * .2, 0); hs.addColorStop(0, "rgba(0,0,0,.4)"); hs.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = hs; x.fillRect(0, 0, w * .2, h);
  x.globalCompositeOperation = "saturation"; x.globalAlpha = .18; x.fillStyle = "#808080"; x.fillRect(0, 0, w, h);
  x.globalAlpha = .2; x.globalCompositeOperation = "overlay"; { const pat = x.createPattern(noises().fine, "repeat"); const m = new DOMMatrix(); m.scaleSelf(.25, .25); pat.setTransform(m); x.fillStyle = pat; x.fillRect(0, 0, w, h); }
  x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
  // 合わせ目の影
  x.fillStyle = "rgba(0,0,0,.6)"; x.fillRect(w - 2, 0, 2, h);
  x.restore();
}

/* ============================================================
   扉だけを3Dで描く（表面の絵は drawLeaf の絵をそのまま貼る）
============================================================ */
function createDoor3D(container, leafCanvases, D, h) {
  if (!window.THREE) return null;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(DPR); renderer.setSize(D, h, false);
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = "door3d"; container.append(renderer.domElement);
  const scene = new THREE.Scene(), Hh = 2 * h / D, spring = Hh - 1, fov = 32;
  const cam = new THREE.PerspectiveCamera(fov, D / h, .05, 50);
  const dist = (Hh / 2) / Math.tan(fov * Math.PI / 360);
  cam.position.set(0, Hh / 2, dist); cam.lookAt(0, Hh / 2, 0);
  // 光：正面の門灯＋全体の明るさ＋扉の奥（開くと強くなる）
  scene.add(new THREE.AmbientLight(0xfff2e6, .5));
  const front = new THREE.DirectionalLight(0xfff0dc, .55); front.position.set(.3, Hh * 1.4, dist); scene.add(front);
  const inside = new THREE.PointLight(0xffffff, 0, 9, 1.4); inside.position.set(0, Hh * .45, -1.6); scene.add(inside);
  const inside2 = new THREE.PointLight(0xfbfaf6, 0, 9, 1.4); inside2.position.set(0, Hh * .5, .6); scene.add(inside2);
  // 扉の左右のランタンの明かり（開口部の内側の石を照らす）
  for (const sx of [-1, 1]) { const lp = new THREE.PointLight(0xffc98f, .9, 3.2, 1.6); lp.position.set(sx * 1.45, Hh * .6, .35); scene.add(lp); }
  const depth = .17;   // 扉の厚み（片側の扉の幅を1としたとき）
  const recess = 0;   // 石枠の表面から扉の表面までの奥行き
  const fitUV = (geo) => { geo.computeBoundingBox(); const bb = geo.boundingBox, uv = geo.attributes.uv, pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y)); uv.needsUpdate = true; return geo; };

  // 開口部の内側の石（左右の側面・アーチの裏・足元の敷居）
  const stoneCv = makeCanvas(256, 256); {
    const sx = stoneCv.getContext("2d"), rr = rng(71), all = new Path2D("M0 0H256V256H0Z");
    sx.fillStyle = "#a69779"; sx.fillRect(0, 0, 256, 256);
    noiseFill(sx, all, noises().coarse, "overlay", .5, 1, rr, [0, 0, 256, 256]); noiseFill(sx, all, noises().fine, "soft-light", .55, .5, rr, [0, 0, 256, 256]);
    sx.fillStyle = "rgba(40,30,20,.55)"; sx.fillRect(0, 126, 256, 3); sx.fillRect(126, 0, 3, 128); sx.fillRect(60, 129, 3, 127);
  }
  const stoneTex = new THREE.CanvasTexture(stoneCv); stoneTex.encoding = THREE.sRGBEncoding; stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping; stoneTex.repeat.set(1.6, 1.6);
  const revealShape = new THREE.Shape(); revealShape.moveTo(-4, -1); revealShape.lineTo(4, -1); revealShape.lineTo(4, Hh + 3); revealShape.lineTo(-4, Hh + 3); revealShape.lineTo(-4, -1);
  const hole = new THREE.Path(); hole.moveTo(-1, 0); hole.lineTo(-1, spring); hole.absarc(0, spring, 1, Math.PI, 0, true); hole.lineTo(1, 0); hole.lineTo(-1, 0);
  revealShape.holes.push(hole);
  const revealLen = recess + depth + .8;
  const revealGeo = new THREE.ExtrudeGeometry(revealShape, { depth: revealLen, bevelEnabled: false, curveSegments: 64 });
  revealGeo.translate(0, 0, -revealLen);
  scene.add(new THREE.Mesh(revealGeo, [new THREE.MeshBasicMaterial({ visible: false }), new THREE.MeshLambertMaterial({ map: stoneTex, color: 0xd9ccb8 })]));

  // 金属の映り込み用の簡単な環境
  const envCv = makeCanvas(256, 128), ex = envCv.getContext("2d"), eg = ex.createLinearGradient(0, 0, 0, 128);
  eg.addColorStop(0, "#3a2c20"); eg.addColorStop(.45, "#f4e2bf"); eg.addColorStop(.55, "#6a5038"); eg.addColorStop(1, "#140e0a"); ex.fillStyle = eg; ex.fillRect(0, 0, 256, 128);
  const envTex = new THREE.CanvasTexture(envCv); envTex.mapping = THREE.EquirectangularReflectionMapping; envTex.encoding = THREE.sRGBEncoding;
  const pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromEquirectangular(envTex).texture;
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8b26a, metalness: 1, roughness: .28, envMap: env, envMapIntensity: 1.4 });

  const sideTex = new THREE.CanvasTexture(textures().wood); sideTex.encoding = THREE.sRGBEncoding; sideTex.wrapS = sideTex.wrapT = THREE.RepeatWrapping; sideTex.repeat.set(.6, .6);
  const sideMat = new THREE.MeshLambertMaterial({ map: sideTex, color: 0xd8b8a0 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x1a1817, metalness: .8, roughness: .55, envMap: env, envMapIntensity: .3 });
  const pivots = [], rings = [];
  const bs = .03; // 面取りの大きさ（合わせ目にV字の溝ができ、板の厚みが見える）
  // 扉の絵（drawLeaf）と同じ寸法。単位は片側の扉の幅＝1、y は扉の下端から
  const Y = (fromTop) => Hh - fromTop;
  const upTop = Math.max(.2 * Hh, .55), upBot = .45 * Hh, px0 = .22, px1 = .82, pw = .6;
  const bvU = Math.min(pw, upBot - upTop) * .14;
  const archPanel = (sg, x0, x1, topFromTop, botFromTop) => {
    const s2 = new THREE.Shape(), a0 = sg * x0, a1 = sg * x1, r = (x1 - x0) / 2, cxp = (a0 + a1) / 2, ty = Y(topFromTop);
    s2.moveTo(a0, Y(botFromTop)); s2.lineTo(a1, Y(botFromTop)); s2.lineTo(a1, ty - r); s2.absarc(cxp, ty - r, r, sg > 0 ? 0 : Math.PI, sg > 0 ? Math.PI : 0, sg < 0); s2.lineTo(a0, Y(botFromTop));
    return s2;
  };
  const rectPanel = (sg, x0, x1, topFromTop, botFromTop) => { const s2 = new THREE.Shape(); s2.moveTo(sg * x0, Y(botFromTop)); s2.lineTo(sg * x1, Y(botFromTop)); s2.lineTo(sg * x1, Y(topFromTop)); s2.lineTo(sg * x0, Y(topFromTop)); s2.lineTo(sg * x0, Y(botFromTop)); return s2; };
  [-1, 1].forEach((side, i) => {
    const sg = -side; // 蝶番から合わせ目への向き
    const tex = new THREE.CanvasTexture(leafCanvases[i]); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    const faceMat = new THREE.MeshLambertMaterial({ map: tex });
    // 扉の絵の同じ場所が貼られるように UV を決める
    const leafUV = (geo) => { const uv = geo.attributes.uv, pos = geo.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, side < 0 ? pos.getX(k) : 1 + pos.getX(k), pos.getY(k) / Hh); uv.needsUpdate = true; return geo; };
    const pivot = new THREE.Group(); pivot.position.set(side, 0, -depth - recess); scene.add(pivot); pivots.push(pivot);
    // 扉の板（小窓の部分は穴を開け、ガラスを奥にはめる）
    const sh = new THREE.Shape(), r1 = 1 - bs;
    if (side < 0) { sh.moveTo(bs, bs); sh.lineTo(1 - bs, bs); sh.lineTo(1 - bs, spring + r1); sh.absarc(1, spring, r1, Math.PI / 2, Math.PI, false); sh.lineTo(bs, bs); }
    else { sh.moveTo(-bs, bs); sh.lineTo(-bs, spring); sh.absarc(-1, spring, r1, 0, Math.PI / 2, false); sh.lineTo(-1 + bs, bs); sh.lineTo(-bs, bs); }
    const winShape = archPanel(sg, px0 + bvU, px1 - bvU, upTop + bvU, upBot - bvU);
    sh.holes.push(new THREE.Path(winShape.getPoints(48)));
    const slab = leafUV(new THREE.ExtrudeGeometry(sh, { depth: depth - bs * 2, bevelEnabled: true, bevelThickness: bs, bevelSize: bs, bevelSegments: 3, curveSegments: 64 }));
    slab.translate(0, 0, bs); pivot.add(new THREE.Mesh(slab, [faceMat, sideMat]));
    // 小窓のステンドグラス（板の表面より奥）
    const glass = leafUV(new THREE.ShapeGeometry(winShape, 48)); const gm = new THREE.Mesh(glass, new THREE.MeshBasicMaterial({ map: tex, color: 0xf2efe8 })); gm.position.z = depth - .07; pivot.add(gm);
    // 上の鏡板＝小窓を囲む盛り上がった枠
    const ring = archPanel(sg, px0, px1, upTop, upBot); ring.holes.push(new THREE.Path(winShape.getPoints(48)));
    const ringGeo = leafUV(new THREE.ExtrudeGeometry(ring, { depth: .025, bevelEnabled: true, bevelThickness: .018, bevelSize: .014, bevelSegments: 3, curveSegments: 48 }));
    const rm = new THREE.Mesh(ringGeo, [faceMat, sideMat]); rm.position.z = depth; pivot.add(rm);
    // 下の鏡板（盛り上がった板）
    const lowTop = .55 * Hh, lowBot = lowTop + .32 * Hh, bvL = Math.min(pw, .32 * Hh) * .14;
    const lp = leafUV(new THREE.ExtrudeGeometry(rectPanel(sg, px0 + .01, px1 - .01, lowTop + .01, lowBot - .01), { depth: .018, bevelEnabled: true, bevelThickness: .016, bevelSize: .01, bevelSegments: 3 }));
    const lm = new THREE.Mesh(lp, [faceMat, sideMat]); lm.position.z = depth; pivot.add(lm);
    const lp2 = leafUV(new THREE.ExtrudeGeometry(rectPanel(sg, px0 + bvL, px1 - bvL, lowTop + bvL, lowBot - bvL), { depth: .012, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2 }));
    const lm2 = new THREE.Mesh(lp2, [faceMat, sideMat]); lm2.position.z = depth + .035; pivot.add(lm2);
    // 鉄の蝶番の帯と鋲
    for (const hyT of [.5 * Hh, .93 * Hh]) {
      const th = .055, L = .5, y0 = Y(hyT);
      const st = new THREE.Shape();
      st.moveTo(0, y0 - th / 2); st.lineTo(sg * L * .8, y0 - th / 2); st.quadraticCurveTo(sg * L, y0 - th * 1.4, sg * L, y0); st.quadraticCurveTo(sg * L, y0 + th * 1.4, sg * L * .8, y0 + th / 2); st.lineTo(0, y0 + th / 2); st.lineTo(0, y0 - th / 2);
      const sm = new THREE.Mesh(new THREE.ExtrudeGeometry(st, { depth: .01, bevelEnabled: true, bevelThickness: .006, bevelSize: .005, bevelSegments: 2 }), iron); sm.position.z = depth; pivot.add(sm);
      for (let k = 1; k < 4; k++) { const rv = new THREE.Mesh(new THREE.SphereGeometry(th * .3, 16, 10), iron); rv.scale.z = .6; rv.position.set(sg * L * k / 4.2, y0, depth + .02); pivot.add(rv); }
      // 扉の端を回り込む蝶番の筒
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, th * 1.6, 20), iron); barrel.position.set(0, y0, depth * .5); pivot.add(barrel);
    }
    // ノッカー：花形の座金＋中央の玉＋吊り下がる輪
    const k = new THREE.Group(); k.position.set(-side * .78, Hh * .5, depth + .005); pivot.add(k);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(.05, .056, .018, 40), gold); plate.rotation.x = Math.PI / 2; plate.position.set(0, .04, .009); k.add(plate);
    for (let j = 0; j < 8; j++) { const a2 = j / 8 * Math.PI * 2, petal = new THREE.Mesh(new THREE.SphereGeometry(.02, 16, 12), gold); petal.scale.z = .55; petal.position.set(Math.cos(a2) * .045, .04 + Math.sin(a2) * .045, .014); k.add(petal); }
    const boss = new THREE.Mesh(new THREE.SphereGeometry(.026, 24, 16), gold); boss.position.set(0, .04, .026); k.add(boss);
    const hinge = new THREE.Group(); hinge.position.set(0, .012, .03); k.add(hinge);
    const kring = new THREE.Mesh(new THREE.TorusGeometry(.066, .014, 18, 64), gold); kring.position.y = -.066; hinge.add(kring);
    rings.push(hinge);
  });
  const api = {
    set(ang, li, o = 0) {
      pivots[0].rotation.y = ang; pivots[1].rotation.y = -ang;
      // 扉が動き出すと、輪が持ち上がって揺れる
      const sw = o > 0 ? .55 * Math.exp(-o * 2.2) * Math.sin(o * 9) : 0;
      rings.forEach(r => r.rotation.x = -Math.abs(sw) * .9 + sw * .1);
      inside.intensity = li * 2.6; inside2.intensity = li * .9;
      renderer.render(scene, cam);
    },
    dispose() { scene.traverse(o => { o.geometry && o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose(); }); }); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
  api.set(0, 0);
  return api;
}

/* ============================================================
   アーチに沿うステンドグラスのバラとツタ
============================================================ */
function drawDecor(x, W, H, G) {
  const { cx, D, top, floor, t } = G, R = D / 2, spring = top + R, L = Math.max(2, D * .012), rnd = rng(19);
  const reds = [["#7d0f28", "#a51d38", "#c93a52", "#4f0716"], ["#9a1631", "#c02a45", "#e0526a", "#5d0a1d"], ["#6e1a3c", "#93284f", "#b84470", "#41081f"]];
  const greens = ["#2f5f2c", "#3d7436", "#27502a", "#4a7f3c"];
  for (const side of [-1, 1]) {
    // 茎：床から側柱の外を上り、アーチに沿って頂点の手前まで
    const ro = R + t * .9;
    const pts = [];
    for (let s2 = 0; s2 <= 1.0001; s2 += .01) {
      const straight = (floor - spring) / ((floor - spring) + Math.PI / 2 * ro);
      let px, py, tx, ty;
      if (s2 < straight) { const k = s2 / straight; px = cx + side * (R + t * 1.05); py = floor - k * (floor - spring); tx = 0; ty = -1; }
      else { const k = (s2 - straight) / (1 - straight) * .86; const a = Math.PI / 2 * k; px = cx + side * ro * Math.cos(a) + side * t * .15 * (1 - k); py = spring - ro * Math.sin(a); tx = -side * Math.sin(a); ty = -Math.cos(a); }
      const wv = Math.sin(s2 * 22 + side) * t * .16;
      pts.push([px - ty * wv * side, py + tx * wv * side, tx, ty]);
    }
    const stem = new Path2D(); pts.forEach(([px, py], i) => i ? stem.lineTo(px, py) : stem.moveTo(px, py));
    x.save(); x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = "#141517"; x.lineWidth = L * 3.4; x.stroke(stem);
    x.strokeStyle = "#35592c"; x.lineWidth = L * 1.6; x.stroke(stem); x.restore();
    // 葉（ツタの葉とバラの葉を交互に）
    pts.forEach(([px, py, tx, ty], i) => {
      if (i % 4 !== 2) return;
      const dir = (i / 4) % 2 ? 1 : -1, base = Math.atan2(ty, tx);
      glassLeaf(x, px, py, D * (.07 + rnd() * .04), base + dir * (1.05 + rnd() * .3), greens[Math.floor(rnd() * greens.length)], L, i % 8 === 2);
    });
    // バラの花
    for (const [f, k] of [[.05, 1.25], [.36, .9], [.6, 1.1], [.8, .8], [.95, .7]]) {
      const [px, py] = pts[Math.round(f * (pts.length - 1))];
      glassRose(x, px, py, D * .085 * k, reds[Math.floor(rnd() * reds.length)], rnd() * 6, L);
    }
  }
}

/* ============================================================
   入館演出の本体
============================================================ */
let current = null;
function showEntrance() {
  if (current) current.close(true);
  const root = document.createElement("div");
  root.className = "entrance"; root.setAttribute("role", "button"); root.setAttribute("tabindex", "0");
  root.setAttribute("aria-label", "扉を開けて大阪大学お嬢様部に入館する");
  root.innerHTML = `
    <canvas class="layer-bg" aria-hidden="true"></canvas>
    <div class="door-glow" aria-hidden="true"></div>
    <div class="floor-light" aria-hidden="true"><div class="floor-beam"></div></div>
    <div class="doorway" aria-hidden="true">
      <div class="doorway-light"></div>
      <div class="doorway-haze"></div>
      <div class="seam-glow"></div><div class="tap-ring"></div><div class="tap-ring"></div>
      <div class="leaf leaf--left"><canvas></canvas><div class="leaf-shade"></div><div class="leaf-edge"></div></div>
      <div class="leaf leaf--right"><canvas></canvas><div class="leaf-shade"></div><div class="leaf-edge"></div></div>
    </div>
    <canvas class="layer-deco" aria-hidden="true"></canvas>
    <div class="candles"></div>
    <div class="bird" data-i="0"></div>
    <div class="bird" data-i="1"></div>
    <div class="entrance-veil"></div>
    <p class="entrance-guide" aria-hidden="true">扉に触れて、ご入館くださいませ</p>
    <button type="button" class="entrance-skip">扉を開けずに入る</button>`;
  document.body.append(root);
  document.documentElement.classList.add("entrance-lock");

  const st = { root, opened: false, timers: [], birds: [...root.querySelectorAll(".bird")] };

  function layout() {
    const W = innerWidth, H = innerHeight;
    const D = Math.min(W * .44, H * .26), h = D * 1.62, floor = H * .62, top = floor - h, cx = W / 2, t = D * .17;
    const stepH = D * .07, pathTop = floor + stepH * 3, cornice = Math.max(top - D * .75, H * .02);
    // ろうそく：道の両脇に、奥から手前へ（手前ほど大きい）
    const half = (y) => { const k = (y - pathTop) / (H - pathTop); return D * .62 + (Math.max(W * .46, D * 1.6) - D * .62) * k; };
    const candles = [];
    for (const k of [.1, .3, .55, .85]) {
      const y = pathTop + (H - pathTop) * k, s = D * (.12 + k * .22);
      for (const sd of [-1, 1]) candles.push({ x: cx + sd * (half(y) + s * .55), y, s });
    }
    const ledgeH = D * .11, ledgeTop = top - t * 1.35 - ledgeH, ledgeHalf = D / 2 + t * 1.55, birdX = D * .3;
    const G = { W, H, D, h, floor, top, cx, t, stepH, pathTop, cornice, candles, ledgeTop, ledgeH, ledgeHalf, birdX };
    st.G = G;
    // 背景
    const bg = root.querySelector(".layer-bg"); bg.width = W * DPR; bg.height = H * DPR;
    const bx = bg.getContext("2d"); bx.scale(DPR, DPR); drawBackground(bx, W, H, G);
    // 扉の位置（上が半円の開口部）
    const dw = root.querySelector(".doorway");
    Object.assign(dw.style, { left: cx - D / 2 + "px", top: top + "px", width: D + "px", height: h + "px", borderRadius: `${D / 2}px ${D / 2}px 0 0 / ${D / 2}px ${D / 2}px 0 0` });
    const leafCvs = [];
    root.querySelectorAll(".leaf").forEach((leaf, i) => {
      leaf.style.width = D / 2 + "px";
      const c = leaf.querySelector("canvas"); c.width = D / 2 * DPR; c.height = h * DPR;
      drawLeaf(c, D / 2, h, D / 2, i === 1);
      const tc = makeCanvas(D / 2 * DPR, h * DPR); drawLeaf(tc, D / 2, h, D / 2, i === 1, true); leafCvs.push(tc);
    });
    st.make3d = () => {
      if (st.door3d) { st.door3d.dispose(); dw.querySelector(".door3d")?.remove(); }
      st.door3d = createDoor3D(dw, leafCvs, D, h); st.lastHover = -1;
      root.classList.toggle("has3d", !!st.door3d);
    };
    st.make3d(); // three.js がまだ読み込まれていなければ、読み込み後に作り直す
    const cl = root.querySelector(".candles"); cl.innerHTML = "";
    candles.forEach((c, i) => {
      const el = document.createElement("div"); el.className = "candle";
      const fw = c.s * .26, fh = c.s * .5;
      Object.assign(el.style, { left: c.x - fw / 2 + "px", top: c.y - c.s * 1.13 - fh + "px", width: fw + "px", height: fh + "px" });
      el.style.setProperty("--d", (.9 + (i * 37 % 10) / 14) + "s");
      el.innerHTML = '<div class="candle-halo"></div><div class="candle-flame"></div>';
      cl.append(el);
    });
    const fl = root.querySelector(".floor-light");
    Object.assign(fl.style, { left: cx - D * 1.3 + "px", top: floor - D * .04 + "px", width: D * 2.6 + "px", height: (H - floor) + "px", filter: `blur(${Math.max(6, D * .07)}px)` });
    st.focus = [cx, top + h * .58];
    Object.assign(root.querySelector(".door-glow").style, { left: cx - D * 1.1 + "px", top: top - D * .45 + "px", width: D * 2.2 + "px", height: h + D * .8 + "px" });
    // 装飾
    const dc = root.querySelector(".layer-deco"); dc.width = W * DPR; dc.height = H * DPR;
    const dx = dc.getContext("2d");
    { const off = makeCanvas(W * DPR, H * DPR), ox = off.getContext("2d"); ox.scale(DPR, DPR); drawDecor(ox, W, H, G);
      settleMasked(off, W, H, [cx, top + D * .9, D * .5, Math.max(W, H) * .7], { desat: .25, far: "#6f6572", grain: .2 });
      dx.save(); dx.shadowColor = "rgba(0,0,0,.6)"; dx.shadowBlur = 6 * DPR; dx.shadowOffsetX = 2 * DPR; dx.shadowOffsetY = 4 * DPR; dx.drawImage(off, 0, 0); dx.restore(); }
    // 鳥：アーチの上に、左右から向かい合って止まる
    const R = D / 2, spring = top + R, bw = D * .36;
    st.birds.forEach((el, i) => {
      const lay = birdLayers(i ? BIRD_COLORS.blue2 : BIRD_COLORS.blue, bw);
      el.innerHTML = "";
      const inner = document.createElement("div"); inner.className = "bird-inner"; inner.style.height = lay.h + "px";
      lay.tail.className = "b-tail"; lay.body.className = "b-body"; lay.head.className = "b-head";
      inner.append(lay.tail, lay.body, lay.head); el.append(inner);
      // 足は石の棚の上の縁に置く
      const footX = cx + (i ? 1 : -1) * G.birdX, footY = G.ledgeTop + 1;
      Object.assign(el.style, { width: bw + "px", left: footX - bw * (i ? .5 : .5) + "px", top: footY - bw * .82 + "px" });
      el.dataset.base = String(i ? .5 : -.5);
    });
    root.style.transformOrigin = `${cx}px ${top + h * .6}px`;
  }
  layout();
  const onResize = () => { if (!st.opened) layout(); };
  addEventListener("resize", onResize);

  // 鳥の動き：頭は素早く向きを変えて止まる／尾をときどき上げる／胴はかすかに呼吸／まれに小さく跳ねる
  let raf = 0, last = performance.now(); const t0 = last, rnd = rng(3);
  const birdState = st.birds.map((_, i) => ({ head: 0, headT: 0, nextHead: .4 + i * .7, tailAt: -10, nextTail: 2 + i * 1.3, hopAt: -10, nextHop: 6 + i * 2.5 }));
  const openState = { at: null };
  const tick = (now) => {
    const s = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
    st.birds.forEach((el, i) => {
      const b = birdState[i], inner = el.firstChild; if (!inner) return;
      if (s > b.nextHead && openState.at === null) { b.headT = rnd() < .2 ? -18 + rnd() * 6 : -9 + rnd() * 17; b.nextHead = s + .45 + rnd() * 1.6; }
      if (s > b.nextTail && openState.at === null) { b.tailAt = s; b.nextTail = s + 2.2 + rnd() * 3.5; }
      if (s > b.nextHop && openState.at === null) { b.hopAt = s; b.nextHop = s + 7 + rnd() * 5; }
      b.head += (b.headT - b.head) * (1 - Math.exp(-dt * 30)); // くいっと動いて止まる
      const tt = s - b.tailAt, tail = tt < 0 ? 0 : tt < .07 ? -14 * tt / .07 : tt < .3 ? -14 * (1 - (tt - .07) / .23) : 0;
      const ht = s - b.hopAt; let lift = 0, squash = 1;
      if (ht >= 0 && ht < .08) squash = 1 - .06 * ht / .08;                 // 身をかがめる
      else if (ht >= .08 && ht < .3) { lift = Math.sin((ht - .08) / .22 * Math.PI) * 5; squash = 1.02; } // 跳ぶ
      else if (ht >= .3 && ht < .38) squash = .96 + .04 * (ht - .3) / .08;   // 着地
      const breathe = 1 + Math.sin(s * 2 * Math.PI * 1.1 + i) * .008;
      inner.style.transform = `${i ? "scaleX(-1) " : ""}translateY(${-lift}px) scaleY(${squash * breathe})`;
      inner.querySelector(".b-head").style.transform = `rotate(${b.head}deg)`;
      inner.querySelector(".b-tail").style.transform = `rotate(${tail}deg)`;
    });
    // 3Dの扉：最初は重く、途中で勢いがつき、開き切って少し揺り戻す
    if (openState.at === null && st.door3d) {
      const target = st.hover ? .05 : 0; st.hoverAng = (st.hoverAng || 0) + (target - (st.hoverAng || 0)) * (1 - Math.exp(-dt * 10));
      if (Math.abs(st.hoverAng - (st.lastHover ?? -1)) > .0005) { st.door3d.set(st.hoverAng, st.hoverAng * 4, 0); st.lastHover = st.hoverAng; }
    }
    if (openState.at !== null && st.door3d) {
      const o = s - openState.at, sg = (a, b2) => Math.max(0, Math.min(1, (o - a) / (b2 - a)));
      const p = sg(.08, 1.8), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      let ang = .02 * Math.min(1, o / .08) + e * 1.5;
      if (o > 1.8) ang += .02 * Math.exp(-(o - 1.8) * 5) * Math.sin((o - 1.8) * 12);
      st.door3d.set(ang, Math.min(1, sg(.1, 1.2)), o);
    }
    if (openState.at !== null) {
      // 光は扉の開き具合に合わせて強まり、扉の縁をのみこむ
      const o = s - openState.at, lp = Math.max(0, Math.min(1, (o - .15) / 1.3)), lv = lp * lp * (3 - 2 * lp);
      haze.style.opacity = String(lv * .95);
      glowEl.style.opacity = String(lv);
    }
    // カメラが扉へ近づく：押した直後からゆっくり動き出し、だんだん速く。約2秒でサイトへ
    if (openState.at !== null) {
      const o = s - openState.at, k = Math.max(0, Math.min(1, (o - .12) / 2.75));
      const z = 1 + 2.4 * (k * k * (3 - 2 * k) * .35 + k * k * k * .65);
      root.style.transformOrigin = `${st.focus[0]}px ${st.focus[1]}px`;
      root.style.transform = `scale(${z})`;
      veil.style.opacity = String(Math.max(0, Math.min(1, (o - 2.15) / .65)) ** 1.5);
      if (o > 2.8 && !st.closed) st.close(false);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const veil = root.querySelector(".entrance-veil"), haze = root.querySelector(".doorway-haze"), glowEl = root.querySelector(".door-glow");
  st.close = (instant) => {
    if (st.closed) return; st.closed = true;
    root.classList.add("is-gone");
    const fin = () => { cancelAnimationFrame(raf); removeEventListener("resize", onResize); st.door3d && st.door3d.dispose(); root.remove(); };
    instant ? fin() : st.timers.push(setTimeout(fin, 400));
    document.documentElement.classList.remove("entrance-lock"); if (current === st) current = null;
  };
  st.open = (animate) => {
    if (st.opened) return; st.opened = true;
    try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch (e) { /* 保存できなくても動作には影響しない */ }
    if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) { st.close(false); return; }
    root.classList.add("is-opening");
    // 鳥は驚いて身をかがめ、扉の方へ首を向けて見下ろす
    const nowS = (performance.now() - t0) / 1000; openState.at = nowS;
    birdState.forEach((b, i) => { b.hopAt = nowS + .08 + i * .06; b.tailAt = nowS + .1 + i * .06; b.headT = 18; });
  };
  // 扉そのもの（と「扉を開けずに入る」）だけが反応する
  const doorEl = root.querySelector(".doorway"), guideEl = root.querySelector(".entrance-guide");
  doorEl.addEventListener("pointerenter", () => { st.hover = true; });
  doorEl.addEventListener("pointerleave", () => { st.hover = false; });
  root.addEventListener("click", (e) => {
    if (e.target.closest(".entrance-skip")) return st.open(false);
    if (e.target.closest(".doorway")) return st.open(true);
    // 扉以外：扉が光って、案内の札が揺れる
    doorEl.classList.add("is-hint"); guideEl.classList.remove("is-nudge"); void guideEl.offsetWidth; guideEl.classList.add("is-nudge");
    st.hover = true; st.timers.push(setTimeout(() => { doorEl.classList.remove("is-hint"); st.hover = false; }, 700));
  });
  root.focus({ preventScroll: true });
  current = st;
}
addEventListener("keydown", (e) => {
  if (!current || e.target.closest?.(".entrance-skip")) return;
  if (["Enter", " ", "ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); current.open(true); }
  else if (e.key === "Escape") current.open(false);
});

/* ============================================================
   起動：同じタブで一度入館したら、次からは表示しない
   （URL の末尾に ?entrance を付けると、毎回表示する）
============================================================ */
const STORAGE_KEY = "ojousama-entrance-opened";
const params = new URLSearchParams(location.search);
const forceShow = params.has("entrance");
let alreadyOpened = false;
try { alreadyOpened = sessionStorage.getItem(STORAGE_KEY) === "1"; } catch (e) { /* 使えない環境では毎回表示 */ }

/* 回線の状態を見て、演出をどこまで出すか決める
   ・回線がかなり遅い（2G 相当以下）     → 扉の演出を出さず、すぐトップページを表示
   ・データセーバーがオン、または 3G 相当 → 3D のライブラリを読み込まず、平面の扉で開く
   回線の状態は Android の Chrome などでしか分からない。分からない端末（iPhone など）では、通常どおり表示する。
   確認用：URL に ?net=slow を付けると「かなり遅い」、?net=lite を付けると「データセーバー」と同じ動きになる */
const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
const type = conn && conn.effectiveType;
const verySlow = params.get("net") === "slow" || type === "slow-2g" || type === "2g";
const lite = params.get("net") === "lite" || (conn && conn.saveData) || type === "3g";

if ((!alreadyOpened || forceShow) && !verySlow) {
  showEntrance();
  if (!lite) {
    // 扉の3D描画用のライブラリは後から読み込み、届いたら扉を3Dに差し替える
    const three = document.createElement("script");
    three.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
    three.onload = () => { if (current && !current.opened && current.make3d) current.make3d(); };
    document.head.append(three);
  }
}
})();
