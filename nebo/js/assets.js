// モデル読み込み・まとめ描画（インスタンス）・破片用の分割ジオメトリ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { proceduralModels, factoryModels } from './procedural.js';
// window.USE_GLB = true のときだけ配布モデル（GLB）を読む。既定はコードで作るモデル

export const KOBO = {
  house_tile: 'tb_house_tile_2f_01', house_tile_b: 'tb_house_tile_2f_01_b', house_tile_c: 'tb_house_tile_2f_01_c',
  house_modern: 'tb_house_modern_2f_01', house_modern_b: 'tb_house_modern_2f_01_b', house_modern_c: 'tb_house_modern_2f_01_c',
  kanban: 'tb_kanban_shop_2f_01', shop3f: 'tb_shop_house_3f_01', wooden_apt: 'tb_wooden_apartment_2f_01',
  pencil: 'tb_pencil_building_6f_01', tenant: 'tb_tenant_building_7f_01', office: 'tb_office_building_8f_01',
  mansion: 'tb_mansion_5f_01', danchi: 'tb_danchi_4f_01', garbage: 'tb_garbage_station_01',
};
export const TEVY = {
  kei: 'kei-van', minivan: 'family-minivan', sedan: 'family-sedan', dvan: 'delivery-van', truck: 'garbage-truck',
  vend_r: 'drink-vending-machine-red', vend_b: 'drink-vending-machine-blue', vend_w: 'drink-vending-machine-white',
  pole: 'concrete-utility-pole', mirror: 'single-traffic-mirror-post', cone: 'traffic-cone',
};
// Tevyモデルは単位がまちまちなので実寸に合わせる [幅, 高さ(参考), 奥行] の最大辺
const TEVY_FIT = {
  'kei-van': 3.4, 'family-minivan': 4.7, 'family-sedan': 4.6, 'delivery-van': 5.0, 'garbage-truck': 7.0,
  'drink-vending-machine-red': 1.9, 'drink-vending-machine-blue': 1.9, 'drink-vending-machine-white': 1.9,
  'concrete-utility-pole': 10.5, 'single-traffic-mirror-post': 3.2, 'traffic-cone': 0.7,
};

const _m = new THREE.Matrix4();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

function toLambert(src, kobo) {
  if (src.isVC) { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); if (src.transparent) { m.transparent = true; m.opacity = 0.55; m.depthWrite = false; m.color.setRGB(0.55, 0.62, 0.68); } return m; }
  const m = new THREE.MeshLambertMaterial({ color: src.color ? src.color.clone() : 0xffffff, vertexColors: !kobo });
  if (src.map) {
    m.map = src.map;
    if (kobo) { m.map.magFilter = THREE.NearestFilter; m.map.minFilter = THREE.NearestMipmapLinearFilter; }
    m.map.needsUpdate = true;
  }
  if (src.emissive && src.emissiveMap) { m.emissive = src.emissive.clone(); m.emissiveMap = src.emissiveMap; m.emissiveIntensity = Math.min(1, src.emissiveIntensity || 1); }
  if (src.name && src.name.includes('WindowGlow')) { m.emissive = new THREE.Color(0); }
  if (src.transmission > 0 || (src.transparent && src.opacity < 1) || /glass/i.test(src.name || '')) {
    m.transparent = true; m.opacity = 0.55; m.depthWrite = false; m.color.multiplyScalar(0.6);
  }
  m.name = src.name || '';
  return m;
}

