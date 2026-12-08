// モデルファイルを使わない版：建物・車・小物をすべてコードで組み立てる
// 原点＝底面の中心、正面＝+Z。頂点カラーのみ（テクスチャなし）
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const C = (hex) => new THREE.Color(hex);
class B {
  constructor() { this.g = []; }
  push(geo, color) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    const c = C(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.g.push(g); return this;
  }
  box(w, h, d, x, y, z, color, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y + h / 2, z); return this.push(g, color); }
  cyl(r, h, x, y, z, color, seg = 6, rx = 0, rz = 0) { const g = new THREE.CylinderGeometry(r, r, h, seg); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y + (rx || rz ? 0 : h / 2), z); return this.push(g, color); }
  // 切妻屋根（棟がX方向）
  gable(w, h, d, x, y, z, color, side = null) {
    const hw = w / 2, hd = d / 2;
    const v = [
      // 南の斜面
      -hw, 0, hd, hw, 0, hd, hw, h, 0, -hw, 0, hd, hw, h, 0, -hw, h, 0,
      // 北の斜面
      hw, 0, -hd, -hw, 0, -hd, -hw, h, 0, hw, 0, -hd, -hw, h, 0, hw, h, 0,
      // 妻
      -hw, 0, -hd, -hw, 0, hd, -hw, h, 0, hw, 0, hd, hw, 0, -hd, hw, h, 0,
    ];
    const part = (arr, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); g.translate(x, y, z); this.push(g, col); };
    if (side === null) part(v, color);
    else { part(v.slice(0, 36), color); part(v.slice(36), side); } // 妻壁は壁色
    return this;
  }
  // 寄棟屋根（四角錐を引き伸ばす）
  hip(w, h, d, x, y, z, color) { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w, h, d); g.translate(x, y + h / 2, z); return this.push(g, color); }
  // 窓の列（正面 +Z の面に貼る）
  windows(face, cols, rows, x0, x1, y0, fh, wh, ww, color, frame = null, depth = 0.08) {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const t = cols === 1 ? 0.5 : c / (cols - 1);
      const x = x0 + (x1 - x0) * t, y = y0 + r * fh;
      this.facePanel(face, x, y, ww, wh, depth, color);
      if (frame) this.facePanel(face, x, y - 0.12, ww + 0.25, 0.12, depth + 0.04, frame);
    }
    return this;
  }
  facePanel(face, u, y, w, h, depth, color) { // face: {nx,nz,off} 面の法線方向と面までの距離
    if (face.nz) return this.box(w, h, depth, u, y, face.nz * (face.off + depth / 2 - 0.02), color);
    return this.box(depth, h, w, face.nx * (face.off + depth / 2 - 0.02), y, u, color);
  }
  done() { return mergeGeometries(this.g); }
}
const front = (d) => ({ nz: 1, off: d / 2 }), back = (d) => ({ nz: -1, off: d / 2 }), right = (w) => ({ nx: 1, off: w / 2 }), left = (w) => ({ nx: -1, off: w / 2 });
const GLASS = 0x3f5964, GLASS2 = 0x5d7c86, DARK = 0x2f3537, FRAME = 0xd9d7cf;

