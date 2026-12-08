// コースと街の生成：道路 → 街区 → 敷地 → 建物 の順で日本の住宅街を作る
import * as THREE from 'three';
import { KOBO, TEVY, ZERO } from './assets.js';
import { World, wireHeight, rollerAt } from './physics.js';
import { mergeColored } from './school.js';
import { gasStationGeo, trainCarGeo, tankGeo, domeGeo, shipGeo, boatGeo, propaneGeo, planeGeo, tankCarGeo, dynGeo } from './procedural.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// 道路の格子から街区を切り出す：帯ごとに横へつなぎ、同じ横幅の帯を縦へつなぐ
function blocksFromRoads(bounds, roads) {
  const [X0, X1, Z0, Z1] = bounds;
  const ux = [...new Set([X0, X1, ...roads.flatMap(r => [r.x0, r.x1])])].filter(v => v >= X0 && v <= X1).sort((a, b) => a - b);
  const uz = [...new Set([Z0, Z1, ...roads.flatMap(r => [r.z0, r.z1])])].filter(v => v >= Z0 && v <= Z1).sort((a, b) => a - b);
  const onRoad = (x, z) => roads.some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  let prev = new Map(); const out = [];
  for (let b = 0; b < uz.length - 1; b++) {
    const z0 = uz[b], z1 = uz[b + 1]; if (z1 - z0 < 0.5) continue;
    const runs = []; let start = null;
    for (let a = 0; a < ux.length - 1; a++) {
      const x0 = ux[a], x1 = ux[a + 1];
      const free = !onRoad((x0 + x1) / 2, (z0 + z1) / 2);
      if (free && start === null) start = x0;
      if (!free && start !== null) { runs.push([start, x0]); start = null; }
    }
    if (start !== null) runs.push([start, ux[ux.length - 1]]);
    const cur = new Map();
    for (const [x0, x1] of runs) {
      const key = x0 + ',' + x1, p = prev.get(key);
      if (p && p[3] === z0) { p[3] = z1; cur.set(key, p); }
      else { const blk = [x0, x1, z0, z1]; out.push(blk); cur.set(key, blk); }
    }
    prev = cur;
  }
  return out.filter(c => c[1] - c[0] > 9 && c[3] - c[2] > 9);
}

// ---------- コースデータ ----------
// 座標：x=東(右)、z=南(下)。北(-z)へ向かって登校する
// ルート（道筋）を決めると、そこに大通り・脇道の格子・街区を作り、道筋から遠い所は田んぼにする
const distToRoute = (x, z, pts) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return d; };
function routeCourse(spec) {
  const R = spec.route, CW = spec.width || 85;
  const xs = R.map(p => p[0]), zs = R.map(p => p[1]);
  const bounds = [Math.min(...xs) - CW - 40, Math.max(...xs) + CW + 40, Math.min(...zs) - CW - 40, Math.max(...zs) + CW + 40].map(v => Math.round(v));
  const hwRect = (h) => { const xs = [h.x, h.x + h.dx * h.len], zs = [h.z, h.z + h.dz * h.len], e = h.w / 2 + 2; return [Math.min(...xs) - (h.dx ? 10 : e), Math.max(...xs) + (h.dx ? 10 : e), Math.min(...zs) - (h.dz ? 10 : e), Math.max(...zs) + (h.dz ? 10 : e)]; };
  const keep = [...(spec.keepOut || []), ...(spec.parks || []), ...(spec.highways || []).map(hwRect)];
  const roads = [];
  // 大通り：ルートの各区間
  for (let i = 0; i < R.length - 1; i++) {
    const [ax, az] = R[i], [bx, bz] = R[i + 1], hw = 13;
    const ext = (k) => (k === 0 || k === R.length - 1) ? 0 : hw;
    if (ax === bx) roads.push({ x0: ax - hw, x1: ax + hw, z0: Math.min(az, bz) - (az < bz ? ext(i) : ext(i + 1)), z1: Math.max(az, bz) + (az > bz ? ext(i) : ext(i + 1)), walk: 3, main: true });
    else roads.push({ x0: Math.min(ax, bx) - (ax < bx ? ext(i) : ext(i + 1)), x1: Math.max(ax, bx) + (ax > bx ? ext(i) : ext(i + 1)), z0: az - hw, z1: az + hw, walk: 3, main: true });
  }
  // 脇道の格子（道筋の近くだけ、公園や敷地は避ける）
  const near = (x, z, pad = 0) => distToRoute(x, z, R) < CW + pad;
  const blocked = (x, z) => keep.some(k => x > k[0] - 1 && x < k[1] + 1 && z > k[2] - 1 && z < k[3] + 1) || roads.some(r => r.main && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  const addRuns = (vertical, c, lo, hi, w) => {
    let run = null;
    for (let t = lo; t <= hi + 0.01; t += 1) {
      const x = vertical ? c : t, z = vertical ? t : c;
      const ok = near(x, z, 10) && !keep.some(k => x > k[0] - w && x < k[1] + w && z > k[2] - w && z < k[3] + w);
      if (ok && run === null) run = t;
      if ((!ok || t >= hi) && run !== null) { const e = ok ? t : t - 1; if (e - run > 20) roads.push(vertical ? { x0: c - w / 2, x1: c + w / 2, z0: run, z1: e } : { x0: run, x1: e, z0: c - w / 2, z1: c + w / 2 }); run = null; }
    }
  };
  const gx = spec.gridX || 58, gz = spec.gridZ || 62;
  for (let x = Math.ceil(bounds[0] / gx) * gx + (spec.gridOffX || 29); x < bounds[1]; x += gx) if (!roads.some(r => r.main && Math.abs((r.x0 + r.x1) / 2 - x) < 30 && r.z1 - r.z0 > r.x1 - r.x0)) addRuns(true, x, bounds[2], bounds[3], 7);
  for (let z = Math.ceil(bounds[2] / gz) * gz + (spec.gridOffZ || 31); z < bounds[3]; z += gz) if (!roads.some(r => r.main && Math.abs((r.z0 + r.z1) / 2 - z) < 30 && r.x1 - r.x0 > r.z1 - r.z0)) addRuns(false, z, bounds[0], bounds[1], 7);
  for (const r of spec.extraRoads || []) roads.push(r);
  // 自宅の前の道（自宅は南向き）
  const H = spec.home;
  roads.push({ x0: H.x - 34, x1: H.x + 34, z0: H.z + 8, z1: H.z + 15 });
  const blocks = blocksFromRoads(bounds, roads).filter(b => near((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, 40));
  const traffic = [];
  for (let i = 0; i < R.length - 1; i++) {
    const [ax, az] = R[i], [bx, bz] = R[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 90));
    const nx = -(bz - az) / L, nz = (bx - ax) / L;
    traffic.push({ x0: ax + nx * 4.5, z0: az + nz * 4.5, x1: bx + nx * 4.5, z1: bz + nz * 4.5, n, v: 10 }, { x0: bx - nx * 4.5, z0: bz - nz * 4.5, x1: ax - nx * 4.5, z1: az - nz * 4.5, n, v: 9 });
  }
  // 曲がり角ごとにガソリンスタンド（曲がる向きに合わせて少しずらす）
  let gas = spec.gas;
  if (!gas) {
    gas = [];
    for (let i = 1; i < R.length - 1; i++) {
      const d1 = [Math.sign(R[i][0] - R[i - 1][0]), Math.sign(R[i][1] - R[i - 1][1])], d2 = [Math.sign(R[i + 1][0] - R[i][0]), Math.sign(R[i + 1][1] - R[i][1])];
      const k2 = d1[0] === 0 ? 19 : 14;
      gas.push({ x: R[i][0] + d1[0] * 16 - d2[0] * k2, z: R[i][1] + d1[1] * 16 - d2[1] * k2 });
    }
  }
  return { ...spec, gas, bounds, playBounds: bounds, roads, blocks, traffic: spec.traffic || traffic, corridor: { pts: R, w: CW }, keepOut: [...(spec.keepOut || [])] };
}

const START = (x, z) => ({ start: { x, z, a: 0 }, keepOut: [[x - 12, x + 12, z - 10, z + 10]] });
// 道を自由に引くコース：roads＝折れ線（軸に沿った区間）、towns＝家を建てる範囲、grids＝範囲内の脇道
function freeCourse(spec) {
  const roads = [];
  for (const rd of spec.roads || []) {
    const P = rd.pts, hw = rd.w || 13, walk = rd.walk ?? (hw >= 10 ? 3 : 0), main = hw >= 8;
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1];
      if (ax === bx) roads.push({ x0: ax - hw, x1: ax + hw, z0: Math.min(az, bz) - hw, z1: Math.max(az, bz) + hw, walk, main, w: hw });
      else roads.push({ x0: Math.min(ax, bx) - hw, x1: Math.max(ax, bx) + hw, z0: az - hw, z1: az + hw, walk, main, w: hw });
    }
  }
  const keep = [...(spec.keepOut || []), ...(spec.parks || [])];
  const hitsKeep = (x0, x1, z0, z1) => keep.some(k => x0 < k[1] && x1 > k[0] && z0 < k[3] && z1 > k[2]);
  for (const g of spec.grids || []) {
    const [X0, X1, Z0, Z1] = g.rect, gx = g.gx || 56, gz = g.gz || 60;
    for (let x = X0 + gx / 2; x < X1; x += gx) if (!roads.some(r => r.main && Math.abs((r.x0 + r.x1) / 2 - x) < 24 && r.z1 - r.z0 > r.x1 - r.x0 && r.z0 < Z1 && r.z1 > Z0)) { if (!hitsKeep(x - 3.5, x + 3.5, Z0, Z1)) roads.push({ x0: x - 3.5, x1: x + 3.5, z0: Z0, z1: Z1 }); }
    for (let z = Z0 + gz / 2; z < Z1; z += gz) if (!roads.some(r => r.main && Math.abs((r.z0 + r.z1) / 2 - z) < 24 && r.x1 - r.x0 > r.z1 - r.z0 && r.x0 < X1 && r.x1 > X0)) { if (!hitsKeep(X0, X1, z - 3.5, z + 3.5)) roads.push({ x0: X0, x1: X1, z0: z - 3.5, z1: z + 3.5 }); }
  }
  for (const r of spec.extraRoads || []) roads.push(r);
  let gas = [...(spec.gas || [])];
  if (spec.autoGas) { // 大通りの交差点の角にガソリンスタンドを置く（スタートと家の近くは避ける）
    const rg = mulberry((spec.seed || 1) * 13 + 5), mains = roads.filter(r => r.main);
    const V = mains.filter(r => r.z1 - r.z0 > r.x1 - r.x0), Hr = mains.filter(r => r.x1 - r.x0 >= r.z1 - r.z0), cands = [];
    for (const v of V) for (const h of Hr) { const cx = (v.x0 + v.x1) / 2, cz = (h.z0 + h.z1) / 2; if (cx > h.x0 && cx < h.x1 && cz > v.z0 && cz < v.z1) cands.push({ cx, cz, hv: (v.x1 - v.x0) / 2, hh: (h.z1 - h.z0) / 2, k: rg() }); }
    cands.sort((a, b) => a.k - b.k);
    const S0 = spec.start, Hm = spec.home;
    for (const c of cands) {
      if (gas.length >= (spec.gas || []).length + spec.autoGas) break;
      if (Math.hypot(c.cx - S0.x, c.cz - S0.z) < 70 || Math.hypot(c.cx - Hm.x, c.cz - Hm.z) < 70) continue;
      if (gas.some(g => Math.hypot(g.x - c.cx, g.z - c.cz) < 110)) continue;
      const sx = rg() < 0.5 ? -1 : 1, sz = rg() < 0.5 ? -1 : 1, gx = c.cx + sx * (c.hv + 10), gz = c.cz + sz * (c.hh + 9);
      if (roads.some(r => gx + 8 > r.x0 && gx - 8 < r.x1 && gz + 8 > r.z0 && gz - 8 < r.z1)) continue;
      if ((spec.keepOut || []).some(k => gx + 9 > k[0] && gx - 9 < k[1] && gz + 9 > k[2] && gz - 9 < k[3])) continue;
      gas.push({ x: gx, z: gz });
    }
  }
  const H = spec.home;
  if (!spec.noHomeRoad) roads.push({ x0: H.x - 34, x1: H.x + 34, z0: H.z + 8, z1: H.z + 15 });
  const bounds = spec.bounds;
  const inTown = (x, z) => (spec.towns || []).some(t => x > t[0] && x < t[1] && z > t[2] && z < t[3]);
  const blocks = blocksFromRoads(bounds, roads).filter(b => (spec.towns || []).some(t => b[0] < t[1] && b[1] > t[0] && b[2] < t[3] && b[3] > t[2]));
  const traffic = [];
  if (spec.traffic !== false) for (const rd of spec.roads || []) if ((rd.w || 13) >= 6 && !rd.noCars) {
    const P = rd.pts;
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / (rd.carGap || 110)));
      const nx = -(bz - az) / L, nz = (bx - ax) / L, off = Math.min(4.5, (rd.w || 13) * 0.35);
      traffic.push({ x0: ax + nx * off, z0: az + nz * off, x1: bx + nx * off, z1: bz + nz * off, n, v: rd.carV || 10 }, { x0: bx - nx * off, z0: bz - nz * off, x1: ax - nx * off, z1: az - nz * off, n, v: (rd.carV || 10) * 0.9 });
    }
  }
  return { _spec: spec, towers: [], ...spec, gas, bounds, playBounds: spec.playBounds || bounds, roads, blocks, traffic: spec.trafficLanes || traffic, corridor: null, inTown, keepOut: [...(spec.keepOut || [])] };
}
export const COURSES = [
  routeCourse({
    id: 1, theme: 'town', waterworks: 0, name: 'はじまりの住宅街', cranes: [{ x: -35, z: -365, ph: 0.0 }, { x: 250, z: -155, ph: 2.1, w: -0.7 }], sub: '家と家のすき間を抜けろ。団地の壁で跳ね返れ', par: 3, seed: 7, width: 80,
    route: [[0, 68], [0, -250], [170, -250], [170, -440]],
    ...START(0, 80),
    highways: [{ x: -42, z: 50, dx: 0, dz: -1, len: 265, w: 16, h: 9, ramp: 45 }],
    gas: [{ x: -19, z: -266 }, { x: 186, z: -237 }],
    ramps: [{ x: 4, z: -190, dx: 0.6, dz: -0.8, len: 14, w: 20, h: 6 }],
    home: { x: 170, z: -453.5, face: 'S' },
    towers: [
      { m: 'danchi', x: -14, z: -304, face: 'S' }, { m: 'danchi', x: 14, z: -304, face: 'S' },
      { m: 'mansion', x: 205, z: -300, face: 'W' },
      { m: 'tenant', x: 14.5, z: -60, face: 'W' }, { m: 'pencil', x: -27.5, z: -150, face: 'E' },
      { m: 'mansion', x: 60, z: -232, face: 'S' }, { m: 'office', x: 120, z: -232, face: 'S' },
      { m: 'office', x: 202, z: -400, face: 'W' }, { m: 'mansion', x: 135, z: -340, face: 'E' },
    ],
  }),
];

// ---------- ステージ2〜10（v0.13：どのステージにも「一気に伸びる」仕掛けを、近道にも寄り道にも） ----------
const T = (m, x, z, face) => ({ m, x, z, face });
const O = (m, x, z, face = 'S', extra = {}) => ({ m, x, z, face, ...extra });
const PROP = (pts) => pts.map(([x, z]) => ({ x, z, type: 'propane' }));
const line = (x0, z0, x1, z1, n) => Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * i / (n - 1), z0 + (z1 - z0) * i / (n - 1)]);