// 位置・法線・UVだけのFloat32ジオメトリへ正規化（量子化モデル対策）
function cleanGeo(g, matrix) {
  const src = g.index ? g.toNonIndexed() : g;
  const pos = src.attributes.position, nor = src.attributes.normal, uv = src.attributes.uv;
  const n = pos.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    P[i * 3] = pos.getX(i); P[i * 3 + 1] = pos.getY(i); P[i * 3 + 2] = pos.getZ(i);
    if (nor) { N[i * 3] = nor.getX(i); N[i * 3 + 1] = nor.getY(i); N[i * 3 + 2] = nor.getZ(i); }
    if (uv) { U[i * 2] = uv.getX(i); U[i * 2 + 1] = uv.getY(i); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  out.applyMatrix4(matrix);
  if (!nor) out.computeVertexNormals();
  return out;
}

// 壁色・屋根色をテクスチャから推定（汎用瓦礫の色に使う）
function sampleColors(geo, mat) {
  const img = mat.map && mat.map.image;
  const res = { wall: new THREE.Color(0xd9d2c0), roof: new THREE.Color(0x56606a) };
  if (geo.attributes.color && !img) {
    const acc = { wall: [0, 0, 0, 0], roof: [0, 0, 0, 0] }, col = geo.attributes.color, nor = geo.attributes.normal;
    for (let i = 0; i < col.count; i += 3) { const k = nor.getY(i) > 0.45 ? 'roof' : 'wall'; acc[k][0] += col.getX(i); acc[k][1] += col.getY(i); acc[k][2] += col.getZ(i); acc[k][3]++; }
    for (const k of ['wall', 'roof']) if (acc[k][3]) res[k].setRGB(acc[k][0] / acc[k][3], acc[k][1] / acc[k][3], acc[k][2] / acc[k][3]);
    return res;
  }
  if (!img || !img.width) return res;
  try {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const data = x.getImageData(0, 0, c.width, c.height).data;
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    const acc = { wall: [0, 0, 0, 0], roof: [0, 0, 0, 0] };
    const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); d.fromBufferAttribute(pos, i + 2);
      const area = b.sub(a).cross(d.sub(a)).length();
      const u = (uv.getX(i) + uv.getX(i + 1) + uv.getX(i + 2)) / 3, v = (uv.getY(i) + uv.getY(i + 1) + uv.getY(i + 2)) / 3;
      const px = Math.min(c.width - 1, Math.max(0, Math.floor(u * c.width))), py = Math.min(c.height - 1, Math.max(0, Math.floor(v * c.height)));
      const k = (py * c.width + px) * 4;
      const key = nor.getY(i) > 0.45 ? 'roof' : 'wall';
      acc[key][0] += data[k] * area; acc[key][1] += data[k + 1] * area; acc[key][2] += data[k + 2] * area; acc[key][3] += area;
    }
    for (const key of ['wall', 'roof']) if (acc[key][3] > 0) res[key].setRGB(acc[key][0] / acc[key][3] / 255, acc[key][1] / acc[key][3] / 255, acc[key][2] / acc[key][3] / 255, THREE.SRGBColorSpace);
  } catch (e) { /* 読めなければ既定色 */ }
  return res;
}

// 建物を立体格子で割ってそれぞれ「本物の破片」にする
function splitChunks(geo, size, nx, ny, nz) {
  const pos = geo.attributes.position;
  const names = Object.keys(geo.attributes);
  const cells = new Map();
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const ix = Math.min(nx - 1, Math.max(0, Math.floor((cx / size.x + 0.5) * nx)));
    const iy = Math.min(ny - 1, Math.max(0, Math.floor((cy / size.y) * ny)));
    const iz = Math.min(nz - 1, Math.max(0, Math.floor((cz / size.z + 0.5) * nz)));
    const key = ix + iy * nx + iz * nx * ny;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(i);
  }
  const chunks = [];
  for (const [, tris] of cells) {
    if (tris.length < 4) continue;
    const n = tris.length * 3, arrs = {};
    for (const nm of names) arrs[nm] = new Float32Array(n * geo.attributes[nm].itemSize);
    let o = 0;
    for (const t of tris) for (let k = 0; k < 3; k++) {
      const i = t + k;
      for (const nm of names) { const at = geo.attributes[nm], s = at.itemSize; for (let c = 0; c < s; c++) arrs[nm][o * s + c] = at.getComponent(i, c); }
      o++;
    }
    const P = arrs.position;
    let mx = 0, my = 0, mz = 0;
    for (let i = 0; i < n; i++) { mx += P[i * 3]; my += P[i * 3 + 1]; mz += P[i * 3 + 2]; }
    mx /= n; my /= n; mz /= n;
    let ex = 0, ey = 0, ez = 0;
    for (let i = 0; i < n; i++) {
      P[i * 3] -= mx; P[i * 3 + 1] -= my; P[i * 3 + 2] -= mz;
      ex = Math.max(ex, Math.abs(P[i * 3])); ey = Math.max(ey, Math.abs(P[i * 3 + 1])); ez = Math.max(ez, Math.abs(P[i * 3 + 2]));
    }
    const g = new THREE.BufferGeometry();
    for (const nm of names) g.setAttribute(nm, new THREE.BufferAttribute(arrs[nm], geo.attributes[nm].itemSize));
    g.computeBoundingSphere();
    chunks.push({ geo: g, offset: new THREE.Vector3(mx, my, mz), half: new THREE.Vector3(ex, ey, ez) });
  }
  return chunks;
}

