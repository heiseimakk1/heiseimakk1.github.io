// 主役の学校（手続き生成）と、キャラごとの操作感プロファイル
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// 単色の部品を1つの頂点カラー・メッシュにまとめる（描画回数削減）
export function mergeColored(group, keep = []) {
  const geos = [], rm = [];
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  group.traverse(o => {
    if (!o.isMesh || keep.includes(o) || Array.isArray(o.material) || o.material.map || o.material.transparent || !o.material.isMeshLambertMaterial) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const c = o.material.color, col = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < col.length; i += 3) { col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g); rm.push(o);
  });
  if (!geos.length) return null;
  for (const o of rm) o.parent.remove(o);
  const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.castShadow = m.receiveShadow = true; group.add(m); return m;
}

// 将来「会社ビル」等を足すときは、このプロファイルを増やす
export const PROFILES = {
  school: {
    id: 'school', name: '市立 二度寝小学校',
    hw: 10, hd: 7, gateZ: -7.2,           // 足元の半幅・半奥行、校門の位置（ローカル-Z側が正面）
    mass: 100, maxSpeed: 92, maxSpin: 8.5, spinCost: 0.22,
    friction: 6.0, drag: 0.04, angFric: 0.55, angDrag: 0.28,
    restitution: 0.38, wallFriction: 0.35, curve: 0.018,
    circles: (() => { const a = []; for (const x of [-7.5, -2.5, 2.5, 7.5]) for (const z of [-4.6, 0, 4.6]) a.push([x, z]); return a; })(), radius: 2.75,
  },
  // 会社：1打ごとに「立ち」と「横倒し」が入れ替わる
  //  立ち＝壊し屋：パワーは学校より上で大きなビルも突き破るが、曲がれない。小さな家につっかえると前転して少し跳び、着地で横倒しになって止まる
  //  横倒し＝すべり屋：学校のようにすべって回転・カーブできるが、パワーは学校より弱い。止まると起き上がる
  company: {
    id: 'company', name: '株式会社 定時退社',
    hw: 7.2, hd: 7.2, gateZ: -7.6,
    mass: 170, maxSpeed: 76, maxSpin: 6, spinCost: 0,
    friction: 3.0, drag: 0.03, angFric: 2, angDrag: 1,
    restitution: 0.22, wallFriction: 0.3, curve: 0,
    power: 1.7, boostMul: 0.72, plow: 0.45,
    trip: 26, tripMin: 62, tripMax: 80, toppleV: 20,  // つっかえた時の跳ね上がり・その時の速さの上限／この速さを切ったら倒れ込む
    roll: { W: 13, D: 13, H: 28, cy: 14 },
    circles: (() => { const a = []; for (const x of [-4.6, 0, 4.6]) for (const z of [-4.6, 0, 4.6]) a.push([x, z]); return a; })(), radius: 2.8,
    lie: {
      id: 'company', name: '株式会社 定時退社（横倒し）',
      hw: 6.5, hd: 14, gateZ: -14,
      mass: 120, maxSpeed: 84, maxSpin: 7.5, spinCost: 0.22,
      friction: 5.2, drag: 0.04, angFric: 0.55, angDrag: 0.28,
      restitution: 0.35, wallFriction: 0.35, curve: 0.016,
      power: 0.75, boostMul: 0.9, plow: 1.25,
      circles: (() => { const a = []; for (const x of [-3.3, 3.3]) for (const z of [-10.8, -5.4, 0, 5.4, 10.8]) a.push([x, z]); return a; })(), radius: 3.2,
    },
  },
};

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
  return t;
}