COURSES.push(
  // 2：田んぼ道。まん中は近いが田んぼ・用水路・ため池。外回りの農道は土手のジャンプとガソスタ・ライスセンターのタンクで一気に伸びる
  freeCourse({
    id: 2, name: '田んぼ道', cranes: [{ x: -35, z: -295, ph: 0.7, w: -0.7 }, { x: -140, z: -115, ph: 2.8 }], sub: '近道はぬかるむ田んぼ。外回りの土手で飛べ', seed: 11, theme: 'town', ground: 'paddy', fieldAll: true, paddyF: 26,
    bounds: [-270, 270, -640, 130], ...START(0, 22), home: { x: 140, z: -585, face: 'S' },
    roads: [
      { pts: [[-210, 60], [210, 60]], w: 8 }, { pts: [[-210, 60], [-210, -600]], w: 8 }, { pts: [[210, 60], [210, -600]], w: 8 }, { pts: [[-210, -600], [210, -600]], w: 8 },
      { pts: [[0, 110], [0, -230]], w: 5 }, { pts: [[-210, -80], [210, -80]], w: 5 }, { pts: [[-95, 60], [-95, -470]], w: 5 }, { pts: [[105, 60], [105, -330]], w: 5 },
      { pts: [[-210, -230], [105, -230]], w: 5 }, { pts: [[-95, -330], [210, -330]], w: 5 }, { pts: [[-210, -470], [60, -470]], w: 5 }, { pts: [[60, -470], [60, -574], [210, -574]], w: 5 },
    ].map(r => ({ ...r, walk: 0, carGap: 220, carV: 7 })),
    rivers: [{ pts: [[-280, -150], [280, -150]], w: 3.5 }, { pts: [[155, 140], [155, -650]], w: 3.5 }, { pts: [[-280, -400], [-150, -400], [-150, -540], [40, -540]], w: 3 }],
    lakes: [{ x: -10, z: -398, rx: 50, rz: 36 }],
    ramps: [
      { x: -210, z: -126, dx: 0, dz: -1, len: 12, w: 16, h: 5 }, { x: -210, z: -376, dx: 0, dz: -1, len: 12, w: 16, h: 5 }, { x: 210, z: -250, dx: 0, dz: -1, len: 12, w: 16, h: 5.5 },
      { x: 130, z: 60, dx: 1, dz: 0, len: 12, w: 16, h: 4.5 }, { x: 0, z: -124, dx: 0, dz: -1, len: 10, w: 10, h: 3.5 }, { x: -95, z: -372, dx: 0, dz: -1, len: 10, w: 10, h: 3.5 },
      { x: 52, z: -388, dx: 0.55, dz: -0.83, len: 10, w: 12, h: 4 },
      // ため池の向こう岸：池を水切りで渡りきれば、家の方へ大ジャンプ（一見ハズレの近道）
      { x: 25, z: -442, dx: 0.6, dz: -0.8, len: 12, w: 16, h: 6.5 },
      // 中ほどの土手：家の方角へ大きく跳ぶ（ここに乗せる2打目が鍵）
      { x: 50, z: -292, dx: 0.28, dz: -0.96, len: 14, w: 18, h: 7.5 },
      // 外回りの農道の角：家の方へ向けた土手
      { x: 210, z: -470, dx: -0.52, dz: -0.85, len: 12, w: 16, h: 4 },
    ],
    gas: [{ x: -230, z: 42 }, { x: 228, z: 80 }, { x: -228, z: -582 }, { x: 228, z: -348 }, { x: 120, z: -255 }, { x: -110, z: -205 }, { x: 88, z: -455 }],
    tanks: [{ x: -236, z: -270 }, { x: -236, z: -290 }, { x: -236, z: -310 }, { x: 236, z: -150 }, { x: 236, z: -170 }],
    domes: [{ x: 240, z: -440 }],
    towns: [[-60, 60, 70, 125], [70, 150, -125, -35], [-140, -50, -282, -185], [-255, -165, -392, -280], [165, 255, -382, -282], [-60, 40, -528, -478], [105, 255, -630, -560]],
    scatter: [{ type: 'tree', x: 110, z: -80, r0: 20, r1: 50, n: 16 }, { type: 'tree', x: -95, z: -235, r0: 15, r1: 50, n: 14 }, { type: 'tree', x: 210, z: -330, r0: 15, r1: 45, n: 12 }],
  }),
  // 3：山越え。段と岩で引っかけながら登る／回り道。頂上の茶屋のプロパンと北側の飛び出し台で一気に下れる
  freeCourse({
    id: 3, name: '山のある町', cranes: [{ x: -135, z: -510, ph: 1.4 }, { x: 195, z: -135, ph: 3.5, w: -0.7 }], sub: '段々を駆け上がり、頂上から一気に飛び降りろ', seed: 23, theme: 'mountain', ground: 'grass', snowLine: 80, camPitch: 0.78,
    bounds: [-340, 340, -720, 130], ...START(30, -62), home: { x: 20, z: -660, face: 'S' }, autoGas: 3,
    mountains: [{ x: 0, z: -300, sx: 1.12, sz: 0.85, wob: 0.09, ph: 1.3, prof: [[0, 88], [32, 88], [58, 62], [92, 62], [122, 34], [160, 34], [205, 7], [228, 0]] }],
    roads: [
      { pts: [[0, 110], [0, -40], [-312, -40], [-312, -575], [20, -575]], w: 10 },
      { pts: [[0, -40], [0, -575]], w: 3, walk: 0, noCars: true },
      { pts: [[200, -40], [200, 110]], w: 9 }, { pts: [[-150, -575], [-150, -700]], w: 9 }, { pts: [[200, -40], [312, -40], [312, -575], [20, -575]], w: 9 },
    ],
    towns: [[-160, 160, -25, 125], [-340, -280, -575, -40], [-220, 230, -715, -540], [160, 340, -60, 125], [280, 340, -575, -40]],
    grids: [{ rect: [-160, 160, -25, 70], gx: 56, gz: 50 }, { rect: [-220, 230, -715, -560], gx: 60, gz: 56 }],
    lakes: [{ x: 262, z: -330, rx: 30, rz: 110 }],
    ramps: [{ x: 0, z: -336, dx: 0, dz: -1, len: 10, w: 20, h: 5 }, { x: -312, z: -300, dx: 0, dz: -1, len: 12, w: 18, h: 5.5 }, { x: 312, z: -200, dx: 0, dz: -1, len: 12, w: 16, h: 5.5 }],
    gas: PROP([[14, -302]]),
    domes: [{ x: -90, z: -560 }],
    tanks: [{ x: -290, z: -460 }, { x: -290, z: -480 }],
    objs: [O('pf_shrine', 0, -312, 'S'), O('pf_torii', 0, -288, 'S')],
    scatter: [
      { type: 'rock', x: 0, z: -300, sx: 1.12, sz: 0.85, r0: 96, r1: 120, n: 16 }, { type: 'rock', x: 0, z: -300, sx: 1.12, sz: 0.85, r0: 164, r1: 202, n: 20 },
      { type: 'rock', x: 0, z: -300, sx: 1.12, sz: 0.85, r0: 36, r1: 56, n: 6 },
      { type: 'tree', x: 0, z: -300, sx: 1.12, sz: 0.85, r0: 160, r1: 232, n: 200 }, { type: 'tree', x: 0, z: -300, sx: 1.12, sz: 0.85, r0: 94, r1: 124, n: 80 },
    ],
  }),
  // 4：空港。よく滑る滑走路を一気に走る。駐機中の飛行機・燃料タンク・ガスドームは大爆発
  freeCourse({
    id: 4, name: '空港', cranes: [{ x: -165, z: -225, ph: 2.1, w: -0.7 }, { x: 150, z: -60, ph: 4.2 }], sub: '滑走路はどこまでも滑る。飛行機に当てれば大爆発', seed: 31, theme: 'town', ground: 'grass', fieldAll: true, paddyF: 9,
    bounds: [-220, 290, -720, 130], start: { x: 205, z: 22, a: 0 }, keepOut: [[190, 222, 8, 36]], home: { x: 70, z: -660, face: 'S' }, autoGas: 2,
    // 空港の中を走るバス（誘導路・ターミナル前を行ったり来たり）
    buses: [{ x0: 60, z0: 40, x1: 60, z1: -500, v: 11 }, { x0: 60, z0: 40, x1: 60, z1: -500, v: 11, ph: 560 }, { x0: 175, z0: -80, x1: 175, z1: -440, v: 9, ph: 120, color: 0xf2c94c, stripe: 0xc0392b }],
    // 道の白い矢印（滑走路と誘導路は家の方＝南向き）
    arrows: [{ x: -40, z: 90, dx: 0, dz: -1, len: 640, step: 40 }, { x: 60, z: 50, dx: 0, dz: -1, len: 560, step: 40 }],
    roads: [
      { pts: [[-40, 100], [-40, -560]], w: 22, walk: 0, noCars: true }, { pts: [[60, 60], [60, -520]], w: 8, walk: 0, noCars: true },
      { pts: [[-40, -100], [60, -100]], w: 7, walk: 0, noCars: true }, { pts: [[-40, -400], [60, -400]], w: 7, walk: 0, noCars: true },
      { pts: [[260, 110], [260, -720]], w: 9 }, { pts: [[-220, -605], [290, -605]], w: 9 }, { pts: [[60, 60], [260, 60]], w: 8 },
    ],
    slick: [[-62, -18, -560, 100]], slickF: -1.2,
    carLots: [{ rect: [80, 245, 72, 122] }, { rect: [-210, -120, -385, -320] }, { rect: [90, 165, -582, -532] }, { rect: [128, 160, -195, -160], empty: 0.5 }, { rect: [128, 160, -345, -310], empty: 0.5 }, { rect: [-10, 30, -200, -130], empty: 0.6 }],
    gas: [...[[110, -140], [110, -215], [110, -290], [110, -365]].map(([x, z]) => ({ x, z, type: 'plane', rot: Math.PI / 2 })), { x: -40, z: -310, type: 'plane', rot: -Math.PI / 2 }, { x: 60, z: -470, type: 'plane', rot: Math.PI / 2 },
      ...PROP([[-120, -40], [-120, -60], [-120, -80]])],
    tanks: [{ x: 190, z: -470 }, { x: 212, z: -470 }, { x: 190, z: -492 }, { x: 212, z: -492 }, { x: 234, z: -480 }],
    domes: [{ x: 196, z: -548 }],
    ramps: [{ x: -40, z: -566, dx: 0, dz: -1, len: 14, w: 22, h: 6, road: true }, { x: -150, z: -420, dx: 0.5, dz: -0.87, len: 14, w: 18, h: 6, road: true }],
    objs: [O('pf_hangar', -150, -170, 'E'), O('pf_hangar', -150, -270, 'E'), O('pf_terminal', 210, -260, 'W'), O('pf_hangar', -150, -500, 'E')],
    towns: [[-220, 290, -720, -590]],
    grids: [{ rect: [-220, 290, -720, -615], gx: 60, gz: 52 }],
    scatter: [{ type: 'tree', x: -190, z: -300, r0: 10, r1: 40, n: 16 }],
  }),
  // 5：島々。島から島へジャンプ台で渡り、船に低く突っ込めば大爆発。長い橋は跳ね橋が上がっていて飛び越える
  freeCourse({
    id: 5, name: '離れ小島', cranes: [{ x: -30, z: -420, ph: 2.8 }, { x: 180, z: -75, ph: 4.9, w: -0.7 }], sub: '島から島へ水切りで渡れ。船に突っ込めば向こう岸', seed: 37, theme: 'sea', ground: 'grass',
    bounds: [-250, 300, -660, 130], ...START(0, -32), home: { x: 120, z: -528, face: 'S' }, autoGas: 2,
    lakes: [{ x: 0, z: -430, rx: 540, rz: 340 }],
    islands: [{ x: -150, z: -210, r: 45 }, { x: 90, z: -232, r: 36 }, { x: -30, z: -400, r: 46 }, { x: 125, z: -525, r: 72 }],
    roads: [
      { pts: [[-250, -58], [300, -58]], w: 10 }, { pts: [[0, 110], [0, -20]], w: 9 }, { pts: [[-160, 110], [-160, -58]], w: 9 }, { pts: [[200, 110], [200, -58]], w: 9 },
      { pts: [[262, -58], [262, -290]], w: 6, carGap: 160 }, { pts: [[262, -326], [262, -520], [196, -520]], w: 6, carGap: 160 },
      { pts: [[-70, -58], [-70, -170]], w: 4, walk: 0, noCars: true },
      { pts: [[-180, -210], [-120, -210]], w: 4, walk: 0, noCars: true }, { pts: [[-55, -400], [0, -400]], w: 4, walk: 0, noCars: true },
      { pts: [[70, -495], [180, -495]], w: 5 }, { pts: [[70, -495], [70, -560]], w: 5 }, { pts: [[180, -495], [180, -560]], w: 5 },
    ],
    towns: [[-250, 300, -75, 125], [60, 195, -585, -455]],
    grids: [{ rect: [-250, 300, -40, 125], gx: 64, gz: 56 }],
    ramps: [
      { x: 0, z: -72, dx: 0, dz: -1, len: 12, w: 20, h: 4.5 }, { x: -150, z: -88, dx: 0, dz: -1, len: 12, w: 18, h: 4.5 }, { x: 150, z: -88, dx: 0, dz: -1, len: 12, w: 18, h: 4.5 },
      { x: -70, z: -158, dx: 0, dz: -1, len: 10, w: 9, h: 4 }, { x: 262, z: -276, dx: 0, dz: -1, len: 12, w: 12, h: 5 },
      { x: -128, z: -238, dx: 0.6, dz: -0.8, len: 11, w: 14, h: 5 }, { x: 90, z: -250, dx: 0.2, dz: -0.98, len: 10, w: 14, h: 5 }, { x: -10, z: -425, dx: 0.6, dz: -0.8, len: 11, w: 14, h: 5 },
    ],
    // 1便目：左の桟橋（ジャンプ台つきの小道 x=-70）を突き抜けないよう、桟橋より右側だけを往復
    ships: [{ x0: -30, x1: 230, z: -130, v: 10, len: 46, w: 13, deck: 3 }, { x0: -220, x1: 230, z: -318, v: 13, len: 40, w: 12, deck: 3, phase: 0.5 }, { x0: -200, x1: 40, z: -470, v: 8, len: 56, w: 15, deck: 3.5, phase: 0.2 }],
    gas: [{ x: -165, z: -195 }, ...PROP([[-48, -385], [-30, -385], [-12, -385]])],
    // 小さな船：島のまわりと本土の岸に停泊、いくつかは島のまわりを周回。当たると小さめの爆発
    boats: { moorIslands: 2, coast: [[-235, 290, -86]], coastSkip: [[-50, 50]], circles: [{ x: 90, z: -232, r: 58, v: 9, n: 2 }, { x: -30, z: -400, r: 56, v: 8, n: 2, dir: -1, ph: 0.25 }, { x: -150, z: -210, r: 62, v: 10, n: 1, ph: 0.6 }] },
    objs: [O('pf_rock_b', -200, -330), O('pf_rock', 180, -170), O('pf_rock_b', -100, -470), O('pf_chimney', 100, -218, 'S', { label: '灯台' })],
    scatter: [{ type: 'tree', x: 125, z: -525, r0: 45, r1: 70, n: 24 }, { type: 'tree', x: -150, z: -210, r0: 20, r1: 42, n: 12 }, { type: 'tree', x: -30, z: -400, r0: 25, r1: 44, n: 12 }],
  }),
  // 6：工場地帯。タンクの列・ガスドーム・タンク車の貨物列車。誘爆の爆風に乗って飛ぶ（家とスタートが西寄りなので東側は作らない）
  freeCourse({
    id: 6, name: '工場地帯', cranes: [{ x: -5, z: -355, ph: 3.5, w: -0.7 }, { x: 70, z: -40, ph: 5.6 }], sub: 'タンクの誘爆に乗れ。爆風がいちばんの追い風', seed: 41, theme: 'factory', ground: 'concrete',
    lotSet: ['pf_shed', 'pf_shed_b', 'pf_warehouse', 'pf_shed'],
    bounds: [-300, 120, -670, 130], ...START(-70, -100), home: { x: -150, z: -615, face: 'S' }, autoGas: 2, edgeBoosts: 2,
    roads: [
      { pts: [[0, 110], [0, -560]], w: 10 }, { pts: [[-285, -60], [120, -60]], w: 10 }, { pts: [[-285, -250], [120, -250]], w: 10 },
      { pts: [[-285, -440], [120, -440]], w: 10 }, { pts: [[-180, -60], [-180, -600]], w: 10 },
    ].map(r => ({ ...r, carGap: 160, carV: 8 })),
    towns: [[-300, 120, -670, 130]],
    trains: [{ z: -345, dir: -1, v: 18, cars: 7, phase: 0.3, tank: true }, { axis: 'z', x: 80, dir: -1, v: 22, cars: 6, phase: 0.6, tank: true }],
    tanks: [
      ...line(-32, -150, -112, -150, 5).map(([x, z]) => ({ x, z })), { x: -120, z: -522 }, { x: -98, z: -505 },
      ...line(-162, -290, -162, -410, 7).map(([x, z]) => ({ x, z })), ...line(40, -480, 40, -540, 4).map(([x, z]) => ({ x, z })),
    ],
    domes: [{ x: -138, z: -168 }, { x: 0, z: -400 }, { x: -58, z: -528 }, { x: 55, z: -150 }],
    conveyors: [{ x0: -170, x1: 110, z0: -447, z1: -433, dx: -1, dz: 0, v: 90 }, { x0: -188, x1: -172, z0: -430, z1: -70, dx: 0, dz: -1, v: 90 }],
    ramps: [{ x: -60, z: -250, dx: -0.7, dz: -0.7, len: 12, w: 16, h: 5.5, road: true }, { x: 0, z: -330, dx: -0.5, dz: -0.87, len: 12, w: 16, h: 5.5, road: true }],
    towers: [T('pf_chimney', 20, -120, 'S'), T('pf_chimney', -30, -300, 'S'), T('pf_chimney', -230, -480, 'S')],
  }),
  // 7：凍った湖。ほぼ止まらない氷。氷の盛り上がりで穴を飛び越え、岸の燃料タンクで加速
  freeCourse({
    id: 7, noAutoRamp: true, name: '氷の湖', cranes: [{ x: 185, z: -330, ph: 4.2 }, { x: -185, z: -470, ph: 0.02, w: -0.7 }], sub: '岩とガスタンクで跳ね返れ。氷の山ならどこからでも飛べる', seed: 43, theme: 'snow', ground: 'grass',
    bounds: [-245, 245, -660, 300], ...START(0, -36), home: { x: 30, z: -605, face: 'S' }, edgeBoosts: 0,
    // 縦に長い凍った湖。パチンコ台のように、岩（くぎ）と両岸のガス施設で跳ね返りながら下っていく
    lakes: [{ x: 0, z: -310, rx: 118, rz: 252, frozen: true, holes: [{ x: 55, z: -150, r: 8 }, { x: -60, z: -310, r: 8 }, { x: 60, z: -480, r: 8 }] }],
    roads: [{ pts: [[0, 110], [0, 6]], w: 8 }, { pts: [[-245, 6], [245, 6]], w: 9 }, { pts: [[-245, -565], [245, -565]], w: 9 }, { pts: [[-160, 110], [-160, 6]], w: 9 }, { pts: [[160, 110], [160, 6]], w: 9 }, { pts: [[-150, -565], [-150, -660]], w: 9 }],
    towns: [[-245, 245, 0, 300], [-245, 245, -660, -575]],
    grids: [{ rect: [-245, 245, 14, 175], gx: 60, gz: 50 }, { rect: [-245, 245, -660, -575], gx: 60, gz: 50 }],
    icy: [[-245, 245, -570, -560]],
    // 氷の山（三角錐のジャンプ台）：どの向きから乗っても、てっぺんから飛び出す
    pyramids: [{ x: -55, z: -140, r: 13, h: 6.5 }, { x: 45, z: -205, r: 13, h: 6.5 }, { x: -25, z: -262, r: 14, h: 7 }, { x: 70, z: -320, r: 13, h: 6.5 },
      { x: -75, z: -372, r: 13, h: 6.5 }, { x: 20, z: -420, r: 14, h: 7 }, { x: -40, z: -485, r: 13, h: 6.5 }, { x: 12, z: -538, r: 12, h: 6 }],
    // 両岸のガス施設：ガスの円柱が並び、当たる角度で湖の内側へはじき返す
    tanks: [{ x: -100, z: -18 }, { x: 100, z: -18 },
      // 岸ぎりぎりに並べる（湖の形に沿った壁になる）
      { x: -79, z: -100 }, { x: 85, z: -100 }, { x: -113, z: -155 }, { x: 107, z: -155 }, { x: -122, z: -210 }, { x: 128, z: -210 }, { x: -136, z: -265 }, { x: 130, z: -265 }, { x: -132, z: -320 }, { x: 138, z: -320 }, { x: -134, z: -375 }, { x: 128, z: -375 }, { x: -118, z: -430 }, { x: 124, z: -430 }, { x: -105, z: -485 }, { x: 99, z: -485 }, { x: -72, z: -530 }, { x: 78, z: -530 }],
    domes: [{ x: -190, z: -230 }, { x: 190, z: -380 }],
    objs: [
      // 北のはずれのマンション群：はじき返されて北へ飛んでも、ここで止まる
      ...[-185, -95, 0, 95, 185].map((x, k) => O(k % 2 ? 'tb_danchi_4f_01' : 'tb_mansion_5f_01', x, 225, 'S')), ...[-140, 45, 140].map((x) => O('tb_mansion_5f_01', x, 275, 'S')),
      O('pf_rock_s', -70, -120), O('pf_rock_s', 70, -120), O('pf_rock_s', -35, -175), O('pf_rock_s', 35, -175), O('pf_rock_s', -70, -230), O('pf_rock_s', 70, -230), O('pf_rock_s', -35, -285), O('pf_rock_s', 35, -285), O('pf_rock_s', -70, -340), O('pf_rock_s', 0, -340), O('pf_rock_s', 70, -340), O('pf_rock_s', -35, -395), O('pf_rock_s', 35, -395), O('pf_rock_s', -70, -450), O('pf_rock_s', 70, -450), O('pf_rock_s', -35, -505), O('pf_rock_s', 35, -505),
      O('pf_rock', 4, -232), O('pf_rock', -4, -452),   // まん中のくぎ（まっすぐ打つと当たる）
      // 氷像（湖のあちこち。軽く当てても砕ける）
      O('pf_icesculpt', -90, -205), O('pf_icesculpt', 90, -260), O('pf_icesculpt', 0, -300), O('pf_icesculpt', -95, -430), O('pf_icesculpt', 95, -400), O('pf_icesculpt', 0, -530), O('pf_icesculpt', -20, -150), O('pf_icesculpt', 30, -370),
    ],
    scatter: [{ type: 'kamakura', x: 0, z: -310, sx: 0.4, sz: 0.85, r0: 60, r1: 220, n: 10 },
      { type: 'snowman', x: 0, z: 40, r0: 30, r1: 200, n: 10 }, { type: 'snowman', x: 0, z: -610, r0: 30, r1: 200, n: 8 }, { type: 'tree', x: 0, z: -310, sx: 1.55, sz: 1.08, r0: 220, r1: 245, n: 30 }],
  }),
  // 8：線路だらけ。縦横に電車が走る。電車に当たると車両ごと吹っ飛び、電車の向きの力で学校も飛ぶ。北行きの電車に乗れ
  freeCourse({
    id: 8, name: '線路の街', cranes: [{ x: 130, z: -245, ph: 4.9, w: -0.7 }, { x: -170, z: -260, ph: 0.72 }], sub: '走る電車にぶつかれば、その向きへ吹っ飛ぶ', seed: 47, theme: 'city', ground: 'grass',
    bounds: [-300, 300, -620, 130], start: { x: -220, z: 64, a: 0 }, keepOut: [[-232, -208, 54, 74], [126, 222, -48, 8]], home: { x: 200, z: -508, face: 'S' }, autoGas: 3,
    trains: [
      { z: -110, dir: 1, v: 30, cars: 6, phase: 0.1 }, { z: -260, dir: -1, v: 26, cars: 5, phase: 0.45 }, { z: -410, dir: 1, v: 20, cars: 8, phase: 0.7, tank: true },
      { axis: 'z', x: 120, dir: -1, v: 36, cars: 5, phase: 0.25 }, { axis: 'z', x: -150, dir: 1, v: 28, cars: 5, phase: 0.6 },
    ],
    roads: [
      { pts: [[-300, 40], [300, 40]], w: 10 }, { pts: [[-300, -185], [300, -185]], w: 10 }, { pts: [[-300, -335], [300, -335]], w: 10 }, { pts: [[-300, -490], [300, -490]], w: 10 },
      { pts: [[-220, 110], [-220, -600]], w: 9 }, { pts: [[20, 110], [20, -600]], w: 9 }, { pts: [[230, 110], [230, -600]], w: 9 },
    ],
    ramps: [{ x: -220, z: -84, dx: 0, dz: -1, len: 12, w: 16, h: 5 }, { x: 20, z: -234, dx: 0, dz: -1, len: 12, w: 16, h: 5 }, { x: 230, z: -384, dx: 0, dz: -1, len: 12, w: 16, h: 5 }, { x: 70, z: -185, dx: 1, dz: 0, len: 12, w: 16, h: 5 }, { x: -220, z: -290, dx: 0, dz: -1, len: 12, w: 14, h: 5 }],
    objs: [O('pf_station', -60, -150, 'S'), O('pf_station', 175, -300, 'S')],
    // ゴルフ練習場（南東の区画）：ネットは弱く当たると跳ね返り、強く当たると破れる
    golf: [{ x0: 132, x1: 216, z0: -42, z1: 2, H: 34, tear: 30 }],
    towns: [[-300, 300, -620, 125]],
    grids: [{ rect: [-300, 300, -620, 125], gx: 64, gz: 60 }],
  }),
  // 9：工事現場（ニュータウン造成地）。土の山はそのままジャンプ台、大きな穴は落ちると抜けにくい。建設中のマンションはもろく、発破の列は誘爆で一気に押し出す
  freeCourse({
    id: 9, name: '工事現場', edgeSkip: [2],
    // 上側（家の向こうのマップの端）は場外になりやすいので、高圧線を端から端まで多めに張る。場外の線は少し奥へ
    pylons: [{ pts: [[-285, -681], [-235, -681], [-175, -681], [-120, -681], [-60, -681], [0, -681], [60, -681], [110, -681], [165, -681]], H: 34, sag: 13, gain: 1.15, min: 30, k: 60, edge: true }], playBounds: [-300, 190, -715, 130], cranes: [{ x: -185, z: -120, ph: 5.6 }, { x: 145, z: -135, ph: 1.42, w: -0.7 }], sub: '穴に落ちたら地盤沈下。土の山と発破を使いこなせ', seed: 53, theme: 'town', ground: 'dirt',
    bounds: [-300, 190, -690, 130], ...START(0, 58), home: { x: -60, z: -628, face: 'S' }, autoGas: 2,
    roads: [{ pts: [[-300, 40], [190, 40]], w: 9 }, { pts: [[0, 110], [0, 40]], w: 9 }, { pts: [[-300, -560], [190, -560]], w: 9 }, { pts: [[-200, -560], [-200, -690]], w: 9 }, { pts: [[130, -560], [130, -690]], w: 9 },
      { pts: [[0, 40], [0, -90]], w: 7, walk: 0, noCars: true }],
    towns: [[-300, 190, 30, 130], [-300, 190, -690, -550]],
    grids: [{ rect: [-300, 190, 50, 125], gx: 60, gz: 50 }, { rect: [-300, 190, -690, -572], gx: 60, gz: 52 }],
    hills: [{ x: -80, z: -110, h: 7, s: 11 }, { x: 70, z: -170, h: 9, s: 13 }, { x: -20, z: -255, h: 8, s: 11 }, { x: 150, z: -330, h: 10, s: 15 }, { x: -140, z: -360, h: 9, s: 13 },
      { x: 40, z: -455, h: 8, s: 12 }, { x: -210, z: -200, h: 13, s: 18 }, { x: 140, z: -120, h: 7, s: 12 }, { x: -230, z: -470, h: 9, s: 14 }, { x: 25, z: -345, h: -16, s: 24 },
      { x: -110, z: -85, h: 5, s: 7 }, { x: 105, z: -100, h: 6, s: 8 }, { x: 30, z: -10, h: 3.5, s: 6 }, { x: -230, z: -100, h: 6, s: 9 }, { x: 10, z: -190, h: 5, s: 7 },
      { x: -170, z: -170, h: 7, s: 9 }, { x: 60, z: -300, h: 6, s: 8 }, { x: -60, z: -340, h: 5, s: 7 }, { x: 175, z: -200, h: 6, s: 9 }, { x: -265, z: -400, h: 7, s: 10 }, { x: -20, z: -440, h: 5, s: 7 }],
    muds: [[-70, -25, -205, -175], [85, 135, -505, -475], [-260, -215, -300, -270]],
    // 手前の造成地：穴（落ちたら打ち直し）、その手前の小さなジャンプ台で飛び越えれば近道。土の小山もあちこちに
    pits: [{ x: 0, z: -30, r: 8 }, { x: -62, z: -48, r: 11 }, { x: 66, z: -42, r: 10 }, { x: -150, z: -40, r: 12 }, { x: 150, z: -75, r: 9 }, { x: -45, z: -150, r: 12 },
      { x: 95, z: -260, r: 11 }, { x: -105, z: -395, r: 12 }, { x: 0, z: -520, r: 10 }, { x: -250, z: -300, r: 10 }, { x: 175, z: -400, r: 9 }],
    ramps: [{ x: 0, z: -6, dx: 0, dz: -1, len: 8, w: 12, h: 4 }, { x: -62, z: -20, dx: 0, dz: -1, len: 9, w: 13, h: 4.5 }, { x: 66, z: -14, dx: 0, dz: -1, len: 9, w: 13, h: 4.5 }, { x: -150, z: -10, dx: 0.2, dz: -0.98, len: 10, w: 14, h: 5 },
      { x: 120, z: 5, dx: 0.45, dz: -0.89, len: 9, w: 12, h: 5 }, { x: -230, z: -140, dx: 0.3, dz: -0.95, len: 10, w: 14, h: 6 }, { x: 30, z: -215, dx: -0.2, dz: -0.98, len: 9, w: 12, h: 5 },
      { x: -60, z: -250, dx: 0.35, dz: -0.94, len: 10, w: 14, h: 6 }, { x: 165, z: -440, dx: -0.5, dz: -0.87, len: 10, w: 14, h: 6 },
      { x: 0, z: -70, dx: 0, dz: -1, len: 14, w: 18, h: 7 }, { x: -150, z: -110, dx: 0.5, dz: -0.87, len: 13, w: 16, h: 7 }, { x: 150, z: -250, dx: -0.45, dz: -0.89, len: 13, w: 16, h: 7 },
      { x: -95, z: -455, dx: 0.2, dz: -0.98, len: 14, w: 18, h: 8 }, { x: 110, z: -420, dx: -0.6, dz: -0.8, len: 13, w: 16, h: 7 }, { x: -40, z: -310, dx: 0, dz: -1, len: 10, w: 14, h: 5 }],
    gas: [...line(60, -80, 60, -240, 7), ...line(-190, -260, -190, -420, 7), ...line(-20, -400, -110, -520, 6), ...line(150, -190, 150, -350, 6),
      [-30, -150], [30, -150], [110, -290], [-80, -290]].map(([x, z]) => ({ x, z, type: 'dyn' })),
    tanks: [{ x: 150, z: -500 }, { x: 150, z: -520 }],
    objs: [
      O('tb_mansion_5f_01', 110, -95, 'S', { opts: { hp: 20, label: '建設中のマンション', value: 120000 } }), O('tb_mansion_5f_01', -150, -285, 'E', { opts: { hp: 20, label: '建設中のマンション', value: 120000 } }),
      O('tb_office_building_8f_01', 110, -500, 'S', { opts: { hp: 26, label: '建設中のビル', value: 160000 } }), O('tb_mansion_5f_01', -40, -500, 'S', { opts: { hp: 20, label: '建設中のマンション', value: 120000 } }),
      O('tb_danchi_4f_01', -60, -215, 'S', { opts: { hp: 24, label: '解体中の団地', value: 80000 } }),
      O('pf_hut_b', -250, 10, 'S', { opts: { label: 'プレハブ' } }), O('pf_hut_b', -240, 10, 'S', { opts: { label: 'プレハブ' } }), O('pf_hut', 160, -20, 'W', { opts: { label: 'プレハブ' } }),
      O('pf_rock', -100, -150), O('pf_rock_s', 120, -210), O('pf_rock', 60, -380), O('pf_rock_s', -170, -510),
    ],
    // 資材（コンテナ・石材・パイプ・発電機）と重機をたくさん。当たると吹っ飛ぶ
    scatter: [{ type: 'cprop', x: -50, z: -300, sx: 1.15, sz: 1.0, r0: 15, r1: 245, n: 80, rect: [-290, 180, -540, -70] }],
    // ブルドーザー：行ったり来たり。ぶつかると進む向きへ押し出される
    dozers: [{ x0: -240, z0: -230, x1: -240, z1: -120, v: 7 }, { x0: -20, z0: -120, x1: 80, z1: -120, v: 8, ph: 40 }, { x0: -280, z0: -450, x1: -160, z1: -450, v: 7, ph: 70 }],
    carLots: [{ rect: [-290, -230, -60, -20], ids: ['garbage-truck', 'delivery-van'] }, { rect: [120, 175, -470, -440], ids: ['garbage-truck', 'delivery-van'], empty: 0.3 }, { rect: [-120, -60, -60, -30], ids: ['garbage-truck'], empty: 0.4 }],
  }),
  // 10：首都高。高架は橋（下を通れる）と高架橋（壊せる・耐久あり）。上は車が走り、よく滑る。高層ビル群は屋上を跳ねて渡る
  freeCourse({
    id: 10, name: '大都会', cranes: [{ x: 0, z: -565, ph: 0.02, w: -0.7 }, { x: 210, z: -415, ph: 2.12 }], sub: '高速に乗るか、くぐるか、壊すか、飛ぶか', seed: 59, theme: 'city', ground: 'concrete', lotSkip: 0.32,
    lotSet: ['tb_shop_house_3f_01', 'tb_kanban_shop_2f_01', 'tb_pencil_building_6f_01', 'tb_kanban_shop_2f_01', 'tb_shop_house_3f_01'],
    bounds: [-340, 340, -760, 130], start: { x: -205, z: 72, a: 0 }, keepOut: [[-220, -190, 60, 84], [268, 340, 52, 112]], home: { x: 200, z: -690, face: 'S' }, autoGas: 6,
    // 背後（家の向こう側のマップの端）：家を飛び越えた時の受け止め役
    playBounds: [-340, 340, -785, 130], edgeSkip: [2],   // 背後の高圧線（z -753）が伸びても場外にならないよう、場外の線だけ少し奥へ
    pylons: [{ pts: [[-278, -753], [-154, -753], [-35, -753], [94, -753], [218, -753], [300, -753]], H: 34, sag: 13, gain: 1.15, min: 30, k: 60, edge: true }],
    // 端っこの観覧車：壊すと外れて、家の手前まで転がって街に道を作る
    ferris: [{ x: 304, z: 82, R: 30, path: [[222, -612]], v: 60, crush: 17 }],
    highways: [
      // 入口はスタートより奥（左前）。入って高架を北上するか、入らずに越える・くぐる・壊すかを選ぶ
      { x: -234, z: 12, dx: 0, dz: -1, len: 692, w: 30, h: 14, r0: 120, r1: 0, rails: true, cars: 1 },
      // 北の端で東へ折れ、家の手前で降りる（降り口から家まではあと少し）
      { x: -249, z: -680, dx: 1, dz: 0, len: 409, w: 30, h: 14, r0: 0, r1: 70, rails: true, cars: 1 },
      // 東西の高速は、南北の高速の上をさらに高く越える（立体交差）
      { x: -340, z: -260, dx: 1, dz: 0, len: 680, w: 24, h: 24, r0: 70, r1: 70, rails: true, cars: 2 },
    ],
    roads: [
      { pts: [[0, 110], [0, -740]], w: 12 }, { pts: [[-340, 40], [340, 40]], w: 10 }, { pts: [[-340, -140], [340, -140]], w: 10 },
      { pts: [[-340, -430], [340, -430]], w: 10 }, { pts: [[-340, -690], [340, -690]], w: 9 }, { pts: [[150, 110], [150, -740]], w: 9 }, { pts: [[-150, 110], [-150, -740]], w: 9 },
    ],
    grids: [{ rect: [-340, 340, -760, 110], gx: 62, gz: 58 }],
    towns: [[-340, 340, -760, 130]],
    rivers: [{ pts: [[-350, -520], [-100, -535], [100, -520], [350, -540]], w: 12 }],
    ramps: [{ x: 75, z: -160, dx: 0, dz: -1, len: 18, w: 20, h: 12, road: true }, { x: 0, z: -560, dx: 0, dz: -1, len: 14, w: 20, h: 7, road: true }, { x: -150, z: -540, dx: 0, dz: -1, len: 14, w: 18, h: 7, road: true }, { x: 210, z: -560, dx: 0, dz: -1, len: 14, w: 18, h: 7, road: true }],
    objs: [
      O('pf_sky_a', 50, -305, 'S'), O('pf_sky_c', 100, -310, 'S'), O('pf_sky_b', 50, -375, 'S'), O('pf_sky_a', 100, -380, 'S'), O('pf_sky_c', 205, -310, 'S'), O('pf_sky_b', 205, -380, 'S'),
      O('pf_sky_a', -75, -330, 'S'), O('pf_sky_c', -75, -390, 'S'),
    ],
    towers: [
      T('mansion', 16, -60, 'W'), T('mansion', 16, -100, 'W'), T('office', -35, -60, 'E'), T('office', -35, -200, 'E'), T('mansion', 16, -200, 'W'), T('mansion', 16, -480, 'W'),
      T('office', 165, -60, 'W'), T('mansion', 110, -200, 'S'), T('office', -110, -200, 'S'), T('mansion', 165, -480, 'W'), T('office', -130, -480, 'E'), T('mansion', 40, -650, 'S'),
      T('mansion', 260, -470, 'S'), T('office', 260, -200, 'S'), T('mansion', -220, -480, 'S'),
    ],
    gas: [{ x: -170, z: 18 }, { x: -120, z: -40 }, { x: -232, z: -168 }, { x: -232, z: -400 }, { x: -60, z: -575 }, { x: 120, z: -575 }, { x: -180, z: -236 }, { x: 240, z: -286 }, ...PROP([[110, -170], [120, -175], [-110, -150]])],
    carLots: [{ rect: [-120, -40, -120, -80] }, { rect: [30, 110, -470, -440] }],
  }),
);
for (const c of COURSES) {
  if (c.tanks) c.gas = [...c.gas, ...c.tanks.map(t => ({ ...t, type: 'tank' }))];
  if (c.domes) c.gas = [...c.gas, ...c.domes.map(t => ({ ...t, type: 'dome' }))];
}

// 見た目のテーマ（地面・空・霧の色）
export const THEMES = {
  town: { base: '#86996a', f1: '#8fa65e', f2: '#9bb16a', f3: '#a7a96a', sky: ['#6fa3d6', '#b9d4e6', '#f1dcc0', '#f6e3c8'], fog: 0xdfe0d8, tree: 0x5f8a49 },
  sea: { base: '#8ea472', f1: '#94aa66', f2: '#a2b674', f3: '#c9c09a', sky: ['#5b9ad6', '#a9d2ee', '#e8eef0', '#f3efe2'], fog: 0xdbe6ec, tree: 0x5f8a49 },
  factory: { base: '#94938b', f1: '#9e9d95', f2: '#8b8a83', f3: '#a9a79e', sky: ['#8a98a6', '#b8c0c4', '#d9d2c4', '#e2d6c2'], fog: 0xcfccc4, tree: 0x667a52 },
  snow: { lot: '#dfe6ea', base: '#e7edf1', f1: '#f2f6f8', f2: '#e6edf1', f3: '#dce5ea', sky: ['#9fb3c8', '#cdd9e3', '#eef2f5', '#f4f6f8'], fog: 0xe9eef2, tree: 0xdfe8ea },
  mountain: { base: '#7c9358', f1: '#86a05e', f2: '#7a9154', f3: '#8f9f66', mtn: '#6f8a4e', sky: ['#5f97d0', '#a9cde6', '#eadcc4', '#f2e4cc'], fog: 0xd6dfd6, tree: 0x4f7a3f },
  city: { base: '#8f9a80', f1: '#9aa38a', f2: '#a6ab92', f3: '#b5b49c', sky: ['#7aa6d0', '#c0d6e6', '#f0dcc6', '#f4e2cc'], fog: 0xdadcd6, tree: 0x5f8a49 },
};
// 決定的な乱数
export function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const FACE = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };
// 被害額（単位：万円）。建て直しにかかるおおよその額
const VALUE = { house: 3000, shop: 5000, apt: 12000, tower: 80000, fence: 30, pole: 180, vend: 90, car: 260, tree: 15, garbage: 40, mirror: 40, home: 3000 };

// 建物の種類ごとの物理特性
const SPEC = {
  [KOBO.house_tile]: 'house', [KOBO.house_tile_b]: 'house', [KOBO.house_tile_c]: 'house',
  [KOBO.house_modern]: 'house', [KOBO.house_modern_b]: 'house', [KOBO.house_modern_c]: 'house',
  [KOBO.kanban]: 'shop', [KOBO.shop3f]: 'shop', [KOBO.wooden_apt]: 'apt',
  pf_shed: 'shop', pf_shed_b: 'shop', pf_warehouse: 'apt', pf_chimney: 'tough',
  pf_rock: 'rock', pf_rock_b: 'rock', pf_rock_s: 'rock', pf_wtower: 'wtower', pf_hut: 'house', pf_hut_b: 'house', pf_snowman: 'house', pf_kamakura: 'snow', pf_cont_r: 'crate', pf_cont_b: 'crate', pf_cont_g: 'crate', pf_stones: 'crate', pf_pipes: 'crate', pf_genset: 'crate', pf_dump: 'crate', pf_excav: 'crate', pf_snowcastle: 'sculpt', pf_snowrabbit: 'sculpt', pf_snowsl: 'sculpt', pf_icesculpt: 'ice', pf_stall: 'shop', pf_torii: 'shop', pf_shrine: 'shop', pf_cottage: 'house', pf_station: 'wall', pf_sky_a: 'sky', pf_sky_b: 'sky', pf_sky_c: 'sky', pf_sky_d: 'sky', pf_sky_e: 'sky', pf_mega: 'mega', pf_hangar: 'apt', pf_terminal: 'wall', pf_stall: 'shop',
  [KOBO.pencil]: 'tough', [KOBO.tenant]: 'tough', [KOBO.office]: 'wall', [KOBO.mansion]: 'wall', [KOBO.danchi]: 'wall',
};
const PHYS = {
  house: { breakable: true, mass: 10, breakSpeed: 3.5, value: VALUE.house, label: '民家' },
  shop: { breakable: true, mass: 12, breakSpeed: 4, value: VALUE.shop, label: 'お店' },
  apt: { breakable: true, mass: 15, breakSpeed: 5, value: VALUE.apt, label: 'アパート' },
  tough: { breakable: true, mass: 38, breakSpeed: 8, hp: 34, value: VALUE.tower, bounce: 0.4, label: '雑居ビル', roof: true },
  wall: { breakable: true, mass: 55, breakSpeed: 9, hp: 75, bounce: 0.5, value: 250000, label: 'マンション', roof: true },
  rock: { breakable: true, mass: 80, breakSpeed: 10, hp: 28, bounce: 0.85, kick: 6, value: 60, label: '岩' },   // よく跳ね返すが、強く何度か当てると砕ける
  snow: { breakable: true, mass: 4, breakSpeed: 1.5, value: 30, label: 'かまくら' },
  crate: { breakable: true, mass: 12, breakSpeed: 3, value: 400, label: '資材' },
  sculpt: { breakable: true, mass: 45, breakSpeed: 7, hp: 40, value: 30000, bounce: 0.3, label: '大雪像', roof: true },
  ice: { breakable: true, mass: 3, breakSpeed: 1, value: 800, label: '氷像' },
  sky: { breakable: true, mass: 90, breakSpeed: 14, hp: 170, bounce: 0.45, value: 3000000, label: '高層ビル', roof: true },
  mega: { breakable: true, mass: 200, breakSpeed: 20, hp: 420, bounce: 0.4, value: 30000000, label: 'スカイタワー', roof: true },
  bumper: { breakable: false, mass: 999, bounce: 0.85, kick: 30, value: 0, label: '給水塔' },
  wtower: { breakable: true, mass: 20, breakSpeed: 4, value: 20000, flood: true, label: '給水塔' },   // 壊すと水があふれて周りを押し流す
};