// ---------- 建物 ----------
function houseTile(wall, roof) {
  const W = 10.2, D = 9.2, b = new B();
  b.box(W, 0.4, D, 0, 0, 0, 0x8f8c84);                      // 基礎
  b.box(W - 0.6, 2.9, D - 0.6, 0, 0.4, 0, wall);            // 1階
  b.box(W - 1.6, 2.7, D - 1.2, -0.4, 3.3, -0.2, wall);      // 2階（少し小さい）
  b.box(W - 0.2, 0.18, D - 0.1, 0, 3.25, 0, roof);           // 1階の下屋
  b.hip(W - 0.6, 2.2, D - 0.2, -0.4, 6.0, -0.2, roof);       // 寄棟屋根
  b.box(W, 0.12, D + 0.2, -0.4, 6.0, -0.2, roof);
  b.windows(front(D - 0.6), 2, 1, -3.2, 0.6, 1.4, 0, 1.4, 1.6, GLASS, FRAME);
  b.windows(front(D - 1.6), 2, 1, -3.4, 1.8, 4.2, 0, 1.2, 1.4, GLASS2, FRAME);
  b.box(1.0, 2.1, 0.12, 3.2, 0.4, D / 2 - 0.25, 0x6b4a33); // 玄関
  b.box(1.6, 0.12, 1.0, 3.2, 2.7, D / 2 + 0.1, 0x8a8a84);    // 庇
  b.box(4.2, 0.15, 1.2, -1.0, 3.35, D / 2 + 0.2, 0xb9b6ad);  // ベランダ
  b.box(4.2, 0.9, 0.08, -1.0, 3.5, D / 2 + 0.78, 0xcfcac0);
  b.windows(right(W - 0.6), 2, 1, -2, 2, 1.5, 0, 1.0, 1.0, GLASS, null);
  b.windows(left(W - 0.6), 1, 2, 0, 0, 1.5, 2.8, 1.0, 1.0, GLASS, null);
  b.box(0.8, 0.55, 0.3, W / 2 - 0.2, 0.5, -1.5, 0xe8e8e2);   // 室外機
  return b.done();
}
function houseModern(wall, accent) {
  const W = 7.6, D = 10.5, b = new B();
  b.box(W, 0.35, D, 0, 0, 0, 0x8f8c84);
  b.box(W - 0.4, 6.2, D - 0.4, 0, 0.35, 0, wall);
  b.box(W, 0.35, D, 0, 6.55, 0, accent);                     // 片流れ風の屋根
  b.box(W - 0.6, 0.4, D - 0.6, 0, 6.9, -0.6, accent);
  b.box(2.2, 6.2, 0.1, 2.2, 0.35, D / 2 - 0.15, accent === 0x2e3236 ? 0x8a6a4a : 0x5a4a3a); // 縦の木目アクセント
  b.windows(front(D - 0.4), 1, 1, -1.6, -1.6, 1.3, 0, 1.6, 2.6, GLASS, null);
  b.windows(front(D - 0.4), 3, 1, -2.6, -0.6, 4.4, 0, 1.1, 0.5, GLASS2, null);
  b.box(1.0, 2.2, 0.12, 2.2, 0.35, D / 2 - 0.05, 0x3b3128);
  b.windows(right(W - 0.4), 3, 2, -3.5, 3.5, 1.5, 3.0, 1.0, 0.6, GLASS, null);
  b.windows(left(W - 0.4), 2, 2, -2.5, 2.5, 1.5, 3.0, 1.0, 1.2, GLASS, null);
  return b.done();
}
function kanbanShop() {
  const W = 7, D = 11.3, b = new B();
  b.box(W, 0.3, D, 0, 0, 0, 0x8f8c84);
  b.box(W - 0.3, 6.6, D - 0.3, 0, 0.3, 0, 0xd6cfbf);
  b.gable(W + 0.4, 1.4, D + 0.6, 0, 6.9, 0, 0x5a4d44, 0xd6cfbf);
  b.box(W - 0.6, 2.6, 0.12, 0, 0.3, D / 2 - 0.05, 0x9aa0a2);   // シャッター
  for (let y = 0.5; y < 2.9; y += 0.3) b.box(W - 0.6, 0.04, 0.16, 0, y, D / 2 - 0.02, 0x7f8587);
  b.box(W + 0.2, 1.8, 0.35, 0, 4.6, D / 2 + 0.15, 0xf2efe4);   // 看板建築の前面
  b.box(W - 1.0, 1.0, 0.1, 0, 5.0, D / 2 + 0.36, 0xc8402f);    // 看板
  b.box(W, 0.12, 1.4, 0, 3.0, D / 2 + 0.6, 0x2f7a5a);          // テント
  b.windows(front(D - 0.3), 2, 1, -1.8, 1.8, 3.5, 0, 0.9, 1.4, GLASS2, FRAME);
  return b.done();
}
function shop3f() {
  const W = 7, D = 11.2, b = new B();
  b.box(W, 0.3, D, 0, 0, 0, 0x8f8c84);
  b.box(W - 0.3, 11.2, D - 0.3, 0, 0.3, 0, 0xcfc6b4);
  b.box(W, 0.5, D, 0, 11.5, 0, 0x8b857a);
  b.box(W - 0.8, 2.4, 0.12, 0, 0.4, D / 2 - 0.05, 0x7fb0bf);   // ガラスの店先
  b.box(W + 0.2, 0.14, 1.6, 0, 2.9, D / 2 + 0.7, 0xd9a43a);    // 黄色いテント
  b.windows(front(D - 0.3), 3, 3, -2.2, 2.2, 3.6, 2.6, 1.3, 1.2, GLASS, FRAME);
  b.box(0.6, 3.5, 0.3, W / 2 - 0.3, 5.0, D / 2 + 0.3, 0xe85b45); // 縦看板
  b.windows(right(W - 0.3), 3, 3, -3.5, 3.5, 3.6, 2.6, 1.0, 1.0, GLASS, null);
  return b.done();
}
function woodenApt() {
  const W = 12.3, D = 9, b = new B();
  b.box(W, 0.3, D, 0, 0, 0, 0x8f8c84);
  b.box(W - 2.2, 5.8, D - 0.3, -1.0, 0.3, 0, 0xc9b79a);
  b.gable(W - 1.4, 1.6, D + 0.6, -1.0, 6.1, 0, 0x6b3b2e, 0xc9b79a);
  b.box(W - 2.2, 0.15, 1.4, -1.0, 3.1, D / 2 + 0.6, 0x7b7f7f); // 2階の外廊下
  b.box(W - 2.2, 1.0, 0.06, -1.0, 3.25, D / 2 + 1.28, 0x6b7070);
  for (let i = 0; i < 3; i++) for (let f = 0; f < 2; f++) { b.box(0.85, 2.0, 0.08, -4.6 + i * 3.4, 0.35 + f * 3.0, D / 2 - 0.06, 0x8a5b3c); b.box(0.9, 0.6, 0.08, -3.4 + i * 3.4, 1.5 + f * 3.0, D / 2 - 0.06, GLASS2); }
  // 鉄骨階段
  for (let s = 0; s < 10; s++) b.box(1.1, 0.08, 0.3, W / 2 - 0.8, 0.35 + s * 0.3, D / 2 - 0.2 - s * 0.32, 0x5b6060);
  b.box(0.06, 3.4, 3.4, W / 2 - 0.25, 0.3, D / 2 - 1.8, 0x5b6060);
  b.windows(back(D - 0.3), 3, 2, -4.6, 2.2, 1.4, 3.0, 1.0, 1.4, GLASS, null);
  return b.done();
}
// 超高層のスカイタワー（破壊者モードの大都会）：高さ約200m。足もとは太く、上へ行くほど細く、てっぺんに展望台とアンテナ
function megaTower() {
  const b = new B();
  b.box(34, 0.6, 34, 0, 0, 0, 0x8f8c84);
  const secs = [[28, 60, 0x9fb3c2], [22, 55, 0xa9bccb], [16, 45, 0xb4c6d4]]; let y = 0.6;
  for (const [w, h, c] of secs) {
    b.box(w, h, w, 0, y, 0, c);
    for (let f = 4; f < h; f += 4) b.box(w + 0.15, 0.3, w + 0.15, 0, y + f, 0, 0x3d4a55);
    for (const s of [-1, 1]) { b.box(0.2, h - 2, w * 0.7, s * (w / 2 + 0.05), y + 1, 0, 0x2b3f5c); b.box(w * 0.7, h - 2, 0.2, 0, y + 1, s * (w / 2 + 0.05), 0x2b3f5c); }
    y += h;
  }
  b.box(24, 7, 24, 0, y, 0, 0x2b3f5c); b.box(25, 0.8, 25, 0, y + 7, 0, 0xd8dde0); y += 7.8;
  b.box(8, 16, 8, 0, y, 0, 0xd8dde0); y += 16;
  b.cyl(0.6, 26, 0, y, 0, 0xd6392b, 6); b.box(1.6, 1.2, 1.6, 0, y + 26, 0, 0xffe066);
  return b.done();
}
function towerBlock(W, D, floors, fh, wall, band, cols, style) {
  const b = new B(), H = floors * fh;
  b.box(W, 0.4, D, 0, 0, 0, 0x8f8c84);
  b.box(W - 0.4, H, D - 0.4, 0, 0.4, 0, wall);
  b.box(W, 0.6, D, 0, H + 0.4, 0, band);
  for (let f = 1; f < floors; f++) b.box(W - 0.2, 0.22, D - 0.2, 0, 0.4 + f * fh - 0.1, 0, band);
  if (style === 'balcony') {
    for (let f = 1; f < floors; f++) {
      b.box(W - 0.6, 0.18, 1.3, 0, 0.4 + f * fh, D / 2 + 0.55, 0xc9c6bc);
      b.box(W - 0.6, 1.0, 0.1, 0, 0.55 + f * fh, D / 2 + 1.15, band);
      for (let c = 0; c <= cols; c++) b.box(0.15, fh - 0.2, 1.3, -W / 2 + 0.3 + c * (W - 0.6) / cols, 0.55 + f * fh, D / 2 + 0.55, 0xd8d5cc);
    }
    b.windows(front(D - 0.4), cols * 2, floors, -W / 2 + 1.6, W / 2 - 1.6, 0.9, fh, fh * 0.6, (W / cols) * 0.3, GLASS, null);
    b.windows(back(D - 0.4), cols * 2, floors, -W / 2 + 1.6, W / 2 - 1.6, 1.2, fh, 1.0, 1.0, GLASS2, null);
  } else {
    b.windows(front(D - 0.4), cols, floors, -W / 2 + 1.2, W / 2 - 1.2, 1.0, fh, fh * 0.55, (W - 2) / cols * 0.75, GLASS, null);
    b.windows(back(D - 0.4), cols, floors, -W / 2 + 1.2, W / 2 - 1.2, 1.0, fh, fh * 0.55, (W - 2) / cols * 0.75, GLASS, null);
    b.windows(right(W - 0.4), Math.max(2, Math.round(D / 3)), floors, -D / 2 + 1.5, D / 2 - 1.5, 1.0, fh, fh * 0.55, 1.2, GLASS, null);
    b.windows(left(W - 0.4), Math.max(2, Math.round(D / 3)), floors, -D / 2 + 1.5, D / 2 - 1.5, 1.0, fh, fh * 0.55, 1.2, GLASS, null);
    b.box(W * 0.5, 2.6, 0.12, 0, 0.4, D / 2 - 0.15, 0x5f7f88);   // 入口のガラス
  }
  b.box(2.6, 1.8, 2.6, W / 4, H + 1.0, -D / 5, 0xb4b8b2);       // 屋上設備
  b.cyl(0.9, 1.6, -W / 4, H + 1.0, -D / 5, 0xd5d8d2, 8);
  return b.done();
}
function pencil() {
  const b = new B(), W = 5.1, D = 13.4, H = 21;
  b.box(W, 0.4, D, 0, 0, 0, 0x8f8c84);
  b.box(W - 0.3, H, D - 0.3, 0, 0.4, 0, 0xb8a895);
  b.box(W, 0.6, D, 0, H + 0.4, 0, 0x6f6458);
  b.windows(front(D - 0.3), 1, 6, 0, 0, 2.6, 3.4, 2.0, 3.4, GLASS, FRAME);
  b.box(0.7, 12, 0.4, W / 2 + 0.1, 6, D / 2 - 0.3, 0x2f6fb4);    // 袖看板
  for (let i = 0; i < 6; i++) b.box(0.74, 1.4, 0.44, W / 2 + 0.1, 6.5 + i * 1.9, D / 2 - 0.3, i % 2 ? 0xffd34a : 0xf2f2ea);
  b.windows(right(W - 0.3), 3, 6, -4, 4, 2.6, 3.4, 1.2, 1.2, GLASS, null);
  b.box(W - 0.6, 2.4, 0.12, 0, 0.4, D / 2 - 0.1, 0x6f9aa8);
  return b.done();
}