export function buildCompany() {
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt);
  const flipper = new THREE.Group(); flipper.position.y = 15; tilt.add(flipper); // 縦回転の軸（建物の真ん中）
  const L = (c) => new THREE.MeshLambertMaterial({ color: c });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y - 15, z); m.castShadow = true; m.receiveShadow = true; flipper.add(m); return m; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // 根こそぎの地面
  add(B(15.6, 1.2, 15.6), L(0x6b5236), 0, 0.3, 0); add(B(15.2, 0.2, 15.2), L(0x8f8d86), 0, 0.95, 0);
  for (let i = 0; i < 6; i++) add(B(1.5 + Math.random() * 2, 0.8, 1.5 + Math.random() * 2), L(0x5d4630), (Math.random() - .5) * 12, -0.35, (Math.random() - .5) * 12);
  // ガラス張りのオフィスビル（8階）
  const glass = canvasTex(64, 128, (x, w, h) => { x.fillStyle = '#5d7f8e'; x.fillRect(0, 0, w, h); for (let f = 0; f < 8; f++) { const y = 4 + f * 15.5; x.fillStyle = '#d9dcd6'; x.fillRect(0, y + 12, w, 3); for (let i = 0; i < 6; i++) { x.fillStyle = (i + f) % 4 === 0 ? '#e8e0b0' : '#8fb2c0'; x.fillRect(2 + i * 10.4, y, 9, 11); } } });
  const gm = new THREE.MeshLambertMaterial({ map: glass }), wall = L(0xd9dcd6);
  const tower = new THREE.Mesh(B(12, 26, 12), [gm, gm, L(0x6f7a7e), wall, gm, gm]); tower.position.set(0, 1.1 + 13 - 15, 0); tower.castShadow = tower.receiveShadow = true; flipper.add(tower);
  add(B(12.6, 0.8, 12.6), L(0x3f4b52), 0, 27.1, 0);       // 屋上の縁
  add(B(4, 2.2, 3), L(0xb4b8b2), 2.5, 27.9, 2);            // 屋上設備
  // 屋上の看板「定時退社」
  const sign = canvasTex(128, 32, (x) => { x.fillStyle = '#1f5fa8'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center'; x.fillText('定時退社(株)', 64, 24); });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), new THREE.MeshLambertMaterial({ map: sign, side: THREE.DoubleSide })); sm.position.set(0, 30.4 - 15, -0.2); sm.rotation.y = Math.PI; flipper.add(sm);
  add(B(0.3, 2, 0.3), L(0x666666), -4, 28.5, 0); add(B(0.3, 2, 0.3), L(0x666666), 4, 28.5, 0);
  // 正面玄関（-Z）：ひさしと自動ドア（判定点）
  add(B(7, 0.4, 2.6), L(0x9aa59c), 0, 4.4, -7.2); add(B(5, 3.2, 0.2), L(0x3f5a60), 0, 1.1, -6.05);
  add(B(0.5, 3.2, 0.5), L(0xb9b6ad), -3.2, 1.1, -8.2); add(B(0.5, 3.2, 0.5), L(0xb9b6ad), 3.2, 1.1, -8.2);
  const plate = canvasTex(64, 16, (x) => { x.fillStyle = '#f3efe0'; x.fillRect(0, 0, 64, 16); x.fillStyle = '#2b3433'; x.font = 'bold 11px sans-serif'; x.fillText('定時退社(株)', 3, 12); });
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshLambertMaterial({ map: plate })); pm.position.set(0, 4.9 - 15, -8.52); pm.rotation.y = Math.PI; flipper.add(pm);
  // 植え込みと社旗
  for (const sx of [-1, 1]) add(B(2.4, 0.9, 1.4), L(0x5f8a46), sx * 5.4, 1.1, -6.6);
  add(new THREE.CylinderGeometry(0.08, 0.08, 8, 5), L(0xcfd4d0), 6.4, 5, -6);
  const flag = new THREE.Mesh(B(1.8, 1.1, 0.05), L(0x1f5fa8)); flag.position.set(7.3, 8.6 - 15, -6); flag.castShadow = true; flipper.add(flag);
  mergeColored(flipper, [flag, tower, sm, pm]);
  root.traverse(o => o.layers.enable(1));
  return { root, tilt, flag, clockHand: null, flipper };
}