export function buildCourse(def, scene, assets, profile) {
  const rnd = mulberry(def.seed);
  const world = new World(16);
  const [bx0, bx1, bz0, bz1] = def.bounds;
  const place = [];      // {id, matrix, obstacle}
  const fences = [], trees = [], decals = [];

  // ---------- 敷地の配置 ----------
  // ---------- 地形（山・ジャンプ台・川・湖） ----------
  // 街のはずれの逆転ポイント：家の方を向いたジャンプ台と、その手前のガソスタ（外れた打球でも一気に巻き返せる）
  const edgeRamps = [], edgeGas = [];
  {
    const [X0, X1, Z0, Z1] = def.bounds, er = mulberry((def.seed || 1) * 31 + 7), H0 = def.home, S0 = def.start, inset = 48;
    const wet = (x, z, pad) => (def.rivers || []).some(r => r.pts.some((p, i) => { if (!i) return false; const a = r.pts[i - 1], dx = p[0] - a[0], dz = p[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < r.w + pad; }))
      || ((def.lakes || []).some(l => ((x - l.x) / (l.rx + pad)) ** 2 + ((z - l.z) / (l.rz + pad)) ** 2 < 1) && !(def.islands || []).some(q => Math.hypot(x - q.x, z - q.z) < q.r - pad));
    const blocked = (x, z) => wet(x, z, 16) || (def.trains || []).some(t => t.axis === 'z' ? Math.abs(x - t.x) < 22 : Math.abs(z - t.z) < 22)
      || (def.highways || []).some(q => { const xs = [q.x, q.x + q.dx * q.len], zs = [q.z, q.z + q.dz * q.len], e = q.w / 2 + 24; return x > Math.min(...xs) - e && x < Math.max(...xs) + e && z > Math.min(...zs) - e && z < Math.max(...zs) + e; })
      || (def.keepOut || []).some(k => x > k[0] - 30 && x < k[1] + 30 && z > k[2] - 30 && z < k[3] + 30)
      || [...(def.gas || []), ...(def.tanks || []), ...(def.domes || [])].some(g => Math.hypot(g.x - x, g.z - z) < 45)
      || (def.ramps || []).some(r => Math.hypot(r.x - x, r.z - z) < 45)
      || (def.corridor && distToRoute(x, z, def.corridor.pts) > def.corridor.w + 30);
    const cands = [];
    for (let t = 0; t < 1; t += 0.035) {
      const per = 2 * ((X1 - X0) + (Z1 - Z0)) * t, w = X1 - X0 - 2 * inset, h = Z1 - Z0 - 2 * inset;
      let x, z, q = per % (2 * (w + h));
      if (q < w) { x = X0 + inset + q; z = Z0 + inset; } else if ((q -= w) < h) { x = X1 - inset; z = Z0 + inset + q; } else if ((q -= h) < w) { x = X1 - inset - q; z = Z1 - inset; } else { q -= w; x = X0 + inset; z = Z1 - inset - q; }
      if (Math.hypot(x - H0.x, z - H0.z) < 230 || Math.hypot(x - S0.x, z - S0.z) < 110 || blocked(x, z)) continue;
      cands.push({ x, z, k: er() });
    }
    cands.sort((a, b) => a.k - b.k);
    for (const c of cands) {
      if (edgeRamps.length >= (def.edgeBoosts ?? 4)) break;
      if (edgeRamps.some(r => Math.hypot(r.x - c.x, r.z - c.z) < 150)) continue;
      const dx = H0.x - c.x, dz = H0.z - c.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
      const gx = c.x - ux * 34, gz = c.z - uz * 34;
      if (blocked(gx, gz)) continue;
      edgeRamps.push({ x: c.x, z: c.z, dx: ux, dz: uz, len: 13, w: 18, h: 6 });
      edgeGas.push({ x: gx, z: gz });
    }
    // ---------- 足りないコースに、連鎖しやすいガソスタと、場外になりにくいジャンプ台を足す ----------
    // 広さ1000㎡あたり0.04個を目安に爆発物が少ないコースは、道ばたに2軒並びのガソスタ（26m間隔＝誘爆でつながる）を置く
    // ジャンプ台は広さ80,000㎡に1つを目安（最大3つ足す）。家の方へ向き、飛んだ先（40〜120m）がマップの内側に収まる場所だけ
    if (!def.noAutoBoom) {
      const area = (X1 - X0) * (Z1 - Z0) / 1000, M = 40;
      const roads = (def.roads || []).filter((q) => q.x0 !== undefined && Math.max(q.x1 - q.x0, q.z1 - q.z0) > 90 && Math.min(q.x1 - q.x0, q.z1 - q.z0) >= 6);
      const inside = (x, z, m) => x > X0 + m && x < X1 - m && z > Z0 + m && z < Z1 - m;
      const ar = mulberry((def.seed || 1) * 97 + 13);
      const have = (def.gas || []).length + (def.tanks || []).length + (def.domes || []).length + edgeGas.length;
      let pairs = Math.min(5, Math.max(0, Math.round((area * 0.04 - have) / 2)));
      const newGas = [];
      for (let k = 0; k < 600 && pairs > 0 && roads.length; k++) {
        const q = roads[Math.floor(ar() * roads.length)], along = q.x1 - q.x0 > q.z1 - q.z0, t = 0.15 + ar() * 0.6, side = ar() < 0.5 ? -1 : 1;
        const off = (along ? (q.z1 - q.z0) : (q.x1 - q.x0)) / 2 + 12;
        const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2;
        const p1 = along ? [q.x0 + (q.x1 - q.x0) * t, cz + side * off] : [cx + side * off, q.z0 + (q.z1 - q.z0) * t];
        const p2 = along ? [p1[0] + 26, p1[1]] : [p1[0], p1[1] + 26];
        const bad = (x, z) => !inside(x, z, M) || blocked(x, z) || Math.hypot(x - S0.x, z - S0.z) < 70 || Math.hypot(x - H0.x, z - H0.z) < 60 || newGas.some((g) => Math.hypot(g.x - x, g.z - z) < 70 && g.pair !== k) || edgeGas.some((g) => Math.hypot(g.x - x, g.z - z) < 45);
        if (bad(...p1) || bad(...p2)) continue;
        newGas.push({ x: p1[0], z: p1[1], pair: k }, { x: p2[0], z: p2[1], pair: k }); pairs--;
      }
      for (const g of newGas) edgeGas.push({ x: g.x, z: g.z });
      let rn = def.noAutoRamp ? 0 : Math.min(3, Math.max(0, Math.round(area / 80) - (def.ramps || []).length));   // 端っこの逆転用ジャンプ台は数に入れない
      for (let k = 0; k < 600 && rn > 0 && roads.length; k++) {
        const q = roads[Math.floor(ar() * roads.length)], along = q.x1 - q.x0 > q.z1 - q.z0, t = 0.2 + ar() * 0.6;
        const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, x = along ? q.x0 + (q.x1 - q.x0) * t : cx, z = along ? cz : q.z0 + (q.z1 - q.z0) * t;
        let ux = along ? 1 : 0, uz = along ? 0 : 1; if (ux * (H0.x - x) + uz * (H0.z - z) < 0) { ux = -ux; uz = -uz; }
        const hd = Math.hypot(H0.x - x, H0.z - z); if ((ux * (H0.x - x) + uz * (H0.z - z)) / hd < 0.2) continue;   // 家の方を向いていないと気持ちよくない
        if (!inside(x, z, M) || blocked(x, z) || Math.hypot(x - S0.x, z - S0.z) < 45 || hd < 110) continue;
        const toEdge = Math.min(ux > 0 ? (X1 - x) / ux : ux < 0 ? (X0 - x) / ux : 1e9, uz > 0 ? (Z1 - z) / uz : uz < 0 ? (Z0 - z) / uz : 1e9);
        if (toEdge < 400) continue;   // 全力だと約200m飛んで、さらに150mほど滑るので、その先にマップの端がないこと
        let ok = true; for (let d = 40; d <= 160 && ok; d += 10) { const lx = x + ux * d, lz = z + uz * d; if (!inside(lx, lz, 40) || wet(lx, lz, 6)) ok = false; }   // 飛んだ先が場外・水の上にならない
        if (!ok || [...edgeRamps, ...(def.ramps || [])].some((r) => Math.hypot(r.x - x, r.z - z) < 70) || edgeGas.some((g) => Math.hypot(g.x - x, g.z - z) < 30)) continue;
        edgeRamps.push({ x, z, dx: ux, dz: uz, len: 12, w: Math.min(16, (along ? q.z1 - q.z0 : q.x1 - q.x0) + 2), h: 5.5, road: true, auto: true }); rn--;
      }
    }
  }
  const pits = def.pits || [];
  const hills = [...(def.hills || []), ...pits.map(q => ({ x: q.x, z: q.z, h: -5, s: q.r * 0.6 }))], ramps = [...(def.ramps || []), ...edgeRamps], rivers = def.rivers || [], lakes = def.lakes || [];
  const tilt = def.tilt, steps = def.steps || [], mountains = def.mountains || [], islands = def.islands || [];
  // 本物の山：中心からの距離ごとの高さ（同じ高さが続く所は平らな段）。輪郭は少しゆがませる
  const mtnOne = (m, x, z) => {
    const dx = (x - m.x) / (m.sx || 1), dz = (z - m.z) / (m.sz || 1), P = m.prof;
    let r = Math.hypot(dx, dz); if (r > P[P.length - 1][0] * 1.3) return 0;
    if (m.wob) { const th = Math.atan2(dz, dx); r /= 1 + m.wob * (Math.sin(3 * th + (m.ph || 0)) * 0.6 + Math.sin(5 * th + 2 * (m.ph || 0)) * 0.4); }
    if (r >= P[P.length - 1][0]) return P[P.length - 1][1];
    for (let i = 0; i < P.length - 1; i++) { const [r0, h0] = P[i], [r1, h1] = P[i + 1]; if (r >= r0 && r <= r1) { const t = (r - r0) / (r1 - r0), sm = t * t * (3 - 2 * t); return h0 + (h1 - h0) * (0.35 * t + 0.65 * sm); } }
    return P[0][1];
  };
  const mtnH = (x, z) => { let h = 0; for (const m of mountains) h = Math.max(h, mtnOne(m, x, z)); return h; };
  // 地面の高さ（山＋全体の傾き＋段差）。段差は南側が高い崖（北へ下ると飛べる）
  const hillH = (x, z) => {
    let h = 0; for (const q of hills) { const d2 = ((x - q.x) ** 2 + (z - q.z) ** 2) / (q.s * q.s); if (d2 < 12) h += q.h * Math.exp(-d2 / 2); }
    if (tilt) h += tilt.h * Math.max(0, Math.min(1, (z - tilt.z0) / (tilt.z1 - tilt.z0)));
    for (const st of steps) if (z > st.z) h += st.d;
    if (mountains.length) h = Math.max(h, mtnH(x, z));
    return h;
  };
  const stepNear = (z0, z1) => steps.some(st => st.z > z0 - 2 && st.z < z1 + 2);
  // 氷の山（三角錐）：正三角形の底面。3つの辺までの距離のいちばん近いものに比例して高くなる
  const pyramids = def.pyramids || [];
  const PYN = [0, 1, 2].map((k) => { const a = -Math.PI / 2 + k * Math.PI * 2 / 3; return [Math.cos(a), Math.sin(a)]; });
  const pyrH = (x, z) => { let h = 0; for (const q of pyramids) { const dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > 4 * q.r * q.r) continue; let m = Infinity; for (const [nx, nz] of PYN) m = Math.min(m, q.r - (dx * nx + dz * nz)); if (m > 0) h = Math.max(h, q.h * m / q.r); } return h; };
  const rampH = (x, z) => { let h = 0; for (const r of ramps) { const rx = x - r.x, rz = z - r.z, u = rx * r.dx + rz * r.dz, v = -rx * r.dz + rz * r.dx; if (u >= 0 && u <= r.len && Math.abs(v) <= r.w / 2) h = Math.max(h, r.h * u / r.len); } return h; };
  const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const waterRaw = (x, z, pad = 0) => {
    for (const r of rivers) for (let i = 0; i < r.pts.length - 1; i++) if (segDist(x, z, r.pts[i], r.pts[i + 1]) < r.w + pad) return true;
    if (islands.some(q => Math.hypot(x - q.x, z - q.z) < q.r - pad)) return false;
    for (const l of lakes) if (((x - l.x) / (l.rx + pad)) ** 2 + ((z - l.z) / (l.rz + pad)) ** 2 < 1) return true;
    return false;
  };
  const onRoad = (x, z) => def.roads.some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  // 道路・線路の上に建物や爆発物を置かない：重なっていたら一番近い外側へずらす（ずらせなければ置かない）
  const blockRects = [...def.roads.map(r => [r.x0, r.x1, r.z0, r.z1]), ...(def.trains || []).map(t => t.axis === 'z' ? [t.x - 5, t.x + 5, -1e5, 1e5] : [-1e5, 1e5, t.z - 5, t.z + 5])];
  const nudgeRect = (cx, cz, hx, hz) => {
    for (let it = 0; it < 8; it++) {
      const r = blockRects.find(b => cx - hx < b[1] && cx + hx > b[0] && cz - hz < b[3] && cz + hz > b[2]);
      if (!r) return [cx, cz];
      const m = [[r[0] - (cx + hx) - 1, 0], [r[1] - (cx - hx) + 1, 0], [0, r[2] - (cz + hz) - 1], [0, r[3] - (cz - hz) + 1]];
      const [dx, dz] = m.reduce((a, b) => Math.hypot(...b) < Math.hypot(...a) ? b : a);
      cx += dx; cz += dz;
    }
    return null;
  };
  const gasR = (g) => g.type === 'dome' ? 13 : g.type === 'tank' ? 7.5 : g.type === 'propane' || g.type === 'dyn' ? 3.5 : 9;
  const gases = [...(def.gas || []), ...edgeGas].map(g => { if (g.type === 'plane') return g; const p = nudgeRect(g.x, g.z, gasR(g), gasR(g)); return p ? { ...g, x: p[0], z: p[1] } : null; }).filter(Boolean);
  const highways = def.highways || [], trains = def.trains || [];
  // 高架を約24mの区画に分ける。道路・線路・水の上は「橋」（下を通れる）、それ以外は「高架橋」（下からぶつかると壊せる・耐久あり）
  const hwAxis = (q) => Math.abs(q.dx) < 1e-6 || Math.abs(q.dz) < 1e-6;
  for (const q of highways) {
    q.ra = q.r0 ?? q.ramp; q.rb = q.r1 ?? q.ramp; q.pieces = [];
    const flat = q.len - q.ra - q.rb; if (flat <= 0) continue;
    const n = Math.max(1, Math.round(flat / 24)); q.pl = flat / n;
    for (let k = 0; k < n; k++) {
      const u0 = q.ra + k * q.pl, um = u0 + q.pl / 2, cx = q.x + q.dx * um, cz = q.z + q.dz * um;
      const hx = q.dx ? q.pl / 2 : q.w / 2, hz = q.dz ? q.pl / 2 : q.w / 2, rect = [cx - hx, cx + hx, cz - hz, cz + hz];
      const vert = Math.abs(q.dz) > Math.abs(q.dx);
      const crossRoad = def.roads.some(r => r.main && (vert ? r.x1 - r.x0 > r.z1 - r.z0 : r.z1 - r.z0 > r.x1 - r.x0) && r.x0 < rect[1] && r.x1 > rect[0] && r.z0 < rect[3] && r.z1 > rect[2]);
      const crossRail = trains.some(t => t.axis === 'z' ? (t.x > rect[0] - 4 && t.x < rect[1] + 4) : (t.z > rect[2] - 4 && t.z < rect[3] + 4));
      // 低い高速道路の上をまたぐ区画は、橋脚のない橋（立体交差）
      const overHw = highways.some(o => { if (o === q || o.h >= q.h) return false; const xs = [o.x, o.x + o.dx * o.len], zs = [o.z, o.z + o.dz * o.len], e = o.w / 2; return rect[0] < Math.max(...xs) + e && rect[1] > Math.min(...xs) - e && rect[2] < Math.max(...zs) + e && rect[3] > Math.min(...zs) - e; });
      const bridge = !hwAxis(q) || q.bridge || overHw || crossRoad || crossRail || waterRaw(cx, cz, 2) || waterRaw(rect[0], rect[2]) || waterRaw(rect[1], rect[3]);
      q.pieces.push({ q, k, u0, u1: u0 + q.pl, cx, cz, rect, bridge, overHw, obs: null });
    }
  }
  const hwH = (x, z, y) => {
    let h = 0;
    for (const q of highways) {
      const rx = x - q.x, rz = z - q.z, u = rx * q.dx + rz * q.dz, v = -rx * q.dz + rz * q.dx;
      if (u < 0 || u > q.len || Math.abs(v) > q.w / 2) continue;
      let hh;
      if (q.ra && u < q.ra) hh = q.h * u / q.ra;
      else if (q.rb && u > q.len - q.rb) hh = q.h * (q.len - u) / q.rb;
      else {
        const pc = q.pieces[Math.max(0, Math.min(q.pieces.length - 1, Math.floor((u - q.ra) / q.pl)))];
        if (pc && ((pc.obs && !pc.obs.alive) || (pc.piers && pc.piers.some(o => !o.alive)))) continue;           // 壊れた区画は路面がない
        if (y !== undefined && y < q.h - 3) continue;            // 下をくぐっている
        hh = q.h;
      }
      if (hh > h) h = hh;
    }
    return h;
  };
  const ships = def.ships || [], convs = def.conveyors || [], springs = def.springs || [], drifts = def.drifts || [];
  const terrainOn = hills.length || tilt || steps.length || mountains.length;
  const shipAt = (x, z) => { for (const sh of shipObjs) if (sh.alive && Math.abs(x - sh.x) < sh.hx && Math.abs(z - sh.z) < sh.hz) return sh; return null; };
  const shipObjs = [];
  // 屋上：高い建物の上に乗っていれば、その屋根が地面になる
  const roofNear = [];
  world.roofAt = (x, z, y) => {
    let best = null, top = -1;
    world.query(x, z, 1, roofNear);
    for (const o of roofNear) {
      if (!o.roof || !o.alive) continue;
      if (o.r ? Math.hypot(x - o.x, z - o.z) > o.r : (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1)) continue;
      const t = (o.baseY || 0) + o.h; if (y >= t - 1.6 && t > top) { top = t; best = o; }
    }
    return best;
  };
  world.height = (x, z, y) => {
    const th = terrainOn ? hillH(x, z) : 0;
    let base = Math.max(th + (ramps.length ? rampH(x, z) : 0) + (pyramids.length ? pyrH(x, z) : 0), highways.length ? hwH(x, z, y) : 0);
    if (ships.length) { const sh = shipAt(x, z); if (sh) base = Math.max(base, sh.deck); }
    if (y !== undefined && y > base + 3) { const r = world.roofAt(x, z, y); if (r) base = Math.max(base, (r.baseY || 0) + r.h); }
    return base;
  };
  world.carry = (x, z) => { if (!ships.length) return null; const sh = shipAt(x, z); return sh ? [sh.vx, sh.vz] : null; };
  world.push = (x, z) => { for (const c of convs) if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return [c.dx, c.dz, c.v]; return null; };
  // 工事の穴：落ちたら打ち直し
  world.pit = (x, z) => pits.some(q => (x - q.x) ** 2 + (z - q.z) ** 2 < q.r * q.r);
  world.spring = (x, z) => { for (const sp of springs) if ((x - sp.x) ** 2 + (z - sp.z) ** 2 < sp.r * sp.r) return sp.v || 19; return 0; };
  const gY = (x, z) => terrainOn ? hillH(x, z) : 0; // 建物を置く高さ
  const onHighway = (x, z, y) => highways.length && hwH(x, z, y) > 0.5 && (y === undefined || y > 0.5);
  const onTrack = (x, z, pad = 0) => trains.some(t => t.axis === 'z' ? Math.abs(x - t.x) < 4 + pad : Math.abs(z - t.z) < 4 + pad);
  const inHole = (x, z) => lakes.some(l => l.holes && l.holes.some(q => Math.hypot(x - q.x, z - q.z) < q.r));
  const frozen = (x, z) => lakes.some(l => l.frozen && ((x - l.x) / l.rx) ** 2 + ((z - l.z) / l.rz) ** 2 < 1) && !inHole(x, z);
  world.water = (x, z, y) => (rivers.length || lakes.length) ? !(y !== undefined && y > 2.5) && waterRaw(x, z) && !onRoad(x, z) && !frozen(x, z) && !(ships.length && shipAt(x, z)) : false;   // 高架の上（川をまたぐ橋の上）は水ではない
  const keep = [...(def.keepOut || []), ...(def.parks || [])];
  const occupied = [...keep];
  for (const t of trains) occupied.push(t.axis === 'z' ? [t.x - 7, t.x + 7, bz0 - 100, bz1 + 100] : [bx0 - 100, bx1 + 100, t.z - 7, t.z + 7]);
  for (const gs of gases) { const k = gs.type === 'dome' ? 16 : gs.type === 'propane' || gs.type === 'dyn' ? 5 : gs.type === 'plane' ? 18 : 12; occupied.push([gs.x - k, gs.x + k, gs.z - (k - 2), gs.z + (k - 2)]); }
  for (const q of highways) { const xs = [q.x, q.x + q.dx * q.len], zs = [q.z, q.z + q.dz * q.len], e = q.w / 2 + 2; occupied.push([Math.min(...xs) - e, Math.max(...xs) + e, Math.min(...zs) - e, Math.max(...zs) + e]); }
  for (const q of pyramids) occupied.push([q.x - q.r * 2.2, q.x + q.r * 2.2, q.z - q.r * 2.2, q.z + q.r * 2.2]);
  for (const r of ramps) { const cx = r.x + r.dx * r.len / 2, cz = r.z + r.dz * r.len / 2, e = Math.max(r.len, r.w) / 2 + 3; occupied.push([cx - e, cx + e, cz - e, cz + e]); }
  for (const q of pits) { const e = q.r + 6; occupied.push([q.x - e, q.x + e, q.z - e, q.z + e]); }
  const wet = (x0, x1, z0, z1) => (rivers.length || lakes.length) && [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]].some(([x, z]) => waterRaw(x, z, 2.5));
  const overlaps = (x0, x1, z0, z1) => wet(x0, x1, z0, z1) || occupied.some(r => x0 < r[1] && x1 > r[0] && z0 < r[3] && z1 > r[2]) || def.roads.some(r => x0 < r[1] && x1 > r[0] && z0 < r[3] && z1 > r[2]);

  function addModel(id, cx, cz, face, opts = {}) {
    const info = assets.models.get(id); if (!info) return null;
    const rot = FACE[face];
    const m = new THREE.Matrix4().makeRotationY(rot).setPosition(cx, opts.y ?? gY(cx, cz), cz);
    const sz = info.size; const sideways = face === 'E' || face === 'W';
    const hx = (sideways ? sz.z : sz.x) / 2, hz = (sideways ? sz.x : sz.z) / 2;
    const kind = SPEC[id] || 'house';
    const ph = PHYS[kind];
    const LABELS = { [KOBO.danchi]: '団地', [KOBO.mansion]: 'マンション', [KOBO.office]: 'オフィスビル', [KOBO.tenant]: '雑居ビル', [KOBO.pencil]: 'ペンシルビル' };
    const o = { kind, label: LABELS[id] || ph.label, x: cx, z: cz, x0: cx - hx + 0.25, x1: cx + hx - 0.25, z0: cz - hz + 0.25, z1: cz + hz - 0.25, ...ph, ...(def.wallBounce && (kind === 'wall' || kind === 'tough') ? { bounce: def.wallBounce } : {}), h: sz.y, model: id, matrix: m, ...opts };
    place.push({ id, matrix: m, o });
    return o;
  }
  function clearRectPre(r) {
    for (let i = place.length - 1; i >= 0; i--) { const o = place[i].o; if (o.x1 > r[0] && o.x0 < r[1] && o.z1 > r[2] && o.z0 < r[3]) place.splice(i, 1); }
    for (const arr of [fences, parked, trees, props]) for (let i = arr.length - 1; i >= 0; i--) { const f = arr[i]; if (f.x > r[0] && f.x < r[1] && f.z > r[2] && f.z < r[3]) arr.splice(i, 1); }
  }
  const houseIds = [KOBO.house_tile, KOBO.house_modern, KOBO.house_tile_b, KOBO.house_modern_b, KOBO.house_tile_c, KOBO.house_modern_c];
  // 敷地1つ：前面道路側に塀、駐車スペース、家
  function lot(x0, x1, z0, z1, face, frontMain) {
    if (overlaps(x0, x1, z0, z1)) return;
    if (def.corridor && distToRoute((x0 + x1) / 2, (z0 + z1) / 2, def.corridor.pts) > def.corridor.w + 6) return;
    if (stepNear(z0, z1)) return; // 段差をまたぐ敷地には建てない
    if (def.inTown && !def.inTown((x0 + x1) / 2, (z0 + z1) / 2)) return;
    if (def.lotSkip && rnd() < def.lotSkip) { lotRects.push([x0, x1, z0, z1]); return; } // 空き地・コインパーキング
    if (terrainOn) { const hs = [gY(x0, z0), gY(x1, z0), gY(x0, z1), gY(x1, z1)]; if (Math.max(...hs) - Math.min(...hs) > 1.6) return; }
    occupied.push([x0, x1, z0, z1]); lotRects.push([x0, x1, z0, z1]);
    const sideways = face === 'E' || face === 'W';
    const W = sideways ? z1 - z0 : x1 - x0, D = sideways ? x1 - x0 : z1 - z0;
    // 敷地の前面の中心と、前方向・横方向
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const fx = face === 'E' ? 1 : face === 'W' ? -1 : 0, fz = face === 'S' ? 1 : face === 'N' ? -1 : 0;
    const sx = -fz, sz = fx; // 横方向
    const frontX = cx + fx * D / 2, frontZ = cz + fz * D / 2;
    let id;
    if (frontMain && rnd() < 0.45) id = rnd() < 0.5 ? KOBO.kanban : KOBO.shop3f;
    else if (W >= 13 && rnd() < 0.35) id = KOBO.wooden_apt;
    else id = (def.lotSet || houseIds)[Math.floor(rnd() * (def.lotSet || houseIds).length)];
    const info = assets.models.get(id); if (!info) return;
    const mw = info.size.x, md = info.size.z;
    const spare = W - mw - 0.6;
    const carSide = spare > 3 ? (rnd() < 0.5 ? -1 : 1) : 0;
    const lat = carSide ? -carSide * (spare / 2 - 0.2) : 0;
    const setback = Math.min(2.2, Math.max(1.2, D - md - 0.8));
    const hcx = frontX - fx * (setback + md / 2) + sx * lat, hcz = frontZ - fz * (setback + md / 2) + sz * lat;
    addModel(id, hcx, hcz, face);
    // ブロック塀（車の出入口と玄関は空ける）
    const gap = carSide ? 3.2 : 2.0;
    const gapCenter = carSide ? carSide * (W / 2 - 1.8) : (rnd() - 0.5) * (W - 4);
    const segs = [[-W / 2, gapCenter - gap / 2], [gapCenter + gap / 2, W / 2]];
    const col = rnd() < 0.7 ? 0xb8b7ad : 0x8f8b80;
    for (const [a, b] of segs) {
      if (b - a < 0.8) continue;
      const mid = (a + b) / 2, len = b - a;
      const px = frontX - fx * 0.3 + sx * mid, pz = frontZ - fz * 0.3 + sz * mid;
      fences.push({ x: px, z: pz, w: sideways ? 0.25 : len, d: sideways ? len : 0.25, h: 1.25, col });
    }
    // 隣との境の塀（片側だけ）
    const bx = frontX - fx * (D / 2) + sx * (W / 2 - 0.15), bz = frontZ - fz * (D / 2) + sz * (W / 2 - 0.15);
    fences.push({ x: bx, z: bz, w: sideways ? D - 1 : 0.25, d: sideways ? 0.25 : D - 1, h: 1.1, col: 0xa9a79c });
    // 駐車中の車
    if (carSide && rnd() < 0.55) {
      const car = [TEVY.kei, TEVY.kei, TEVY.sedan, TEVY.dvan, TEVY.kei, TEVY.minivan][Math.floor(rnd() * 6)];
      const px = frontX - fx * 3.3 + sx * carSide * (W / 2 - 1.8), pz = frontZ - fz * 3.3 + sz * carSide * (W / 2 - 1.8);
      parked.push({ id: car, x: px, z: pz, ang: FACE[face] + Math.PI });
    } else if (rnd() < 0.25 && W > 9) {
      trees.push({ x: frontX - fx * 1.6 + sx * (-W / 2 + 1.5) * (carSide || 1), z: frontZ - fz * 1.6 + sz * (-W / 2 + 1.5) * (carSide || 1), s: 0.8 + rnd() * 0.4 });
    }
    if (rnd() < 0.07) props.push({ id: [TEVY.vend_r, TEVY.vend_b, TEVY.vend_w][Math.floor(rnd() * 3)], x: frontX + fx * 0.4 + sx * (W / 2 - 1), z: frontZ + fz * 0.4 + sz * (W / 2 - 1), ang: FACE[face], r: 0.75, kind: 'vend' });
  }
  const parked = [], props = [], lotRects = [];

  // 隣接する道路を判定
  const roadAt = (x, z) => def.roads.find(r => x >= r.x0 - 0.01 && x <= r.x1 + 0.01 && z >= r.z0 - 0.01 && z <= r.z1 + 0.01);
  for (const [x0, x1, z0, z1] of def.blocks) {
    const cxm = (x0 + x1) / 2, czm = (z0 + z1) / 2;
    const rN = roadAt(cxm, z0 - 1), rS = roadAt(cxm, z1 + 1), rW = roadAt(x0 - 1, czm), rE = roadAt(x1 + 1, czm);
    const DEP = 13.5;
    let ix0 = x0, ix1 = x1;
    // 縦の道路に面する列
    const column = (cx0, cx1, face, main) => { let z = z0; while (z < z1 - 8) { const w = 10 + Math.floor(rnd() * 3) * 1.5; const ze = Math.min(z1, z + w); if (ze - z >= 8.5) lot(cx0, cx1, z, ze, face, main); z = ze; } };
    if (rW && (rW.main || x1 - x0 > 40)) { column(x0, x0 + DEP, 'W', rW.main); ix0 = x0 + DEP; }
    if (rE && (rE.main || x1 - x0 > 40)) { column(x1 - DEP, x1, 'E', rE.main); ix1 = x1 - DEP; }
    // 横に並ぶ短冊：北向き/南向きの背中合わせ、間に細い路地
    const strips = []; let z = z0, flip = true;
    while (z1 - z >= DEP - 0.5) {
      const face = z === z0 ? 'N' : (flip ? 'N' : 'S');
      strips.push([z, z + DEP, face]); z += DEP;
      if (face === 'S' && z1 - z > DEP + 4) { decals.push({ x0: ix0, x1: ix1, z0: z, z1: z + 4, c: '#a9a799' }); z += 4; }
      flip = !flip;
    }
    // 南端が道路なら最後の短冊は南向き
    if (strips.length) { const last = strips[strips.length - 1]; if (rS) last[2] = 'S'; if (!rN && strips.length > 1) strips[0][2] = 'S'; }
    if (z1 - z > 3) decals.push({ x0: ix0, x1: ix1, z0: z, z1, c: '#8fa16f', park: true });
    for (const [sz0, sz1, face] of strips) {
      let x = ix0;
      const main = (face === 'N' && rN && rN.main && sz0 === z0) || (face === 'S' && rS && rS.main && sz1 >= z1 - 0.5);
      while (x < ix1 - 8) {
        const w = [9.5, 11, 11.5, 12.5, 13.5][Math.floor(rnd() * 5)];
        const xe = Math.min(ix1, x + w);
        if (xe - x >= 8.5) lot(x, xe, sz0, sz1, face, main);
        x = xe;
      }
    }
  }

  // ---------- 大きな建物（壁） ----------
  for (let t of def.towers) {
    const mid = KOBO[t.m] || t.m;
    const info = assets.models.get(mid); if (!info) continue;
    const sideways = t.face === 'E' || t.face === 'W';
    const w = sideways ? info.size.z : info.size.x, d = sideways ? info.size.x : info.size.z;
    if (highways.some(q => { const xs = [q.x, q.x + q.dx * q.len], zs = [q.z, q.z + q.dz * q.len], e = q.w / 2 + 3; return t.x < Math.max(...xs) + e && t.x + w > Math.min(...xs) - e && t.z < Math.max(...zs) + e && t.z + d > Math.min(...zs) - e; })) continue;
    { const p = nudgeRect(t.x + w / 2, t.z + d / 2, w / 2, d / 2); if (!p) continue; t = { ...t, x: p[0] - w / 2, z: p[1] - d / 2 }; }
    if (t.x + w > bx1 || t.x < bx0 || t.z < bz0 || t.z + d > bz1) continue;
    // 既に置いた敷地と重なるものは取り除く
    for (let i = place.length - 1; i >= 0; i--) { const o = place[i].o; if (o.x1 > t.x - 1 && o.x0 < t.x + w + 1 && o.z1 > t.z - 1 && o.z0 < t.z + d + 1) place.splice(i, 1); }
    for (let i = fences.length - 1; i >= 0; i--) { const f = fences[i]; if (f.x > t.x - 1.5 && f.x < t.x + w + 1.5 && f.z > t.z - 1.5 && f.z < t.z + d + 1.5) fences.splice(i, 1); }
    for (const arr of [parked, trees, props]) for (let i = arr.length - 1; i >= 0; i--) { const f = arr[i]; if (f.x > t.x - 2 && f.x < t.x + w + 2 && f.z > t.z - 2 && f.z < t.z + d + 2) arr.splice(i, 1); }
    addModel(mid, t.x + w / 2, t.z + d / 2, t.face);
    decals.push({ x0: t.x - 1, x1: t.x + w + 1, z0: t.z - 1, z1: t.z + d + 1, c: '#a8a69c' });
  }

  // ---------- 破壊者モードの高層ビル・スカイタワー（ジャンプ台・穴・ガス・水・高速道路とぶつかる所には建てない） ----------
  for (const t of def.devSky || []) {
    const info = assets.models.get(t.m); if (!info) continue;
    const w = info.size.x, d = info.size.z, rr = Math.max(w, d) / 2;
    const bad = (cx, cz) => waterRaw(cx, cz, rr) || ramps.some((r) => Math.hypot(r.x - cx, r.z - cz) < rr + 22) || pits.some((q) => Math.hypot(q.x - cx, q.z - cz) < rr + q.r + 6)
      || gases.some((g) => Math.hypot(g.x - cx, g.z - cz) < rr + 14) || Math.hypot(def.start.x - cx, def.start.z - cz) < rr + 40 || Math.hypot(def.home.x - cx, def.home.z - cz) < rr + 50
      || highways.some((q) => { const xs = [q.x, q.x + q.dx * q.len], zs = [q.z, q.z + q.dz * q.len], e = q.w / 2 + rr + 3; return cx > Math.min(...xs) - e && cx < Math.max(...xs) + e && cz > Math.min(...zs) - e && cz < Math.max(...zs) + e; })
      || (def.rivers || []).some((r) => r.pts.some((q) => Math.abs(q[1] - cz) < rr + 20 && false));
    // 指定の場所がだめなら、まわり（最大90m）で建てられる場所を探す
    let pos = null;
    for (let r = 0; r <= 90 && !pos; r += 15) for (let k = 0; k < (r ? 8 : 1) && !pos; k++) {
      const a = k / 8 * Math.PI * 2, p = nudgeRect(t.x + Math.cos(a) * r, t.z + Math.sin(a) * r, w / 2, d / 2);
      if (p && !bad(p[0], p[1]) && !(def.devPlaced || []).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < rr + 30)) pos = p;
    }
    if (!pos) continue;
    const [cx, cz] = pos; (def.devPlaced = def.devPlaced || []).push(pos);
    const R0 = [cx - w / 2 - 1, cx + w / 2 + 1, cz - d / 2 - 1, cz + d / 2 + 1];
    clearRectPre(R0); occupied.push(R0);
    addModel(t.m, cx, cz, t.face || 'S');
    decals.push({ x0: R0[0], x1: R0[1], z0: R0[2], z1: R0[3], c: '#a8a69c' });
  }

  // ---------- 置き物（岩・給水塔・小屋・雪だるま・鳥居など。中心座標で置く） ----------
  const srnd = mulberry((def.seed || 1) * 7 + 3);
  const objs = [...(def.objs || [])];
  const nearHole = (x, z, rad) => lakes.some(l => (l.holes || []).some(q => Math.hypot(x - q.x, z - q.z) < q.r + rad + 2));
  const freeSpot = (x, z, rad) => !world.water(x, z) && !nearHole(x, z, rad) && !(waterRaw(x, z, rad * 0.3) && !frozen(x, z)) && !def.roads.some(r => x + rad > r.x0 && x - rad < r.x1 && z + rad > r.z0 && z - rad < r.z1) && !(def.start && Math.hypot(x - def.start.x, z - def.start.z) < 22) && Math.hypot(x - def.home.x, z - def.home.z) > 20 && !occupied.some(r => x + rad > r[0] && x - rad < r[1] && z + rad > r[2] && z - rad < r[3]);
  // ばらまき：{ type:'rock'|'tree'|'snowman'|'hut', x, z, r0, r1, n, sx, sz } 中心から r0〜r1 の輪の中
  for (const sc of def.scatter || []) {
    let tries = 0, n = 0;
    while (n < sc.n && tries++ < sc.n * 12) {
      const a = srnd() * Math.PI * 2, rr = sc.r0 + (sc.r1 - sc.r0) * Math.sqrt(srnd());
      const x = sc.x + Math.cos(a) * rr * (sc.sx || 1), z = sc.z + Math.sin(a) * rr * (sc.sz || 1);
      if (sc.rect && !(x > sc.rect[0] && x < sc.rect[1] && z > sc.rect[2] && z < sc.rect[3])) continue;
      if (sc.minH !== undefined && gY(x, z) < sc.minH) continue;
      const rad = sc.type === 'tree' ? 1.5 : sc.type === 'rock' ? 4 : sc.type === 'cprop' ? 5 : 3;
      if (!freeSpot(x, z, rad)) continue;
      n++;
      if (sc.type === 'tree') { trees.push({ x, z, s: 0.8 + srnd() * 0.7 }); continue; }
      const m = sc.type === 'rock' ? ['pf_rock', 'pf_rock_s', 'pf_rock_b', 'pf_rock'][Math.floor(srnd() * 4)] : sc.type === 'hut' ? (srnd() < 0.5 ? 'pf_hut' : 'pf_hut_b') : sc.type === 'kamakura' ? 'pf_kamakura' : sc.type === 'cprop' ? ['pf_cont_r', 'pf_cont_b', 'pf_cont_g', 'pf_stones', 'pf_stones', 'pf_pipes', 'pf_genset', 'pf_dump', 'pf_excav', 'pf_stones'][Math.floor(srnd() * 10)] : 'pf_snowman';
      objs.push({ m, x, z, face: ['S', 'E', 'N', 'W'][Math.floor(srnd() * 4)] });
      occupied.push([x - rad, x + rad, z - rad, z + rad]);
    }
  }
  // 駐車場：区画に車を並べる（rows は向き：'x' 横並び）
  for (const cl of def.carLots || []) {
    clearRectPre(cl.rect);
    const [x0, x1, z0, z1] = cl.rect, ids = cl.ids || [TEVY.kei, TEVY.sedan, TEVY.dvan, TEVY.minivan, TEVY.sedan, TEVY.truck];
    for (let z = z0 + 3; z < z1 - 2; z += 6.5) for (let x = x0 + 1.8; x < x1 - 1.5; x += 3.3) {
      if (srnd() < (cl.empty ?? 0.2)) continue;
      parked.push({ id: ids[Math.floor(srnd() * ids.length)], x, z, ang: (Math.floor((z - z0) / 6.5) % 2 ? 0 : Math.PI) + Math.PI / 2 * 0 });
    }
    occupied.push([x0, x1, z0, z1]);
  }
  // 給水塔（自動で置く）：スタート・家・クレーンから離れた空き地に
  {
    let sd = (def.seed || 1) * 977 + 13; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const [bx0, bx1, bz0, bz1] = def.bounds, area = (bx1 - bx0) * (bz1 - bz0), want = def.wtowers ?? Math.max(2, Math.min(6, Math.round(area / 110000))), got = [];   // 広いステージほど多く
    for (let k = 0; k < 400 && got.length < want; k++) {
      const x = bx0 + 40 + r() * (bx1 - bx0 - 80), z = bz0 + 60 + r() * (bz1 - bz0 - 120);
      if (!freeSpot(x, z, 7) || Math.hypot(x - def.start.x, z - def.start.z) < 70 || Math.hypot(x - def.home.x, z - def.home.z) < 70) continue;
      if ((def.cranes || []).some((c) => Math.hypot(c.x - x, c.z - z) < (c.R || 22) + 14) || got.some((g) => Math.hypot(g[0] - x, g[1] - z) < 120)) continue;
      if ([...(def.gas || []), ...(def.tanks || []), ...(def.domes || []), ...ramps].some((g) => Math.hypot(g.x - x, g.z - z) < 30)) continue;
      got.push([x, z]); objs.push(O('pf_wtower', x, z, 'S')); occupied.push([x - 7, x + 7, z - 7, z + 7]);
    }
  }
  // 氷の山（三角錐）の上や角には物を置かない
  for (const q of def.pyramids || []) for (let i = objs.length - 1; i >= 0; i--) if (Math.hypot(objs[i].x - q.x, objs[i].z - q.z) < q.r * 2 + 4) objs.splice(i, 1);
  // ---------- 回るクレーン：場所をあけておく（つり下げた石材が回る円の中に建物を置かない） ----------
  // 置き場所の確認：柱が道路・線路・水・高速の上にないか、石材の回る円が線路・水・高速・ジャンプ台・ガス施設にかからないか。だめなら近くの空いた所へずらす
  const craneOK = (x, z, R) => {
    const [bx0, bx1, bz0, bz1] = def.bounds; if (x - R < bx0 + 8 || x + R > bx1 - 8 || z - R < bz0 + 8 || z + R > bz1 - 8) return false;
    for (const [dx, dz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) if (onRoad(x + dx, z + dz)) return false;
    if ((def.trains || []).some((t) => (t.axis === 'z' ? Math.abs(x - t.x) : Math.abs(z - t.z)) < R + 6)) return false;
    for (let a = 0; a < 16; a++) { const px = x + Math.cos(a / 16 * 6.283) * (R + 4), pz = z + Math.sin(a / 16 * 6.283) * (R + 4); if (waterRaw(px, pz) || (highways.length && hwH(px, pz, 50) > 0.5)) return false; }
    if (waterRaw(x, z) || (highways.length && hwH(x, z, 50) > 0.5)) return false;
    const things = [...(def.gas || []), ...(def.tanks || []), ...(def.domes || []), ...ramps, ...pits, ...(def.pyramids || []).map((q) => ({ x: q.x, z: q.z, r: q.r * 2 }))];
    if (things.some((g) => Math.hypot((g.x ?? g[0]) - x, (g.z ?? g[1]) - z) < R + 10 + (g.r || 0))) return false;
    if (Math.hypot(x - def.start.x, z - def.start.z) < R + 25 || Math.hypot(x - def.home.x, z - def.home.z) < R + 25) return false;
    const h0 = gY(x, z); for (let a = 0; a < 8; a++) if (Math.abs(gY(x + Math.cos(a) * R, z + Math.sin(a) * R) - h0) > 3) return false;
    return true;
  };
  // 広いステージはクレーンを足す（置ける所だけ。1回だけ決める）
  if (!def._craneAuto) {
    def._craneAuto = true; def.cranes = def.cranes || [];
    const [cx0, cx1, cz0, cz1] = def.bounds, target = Math.max(2, Math.min(4, Math.round((cx1 - cx0) * (cz1 - cz0) / 140000)));
    let sd = (def.seed || 1) * 331 + 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 600 && def.cranes.length < target; k++) {
      const x = Math.round(cx0 + 40 + r() * (cx1 - cx0 - 80)), z = Math.round(cz0 + 50 + r() * (cz1 - cz0 - 100));
      if (def.cranes.some((c) => Math.hypot(c.x - x, c.z - z) < 170) || !craneOK(x, z, 22)) continue;
      def.cranes.push({ x, z, ph: +(r() * 6.28).toFixed(2), ...(r() < 0.5 ? { w: -0.7 } : {}) });
    }
  }
  for (const cr of def.cranes || []) {
    const R0 = cr.R || 22;
    if (!cr.keep && !craneOK(cr.x, cr.z, R0)) {   // 近い所から順に探す
      let found = null;
      for (let d = 10; d <= 160 && !found; d += 10) for (let k = 0; k < 16 && !found; k++) { const a = k / 16 * Math.PI * 2, x = cr.x + Math.cos(a) * d, z = cr.z + Math.sin(a) * d; if (craneOK(x, z, R0)) found = [x, z]; }
      if (found) { cr.x = Math.round(found[0]); cr.z = Math.round(found[1]); } else cr.skip = true;
    }
    if (cr.skip) continue;
    const R = (cr.R || 22) + 6;
    for (let i = place.length - 1; i >= 0; i--) { const o = place[i].o; if (Math.hypot(o.x - cr.x, o.z - cr.z) < R + 4) place.splice(i, 1); }
    for (const arr of [fences, parked, trees, props]) for (let i = arr.length - 1; i >= 0; i--) { const f = arr[i]; if (Math.hypot(f.x - cr.x, f.z - cr.z) < R) arr.splice(i, 1); }
    for (let i = objs.length - 1; i >= 0; i--) if (Math.hypot(objs[i].x - cr.x, objs[i].z - cr.z) < R) objs.splice(i, 1);
    occupied.push([cr.x - R, cr.x + R, cr.z - R, cr.z + R]);
  }
  for (let t of objs) {
    const info = assets.models.get(t.m); if (!info) continue;
    const sz = info.size, rr = t.r ?? Math.max(sz.x, sz.z) / 2 * 0.85;
    if (t.m !== 'pf_torii') { const side = t.face === 'E' || t.face === 'W', p = nudgeRect(t.x, t.z, (side ? sz.z : sz.x) / 2, (side ? sz.x : sz.z) / 2); if (!p) continue; t = { ...t, x: p[0], z: p[1] }; }
    clearRectPre([t.x - rr - 1, t.x + rr + 1, t.z - rr - 1, t.z + rr + 1]);
    const kind = SPEC[t.m];
    const extra = (t.m === 'pf_dump' || t.m === 'pf_excav') ? { mass: 30, breakSpeed: 6, value: 3500, label: '重機' } : t.m.startsWith('pf_cont') ? { mass: 18, breakSpeed: 4, value: 300, label: 'コンテナ' } : t.m === 'pf_snowman' ? { mass: 2, breakSpeed: 0.5, value: 20, label: '雪だるま' } : t.m.startsWith('pf_hut') ? { mass: 6, breakSpeed: 2, value: 400, label: '釣り小屋' } : t.m === 'pf_torii' ? { label: '鳥居', value: 9000 } : t.m === 'pf_shrine' ? { label: '神社', value: 30000 } : t.m === 'pf_station' ? { label: '駅舎' } : {};
    const o = addModel(t.m, t.x, t.z, t.face || 'S', { ...extra, ...(t.opts || {}) });
    if (o && (kind === 'rock' || kind === 'bumper' || kind === 'wtower' || t.m === 'pf_snowman' || t.m === 'pf_kamakura')) { o.r = rr; delete o.x0; delete o.x1; delete o.z0; delete o.z1; }
  }

  // ---------- 自宅（ゴール）用に敷地を空ける ----------
  const H = def.home;
  const homeLot = [H.x - 7, H.x + 7, H.z - 8, H.z + 7.5];
  const clearRect = (r, pad = 0) => {
    for (let i = place.length - 1; i >= 0; i--) { const o = place[i].o; if (o.x1 > r[0] - pad && o.x0 < r[1] + pad && o.z1 > r[2] - pad && o.z0 < r[3] + pad) place.splice(i, 1); }
    for (const arr of [fences, parked, trees, props]) for (let i = arr.length - 1; i >= 0; i--) { const f = arr[i]; if (f.x > r[0] - pad && f.x < r[1] + pad && f.z > r[2] - pad && f.z < r[3] + pad) arr.splice(i, 1); }
  };
  clearRect(homeLot, 0.5);

  // 道路・線路にはみ出した建物は置かない
  for (let i = place.length - 1; i >= 0; i--) {
    const o = place[i].o, x0 = o.x0 ?? o.x - (o.r || 0), x1 = o.x1 ?? o.x + (o.r || 0), z0 = o.z0 ?? o.z - (o.r || 0), z1 = o.z1 ?? o.z + (o.r || 0);
    if (blockRects.some(b => x0 < b[1] - 0.6 && x1 > b[0] + 0.6 && z0 < b[3] - 0.6 && z1 > b[2] + 0.6)) place.splice(i, 1);
  }
  // ---------- 電柱・カーブミラー（道路の端） ----------
  for (const r of def.roads) {
    const vertical = r.z1 - r.z0 > r.x1 - r.x0;
    const len = vertical ? r.z1 - r.z0 : r.x1 - r.x0;
    for (let s = 6; s < len - 4; s += 24) {
      const side = Math.floor(s / 24) % 2 ? 1 : -1;
      const off = (vertical ? (r.x1 - r.x0) : (r.z1 - r.z0)) / 2 - 0.5;
      const px = vertical ? (r.x0 + r.x1) / 2 + side * off : r.x0 + s, pz = vertical ? r.z0 + s : (r.z0 + r.z1) / 2 + side * off;
      if (def.roads.some(o => o !== r && px > o.x0 - 1 && px < o.x1 + 1 && pz > o.z0 - 1 && pz < o.z1 + 1)) continue;
      if (waterRaw(px, pz, 3) || onTrack(px, pz, 2) || onHighway(px, pz)) continue;
      if (def.corridor && distToRoute(px, pz, def.corridor.pts) > def.corridor.w) continue;
      props.push({ id: TEVY.pole, x: px, z: pz, ang: vertical ? 0 : Math.PI / 2, r: 0.4, kind: 'pole' });
    }
  }
  // 交差点のカーブミラー
  for (const a of def.roads) for (const b of def.roads) {
    if (a === b) continue;
    const av = a.z1 - a.z0 > a.x1 - a.x0, bv = b.z1 - b.z0 > b.x1 - b.x0;
    if (!av || bv) continue;
    if (a.x0 < b.x1 && a.x1 > b.x0 && b.z0 < a.z1 && b.z1 > a.z0 && !a.main) {
      props.push({ id: TEVY.mirror, x: a.x1 + 0.6, z: b.z0 - 0.6, ang: -Math.PI * 0.75, r: 0.3, kind: 'mirror' });
    }
  }
  clearRect(homeLot, 0.5);

  // 公園の木（水・ジャンプ台・山頂付近を避ける）
  for (const pk of def.parks || []) {
    const n = Math.round((pk[1] - pk[0]) * (pk[3] - pk[2]) / 160);
    for (let i = 0; i < n; i++) {
      const x = pk[0] + 3 + rnd() * (pk[1] - pk[0] - 6), z = pk[2] + 3 + rnd() * (pk[3] - pk[2] - 6);
      if (waterRaw(x, z, 4) || rampH(x, z) > 0 || ramps.some(r => Math.hypot(x - r.x, z - r.z) < r.len + r.w)) continue;
      trees.push({ x, z, s: 0.8 + rnd() * 0.6 });
    }
  }
  // ---------- 描画バッチとワールドへの登録 ----------
  // 64m四方のタイルごとにまとめ描画 → 画面外のタイルは描かない
  const TILE = 120;
  const tkey = (id, x, z) => `${id}|${Math.floor(x / TILE)}|${Math.floor(z / TILE)}`;
  const batches = new Map();
  const counts = new Map();
  const bump = (k) => counts.set(k, (counts.get(k) || 0) + 1);
  for (const p of place) bump(tkey(p.id, p.o.x, p.o.z));
  for (const p of props) bump(p.id + '|all');
  for (const p of parked) bump(tkey(p.id, p.x, p.z));
  const trafficCars = [];
  const carPool = [TEVY.kei, TEVY.sedan, TEVY.dvan, TEVY.kei, TEVY.sedan, TEVY.truck];
  let ci = 0;
  const lanes = [...def.traffic];
  for (const q of highways) if (q.cars) for (const sv of [-1, 1]) { const v = sv * q.w / 4, fw = sv > 0; const ax = q.x - q.dz * v, az = q.z + q.dx * v, bx = ax + q.dx * q.len, bz = az + q.dz * q.len; lanes.push(fw ? { x0: ax, z0: az, x1: bx, z1: bz, n: q.cars, v: q.carV || 22, hw: true } : { x0: bx, z0: bz, x1: ax, z1: az, n: q.cars, v: q.carV || 22, hw: true }); }
  for (const t of lanes) for (let i = 0; i < t.n; i++) { const id = carPool[ci++ % carPool.length]; trafficCars.push({ id, lane: t, i }); bump(id + '|traffic'); }
  // 背景（当たり判定なしの遠景ビル）
  const backdrop = [];
  const bdIds = [KOBO.mansion, KOBO.office, KOBO.tenant, KOBO.mansion];
  for (let i = 0; i < 14; i++) {
    const side = i % 4, t = Math.floor(i / 4) / 3.5 + rnd() * 0.1;
    const id = bdIds[i % bdIds.length];
    let x, z, face;
    if (side === 0) { x = bx0 + (bx1 - bx0) * t; z = bz0 - 35 - rnd() * 20; face = 'S'; }
    else if (side === 1) { x = bx0 + (bx1 - bx0) * t; z = bz1 + 35 + rnd() * 20; face = 'N'; }
    else if (side === 2) { x = bx0 - 35 - rnd() * 20; z = bz0 + (bz1 - bz0) * t; face = 'E'; }
    else { x = bx1 + 35 + rnd() * 20; z = bz0 + (bz1 - bz0) * t; face = 'W'; }
    backdrop.push({ id, m: new THREE.Matrix4().makeRotationY(FACE[face]).multiply(new THREE.Matrix4().makeScale(1, 1 + rnd() * 0.8, 1)).setPosition(x, 0, z) });
    bump(id + '|bd');
  }
  for (const [k, n] of counts) {
    const id = k.split('|')[0];
    const b = assets.createBatch(scene, id, n + 1, { color: /van|sedan|truck|minivan|tb_/.test(id), shadow: !k.endsWith('|bd') });
    if (b) { b.dynamic = k.endsWith('|traffic') || k.endsWith('|all'); batches.set(k, b); }
  }
  const batchFor = (id, x, z) => batches.get(tkey(id, x, z));
  for (const p of place) {
    const b = batchFor(p.id, p.o.x, p.o.z); if (!b) continue;
    p.o.batch = b; p.o.index = b.add(p.matrix);
    world.add(p.o);
  }
  for (const p of backdrop) { const b = batches.get(p.id + '|bd'); if (b) b.add(p.m); }
  for (const p of props) {
    const b = batches.get(p.id + '|all'); if (!b) continue;
    const m = new THREE.Matrix4().makeRotationY(p.ang).setPosition(p.x, gY(p.x, p.z), p.z);
    const o = { kind: p.kind, x: p.x, z: p.z, r: p.r, breakable: true, mass: p.kind === 'pole' ? 1 : 0.8, breakSpeed: 0.5, value: VALUE[p.kind] || 50, batch: b, matrix: m, label: p.kind === 'pole' ? '電柱' : p.kind === 'vend' ? '自販機' : 'ミラー', h: b.info.size.y };
    o.index = b.add(m); world.add(o);
  }
  const carColors = [0xffffff, 0xd9d9d9, 0x2c3e50, 0xc0392b, 0xf1c40f, 0x7f8c8d, 0x1abc9c, 0xeeeeee];
  const tint = new THREE.Color();
  for (const p of parked) {
    const b = batchFor(p.id, p.x, p.z); if (!b) continue;
    const m = new THREE.Matrix4().makeRotationY(p.ang).setPosition(p.x, gY(p.x, p.z), p.z);
    const o = { kind: 'car', x: p.x, z: p.z, r: 1.8, breakable: true, mass: 5, breakSpeed: 0.3, value: VALUE.car, batch: b, matrix: m, label: '車', h: b.info.size.y, colorIdx: 0 };
    o.index = b.add(m); o.colorIdx = (o.index * 3 + Math.floor(p.x)) & 7; b.tint(o.index, tint.setHex(carColors[o.colorIdx])); world.add(o);
  }
  // 静止物のタイルは境界球を計算して画面外を省く（飛んでいく物のぶん余裕を持たせる）
  for (const [k, b] of batches) { if (b.dynamic) continue; b.mesh.computeBoundingSphere(); b.mesh.boundingSphere.radius += k.endsWith('|bd') ? 40 : 28; b.mesh.frustumCulled = true; }
  // 走る車
  const movers = [];
  for (const c of trafficCars) {
    const b = batches.get(c.id + '|traffic'); if (!b) continue;
    const L = c.lane, len = Math.hypot(L.x1 - L.x0, L.z1 - L.z0);
    const o = { kind: 'car', mover: true, lane: L, len, s: (c.i / L.n) * len + rnd() * 12, v: L.v * (0.85 + rnd() * 0.3), x: L.x0, z: L.z0, r: 1.9, breakable: true, mass: 5, breakSpeed: 0.3, value: VALUE.car, batch: b, matrix: new THREE.Matrix4(), label: '車', h: b.info.size.y, ang: Math.atan2(L.x1 - L.x0, L.z1 - L.z0) };
    o.index = b.add(o.matrix); o.colorIdx = (o.index + 3) & 7; b.tint(o.index, tint.setHex(carColors[o.colorIdx]));
    world.add(o); movers.push(o);
  }
  const placeMover = (o) => {
    const t = (o.s % o.len) / o.len, L = o.lane;
    o.x = L.x0 + (L.x1 - L.x0) * t; o.z = L.z0 + (L.z1 - L.z0) * t;
    const yy = L.hw ? world.height(o.x, o.z) : gY(o.x, o.z); o.baseY = yy;
    o.matrix.makeRotationY(o.ang).setPosition(o.x, yy, o.z);
    o.batch.set(o.index, o.matrix);
  };
  movers.forEach(placeMover);

  // 塀（1描画）
  const fenceMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), fences.length + 4);
  fenceMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array((fences.length + 4) * 3).fill(1), 3);
  fenceMesh.castShadow = true; fenceMesh.receiveShadow = true; fenceMesh.frustumCulled = false;
  const fenceBatch = { info: { size: new THREE.Vector3(1, 1.2, 1) }, mesh: fenceMesh, set(i, m) { fenceMesh.setMatrixAt(i, m); fenceMesh.instanceMatrix.needsUpdate = true; }, hide(i) { fenceMesh.setMatrixAt(i, ZERO); fenceMesh.instanceMatrix.needsUpdate = true; } };
  fences.forEach((f, i) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(f.x, f.h / 2 + gY(f.x, f.z), f.z), new THREE.Quaternion(), new THREE.Vector3(f.w, f.h, f.d));
    fenceMesh.setMatrixAt(i, m); fenceMesh.setColorAt(i, tint.setHex(f.col));
    world.add({ kind: 'fence', x0: f.x - f.w / 2, x1: f.x + f.w / 2, z0: f.z - f.d / 2, z1: f.z + f.d / 2, x: f.x, z: f.z, breakable: true, mass: 0.35, breakSpeed: 0.5, value: VALUE.fence, batch: fenceBatch, index: i, matrix: m, color: f.col, w: f.w, d: f.d, h: f.h, label: '塀' });
  });
  fenceMesh.count = fences.length; scene.add(fenceMesh);
  // 木
  const treeMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: THEMES[def.theme || 'town'].tree, flatShading: true }), trees.length + 1);
  const trunkMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.25, 1, 5), new THREE.MeshLambertMaterial({ color: 0x6c5640 }), trees.length + 1);
  treeMesh.castShadow = trunkMesh.castShadow = true; treeMesh.frustumCulled = trunkMesh.frustumCulled = false;
  const trunkM = [];
  const treeBatch = { info: { size: new THREE.Vector3(2, 4, 2) }, set(i, m, restore) { treeMesh.setMatrixAt(i, m); trunkMesh.setMatrixAt(i, restore === false ? ZERO : trunkM[i]); treeMesh.instanceMatrix.needsUpdate = trunkMesh.instanceMatrix.needsUpdate = true; }, hide(i) { treeMesh.setMatrixAt(i, ZERO); trunkMesh.setMatrixAt(i, ZERO); treeMesh.instanceMatrix.needsUpdate = trunkMesh.instanceMatrix.needsUpdate = true; } };
  trees.forEach((t, i) => {
    const by = world.height(t.x, t.z);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(t.x, by + 3.2 * t.s, t.z), new THREE.Quaternion(), new THREE.Vector3(1.7 * t.s, 2.2 * t.s, 1.7 * t.s));
    trunkM[i] = new THREE.Matrix4().compose(new THREE.Vector3(t.x, by + 1.0 * t.s, t.z), new THREE.Quaternion(), new THREE.Vector3(1, 2 * t.s, 1));
    treeBatch.set(i, m);
    world.add({ kind: 'tree', x: t.x, z: t.z, r: 0.9, breakable: true, mass: 1.5, breakSpeed: 0.5, value: VALUE.tree, batch: treeBatch, index: i, matrix: m, label: '庭木', h: 4 });
  });
  treeMesh.count = trunkMesh.count = trees.length; scene.add(treeMesh, trunkMesh);

  // ---------- 地面（道路・歩道・敷地をキャンバスに描く） ----------
  const PPM = 3, gw = bx1 - bx0 + 120, gh = bz1 - bz0 + 120, ox = bx0 - 60, oz = bz0 - 60;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(gw * PPM); cv.height = Math.ceil(gh * PPM);
  const g = cv.getContext('2d');
  const R = (x0, x1, z0, z1, c) => { g.fillStyle = c; g.fillRect((x0 - ox) * PPM, (z0 - oz) * PPM, (x1 - x0) * PPM, (z1 - z0) * PPM); };
  const TH = THEMES[def.theme || 'town'];
  R(ox, ox + gw, oz, oz + gh, TH.base);
  for (let i = 0; i < 4000; i++) { g.fillStyle = ['#7d9162', '#91a374', '#7a8a5c'][i % 3]; g.fillRect(Math.random() * cv.width, Math.random() * cv.height, 2, 2); }
  // 田んぼ（道筋の外）
  const gstyle = def.ground || 'paddy';
  if (gstyle === 'paddy') for (let x = bx0 - 60; x < bx1 + 60; x += 24) for (let z = bz0 - 60; z < bz1 + 60; z += 34) {
    const k = (Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    R(x + 0.8, x + 23.2, z + 0.8, z + 33.2, k > 0.3 ? TH.f1 : k > -0.2 ? TH.f2 : TH.f3);
  }
  else if (gstyle === 'dirt') { R(ox, ox + gw, oz, oz + gh, '#a8977a'); for (let i = 0; i < 1400; i++) { g.fillStyle = ['#9c8a6c', '#b4a386', '#8f7e62', '#a59276'][i % 4]; g.globalAlpha = 0.6; g.beginPath(); g.arc(Math.random() * cv.width, Math.random() * cv.height, (3 + Math.random() * 14) * PPM, 0, 7); g.fill(); } g.globalAlpha = 1; for (let i = 0; i < 160; i++) { g.strokeStyle = '#8a7658'; g.lineWidth = 2; g.beginPath(); const x = Math.random() * cv.width, y = Math.random() * cv.height; g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 120, y + (Math.random() - .5) * 120); g.stroke(); } }
  else if (gstyle === 'concrete') { R(ox, ox + gw, oz, oz + gh, '#a7a69e'); for (let x = bx0 - 60; x < bx1 + 60; x += 20) R(x, x + 0.3, oz, oz + gh, '#9b9a92'); for (let z = bz0 - 60; z < bz1 + 60; z += 20) R(ox, ox + gw, z, z + 0.3, '#9b9a92'); }
  else for (let i = 0; i < 900; i++) { g.fillStyle = [TH.f1, TH.f2, TH.f3][i % 3]; g.globalAlpha = 0.5; g.beginPath(); g.arc(Math.random() * cv.width, Math.random() * cv.height, (8 + Math.random() * 22) * PPM, 0, 7); g.fill(); g.globalAlpha = 1; }
  // 山の地肌（森の緑。高さの色は頂点の色で付ける）
  for (const m of mountains) { const rr = m.prof[m.prof.length - 1][0]; g.fillStyle = TH.mtn || '#6f8a4e'; g.beginPath(); g.ellipse((m.x - ox) * PPM, (m.z - oz) * PPM, rr * (m.sx || 1) * 1.15 * PPM, rr * (m.sz || 1) * 1.15 * PPM, 0, 0, 7); g.fill(); for (let i = 0; i < 260; i++) { const a = Math.random() * 6.28, r0 = Math.sqrt(Math.random()) * rr; g.fillStyle = ['#5f7a44', '#7c9358', '#8a8a62', '#6b7f4c'][i % 4]; g.beginPath(); g.arc((m.x + Math.cos(a) * r0 * (m.sx || 1) - ox) * PPM, (m.z + Math.sin(a) * r0 * (m.sz || 1) - oz) * PPM, (4 + Math.random() * 9) * PPM, 0, 7); g.fill(); } }
  // 街の敷地（道筋に沿った帯）
  // 家の建つ街区だけ敷地の色に（道筋から外れた所は田んぼのまま）
  for (const [x0, x1, z0, z1] of lotRects) R(x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5, TH.lot || '#b9b6a8');
  for (const k of def.keepOut || []) R(k[0], k[1], k[2], k[3], '#b9b6a8');
  R(H.x - 8, H.x + 8, H.z - 9, H.z + 8, '#b9b6a8');
  for (let i = 0; i < 12000; i++) { const x = bx0 + Math.random() * (bx1 - bx0), z = bz0 + Math.random() * (bz1 - bz0); if (def.corridor && distToRoute(x, z, def.corridor.pts) > def.corridor.w + 6) continue; g.fillStyle = ['#aeab9d', '#c3c0b2', '#a7a597'][i % 3]; g.fillRect((x - ox) * PPM, (z - oz) * PPM, 2, 2); }
  // 路面凍結：道の上に青白い氷の膜とつやの筋
  for (const k of def.icy || []) {
    g.globalAlpha = 0.85; R(k[0], k[1], k[2], k[3], '#cfe4ef'); g.globalAlpha = 1;
    for (let i = 0; i < (k[1] - k[0]) * (k[3] - k[2]) / 40; i++) { const x = k[0] + Math.random() * (k[1] - k[0]), z = k[2] + Math.random() * (k[3] - k[2]); g.fillStyle = Math.random() < 0.5 ? '#ffffff' : '#a9cde0'; g.fillRect((x - ox) * PPM, (z - oz) * PPM, (2 + Math.random() * 6) * PPM, 0.4 * PPM); }
  }
  for (const d of decals) {
    if (def.inTown && !def.inTown((d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2)) continue;
    if (def.corridor && distToRoute((d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2, def.corridor.pts) > def.corridor.w) continue; R(d.x0, d.x1, d.z0, d.z1, d.c); if (d.park) for (let i = 0; i < 6; i++) { g.fillStyle = '#7f9462'; g.beginPath(); g.arc((d.x0 + (d.x1 - d.x0) * Math.random() - ox) * PPM, (d.z0 + (d.z1 - d.z0) * Math.random() - oz) * PPM, 10, 0, 7); g.fill(); } }
  // 校庭
  if (def.keepOut) for (const k of def.keepOut) { R(k[0], k[1], k[2], k[3], '#a29f94'); }
  for (const k of def.parks || []) { R(k[0], k[1], k[2], k[3], '#7f9a5e'); for (let i = 0; i < 60; i++) { g.fillStyle = ['#8aa868', '#748f55', '#93ad70'][i % 3]; g.beginPath(); g.arc((k[0] + (k[1] - k[0]) * Math.random() - ox) * PPM, (k[2] + (k[3] - k[2]) * Math.random() - oz) * PPM, 6 + Math.random() * 10, 0, 7); g.fill(); } }
  // 山の土肌（高いところほど茶色）
  for (const q of hills) { const gr = g.createRadialGradient((q.x - ox) * PPM, (q.z - oz) * PPM, 0, (q.x - ox) * PPM, (q.z - oz) * PPM, q.s * 1.6 * PPM); const pit = q.h < 0, dirt = def.ground === 'dirt'; gr.addColorStop(0, pit ? 'rgba(92,72,50,0.95)' : 'rgba(150,120,80,0.75)'); gr.addColorStop(0.5, pit ? 'rgba(120,96,68,0.7)' : dirt ? 'rgba(160,136,100,0.4)' : 'rgba(120,140,80,0.35)'); gr.addColorStop(1, pit || dirt ? 'rgba(150,130,100,0)' : 'rgba(120,140,80,0)'); g.fillStyle = gr; g.beginPath(); g.arc((q.x - ox) * PPM, (q.z - oz) * PPM, q.s * 1.6 * PPM, 0, 7); g.fill(); }
  // 川と湖：護岸（コンクリ）→ 水
  const pathRiver = (r, extra) => { g.beginPath(); r.pts.forEach(([x, z], i) => i ? g.lineTo((x - ox) * PPM, (z - oz) * PPM) : g.moveTo((x - ox) * PPM, (z - oz) * PPM)); g.lineWidth = (r.w + extra) * 2 * PPM; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  const pathLake = (l, extra) => { g.beginPath(); g.ellipse((l.x - ox) * PPM, (l.z - oz) * PPM, (l.rx + extra) * PPM, (l.rz + extra) * PPM, 0, 0, 7); g.fill(); };
  g.strokeStyle = g.fillStyle = '#a9a89c'; for (const r of rivers) pathRiver(r, 3); for (const l of lakes) pathLake(l, 2.5);
  g.strokeStyle = g.fillStyle = '#7d9a63'; for (const r of rivers) pathRiver(r, 1.6);
  g.strokeStyle = g.fillStyle = '#3e6a7a'; for (const r of rivers) pathRiver(r, 0); for (const l of lakes) if (!l.frozen) pathLake(l, 0);
  for (const q of islands) { g.fillStyle = '#d8cfa8'; g.beginPath(); g.arc((q.x - ox) * PPM, (q.z - oz) * PPM, q.r * PPM, 0, 7); g.fill(); g.fillStyle = TH.f1; g.beginPath(); g.arc((q.x - ox) * PPM, (q.z - oz) * PPM, (q.r - 7) * PPM, 0, 7); g.fill(); }
  g.fillStyle = '#cfe4ee'; for (const l of lakes) if (l.frozen) { pathLake(l, 0); g.strokeStyle = '#eef7fb'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r0 = Math.random(); g.beginPath(); g.moveTo((l.x + Math.cos(a) * l.rx * r0 - ox) * PPM, (l.z + Math.sin(a) * l.rz * r0 - oz) * PPM); g.lineTo((l.x + Math.cos(a + 0.3) * l.rx * Math.min(1, r0 + 0.2) - ox) * PPM, (l.z + Math.sin(a + 0.3) * l.rz * Math.min(1, r0 + 0.2) - oz) * PPM); g.stroke(); } g.fillStyle = '#cfe4ee'; }
  for (const l of lakes) for (const q of l.holes || []) { g.fillStyle = '#eef6fa'; g.beginPath(); g.arc((q.x - ox) * PPM, (q.z - oz) * PPM, (q.r + 1.5) * PPM, 0, 7); g.fill(); g.fillStyle = '#2f5a6a'; g.beginPath(); g.arc((q.x - ox) * PPM, (q.z - oz) * PPM, q.r * PPM, 0, 7); g.fill(); }
  // 雪の吹きだまり・コンベア・バネ台
  for (const d of drifts) { const gr = g.createRadialGradient((d.x - ox) * PPM, (d.z - oz) * PPM, 0, (d.x - ox) * PPM, (d.z - oz) * PPM, d.r * PPM); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc((d.x - ox) * PPM, (d.z - oz) * PPM, d.r * PPM, 0, 7); g.fill(); }
  for (const c of convs) { R(c.x0, c.x1, c.z0, c.z1, '#3b3f42'); R(c.x0, c.x1, c.z0, c.z0 + 0.5, '#f2c23a'); R(c.x0, c.x1, c.z1 - 0.5, c.z1, '#f2c23a'); if (c.dx) { R(c.x0, c.x0 + 0.5, c.z0, c.z1, '#f2c23a'); R(c.x1 - 0.5, c.x1, c.z0, c.z1, '#f2c23a'); } }
  // 歩道 → 車道
  for (const r of def.roads) R(r.x0, r.x1, r.z0, r.z1, r.walk ? '#c9c7bd' : '#5b6266');
  for (const r of def.roads) {
    const vertical = r.z1 - r.z0 > r.x1 - r.x0, w = r.walk || 0;
    if (vertical) R(r.x0 + w, r.x1 - w, r.z0, r.z1, '#555c61'); else R(r.x0, r.x1, r.z0 + w, r.z1 - w, '#555c61');
  }
  for (const r of def.roads) { // 交差点では歩道を消す
    for (const o of def.roads) { if (o === r) continue; const ix0 = Math.max(r.x0, o.x0), ix1 = Math.min(r.x1, o.x1), iz0 = Math.max(r.z0, o.z0), iz1 = Math.min(r.z1, o.z1); if (ix0 < ix1 && iz0 < iz1) R(ix0, ix1, iz0, iz1, '#555c61'); }
  }
  // 白線
  g.fillStyle = '#e8e4d4';
  for (const r of def.roads) {
    const vertical = r.z1 - r.z0 > r.x1 - r.x0, w = r.walk || 0;
    const inter = (x, z) => def.roads.some(o => o !== r && x > o.x0 - 2 && x < o.x1 + 2 && z > o.z0 - 2 && z < o.z1 + 2);
    if (vertical) {
      const cx = (r.x0 + r.x1) / 2;
      for (let z = r.z0; z < r.z1; z += 1) {
        if (inter(cx, z)) continue;
        if (r.main && Math.floor(z / 3) % 2) R(cx - 0.08, cx + 0.08, z, z + 1, '#f0ead6');
        R(r.x0 + w + 0.4, r.x0 + w + 0.55, z, z + 1, '#e8e4d4'); R(r.x1 - w - 0.55, r.x1 - w - 0.4, z, z + 1, '#e8e4d4');
      }
    } else {
      const cz = (r.z0 + r.z1) / 2;
      for (let x = r.x0; x < r.x1; x += 1) {
        if (inter(x, cz)) continue;
        if (r.main && Math.floor(x / 3) % 2) R(x, x + 1, cz - 0.08, cz + 0.08, '#f0ead6');
        R(x, x + 1, r.z0 + w + 0.4, r.z0 + w + 0.55, '#e8e4d4'); R(x, x + 1, r.z1 - w - 0.55, r.z1 - w - 0.4, '#e8e4d4');
      }
    }
    // 「止まれ」線
    if (!r.main) for (const o of def.roads) if (o.main && o !== r) {
      if (vertical && r.x0 >= o.x0 - 1 && r.x1 <= o.x1 + 1) continue;
      if (vertical) { if (o.z0 > r.z0 && o.z0 < r.z1) R(r.x0, r.x1, o.z0 - 1.6, o.z0 - 1.2, '#efe9d6'); if (o.z1 > r.z0 && o.z1 < r.z1) R(r.x0, r.x1, o.z1 + 1.2, o.z1 + 1.6, '#efe9d6'); }
    }
  }
  // 横断歩道（大通りの交差点手前）
  for (const r of def.roads) if (r.main) for (const o of def.roads) {
    if (o === r) continue;
    const vertical = r.z1 - r.z0 > r.x1 - r.x0;
    if (vertical) { for (const zz of [o.z0 - 3.5, o.z1 + 0.5]) if (zz > r.z0 && zz < r.z1 - 3 && o.x0 < r.x0 && o.x1 > r.x1 - 1) for (let x = r.x0 + (r.walk || 0); x < r.x1 - (r.walk || 0) - 0.4; x += 1.2) R(x, x + 0.6, zz, zz + 3, '#ece8da'); }
    else { for (const xx of [o.x0 - 3.5, o.x1 + 0.5]) if (xx > r.x0 && xx < r.x1 - 3 && o.z0 < r.z0 && o.z1 > r.z1 - 1) for (let z = r.z0 + (r.walk || 0); z < r.z1 - (r.walk || 0) - 0.4; z += 1.2) R(xx, xx + 3, z, z + 0.6, '#ece8da'); }
  }
  // 線路（バラスト・枕木・レール）と踏切
  for (const t of trains) {
    if (t.axis === 'z') {
      R(t.x - 3.2, t.x + 3.2, bz0 - 60, bz1 + 60, '#8f8b82');
      for (let z = bz0 - 60; z < bz1 + 60; z += 1.2) R(t.x - 2, t.x + 2, z, z + 0.5, '#6b5a48');
      R(t.x - 0.85, t.x - 0.65, bz0 - 60, bz1 + 60, '#4a4d50'); R(t.x + 0.65, t.x + 0.85, bz0 - 60, bz1 + 60, '#4a4d50');
      for (const r of def.roads) if (r.x0 < t.x - 3 && r.x1 > t.x + 3) { R(t.x - 3.2, t.x + 3.2, r.z0, r.z1, '#666b6e'); R(t.x - 0.85, t.x - 0.65, r.z0, r.z1, '#3d4042'); R(t.x + 0.65, t.x + 0.85, r.z0, r.z1, '#3d4042'); for (let z = r.z0; z < r.z1; z += 1) { R(t.x - 3.6, t.x - 3.2, z, z + 0.5, z % 2 < 1 ? '#f2c23a' : '#222'); R(t.x + 3.2, t.x + 3.6, z, z + 0.5, z % 2 < 1 ? '#f2c23a' : '#222'); } }
      continue;
    }
    R(bx0 - 60, bx1 + 60, t.z - 3.2, t.z + 3.2, '#8f8b82');
    for (let x = bx0 - 60; x < bx1 + 60; x += 1.2) R(x, x + 0.5, t.z - 2, t.z + 2, '#6b5a48');
    R(bx0 - 60, bx1 + 60, t.z - 0.85, t.z - 0.65, '#4a4d50'); R(bx0 - 60, bx1 + 60, t.z + 0.65, t.z + 0.85, '#4a4d50');
    for (const r of def.roads) if (r.z0 < t.z - 3 && r.z1 > t.z + 3) { R(r.x0, r.x1, t.z - 3.2, t.z + 3.2, '#666b6e'); R(r.x0, r.x1, t.z - 0.85, t.z - 0.65, '#3d4042'); R(r.x0, r.x1, t.z + 0.65, t.z + 0.85, '#3d4042'); for (let x = r.x0; x < r.x1; x += 1) { R(x, x + 0.5, t.z - 3.6, t.z - 3.2, x % 2 < 1 ? '#f2c23a' : '#222'); R(x, x + 0.5, t.z + 3.2, t.z + 3.6, x % 2 < 1 ? '#f2c23a' : '#222'); } }
  }
  for (const q of highways) { const xs = [q.x, q.x + q.dx * q.len], zs = [q.z, q.z + q.dz * q.len], e = q.w / 2 + 1; R(Math.min(...xs) - e, Math.max(...xs) + e, Math.min(...zs) - e, Math.max(...zs) + e, '#a9a79e'); }
  // 橋の欄干
  if (rivers.length || lakes.length) for (const r of def.roads) {
    const vertical = r.z1 - r.z0 > r.x1 - r.x0;
    const len = vertical ? r.z1 - r.z0 : r.x1 - r.x0;
    for (let t = 0; t < len; t += 0.5) {
      const x = vertical ? (r.x0 + r.x1) / 2 : r.x0 + t, z = vertical ? r.z0 + t : (r.z0 + r.z1) / 2;
      if (!waterRaw(x, z, 1)) continue;
      if (vertical) { R(r.x0, r.x0 + 0.5, z, z + 0.5, '#e8e6dc'); R(r.x1 - 0.5, r.x1, z, z + 0.5, '#e8e6dc'); }
      else { R(x, x + 0.5, r.z0, r.z0 + 0.5, '#e8e6dc'); R(x, x + 0.5, r.z1 - 0.5, r.z1, '#e8e6dc'); }
    }
  }
  // ジャンプ台の前の矢印
  for (const r of ramps) { g.fillStyle = '#ffd36a'; for (let k = 1; k <= 3; k++) { const cx = r.x - r.dx * (4 + k * 5), cz = r.z - r.dz * (4 + k * 5); g.beginPath(); g.moveTo((cx + r.dx * 2 - ox) * PPM, (cz + r.dz * 2 - oz) * PPM); g.lineTo((cx - r.dz * 2.5 - ox) * PPM, (cz + r.dx * 2.5 - oz) * PPM); g.lineTo((cx + r.dz * 2.5 - ox) * PPM, (cz - r.dx * 2.5 - oz) * PPM); g.fill(); } }
  // ゴールの目印（玄関前の円）
  const doorX = H.x, doorZ = H.z + 9.5;
  g.strokeStyle = '#ffd36a'; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.arc((doorX - ox) * PPM, (doorZ - oz) * PPM, 10 * PPM, 0, 7); g.stroke(); g.setLineDash([]);
  const gtex = new THREE.CanvasTexture(cv); gtex.colorSpace = THREE.SRGBColorSpace; gtex.magFilter = THREE.NearestFilter; gtex.minFilter = THREE.LinearMipmapLinearFilter; gtex.anisotropy = 4;
  let gg;
  if (terrainOn) { // 山・坂のあるコースは地面を細かく割って持ち上げる
    gg = new THREE.PlaneGeometry(gw, gh, Math.round(gw / 3), Math.round(gh / 3)); gg.rotateX(-Math.PI / 2);
    const pa = gg.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, hillH(pa.getX(i) + ox + gw / 2, pa.getZ(i) + oz + gh / 2));
    gg.computeVertexNormals();
    if (mountains.length) { // 高さと傾きで色づけ：森 → 岩肌 → 雪（段の平らな所は明るい草）
      const nm = gg.attributes.normal, col = new Float32Array(pa.count * 3), snow = def.snowLine ?? 999;
      for (let i = 0; i < pa.count; i++) {
        const y = pa.getY(i), ny = nm.getY(i), steep = 1 - ny;
        let r = 1, gg2 = 1, b = 1;
        if (y > 2) {
          const k = Math.min(1, y / 70);
          r = 0.86 - 0.16 * k; gg2 = 0.9 - 0.14 * k; b = 0.8 - 0.16 * k;
          if (steep > 0.08) { const t = Math.min(1, (steep - 0.08) * 3); r += (0.98 - r) * t; gg2 += (0.8 - gg2) * t; b += (0.62 - b) * t; }
          if (steep < 0.03 && y > 8) { r = 1.12; gg2 = 1.18; b = 0.92; }
          if (y > snow) { const t = Math.min(1, (y - snow) / 8); r += (1.9 - r) * t; gg2 += (1.9 - gg2) * t; b += (2.1 - b) * t; }
        }
        col[i * 3] = r; col[i * 3 + 1] = gg2; col[i * 3 + 2] = b;
      }
      gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
  } else { gg = new THREE.PlaneGeometry(gw, gh); gg.rotateX(-Math.PI / 2); }
  const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ map: gtex, vertexColors: !!gg.attributes.color }));
  ground.position.set(ox + gw / 2, 0, oz + gh / 2); ground.receiveShadow = true;
  scene.add(ground);
  // 遠くの地面（地平線まで）。ちらつき防止のため十分に下げる
  const far = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshLambertMaterial({ color: 0x7f9566 }));
  far.rotation.x = -Math.PI / 2; far.position.y = Math.min(-1.5, Math.min(0, ...hills.map(q => q.h)) - 3); scene.add(far);
  // 水面（ゆらめき）
  let waterMat = null;
  if (rivers.length || lakes.some(l => !l.frozen || l.holes)) {
    const mc = document.createElement('canvas'); const MP = 1; mc.width = Math.ceil(gw * MP); mc.height = Math.ceil(gh * MP);
    const mg = mc.getContext('2d'); mg.fillStyle = '#000'; mg.fillRect(0, 0, mc.width, mc.height);
    mg.strokeStyle = mg.fillStyle = '#fff';
    for (const r of rivers) { mg.beginPath(); r.pts.forEach(([x, z], i) => i ? mg.lineTo((x - ox) * MP, (z - oz) * MP) : mg.moveTo((x - ox) * MP, (z - oz) * MP)); mg.lineWidth = r.w * 2 * MP; mg.lineCap = 'round'; mg.lineJoin = 'round'; mg.stroke(); }
    for (const l of lakes) if (!l.frozen) { mg.beginPath(); mg.ellipse((l.x - ox) * MP, (l.z - oz) * MP, l.rx * MP, l.rz * MP, 0, 0, 7); mg.fill(); }
    for (const l of lakes) for (const q of l.holes || []) { mg.fillStyle = '#fff'; mg.beginPath(); mg.arc((q.x - ox) * MP, (q.z - oz) * MP, q.r * MP, 0, 7); mg.fill(); }
    mg.fillStyle = '#000'; for (const q of islands) { mg.beginPath(); mg.arc((q.x - ox) * MP, (q.z - oz) * MP, q.r * MP, 0, 7); mg.fill(); }
    for (const r of def.roads) mg.fillRect((r.x0 - ox) * MP, (r.z0 - oz) * MP, (r.x1 - r.x0) * MP, (r.z1 - r.z0) * MP);
    const mt = new THREE.CanvasTexture(mc);
    waterMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      uniforms: { uMask: { value: mt }, uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform sampler2D uMask; uniform float uTime; varying vec2 vUv; varying vec3 vW; void main(){ float m=texture2D(uMask,vUv).r; if(m<0.5) discard; float r=sin(vW.x*0.35+uTime*1.3)*sin(vW.z*0.42-uTime*1.1)+sin((vW.x+vW.z)*0.9+uTime*2.0)*0.4; vec3 c=mix(vec3(0.20,0.40,0.50),vec3(0.45,0.66,0.74),smoothstep(0.55,1.2,r)); c=mix(c,vec3(0.92,0.97,1.0),step(1.25,r)); gl_FragColor=vec4(c,0.86); }',
    });
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh).rotateX(-Math.PI / 2), waterMat);
    wm.position.set(ox + gw / 2, 0.06, oz + gh / 2); wm.renderOrder = 1; scene.add(wm);
  }
  // 工事の穴：底の暗い穴＋縁を囲むカラーコーンと「穴あり」の看板
  const PL = (c) => new THREE.MeshLambertMaterial({ color: c });
  const pitSignTex = pits.length ? tex(128, 72, (x) => { x.fillStyle = '#ffd60a'; x.fillRect(0, 0, 128, 72); x.fillStyle = '#16161a'; for (let i = -2; i < 10; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16 + 8, 0); x.lineTo(i * 16 - 4, 12); x.lineTo(i * 16 - 12, 12); x.fill(); x.beginPath(); x.moveTo(i * 16, 60); x.lineTo(i * 16 + 8, 60); x.lineTo(i * 16 - 4, 72); x.lineTo(i * 16 - 12, 72); x.fill(); } x.font = '700 34px "IBM Plex Sans JP", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('穴あり', 64, 37); }) : null;
  for (const q of pits) {
    const yb = gY(q.x, q.z);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(q.r * 0.82, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0e0905 }));
    hole.position.set(q.x, yb + 0.12, q.z); hole.receiveShadow = true; scene.add(hole);
    const lip = new THREE.Mesh(new THREE.RingGeometry(q.r * 0.82, q.r * 0.98, 28).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x4a3524 }));
    lip.position.set(q.x, yb + 0.1, q.z); scene.add(lip);
    const n = Math.max(8, Math.round(q.r * 1.1));
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, cx = q.x + Math.cos(a) * (q.r + 2.2), cz = q.z + Math.sin(a) * (q.r + 2.2), y = gY(cx, cz);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 3, 8), PL(0xff6a1a)); cone.position.set(cx, y + 1.5, cz); cone.castShadow = true; scene.add(cone);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.6, 8), PL(0xffffff)); band.position.set(cx, y + 1.7, cz); scene.add(band);
    }
    const sx = q.x - q.r - 4, sz = q.z + q.r * 0.4, sy = gY(sx, sz);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.6), new THREE.MeshLambertMaterial({ map: pitSignTex, side: THREE.DoubleSide })); sign.position.set(sx, sy + 3.3, sz); sign.rotation.y = 0; scene.add(sign);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.2, 0.25), PL(0x777777)); leg.position.set(sx, sy + 1.6, sz - 0.05); scene.add(leg);
  }
  // ジャンプ台（土の坂と、縞模様の縁）
  for (const r of ramps) {
    const y0 = terrainOn ? gY(r.x, r.z) : 0;
    const P = (u, v, y) => [r.x + r.dx * u - r.dz * v, y + y0, r.z + r.dz * u + r.dx * v];
    const hw = r.w / 2, L = r.len, Hh = r.h;
    const quads = [
      [P(0, -hw, 0.02), P(0, hw, 0.02), P(L, hw, Hh), P(L, -hw, Hh), r.ice ? 0xdfeaf0 : r.road ? 0x6a6f72 : 0x9b7a50],
      [P(L, -hw, Hh), P(L, hw, Hh), P(L, hw, -4), P(L, -hw, -4), r.ice ? 0xb9cdd8 : r.road ? 0x9a9890 : 0x6f5636],
    ];
    const pos = [], col = [];
    const pushTri = (a, b, c, color) => { const cc = new THREE.Color(color); for (const p of [a, b, c]) { pos.push(...p); col.push(cc.r, cc.g, cc.b); } };
    for (const [a, b, c, d, color] of quads) { pushTri(a, b, c, color); pushTri(a, c, d, color); pushTri(a, c, b, color); pushTri(a, d, c, color); }
    for (const sgn of [-1, 1]) { const a = P(0, sgn * hw, 0), b = P(L, sgn * hw, Hh), c = P(L, sgn * hw, -4); const sc = r.ice ? 0xc8dae4 : r.road ? 0x9a9890 : 0x7d6240; pushTri(a, b, c, sc); pushTri(a, c, b, sc); }
    // 縁の黄黒しま
    const n = 8; for (let k = 0; k < n; k++) { const v0 = -hw + k * r.w / n, v1 = v0 + r.w / n, a = P(L - 1, v0, Hh * (L - 1) / L + 0.03), b = P(L - 1, v1, Hh * (L - 1) / L + 0.03), c = P(L, v1, Hh + 0.03), d = P(L, v0, Hh + 0.03), cc = k % 2 ? 0x222222 : 0xf2c23a; pushTri(a, c, b, cc); pushTri(a, d, c, cc); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; scene.add(m);
  }

  // ---------- 高架の高速道路 ----------
  // 坂の部分は盛り土。平らな部分は区画ごとに作り、橋は細い橋脚、高架橋は太い橋脚と桁（下からぶつかると壊れる）
  const hwMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const cbox = (list, w, h, d, x, y, z, col) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); g.translate(x, y + h / 2, z); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(g); };
  for (const q of highways) {
    const pos = [], col = [];
    const P = (u, v, y) => [q.x + q.dx * u - q.dz * v, y, q.z + q.dz * u + q.dx * v];
    const ra = q.ra, rb = q.rb;
    const H = (u) => q.h * Math.min(1, ra ? u / ra : 1, rb ? (q.len - u) / rb : 1);
    const tri = (a, b, c, color) => { const cc = new THREE.Color(color); for (const p of [a, b, c]) { pos.push(...p); col.push(cc.r, cc.g, cc.b); } };
    const quad = (a, b, c, d, color) => { tri(a, b, c, color); tri(a, c, d, color); tri(a, c, b, color); tri(a, d, c, color); };
    const hw = q.w / 2;
    for (const [u0, u1] of [[0, ra], [q.len - rb, q.len]]) {
      if (u1 - u0 < 0.5) continue;
      const h0 = H(u0) + 0.02, h1 = H(u1) + 0.02;
      quad(P(u0, -hw, h0), P(u0, hw, h0), P(u1, hw, h1), P(u1, -hw, h1), 0x4a4f53);
      for (const sv of [-1, 1]) {
        quad(P(u0, sv * hw, 0), P(u1, sv * hw, 0), P(u1, sv * hw, h1), P(u0, sv * hw, h0), 0xc9c6bd);
        quad(P(u0, sv * hw, h0), P(u1, sv * hw, h1), P(u1, sv * hw, h1 + 0.9), P(u0, sv * hw, h0 + 0.9), 0xe9e8e2);
      }
    }
    if (pos.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, hwMat); m.castShadow = m.receiveShadow = true; scene.add(m); }
    if (ra) { const sign = new THREE.Mesh(new THREE.BoxGeometry(q.w, 2.2, 0.3), new THREE.MeshLambertMaterial({ color: 0x2f7a4a })); const sp = P(-2, 0, 0); sign.position.set(sp[0], 6.5, sp[2]); sign.rotation.y = Math.atan2(q.dx, q.dz); scene.add(sign); }
    // 区画（ローカル座標：Z＝進行方向、X＝横）
    for (const pc of q.pieces) {
      const L = q.pl + 0.05, list = [], hh = q.h;
      cbox(list, q.w, 1.3, L, 0, hh - 1.3, 0, 0x4a4f53);                      // 床版
      cbox(list, q.w + 0.6, 0.5, L, 0, hh - 1.8, 0, 0xb9b6ad);                 // 桁
      for (const sv of [-1, 1]) cbox(list, 0.4, 1.0, L, sv * (q.w / 2 - 0.2), hh, 0, 0xe9e8e2); // 防護壁
      for (let k = -L / 2 + 2; k < L / 2 - 2; k += 10) cbox(list, 0.25, 0.05, 5, 0, hh + 0.01, k + 2.5, 0xf0ecdc); // 白線
      if (pc.overHw) { /* 立体交差：橋脚なし */ }
      else if (pc.bridge) { cbox(list, 1.6, hh - 1.8, 1.6, -q.w * 0.32, 0, L / 2 - 1, 0xb3b0a7); cbox(list, 1.6, hh - 1.8, 1.6, q.w * 0.32, 0, L / 2 - 1, 0xb3b0a7); cbox(list, q.w * 0.8, 1.2, 1.8, 0, hh - 3.0, L / 2 - 1, 0xb3b0a7); }
      else { cbox(list, q.w * 0.82, hh - 1.8, L - 0.4, 0, 0, 0, 0xc6c3b9); for (let k = -L / 2 + 3; k < L / 2; k += 6) for (const sv of [-1, 1]) cbox(list, 0.25, hh - 2.2, 1.2, sv * q.w * 0.41, 0.2, k, 0xaaa79e); }
      const geo = mergeGeometries(list); geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, hwMat); mesh.position.set(pc.cx, 0, pc.cz); mesh.rotation.y = Math.atan2(q.dx, q.dz); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
      pc.mesh = mesh;
      if (pc.bridge && !pc.overHw) { // 橋：下は通れるが、橋脚にぶつかれば区画ごと崩れる
        pc.piers = [-1, 1].map(sv => { const lx = sv * q.w * 0.32, lz = L / 2 - 1, x = pc.cx + q.dz * lx + q.dx * lz, z = pc.cz - q.dx * lx + q.dz * lz;
          return world.add({ kind: 'hw', x, z, x0: x - 1.6, x1: x + 1.6, z0: z - 1.6, z1: z + 1.6, breakable: true, hp: 0, breakSpeed: 9, mass: 40, bounce: 0.4, h: q.h - 0.7, fixedBase: 0, value: 200000, label: '高速道路の橋', mesh, piece: pc }); });
      }
      if (!pc.bridge) pc.obs = world.add({ kind: 'hw', x: pc.cx, z: pc.cz, x0: pc.rect[0], x1: pc.rect[1], z0: pc.rect[2], z1: pc.rect[3], breakable: true, hp: 260, breakSpeed: 9, mass: 70, bounce: 0.45, h: q.h - 0.7, fixedBase: 0, value: 150000, label: '高速道路', mesh, piece: pc });
    }
  }
  // ガードレール（当たり判定）：高架の両端に小さな丸を並べる。他の区間の路面の上には置かない（つなぎ目）
  for (const q of highways) if (q.rails) {
    for (let u = 0.8; u < q.len; u += 1.6) {
      const hh = q.h * Math.min(1, q.ra ? u / q.ra : 1, q.rb ? (q.len - u) / q.rb : 1); if (hh < 2.5) continue;
      const pc = q.pieces.find(p => u >= p.u0 && u < p.u1);
      for (const sv of [-1, 1]) {
        const v = sv * (q.w / 2 - 0.5), x = q.x + q.dx * u - q.dz * v, z = q.z + q.dz * u + q.dx * v;
        if (highways.some(o => { if (o === q) return false; const rx = x - o.x, rz = z - o.z, u2 = rx * o.dx + rz * o.dz, v2 = -rx * o.dz + rz * o.dx; return u2 > -1 && u2 < o.len + 1 && Math.abs(v2) < o.w / 2 - 0.2; })) continue;
        world.add({ kind: 'rail', x, z, r: 0.7, breakable: false, bounce: 0.3, slick: true, h: 1.6, fixedBase: hh, label: 'ガードレール', piece: pc });
      }
    }
  }
  // ---------- 電車と踏切（横の線路 axis:'x' は z の位置、縦の線路 axis:'z' は x の位置） ----------
  const signals = [];
  for (const t of trains) {
    const vertical = t.axis === 'z';
    const a0 = vertical ? bz0 - 80 : bx0 - 80, a1 = vertical ? bz1 + 80 : bx1 + 80, cars = [], c = vertical ? t.x : t.z;
    const period = (a1 - a0) + t.cars * 21 + 260;
    const headGeo = trainCarGeo(true), carGeo = t.tank ? tankCarGeo() : trainCarGeo(false), mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (let i = 0; i < t.cars; i++) {
      const mesh = new THREE.Mesh(i === 0 || (i === t.cars - 1 && !t.tank) ? headGeo : carGeo, mat); mesh.castShadow = true; scene.add(mesh);
      if (i === t.cars - 1) mesh.scale.x = -1;
      const o = { kind: 'train', mover: true, i, t, mesh, x: 0, z: 0, hx: vertical ? 1.6 : 10, hz: vertical ? 10 : 1.6, h: 4.4, breakable: true, breakSpeed: 12, mass: 30, carryV: true, bounce: 0.35, label: t.tank ? 'タンク車' : '電車', value: 20000, ...(t.tank ? { boost: 55, lift: 9, blastR: 30, blastP: 34 } : {}), s: period * (t.phase || 0), v: t.v, vx: vertical ? 0 : t.v * t.dir, vz: vertical ? t.v * t.dir : 0, fixedBase: 0 };
      o.place = () => {
        const lead = (o.s % period) - 130;
        const p = t.dir > 0 ? a0 + lead - i * 21 : a1 - lead + i * 21;
        if (vertical) { o.x = c; o.z = p; o.x0 = c - 1.6; o.x1 = c + 1.6; o.z0 = p - 10; o.z1 = p + 10; }
        else { o.x = p; o.z = c; o.x0 = p - 10; o.x1 = p + 10; o.z0 = c - 1.6; o.z1 = c + 1.6; }
        if (!o.alive && o.id !== undefined) return;  // 吹っ飛んだ車両はそのまま
        mesh.position.set(o.x, 0, o.z); mesh.rotation.y = vertical ? (t.dir > 0 ? -Math.PI / 2 : Math.PI / 2) : (t.dir > 0 ? 0 : Math.PI);
      };
      world.add(o); movers.push(o); cars.push(o); o.place();
    }
    // 踏切の警報機（道路が線路を渡る所）
    const crossings = def.roads.filter(r => vertical ? (r.x0 < c - 3 && r.x1 > c + 3 && r.z1 - r.z0 < 40) : (r.z0 < c - 3 && r.z1 > c + 3 && r.x1 - r.x0 < 40));
    for (const r of crossings) for (const sa of vertical ? [r.z0 - 0.8, r.z1 + 0.8] : [r.x0 - 0.8, r.x1 + 0.8]) for (const sb of [c - 4.5, c + 4.5]) {
      const g = new THREE.Group(); if (vertical) g.position.set(sb, 0, sa); else g.position.set(sa, 0, sb); scene.add(g);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.6, 6), new THREE.MeshLambertMaterial({ color: 0xeeeeee })); pole.position.y = 1.8; g.add(pole);
      const xm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 0.06), new THREE.MeshLambertMaterial({ color: 0xf2c23a })); xm.position.y = 3.4; xm.rotation.z = 0.6; g.add(xm);
      if (vertical) g.rotation.y = Math.PI / 2;
      const lamps = [-0.35, 0.35].map(dx => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0x401010 })); l.position.set(dx, 2.8, 0); g.add(l); return l; });
      signals.push({ x: sa, vertical, lamps, cars });
    }
  }
  // ---------- ガソリンスタンド（爆風で加速） ----------
  const domeG = gases.some(g => g.type === 'dome') ? domeGeo() : null;
  const gasGeo = gases.some(g => !g.type) ? gasStationGeo() : null, gasMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const tankG = gases.some(g => g.type === 'tank') ? tankGeo() : null;
  const propG = gases.some(g => g.type === 'propane') ? propaneGeo() : null, planeG = gases.some(g => g.type === 'plane') ? planeGeo() : null;
  const dynG = gases.some(g => g.type === 'dyn') ? dynGeo() : null;
  for (const gs of gases) {
    if (gs.type === 'dyn') { // 発破（ダイナマイト）：小さいが強い。並べると誘爆が走る
      const mesh = new THREE.Mesh(dynG, gasMat); mesh.position.set(gs.x, gY(gs.x, gs.z), gs.z); mesh.rotation.y = gs.rot || 0; mesh.scale.setScalar(1.4); mesh.castShadow = true; scene.add(mesh);
      world.add({ kind: 'gas', small: true, x: gs.x, z: gs.z, r: 3, h: 4, breakable: true, breakSpeed: 1, mass: 1, boost: 55, lift: 11, blastR: 34, blastP: 44, value: 2000, label: '発破', mesh });
      continue;
    }
    if (gs.type === 'propane' || gs.type === 'plane') {
      const pl = gs.type === 'plane';
      const mesh = new THREE.Mesh(pl ? planeG : propG, gasMat); mesh.position.set(gs.x, gY(gs.x, gs.z), gs.z); mesh.rotation.y = gs.rot || 0; if (!pl) mesh.scale.setScalar(2); mesh.castShadow = true; scene.add(mesh);
      world.add(pl ? { kind: 'gas', plane: true, x: gs.x, z: gs.z, r: 9, h: 8, breakable: true, breakSpeed: 2, mass: 8, boost: 80, lift: 11, blastR: 48, blastP: 44, value: 3000000, label: '飛行機', mesh }
        : { kind: 'gas', small: true, x: gs.x, z: gs.z, r: 3.6, h: 4.4, breakable: true, breakSpeed: 1, mass: 1, boost: 34, lift: 6, blastR: 25, blastP: 26, value: 600, label: 'プロパン', mesh });
      continue;
    }
    const mesh = new THREE.Mesh(gs.type === 'tank' ? tankG : gs.type === 'dome' ? domeG : gasGeo, gasMat); mesh.position.set(gs.x, gY(gs.x, gs.z), gs.z); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
    if (gs.type === 'dome') world.add({ kind: 'gas', dome: true, x: gs.x, z: gs.z, r: 11.5, h: 24, breakable: true, breakSpeed: 2, mass: 6, boost: 85, lift: 15, blastR: 58, blastP: 48, value: 800000, label: 'ガスドーム', mesh });
    else world.add({ kind: 'gas', x: gs.x, z: gs.z, r: gs.type === 'tank' ? 7 : 8, h: gs.type === 'tank' ? 11 : 6, breakable: true, breakSpeed: 2, mass: 4, boost: 60, value: gs.type === 'tank' ? 30000 : 20000, label: gs.type === 'tank' ? 'ガスタンク' : 'ガソリンスタンド', mesh });
  }
  // ---------- 回るクレーン：石材をつり下げたまま回り続ける。石材に当たると、回る向きへ大きく吹っ飛ばされる ----------
  const craneMat = new THREE.MeshLambertMaterial({ color: 0xf2b21c }), darkMat = new THREE.MeshLambertMaterial({ color: 0x3a3d42 }), stoneMat = new THREE.MeshLambertMaterial({ color: 0xb9b3a6 });
  for (const cr of def.cranes || []) {
    if (cr.skip) continue;
    const R = cr.R || 22, H = cr.H || 30, gy = gY(cr.x, cr.z), w = cr.w || 0.7;
    const cg = new THREE.Group(); scene.add(cg);   // クレーン全体（壊れたら消す）
    const mast = new THREE.Mesh(new THREE.BoxGeometry(2.2, H, 2.2), craneMat); mast.position.set(cr.x, gy + H / 2, cr.z); mast.castShadow = true; cg.add(mast);
    for (let k = 0; k < Math.floor(H / 3); k++) { const band = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 2.4), darkMat); band.position.set(cr.x, gy + 1.5 + k * 3, cr.z); cg.add(band); }
    const base = new THREE.Mesh(new THREE.BoxGeometry(6, 1.2, 6), darkMat); base.position.set(cr.x, gy + 0.6, cr.z); cg.add(base);
    const top = new THREE.Group(); top.position.set(cr.x, gy + H, cr.z); cg.add(top);
    const jib = new THREE.Mesh(new THREE.BoxGeometry(R + 6, 1.4, 1.6), craneMat); jib.position.set((R + 6) / 2 - 1, 0.7, 0); jib.castShadow = true; top.add(jib);
    const cj = new THREE.Mesh(new THREE.BoxGeometry(10, 1.2, 1.6), craneMat); cj.position.set(-6, 0.6, 0); top.add(cj);
    const cw = new THREE.Mesh(new THREE.BoxGeometry(3, 2.4, 2.6), darkMat); cw.position.set(-10, -0.6, 0); top.add(cw);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2, 2.2), new THREE.MeshLambertMaterial({ color: 0xe8e8e2 })); cab.position.set(1.4, -1, 1.8); top.add(cab);
    const peak = new THREE.Mesh(new THREE.ConeGeometry(1.2, 5, 4), craneMat); peak.position.set(0, 3.5, 0); top.add(peak);
    const SY = 1.6, SH = 4.2, ropeL = H - (SY + SH);
    const rope = new THREE.Mesh(new THREE.BoxGeometry(0.15, ropeL, 0.15), darkMat); rope.position.set(R, -ropeL / 2, 0); top.add(rope);
    const stone = new THREE.Mesh(new THREE.BoxGeometry(6, SH, 4), stoneMat); stone.position.set(R, -ropeL - SH / 2, 0); stone.castShadow = true; top.add(stone);
    for (const dz of [-1.2, 1.2]) { const band = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.3, 0.3), darkMat); band.position.set(R, -ropeL - 0.3, dz); top.add(band); }
    // 柱：耐久あり。強く2回ぐらい当てると倒れる（石材も一緒に消える）
    const mo = world.add({ kind: 'mast', x: cr.x, z: cr.z, r: 2.6, h: H, breakable: true, breakSpeed: 22, hp: 110, mass: 60, bounce: 0.5, value: 30000, label: 'クレーン', mesh: cg });
    const o = { kind: 'crane', mover: true, x: cr.x + R, z: cr.z, r: 3.6, h: SH + 2, fixedBase: gy + SY - 1.5, breakable: false, mass: 999, bounce: 0.3, shove: cr.power || 92, lift: 15, value: 0, label: 'クレーンの石材' };
    o.v = w; o.s = cr.ph || 0;
    o.place = () => { const th = o.s; o.x = cr.x + Math.cos(th) * R; o.z = cr.z + Math.sin(th) * R; o.vx = -Math.sin(th) * w * R; o.vz = Math.cos(th) * w * R; top.rotation.y = -th; };
    world.add(o); movers.push(o); o.place(); mo.stone = o;
  }
  // ---------- 送電鉄塔と高圧線：線に引っかかると伸びて、ゴムのように弾き返される。鉄塔を壊すと両側の線もなくなる ----------
  world.wires = []; const wireViz = [], zaps = [];
  const beam = (g, a, b, t, m) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); const k = new THREE.Mesh(new THREE.BoxGeometry(t, L, t), m); k.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)); g.add(k); return k; };
  {
    const steel = new THREE.MeshLambertMaterial({ color: 0xa3a8ad }), dark = new THREE.MeshLambertMaterial({ color: 0x55595e }), cableM = new THREE.MeshLambertMaterial({ color: 0x26282b });
    // マップの端っこ：送電線をランダムに張る。場外へ飛び出しそうな時に、線が受け止めて内側へ押し戻す（救済）
    const edgeLines = [], EDGE_H = 34;   // 端っこの鉄塔は会社（高さ28m）より少し高いくらい
    if (def.edgePylons !== 0) {
      let sd = (def.seed || 1) * 977 + 13; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      const [bx0, bx1, bz0, bz1] = def.bounds, IN = 22, SP = 125, SOFT = ['fence', 'pole', 'tree', 'car', 'vend', 'mirror', 'garbage', 'crate', 'house', 'shop', 'apt'];
      const q = [], clear = (x, z) => {
        if (world.water(x, z) || Math.hypot(x - def.home.x, z - def.home.z) < 80 || Math.hypot(x - def.start.x, z - def.start.z) < 50) return false;
        if (highways.length && hwH(x, z, 50) > 0.5) return false;
        if ((def.roads || []).some((r) => r.x0 !== undefined && x > r.x0 - 7 && x < r.x1 + 7 && z > r.z0 - 7 && z < r.z1 + 7)) return false;   // 道路の上には立てない
        if ((def.trains || []).some((t) => t.axis === 'z' ? Math.abs(x - t.x) < 14 : Math.abs(z - t.z) < 14)) return false;   // 線路の上も
        world.query(x, z, 9, q); return !q.some((o) => o.alive && !SOFT.includes(o.kind) && !o.mover);   // 小さな建物ならどかして立てる
      };
      const edges = [[[bx0 + IN, bz1 - IN], [bx1 - IN, bz1 - IN]], [[bx1 - IN, bz1 - IN], [bx1 - IN, bz0 + IN]], [[bx1 - IN, bz0 + IN], [bx0 + IN, bz0 + IN]], [[bx0 + IN, bz0 + IN], [bx0 + IN, bz1 - IN]]];
      edges.forEach(([a, c], ei) => {
        if ((def.edgeSkip || []).includes(ei)) return;   // この辺は個別に張ってある
        const L = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L;
        if ((def.edgeFull || []).includes(ei)) {   // この辺は端から端まで張る（場外になりやすい辺）
          const n = Math.max(2, Math.round((L - 20) / 110)), run = [];
          const flush = () => { if (run.length >= 2) edgeLines.push({ pts: [...run], H: EDGE_H, sag: 13, gain: 1.15, min: 30, k: 60, edge: true }); run.length = 0; };
          for (let i = 0; i <= n; i++) {
            const u = 10 + (L - 20) * i / n, x = a[0] + ux * u, z = a[1] + uz * u;
            const f = [0, -7, 7, -14, 14].map((off) => [x - uz * off, z + ux * off]).find(([xx, zz]) => clear(xx, zz));
            if (f) run.push(f); else flush();
          }
          flush(); return;
        }
        const nSeg = L > 640 ? 2 : 1, part = L / nSeg;
        for (let k = 0; k < nSeg; k++) for (let tries = 0; tries < 24; tries++) {
          const s0 = part * k + rr() * Math.max(1, part - SP * 2), pts = [];
          for (let i = 0; i < 3; i++) {
            const x = a[0] + ux * (s0 + SP * i), z = a[1] + uz * (s0 + SP * i);
            const f = [0, -7, 7, -14, 14].map((off) => [x - uz * off, z + ux * off]).find(([xx, zz]) => clear(xx, zz));
            if (!f) break; pts.push(f);
          }
          if (pts.length === 3) { edgeLines.push({ pts, H: EDGE_H, sag: 13, gain: 1.15, min: 30, k: 60, edge: true }); break; }
        }
      });
      // 鉄塔の足もとにある小物や小さな家はどける
      for (const ln of [...edgeLines, ...(def.pylons || []).filter((p) => p.edge)]) for (const [x, z] of ln.pts) { world.query(x, z, 8, q); for (const o of q) if (o.alive && SOFT.includes(o.kind) && !o.mover && o.batch && o.index !== undefined) { o.alive = false; o.batch.hide(o.index); if (o.crack) o.crack.visible = false; } }
    }
    // 破壊者モード：外周をぐるりと一周、切れ目なく張る（鉄塔は壊れない。足もとの物はどける）
    if (def.edgeLoop) {
      const [bx0, bx1, bz0, bz1] = def.bounds, IN = 22, cs = [[bx0 + IN, bz1 - IN], [bx1 - IN, bz1 - IN], [bx1 - IN, bz0 + IN], [bx0 + IN, bz0 + IN]], pts = [];
      for (let e = 0; e < 4; e++) { const a = cs[e], c = cs[(e + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.ceil(L / 100)); for (let i = 0; i < n; i++) pts.push([a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n]); }
      const q = [];
      for (const [x, z] of pts) { world.query(x, z, 9, q); for (const o of q) { if (!o.alive || o.mover || o.kind === 'home' || o.kind === 'bed') continue; o.alive = false; if (o.batch && o.index !== undefined) o.batch.hide(o.index); else if (o.mesh) o.mesh.visible = false; if (o.crack) o.crack.visible = false; } }
      edgeLines.push({ pts, H: 34, sag: 13, gain: 2.3, min: 60, max: 200, k: 90, edge: true, loop: true, zap: true, solid: true });
    }
    for (const pl of [...(def.pylons || []), ...edgeLines]) {
      const H = pl.H || 56, sc = Math.max(0.55, H / 56), arms = [[0.56, 9 * sc], [0.71, 7.5 * sc], [0.86, 6 * sc]], hang = 2.6 * sc;
      const towers = pl.pts.map(([x, z], i) => {
        const p0 = pl.pts[Math.max(0, i - 1)], p1 = pl.pts[Math.min(pl.pts.length - 1, i + 1)], ang = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
        const g = new THREE.Group(); g.position.set(x, gY(x, z), z); g.rotation.y = ang; scene.add(g);
        const hw = (y) => (5.6 - 4.4 * Math.min(1, y / (H * 0.9))) * sc;   // 下ほど広い四角すい
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) beam(g, [sx * hw(0), 0, sz * hw(0)], [sx * hw(H), H, sz * hw(H)], 0.8, steel);
        const lv = 7; for (let k = 0; k < lv; k++) {   // 横の帯とバッテン（4面）
          const y0 = H * k / lv, y1 = H * (k + 1) / lv, w0 = hw(y0), w1 = hw(y1);
          for (let f = 0; f < 4; f++) {
            const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]], a = c[f], b = c[(f + 1) % 4];
            beam(g, [a[0] * w0, y0, a[1] * w0], [b[0] * w1, y1, b[1] * w1], 0.35, steel); beam(g, [b[0] * w0, y0, b[1] * w0], [a[0] * w1, y1, a[1] * w1], 0.35, steel);
            beam(g, [a[0] * w1, y1, a[1] * w1], [b[0] * w1, y1, b[1] * w1], 0.4, steel);
          }
        }
        for (const [fy, L] of arms) { const y = H * fy; beam(g, [-L, y, 0], [L, y, 0], 1.1, steel); beam(g, [-L, y - 2.2, 0], [-hw(y) , y, 0], 0.4, steel); beam(g, [L, y - 2.2, 0], [hw(y), y, 0], 0.4, steel); for (const sx of [-1, 1]) beam(g, [sx * (L - 0.8), y, 0], [sx * (L - 0.8), y - hang, 0], 0.6, dark); }
        beam(g, [0, H, 0], [0, H + 5 * sc, 0], 0.6, steel);
        mergeColored(g);
        return world.add({ kind: 'pylon', x, z, r: Math.max(3.4, 4.6 * sc), h: H + 4, breakable: !pl.solid, breakSpeed: 18, hp: 120, mass: 70, bounce: 0.45, value: 30000, label: '送電鉄塔', mesh: g, H });
      });
      for (let i = 0; i < (pl.loop ? towers.length : towers.length - 1); i++) {
        const A = towers[i], B = towers[(i + 1) % towers.length], L = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / L, uz = (B.z - A.z) / L;
        const yA = gY(A.x, A.z), yB = gY(B.x, B.z);
        const w = { A, B, ax: A.x, az: A.z, L, ux, uz, nx: -uz, nz: ux, hEnd: H * arms[0][0] - hang, hMid: pl.sag ?? 6, k: pl.k || 42, gain: pl.gain || 1.45, max: pl.max, min: pl.min, edge: !!pl.edge, zap: !!pl.zap, stretch: null };
        { const [bx0, bx1, bz0, bz1] = def.playBounds || def.bounds; w.inSide = ((bx0 + bx1) / 2 - A.x) * w.nx + ((bz0 + bz1) / 2 - A.z) * w.nz >= 0 ? 1 : -1; }
        world.wires.push(w);
        // 線の見た目：下の2本はゴムのように伸びる。上の4本と一番上の架空地線は飾り
        const meshes = [], line = (lat, y0, y1, sag) => {
          const pts = []; for (let k = 0; k <= 24; k++) { const t = k / 24; pts.push(new THREE.Vector3(A.x + ux * L * t - uz * lat, (y0 + (y1 - y0) * t) - sag * 4 * t * (1 - t), A.z + uz * L * t + ux * lat)); }
          const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.32, 4), cableM); scene.add(m); meshes.push(m); return m;
        };
        for (const [fy, Lr] of arms.slice(1)) for (const sx of [-1, 1]) line(sx * (Lr - 0.8), yA + H * fy - hang, yB + H * fy - hang, 9);
        line(0, yA + H + 5 * sc, yB + H + 5 * sc, 6 * sc);
        const dyn = [-1, 1].map((sx) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), cableM); scene.add(m); return { m, lat: sx * (arms[0][1] - 0.8) }; });
        wireViz.push({ w, meshes, dyn, key: '', yA, yB });
        if (w.zap) {   // 青い雷：線に沿ってバチバチ走る
          const zm = new THREE.MeshLambertMaterial({ color: 0x4a8dff, emissive: 0x2a6cff, emissiveIntensity: 0.9 });
          for (const m of meshes) m.material = zm; for (const d of dyn) d.m.material = zm;
          const mk = (c, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); l.frustumCulled = false; scene.add(l); return l; };
          zaps.push({ w, yA, yB, lines: [mk(0x7fd4ff, 1), mk(0xffffff, 0.9), mk(0x3b7bff, 0.8)], t: 0 });
        }
      }
    }
  }
  const drawWire = (v) => {
    const w = v.w, st = w.stretch, key = st ? `${st.t.toFixed(3)}_${st.depth.toFixed(2)}_${st.y.toFixed(1)}` : '-';
    if (key === v.key) return; v.key = key;
    for (const d of v.dyn) {
      const pts = [];
      for (let k = 0; k <= 32; k++) {
        const t = k / 32; let x = w.ax + w.ux * w.L * t - w.uz * d.lat, z = w.az + w.uz * w.L * t + w.ux * d.lat;
        let y = (v.yA + (v.yB - v.yA) * t) + wireHeight(w, t);
        if (st) { const tc = Math.max(0.05, Math.min(0.95, st.t)), f = t < tc ? t / tc : (1 - t) / (1 - tc), dep = st.depth * f;
          x -= w.nx * st.side * dep; z -= w.nz * st.side * dep; const yc = Math.min(y, st.y + 7); y += (yc - y) * f; }
        pts.push(new THREE.Vector3(x, y, z));
      }
      d.m.geometry.dispose(); d.m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.38, 4);
    }
  };
  for (const v of wireViz) drawWire(v);

  // ---------- ゴルフ練習場：高いネットで囲む。弱く当たると破れずにボヨンと跳ね返り、強く当たると破れる ----------
  const nets = [];
  {
    const netTex = tex(32, 32, (g, w, h) => { g.fillStyle = 'rgba(52,96,58,0.42)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,78,46,0.95)'; for (let i = 0; i < 4; i++) { g.fillRect(i * 8, 0, 2, h); g.fillRect(0, i * 8, w, 2); } });
    netTex.minFilter = THREE.LinearFilter; netTex.generateMipmaps = false;
    netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
    const poleM = new THREE.MeshLambertMaterial({ color: 0x8b9096 }), grassM = new THREE.MeshLambertMaterial({ color: 0x6fa850 }), stripeM = new THREE.MeshLambertMaterial({ color: 0x7db65c });
    for (const gr of def.golf || []) {
      const H = gr.H || 36, { x0, x1, z0, z1 } = gr, gy = gY((x0 + x1) / 2, (z0 + z1) / 2);
      // 芝生と、距離の看板・旗
      const lawn = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 2, z1 - z0 - 2).rotateX(-Math.PI / 2), grassM); lawn.position.set((x0 + x1) / 2, gy + 0.06, (z0 + z1) / 2); lawn.receiveShadow = true; scene.add(lawn);
      for (let i = 1; i < 6; i++) { const st = new THREE.Mesh(new THREE.PlaneGeometry(9, z1 - z0 - 2).rotateX(-Math.PI / 2), stripeM); st.position.set(x0 + 14 + i * (x1 - x0 - 20) / 6, gy + 0.08, (z0 + z1) / 2); scene.add(st); }
      const yd = [100, 150, 200, 250];
      yd.forEach((n, i) => {
        const bx = x0 + 32 + (i + 1) * (x1 - x0 - 40) / 5, bz = (z0 + z1) / 2 + (i % 2 ? 9 : -9);
        const sign = tex(64, 32, (g, w, h) => { g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2d6a3e'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText(n + 'Y', w / 2, 24); });
        const bd = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshLambertMaterial({ map: sign, side: THREE.DoubleSide })); bd.position.set(bx, gy + 3, bz); bd.rotation.y = -Math.PI / 2; scene.add(bd);
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4, 0.25), poleM); fl.position.set(bx + 4, gy + 2, bz + 4); scene.add(fl);
        const fg = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshLambertMaterial({ color: i % 2 ? 0xf0c020 : 0xd8432e, side: THREE.DoubleSide })); fg.position.set(bx + 4.9, gy + 3.4, bz + 4); scene.add(fg);
      });
      // 打席の建物（2階建て、ネットの内側の西の端）
      const hg = new THREE.Group(); scene.add(hg); const hw = 9, hd = z1 - z0 - 6, hx = x0 + 3 + hw / 2, hz = (z0 + z1) / 2;
      const hb = (w, h, d, x, y, z, c) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; hg.add(k); };
      hb(hw, 0.5, hd, hx, gy + 0.25, hz, 0x9a9488); hb(hw, 0.5, hd, hx, gy + 4.2, hz, 0x9a9488); hb(hw + 1, 0.6, hd + 1, hx, gy + 8.3, hz, 0x2f6a3e);
      for (let k = 0; k <= 10; k++) { hb(0.6, 8, 0.6, hx + hw / 2 - 0.4, gy + 4, z0 + 3 + k * hd / 10, 0xe8e6df); }
      hb(0.6, 8, hd, hx - hw / 2 + 0.3, gy + 4, hz, 0xe8e6df);
      const sign = tex(128, 32, (g, w, h) => { g.fillStyle = '#2f6a3e'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText('GOLF', w / 2, 23); });
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshLambertMaterial({ map: sign })); sg.position.set(hx - hw / 2 - 0.05, gy + 10.8, hz); sg.rotation.y = -Math.PI / 2; hg.add(sg);
      hb(0.4, 4, 16, hx - hw / 2 + 0.2, gy + 10.8, hz, 0x2f6a3e);
      world.add({ kind: 'golfhouse', x0: hx - hw / 2, x1: hx + hw / 2, z0: hz - hd / 2, z1: hz + hd / 2, x: hx, z: hz, h: 9, breakable: true, breakSpeed: 8, mass: 14, value: 100000, label: 'ゴルフ練習場', mesh: hg });
      // 外周の柱とネット（柱の間ごとに1枚。破れるのはその1枚だけ）
      const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      for (let e = 0; e < 4; e++) {
        const [ax, az] = corners[e], [bx, bz] = corners[(e + 1) % 4], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 22)), ux = (bx - ax) / L, uz = (bz - az) / L;
        for (let k = 0; k < n; k++) {
          const px = ax + ux * L * k / n, pz = az + uz * L * k / n, qx = ax + ux * L * (k + 1) / n, qz = az + uz * L * (k + 1) / n, seg = L / n;
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, H + 3, 6), poleM); pole.position.set(px, gy + (H + 3) / 2, pz); pole.castShadow = true; scene.add(pole);
          const mat = new THREE.MeshLambertMaterial({ map: netTex.clone(), transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.9 }); mat.map.repeat.set(seg / 7, H / 7); mat.map.needsUpdate = true;
          const panel = new THREE.Mesh(new THREE.PlaneGeometry(seg, H), mat); panel.position.set((px + qx) / 2, gy + H / 2 + 0.5, (pz + qz) / 2); panel.rotation.y = Math.atan2(-uz, ux); panel.renderOrder = 3; scene.add(panel);
          const t = 0.7, o = world.add({ kind: 'net', x: (px + qx) / 2, z: (pz + qz) / 2, x0: Math.min(px, qx) - t, x1: Math.max(px, qx) + t, z0: Math.min(pz, qz) - t, z1: Math.max(pz, qz) + t, h: H, breakable: true, breakSpeed: gr.tear || 26, mass: 2, bounce: 0.82, slick: true, value: 2000, label: 'ゴルフ練習場のネット', mesh: panel });
          o.home0 = panel.position.clone(); o.nrm = [-uz, ux]; nets.push(o);
        }
      }
    }
  }
  const netWobble = (time) => { for (const o of nets) { if (!o.alive || o.wobT == null) continue; const t = time - o.wobT; if (t < 0 || t > 1.6) { o.mesh.position.copy(o.home0); o.wobT = null; continue; } const a = o.wobA * Math.exp(-t * 3.5) * Math.sin(t * 22); o.mesh.position.set(o.home0.x + o.nrm[0] * a, o.home0.y, o.home0.z + o.nrm[1] * a); } };

  // ---------- 観覧車：ふだんは回っているだけ。壊すと外れて、決まった道すじを転がって街をなぎ倒す ----------
  world.rollers = [];
  for (const fw of def.ferris || []) {
    const R = fw.R || 30, gy = gY(fw.x, fw.z), pts = [[fw.x, fw.z], ...fw.path], hubY = R + 6;
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const head = Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
    const L = (c) => new THREE.MeshLambertMaterial({ color: c });
    // 支柱（壊れる部分）
    const sup = new THREE.Group(); sup.position.set(fw.x, gy, fw.z); sup.rotation.y = head; scene.add(sup);
    const white = L(0xeeeeea), red = L(0xd8432e), grey = L(0x6c7076);
    for (const sx of [-1, 1]) { beam(sup, [sx * 7, 0, -16], [sx * 4, hubY, 0], 1.4, white); beam(sup, [sx * 7, 0, 16], [sx * 4, hubY, 0], 1.4, white); beam(sup, [sx * 7, 10, -12], [sx * 7, 10, 12], 0.8, white); }
    beam(sup, [-4.5, hubY, 0], [4.5, hubY, 0], 2.2, grey);
    { const st = new THREE.Mesh(new THREE.BoxGeometry(18, 4, 12), L(0xf2d36b)); st.position.set(0, 2, -R * 0.0 + 0); sup.add(st); const rf = new THREE.Mesh(new THREE.BoxGeometry(20, 0.8, 14), red); rf.position.set(0, 4.4, 0); sup.add(rf); }
    mergeColored(sup);
    // 車輪（転がる部分）
    const outer = new THREE.Group(); outer.position.set(fw.x, gy + hubY, fw.z); outer.rotation.y = head; scene.add(outer);
    const spin = new THREE.Group(); outer.add(spin);
    for (const sx of [-2.6, 2.6]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.8, 6, 64).rotateY(Math.PI / 2), white); rim.position.x = sx; rim.castShadow = true; spin.add(rim); const rim2 = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.5, 6, 40).rotateY(Math.PI / 2), red); rim2.position.x = sx; spin.add(rim2); }
    const NS = 16; for (let k = 0; k < NS; k++) { const a = k / NS * Math.PI * 2, c = Math.cos(a), s2 = Math.sin(a); for (const sx of [-2.6, 2.6]) beam(spin, [sx, 0, 0], [sx, c * R, s2 * R], 0.45, white); beam(spin, [-2.6, c * R, s2 * R], [2.6, c * R, s2 * R], 0.5, white); }
    { const hub = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 7, 12).rotateZ(Math.PI / 2), grey); spin.add(hub); }
    const gcol = [0xe84a5f, 0xf29e4c, 0xf1c453, 0x7ac74f, 0x4cb8c4, 0x5d7be0, 0xa36bd6, 0xef6fb4];
    const gond = []; for (let k = 0; k < NS; k++) { const a = (k + 0.5) / NS * Math.PI * 2, gp = new THREE.Group(); gp.position.set(0, Math.cos(a) * R, Math.sin(a) * R); spin.add(gp); const cab = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 3.2), L(gcol[k % 8])); cab.position.y = -2.4; cab.castShadow = true; gp.add(cab); const win = new THREE.Mesh(new THREE.BoxGeometry(3.7, 1.2, 3.3), L(0xdfeef5)); win.position.y = -1.9; gp.add(win); gond.push(gp); }
    const obs = world.add({ kind: 'ferris', x: fw.x, z: fw.z, r: 14, h: hubY + R, breakable: true, breakSpeed: 14, hp: fw.hp || 110, mass: 90, bounce: 0.4, value: 600000, label: '観覧車', mesh: sup });
    world.rollers.push({ obs, pts, cum, L: cum[cum.length - 1], v: fw.v || 52, crush: fw.crush || 17, s: 0, active: false, done: false, x: fw.x, z: fw.z, dx: Math.sin(head), dz: Math.cos(head), R, hubY, gy, outer, spin, gond, head });
  }
  const ferrisAnim = (time) => {
    for (const r of world.rollers) {
      let ang;
      if (!r.active && !r.done) { r._vizDone = undefined; r.outer.position.set(r.pts[0][0], r.gy + r.hubY, r.pts[0][1]); r.outer.rotation.set(0, r.head, 0); ang = time * 0.06; }
      else {
        const [x, z, dx, dz] = rollerAt(r, r.s), hd = Math.atan2(dx, dz);
        ang = r.s / r.R + 0.3;
        if (r.done) {
          if (r._vizDone == null) r._vizDone = time;
          const k = Math.min(1, (time - r._vizDone) / 1.3), tilt = k * k * Math.PI / 2;
          r.outer.position.set(x, gY(x, z) + Math.max(1.5, r.R * Math.cos(tilt) + 2.6 * Math.sin(tilt)), z); r.outer.rotation.set(0, hd, tilt);
        } else { r._vizDone = undefined; r.outer.position.set(x, gY(x, z) + r.R + 0.8, z); r.outer.rotation.set(0, hd, 0); }
      }
      r.spin.rotation.x = ang; for (const gp of r.gond) gp.rotation.x = -ang;   // ゴンドラはいつも下向きにぶら下がる
    }
  };

  // ---------- ブルドーザー：決まった区間を行ったり来たり。ぶつかると進む向きへ押し出される ----------
  for (const dz of def.dozers || []) {
    const g = new THREE.Group(); scene.add(g);
    const yel = new THREE.MeshLambertMaterial({ color: 0xf2b21c });
    const add = (w, h, d, x, y, z, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = true; g.add(k); };
    add(4.6, 1.3, 7, 0, 0.65, 0, darkMat); add(4, 2, 5, 0, 2.2, -0.6, yel); add(2.6, 2.2, 2.4, 0, 4.2, -1.4, yel); add(2.2, 1.2, 0.1, 0, 4.4, -0.18, new THREE.MeshLambertMaterial({ color: 0x4a6a80 }));
    add(6.4, 2.4, 0.6, 0, 1.4, 4.4, yel); add(0.4, 0.4, 2.6, -1.8, 1.6, 3, darkMat); add(0.4, 0.4, 2.6, 1.8, 1.6, 3, darkMat);
    const L = Math.hypot(dz.x1 - dz.x0, dz.z1 - dz.z0), ux = (dz.x1 - dz.x0) / L, uz = (dz.z1 - dz.z0) / L;
    const o = { kind: 'dozer', mover: true, mesh: g, x: dz.x0, z: dz.z0, hx: 4.2, hz: 4.2, h: 5, breakable: true, breakSpeed: 9, mass: 30, bounce: 0.4, push: dz.push || 34, value: 3000, label: 'ブルドーザー' };
    o.v = dz.v || 6; o.s = dz.ph || 0;
    o.place = () => {
      const t = o.s % (2 * L), fwd = t < L, d = fwd ? t : 2 * L - t, sx = fwd ? 1 : -1;
      o.x = dz.x0 + ux * d; o.z = dz.z0 + uz * d; o.vx = ux * o.v * sx; o.vz = uz * o.v * sx;
      o.x0 = o.x - 4.2; o.x1 = o.x + 4.2; o.z0 = o.z - 4.2; o.z1 = o.z + 4.2;
      g.position.set(o.x, gY(o.x, o.z), o.z); g.rotation.y = Math.atan2(ux * sx, uz * sx);
    };
    world.add(o); movers.push(o); o.place();
  }
  // ---------- 空港のバス：決まった道を行ったり来たり（当たると壊れて吹っ飛ぶ） ----------
  for (const bs of def.buses || []) {
    const g = new THREE.Group(); scene.add(g);
    const add = (w, h, d, x, y, z, c) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); k.position.set(x, y, z); k.castShadow = true; g.add(k); };
    add(3, 2.6, 12, 0, 1.9, 0, bs.color || 0xf2f2ee); add(3.05, 0.9, 11.2, 0, 2.5, 0, 0x2a3a4a); add(3.06, 0.5, 12.05, 0, 1.1, 0, bs.stripe || 0x2f6aa8);
    for (const z of [-4, 4]) for (const x of [-1.4, 1.4]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 10), new THREE.MeshLambertMaterial({ color: 0x1e1e1e })); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.6, z); g.add(wh); }
    const L = Math.hypot(bs.x1 - bs.x0, bs.z1 - bs.z0), ux = (bs.x1 - bs.x0) / L, uz = (bs.z1 - bs.z0) / L, along = Math.abs(uz) > Math.abs(ux);
    const o = { kind: 'bus', mover: true, mesh: g, x: bs.x0, z: bs.z0, hx: along ? 1.8 : 6, hz: along ? 6 : 1.8, h: 3.4, breakable: true, breakSpeed: 3, mass: 9, value: 2500, label: 'バス' };
    o.v = bs.v || 10; o.s = bs.ph || 0;
    o.place = () => {
      const t = o.s % (2 * L), fwd = t < L, d = fwd ? t : 2 * L - t, sx = fwd ? 1 : -1;
      o.x = bs.x0 + ux * d; o.z = bs.z0 + uz * d; o.vx = ux * o.v * sx; o.vz = uz * o.v * sx;
      o.x0 = o.x - o.hx; o.x1 = o.x + o.hx; o.z0 = o.z - o.hz; o.z1 = o.z + o.hz;
      g.position.set(o.x, gY(o.x, o.z), o.z); g.rotation.y = Math.atan2(ux * sx, uz * sx);
    };
    world.add(o); movers.push(o); o.place();
  }
  // ---------- タンクローリー（破壊者モード）：赤白の大きなタンク車が道路を行き来する。壊すと爆発し、車が走っていた向きへ吹っ飛ばされる ----------
  if (def.lorries) {
    let sd = (def.seed || 1) * 271 + 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const cand = (def.roads || []).filter((q) => q.x0 !== undefined && Math.max(q.x1 - q.x0, q.z1 - q.z0) > 140 && Math.min(q.x1 - q.x0, q.z1 - q.z0) >= 6).sort(() => r() - 0.5);
    const red = new THREE.MeshLambertMaterial({ color: 0xd8261c }), white = new THREE.MeshLambertMaterial({ color: 0xf4f4ef }), dark = new THREE.MeshLambertMaterial({ color: 0x1e1e1e }), glass = new THREE.MeshLambertMaterial({ color: 0x24384a });
    let made = 0;
    for (const q of cand) {
      if (made >= def.lorries) break;
      const along = q.x1 - q.x0 > q.z1 - q.z0, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2;
      const x0 = along ? q.x0 + 20 : cx, x1 = along ? q.x1 - 20 : cx, z0 = along ? cz : q.z0 + 20, z1 = along ? cz : q.z1 - 20;
      if (Math.hypot(cx - def.start.x, cz - def.start.z) < 40) continue;
      const g = new THREE.Group(); scene.add(g);
      const add = (geo, m, x, y, z, rx = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.rotation.x = rx; k.castShadow = true; g.add(k); return k; };
      add(new THREE.BoxGeometry(3.2, 3.2, 3.4), red, 0, 2.2, 6.2); add(new THREE.BoxGeometry(3.25, 1.2, 0.2), glass, 0, 2.9, 7.95);
      add(new THREE.BoxGeometry(3.0, 0.6, 15.5), dark, 0, 0.9, -0.6);
      add(new THREE.CylinderGeometry(1.75, 1.75, 11.5, 14), white, 0, 3.0, -1.8, Math.PI / 2);
      for (const zz of [-6.2, -1.8, 2.6]) add(new THREE.CylinderGeometry(1.8, 1.8, 0.7, 14), red, 0, 3.0, zz, Math.PI / 2);
      add(new THREE.BoxGeometry(0.5, 0.5, 9), red, 0, 4.85, -1.8);
      for (const zz of [-6, -3.6, 6.2]) for (const sx of [-1.45, 1.45]) { const wh = add(new THREE.CylinderGeometry(0.65, 0.65, 0.45, 10), dark, sx, 0.65, zz); wh.rotation.z = Math.PI / 2; }
      const L = Math.hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / L, uz = (z1 - z0) / L;
      const o = { kind: 'lorry', mover: true, mesh: g, x: x0, z: z0, hx: along ? 8 : 1.9, hz: along ? 1.9 : 8, h: 4.8, breakable: true, breakSpeed: 3, mass: 12, boost: 70, lift: 9, blastR: 34, blastP: 40, vdir: true, value: 8000, label: 'タンクローリー' };
      o.v = 11; o.s = r() * 2 * L;
      o.place = () => {
        const t = o.s % (2 * L), fwd = t < L, d = fwd ? t : 2 * L - t, sx = fwd ? 1 : -1;
        o.x = x0 + ux * d; o.z = z0 + uz * d; o.vx = ux * o.v * sx; o.vz = uz * o.v * sx;
        o.x0 = o.x - o.hx; o.x1 = o.x + o.hx; o.z0 = o.z - o.hz; o.z1 = o.z + o.hz;
        g.position.set(o.x, gY(o.x, o.z), o.z); g.rotation.y = Math.atan2(ux * sx, uz * sx);
      };
      world.add(o); movers.push(o); o.place(); made++;
    }
  }
  // ---------- 水道工事：道路の上の工事現場。上を通ると壊れて水が吹き上がり、その水で高く飛ぶ ----------
  world.falls = []; world.bigFall = !!def.bigFall;
  world.floods = []; world.flopMul = def.destroy ? 2.2 : 1; world.blastMul = def.destroy ? 1.2 : 1;   // 破壊者モード：倒れた衝撃波2.2倍、爆発の勢いと威力1.2倍
  {
    let sd = (def.seed || 1) * 613 + 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const [wx0, wx1, wz0, wz1] = def.bounds, want = def.waterworks ?? Math.max(2, Math.min(6, Math.round((wx1 - wx0) * (wz1 - wz0) / 100000))), got = [], cand = def.roads.filter((q) => Math.max(q.x1 - q.x0, q.z1 - q.z0) > 80 && Math.min(q.x1 - q.x0, q.z1 - q.z0) > 6);
    const near = [...(def.gas || []), ...(def.tanks || []), ...(def.domes || []), ...ramps, ...pits, ...(def.cranes || []).map((c) => ({ x: c.x, z: c.z, r: (c.R || 22) + 6 }))];
    const barM = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: false }), redM = new THREE.MeshLambertMaterial({ color: 0xe8662a }), plateM = new THREE.MeshLambertMaterial({ color: 0x55585c }), pipeM = new THREE.MeshLambertMaterial({ color: 0x3f7fc0 });
    for (let k = 0; k < 300 && got.length < want && cand.length; k++) {
      const q = cand[Math.floor(r() * cand.length)], along = q.x1 - q.x0 > q.z1 - q.z0, t = 0.15 + r() * 0.7;
      const x = along ? q.x0 + (q.x1 - q.x0) * t : (q.x0 + q.x1) / 2, z = along ? (q.z0 + q.z1) / 2 : q.z0 + (q.z1 - q.z0) * t;
      if (Math.hypot(x - def.start.x, z - def.start.z) < 60 || Math.hypot(x - def.home.x, z - def.home.z) < 60 || got.some((g) => Math.hypot(g[0] - x, g[1] - z) < 120)) continue;
      if (near.some((g) => Math.hypot((g.x ?? g[0]) - x, (g.z ?? g[1]) - z) < 26 + (g.r || 0)) || world.water(x, z) || (highways.length && hwH(x, z, 50) > 0.5)) continue;
      got.push([x, z]);
      const g = new THREE.Group(), gy = gY(x, z); g.position.set(x, gy, z); scene.add(g);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(6, 0.25, 6), plateM); plate.position.y = 0.12; g.add(plate);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 7, 10), pipeM); pipe.rotation.z = Math.PI / 2; pipe.position.set(0, 0.5, 0); g.add(pipe);
      for (let i = 0; i < 4; i++) {   // 赤白のバリケードで四角く囲む
        const side = new THREE.Group(); side.rotation.y = i * Math.PI / 2; g.add(side);
        for (let j = 0; j < 4; j++) { const seg = new THREE.Mesh(new THREE.BoxGeometry(2, 0.7, 0.25), j % 2 ? barM : redM); seg.position.set(-3 + j * 2, 1, 4.2); side.add(seg); }
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1, 0.2), plateM); leg.position.set(-4, 0.5, 4.2); side.add(leg);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 8), redM); cone.position.set(4.6, 0.6, 4.6); side.add(cone);
      }
      world.add({ kind: 'pipe', x, z, r: 5.5, h: 1.8, breakable: true, breakSpeed: 0.5, mass: 1, geyser: 30, value: 2000, label: '水道工事', mesh: g });
    }
  }
  // ---------- 船（湾を往復する。甲板に乗ると運ばれる） ----------
  for (const sp of ships) {
    const len = sp.len || 44, w = sp.w || 12, mesh = new THREE.Mesh(shipGeo(len, w, sp.type), new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.castShadow = true; scene.add(mesh);
    const L = Math.abs(sp.x1 - sp.x0), o = { kind: 'ship', mover: true, mesh, z: sp.z, hx: len / 2, hz: w / 2, h: (sp.deck || 3) + 0.2, deck: sp.deck || 3, breakable: true, breakSpeed: 6, mass: 25, boost: 72, lift: 12, blastR: 38, blastP: 42, fixedBase: 0, bounce: 0.3, label: sp.label || '船', value: sp.value || 900000, s: (sp.phase || 0) * 2 * L, v: sp.v || 9, x: sp.x0, vx: 0, vz: 0 };
    o.place = () => {
      const t = (o.s % (2 * L)), fwd = t < L, d = fwd ? t : 2 * L - t;
      o.x = Math.min(sp.x0, sp.x1) + d; o.vx = fwd ? o.v : -o.v;
      o.x0 = o.x - len / 2; o.x1 = o.x + len / 2; o.z0 = sp.z - w / 2; o.z1 = sp.z + w / 2;
      if (o.alive === false) return; mesh.position.set(o.x, o.deck - 0.6, sp.z); mesh.rotation.y = fwd ? 0 : Math.PI;
    };
    world.add(o); movers.push(o); shipObjs.push(o); o.place();
  }
  // ---------- 小さな船：岸に停泊していたり、島のまわりを回ったりする。当たるとガソリンスタンドより小さめに爆発する ----------
  if (def.boats) {
    const cols = [0xd6392b, 0x2f6fb8, 0x2f9a5a, 0xe0a020, 0x8a4fb0], mats = cols.map(() => new THREE.MeshLambertMaterial({ vertexColors: true }));
    const geos = cols.map((c) => boatGeo(c));
    let bi = 0, sd = (def.seed || 1) * 389 + 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const mk = (x, z, ang, circ) => {
      const k = bi++ % cols.length, mesh = new THREE.Mesh(geos[k], mats[k]); mesh.castShadow = true; scene.add(mesh);
      const o = { kind: 'boat', x, z, r: 3.8, h: 3.4, hx: 6, hz: 6, breakable: true, breakSpeed: 2, mass: 4, boost: 42, lift: 8, blastR: 24, blastP: 28, bounce: 0.3, fixedBase: 0, label: 'ボート', value: 3000, mesh };
      if (circ) {
        Object.assign(o, { mover: true, s: circ.ph * Math.PI * 2 * circ.r, v: circ.v, vx: 0, vz: 0 });
        o.place = () => { const a = o.s / circ.r * circ.dir, x2 = circ.x + Math.cos(a) * circ.r, z2 = circ.z + Math.sin(a) * circ.r;
          o.vx = -Math.sin(a) * circ.v * circ.dir; o.vz = Math.cos(a) * circ.v * circ.dir; o.x = x2; o.z = z2;
          if (o.alive === false) return; mesh.position.set(x2, 0.9 + Math.sin(o.s * 0.3) * 0.15, z2); mesh.rotation.y = Math.atan2(-o.vz, o.vx); };
        world.add(o); movers.push(o); o.place();
      } else {
        mesh.position.set(x, 0.9, z); mesh.rotation.y = ang; world.add(o);
      }
    };
    // 停泊：島のまわりと本土の岸ぞいに、水の上で道・ジャンプ台・フェリーの航路から離れた所を選ぶ
    const ok = (x, z) => world.water(x, z) && waterRaw(x + 6, z) && waterRaw(x - 6, z) && waterRaw(x, z + 6) && waterRaw(x, z - 6) && !onRoad(x, z)
      && !(def.roads || []).some((q) => q.x0 !== undefined ? (x > q.x0 - 12 && x < q.x1 + 12 && z > q.z0 - 12 && z < q.z1 + 12) : (q.pts && q.pts.some((p, i) => i < q.pts.length - 1 && segDist(x, z, p, q.pts[i + 1]) < 14)))
      && !ramps.some((m) => Math.hypot(m.x - x, m.z - z) < 22) && !ships.some((sp) => Math.abs(z - sp.z) < (sp.w || 12) / 2 + 9 && x > Math.min(sp.x0, sp.x1) - 30 && x < Math.max(sp.x0, sp.x1) + 30)
      && !world.obs.some((o) => o.kind === 'boat' && Math.hypot(o.x - x, o.z - z) < 16);
    for (const is of def.boats.moorIslands ? (def.islands || []) : []) {
      let n = 0;
      for (let k = 0; k < 24 && n < def.boats.moorIslands; k++) {
        const a = r() * Math.PI * 2, rr = is.r + 7, x = is.x + Math.cos(a) * rr, z = is.z + Math.sin(a) * rr;
        if (ok(x, z)) { mk(x, z, -a + (r() < 0.5 ? 0 : Math.PI), null); n++; }   // 岸と平行に停める
      }
    }
    for (const [x0, x1, zc] of def.boats.coast || []) {   // 本土の岸ぞい：岸から少し沖を探す
      for (let x = x0; x <= x1; x += 26 + r() * 20) {
        if ((def.boats.coastSkip || []).some(([a0, a1]) => x > a0 && x < a1)) continue;   // スタートの真正面には置かない（弱く打っただけで連鎖して届いてしまうため）
        for (let dz = 0; dz < 30; dz += 2) { const z = zc - dz; if (ok(x, z)) { mk(x, z, r() < 0.5 ? 0 : Math.PI, null); break; } }
      }
    }
    for (const c of def.boats.circles || []) for (let i = 0; i < (c.n || 1); i++) mk(c.x, c.z, 0, { ...c, ph: (c.ph || 0) + i / (c.n || 1), dir: c.dir || 1 });
  }
  // ---------- ベルトコンベア（流れる矢印） ----------
  const convMats = [];
  for (const c of convs) {
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { uTime: { value: 0 }, uDir: { value: new THREE.Vector2(c.dx, c.dz) } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform float uTime; uniform vec2 uDir; varying vec3 vW; void main(){ float along=dot(vW.xz,uDir); float across=dot(vW.xz,vec2(-uDir.y,uDir.x)); float k=fract((along-abs(fract(across/6.0)-0.5)*5.0)/5.0-uTime*3.0); float a=step(0.62,k)*0.85; gl_FragColor=vec4(1.0,0.82,0.25,a); }' });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(c.x1 - c.x0 - 1, c.z1 - c.z0 - 1).rotateX(-Math.PI / 2), mat); m.position.set((c.x0 + c.x1) / 2, gY((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2) + 0.08, (c.z0 + c.z1) / 2); m.renderOrder = 2; scene.add(m); convMats.push(mat);
  }
  // ---------- ピンクの加速板（破壊者モードの工場地帯）：乗ると矢印の向きへ超加速 ----------
  world.pads = (def.pads || []).map((p) => ({ ...p, hl: 7, hw: 4.2 }));
  if (world.pads.length) {
    const pt = tex(64, 128, (x) => { x.fillStyle = '#ff4fa8'; x.fillRect(0, 0, 64, 128); x.fillStyle = '#ffd1ea'; for (let k = 0; k < 3; k++) { const y = 18 + k * 38; x.beginPath(); x.moveTo(8, y + 22); x.lineTo(32, y); x.lineTo(56, y + 22); x.lineTo(56, y + 32); x.lineTo(32, y + 10); x.lineTo(8, y + 32); x.closePath(); x.fill(); } x.strokeStyle = '#a3125e'; x.lineWidth = 6; x.strokeRect(3, 3, 58, 122); });
    for (const p of world.pads) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(p.hw * 2, 0.35, p.hl * 2), [0, 0, new THREE.MeshBasicMaterial({ map: pt }), 0, 0, 0].map((x) => x || new THREE.MeshLambertMaterial({ color: 0xd63a8a, emissive: 0x440022 })));
      m.position.set(p.x, gY(p.x, p.z) + 0.18, p.z); m.rotation.y = Math.atan2(-p.dx, -p.dz); scene.add(m); p.mesh = m;
    }
  }
  // ---------- バネ台・雪の吹きだまり ----------
  for (const sp of springs) {
    const y = gY(sp.x, sp.z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(sp.r, sp.r + 0.5, 0.6, 20), new THREE.MeshLambertMaterial({ color: 0x3b3f42 })); base.position.set(sp.x, y + 0.3, sp.z); scene.add(base);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(sp.r - 0.8, sp.r - 0.8, 0.3, 20), new THREE.MeshLambertMaterial({ color: 0xf2c23a, emissive: 0x332200 })); pad.position.set(sp.x, y + 0.7, sp.z); scene.add(pad);
    sp.pad = pad; sp.y = y;
  }
  for (const d of drifts) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, 6.3, 0, 1.4), new THREE.MeshLambertMaterial({ color: 0xffffff })); m.scale.set(d.r, 2.2, d.r); m.position.set(d.x, gY(d.x, d.z) - 0.6, d.z); m.receiveShadow = true; scene.add(m); }
  // 薄氷：ヒビ模様の明るい氷を重ねる
  for (const k of def.thin || []) {
    const w = k[1] - k[0], d = k[3] - k[2];
    const t = tex(256, 512, (x) => {
      x.fillStyle = 'rgba(160,214,248,0.6)'; x.fillRect(0, 0, 256, 512);
      x.strokeStyle = 'rgba(40,130,205,0.95)'; x.lineWidth = 8; x.setLineDash([18, 12]); x.strokeRect(4, 4, 248, 504); x.setLineDash([]);
      let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 26; i++) { let px = r() * 256, py = r() * 512, a = r() * 6.28; x.strokeStyle = i % 3 ? 'rgba(255,255,255,0.85)' : 'rgba(90,140,170,0.7)'; x.lineWidth = 1 + r() * 1.5; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 9; j++) { a += (r() - 0.5) * 1.4; px += Math.cos(a) * 14; py += Math.sin(a) * 14; x.lineTo(px, py); } x.stroke(); }
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.rotation.x = -Math.PI / 2; m.position.set((k[0] + k[1]) / 2, 0.14, (k[2] + k[3]) / 2); m.renderOrder = 1; scene.add(m);
    // 角に「うすい氷 キケン」の立て札
    const sign = tex(128, 64, (x) => { x.fillStyle = '#ffd60a'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#16161a'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.fillText('うすい氷', 64, 30); x.font = 'bold 18px sans-serif'; x.fillText('止まるとワレル', 64, 54); });
    for (const [sx, sz] of [[k[0], k[3]], [k[1], k[3]]]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.2, 6), new THREE.MeshLambertMaterial({ color: 0x555555 })); pole.position.set(sx, 1.6, sz + 3); scene.add(pole);
      const bd = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshLambertMaterial({ map: sign, side: THREE.DoubleSide })); bd.position.set(sx, 3.4, sz + 3); scene.add(bd); }
  }
  // 氷の山の見た目：水色の三角錐、白いふち
  for (const q of pyramids) {
    const R = q.r * 2;   // 正三角形の外接円の半径＝内接円の2倍
    const geo = new THREE.ConeGeometry(R, q.h, 3, 1);   // 3つの角の向きは高さの計算と同じ（+Z と左右うしろ）
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xa8d8f0, emissive: 0x1c3444, flatShading: true }));
    m.position.set(q.x, gY(q.x, q.z) + q.h / 2 + 0.05, q.z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xffffff })); edges.position.copy(m.position); scene.add(edges);
  }
  let arrowSync = null;
  // 道の白い矢印：高速道路（進む向き）と、指定した道（空港の滑走路など）に一定間隔で描く。進みやすさの目印
  {
    const list = [...(def.arrows || []).map((a) => ({ ...a, hw: false })), ...highways.map((q) => ({ x: q.x, z: q.z, dx: q.dx, dz: q.dz, len: q.len, step: 36, hw: true, q }))];
    const sh = new THREE.Shape(); sh.moveTo(0, 4.5); sh.lineTo(3.2, 0.5); sh.lineTo(1.2, 0.5); sh.lineTo(1.2, -4.5); sh.lineTo(-1.2, -4.5); sh.lineTo(-1.2, 0.5); sh.lineTo(-3.2, 0.5); sh.closePath();
    const ag = new THREE.ShapeGeometry(sh); ag.rotateX(-Math.PI / 2);   // 矢印の先が -Z
    const pts = [];
    for (const a of list) for (let t = (a.step || 40) / 2; t < a.len - 8; t += a.step || 40) {
      const x = a.x + a.dx * t, z = a.z + a.dz * t, y = a.hw ? hwH(x, z, 999) : gY(x, z);
      if (a.hw && y < 1) continue; pts.push([x, y + 0.14, z, Math.atan2(-a.dx, -a.dz), a.q ? a.q.pieces.find((p) => t >= p.u0 && t < p.u1) : null]);
    }
    if (pts.length) {
      const am = new THREE.InstancedMesh(ag, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), pts.length);
      const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
      pts.forEach(([x, y, z, r], i) => { q4.setFromAxisAngle(up, r); am.setMatrixAt(i, m4.compose(v3.set(x, y, z), q4, s3)); });
      am.renderOrder = 2; scene.add(am);
      // 高速道路が壊れたら、その区画の矢印も消す（やり直しで戻る）
      const hwA = pts.map((p, i) => [i, p]).filter(([, p]) => p[4] && p[4].mesh);
      if (hwA.length) arrowSync = () => {
        let ch = false;
        for (const [i, p] of hwA) { const on = p[4].mesh.visible; if (p[5] === on) continue; p[5] = on; ch = true; q4.setFromAxisAngle(up, p[3]); am.setMatrixAt(i, m4.compose(v3.set(p[0], p[1], p[2]), q4, on ? s3 : v3.clone().set(0, 0, 0))); }
        if (ch) am.instanceMatrix.needsUpdate = true;
      };
    }
  }
  // 路面凍結：道の上に、つやのある青白い氷の膜を重ねる
  if ((def.icy || []).length) {
    const it = tex(64, 256, (x) => { x.fillStyle = 'rgba(200,232,248,0.62)'; x.fillRect(0, 0, 64, 256); let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 40; i++) { x.fillStyle = r() < 0.6 ? 'rgba(255,255,255,0.9)' : 'rgba(150,200,225,0.8)'; x.fillRect(r() * 60, r() * 256, 1.5, 6 + r() * 22); } });
    it.wrapS = it.wrapT = THREE.RepeatWrapping;
    for (const k of def.icy) {
      const w = k[1] - k[0], d = k[3] - k[2], t = it.clone(); t.needsUpdate = true; t.repeat.set(w > d ? w / 12 : d / 12 > 0 ? 1 : 1, w > d ? 1 : d / 12);
      const geo = new THREE.PlaneGeometry(w, d); if (w > d) geo.rotateZ(0);
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, emissive: 0x223344, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      m.rotation.x = -Math.PI / 2; m.position.set((k[0] + k[1]) / 2, gY((k[0] + k[1]) / 2, (k[2] + k[3]) / 2) + 0.2, (k[2] + k[3]) / 2); m.renderOrder = 1; scene.add(m);
    }
  }
  // 吹雪：風下へ流れる雪の筋（風の帯の中だけ）と吹き流し
  const winds = def.winds || [], windFx = [];
  const arrowGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(-5, -3); sh.lineTo(0, 3); sh.lineTo(5, -3); sh.lineTo(3, -3); sh.lineTo(0, 0.6); sh.lineTo(-3, -3); sh.closePath(); return new THREE.ShapeGeometry(sh); })();
  for (const w of winds) {
    const n = Math.min(700, Math.round((w.x1 - w.x0) * (w.z1 - w.z0) / 70));
    const geo = new THREE.BoxGeometry(0.35, 0.35, 1); geo.translate(0, 0, -0.5);
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false }), n); mesh.frustumCulled = false; scene.add(mesh);
    let sd = Math.round(w.x0 * 7 + w.z0 * 13) || 3; const r = () => ((sd = (Math.abs(sd) * 16807) % 2147483647) / 2147483647);
    const P = []; for (let i = 0; i < n; i++) P.push({ u: r(), v: r(), y: 0.8 + r() * 9, ph: r(), len: 5 + r() * 7, sp: 0.8 + r() * 0.5 });
    windFx.push({ w, mesh, P, along: w.dx ? (w.x1 - w.x0) : (w.z1 - w.z0) });
    // 地面の矢印：風下へ順番に光って流れる（どっちへ吹いているか一目でわかるように）
    const arrows = [], L = w.dx ? (w.x1 - w.x0) : (w.z1 - w.z0), Wd = w.dx ? (w.z1 - w.z0) : (w.x1 - w.x0);
    const cols = Math.max(1, Math.round(Wd / 40)), rows = Math.max(2, Math.round(L / 28));
    for (let r2 = 0; r2 < rows; r2++) for (let c2 = 0; c2 < cols; c2++) {
      const a = (r2 + 0.5) / rows, b2 = (c2 + 0.5) / cols;
      const x = w.dx ? (w.dx > 0 ? w.x0 + a * L : w.x1 - a * L) : w.x0 + b2 * Wd, z = w.dz ? (w.dz > 0 ? w.z0 + a * L : w.z1 - a * L) : w.z0 + b2 * Wd;
      const m = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, fog: false }));
      m.rotation.set(-Math.PI / 2, Math.atan2(-w.dx, -w.dz), 0, 'YXZ');   // 矢印の先が風下を向く
      m.position.set(x, gY(x, z) + 0.25, z); m.renderOrder = 1; scene.add(m); arrows.push({ m, a });
    }
    windFx[windFx.length - 1].arrows = arrows;
    // 吹き流し：風上の辺に3本
    for (let i = 0; i < 3; i++) {
      const t = (i + 0.5) / 3, fx = w.dx ? (w.dx > 0 ? w.x0 + 4 : w.x1 - 4) : w.x0 + (w.x1 - w.x0) * t, fz = w.dz ? (w.dz > 0 ? w.z0 + 4 : w.z1 - 4) : w.z0 + (w.z1 - w.z0) * t, gy = gY(fx, fz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 7, 6), new THREE.MeshLambertMaterial({ color: 0xdddddd })); pole.position.set(fx, gy + 3.5, fz); scene.add(pole);
      const sock = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4, 8, 1, true), new THREE.MeshLambertMaterial({ color: 0xff6a1a, side: THREE.DoubleSide }));
      sock.geometry.rotateX(-Math.PI / 2); sock.geometry.translate(0, 0, -2); sock.position.set(fx, gy + 6.6, fz); sock.rotation.y = Math.atan2(-w.dx, -w.dz); scene.add(sock); windFx[windFx.length - 1].sock = (windFx[windFx.length - 1].sock || []).concat(sock);
    }
  }
  const _wm = new THREE.Matrix4(), _wq = new THREE.Quaternion(), _wv = new THREE.Vector3(), _ws = new THREE.Vector3(), _wu = new THREE.Vector3(0, 1, 0);
  const anim = (time) => {
    for (const f of windFx) {
      const w = f.w; _wq.setFromAxisAngle(_wu, Math.atan2(-w.dx, -w.dz));
      for (let i = 0; i < f.P.length; i++) {
        const p = f.P[i], a = ((p.ph + time * 0.45 * p.sp * 40 / f.along) % 1);
        const x = w.dx ? (w.dx > 0 ? w.x0 + a * (w.x1 - w.x0) : w.x1 - a * (w.x1 - w.x0)) : w.x0 + p.u * (w.x1 - w.x0);
        const z = w.dz ? (w.dz > 0 ? w.z0 + a * (w.z1 - w.z0) : w.z1 - a * (w.z1 - w.z0)) : w.z0 + p.v * (w.z1 - w.z0);
        _wv.set(x, gY(x, z) + p.y + Math.sin(time * 3 + i) * 0.3, z); _ws.set(1, 1, p.len); f.mesh.setMatrixAt(i, _wm.compose(_wv, _wq, _ws));
      }
      f.mesh.instanceMatrix.needsUpdate = true;
      if (f.sock) for (const s of f.sock) s.rotation.z = Math.sin(time * 9 + s.position.x) * 0.12;
      if (f.arrows) for (const ar of f.arrows) { const ph = ((ar.a - time * 0.6) % 1 + 1) % 1; ar.m.material.opacity = 0.18 + 0.55 * Math.pow(Math.max(0, 1 - ph * 3), 2); }
    }
    for (const m of convMats) m.uniforms.uTime.value = time;
    for (const v of wireViz) { const on = v.w.A.alive && v.w.B.alive; for (const m of v.meshes) m.visible = on; for (const d of v.dyn) d.m.visible = on; if (on) drawWire(v); }
    netWobble(time); ferrisAnim(time); if (arrowSync) arrowSync();
    for (const z of zaps) {   // 雷：0.07秒ごとに形を変え、ときどき消える
      const on = z.w.A.alive && z.w.B.alive;
      if (time - z.t < 0.07) continue; z.t = time;
      z.lines.forEach((l, li) => {
        l.visible = on && Math.random() < (li === 0 ? 0.85 : 0.55); if (!l.visible) return;
        const P = l.geometry.attributes.position, w = z.w, lat = (li - 1) * 3.2, t0 = Math.random() * 0.3, t1 = 0.7 + Math.random() * 0.3;
        for (let k = 0; k <= 16; k++) {
          const t = t0 + (t1 - t0) * k / 16, j = (k === 0 || k === 16) ? 0 : 1.1;
          P.setXYZ(k, w.ax + w.ux * w.L * t - w.uz * lat + (Math.random() - .5) * j * 2, (z.yA + (z.yB - z.yA) * t) + wireHeight(w, t) + (Math.random() - .5) * j * 2.4, w.az + w.uz * w.L * t + w.ux * lat + (Math.random() - .5) * j * 2);
        }
        P.needsUpdate = true;
      });
    }
    for (const sp of springs) sp.pad.position.y = sp.y + 0.7 + Math.max(0, Math.sin(time * 6)) * 0.15;
    for (const sg of signals) {
      const near = sg.cars.some(c => Math.abs((sg.vertical ? c.z : c.x) - sg.x) < 160);
      const on = near && Math.floor(time * 3) % 2;
      sg.lamps[0].material.color.setHex(near && on ? 0xff2a1a : 0x401010); sg.lamps[1].material.color.setHex(near && !on ? 0xff2a1a : 0x401010);
    }
  };

  // ---------- 自宅 ----------
  const home = buildHome(scene, H);
  world.add(home.obstacle);
  world.add(home.bedObstacle);
  for (const f of home.fenceObs) world.add(f);

  // 道路の外：コース外（場外）
  const pb = def.playBounds || def.bounds;
  // 場外は、マップの四角い枠（端っこの高圧線のさらに外側）だけ。道すじから離れただけでは場外にしない
  world.outOfBounds = (x, z) => x < pb[0] || x > pb[1] || z < pb[2] || z > pb[3];
  const inHouse = (x, z) => x > home.box.x0 && x < home.box.x1 && z > home.box.z0 && z < home.box.z1;
  // 田んぼ（道筋から外れた所）はぬかるんで減速
  const inPark = (x, z) => [...(def.parks || []), ...(def.open || [])].some(k => x > k[0] && x < k[1] && z > k[2] && z < k[3]);
  const inRects = (rs, x, z) => (rs || []).some(k => x > k[0] && x < k[1] && z > k[2] && z < k[3]);
  const field = def.corridor ? (x, z) => distToRoute(x, z, def.corridor.pts) > def.corridor.w + 8 && !onRoad(x, z) && !inPark(x, z)
    : def.fieldAll ? (x, z) => !onRoad(x, z) && !def.inTown(x, z) && !inPark(x, z) && !inRects(def.keepOut, x, z) && !inHouse(x, z)
    : (x, z) => inRects(def.paddies, x, z) && !onRoad(x, z);
  const mud = (x, z) => inRects(def.muds, x, z);
  // 田んぼ：通った跡が茶色く荒れる（跡は板を地面に並べて描く。被害額はゲーム側で数える）
  world.isPaddy = (gstyle === 'paddy' && def.theme !== 'snow') ? (x, z) => field(x, z) && !mud(x, z) && !inHouse(x, z) : null;
  let trail = null;
  if (world.isPaddy) {
    const tg = new THREE.PlaneGeometry(1, 1); tg.rotateX(-Math.PI / 2);
    const tm = new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    trail = new THREE.InstancedMesh(tg, tm, 6000); trail.count = 0; trail.frustumCulled = false; trail.receiveShadow = true;
    trail.instanceMatrix.setUsage(THREE.DynamicDrawUsage); trail.setColorAt(0, new THREE.Color()); scene.add(trail);
  }
  const slick = (x, z) => inRects(def.slick, x, z);
  const base = def.theme === 'snow' ? SURF_ICE : SURF_NONE, fieldS = def.theme === 'snow' ? SURF_DEEP : def.paddyF ? { extraFriction: def.paddyF } : SURF_FIELD;
  const inDrift = (x, z) => drifts.some(d => (x - d.x) ** 2 + (z - d.z) ** 2 < d.r * d.r);
  const terrace = mountains.length ? (x, z) => { const h = hillH(x, z); if (h < 4) return false; const [gx, gz] = world.grad(x, z); return gx * gx + gz * gz < 0.0025; } : () => false;
  const SURF_RUNWAY = { extraFriction: def.slickF ?? -5.2, tail: [16, 11] };
  const icy = (x, z) => inRects(def.icy, x, z);
  world.thin = def.thin ? (x, z) => inRects(def.thin, x, z) && frozen(x, z) : null;
  world.wind = def.winds ? (x, z) => { for (const w of def.winds) if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) return [w.dx, w.dz, w.a]; return null; } : null;
  world.surface = (x, z, y) => (home.broken && inHouse(x, z) ? SURF_HOME : onHighway(x, z, y) ? SURF_HW : slick(x, z) ? SURF_RUNWAY : icy(x, z) ? SURF_FROZEN : frozen(x, z) ? SURF_FROZEN : inDrift(x, z) ? SURF_DEEP : mud(x, z) ? SURF_DEEP : field(x, z) ? fieldS : terrace(x, z) ? SURF_FIELD : base);

  for (const o of world.obs) o.baseY = o.fixedBase ?? world.height(o.x, o.z);
  if (def.theme === 'snow') { const c = new THREE.Color(0.9, 0.94, 1); for (const b of batches.values()) if (b.mesh.instanceColor && !b.dynamic) { for (let i = 0; i < b.mesh.count; i++) b.mesh.setColorAt(i, c); b.mesh.instanceColor.needsUpdate = true; } }
  return {
    ramps,     def, world, batches, movers, placeMover, home, ground, bounds: def.bounds, waterMat, anim, trail,
    door: { x: doorX, z: doorZ },
    stats: { buildings: place.length, fences: fences.length, props: props.length, cars: parked.length + movers.length },
  };
}
const SURF_HW = { extraFriction: -5.6, tail: [16, 11] }, SURF_ICE = { extraFriction: -3.2, tail: [26, 13] }, SURF_FROZEN = { extraFriction: -5.3, tail: [32, 17] }, SURF_DEEP = { extraFriction: 24 }, SURF_NONE = { extraFriction: 0 }, SURF_HOME = { extraFriction: 18 }, SURF_FIELD = { extraFriction: 14 };