export class Assets {
  constructor(renderer) {
    this.renderer = renderer;
    this.models = new Map();
  }
  // コードで作るモデル（既定）
  buildProcedural(onProgress) {
    const defs = { ...proceduralModels(), ...factoryModels() };
    const ids = Object.keys(defs);
    ids.forEach((id, i) => {
      const geo = defs[id]();
      geo.computeBoundingBox();
      const box = geo.boundingBox, size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      geo.translate(-c.x, -box.min.y, -c.z);
      geo.computeBoundingSphere();
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
      const info = { id, kobo: id.startsWith('tb_') || id.startsWith('pf_'), geo, materials: [mat], size };
      if (info.kobo) {
        info.colors = sampleColors(geo, mat);
        info.chunks = splitChunks(geo, size, size.x > 14 ? 3 : 2, size.y > 12 ? 4 : 2, 2);
        info.chunkMat = mat;
      }
      this.models.set(id, info);
      onProgress && onProgress((i + 1) / ids.length);
    });
    this.makePole();
  }
  makePole() {
    const parts = [];
    const shaft = new THREE.CylinderGeometry(0.16, 0.22, 10, 6); shaft.translate(0, 5, 0); parts.push(shaft);
    const arm = new THREE.BoxGeometry(1.8, 0.12, 0.12); arm.translate(0, 9.2, 0); parts.push(arm);
    const arm2 = new THREE.BoxGeometry(1.4, 0.1, 0.1); arm2.translate(0, 8.6, 0); parts.push(arm2);
    const tr = new THREE.CylinderGeometry(0.3, 0.3, 0.8, 6); tr.translate(0.45, 7.6, 0); parts.push(tr);
    const plate = new THREE.BoxGeometry(0.3, 0.9, 0.05); plate.translate(0, 2.2, 0.2); parts.push(plate);
    const g = mergeGeometries(parts.map(p => p.toNonIndexed()));
    const col = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i); const c = y > 2.6 || y < 1.7 ? (y > 7.1 && y < 8.1 ? [0.45, 0.47, 0.48] : [0.66, 0.66, 0.63]) : [0.93, 0.88, 0.3]; col.set(c, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.addSimple(TEVY.pole, g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  }
  async loadAll(onProgress) {
    if (!window.USE_GLB) { this.buildProcedural(onProgress); return []; }
    const [{ GLTFLoader }, { KTX2Loader }, { MeshoptDecoder }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/loaders/KTX2Loader.js'), import('three/addons/libs/meshopt_decoder.module.js')]);
    const ktx = new KTX2Loader().setTranscoderPath('./vendor/basis/').setWorkerLimit(2);
    ktx.detectSupport(this.renderer);
    this.loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx);
    const ids = [...Object.values(KOBO), ...Object.values(TEVY)].filter(id => id !== TEVY.pole);
    this.makePole();
    for (const [id, fn] of Object.entries(factoryModels())) { const geo = fn(); geo.computeBoundingBox(); const bb = geo.boundingBox, size = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()); geo.translate(-c.x, -bb.min.y, -c.z); const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.models.set(id, { id, kobo: true, geo, materials: [mat], size, colors: sampleColors(geo, mat), chunks: splitChunks(geo, size, 2, size.y > 12 ? 4 : 2, 2), chunkMat: mat }); }
    let done = 0; const fails = [];
    await Promise.all(ids.map(id => this.loader.loadAsync('./models/' + id + '.glb').then(g => {
      this.models.set(id, this.prepare(id, g.scene));
    }).catch(e => { console.warn('model fail', id, e); fails.push(id); }).finally(() => onProgress && onProgress(++done / ids.length))));
    ktx.dispose();
    return fails;
  }
  prepare(id, scene) {
    const kobo = id.startsWith('tb_');
    scene.updateMatrixWorld(true);
    const byMat = new Map();
    scene.traverse(o => {
      if (!o.isMesh) return;
      if (/shadow/i.test(o.name) || (o.material && /Shadow/.test(o.material.name))) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const key = mats[0].uuid;
      if (!byMat.has(key)) byMat.set(key, { mat: mats[0], geos: [] });
      byMat.get(key).geos.push(cleanGeo(o.geometry, o.matrixWorld));
    });
    let parts = [...byMat.values()].map(p => ({ mat: p.mat, geo: p.geos.length > 1 ? mergeGeometries(p.geos) : p.geos[0] }));
    if (!kobo) {
      // テクスチャなしの部品は頂点カラーにして1つにまとめる（車は十数マテリアル→2描画）
      const solid = [], clear = [], rest = [];
      for (const p of parts) {
        if (p.mat.map) { rest.push(p); continue; }
        const transp = p.mat.transmission > 0 || (p.mat.transparent && p.mat.opacity < 1) || /glass|lens/i.test(p.mat.name || '');
        const c = p.mat.color || new THREE.Color(1, 1, 1), e = p.mat.emissive || new THREE.Color(0);
        const col = new Float32Array(p.geo.attributes.position.count * 3);
        const r = Math.min(1, c.r + e.r * 0.8), g = Math.min(1, c.g + e.g * 0.8), b = Math.min(1, c.b + e.b * 0.8);
        for (let i = 0; i < col.length; i += 3) { col[i] = r; col[i + 1] = g; col[i + 2] = b; }
        p.geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        (transp ? clear : solid).push(p.geo);
      }
      for (const p of rest) { const n = p.geo.attributes.position.count; p.geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); }
      parts = rest;
      if (solid.length) parts.push({ mat: { name: 'vc', isVC: true }, geo: mergeGeometries(solid) });
      if (clear.length) parts.push({ mat: { name: 'glass', isVC: true, transparent: true, opacity: 0.5 }, geo: mergeGeometries(clear) });
    }
    // 寸法と原点（底面中心）に揃える
    const box = new THREE.Box3();
    for (const p of parts) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
    const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    let scale = 1;
    if (!kobo) scale = (TEVY_FIT[id] || 2) / Math.max(size.x, size.y, size.z);
    const fix = new THREE.Matrix4().makeScale(scale, scale, scale).multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z));
    for (const p of parts) p.geo.applyMatrix4(fix);
    size.multiplyScalar(scale);
    // 車は前が-Zになるよう長辺をZに
    // Koboは全パーツが同じパレット画像 → 1マテリアルにまとめて描画回数を減らす
    const geo = mergeGeometries(parts.map(p => p.geo), !kobo);
    geo.computeBoundingSphere();
    let materials = parts.map(p => toLambert(p.mat, kobo));
    if (kobo) { const pal = materials.find(m => m.map && !m.transparent) || materials[0]; pal.emissive = new THREE.Color(0); materials = [pal]; }
    const info = { id, kobo, geo, materials, size, instanced: null };
    if (kobo) {
      const flat = geo;
      const palette = materials[0];
      info.colors = sampleColors(flat, palette);
      const tall = size.y > 12;
      info.chunks = splitChunks(flat, size, size.x > 14 ? 3 : 2, tall ? 4 : 2, 2);
      info.chunkMat = palette;
    }
    return info;
  }
  // 軽い手続きモデル（電柱など、元モデルが重いもの）
  addSimple(id, geo, mat) {
    geo.computeBoundingBox(); const size = geo.boundingBox.getSize(new THREE.Vector3());
    this.models.set(id, { id, kobo: false, geo, materials: [mat], size });
  }
  // 1モデル＝1インスタンスメッシュ（マテリアル数ぶんの描画）
  createBatch(scene, id, capacity, opts = {}) {
    const info = this.models.get(id);
    if (!info) return null;
    const mesh = new THREE.InstancedMesh(info.geo, info.materials.length === 1 ? info.materials[0] : info.materials, capacity);
    mesh.count = 0;
    mesh.castShadow = opts.shadow !== false; mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    if (opts.color) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3).fill(1), 3);
    scene.add(mesh);
    const batch = { info, mesh, capacity, add(matrix) { const i = mesh.count++; mesh.setMatrixAt(i, matrix); mesh.instanceMatrix.needsUpdate = true; return i; },
      set(i, matrix) { mesh.setMatrixAt(i, matrix); mesh.instanceMatrix.needsUpdate = true; },
      hide(i) { mesh.setMatrixAt(i, ZERO); mesh.instanceMatrix.needsUpdate = true; },
      tint(i, c) { if (mesh.instanceColor) { mesh.setColorAt(i, c); mesh.instanceColor.needsUpdate = true; } } };
    return batch;
  }
}
export { ZERO };