export function buildSchool() {
  const root = new THREE.Group();      // 位置・ヨー
  const tilt = new THREE.Group();      // 衝突時のつまずき・傾き（見た目のみ）
  root.add(tilt);
  const L = (c) => new THREE.MeshLambertMaterial({ color: c });
  const add = (geo, mat, x, y, z, parent = tilt) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // 根こそぎ持ってきた地面（上はアスファルトと植え込み、側面は土）
  const dirt = canvasTex(64, 16, (x, w, h) => { x.fillStyle = '#6b5236'; x.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) { x.fillStyle = ['#5a4330', '#7c6143', '#4a3828', '#8a7055'][i % 4]; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } x.fillStyle = '#4f7a3a'; x.fillRect(0, 0, w, 3); });
  const top = canvasTex(64, 48, (x, w, h) => { x.fillStyle = '#9a9890'; x.fillRect(0, 0, w, h); x.fillStyle = '#b9ab86'; x.fillRect(8, 0, 48, 20); x.strokeStyle = '#eee'; x.strokeRect(10.5, 2.5, 44, 15); x.fillStyle = '#5f8a46'; x.fillRect(0, 20, 6, 28); x.fillRect(58, 20, 6, 28); });
  const slab = new THREE.Mesh(B(20.6, 1.2, 14.6), [L(0xffffff), L(0xffffff), new THREE.MeshLambertMaterial({ map: top }), L(0x5a4330), new THREE.MeshLambertMaterial({ map: dirt }), new THREE.MeshLambertMaterial({ map: dirt })]);
  slab.material[0].map = dirt; slab.material[1].map = dirt;
  slab.position.y = 0.3; slab.castShadow = slab.receiveShadow = true; tilt.add(slab);
  // ぶら下がる土塊と根っこ
  for (let i = 0; i < 9; i++) add(B(1.5 + Math.random() * 2, 0.8 + Math.random(), 1.5 + Math.random() * 2), L(0x5d4630), (Math.random() - .5) * 17, -0.35, (Math.random() - .5) * 11);

  // 校舎のファサード（窓列・各階の帯）
  const facade = canvasTex(160, 96, (x, w, h) => {
    x.fillStyle = '#ecebe1'; x.fillRect(0, 0, w, h);
    for (let f = 0; f < 4; f++) {
      const y = 6 + f * 22;
      x.fillStyle = '#c9cbc2'; x.fillRect(0, y + 16, w, 3);
      for (let i = 0; i < 10; i++) { const wx = 3 + i * 16; x.fillStyle = '#6f8f97'; x.fillRect(wx, y, 13, 14); x.fillStyle = '#a9cdd5'; x.fillRect(wx + 1, y + 1, 5, 6); x.fillStyle = '#f3f1e6'; x.fillRect(wx + 6, y, 1, 14); x.fillStyle = i % 3 === 1 ? '#e6d8a8' : '#cfe1e3'; x.fillRect(wx + 8, y + 1, 4, 12); }
    }
  });
  const back = canvasTex(160, 96, (x, w, h) => { x.fillStyle = '#e4e3d8'; x.fillRect(0, 0, w, h); for (let f = 0; f < 4; f++) { const y = 6 + f * 22; x.fillStyle = '#c9cbc2'; x.fillRect(0, y + 16, w, 3); for (let i = 0; i < 20; i++) { x.fillStyle = '#76939a'; x.fillRect(3 + i * 8, y + 3, 6, 9); } } });
  const wallM = L(0xe9e8de);
  const fm = new THREE.MeshLambertMaterial({ map: facade }), bm = new THREE.MeshLambertMaterial({ map: back });
  const main = new THREE.Mesh(B(19, 12.4, 7.2), [wallM, wallM, L(0x6f7f7c), wallM, fm, bm]);
  main.position.set(0, 0.9 + 6.2, 3.1); main.castShadow = main.receiveShadow = true; tilt.add(main);
  // 正面を-Zに向けるため回転（BoxGeometryの+Z面がファサード）
  main.rotation.y = Math.PI;
  add(B(19.6, 0.6, 7.8), L(0x5f706d), 0, 13.4, 3.1); // 屋上パラペット
  add(B(18.6, 0.3, 6.8), L(0x8e9a92), 0, 13.1, 3.1);
  // 中央の時計塔
  add(B(5, 3.4, 5), L(0xe9e8de), 0, 15.2, 2.2);
  add(B(5.4, 0.4, 5.4), L(0x5f706d), 0, 17.1, 2.2);
  const clock = canvasTex(48, 48, (x) => { x.fillStyle = '#e9e8de'; x.fillRect(0, 0, 48, 48); x.fillStyle = '#fbf7e4'; x.beginPath(); x.arc(24, 24, 20, 0, 7); x.fill(); x.strokeStyle = '#33464c'; x.lineWidth = 3; x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(24, 24); x.lineTo(24, 9); x.moveTo(24, 24); x.lineTo(33, 27); x.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.fillStyle = '#33464c'; x.fillRect(24 + Math.sin(a) * 16 - 1, 24 - Math.cos(a) * 16 - 1, 2, 2); } });
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshLambertMaterial({ map: clock }));
  cm.position.set(0, 15.3, -0.32); cm.rotation.y = Math.PI; tilt.add(cm);
  // 昇降口のひさし
  add(B(6, 0.35, 2.6), L(0x9aa59c), 0, 3.6, -1.6);
  add(B(4.2, 2.6, 0.3), L(0x3f5a60), 0, 2.2, -0.45);
  // 屋上の給水タンク
  add(new THREE.CylinderGeometry(1.1, 1.1, 1.8, 10), L(0xd6d9d0), 6.5, 14.6, 4.2);
  add(B(2.6, 1.0, 2.6), L(0x7b8580), 6.5, 13.3, 4.2);
  // 前庭の校門（判定点）
  const gateM = L(0xa9a59a);
  add(B(1.2, 3.2, 1.2), gateM, -3.6, 2.5, -6.6); add(B(1.2, 3.2, 1.2), gateM, 3.6, 2.5, -6.6);
  add(B(1.5, 0.3, 1.5), L(0x8d897f), -3.6, 4.2, -6.6); add(B(1.5, 0.3, 1.5), L(0x8d897f), 3.6, 4.2, -6.6);
  const plate = canvasTex(32, 96, (x) => { x.fillStyle = '#f3efe0'; x.fillRect(0, 0, 32, 96); x.fillStyle = '#2b3433'; x.font = 'bold 13px sans-serif'; const t = '二度寝小学校'; for (let i = 0; i < t.length; i++) x.fillText(t[i], 9, 16 + i * 14.5); });
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.4), new THREE.MeshLambertMaterial({ map: plate }));
  pm.position.set(-3.6, 2.5, -7.22); pm.rotation.y = Math.PI; tilt.add(pm);
  // 開いた引き戸（伸縮門）
  for (let i = 0; i < 6; i++) add(B(0.12, 1.4, 0.12), L(0x5e6c6a), -5.0 - i * 0.55, 1.6, -6.6);
  add(B(3.2, 0.1, 0.12), L(0x5e6c6a), -6.4, 2.25, -6.6);
  // フェンスと植え込み
  for (const s of [-1, 1]) { add(B(5, 1.3, 0.4), L(0xc7c6bb), s * 7.2, 1.5, -6.6); add(B(0.4, 1.3, 5.6), L(0xc7c6bb), s * 9.8, 1.5, -3.7); }
  // 校旗のポール
  add(new THREE.CylinderGeometry(0.08, 0.08, 9, 5), L(0xcfd4d0), 7.5, 5.4, -3.5);
  const flag = add(B(1.8, 1.1, 0.05), L(0xd8473a), 8.4, 9.2, -3.5);
  // 二宮金次郎…ではなく、寝ている子の像（ただの石像）
  add(B(1.6, 0.8, 1.0), L(0x8b8d86), -7.2, 1.3, -3.2);
  add(new THREE.SphereGeometry(0.5, 8, 6), L(0x8b8d86), -7.2, 2.1, -3.0);
  mergeColored(tilt, [flag]);
  root.traverse(o => o.layers.enable(1)); // 輪郭線用のレイヤー
  return { root, tilt, flag, clockHand: cm };
}