// ---------- 自宅：中が見える一部屋の平屋。寝ている本人つき ----------
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; }
let HOME_MODELS = null;
// ベッドと本人のモデル（main.js で読み込んで渡す）。本人は1体を使い回す
export function setHomeModels(gltf) {
  // 2つのポーズ（寝姿／起き上がり）が別々のシーンに入っている。布団の色はここで決める
  for (const sc of gltf.scenes) sc.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const m = o.material; m.metalness = 0; m.roughness = 1;
    const n = m.name || '';
    if (/quilt/i.test(n)) m.color.setHex(0xe8742c);          // 掛け布団：オレンジ
    else if (/Pattern/i.test(n)) m.color.setHex(0xffe7c2);   // 柄：生成り
    else if (/Woven/i.test(n)) m.color.setHex(0xb9673a);     // 敷布団のふち：こげ茶寄りのオレンジ
    else if (/Cotton/i.test(n)) m.color.setHex(0xf3eee4);
  });
  // 写実的な顔と髪はこわいので、首から上をけずって、まるい頭（デフォルメ）に付け替える
  const CUT = [(p) => p.z < -0.575, (p) => p.y > 0.625];               // 寝姿は頭が奥（-Z）、起き上がりは上
  gltf.scenes.forEach((sc, si) => {
    sc.updateMatrixWorld(true);
    sc.traverse((o) => {
      if (!o.isMesh || !o.material.map) return;
      const g = o.geometry, pos = g.attributes.position, idx = g.index, v = new THREE.Vector3(), keep = [];
      for (let t = 0; t < idx.count; t += 3) {
        let cut = false;
        for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, idx.getX(t + k)).applyMatrix4(o.matrixWorld); if (CUT[si](v)) cut = true; }
        if (!cut) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
      }
      g.setIndex(keep);
    });
    sc.add(toonHead(si === 1));
  });
  HOME_MODELS = { sleep: gltf.scenes[0], sit: gltf.scenes[1] };
}
// デフォルメの頭：肌色の丸い顔＋ぼさぼさの髪＋閉じた目（起きると点の目）＋ほっぺ＋口
function toonHead(awake) {
  const L = (c) => new THREE.MeshLambertMaterial({ color: c });
  const g = new THREE.Group(), R = 0.118;
  const skin = L(0xf6c7a1), hairM = L(0x3b2b25), ink = L(0x2a1d1a);
  const face = new THREE.Mesh(new THREE.SphereGeometry(R, 18, 14), skin); face.scale.set(1, 1.02, 0.94); g.add(face);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.09, 10), skin); neck.position.y = -0.115; g.add(neck);
  // 髪：後ろ頭と頭頂をおおう帽子型＋前髪＋寝ぐせ
  const cap = new THREE.Mesh(new THREE.SphereGeometry(R * 1.08, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairM); cap.rotation.x = -0.32; cap.position.set(0, 0.006, -0.012); g.add(cap);
  const back = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 14, 10), hairM); back.scale.set(1, 0.95, 0.75); back.position.set(0, 0.0, -0.03); g.add(back);
  [[-0.06, 0.07, 0.085, 0.4], [0.0, 0.085, 0.09, 0.0], [0.06, 0.07, 0.085, -0.4]].forEach(([x, y, z, rz]) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 6), hairM); f.position.set(x, y, z); f.rotation.set(1.9, 0, rz); g.add(f); });
  [[0.02, 0.13, -0.02, 0.4, 0.2], [-0.05, 0.12, -0.05, -0.6, -0.3], [0.07, 0.1, -0.06, 0.2, 0.9], [-0.02, 0.06, -0.12, -1.4, 0]].forEach(([x, y, z, rx, rz]) => {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 5), hairM); t.position.set(x, y, z); t.rotation.set(rx, 0, rz); g.add(t); });
  // 目
  for (const sx of [-1, 1]) {
    if (awake) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), ink); e.scale.set(1, 1.3, 0.5); e.position.set(sx * 0.042, 0.012, R * 0.93); g.add(e); }
    else { const e = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0055, 4, 10, Math.PI), ink); e.position.set(sx * 0.042, 0.016, R * 0.92); e.rotation.z = Math.PI; g.add(e); }
    const ch = new THREE.Mesh(new THREE.CircleGeometry(0.02, 10), new THREE.MeshBasicMaterial({ color: 0xf2908a, transparent: true, opacity: 0.6 }));
    ch.position.set(sx * 0.068, -0.02, R * 0.9); ch.rotation.y = sx * 0.5; g.add(ch);
  }
  // 口：寝ている時は小さく開いた口（いびき）、起きたら「えっ」の口
  const m = new THREE.Mesh(new THREE.SphereGeometry(awake ? 0.02 : 0.016, 10, 8), L(0x8a3a3a)); m.scale.set(awake ? 0.9 : 1.1, awake ? 1.2 : 0.8, 0.4); m.position.set(0, -0.05, R * 0.9); g.add(m);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  if (awake) { g.position.set(0, 0.745, -0.335); g.rotation.x = -0.12; }
  else { g.position.set(0, 0.255, -0.715); g.rotation.x = -Math.PI / 2; }
  return g;
}
function buildHome(scene, H) {
  const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const pieces = []; // 壊れて飛ぶ部品
  const group = new THREE.Group(); scene.add(group);
  const mk = (geo, mat, x, y, z, piece = false, ry = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(H.x + x, y, H.z + z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true;
    scene.add(m); if (piece) pieces.push(m); return m;
  };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const W = 10, D = 9, HT = 3.1; // 家の大きさ（x幅・z奥行・壁の高さ）
  // 敷地
  const lawn = mk(B(14, 0.08, 15.5), L(0x9aa47a), 0, 0.04, 0);
  // 床と畳
  const tatami = tex(64, 64, (x) => { x.fillStyle = '#c9c08a'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#6f6a3e'; x.lineWidth = 2; x.strokeRect(1, 1, 30, 62); x.strokeRect(33, 1, 30, 30); x.strokeRect(33, 33, 30, 30); for (let i = 0; i < 64; i += 3) { x.fillStyle = '#bfb57f'; x.fillRect(0, i, 64, 1); } });
  tatami.wrapS = tatami.wrapT = THREE.RepeatWrapping; tatami.repeat.set(2, 2);
  mk(B(W, 0.5, D), L(0x8c7a5c), 0, 0.25, 0);
  mk(new THREE.PlaneGeometry(W - 0.6, D - 0.6), L(0xffffff, { map: tatami }), 0, 0.52, 0).rotation.x = -Math.PI / 2;
  // 壁（内側も見えるよう両面）、窓つき前面
  const wallTex = tex(64, 32, (x) => { x.fillStyle = '#e9dcc4'; x.fillRect(0, 0, 64, 32); for (let i = 0; i < 64; i += 4) { x.fillStyle = '#dccfb6'; x.fillRect(i, 0, 1, 32); } });
  const inner = tex(64, 32, (x) => { x.fillStyle = '#f3ecdc'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#c9b48d'; x.fillRect(0, 27, 64, 5); x.fillStyle = '#8fb6d8'; x.fillRect(40, 6, 12, 15); x.fillStyle = '#e46a4a'; x.fillRect(42, 8, 8, 4); x.fillStyle = '#fff'; x.fillRect(8, 8, 10, 12); x.fillStyle = '#d33'; x.fillRect(9, 9, 8, 2); });
  const innerM = L(0xffffff, { map: inner, emissive: 0x4a4236 });
  const wallM = [innerM, innerM, L(0x8d7b60), L(0x8d7b60), L(0xffffff, { map: wallTex }), innerM];
  const wallMi = [innerM, innerM, L(0x8d7b60), L(0x8d7b60), innerM, L(0xffffff, { map: wallTex })];
  // 前面（南）は3枚に分け、ひとつに窓
  const winTex = tex(32, 32, (x) => { x.fillStyle = '#e9dcc4'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#5e4a36'; x.fillRect(4, 6, 24, 18); x.fillStyle = '#9fc3cc'; x.fillRect(6, 8, 9, 14); x.fillRect(17, 8, 9, 14); x.fillStyle = '#f4eee0'; x.fillRect(6, 8, 4, 14); });
  const winM = [...wallM]; winM[4] = L(0xffffff, { map: winTex }); winM[5] = L(0xffffff, { map: winTex });
  const thick = 0.25, y = 0.5 + HT / 2;
  mk(B(W / 3, HT, thick), wallM, -W / 3, y, D / 2, true);
  mk(B(W / 3, HT, thick), winM, 0, y, D / 2, true);
  mk(B(W / 3, HT, thick), wallM, W / 3, y, D / 2, true);
  mk(B(W, HT, thick), wallMi, 0, y, -D / 2, true);
  mk(B(thick, HT, D / 2), wallM, -W / 2, y, -D / 4, true); mk(B(thick, HT, D / 2), wallM, -W / 2, y, D / 4, true);
  mk(B(thick, HT, D / 2), wallM, W / 2, y, -D / 4, true); mk(B(thick, HT, D / 2), wallM, W / 2, y, D / 4, true);
  // 天井と瓦屋根（切妻）
  const ceil = mk(B(W, 0.12, D), L(0xd8ccb2), 0, 0.5 + HT + 0.06, 0, true);
  const roofM = L(0x4d5a66);
  const rl = mk(B(W + 1.2, 0.3, D / 2 + 1.2), roofM, 0, 0.5 + HT + 1.2, -D / 4 - 0.2, true); rl.rotation.x = -0.42;
  const rr = mk(B(W + 1.2, 0.3, D / 2 + 1.2), roofM, 0, 0.5 + HT + 1.2, D / 4 + 0.2, true); rr.rotation.x = 0.42;
  const ridge = mk(B(W + 1.3, 0.35, 0.6), L(0x3d4752), 0, 0.5 + HT + 2.1, 0, true);
  // 室内：布団、本人、目覚まし、ランドセル、机、照明
  const bed = new THREE.Group(); bed.position.set(H.x, 0.52, H.z + 0.6); scene.add(bed);
  const b = (w, h, d, c, x, y, z, o = {}, parent = bed) => { const m = new THREE.Mesh(B(w, h, d), L(c, o)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  // 和布団と寝ている本人（支給モデル）。寝姿と起き上がりの2ポーズを切り替える
  const HM = HOME_MODELS, FS = 1.8, FZ = 0.12;
  const pose = (sc) => { const g = sc.clone(true); g.scale.setScalar(FS); g.position.set(0, 0, FZ); bed.add(g); return g; };
  const sleepG = pose(HM.sleep), sitG = pose(HM.sit);
  sitG.traverse((o) => { if (/Shikibuton|Mattress|Pillow/.test(o.name)) o.visible = false; }); // 敷布団・枕は寝姿の方を共用
  // 寝息で上下する掛け布団（布団・柄・折り返しをまとめる）
  const kake = new THREE.Group(); sleepG.add(kake);
  sleepG.children.filter((o) => /Kakebuton|Kasuri|Quilt_fold/.test(o.name)).forEach((o) => kake.attach(o));
  const man = sleepG;
  const headG = new THREE.Object3D(); bed.add(headG);
  const HS = new THREE.Vector3(0, 0.283 * FS, -0.732 * FS + FZ), HU = new THREE.Vector3(0, 0.809 * FS, -0.331 * FS + FZ);
  const home = { sitK: 0 };
  // k=0 寝ている 〜 k=1 上半身を起こす（途中でポーズを切り替え、少し弾ませる）
  const sit = (k) => {
    home.sitK = k;
    const up = k > 0.35; sleepG.visible = !up; sitG.visible = up;
    const u = Math.min(1, Math.max(0, (k - 0.35) / 0.3));
    sitG.scale.set(FS, FS * (0.9 + 0.1 * u + Math.sin(u * Math.PI) * 0.06), FS);
    headG.position.copy(up ? HU : HS);
  };
  sit(0);
  // 足元で丸まっているうちに出てくる「Z」の文字（顔の近く）
  const zN = tex(32, 32, (x) => { x.fillStyle = '#fff'; x.strokeStyle = '#3a5a78'; x.lineWidth = 4; x.font = 'bold 26px sans-serif'; x.strokeText('Z', 7, 26); x.fillText('Z', 7, 26); });
  const zzzNear = [0, 1, 2].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: zN, transparent: true, depthWrite: false })); sp.renderOrder = 6; scene.add(sp); return sp; });
  // 目覚まし（遅刻寸前）
  const clockTex = tex(64, 64, (x) => { x.fillStyle = '#fff8e8'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#d43c33'; x.beginPath(); x.arc(32, 32, 31, 0, 7); x.lineWidth = 5; x.strokeStyle = '#d43c33'; x.stroke();
    x.fillStyle = '#3a2a26'; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; x.fillRect(32 + Math.cos(a) * 22 - 1.5, 32 + Math.sin(a) * 22 - 1.5, 3, 3); }
    x.strokeStyle = '#222'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(32, 32); x.lineTo(32, 16); x.moveTo(32, 32); x.lineTo(43, 37); x.stroke(); });
  // 目覚まし：シンプルな丸い時計（文字盤は正面だけ）＋上に2つのベル、短い脚
  const alarm = new THREE.Group(); alarm.position.set(1.5, 0.25, -1.6); alarm.rotation.y = 0.35; bed.add(alarm);
  { const red = L(0xd43c33), dark = L(0x5a2a26), R = 0.2;
    const bodyG = new THREE.CylinderGeometry(R, R, 0.13, 20); bodyG.rotateX(Math.PI / 2);   // 円の面が前後を向く
    const face = L(0xffffff, { map: clockTex });
    const m = new THREE.Mesh(bodyG, [red, face, red]); m.castShadow = true; alarm.add(m);
    for (const sx of [-1, 1]) {
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), red); bell.position.set(sx * 0.12, R + 0.02, 0); bell.rotation.z = -sx * 0.45; alarm.add(bell);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.07, 6), dark); leg.position.set(sx * 0.11, -R - 0.01, 0); leg.rotation.z = sx * 0.4; alarm.add(leg);
    }
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 6), dark); knob.position.set(0, R + 0.04, 0); alarm.add(knob);
  }
  // ランドセルと机
  b(0.6, 0.7, 0.35, 0xc0392b, -2.8, 0.35, -2.6);
  b(1.6, 0.08, 0.8, 0x9b7a52, 3.0, 1.1, -3.3); b(0.08, 1.1, 0.8, 0x8a6a45, 2.25, 0.55, -3.3); b(0.08, 1.1, 0.8, 0x8a6a45, 3.75, 0.55, -3.3);
  // 天井の照明（消えている）と壁のカレンダー
  { const lampM = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.15, 12), L(0xf4f0e6, { emissive: 0x333022 })); lampM.position.y = -0.16; ceil.add(lampM); } // 天井といっしょに消える（オープニングで画面をふさがない）
  // 玄関ドアと表札
  const door = mk(B(1.1, 2.1, 0.1), L(0x6b4f36), 3.6, 1.55, D / 2 + 0.16, true);
  // 自宅の塀（前面）と郵便受け
  const fenceObs = [];
  for (const [x0, x1] of [[-7, -1.8], [1.8, 7]]) {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    const m = mk(B(w, 1.1, 0.25), L(0xb8b7ad), cx, 0.55, 7.5, true);
    fenceObs.push({ kind: 'fence', x0: H.x + x0, x1: H.x + x1, z0: H.z + 7.35, z1: H.z + 7.65, x: H.x + cx, z: H.z + 7.5, breakable: true, mass: 0.6, breakSpeed: 0.3, value: 30, label: '自宅の塀', homeMesh: m });
  }
  const box = { x0: H.x - W / 2, x1: H.x + W / 2, z0: H.z - D / 2, z1: H.z + D / 2 };
  const obstacle = { kind: 'home', ...box, x: H.x, z: H.z, breakable: true, mass: 22, breakSpeed: 1.5, value: VALUE.home, label: '自宅' };
  const sleeper = new THREE.Vector3(H.x, 1.05, H.z + 0.6 - 1.2);
  // 寝ている場所（布団の頭側）。ここは学校でも踏めない
  const bedObstacle = { kind: 'bed', x: H.x, z: H.z + 0.3, r: 1.5, breakable: false, bounce: 0, label: '布団' };
  // 光の柱
  const pillarMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'varying vec2 vUv; uniform float uTime; uniform float uAlpha; void main(){ float a=(1.0-vUv.y)*0.55+0.08; a*=0.75+0.25*sin(vUv.y*30.0-uTime*3.0); float edge=1.0-abs(vUv.x-0.5)*2.0; gl_FragColor=vec4(1.0,0.86,0.45,a*uAlpha*(0.4+0.6*edge)); }',
  });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 140, 16, 1, true), pillarMat);
  pillar.position.set(H.x, 70, H.z); pillar.renderOrder = 5; scene.add(pillar);
  // Zzz（ビルボード文字）
  const zTex = tex(64, 32, (x) => { x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.strokeStyle = '#3a5a78'; x.lineWidth = 4; x.strokeText('Zzz', 8, 24); x.fillText('Zzz', 8, 24); });
  const zzz = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, depthTest: false, transparent: true }));
  zzz.scale.set(4, 2, 1); zzz.position.set(H.x + 1.5, 8.5, H.z); zzz.renderOrder = 6; scene.add(zzz);
  for (const p of pieces) { p.userData.home = { pos: p.position.clone(), quat: p.quaternion.clone() }; }
  return Object.assign(home, { pieces, bed, kake, head: man, headG, sit, zzzNear, alarm, pillar, zzz, obstacle, bedObstacle, fenceObs, sleeper, box, door, broken: false, W, D, HT, ceil, roof: [rl, rr, ridge] });
}