// ---------- 車（白ベース＝インスタンス色で塗る） ----------
function wheels(b, L, Wd, r) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(r, 0.28, sx * (Wd / 2 - 0.05), r, sz * (L / 2 - r - 0.25), 0x202222, 8, 0, Math.PI / 2); }
function car(kind) {
  const b = new B();
  if (kind === 'kei') {
    const L = 3.4, W = 1.48;
    b.box(W, 0.9, L, 0, 0.3, 0, 0xffffff); b.box(W - 0.06, 0.85, L - 0.9, 0, 1.2, -0.3, 0xffffff);
    b.box(W - 0.02, 0.6, 0.06, 0, 1.3, L / 2 - 0.62, GLASS); b.box(W + 0.02, 0.5, L - 1.4, 0, 1.35, -0.35, GLASS);
    wheels(b, L, W, 0.3);
  } else if (kind === 'sedan') {
    const L = 4.6, W = 1.75;
    b.box(W, 0.65, L, 0, 0.32, 0, 0xffffff); b.box(W - 0.15, 0.55, 2.2, 0, 0.97, -0.2, 0xffffff);
    b.box(W - 0.1, 0.45, 0.06, 0, 1.0, 0.92, GLASS); b.box(W - 0.05, 0.42, 1.9, 0, 1.02, -0.2, GLASS);
    wheels(b, L, W, 0.33);
  } else if (kind === 'van') {
    const L = 4.9, W = 1.7;
    b.box(W, 1.8, L, 0, 0.3, 0, 0xffffff); b.box(W + 0.02, 0.55, 0.06, 0, 1.35, L / 2, GLASS); b.box(W + 0.02, 0.5, 1.0, 0, 1.4, L / 2 - 0.7, GLASS);
    wheels(b, L, W, 0.33);
  } else if (kind === 'minivan') {
    const L = 4.7, W = 1.75;
    b.box(W, 1.0, L, 0, 0.3, 0, 0xffffff); b.box(W - 0.08, 0.75, L - 1.0, 0, 1.3, -0.35, 0xffffff);
    b.box(W - 0.04, 0.55, L - 1.3, 0, 1.4, -0.35, GLASS); wheels(b, L, W, 0.33);
  } else { // ゴミ収集車
    const L = 6.8, W = 2.1;
    b.box(W, 1.6, 1.8, 0, 0.45, L / 2 - 0.9, 0xffffff); b.box(W - 0.1, 0.7, 0.06, 0, 1.3, L / 2, GLASS);
    b.box(W, 2.1, L - 2.0, 0, 0.6, -0.9, 0x3a8a5a); b.box(W - 0.2, 1.6, 0.5, 0, 0.8, -L / 2 + 0.2, 0x5f6a6a);
    wheels(b, L, W, 0.45);
  }
  return b.done();
}
function vending(color) {
  const b = new B();
  b.box(1.0, 1.85, 0.75, 0, 0, 0, color);
  b.box(0.8, 0.75, 0.05, 0, 0.95, 0.38, 0xe6f2f4);
  for (let i = 0; i < 4; i++) b.box(0.14, 0.24, 0.06, -0.3 + i * 0.2, 1.3, 0.4, [0xd94a3a, 0xf0c040, 0x3a8ad9, 0x4ab070][i]);
  b.box(0.7, 0.18, 0.08, 0, 0.25, 0.38, DARK);
  return b.done();
}
function mirror() { const b = new B(); b.cyl(0.05, 2.6, 0, 0, 0, 0xe46a2e, 6); b.cyl(0.32, 0.08, 0, 2.7, 0.12, 0xe46a2e, 12, Math.PI / 2); b.cyl(0.27, 0.1, 0, 2.7, 0.15, 0xc8dce0, 12, Math.PI / 2); return b.done(); }
function cone() { const b = new B(); const g = new THREE.ConeGeometry(0.22, 0.7, 8); g.translate(0, 0.35, 0); b.push(g, 0xf06a2a); b.box(0.5, 0.06, 0.5, 0, 0, 0, 0xf06a2a); return b.done(); }
function garbage() { const b = new B(); b.box(2.6, 1.1, 1.4, 0, 0, 0, 0x4f8a5f); b.box(2.5, 0.08, 1.3, 0, 1.1, 0, 0x3a6a48); return b.done(); }

