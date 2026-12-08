// 破壊演出：本物の破片・瓦礫・土煙・火球・火花・衝撃波・擦れ跡
import * as THREE from 'three';
import { ZERO } from './assets.js';

export const G = 32; // 少し重めの重力でドスンと落とす
let groundFn = () => 0;
export function setGroundFn(fn) { groundFn = fn; }

// ---- ビルボード粒子（1描画） ----
const PVERT = `
attribute vec3 iPos; attribute vec4 iCol; attribute float iSize; attribute float iRot;
varying vec4 vCol; varying vec2 vUv;
void main(){
  vCol=iCol; vUv=position.xy;
  vec4 mv=modelViewMatrix*vec4(iPos,1.0);
  float c=cos(iRot), s=sin(iRot);
  vec2 p=vec2(c*position.x-s*position.y, s*position.x+c*position.y);
  mv.xy+=p*iSize;
  gl_Position=projectionMatrix*mv;
}`;
const PFRAG = `
varying vec4 vCol; varying vec2 vUv; uniform float uHard; uniform sampler2D uTex;
void main(){
  float d=length(vUv)*2.0;
  float a; vec3 c=vCol.rgb;
  if(uHard>0.5){ a=step(d,1.0); }
  else {
    vec4 t=texture2D(uTex, vUv+0.5);
    a=t.a*smoothstep(1.0,0.6,d);
    c*=mix(0.72,1.12,t.r)*mix(0.85,1.08,vUv.y+0.5); // もこもこの陰影（下ほど暗い）
  }
  if(a<0.01) discard;
  gl_FragColor=vec4(c, vCol.a*a);
}`;
// 煙のもこもこ模様（起動時にキャンバスで作る）
function cloudTexture() {
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * 6.28, r = Math.random() * S * 0.28, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, rad = S * (0.12 + Math.random() * 0.16);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); const v = 150 + Math.random() * 105;
    gr.addColorStop(0, `rgba(${v},${v},${v},0.55)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}
let CLOUD = null;
class Particles {
  constructor(scene, max, additive, hard = false) {
    this.max = max; this.n = 0;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.size = new Float32Array(max); this.rot = new Float32Array(max);
    this.aPos = new THREE.InstancedBufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.InstancedBufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.InstancedBufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage);
    this.aRot = new THREE.InstancedBufferAttribute(this.rot, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.aPos); g.setAttribute('iCol', this.aCol); g.setAttribute('iSize', this.aSize); g.setAttribute('iRot', this.aRot);
    g.instanceCount = 0;
    if (!CLOUD) CLOUD = cloudTexture();
    const m = new THREE.ShaderMaterial({ vertexShader: PVERT, fragmentShader: PFRAG, uniforms: { uHard: { value: hard ? 1 : 0 }, uTex: { value: CLOUD } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 3 : 2;
    scene.add(this.mesh);
    this.geo = g;
    // CPU側の状態
    this.p = []; for (let i = 0; i < max; i++) this.p.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s0: 1, s1: 1, r: 1, g: 1, b: 1, a: 1, r1: 1, g1: 1, b1: 1, drag: 1, grav: 0, rot: 0, vr: 0 });
    this.alive = 0; this.cursor = 0;
  }
  spawn(o) {
    let p = null;
    for (let k = 0; k < this.max; k++) { const i = (this.cursor + k) % this.max; if (this.p[i].life <= 0) { p = this.p[i]; this.cursor = i + 1; break; } }
    if (!p) { p = this.p[this.cursor % this.max]; this.cursor++; }
    p.x = o.x; p.y = o.y; p.z = o.z; p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0;
    p.life = p.max = o.life || 1; p.s0 = o.s0 ?? 1; p.s1 = o.s1 ?? p.s0; p.drag = o.drag ?? 1.5; p.grav = o.grav ?? 0;
    const c0 = o.c0 || [1, 1, 1], c1 = o.c1 || c0;
    p.r = c0[0]; p.g = c0[1]; p.b = c0[2]; p.r1 = c1[0]; p.g1 = c1[1]; p.b1 = c1[2]; p.a = o.a ?? 1; p.rot = Math.random() * 6.28; p.vr = (Math.random() - .5) * (o.spin ?? 1.5);
  }
  update(dt) {
    let n = 0;
    for (const p of this.p) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) continue;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy = p.vy * k - p.grav * dt; p.vz *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt;
      if (p.y < 0.05 && p.grav > 0) { p.y = 0.05; p.vy *= -0.3; p.vx *= .6; p.vz *= .6; }
      const t = 1 - p.life / p.max;
      this.pos[n * 3] = p.x; this.pos[n * 3 + 1] = p.y; this.pos[n * 3 + 2] = p.z;
      this.size[n] = p.s0 + (p.s1 - p.s0) * t; this.rot[n] = p.rot;
      const fade = t < 0.1 ? t / 0.1 : 1 - (t - 0.1) / 0.9;
      this.col[n * 4] = p.r + (p.r1 - p.r) * t; this.col[n * 4 + 1] = p.g + (p.g1 - p.g) * t; this.col[n * 4 + 2] = p.b + (p.b1 - p.b) * t; this.col[n * 4 + 3] = p.a * Math.max(0, fade);
      n++;
    }
    this.geo.instanceCount = n;
    this.aPos.needsUpdate = this.aCol.needsUpdate = this.aSize.needsUpdate = this.aRot.needsUpdate = true;
    this.aPos.addUpdateRange(0, n * 3); this.aCol.addUpdateRange(0, n * 4); this.aSize.addUpdateRange(0, n); this.aRot.addUpdateRange(0, n);
  }
  clear() { for (const p of this.p) p.life = 0; }
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _m = new THREE.Matrix4(), _w = new THREE.Vector3();

// 剛体っぽく飛んで、転がって、瓦礫として残る物体の共通処理
function stepBody(b, dt) {
  if (b.rest) return false;
  b.vy -= G * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  _w.set(b.wx * dt, b.wy * dt, b.wz * dt);
  const ang = _w.length();
  if (ang > 1e-5) { _q.setFromAxisAngle(_w.divideScalar(ang), ang); b.q.premultiply(_q); }
  const floor = b.floor + groundFn(b.x, b.z);
  if (b.y < floor) {
    b.y = floor;
    if (b.vy < -2.5) { b.vy *= -0.28; b.bounced = (b.bounced || 0) + 1; }
    else b.vy = 0;
    const f = Math.exp(-7 * dt);
    b.vx *= f; b.vz *= f; b.wx *= f; b.wy *= f; b.wz *= f;
    if (b.vx * b.vx + b.vz * b.vz + b.vy * b.vy < 0.4 && b.wx * b.wx + b.wy * b.wy + b.wz * b.wz < 0.4) b.rest = true;
    return true; // 接地
  }
  return false;
}

export class FX {
  constructor(scene, assets, audio) {
    this.scene = scene; this.assets = assets; this.audio = audio;
    this.dust = new Particles(scene, 900, false);
    this.fire = new Particles(scene, 420, true);
    this.spark = new Particles(scene, 1400, true, true);
    // 爆発の閃光で周りを照らす光（1つを使い回す）
    this.light = new THREE.PointLight(0xffb060, 0, 70, 1.6); this.light.position.set(0, -100, 0); scene.add(this.light);
    this.lightI = 0;
    this.smokers = []; // 燃え続ける車などの煙の柱
    this.shake = 0; this.hitstop = 0; this.flash = 0;
    this.shotId = 0;
    // 汎用の小さな瓦礫（色つき箱）
    this.boxMax = 360;
    const bm = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bm, this.boxMax);
    this.boxes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.boxMax * 3).fill(1), 3);
    this.boxes.castShadow = false; this.boxes.receiveShadow = true; this.boxes.frustumCulled = false;
    for (let i = 0; i < this.boxMax; i++) this.boxes.setMatrixAt(i, ZERO);
    scene.add(this.boxes);
    this.boxState = []; this.boxCursor = 0;
    for (let i = 0; i < this.boxMax; i++) this.boxState.push({ used: false, rest: true, q: new THREE.Quaternion(), sx: 1, sy: 1, sz: 1 });
    // 建物の本物の破片（モデル×セルごとのインスタンス）
    this.chunkSets = new Map();
    // 衝撃波リング
    this.rings = [];
    const rg = new THREE.RingGeometry(0.82, 1, 40); rg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.visible = false; m.renderOrder = 4; scene.add(m); this.rings.push({ m, t: 0, max: 1, r: 10 });
    }
    // 水面の波紋（白い輪がゆっくり広がって消える）
    this.ripples = [];
    const wg = new THREE.RingGeometry(0.86, 1, 48); wg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false; m.renderOrder = 3; scene.add(m); this.ripples.push({ m, t: 0, max: 1, r0: 2, r1: 20, d: 0 });
    }
    // 地面の擦れ跡・焦げ跡
    this.skidMax = 700;
    const sm = new THREE.MeshBasicMaterial({ color: 0x2a241d, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2);
    this.skids = new THREE.InstancedMesh(sg, sm, this.skidMax); this.skids.frustumCulled = false; this.skids.renderOrder = 1;
    for (let i = 0; i < this.skidMax; i++) this.skids.setMatrixAt(i, ZERO);
    scene.add(this.skids); this.skidCursor = 0;
    // 飛んでいく車・小物（各バッチのインスタンス行列を直接動かす）
    this.flyers = [];
  }

  // ---------- 生成 ----------
  rng() { return Math.random(); }
  addShake(v) { this.shake = Math.min(2.2, this.shake + v); }
  addHitstop(t) { this.hitstop = Math.max(this.hitstop, t); }

  puff(x, y, z, n, speed, size, color = [0.78, 0.74, 0.66], life = 1.6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = speed * (0.3 + Math.random() * 0.7);
      const c = color.map(v => v * (0.85 + Math.random() * 0.25));
      this.dust.spawn({ x: x + (Math.random() - .5) * size, y: y + Math.random() * size * .5, z: z + (Math.random() - .5) * size, vx: Math.cos(a) * s, vy: Math.random() * speed * .5 + 1, vz: Math.sin(a) * s, life: life * (0.6 + Math.random() * 0.6), s0: size * .6, s1: size * (1.6 + Math.random()), c0: c, a: 0.75, drag: 2.2 });
    }
  }
  sparks(x, y, z, n, dirx = 0, dirz = 0, speed = 14, size = 1, life = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      this.spark.spawn({ x, y, z, vx: Math.cos(a) * speed * Math.random() + dirx * speed * .6, vy: Math.random() * speed * .8 + 2, vz: Math.sin(a) * speed * Math.random() + dirz * speed * .6, life: (0.25 + Math.random() * 0.45) * life, s0: 0.45 * size, s1: 0.15 * size, c0: [1, 0.95, 0.6], c1: [1, 0.35, 0.05], a: 1, drag: 1.2, grav: 22, spin: 0 });
    }
  }
  explosion(x, y, z, power = 1) {
    // 閃光 → 火球（膨らみながら上昇）→ 黒煙の柱 → 火の粉、地面を走る土煙
    this.fire.spawn({ x, y: y + 2, z, life: 0.16, s0: 9 * power, s1: 16 * power, c0: [1, 0.97, 0.85], c1: [1, 0.7, 0.3], a: 1, drag: 0 });
    for (let i = 0; i < 34 * power; i++) {
      const a = Math.random() * 6.283, e = Math.random() * 1.3, s = (4 + Math.random() * 11) * power;
      this.fire.spawn({ x: x + (Math.random() - .5) * 2, y: y + 1 + Math.random() * 2, z: z + (Math.random() - .5) * 2, vx: Math.cos(a) * Math.cos(e) * s, vy: Math.sin(e) * s + 5, vz: Math.sin(a) * Math.cos(e) * s, life: 0.45 + Math.random() * 0.6, s0: 2.5 * power, s1: (6 + Math.random() * 4) * power, c0: [1, 0.82, 0.42], c1: [0.55, 0.12, 0.03], a: 0.95, drag: 3.4, grav: -6 });
    }
    for (let i = 0; i < 26 * power; i++) {
      const a = Math.random() * 6.283, s = (1.5 + Math.random() * 4) * power;
      this.dust.spawn({ x: x + (Math.random() - .5) * 3, y: y + 2 + Math.random() * 3, z: z + (Math.random() - .5) * 3, vx: Math.cos(a) * s, vy: 3 + Math.random() * 5, vz: Math.sin(a) * s, life: 3.5 + Math.random() * 2.5, s0: 3.5 * power, s1: (12 + Math.random() * 6) * power, c0: [0.16, 0.14, 0.13], c1: [0.42, 0.4, 0.39], a: 0.85, drag: 0.9, grav: -2.2 });
    }
    this.groundWave(x, z, 14 * power, [0.62, 0.57, 0.5], 18);
    this.sparks(x, y + 1, z, 40 * power, 0, 0, 26);
    for (let i = 0; i < 12 * power; i++) this.box(x, y + 1, z, (Math.random() - .5) * 26, 8 + Math.random() * 14, (Math.random() - .5) * 26, 0.3 + Math.random() * 0.4, 0.15, 0.3 + Math.random() * 0.4, new THREE.Color(0x2a2522));
    this.scorch(x, z, 6 * power);
    this.flashLight(x, y + 4, z, 9 * power);
    this.addShake(0.9 * power); this.addHitstop(0.09); this.flash = Math.max(this.flash, 0.5);
    this.audio && this.audio.explosion(power);
  }
  // 地面を這って広がる土煙（衝撃波の代わり）
  groundWave(x, z, speed, color, n = 24) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + Math.random() * 0.2, s = speed * (0.7 + Math.random() * 0.5);
      this.dust.spawn({ x: x + Math.cos(a) * 3, y: 0.8 + Math.random(), z: z + Math.sin(a) * 3, vx: Math.cos(a) * s, vy: 0.5 + Math.random(), vz: Math.sin(a) * s, life: 1.6 + Math.random() * 1.2, s0: 2.5, s1: 7 + Math.random() * 4, c0: color.map(v => v * (0.9 + Math.random() * 0.2)), a: 0.7, drag: 2.2 });
    }
  }
  flashLight(x, y, z, i) { this.light.position.set(x, y, z); this.lightI = Math.max(this.lightI, i); }
  smoke(x, y, z, t = 4) { this.smokers.push({ x, y, z, t, max: t, acc: 0 }); }
  // 水面の波紋：size は大きさの目安。3重の輪が少しずつ遅れて広がる
  ripple(x, z, size = 10, n = 3) {
    for (let k = 0; k < n; k++) {
      const r = this.ripples.reduce((a, b) => (b.t <= 0 && b.d <= 0) ? b : (a.t <= 0 && a.d <= 0 ? a : (b.t < a.t ? b : a)));
      r.t = r.max = 1.3 + k * 0.35; r.d = k * 0.18; r.r0 = size * 0.25; r.r1 = size * (1.6 + k * 0.6);
      r.m.position.set(x, 0.12, z); r.m.scale.setScalar(r.r0); r.m.material.opacity = 0; r.m.visible = k === 0;
    }
  }
  ring(x, z, r, life = 0.5) {
    const ring = this.rings.find(r => r.t <= 0) || this.rings[0];
    ring.t = ring.max = life; ring.r = r; ring.m.position.set(x, 0.3, z); ring.m.visible = true;
  }
  skid(x, z, angle, w, len, alpha = 0.5) {
    _q.setFromAxisAngle(_v.set(0, 1, 0), angle);
    _m.compose(_v.set(x, 0.03, z), _q, _s.set(w, 1, len));
    this.skids.setMatrixAt(this.skidCursor, _m); this.skids.instanceMatrix.needsUpdate = true;
    this.skidCursor = (this.skidCursor + 1) % this.skidMax;
  }
  scorch(x, z, r) { for (let i = 0; i < 4; i++) this.skid(x + (Math.random() - .5) * r * .4, z + (Math.random() - .5) * r * .4, Math.random() * 3, r * (0.8 + Math.random() * .5), r * (0.8 + Math.random() * .5)); }

  box(x, y, z, vx, vy, vz, sx, sy, sz, color) {
    const i = this.boxCursor; this.boxCursor = (this.boxCursor + 1) % this.boxMax;
    const b = this.boxState[i];
    Object.assign(b, { used: true, rest: false, x, y, z, vx, vy, vz, wx: (Math.random() - .5) * 14, wy: (Math.random() - .5) * 10, wz: (Math.random() - .5) * 14, sx, sy, sz, floor: sy * 0.4, shot: this.shotId, bounced: 0 });
    b.q.identity();
    this.boxes.setColorAt(i, color); this.boxes.instanceColor.needsUpdate = true;
  }

  // 建物を本物の破片に砕く（vx,vz:学校から受けた勢い、spin:回転による接線方向）
  shatter(info, matrix, vx, vz, power, cx, cz) {
    let set = this.chunkSets.get(info.id);
    if (!set) {
      const cap = info.size.y > 12 ? 3 : 8;
      set = { cap, slot: 0, meshes: info.chunks.map(c => {
        const m = new THREE.InstancedMesh(c.geo, info.chunkMat, cap); m.count = cap; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
        for (let i = 0; i < cap; i++) m.setMatrixAt(i, ZERO);
        m.visible = false; this.scene.add(m); return m;
      }), bodies: [] };
      for (let s = 0; s < cap; s++) set.bodies.push(info.chunks.map(() => ({ q: new THREE.Quaternion(), rest: true, used: false })));
      this.chunkSets.set(info.id, set);
    }
    const slot = set.slot; set.slot = (set.slot + 1) % set.cap;
    _q.setFromRotationMatrix(matrix);
    const base = new THREE.Vector3().setFromMatrixPosition(matrix);
    info.chunks.forEach((c, k) => {
      const b = set.bodies[slot][k];
      _v.copy(c.offset).applyQuaternion(_q).add(base);
      // 中心からの向き＋押された向き＋上向き。高い位置ほど遠くへ
      const ox = _v.x - cx, oz = _v.z - cz, ol = Math.hypot(ox, oz) || 1;
      const hgt = c.offset.y / info.size.y;
      const push = 0.55 + Math.random() * 0.6;
      Object.assign(b, { used: true, rest: false, x: _v.x, y: _v.y, z: _v.z,
        vx: vx * push + ox / ol * (3 + power * 4) * (0.5 + Math.random()), vz: vz * push + oz / ol * (3 + power * 4) * (0.5 + Math.random()),
        vy: 4 + hgt * 10 * power + Math.random() * 6 * power,
        wx: (Math.random() - .5) * 6 * power, wy: (Math.random() - .5) * 4, wz: (Math.random() - .5) * 6 * power,
        floor: Math.min(c.half.x, c.half.y, c.half.z) * 0.9, shot: this.shotId, bounced: 0 });
      b.q.copy(_q);
      set.meshes[k].visible = true;
    });
    // 細かい瓦礫と土煙
    const col = info.colors;
    const n = Math.round(10 + power * 12);
    for (let i = 0; i < n; i++) {
      const s = 0.4 + Math.random() * 1.2;
      const c = (i % 3 === 0 ? col.roof : col.wall).clone().multiplyScalar(0.8 + Math.random() * 0.35);
      this.box(base.x + (Math.random() - .5) * info.size.x * .7, 1 + Math.random() * info.size.y * .7, base.z + (Math.random() - .5) * info.size.z * .7,
        vx * (0.4 + Math.random()) + (Math.random() - .5) * 10, 5 + Math.random() * 12 * power, vz * (0.4 + Math.random()) + (Math.random() - .5) * 10, s, s * (0.4 + Math.random() * .6), s, c);
    }
    this.puff(base.x, 1, base.z, 8 + Math.round(power * 6), 6 + power * 4, Math.max(3, info.size.x * .35), [0.78, 0.74, 0.66], 3.2);
    this.groundWave(base.x, base.z, 6 + power * 5, [0.74, 0.7, 0.62], 14);
    // 細かい破片（ガラス・瓦）
    for (let i = 0; i < 6 + power * 6; i++) this.spark.spawn({ x: base.x + (Math.random() - .5) * info.size.x, y: 2 + Math.random() * info.size.y * 0.6, z: base.z + (Math.random() - .5) * info.size.z, vx: vx * 0.6 + (Math.random() - .5) * 14, vy: 4 + Math.random() * 10, vz: vz * 0.6 + (Math.random() - .5) * 14, life: 0.8 + Math.random() * 0.6, s0: 0.28, s1: 0.2, c0: [0.75, 0.85, 0.9], c1: [0.4, 0.45, 0.5], a: 0.9, drag: 0.6, grav: 26, spin: 0 });
    return slot;
  }

  // 車や小物を丸ごと吹っ飛ばす
  launch(batch, index, matrix, vx, vy, vz, opts = {}) {
    _v.setFromMatrixPosition(matrix); _q.setFromRotationMatrix(matrix);
    const f = { batch, index, x: _v.x, y: _v.y, z: _v.z, vx, vy, vz, q: _q.clone(), wx: (Math.random() - .5) * 9, wy: (Math.random() - .5) * 8, wz: (Math.random() - .5) * 9, rest: false, floor: 0, bounced: 0,
      boom: opts.boom ?? -1, onBoom: opts.onBoom, shot: this.shotId, h: opts.h || 1 };
    this.flyers.push(f);
    return f;
  }

  // ---------- 更新 ----------
  update(dt) {
    this.dust.update(dt); this.fire.update(dt); this.spark.update(dt);
    // 汎用瓦礫
    let changed = false;
    for (let i = 0; i < this.boxMax; i++) {
      const b = this.boxState[i];
      if (!b.used || b.rest) continue;
      stepBody(b, dt);
      _m.compose(_v.set(b.x, b.y, b.z), b.q, _s.set(b.sx, b.sy, b.sz));
      this.boxes.setMatrixAt(i, _m); changed = true;
    }
    if (changed) this.boxes.instanceMatrix.needsUpdate = true;
    // 建物の破片
    for (const set of this.chunkSets.values()) {
      for (let s = 0; s < set.cap; s++) {
        const bodies = set.bodies[s];
        for (let k = 0; k < bodies.length; k++) {
          const b = bodies[k];
          if (!b.used || b.rest) continue;
          const wasAir = b.y > b.floor + 0.2;
          const hit = stepBody(b, dt);
          if (hit && wasAir && b.bounced === 1) { this.puff(b.x, 0.5, b.z, 3, 4, 3, [0.75, 0.72, 0.64], 1.8); if (Math.random() < 0.5) this.sparks(b.x, 0.3, b.z, 3, 0, 0, 6); }
          _m.compose(_v.set(b.x, b.y, b.z), b.q, _s.set(1, 1, 1));
          set.meshes[k].setMatrixAt(s, _m); set.meshes[k].instanceMatrix.needsUpdate = true;
        }
      }
    }
    // 吹っ飛ぶ車・小物
    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const f = this.flyers[i];
      if (f.boom > 0) { f.boom -= dt; if (f.boom <= 0) { f.onBoom && f.onBoom(f); f.vy += 9; f.wx += 6; } }
      if (!f.rest) {
        f.floor = 0;
        const wasAir = f.y > 0.3;
        if (stepBody(f, dt) && wasAir && f.bounced === 1) { this.sparks(f.x, 0.4, f.z, 6); this.audio && this.audio.thud(0.4); }
        // 地面にめり込まないよう少し浮かせる（姿勢は自由）
        _m.compose(_v.set(f.x, f.y + f.h * 0.5 * (1 - Math.abs(new THREE.Vector3(0, 1, 0).applyQuaternion(f.q).y)), f.z), f.q, _s.set(1, 1, 1));
        f.batch.set(f.index, _m);
      }
    }
    // 衝撃波
    for (const r of this.rings) {
      if (r.t <= 0) continue;
      r.t -= dt;
      const t = 1 - r.t / r.max;
      const e = 1 - Math.pow(1 - t, 3);
      r.m.scale.setScalar(Math.max(0.01, r.r * e));
      r.m.material.opacity = 0.85 * (1 - t);
      if (r.t <= 0) r.m.visible = false;
    }
    for (const r of this.ripples) {
      if (r.d > 0) { r.d -= dt; if (r.d > 0) continue; r.m.visible = true; }
      if (r.t <= 0) continue;
      r.t -= dt;
      const t = 1 - r.t / r.max, e = 1 - Math.pow(1 - t, 2.2);
      r.m.scale.setScalar(r.r0 + (r.r1 - r.r0) * e);
      r.m.material.opacity = 0.75 * (1 - t) * Math.min(1, t * 8);
      if (r.t <= 0) r.m.visible = false;
    }
    this.lightI *= Math.exp(-6 * dt); this.light.intensity = this.lightI * 60;
    for (let i = this.smokers.length - 1; i >= 0; i--) {
      const m = this.smokers[i]; m.t -= dt; m.acc += dt;
      if (m.f) { m.x = m.f.x; m.y = m.f.y; m.z = m.f.z; }
      while (m.acc > 0.12) { m.acc -= 0.12; const k = m.t / m.max; this.dust.spawn({ x: m.x + (Math.random() - .5), y: m.y + 1, z: m.z + (Math.random() - .5), vx: (Math.random() - .5) * 1.5 + 1.2, vy: 4 + Math.random() * 2, vz: (Math.random() - .5) * 1.5, life: 2.5 + Math.random(), s0: 1.5, s1: 6 + Math.random() * 3, c0: [0.14, 0.13, 0.12], c1: [0.4, 0.39, 0.38], a: 0.65 * k + 0.1, drag: 0.6, grav: -1 }); if (Math.random() < 0.3) this.fire.spawn({ x: m.x, y: m.y + 0.8, z: m.z, vy: 3, life: 0.4, s0: 1.4, s1: 0.6, c0: [1, 0.6, 0.2], c1: [0.6, 0.1, 0.02], a: k, drag: 1 }); }
      if (m.t <= 0) this.smokers.splice(i, 1);
    }
    this.shake *= Math.exp(-5.5 * dt);
    this.flash *= Math.exp(-7 * dt);
  }

  // リプレイ用：このショットで発生した演出だけ消す
  clearShot(id) {
    for (let i = 0; i < this.boxMax; i++) { const b = this.boxState[i]; if (b.used && b.shot === id) { b.used = false; this.boxes.setMatrixAt(i, ZERO); } }
    this.boxes.instanceMatrix.needsUpdate = true;
    for (const set of this.chunkSets.values()) for (let s = 0; s < set.cap; s++) set.bodies[s].forEach((b, k) => { if (b.used && b.shot === id) { b.used = false; b.rest = true; set.meshes[k].setMatrixAt(s, ZERO); set.meshes[k].instanceMatrix.needsUpdate = true; } });
    this.flyers = this.flyers.filter(f => f.shot !== id);
    this.dust.clear(); this.fire.clear(); this.spark.clear(); this.smokers.length = 0; this.lightI = 0;
    for (const r of this.rings) { r.t = 0; r.m.visible = false; }
    for (const r of this.ripples) { r.t = 0; r.d = 0; r.m.visible = false; }
  }
  // ショット開始時のチャンクスロット位置を記録して巻き戻せるようにする
  snapshotSlots() { const s = new Map(); for (const [k, v] of this.chunkSets) s.set(k, v.slot); return { slots: s, box: this.boxCursor, skid: this.skidCursor }; }
  restoreSlots(snap) { for (const [k, v] of this.chunkSets) v.slot = snap.slots.has(k) ? snap.slots.get(k) : 0; this.boxCursor = snap.box; }
}