// ---------- 破壊者モード（裏ステージ）：同じコースに、壊して楽しい物を足す ----------
// ・外周を高圧線でぐるりと囲む（青い雷が走り、跳ね返りは2倍、跳ね返った瞬間に周りへ衝撃波）
// ・道路の端にプロパンをたくさん、町にタンクローリーを走らせる、海の街にはコンテナ船と豪華客船
// 破壊者モード（夜）の町は「開発がさらに進んだ未来の町」。元のコースの設計図を書き換えて作り直す
const DEV = {
  // 海の街：右側を埋め立てて街に。フェリーは埋め立て地の手前で折り返す
  5: (sp) => ({ ...sp, islands: [...sp.islands, { x: 312, z: -170, r: 140 }, { x: 312, z: -390, r: 140 }, { x: 268, z: -565, r: 92 }],
    towns: [...sp.towns, [175, 300, -610, -70]], grids: [...sp.grids, { rect: [178, 300, -470, -78], gx: 54, gz: 50 }],
    ships: sp.ships.map((s) => ({ ...s, x1: Math.min(s.x1, 105) })), boats: { ...sp.boats, coast: [[-235, 140, -86]] }, autoGas: 5,
    devSky: [{ m: 'pf_sky_b', x: 240, z: -300 }, { m: 'pf_sky_a', x: 270, z: -420 }, { m: 'pf_sky_e', x: 240, z: -180 }] }),
  // 工事現場：まわりは街、中にも高層ビルが建ち始めている
  9: (sp) => {
    // マップを左右に60mずつ広げ、まわりを住宅・マンション・ビルの街にする。現場の中は高層ビル・クレーン・資材の岩
    const wide = (P) => P.map(([x, z]) => [x === -300 ? -360 : x === 190 ? 250 : x, z]);
    return { ...sp, bounds: [-360, 250, -690, 130], playBounds: undefined, pylons: [],
      roads: [...sp.roads.map((q) => ({ ...q, pts: wide(q.pts) })), { pts: [[-330, 40], [-330, -560]], w: 9 }, { pts: [[220, 40], [220, -560]], w: 9 }],
      towns: [...sp.towns.map((t) => [t[0] === -300 ? -360 : t[0], t[1] === 190 ? 250 : t[1], t[2], t[3]]), [-360, -245, -560, 40], [140, 250, -560, 40]],
      grids: [...sp.grids.map((g) => ({ ...g, rect: [g.rect[0] === -300 ? -360 : g.rect[0], g.rect[1] === 190 ? 250 : g.rect[1], g.rect[2], g.rect[3]] })), { rect: [-360, -245, -550, 30], gx: 56, gz: 48 }, { rect: [140, 250, -550, 30], gx: 56, gz: 48 }],
      towers: [...[-20, -130, -250, -370, -490].map((z, k) => T(k % 2 ? 'office' : 'mansion', -318, z, 'E')), ...[-60, -180, -300, -420, -520].map((z, k) => T(k % 2 ? 'mansion' : 'office', 228, z, 'W')),
        T('mansion', -300, 80, 'S'), T('office', 200, 80, 'S'), T('mansion', -300, -640, 'S'), T('office', 200, -640, 'S')],
      cranes: [...sp.cranes.map((c) => ({ ...c })), { x: -110, z: -230, ph: 0.8 }, { x: 100, z: -360, ph: 2.2, w: -0.7 }, { x: -240, z: -420, ph: 3.9 }, { x: 20, z: -480, ph: 5.1, w: -0.7 }, { x: -300, z: -60, ph: 1.7 }, { x: 200, z: -230, ph: 4.4, w: -0.7 }],
      scatter: [...sp.scatter, { type: 'rock', x: -50, z: -300, sx: 1.15, sz: 1.0, r0: 10, r1: 245, n: 45, rect: [-290, 180, -540, -60] }],
      devGas: [[-335, -95], [-335, -300], [-335, -480], [225, -120], [225, -330], [225, -470], [-280, 75], [180, 75], [-120, -470], [90, -230], [-240, -250]].map(([x, z]) => ({ x, z }))
        .concat([[-290, -200], [175, -400], [-290, -380], [170, -160]].map(([x, z]) => ({ x, z, type: 'dome' }))),
      devSky: [{ m: 'pf_sky_a', x: -160, z: -250 }, { m: 'pf_sky_c', x: 100, z: -200 }, { m: 'pf_sky_b', x: -60, z: -400 }, { m: 'pf_sky_a', x: 80, z: -520 }, { m: 'pf_sky_e', x: -200, z: -520 },
        { m: 'pf_sky_d', x: -310, z: -560 }, { m: 'pf_sky_e', x: 210, z: -10 }, { m: 'pf_sky_b', x: -300, z: 20 }] };
  },
  // 氷の湖：湖のまわりも町になった
  7: (sp) => ({ ...sp, towns: [...sp.towns, [-245, -150, -560, 0], [150, 245, -560, 0]],
    grids: [...sp.grids, { rect: [-245, -150, -555, -5], gx: 56, gz: 50 }, { rect: [150, 245, -555, -5], gx: 56, gz: 50 }],
    // 町のあちこちにガソスタとガスの玉、回るクレーン
    devGas: [[-200, -60], [-200, -395], [-200, -540], [200, -70], [200, -250], [200, -450], [-215, -300], [215, -545]].map(([x, z]) => ({ x, z }))
      .concat([[-205, -140], [205, -160], [-210, -470], [210, -520], [-180, -20]].map(([x, z]) => ({ x, z, type: 'dome' }))),
    cranes: [...sp.cranes.map((c) => ({ ...c })), { x: -200, z: -320, ph: 1.1, w: -0.7 }, { x: 200, z: -170, ph: 2.9 }, { x: 200, z: -520, ph: 4.6, w: -0.7 }] }),
  // 山のある町：山の段々に沿って住宅地が広がり、山を切り開いた住宅地もある
  3: (sp) => ({ ...sp, towns: [...sp.towns, [-240, 240, -520, -80]],
    grids: [...sp.grids, { rect: [-240, 240, -520, -90], gx: 52, gz: 46 }], autoGas: 10,
    // 山の中腹（平らな段）にガソスタ1軒とクレーン1台。ふもとの町にもガソスタを足す
    devGas: [{ x: -84, z: -300, fixed: true }, ...[[-120, 60], [120, 85], [250, 60], [-260, -150], [-200, -470], [150, -490], [-200, -640], [200, -625], [-290, -330], [210, -120]].map(([x, z]) => ({ x, z }))],
    cranes: [...sp.cranes.map((c) => ({ ...c })), { x: 158, z: -300, ph: 2.4, R: 16, keep: true }] }),
  // 工場地帯：ベルトコンベアは撤去。道路のあちこちにピンクの加速板（乗ると超加速）
  6: (sp) => ({ ...sp, conveyors: [], pads: [
    { x: -100, z: -60, dx: -1, dz: 0 }, { x: 60, z: -60, dx: 1, dz: 0 }, { x: 0, z: -120, dx: 0, dz: -1 }, { x: 0, z: -300, dx: 0, dz: -1 }, { x: 0, z: -500, dx: 0, dz: -1 },
    { x: -230, z: -250, dx: -1, dz: 0 }, { x: 70, z: -250, dx: 1, dz: 0 }, { x: -100, z: -440, dx: -1, dz: 0 }, { x: -180, z: -150, dx: 0, dz: -1 }, { x: -180, z: -350, dx: 0, dz: -1 }, { x: -180, z: -540, dx: 0, dz: -1 }, { x: 60, z: -440, dx: 1, dz: 0 }] }),
  // 大都会：ビルはさらに高く・多く、空をつくスカイタワー
  10: (sp) => ({ ...sp, towers: (sp.towers || []).map((t) => t.m === 'office' ? { ...t, m: 'pf_sky_d' } : t.m === 'mansion' ? { ...t, m: 'pf_sky_e' } : t),
    devSky: [{ m: 'pf_mega', x: -60, z: -230 }, { m: 'pf_mega', x: 80, z: -230 }, { m: 'pf_sky_d', x: 260, z: -560 }, { m: 'pf_sky_d', x: -280, z: -560 }, { m: 'pf_sky_d', x: 75, z: -620 }, { m: 'pf_sky_e', x: -75, z: -620 }],
    bigFall: true }),
};
export function destroyDef(def) {
  if (DEV[def.id] && def._spec) {
    def = freeCourse(DEV[def.id](def._spec));
    // 作り直した設計図にも、ガスタンク・ガスドームを入れ直す（通常のコース一覧と同じ処理）
    if (def.tanks) def.gas = [...def.gas, ...def.tanks.map((t) => ({ ...t, type: 'tank' }))];
    if (def.domes) def.gas = [...def.gas, ...def.domes.map((t) => ({ ...t, type: 'dome' }))];
    // 足すガソスタ・ガスの玉：道路・水・スタート・家・ほかのガス・ジャンプ台・穴をよけて、近くの空いた所に置く
    const B = def.bounds, rd = (def.roads || []).filter((q) => q.x0 !== undefined);
    const ok = (x, z, m) => x > B[0] + 20 && x < B[1] - 20 && z > B[2] + 20 && z < B[3] - 20
      && !rd.some((q) => x + m > q.x0 && x - m < q.x1 && z + m > q.z0 && z - m < q.z1)
      && !(def.lakes || []).some((l) => ((x - l.x) / (l.rx + m)) ** 2 + ((z - l.z) / (l.rz + m)) ** 2 < 1)
      && Math.hypot(x - def.start.x, z - def.start.z) > 60 && Math.hypot(x - def.home.x, z - def.home.z) > 60
      && !def.gas.some((g) => Math.hypot(g.x - x, g.z - z) < 34) && !(def.ramps || []).some((r) => Math.hypot(r.x - x, r.z - z) < 30)
      && !(def.pits || []).some((q) => Math.hypot(q.x - x, q.z - z) < q.r + m + 4);
    for (const g of def.devGas || []) {
      const m = g.type === 'dome' ? 12 : 10; let pos = null;
      if (g.fixed) pos = [g.x, g.z];
      for (let r = 0; r <= 60 && !pos; r += 6) for (let k = 0; k < (r ? 12 : 1) && !pos; k++) { const a = k / 12 * Math.PI * 2, x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r; if (ok(x, z, m)) pos = [x, z]; }
      if (pos) def.gas.push({ x: Math.round(pos[0]), z: Math.round(pos[1]), ...(g.type ? { type: g.type } : {}) });
    }
  }
  let sd = (def.seed || 1) * 7919 + 11; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const roads = (def.roads || []).filter((q) => q.x0 !== undefined && Math.max(q.x1 - q.x0, q.z1 - q.z0) > 60 && Math.min(q.x1 - q.x0, q.z1 - q.z0) >= 5);
  const extra = [];
  for (let k = 0; k < 400 && extra.length < 16 && roads.length; k++) {
    const q = roads[Math.floor(r() * roads.length)], along = q.x1 - q.x0 > q.z1 - q.z0, t = 0.1 + r() * 0.8, side = r() < 0.5 ? -1 : 1;
    const x = along ? q.x0 + (q.x1 - q.x0) * t : (side < 0 ? q.x0 + 1.8 : q.x1 - 1.8), z = along ? (side < 0 ? q.z0 + 1.8 : q.z1 - 1.8) : q.z0 + (q.z1 - q.z0) * t;
    if (Math.hypot(x - def.start.x, z - def.start.z) < 60 || Math.hypot(x - def.home.x, z - def.home.z) < 60) continue;
    if ([...(def.gas || []), ...extra].some((g) => Math.hypot(g.x - x, g.z - z) < 45)) continue;
    extra.push({ x, z, type: 'propane' });
  }
  const ships = [...(def.ships || [])];
  if (def.theme === 'sea' && def.id === 5) {
    ships.push({ x0: -200, x1: 40, z: -610, v: 7, len: 70, w: 16, deck: 3.5, phase: 0.3, type: 'container', value: 1500000, label: 'コンテナ船' });
    ships.push({ x0: -170, x1: -10, z: -560, v: 6, len: 80, w: 18, deck: 4, phase: 0.7, type: 'cruise', value: 5000000, label: '豪華客船' });
  }
  // 夜（破壊者モード）は、ばらまきの岩を4割に減らす（引っかかって止まりにくく、壊して進める町に）
  const scatter = (def.scatter || []).map((sc) => sc.type === 'rock' ? { ...sc, n: Math.round(sc.n * 0.4) } : sc);
  return { ...def, scatter, destroy: true, bigFall: true, gas: [...(def.gas || []), ...extra], ships, lorries: 4, edgePylons: 0, edgeLoop: true, pylons: (def.pylons || []).filter((p) => !p.edge), playBounds: def.bounds, edgeSkip: [] };
}