export function proceduralModels() {
  const m = {
    tb_house_tile_2f_01: () => houseTile(0xe8dcc0, 0x4b5560),
    tb_house_tile_2f_01_b: () => houseTile(0xdcd8cc, 0x7a3e2e),
    tb_house_tile_2f_01_c: () => houseTile(0xd8c3a0, 0x3e5a6b),
    tb_house_modern_2f_01: () => houseModern(0xf0efea, 0x2e3236),
    tb_house_modern_2f_01_b: () => houseModern(0x9aa0a0, 0x2e3236),
    tb_house_modern_2f_01_c: () => houseModern(0xd9c9b0, 0x5a4a3a),
    tb_kanban_shop_2f_01: kanbanShop,
    tb_shop_house_3f_01: shop3f,
    tb_wooden_apartment_2f_01: woodenApt,
    tb_pencil_building_6f_01: pencil,
    tb_tenant_building_7f_01: () => towerBlock(8.1, 17.2, 7, 3.5, 0xc7c2b6, 0x8c867a, 3, 'office'),
    tb_office_building_8f_01: () => towerBlock(16.1, 15.8, 8, 4.0, 0xb9c3c6, 0x6d7c82, 6, 'office'),
    tb_mansion_5f_01: () => towerBlock(21.1, 12.3, 5, 3.4, 0xe6e0d2, 0x9a8f7c, 3, 'balcony'),
    tb_danchi_4f_01: () => towerBlock(27.1, 10, 4, 3.4, 0xe9e7df, 0x8fa29a, 4, 'balcony'),
    tb_garbage_station_01: garbage,
    'kei-van': () => car('kei'), 'family-sedan': () => car('sedan'), 'delivery-van': () => car('van'), 'family-minivan': () => car('minivan'), 'garbage-truck': () => car('truck'),
    'drink-vending-machine-red': () => vending(0xc8382c), 'drink-vending-machine-blue': () => vending(0x2a4a8a), 'drink-vending-machine-white': () => vending(0xeeeeea),
    'single-traffic-mirror-post': mirror, 'traffic-cone': cone,
  };
  return m;
}

// ---------- ガソリンスタンド（原点＝敷地中心、道路側＝+Z） ----------
export function gasStationGeo() {
  const b = new B();
  b.box(20, 0.15, 16, 0, 0, 0, 0xb8b6ae);
  for (const x of [-6, 6]) for (const z of [-1, 5]) b.box(0.5, 5.2, 0.5, x, 0.15, z, 0xe8e8e2);
  b.box(17, 0.6, 10, 0, 5.3, 2, 0xf4f4ef); b.box(17.2, 0.5, 10.2, 0, 5.0, 2, 0xd6392b); // 屋根（赤い帯）
  for (const x of [-3, 3]) { b.box(1.0, 1.8, 0.8, x, 0.15, 2, 0xe9e7e0); b.box(0.9, 0.5, 0.82, x, 1.4, 2, 0xd6392b); b.box(0.5, 0.35, 0.84, x, 1.0, 2, 0x2f3b40); }
  b.box(9, 3.6, 5, -3, 0.15, -5.2, 0xefeee8); b.box(9.2, 0.5, 5.2, -3, 3.7, -5.2, 0xd6392b); // 売店
  b.box(7, 2.0, 0.1, -3, 0.6, -2.65, 0x7fb0bf);
  b.box(0.4, 7, 0.4, 8.5, 0.15, 6.5, 0x8a8f90); b.box(2.4, 2.6, 0.4, 8.5, 6.2, 6.5, 0xd6392b); b.box(2.0, 1.6, 0.42, 8.5, 6.5, 6.5, 0xf6f2e4); // 看板
  for (const x of [-7, -1, 5]) b.box(1.6, 1.8, 1.6, x, 0.15, -7.2, 0x6a7a80); // タンク・設備
  return b.done();
}
// ---------- 電車の1両（長さ20m、+X方向が前） ----------
export function trainCarGeo(head) {
  const b = new B(), L = 20;
  b.box(L, 0.6, 2.9, 0, 0.5, 0, 0x3a3d40);                // 台車
  b.box(L, 2.9, 2.95, 0, 1.0, 0, 0xe8e4d6);               // 車体
  b.box(L + 0.02, 0.35, 2.98, 0, 1.4, 0, 0x2f8a4e);       // 緑の帯
  b.box(L + 0.02, 0.18, 2.98, 0, 1.85, 0, 0xe07a2a);      // オレンジの帯
  b.box(L - 2, 0.75, 3.0, 0, 2.4, 0, 0x2c3a44);           // 窓
  for (let i = 0; i < 3; i++) b.box(1.3, 2.0, 3.02, -6 + i * 6, 1.1, 0, 0xc9c4b6); // ドア
  b.box(L - 1, 0.35, 2.6, 0, 3.9, 0, 0x8d9396);           // 屋根
  b.box(1.4, 0.5, 1.0, 3, 4.25, 0, 0x5c6266);             // パンタグラフ台
  if (head) { b.box(0.2, 1.0, 2.4, L / 2 + 0.05, 2.35, 0, 0x1e2a30); b.box(0.2, 0.25, 0.5, L / 2 + 0.05, 1.3, 0.9, 0xfff4c0); b.box(0.2, 0.25, 0.5, L / 2 + 0.05, 1.3, -0.9, 0xfff4c0); }
  return b.done();
}

// ---------- 工場地帯の建物 ----------
function factoryShed(wall, roof) { // のこぎり屋根の町工場（12×10）
  const W = 12, D = 10, b = new B();
  b.box(W, 0.3, D, 0, 0, 0, 0x8a8880);
  b.box(W - 0.3, 5.5, D - 0.3, 0, 0.3, 0, wall);
  for (let i = 0; i < 3; i++) { const z = -D / 2 + 1.7 + i * 3.3; b.gable(W - 0.2, 1.8, 3.2, 0, 5.8, z, roof, wall); b.box(W - 0.6, 1.2, 0.08, 0, 5.9, z - 1.55, 0x9fc6d0); }
  b.box(4.2, 3.8, 0.12, -2.5, 0.3, D / 2 - 0.1, 0x7d8487); for (let y = 0.6; y < 4; y += 0.4) b.box(4.2, 0.05, 0.16, -2.5, y, D / 2 - 0.05, 0x666d70);
  b.box(1.0, 2.1, 0.1, 3.5, 0.3, D / 2 - 0.1, 0x55606a);
  b.box(3.4, 0.8, 0.1, 2.5, 4.4, D / 2 - 0.05, 0xf2efe4);
  return b.done();
}
function warehouse() { // 倉庫（12×12）
  const W = 12, D = 12, b = new B();
  b.box(W, 0.3, D, 0, 0, 0, 0x8a8880);
  b.box(W - 0.3, 7.5, D - 0.3, 0, 0.3, 0, 0xb8b4a8);
  for (let x = -W / 2 + 0.6; x < W / 2; x += 0.8) b.box(0.1, 7.4, 0.08, x, 0.35, D / 2 - 0.1, 0xa29e92);
  b.gable(W + 0.4, 1.4, D + 0.4, 0, 7.8, 0, 0x4f6a7a, 0xb8b4a8);
  b.box(5, 5, 0.12, 0, 0.3, D / 2 - 0.05, 0x6e787c);
  b.box(4, 1, 0.1, 0, 5.8, D / 2 - 0.02, 0x2f6fb4);
  return b.done();
}
function chimney() { // 煙突（4×4、高さ30）
  const b = new B();
  b.box(5, 2, 5, 0, 0, 0, 0x8a8880);
  b.cyl(1.8, 28, 0, 2, 0, 0xd8d4ca, 10);
  for (let i = 0; i < 4; i++) b.cyl(1.85, 1.2, 0, 6 + i * 6, 0, i % 2 ? 0xffffff : 0xd6392b, 10);
  b.cyl(1.9, 2, 0, 28, 0, 0xd6392b, 10);
  return b.done();
}
export function tankGeo() { // 球形ではなく円筒の燃料タンク
  const b = new B();
  b.box(16, 0.4, 16, 0, 0, 0, 0x8a8880);
  b.cyl(6.5, 10, 0, 0.4, 0, 0xeeeeea, 16);
  b.cyl(6.6, 1.2, 0, 7, 0, 0xd6392b, 16);
  b.cyl(6.0, 0.6, 0, 10.4, 0, 0xd0d0cc, 16);
  b.box(0.3, 10.5, 0.6, 6.6, 0.4, 0, 0x5f6566);
  return b.done();
}
export function domeGeo() { // 球形ガスホルダー（ガスドーム）。半径11の球を脚で支える
  const b = new B();
  b.box(30, 0.4, 30, 0, 0, 0, 0x8a8880);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.box(0.9, 13, 0.9, Math.cos(a) * 9.6, 0.4, Math.sin(a) * 9.6, 0x6d7275); }
  b.cyl(9.9, 0.6, 0, 9.5, 0, 0x6d7275, 16);
  const g = new THREE.SphereGeometry(11, 20, 14); g.translate(0, 13, 0); b.push(g, 0xf3f1ea);
  const band = new THREE.SphereGeometry(11.08, 20, 3, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.12); band.translate(0, 13, 0); b.push(band, 0x2f7fc1);
  b.cyl(1.2, 1.4, 0, 23.6, 0, 0xd0d0cc, 8);
  b.box(0.4, 12, 1.2, 11.2, 7, 0, 0xd6392b);
  return b.done();
}
export function shipGeo(len, w, type) { // フェリー（+X方向が船首）。type：'container' コンテナ船／'cruise' 豪華客船
  const b = new B();
  if (type === 'container') {
    b.box(len, 2.6, w, 0, -1.4, 0, 0x2b3a4c); b.box(len + 0.1, 0.6, w + 0.1, 0, -1.2, 0, 0xb33a2f); b.box(len, 0.25, w, 0, 0.6, 0, 0x7a8288);
    b.box(len * 0.12, 7, w * 0.8, -len * 0.42, 4.1, 0, 0xf2f2ee); b.box(len * 0.12 + 0.05, 0.8, w * 0.8 + 0.05, -len * 0.42, 6.4, 0, 0x2b3f5c);
    const cols = [0xd6392b, 0x2f6fb8, 0x2f9a5a, 0xe0a020, 0x8a4fb0, 0xe8e8e2, 0x1f7f8a];
    let k = 0; for (let x = -len * 0.32; x < len * 0.44; x += 6.4) for (let z = -w / 2 + 2; z <= w / 2 - 2; z += 2.6) { const n = 1 + ((k * 7 + Math.round(x)) % 3); for (let y = 0; y < n; y++) b.box(6, 2.5, 2.4, x, 1.95 + y * 2.6, z, cols[(k + y * 3) % cols.length]); k++; }
    return b.done();
  }
  if (type === 'cruise') {
    b.box(len, 3.4, w, 0, -1.2, 0, 0x1b2c4a); b.box(len + 0.1, 0.6, w + 0.1, 0, 0.2, 0, 0xd6392b); b.box(len, 0.3, w, 0, 0.7, 0, 0xf4f4ef);
    for (let f = 0; f < 5; f++) { const L2 = len * (0.78 - f * 0.09), W2 = w * (0.92 - f * 0.05), y = 2.0 + f * 2.4; b.box(L2, 2.3, W2, -len * 0.04 - f * 1.2, y, 0, 0xffffff); for (const sz of [-1, 1]) b.box(L2 * 0.96, 0.7, 0.1, -len * 0.04 - f * 1.2, y + 0.2, sz * (W2 / 2 + 0.02), 0x2f6fb8); }
    for (const fx of [-len * 0.18, -len * 0.3]) { b.cyl(1.6, 5, fx, 15.5, 0, 0xd6392b, 10); b.cyl(1.65, 1, fx, 18.2, 0, 0x1b2c4a, 10); }
    b.box(len * 0.12, 0.4, w * 0.5, -len * 0.05, 14.3, 0, 0x5fc6e8);
    return b.done();
  }
  b.box(len, 2.2, w, 0, -1.6, 0, 0x2b3f5c);
  b.box(len + 0.1, 0.5, w + 0.1, 0, -1.4, 0, 0xb33a2f);
  b.box(len, 0.25, w, 0, 0.6, 0, 0xcfd2cc);
  b.box(len * 0.25, 3.2, w * 0.7, -len * 0.3, 0.85, 0, 0xf2f2ee);
  b.box(len * 0.25 + 0.05, 0.6, w * 0.7 + 0.05, -len * 0.3, 2.9, 0, 0x2b3f5c);
  b.cyl(0.9, 3, -len * 0.38, 4.05, 0, 0xd6392b, 8);
  for (const sz of [-1, 1]) b.box(len, 0.9, 0.12, 0, 0.85, sz * (w / 2 - 0.06), 0xe8e8e4);
  return b.done();
}
export function boatGeo(col = 0xd6392b) { // 小さな漁船・ボート（全長約10m、+X方向が船首）
  const b = new B();
  b.box(8, 1.4, 3.4, -0.6, -0.5, 0, 0xf2f2ee);
  b.box(2.6, 1.2, 2.4, 4.4, -0.4, 0, 0xf2f2ee);
  b.box(8.1, 0.35, 3.45, -0.6, -0.95, 0, col);
  b.box(10.6, 0.2, 3.5, 0.4, 0.25, 0, 0xc9b58f);
  b.box(2.6, 2.0, 2.4, -1.8, 1.3, 0, 0xffffff);
  b.box(2.7, 0.3, 2.5, -1.8, 2.4, 0, col);
  b.box(0.15, 0.9, 2.0, -0.45, 1.6, 0, 0x2b3f5c);
  b.cyl(0.12, 3.2, -1.8, 4.1, 0, 0xcfd2cc, 6);
  return b.done();
}
// ---------- 地形・小物（v0.12） ----------
function rockGeo(seed, sx, sy, sz, col) { // ゴツゴツした岩（底面中心が原点）
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.78 + 0.32 * Math.abs(Math.sin(x * 7.1 + y * 5.3 + z * 3.7 + seed)); p.setXYZ(i, x * k * sx, (y * k + 0.75) * sy, z * k * sz); }
  g.computeVertexNormals(); const b = new B(); b.push(g, col); return b.done();
}
function hut() { // 氷上のわかさぎ釣り小屋（3×3）
  const b = new B();
  b.box(3.2, 2.4, 3.2, 0, 0, 0, 0x3b78b8);
  b.box(3.5, 0.3, 3.5, 0, 2.4, 0, 0xe8e8e4);
  b.box(1, 1.6, 0.1, 0, 0, 1.62, 0xe8e4d6);
  b.cyl(0.12, 1.2, 1, 2.7, -0.8, 0x777777, 6);
  return b.done();
}
function hutB() { const b = new B(); b.box(3, 2.2, 3, 0, 0, 0, 0xc9473a); b.box(3.3, 0.3, 3.3, 0, 2.2, 0, 0xf2f0ea); b.box(1, 1.5, 0.1, 0, 0, 1.52, 0xe8e4d6); return b.done(); }
function snowman() {
  const b = new B();
  const s1 = new THREE.SphereGeometry(1.4, 10, 8); s1.translate(0, 1.3, 0); b.push(s1, 0xf6f8fa);
  const s2 = new THREE.SphereGeometry(0.95, 10, 8); s2.translate(0, 3.1, 0); b.push(s2, 0xf6f8fa);
  b.cyl(0.7, 0.6, 0, 3.8, 0, 0xc0392b, 8);
  b.box(0.15, 0.15, 0.5, 0, 3.1, 0.95, 0xe67e22);
  return b.done();
}
// 雪まつりの雪像（白い雪のかたまりで作る。原点＝底面の中心、正面＝+Z）
const SNOW = 0xf3f7fb, SNOW2 = 0xc4d4e2, SNOW3 = 0x9fc0da;
function snowCastle() {   // 雪のお城：台座・城壁・天守と角の塔
  const b = new B();
  b.box(30, 3, 20, 0, 0, 0, SNOW2);
  b.box(28, 5, 2, 0, 3, 9, SNOW); b.box(28, 5, 2, 0, 3, -9, SNOW); b.box(2, 5, 16, 13, 3, 0, SNOW); b.box(2, 5, 16, -13, 3, 0, SNOW);
  for (let i = -6; i <= 6; i++) { b.box(1.3, 1.2, 2.2, i * 2.1, 8, 9, SNOW3); }
  for (const [x, z] of [[-13, 9], [13, 9], [-13, -9], [13, -9]]) { b.cyl(2.6, 11, x, 3, z, SNOW, 10); const c = new THREE.ConeGeometry(3.2, 5, 10); c.translate(x, 16.5, z); b.push(c, SNOW3); }
  b.box(12, 9, 10, 0, 3, -1, SNOW); b.box(9, 5, 8, 0, 12, -1, SNOW);
  const r1 = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); r1.rotateY(Math.PI / 4); r1.scale(15, 4, 13); r1.translate(0, 14, -1); b.push(r1, SNOW3);
  const r2 = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); r2.rotateY(Math.PI / 4); r2.scale(11, 4, 10); r2.translate(0, 19, -1); b.push(r2, SNOW3);
  b.box(4, 6, 0.4, 0, 3, 10.1, 0x8aa0b4);   // 門
  return b.done();
}
function snowRabbit() {   // 巨大な雪うさぎ（丸い体・長い耳・赤い目）
  const b = new B();
  b.box(18, 2, 14, 0, 0, 0, SNOW2);
  const body = new THREE.SphereGeometry(7, 16, 10); body.scale(1.15, 0.8, 0.95); body.translate(0, 7.5, 0); b.push(body, SNOW);
  const head = new THREE.SphereGeometry(4.2, 14, 10); head.translate(0, 13, 4); b.push(head, SNOW);
  for (const sx of [-1, 1]) {
    const ear = new THREE.SphereGeometry(1.4, 10, 8); ear.scale(1, 3.4, 0.6); ear.rotateZ(sx * 0.25); ear.translate(sx * 1.8, 19, 3); b.push(ear, SNOW);
    const eye = new THREE.SphereGeometry(0.55, 8, 6); eye.translate(sx * 1.8, 13.8, 7.9); b.push(eye, 0xd6332a);
  }
  const tail = new THREE.SphereGeometry(2, 10, 8); tail.translate(0, 5, -7); b.push(tail, SNOW);
  return b.done();
}
function snowSL() {   // 雪の機関車（長い雪像。横から当てると長いぶん派手に崩れる）
  const b = new B();
  b.box(30, 1.5, 9, 0, 0, 0, SNOW2);
  b.cyl(3.2, 16, -3, 6.5, 0, SNOW, 14, 0, Math.PI / 2);
  b.box(8, 9, 7, 9, 1.5, 0, SNOW); b.box(9, 1, 8, 9, 10.5, 0, SNOW3);
  b.cyl(1.2, 4, -9, 9.5, 0, SNOW3, 10); b.box(3, 2, 7.6, -12, 1.5, 0, SNOW3);
  for (const x of [-8, -2, 4, 10]) for (const z of [-3.6, 3.6]) b.cyl(1.8, 0.8, x, 3, z, SNOW3, 12, Math.PI / 2);
  return b.done();
}
function iceSculpt() {   // 氷像（すき通った青い結晶。軽く当てても砕ける）
  const b = new B();
  b.box(2.6, 1, 2.6, 0, 0, 0, 0xbfe3f5);
  const c = new THREE.OctahedronGeometry(1.8, 0); c.scale(0.8, 1.6, 0.8); c.translate(0, 3.6, 0); b.push(c, 0x9fd6f2);
  const c2 = new THREE.OctahedronGeometry(0.9, 0); c2.scale(0.7, 1.5, 0.7); c2.rotateZ(0.5); c2.translate(0.9, 2.2, 0.2); b.push(c2, 0xc4ecff);
  return b.done();
}
// 工事現場の資材と重機
function container(col) { return () => { const b = new B(); b.box(6, 2.6, 2.5, 0, 0, 0, col); for (let i = 0; i < 7; i++) b.box(0.12, 2.4, 2.56, -2.7 + i * 0.9, 0.1, 0, 0x000000 + (col & 0x7f7f7f)); b.box(0.1, 2.3, 2.3, 3.02, 0.15, 0, 0x5a5a5a); return b.done(); }; }
function stones() { const b = new B(); b.box(3.4, 0.25, 2.4, 0, 0, 0, 0x8a6a48); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.box(1, 0.8, 1, -1.1 + i * 1.1, 0.25, -0.55 + j * 1.1, [0xb8b4aa, 0xa9a59b, 0xc4c0b6][(i + j) % 3]); b.box(1, 0.8, 1, -0.55, 1.05, 0, 0xb0aca2); b.box(1, 0.8, 1, 0.55, 1.05, 0, 0xbcb8ae); return b.done(); }
function pipes() { const b = new B(); for (let i = 0; i < 4; i++) b.cyl(0.45, 6, -1.4 + i * 0.95, 0.45, 0, 0x6f7a84, 8, 0, Math.PI / 2); for (let i = 0; i < 3; i++) b.cyl(0.45, 6, -0.95 + i * 0.95, 1.3, 0, 0x7d8892, 8, 0, Math.PI / 2); b.box(0.3, 1.8, 3.6, -2.8, 0, 0, 0x8a6a48); b.box(0.3, 1.8, 3.6, 2.8, 0, 0, 0x8a6a48); return b.done(); }
function genset() { const b = new B(); b.box(3.6, 1.9, 1.8, 0, 0, 0, 0xe0a020); b.box(3.7, 0.2, 1.9, 0, 1.9, 0, 0x4a4a4a); b.box(1.2, 1, 0.1, -0.8, 0.5, 0.92, 0x333333); b.cyl(0.15, 0.8, 1.3, 2.1, 0.4, 0x333333, 6); return b.done(); }
function dumpTruck() {
  const b = new B();
  b.box(3, 1, 7.5, 0, 0.9, 0, 0x3a3a3a); b.box(2.9, 2.2, 2.2, 0, 1.6, 2.7, 0xf0b428); b.box(2.5, 0.9, 0.1, 0, 2.6, 3.81, 0x4a6a80);
  b.box(3.2, 1.8, 4.8, 0, 2, -1.2, 0xd9902a); b.box(2.8, 0.2, 4.4, 0, 3.8, -1.2, 0x6a5440);
  for (const z of [2.6, -0.6, -2.6]) for (const x of [-1.5, 1.5]) b.cyl(0.85, 0.7, x, 0.85, z, 0x1e1e1e, 10, 0, Math.PI / 2);
  return b.done();
}
function excavator() {
  const b = new B();
  b.box(3.6, 0.9, 5, 0, 0, 0, 0x2a2a2a); b.box(3.2, 1.6, 3.4, 0, 0.9, -0.4, 0xf2b830); b.box(1.4, 1.8, 1.6, -0.8, 2.5, 0.6, 0xf2b830); b.box(1.2, 1, 0.1, -0.8, 3, 1.42, 0x4a6a80);
  const arm = new THREE.BoxGeometry(0.6, 0.7, 5); arm.rotateX(-0.55); arm.translate(0.7, 3.6, 2.6); b.push(arm, 0xe0a828);
  const arm2 = new THREE.BoxGeometry(0.5, 0.6, 3.6); arm2.rotateX(0.9); arm2.translate(0.7, 3.1, 5.6); b.push(arm2, 0xe0a828);
  b.box(1.4, 1, 1, 0.7, 0.4, 6.4, 0x555555);
  return b.done();
}
function kamakura() {   // 小さいかまくら：白い雪のドーム＋暗い入口
  const b = new B();
  const d = new THREE.SphereGeometry(2.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); d.scale(1, 0.85, 1); b.push(d, 0xf4f7fa);
  const ent = new THREE.CylinderGeometry(0.85, 0.85, 0.6, 10, 1, false, 0, Math.PI); ent.rotateZ(Math.PI / 2); ent.rotateY(Math.PI / 2); ent.translate(0, 0, 2.25); b.push(ent, 0x3a4250);
  b.box(1.7, 0.85, 0.6, 0, 0, 2.25, 0x3a4250);
  return b.done();
}
function waterTower() { // 団地の給水塔（バンパー）。直径8
  const b = new B();
  b.cyl(4.2, 1, 0, 0, 0, 0xd94b3c, 16);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.box(0.6, 9, 0.6, Math.cos(a) * 2.6, 1, Math.sin(a) * 2.6, 0xb9b9b2); }
  b.cyl(4, 5, 0, 9, 0, 0xeeede6, 16);
  b.cyl(4.1, 1, 0, 11, 0, 0xd94b3c, 16);
  b.cyl(3.8, 0.8, 0, 14, 0, 0xc9c8c0, 16);
  return b.done();
}
function torii() { const b = new B(); b.cyl(0.4, 6, -3, 0, 0, 0xd0402e, 8); b.cyl(0.4, 6, 3, 0, 0, 0xd0402e, 8); b.box(8.6, 0.6, 0.8, 0, 6, 0, 0x2a2a2a); b.box(7.6, 0.5, 0.6, 0, 4.8, 0, 0xd0402e); return b.done(); }
function shrine() { const b = new B(); b.box(7, 0.6, 6, 0, 0, 0, 0x9a948a); b.box(5, 3, 4, 0, 0.6, 0, 0x8a5a3a); b.gable(6.6, 2.2, 5.6, 0, 3.6, 0, 0x4a5258); return b.done(); }
function cottage() { // 雪国の三角屋根の家
  const b = new B(); b.box(8, 3, 7, 0, 0, 0, 0x7a5a40); b.gable(8.8, 4.2, 7.8, 0, 3, 0, 0xf4f6f8); b.box(1.2, 2, 0.1, 0, 0, 3.52, 0x3a2a1e); return b.done();
}
function station() { // 駅舎（30×12）
  const b = new B(); b.box(30, 6, 12, 0, 0, 0, 0xe8e2d4); b.box(31, 0.8, 13, 0, 6, 0, 0x4a5a6a); b.box(10, 2, 0.2, 0, 3, 6.05, 0x3f5964); b.box(8, 1.2, 0.3, 0, 6.8, 6.3, 0x2f7a4a); return b.done();
}
export function tankCarGeo() { // 貨物のタンク車（長さ20）
  const b = new B();
  b.box(19, 1.2, 2.8, 0, 0.4, 0, 0x2a2a2a);
  const t = new THREE.CylinderGeometry(1.5, 1.5, 17, 12); t.rotateZ(Math.PI / 2); t.translate(0, 3.1, 0); b.push(t, 0x30343a);
  b.box(17.2, 0.5, 0.1, 0, 3.0, 1.52, 0xf2c23a); b.box(17.2, 0.5, 0.1, 0, 3.0, -1.52, 0xf2c23a);
  b.cyl(0.6, 0.5, 0, 4.5, 0, 0x30343a, 8);
  return b.done();
}
export function dynGeo() { // 発破用の火薬箱（黄黒しまの箱＋赤い筒の束＋旗）
  const b = new B();
  for (let i = 0; i < 6; i++) b.box(0.6, 1.4, 2.6, -1.5 + i * 0.6 + 0.3, 0, 0, i % 2 ? 0x222222 : 0xf2c23a);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; b.cyl(0.32, 1.6, Math.cos(a) * 0.75, 1.4, Math.sin(a) * 0.75, 0xd6392b, 8); }
  b.cyl(0.32, 1.6, 0, 1.4, 0, 0xd6392b, 8);
  b.cyl(0.06, 1.4, 0, 3.0, 0, 0x333333, 4);
  b.cyl(0.05, 2.8, 1.4, 1.4, 1.1, 0x777777, 4); b.box(1.2, 0.8, 0.05, 2.0, 3.6, 1.1, 0xd6392b);
  return b.done();
}
export function propaneGeo() { // 店先のプロパンボンベ（2本）
  const b = new B();
  b.box(2.6, 0.2, 1.6, 0, 0, 0, 0x8a8880);
  for (const x of [-0.65, 0.65]) { b.cyl(0.55, 1.6, x, 0.2, 0, 0xd8d8d0, 10); b.cyl(0.57, 0.28, x, 1.0, 0, 0xd6392b, 10); b.cyl(0.4, 0.3, x, 1.8, 0, 0x3a6fb0, 8); b.cyl(0.12, 0.25, x, 2.1, 0, 0x777777, 6); }
  return b.done();
}
export function planeGeo() { // 旅客機（全長約36m、+X方向が機首）。後ろへ流れた主翼・翼の下のエンジン・窓の列・後退した尾翼
  const b = new B(), W = 0xf2f2ee, G = 0xd8dad6, BL = 0x2f6fb4, DK = 0x2a3440;
  const fus = new THREE.CylinderGeometry(2.1, 2.1, 26, 14); fus.rotateZ(Math.PI / 2); fus.translate(1, 3.6, 0); b.push(fus, W);
  const nose = new THREE.SphereGeometry(2.1, 14, 10); nose.scale(2.4, 1, 1); nose.translate(14, 3.6, 0); b.push(nose, W);
  const tail = new THREE.CylinderGeometry(2.1, 0.5, 9, 14); tail.rotateZ(Math.PI / 2); tail.translate(-16.5, 4.2, 0); b.push(tail, W);
  // 操縦席の窓・客室の窓の列・青い帯
  for (const z of [-0.9, 0.9]) b.box(1.4, 0.45, 0.9, 16.6, 4.4, z * 0.95, DK);
  for (const z of [-2.07, 2.07]) { for (let k = 0; k < 20; k++) b.box(0.45, 0.5, 0.1, 11 - k * 1.15, 4.3, z, DK); b.box(24, 0.35, 0.1, 0, 3.2, z * 1.01, BL); }
  // 後ろへ流れた主翼（左右）
  const wing = (sgn, root, span, rc, tc, sweep, y, th, col) => {
    const sp = span * sgn, sh = new THREE.Shape(); sh.moveTo(root + rc / 2, 0); sh.lineTo(root - rc / 2, 0); sh.lineTo(root - sweep - tc / 2, sp); sh.lineTo(root - sweep + tc / 2, sp); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, y + th, 0);
    b.push(g, col);
  };
  for (const sgn of [1, -1]) {
    wing(sgn, 2, 16.5, 8, 2.2, 8, 2.4, 0.45, G);                 // 主翼
    wing(sgn, -16.5, 6, 3.6, 1.4, 3, 4.4, 0.3, G);               // 水平尾翼
    b.box(1.6, 2, 0.25, -6.6, 2.6, sgn * 16.3, BL);              // ウイングレット
    const eng = new THREE.CylinderGeometry(1.25, 1.1, 4.4, 14); eng.rotateZ(Math.PI / 2); eng.translate(3, 1.6, sgn * 6.2); b.push(eng, 0xb5b8bc);
    const fan = new THREE.CylinderGeometry(1.0, 1.0, 0.1, 14); fan.rotateZ(Math.PI / 2); fan.translate(5.25, 1.6, sgn * 6.2); b.push(fan, DK);
    b.box(1.8, 0.9, 0.4, 2.4, 2.1, sgn * 6.2, G);                // パイロン
  }
  // 後ろへ傾いた垂直尾翼
  const fin = new THREE.Shape(); fin.moveTo(-13.5, 0); fin.lineTo(-20.5, 0); fin.lineTo(-22, 7.5); fin.lineTo(-19, 7.5); fin.closePath();
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.45, bevelEnabled: false }); fg.translate(0, 5.6, -0.22); b.push(fg, BL);
  // 脚
  b.box(0.5, 1.6, 0.5, 11, 0, 0, 0x333333); b.box(0.6, 1.6, 0.6, -1, 0, 2.6, 0x333333); b.box(0.6, 1.6, 0.6, -1, 0, -2.6, 0x333333);
  return b.done();
}
function hangar() { // 格納庫（30×24）
  const b = new B(); b.box(30, 10, 24, 0, 0, 0, 0xc9ccc6); const r = new THREE.CylinderGeometry(15, 15, 24, 16, 1, false, 0, Math.PI); r.rotateX(Math.PI / 2); r.rotateZ(Math.PI / 2); r.scale(1, 0.35, 1); r.translate(0, 10, 0); b.push(r, 0x8d9aa0); b.box(24, 8.5, 0.2, 0, 0, 12.05, 0x5c666b); return b.done();
}
function terminal() { // 空港ターミナル（60×20）
  const b = new B(); b.box(60, 9, 20, 0, 0, 0, 0xd7d8d2); b.box(60.6, 0.8, 20.6, 0, 9, 0, 0x8b9599); b.box(56, 4, 0.2, 0, 3, 10.05, 0x3f5964); b.box(4, 14, 4, 22, 0, -4, 0xd7d8d2); b.box(6, 3, 6, 22, 14, -4, 0x3f5964); return b.done();
}
function stall() { // 縁日の屋台（4×3）
  const b = new B(); const c = [0xd6392b, 0x2f6fb4, 0xf2c23a][Math.floor(Math.random() * 3)];
  b.box(4, 1.0, 3, 0, 0, 0, 0x9a7a55); for (const x of [-1.9, 1.9]) for (const z of [-1.4, 1.4]) b.box(0.15, 2.6, 0.15, x, 0, z, 0x6b5a48);
  b.box(4.4, 0.25, 3.4, 0, 2.6, 0, c); b.box(4.4, 0.6, 0.1, 0, 2.0, 1.7, 0xf6f2e6); return b.done();
}
export const FACTORY_IDS = ['pf_shed', 'pf_shed_b', 'pf_warehouse', 'pf_chimney'];
export function factoryModels() {
  return {
    pf_shed: () => factoryShed(0xc9c5b8, 0x6a7277), pf_shed_b: () => factoryShed(0xa9b3b0, 0x8a4a3a), pf_warehouse: warehouse, pf_chimney: chimney,
    pf_rock: () => rockGeo(1, 4, 3, 3.6, 0x7d7a72), pf_rock_b: () => rockGeo(4, 6, 4.5, 5, 0x8a867c), pf_rock_s: () => rockGeo(9, 2.6, 2, 2.4, 0x6f6c66),
    pf_hut: hut, pf_hut_b: hutB, pf_snowman: snowman, pf_kamakura: kamakura, pf_cont_r: container(0xb8402e), pf_cont_b: container(0x2f6aa8), pf_cont_g: container(0x3c8a5a), pf_stones: stones, pf_pipes: pipes, pf_genset: genset, pf_dump: dumpTruck, pf_excav: excavator, pf_snowcastle: snowCastle, pf_snowrabbit: snowRabbit, pf_snowsl: snowSL, pf_icesculpt: iceSculpt, pf_wtower: waterTower, pf_torii: torii, pf_shrine: shrine, pf_cottage: cottage, pf_station: station,
    pf_sky_a: () => towerBlock(24, 22, 13, 3.5, 0x9fb0b8, 0x55656e, 7, 'office'), pf_sky_b: () => towerBlock(20, 28, 11, 3.6, 0xc4c0b4, 0x6a655a, 6, 'office'), pf_sky_c: () => towerBlock(26, 26, 15, 3.4, 0x7f8e99, 0x3f4b52, 8, 'office'),
    pf_sky_d: () => towerBlock(24, 24, 30, 3.5, 0x8fa3b2, 0x3d4a55, 7, 'office'), pf_sky_e: () => towerBlock(22, 20, 24, 3.6, 0xc9c3b5, 0x5e584e, 6, 'office'),
    pf_mega: megaTower,
    pf_hangar: hangar, pf_terminal: terminal, pf_stall: stall,
  };
}
