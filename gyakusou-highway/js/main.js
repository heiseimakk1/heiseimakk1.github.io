import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { toCreasedNormals, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Sound } from './sound.js';
import { createFamily } from './family.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// ---------- renderer ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
let renderH = 540; // 内部の縦解像度。少し粗くしてレトロな質感に（重い端末ではさらに下げる）
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070f);
scene.fog = new THREE.FogExp2(0x0b0f1c, 0.0062); // 高速なので遠くまで見えるように
const camera = new THREE.PerspectiveCamera(80, 1, 0.1, 1500); scene.add(camera);
const maxAniso = renderer.capabilities.getMaxAnisotropy();

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.45, 1.0);
composer.addPass(bloom);
const VS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// 広角レンズ：たる型ゆがみ＋端ほど強い放射ブラー・ぼかし・色収差
const lens = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uSpeed: { value: 0 }, uSlow: { value: 0 }, uEmo: { value: 0 }, uFlash: { value: 0 }, uRed: { value: 0 }, uAspect: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime,uSpeed,uSlow,uEmo,uFlash,uRed,uAspect;uniform vec2 uRes;varying vec2 vUv;
  void main(){
    vec2 c=vUv-.5; vec2 ca=c*vec2(uAspect,1.); float r2=dot(ca,ca);
    c*=(1.+.24*r2)/(1.+.24*.3);
    float r=length(c*vec2(uAspect,1.)); float rr=length(c)*2.;
    float edge=smoothstep(.2,1.05,rr); edge*=edge;
    float rad=edge*(.03+uSpeed*.06+uSlow*.03);
    float gb=edge*(3.+uSpeed*3.)/uRes.y;
    float ab=edge*(.014+uSlow*.012)+.001;
    vec3 col=vec3(0.);float tw=0.;
    if(edge<.002){ col=vec3(texture2D(tDiffuse,.5+c*(1.+ab)).r, texture2D(tDiffuse,.5+c).g, texture2D(tDiffuse,.5+c*(1.-ab)).b); tw=1.; } else // 軽量化：中心はそのまま
    for(int i=0;i<6;i++){
      float f=float(i)/5.; float a=f*17.3;
      vec2 jit=vec2(cos(a)/uAspect,sin(a))*gb*(.25+f);
      vec2 p=.5+c*(1.-rad*f)+jit; float w=exp(-f*1.4);
      col.r+=texture2D(tDiffuse,.5+(p-.5)*(1.+ab)).r*w;
      col.g+=texture2D(tDiffuse,p).g*w;
      col.b+=texture2D(tDiffuse,.5+(p-.5)*(1.-ab)).b*w; tw+=w;
    }
    col/=tw;
    float l=dot(col,vec3(.2126,.7152,.0722));
    col=mix(col,vec3(l)*vec3(.6,.86,1.3),uSlow*.55);
    col=mix(col,vec3(l*1.3,l*.25,l*.2),uRed*.6);
    if(uEmo>0.){ // 結果の静止画：彩度とコントラストを上げ、暗部は青紫・明部は橙ピンクに寄せる
      float L=dot(col,vec3(.2126,.7152,.0722)); vec3 sat=mix(vec3(L),col,1.4);
      vec3 tone=mix(vec3(.36,.30,.75),vec3(1.1,.72,.5),smoothstep(.0,.55,L));
      vec3 e=sat*(.86+.4*tone)+vec3(.02,.012,.06)*(1.-smoothstep(.0,.3,L));
      e=(e-.5)*1.12+.5; float sky=smoothstep(.15,.85,vUv.y); e+=vec3(.05,.03,.12)*sky*(1.-smoothstep(.0,.35,L));
      col=mix(col,max(e,0.),uEmo);
    }
    col*=1.-smoothstep(.4,1.15,rr)*(.7+uSlow*.2-uEmo*.15);
    col+=uFlash*vec3(.9,.95,1.);
    gl_FragColor=vec4(col,1.);
  }`
});
composer.addPass(lens);
composer.addPass(new OutputPass());
// レトロな色と質感：色の段数を落としてディザ、走査線、粒子
const retro = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 } },
  vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 uRes;uniform float uTime;varying vec2 vUv;
  float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
  float bay(vec2 a){return b2(.5*a)*.25+b2(a);}
  float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
    vec2 px=floor(vUv*uRes);
    vec3 c=texture2D(tDiffuse,vUv).rgb;
    float l=dot(c,vec3(.299,.587,.114));
    c=mix(vec3(l),c,1.18);
    c+=vec3(-.004,.018,.032)*(1.-smoothstep(0.,.45,l));
    c*=mix(vec3(1.),vec3(1.07,1.,.88),smoothstep(.45,1.,l));
    c=floor(clamp(c,0.,1.)*40.+bay(px))/40.; // 色の段階を細かくして、赤い光などのまだら模様を目立たなくする
    c*=.92+.08*mod(px.y,2.);
    c+=(hs(px+floor(uTime*24.))-.5)*.03;
    gl_FragColor=vec4(c,1.);
  }`
});
composer.addPass(retro);

function resize() {
  const w = innerWidth, h = innerHeight; const pr = Math.min(1.5, renderH / h) * (window.__lite ? .7 : 1); // 設定の「画質：軽い」で解像度を下げる
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  composer.setPixelRatio(pr); composer.setSize(w, h);
  const rw = Math.round(w * pr), rh = Math.round(h * pr);
  lens.uniforms.uRes.value.set(rw, rh); retro.uniforms.uRes.value.set(rw, rh);
  camera.aspect = w / h; lens.uniforms.uAspect.value = w / h; setShift(viewShift);
}
let viewShift = 0; // 横長の画面のタイトルで、絵を右にずらす量（画面の幅に対する割合）
function setShift(s) { viewShift = s; const w = innerWidth, h = innerHeight; if (Math.abs(s) < .001) camera.clearViewOffset(); else camera.setViewOffset(w, h, -s * w, 0, w, h); camera.updateProjectionMatrix() }
const wide = () => innerWidth > innerHeight * 1.25;
let needResize = false; addEventListener('resize', () => { needResize = true }); resize(); // 画面サイズの変化は次に描く直前に反映（その間に画面が消えないように）
function baseFov(extra) { // 横方向が常に広角になるように縦FOVを決める
  const hf = THREE.MathUtils.degToRad(76 + extra);
  const v = 2 * Math.atan(Math.tan(hf / 2) / camera.aspect);
  return clamp(THREE.MathUtils.radToDeg(v), 72, 106);
}

// ---------- textures ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso; return t;
}
const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.55)'); r.addColorStop(.5, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w) });
const poolTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w) });
const beamTex = canvasTex(64, 256, (g, w, h) => { const l = g.createLinearGradient(0, h, 0, 0); l.addColorStop(0, 'rgba(255,255,255,.9)'); l.addColorStop(.35, 'rgba(255,255,255,.35)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(.3, 'rgba(0,0,0,0)'); s.addColorStop(.7, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = s; g.fillRect(0, 0, w, h) });

// asphalt: 幅18m × 長さ20mを1枚に
const ROAD_W = 18, TILE = 20;
let noiseSeed = 1; const nrand = () => (noiseSeed = (noiseSeed * 16807) % 2147483647) / 2147483647;
function drawAsphalt(g, w, h, mode) {
  g.fillStyle = mode === 'c' ? '#2b2c30' : '#9a9a9a'; g.fillRect(0, 0, w, h);
  noiseSeed = 7;
  for (let i = 0; i < 26000; i++) { const x = nrand() * w, y = nrand() * h, v = nrand(); const s = 1 + (nrand() * 2 | 0);
    if (mode === 'c') g.fillStyle = v < .5 ? `rgba(0,0,0,${.25 + v * .3})` : `rgba(200,200,210,${(v - .5) * .22})`; else g.fillStyle = v < .5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.3)';
    g.fillRect(x, y, s, s) }
  const mx = x => (x + ROAD_W / 2) / ROAD_W * w, my = z => z / TILE * h;
  if (mode === 'c') { // わだち（少し濡れて黒い）
    for (let l = 0; l < 4; l++) for (const o of [-.85, .85]) { const cx = mx(-5.25 + l * 3.5 + o); const gr = g.createLinearGradient(cx - 18, 0, cx + 18, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(cx - 18, 0, 36, h) }
  }
  g.fillStyle = mode === 'c' ? '#d9d9d2' : '#303030';
  for (const ex of [-7, 7]) g.fillRect(mx(ex) - (.1 / ROAD_W * w), 0, .2 / ROAD_W * w, h);
  for (let l = 1; l < 4; l++) { const x = mx(-7 + l * 3.5); g.fillRect(x - .075 / ROAD_W * w, my(2), .15 / ROAD_W * w, my(8)) }
}
const roadC = canvasTex(1024, 1024, (g, w, h) => drawAsphalt(g, w, h, 'c'));
const roadR = canvasTex(512, 512, (g, w, h) => drawAsphalt(g, w, h, 'r'), false);
const ROAD_LEN = 640;
for (const t of [roadC, roadR]) { t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, ROAD_LEN / TILE) }

// ---------- environment ----------
scene.add(new THREE.HemisphereLight(0x3a4a78, 0x0a0a0c, 0.55));
const moon = new THREE.DirectionalLight(0x8fa6ff, 0.35); moon.position.set(-30, 60, -20); scene.add(moon);

const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, ROAD_LEN), new THREE.MeshStandardMaterial({ map: roadC, roughnessMap: roadR, roughness: .72, metalness: 0, bumpMap: roadR, bumpScale: .6, envMapIntensity: .55 }));
road.rotation.x = -Math.PI / 2; road.position.z = 30 - ROAD_LEN / 2; scene.add(road);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, -2.5, -400); scene.add(ground);

// 中央分離帯(左)とガードレール(右)
const concreteTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7d7f82'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .15})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2) } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h * .82, w, h * .18) });
concreteTex.wrapS = THREE.RepeatWrapping; concreteTex.repeat.set(ROAD_LEN / 6, 1);
const barrier = new THREE.Mesh(new THREE.BoxGeometry(.5, .95, ROAD_LEN), [null, null, null, null, null, null].map(() => new THREE.MeshStandardMaterial({ map: concreteTex, roughness: .9 })));
const bMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: .9 }); barrier.material = bMat;
barrier.position.set(-8.6, .47, 30 - ROAD_LEN / 2); scene.add(barrier);
const railMat = new THREE.MeshStandardMaterial({ color: 0xc9cdd2, metalness: .85, roughness: .32, envMapIntensity: 1.2 });
const rail = new THREE.Mesh(new THREE.BoxGeometry(.06, .32, ROAD_LEN), railMat); rail.position.set(8.55, .72, 30 - ROAD_LEN / 2); scene.add(rail);

// 繰り返し配置する物（支柱・反射板・街灯）
const SPAN = 360;
const repeaters = [];
function addRepeater(mesh, count, spacing, place) { mesh.count = count; mesh.frustumCulled = false; scene.add(mesh); repeaters.push({ mesh, count, spacing, place, dummy: new THREE.Object3D() }) }
const postGeo = new THREE.BoxGeometry(.12, .9, .12);
addRepeater(new THREE.InstancedMesh(postGeo, new THREE.MeshStandardMaterial({ color: 0x8c9096, metalness: .7, roughness: .4 }), 180, 2, (d, z) => d.position.set(8.62, .45, z)));
const reflGeo = new THREE.BoxGeometry(.1, .1, .02);
addRepeater(new THREE.InstancedMesh(reflGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .55, .15).multiplyScalar(3.2) }), 72, 5, (d, z) => d.position.set(8.5, .98, z)));
addRepeater(new THREE.InstancedMesh(reflGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(.9, .95, 1).multiplyScalar(2.6) }), 72, 5, (d, z) => d.position.set(-8.32, .98, z + 2.5)));
// 路面の道路鋲（キャッツアイ）
addRepeater(new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .04, .12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .9, .6).multiplyScalar(1.6) }), 108, 10, (d, z, i) => d.position.set([-3.5, 0, 3.5][i % 3], .02, z + 1)));

// 街灯（ナトリウム灯）
const lampCol = new THREE.Color(1, .58, .22);
const lamps = [];
const lampPoolTex = canvasTex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillRect(w * .617, 0, w, h) }); // 街灯の下を丸く照らし、ガードレールの外は切る
const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c6066, metalness: .8, roughness: .45 });
// 軽量化：24本の街灯を部品ごとにまとめて描く（144回→6回）。見た目は同じ
const LAMP_N = 24;
const lampParts = [ // [形, 材質, その部品の位置（side=1の時）]
  [new THREE.CylinderGeometry(.09, .14, 10.5, 8), poleMat, side => new THREE.Matrix4().makeTranslation(0, 5.25, 0)],
  [new THREE.CylinderGeometry(.06, .06, 2.6, 6), poleMat, side => new THREE.Matrix4().makeTranslation(-side * 1.25, 10.3, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))],
  [new THREE.BoxGeometry(.8, .16, .36), poleMat, side => new THREE.Matrix4().makeTranslation(-side * 2.5, 10.2, 0)],
  [new THREE.PlaneGeometry(.66, .26), new THREE.MeshBasicMaterial({ color: lampCol.clone().multiplyScalar(9), fog: false, side: THREE.DoubleSide }), side => new THREE.Matrix4().makeTranslation(-side * 2.5, 10.11, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))],
  [new THREE.PlaneGeometry(15, 15), new THREE.MeshBasicMaterial({ map: lampPoolTex, color: lampCol.clone().multiplyScalar(.32), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }),
    side => new THREE.Matrix4().makeTranslation(-side * 2.5, .02, 0).multiply(new THREE.Matrix4().makeScale(side, 1, 1)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))], // 路面（ガードレールの内側）だけを照らす
].map(([geo, mat, f]) => { const m = new THREE.InstancedMesh(geo, mat, LAMP_N); m.frustumCulled = false; scene.add(m); return { m, f } });
const lampGlowGeo = new THREE.BufferGeometry(); lampGlowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LAMP_N * 3), 3));
const lampGlow = new THREE.Points(lampGlowGeo, new THREE.PointsMaterial({ map: glowTex, color: lampCol.clone().multiplyScalar(1.6), size: 5, sizeAttenuation: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
lampGlow.frustumCulled = false; scene.add(lampGlow);
function makeLamp(side) { const g = new THREE.Object3D(); g.position.x = side * 9.3; return { g, side } }
for (let i = 0; i < 12; i++) { lamps.push({ ...makeLamp(1), base: -i * 40 }); lamps.push({ ...makeLamp(-1), base: -i * 40 - 20 }) }
const _lm = new THREE.Matrix4(), _lt = new THREE.Matrix4();
function updateLamps() {
  const pa = lampGlowGeo.attributes.position.array;
  lamps.forEach((l, i) => { _lt.makeTranslation(l.g.position.x, 0, l.g.position.z);
    for (const p of lampParts) { _lm.copy(_lt).multiply(p.f(l.side)); p.m.setMatrixAt(i, _lm) }
    pa[i * 3] = l.g.position.x - l.side * 2.5; pa[i * 3 + 1] = 10; pa[i * 3 + 2] = l.g.position.z });
  for (const p of lampParts) p.m.instanceMatrix.needsUpdate = true; lampGlowGeo.attributes.position.needsUpdate = true;
}
// ---------- 標識：記録が分かる案内標識とキロポスト ----------
const SIGN_GREEN = '#00703c', SIGN_BLUE = '#1b4fa3';
const signFont = (w, s) => `${w} ${s}px "Gyakusou JP","Hiragino Sans","Noto Sans JP",sans-serif`;
function rrect(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h) }
function drawGuide(g, w, h, o) { // 文字を大きく太く、少ない情報で（走りながら読めるように）
  g.fillStyle = o.bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#fff'; g.lineWidth = 10; rrect(g, 12, 12, w - 24, h - 24, 22); g.stroke();
  g.fillStyle = '#fff'; rrect(g, 40, 58, 120, 140, 14); g.fill();
  g.fillStyle = o.bg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = signFont(900, o.route.length > 2 ? 46 : 64); g.fillText(o.route, 100, 130, 108);
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = signFont(900, 120); g.fillText(o.main, 190, 132, 470);
  if (o.noKm) { g.textAlign = 'right'; g.font = signFont(700, 56); g.fillText(o.roman, w - 60, 140); return }
  g.textAlign = 'right'; g.font = signFont(900, 170); g.fillText(o.value, w - 130, 140, 300);
  g.font = signFont(900, 64); g.fillText('km', w - 40, 172);
}
const signBackMat = new THREE.MeshStandardMaterial({ color: 0x55595f, metalness: .6, roughness: .5 });
function roadShadow(w, d) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ alphaMap: poolTex, color: 0x000000, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.rotation.x = -Math.PI / 2; m.position.y = .028; m.scale.set(1, 1, 1); return m } // 上の障害物の影を路面に
function makeGantry(withFace) {
  const g = new THREE.Group(); const m = poleMat;
  for (const x of [-9.6, 9.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.4, 6.4, .4), m); p.position.set(x, 3.2, 0); g.add(p) }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(19.6, .55, .55), m); beam.position.y = 6.0; g.add(beam);
  const back = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3.1, .1), signBackMat); back.position.set(0, 6.0, .28); g.add(back);
  g.add(roadShadow(17.4, 2.4));
  let face = null, cv = null, tex = null;
  if (withFace) {
    cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256;
    tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
    face = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, fog: false, toneMapped: false })); // 自ら光る標識（白飛びしない明るさで、遠くからでも読める）
    face.position.set(0, 6.0, .34); g.add(face);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.25, .4, .35), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: .35 })); halo.scale.set(18, 7, 1); halo.position.set(0, 6.0, .5); g.add(halo);
    for (const x of [-3, 0, 3]) { const lm = new THREE.Mesh(new THREE.BoxGeometry(.5, .08, .25), poleMat); lm.position.set(x, 4.66, .7); g.add(lm) } // 標識照明
  }
  scene.add(g); return { g, cv, tex, val: null };
}
const ROAD_SIGNS = [{ bg: SIGN_BLUE, route: '!', main: '逆走注意', roman: 'Wrong Way', value: '', noKm: true }];
function setGuide(G, o) { drawGuide(G.cv.getContext('2d'), 1024, 256, o); G.tex.needsUpdate = true }
const kmSign = makeGantry(true), bestSign = makeGantry(true);
const plainGantries = [makeGantry(true)].map((gg, i) => ({ ...gg, base: -300 })); // 逆走注意は少なめ（約1kmに1枚）
// キロポスト（100mごと）
const kps = Array.from({ length: 5 }, () => {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.2, 6), new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: .5 })); post.position.y = .6; g.add(post);
  const cv = document.createElement('canvas'); cv.width = 96; cv.height = 128; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.5, .66), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.3, 1.3, 1.3) })); plate.position.set(0, 1.45, .04); g.add(plate);
  g.position.x = 9.05; scene.add(g); return { g, cv, tex, val: null };
});
// 歩道橋（飛ぶとぶつかる。奥行きがある）
const bridge = (() => {
  const g = new THREE.Group(); const conc = new THREE.MeshStandardMaterial({ color: 0x8d9096, roughness: .85 }), blue = new THREE.MeshStandardMaterial({ color: 0x2d5f9e, roughness: .5, metalness: .3 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(24, .9, 3.0), conc); deck.position.y = 5.2; g.add(deck);
  for (const z of [-1.55, 1.55]) { const gd = new THREE.Mesh(new THREE.BoxGeometry(24, .7, .12), blue); gd.position.set(0, 5.05, z); g.add(gd); const rl = new THREE.Mesh(new THREE.BoxGeometry(24, .08, .08), blue); rl.position.set(0, 6.6, z * .95); g.add(rl); for (let x = -11.5; x <= 11.5; x += .5) { const b = new THREE.Mesh(new THREE.BoxGeometry(.04, .95, .04), blue); b.position.set(x, 6.1, z * .95); g.add(b) } }
  for (const x of [-10.4, 10.4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.7, 4.8, .7), conc); p.position.set(x, 2.4, 0); g.add(p);
    for (let i = 0; i < 10; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.6, .5, .5), conc); st.position.set(x + Math.sign(x) * 2.2, 5 - i * .5, -1.2 - i * .5); g.add(st) } }
  const plate = canvasTex(512, 64, (q, w, h) => { q.fillStyle = '#2d5f9e'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = signFont(900, 40); q.fillText('ぎゃくそう歩道橋', w / 2, h / 2 + 2) });
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(4.8, .6), new THREE.MeshStandardMaterial({ map: plate, emissiveMap: plate, emissive: 0xffffff, emissiveIntensity: .5 })); pm.position.set(0, 5.05, 1.62); g.add(pm);
  const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .85, .6).multiplyScalar(4) }); for (const x of [-6, 0, 6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.6, .05, .2), lampM); l.position.set(x, 4.73, 0); g.add(l) }
  const people = []; const pm2 = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: .9 });
  for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.add(capsule([0, .3, 0], [0, 1.2, 0], .17, pm2)); p.add(sph(.13, pm2, [0, 1.48, 0])); p.position.set(rnd(-9, 9), 5.65, rnd(-.8, .8)); p.userData.v = rnd(.6, 1.2) * (Math.random() < .5 ? -1 : 1); g.add(p); people.push(p) }
  g.add(roadShadow(17.4, 4.6)); g.visible = false; scene.add(g); return { g, people };
})();
const warnSign = (() => { // 予告看板
  const g = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 3.6, 6), poleMat); pole.position.y = 1.8; g.add(pole);
  const tx = canvasTex(512, 320, (q, w, h) => { q.fillStyle = SIGN_GREEN; q.fillRect(0, 0, w, h); q.strokeStyle = '#fff'; q.lineWidth = 8; rrect(q, 12, 12, w - 24, h - 24, 18); q.stroke(); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = signFont(900, 70); q.fillText('この先 歩道橋', w / 2, 112); q.font = signFont(700, 30); q.fillText('Footbridge ahead・Do not jump', w / 2, 166); q.font = signFont(900, 92); q.fillText('300m', w / 2, 270) });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.62), new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: .7, roughness: .5 })); p.position.set(0, 3.2, .06); g.add(p);
  g.position.x = 9.6; g.visible = false; scene.add(g); return { g };
})();
function drawKp(k, n) { const g = k.cv.getContext('2d'); g.fillStyle = SIGN_GREEN; g.fillRect(0, 0, 96, 128); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(5, 5, 86, 118); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = signFont(700, 22); g.fillText('kp', 48, 38); g.font = signFont(900, 40); g.fillText((n / 10).toFixed(1), 48, 92); k.tex.needsUpdate = true }

// 空・星・遠くの街
let starMat = null, emo = 0;
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uEmo: { value: 0 } },
  vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform float uEmo;varying vec3 vP;void main(){float h=vP.y;vec3 c=mix(vec3(.06,.05,.07),vec3(.012,.018,.04),smoothstep(0.,.35,h));c+=vec3(.16,.07,.03)*exp(-abs(h)*14.)*(.6+.4*smoothstep(-.6,.2,vP.x));'+
    'vec3 e=mix(vec3(.24,.08,.22),vec3(.03,.06,.22),smoothstep(0.,.4,h));e=mix(e,vec3(.01,.015,.07),smoothstep(.45,1.,h));e+=vec3(.6,.26,.08)*exp(-abs(h)*10.)*(.5+.5*smoothstep(-.6,.3,vP.x));c=mix(c,e,uEmo);gl_FragColor=vec4(c,1.);}' })); // uEmo：結果画面の、夕焼けの残る紫の夜空
scene.add(sky);
{ const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, y = rnd(.08, 1); const r = Math.sqrt(1 - y * y); p.set([Math.cos(a) * r * 1100, y * 1100, Math.sin(a) * r * 1100], i * 3) }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(p, 3));
  starMat = new THREE.PointsMaterial({ color: 0xaab4ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 }); scene.add(new THREE.Points(gg, starMat)) }
const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.9, .95, 1.1).multiplyScalar(2), fog: false, depthWrite: false })); moonSpr.scale.set(60, 60, 1); moonSpr.position.set(-420, 380, -900); scene.add(moonSpr);
const winTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#05060a'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 8) for (let x = 3; x < w; x += 7) if (Math.random() < .35) { g.fillStyle = Math.random() < .7 ? '#ffd9a0' : '#bfe2ff'; g.globalAlpha = rnd(.3, 1); g.fillRect(x, y, 4, 4) } g.globalAlpha = 1 });
{ const n = 260, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ map: winTex, fog: false, color: 0x8a8a8a }), n); const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const side = Math.random() < .5 ? -1 : 1; const h = rnd(15, 90); d.position.set(side * rnd(110, 520), h / 2 - 8, rnd(-1000, -250)); d.scale.set(rnd(14, 40), h, rnd(14, 40)); d.updateMatrix(); im.setMatrixAt(i, d.matrix) } scene.add(im) }

// 火花
const SPK = 160; const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(.04, .04, .22), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .55, .15).multiplyScalar(2.5), fog: false }), SPK);
sparks.frustumCulled = false; scene.add(sparks); const spk = []; let spkHead = 0;
for (let i = 0; i < SPK; i++) spk.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() });
function emitSparks(pos, n, spread, vel) { for (let i = 0; i < n; i++) { const s = spk[spkHead = (spkHead + 1) % SPK]; s.life = rnd(.3, .9); s.p.copy(pos); s.v.set(rnd(-spread, spread) + vel.x, rnd(1, spread * 1.4) + vel.y, rnd(-spread, spread) + vel.z) } }
// ---------- vehicles ----------
const cache = {};
const M = {
  chrome: new THREE.MeshStandardMaterial({ color: 0xd8dade, metalness: 1, roughness: .22 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x111214, metalness: .3, roughness: .55 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: .9 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x050607, metalness: .3, roughness: .05, envMapIntensity: 1.8 }),
  head: new THREE.MeshBasicMaterial({ color: new THREE.Color(.78, .88, 1).multiplyScalar(6) }),
  bikeHead: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .9, .7).multiplyScalar(2.2) }),
  tail: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .05, .03).multiplyScalar(5) }),
  truckTop: new THREE.MeshBasicMaterial({ color: new THREE.Color(.75, .88, 1).multiplyScalar(5) }), // トラックの屋根の灯りは白（黄色はジャンプできる車の色なので使わない）
  amber: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .5, .05).multiplyScalar(6) }),
};
const paints = [0xf2f2ee, 0x101114, 0x8a9098, 0xb3121b, 0x1c3f8c, 0xd8d4c8, 0x2a2c30, 0x6a0f14, 0x3f6f5a];
let carTpl = null;
function toFloat(geo, keep) { // 圧縮して保存された座標を、普通の数値に戻した新しい形を作る（変形をかける前に必要）
  const g = new THREE.BufferGeometry();
  for (const n of keep) { const a = geo.attributes[n]; if (!a) continue; const f = new THREE.BufferAttribute(new Float32Array(a.count * a.itemSize), a.itemSize);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f.setComponent(i, k, a.getComponent(i, k)); g.setAttribute(n, f) }
  return g;
}
function prepCar(gltf) {
  const root = gltf.scene; const box = new THREE.Box3();
  let headZ = 0;
  root.traverse(o => {
    if (!o.isMesh) return; const n = (o.name || '').toLowerCase();
    o.geometry = toCreasedNormals(o.geometry, .7);
    if (/body/.test(n)) { o.material = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .6, roughness: .26, envMapIntensity: 1.5 }); o.userData.body = true }
    else if (/glass/.test(n)) o.material = M.glass;
    else if (/lights_red/.test(n)) o.material = M.tail;
    else if (/^lights/.test(n)) { o.material = M.head; box.setFromObject(o); headZ = (box.min.z + box.max.z) / 2 }
    else if (/chrome|rim|metal|centre/.test(n)) o.material = M.chrome;
    else if (/tire/.test(n)) o.material = M.rubber;
    else o.material = M.dark;
  });
  // 軽量化：細かい部品を材質ごとに1つの形にまとめる（描く回数が数十回→数回に）
  root.updateMatrixWorld(true); const byMat = new Map();
  root.traverse(o => { if (!o.isMesh) return; const gg = toFloat(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, ['position', 'normal']); gg.applyMatrix4(o.matrixWorld);
    if (!byMat.has(o.material)) byMat.set(o.material, { list: [], body: o.userData.body }); byMat.get(o.material).list.push(gg) });
  const merged = new THREE.Group();
  for (const [mat, v] of byMat) { const geo = mergeGeometries(v.list); if (!geo) continue; const m = new THREE.Mesh(geo, mat); if (v.body) m.userData.body = true; merged.add(m) }
  const g = new THREE.Group(); g.add(merged);
  if (headZ < 0) merged.rotation.y = Math.PI; // ヘッドライトを手前(+z)に向ける
  const b = new THREE.Box3().setFromObject(g); merged.position.y -= b.min.y;
  return g;
}
function addLights(g, pts, frontZ, w, intensity = 1) {
  const L = { sprites: [], streak: null, pool: null };
  for (const p of pts) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.78, .88, 1), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); s.position.set(p[0], p[1], frontZ + .05); s.scale.set(1.6, 1.6, 1); g.add(s); L.sprites.push(s) }
  const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.55, .7, 1), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: .5 }));
  st.position.set(0, pts[0][1], frontZ + .1); st.scale.set(9, .22, 1); g.add(st); L.streak = st;
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.7, 26), new THREE.MeshBasicMaterial({ map: beamTex, color: new THREE.Color(.72, .84, 1).multiplyScalar(.14 * intensity), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  pool.rotation.x = -Math.PI / 2; pool.rotation.z = Math.PI; pool.position.set(0, .03, frontZ + 13); g.add(pool); L.pool = pool;
  return L;
}
const LIGHT_COOL = { head: new THREE.Color(.78, .88, 1).multiplyScalar(6), spr: new THREE.Color(.78, .88, 1), streak: new THREE.Color(.55, .7, 1), pool: new THREE.Color(.72, .84, 1).multiplyScalar(.14) };
const LIGHT_YEL = { head: new THREE.Color(1, .58, .02).multiplyScalar(4), spr: new THREE.Color(1, .5, .02), streak: new THREE.Color(1, .5, .05), pool: new THREE.Color(1, .6, .1).multiplyScalar(.18) };
function setLightColor(L, yellow) { // ウィリーで乗り越えられる車はライトが黄色
  const c = yellow ? LIGHT_YEL : LIGHT_COOL; if (L.headMat) L.headMat.color.copy(c.head);
  for (const s of L.sprites) s.material.color.copy(c.spr); L.streak.material.color.copy(c.streak); L.pool.material.color.copy(c.pool);
}
function makeCar() {
  const g = new THREE.Group(); let bodyMat;
  let detail = null;
  if (carTpl) { const c = carTpl.clone(true); detail = c; bodyMat = null; c.traverse(o => { if (o.isMesh && o.userData.body) { if (!bodyMat) bodyMat = o.material.clone(); o.material = bodyMat } }); g.add(c) }
  else { // 読み込み失敗時の代わり
    bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .5, roughness: .3 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, .7, 4.4), bodyMat); b.position.y = .55; g.add(b);
    const t = new THREE.Mesh(new THREE.BoxGeometry(1.6, .5, 2.2), M.glass); t.position.set(0, 1.1, -.2); g.add(t);
    for (const x of [-.6, .6]) { const h = new THREE.Mesh(new THREE.BoxGeometry(.4, .12, .05), M.head); h.position.set(x, .62, 2.21); g.add(h) }
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), cache.aoTex ? new THREE.MeshBasicMaterial({ map: cache.aoTex, blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true, depthWrite: false }) : new THREE.MeshBasicMaterial({ alphaMap: poolTex, color: 0x000000, transparent: true, opacity: .8, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .015; g.add(shadow);
  const L = addLights(g, [[-.72, .62], [.72, .62]], 2.25, 1.9);
  L.headMat = M.head.clone(); g.traverse(o => { if (o.isMesh && o.material === M.head) o.material = L.headMat });
  return { g, bodyMat, L, detail, shadowM: shadow, w: 1.95, len: 4.5, h: 1.25, kind: 'car' };
}
function makeTruck() {
  const g = new THREE.Group();
  const cabCol = [0xf0f0ec, 0x1d4fa0, 0x2f7d46, 0xd9d9d9][Math.random() * 4 | 0];
  const cabM = new THREE.MeshStandardMaterial({ color: cabCol, metalness: .35, roughness: .3 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.7, 7.2), new THREE.MeshStandardMaterial({ color: 0xb7bcc2, metalness: .75, roughness: .38 })); box.position.set(0, 2.0, -1.2); g.add(box);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.3, 2.0), cabM); cab.position.set(0, 1.75, 3.45); g.add(cab);
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.0), M.glass); ws.position.set(0, 2.25, 4.46); g.add(ws);
  const bump = new THREE.Mesh(new THREE.BoxGeometry(2.45, .35, .25), M.dark); bump.position.set(0, .55, 4.45); g.add(bump);
  const grill = new THREE.Mesh(new THREE.BoxGeometry(1.6, .5, .05), M.chrome); grill.position.set(0, 1.1, 4.46); g.add(grill);
  for (const x of [-.95, .95]) { const h = new THREE.Mesh(new THREE.BoxGeometry(.38, .18, .04), M.head); h.position.set(x, .95, 4.48); g.add(h) }
  for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(new THREE.BoxGeometry(.14, .07, .07), M.truckTop); a.position.set(-.9 + i * .45, 2.98, 4.4); g.add(a) } // 車幅灯の列
  for (let i = 0; i < 6; i++) for (const s of [-1.23, 1.23]) { const a = new THREE.Mesh(new THREE.BoxGeometry(.03, .08, .14), M.tail); a.position.set(s, .9, 3 - i * 1.4); g.add(a) }
  const wg = new THREE.CylinderGeometry(.52, .52, .35, 16); wg.rotateZ(Math.PI / 2);
  for (const z of [3.3, -2.2, -3.5]) for (const x of [-1.05, 1.05]) { const w = new THREE.Mesh(wg, M.rubber); w.position.set(x, .52, z); g.add(w) }
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.0, .4, 9), M.dark); chassis.position.set(0, .75, -.1); g.add(chassis);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 10.5), new THREE.MeshBasicMaterial({ alphaMap: poolTex, color: 0x000000, transparent: true, opacity: .8, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .015; g.add(shadow);
  const L = addLights(g, [[-.95, .95], [.95, .95]], 4.5, 2.45, 1.3);
  const detail = new THREE.Group(); for (const c of [...g.children]) if (c.isMesh && !c.isSprite && c !== L.pool && c !== shadow) detail.add(c); g.add(detail);
  return { g, bodyMat: cabM, L, detail, shadowM: shadow, w: 2.45, len: 9.2, h: 3.4, kind: 'truck' };
}
function makeWorks() { // 工事帯：コーンと矢印板
  const g = new THREE.Group();
  const coneM = new THREE.MeshStandardMaterial({ color: 0xff5a14, roughness: .6 }), white = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .35 });
  const cones = [];
  for (let i = 0; i < 7; i++) { const cg = new THREE.Group(); const x = -1.6 + i * .5; cg.position.set(x, 0, 9 - i * 3);
    const c = new THREE.Mesh(new THREE.ConeGeometry(.2, .75, 12), coneM); c.position.y = .37; cg.add(c); const bnd = new THREE.Mesh(new THREE.CylinderGeometry(.13, .15, .12, 12), white); bnd.position.y = .45; cg.add(bnd);
    const base = new THREE.Mesh(new THREE.BoxGeometry(.42, .05, .42), coneM); base.position.y = .025; cg.add(base);
    g.add(cg); cones.push({ g: cg, base: cg.position.clone(), v: new THREE.Vector3(), spin: new THREE.Vector3(), hit: false }) }
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, .15), M.dark); board.position.set(0, 1.4, -10); g.add(board);
  const arrows = []; for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(new THREE.CircleGeometry(.14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(.85, .92, 1).multiplyScalar(8) })); a.position.set(-.7 + i * .7, 1.4, -9.9); g.add(a); arrows.push(a) }
  const tr = new THREE.Mesh(new THREE.BoxGeometry(2.2, .8, 3), new THREE.MeshStandardMaterial({ color: 0xe0e0e0, roughness: .5 })); tr.position.set(0, .6, -11.5); g.add(tr);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.8, .9, 1), blending: THREE.AdditiveBlending, fog: false, depthWrite: false, transparent: true })); glow.position.set(0, 1.4, -9.7); glow.scale.set(5, 3, 1); g.add(glow);
  // ぶつかると事故になるのは矢印板と荷台だけ。コーンは弾き飛ばせる
  return { g, arrows, glow, cones, parts: [{ x: 0, z: -11.45, w: 2.4, len: 3.3, h: 2.2 }], w: 3.3, len: 24, h: 1.1, kind: 'works', L: null };
}
function makeWreck() { // 事故車：2台の玉突き、ハザード、発炎筒、三角表示板、破片
  const g = new THREE.Group(); const hz = [], flares = [];
  const hazMat = () => new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.85, .92, 1).multiplyScalar(2.2), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true });
  [[0, 3.1, .3, [0x2a2c30, 0xd8d4c8, 0x8a9098][Math.random() * 3 | 0]], [-.35, -3.2, -.18, paints[Math.random() * paints.length | 0]]].forEach(([x, z, ry, col]) => {
    const v = makeCar(); v.bodyMat.color.setHex(col); v.L.sprites.forEach(s => s.visible = false); v.L.streak.visible = false; v.L.pool.visible = false;
    v.g.position.set(x, 0, z); v.g.rotation.y = ry; v.g.rotation.z = .02; g.add(v.g);
    for (const [hx, hzz] of [[-.82, 2.15], [.82, 2.15], [-.8, -2.2], [.8, -2.2]]) { const s = new THREE.Sprite(hazMat()); s.position.set(hx, .72, hzz); s.scale.set(1.3, 1.3, 1); v.g.add(s); hz.push(s) }
  });
  const flareM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .1, .04).multiplyScalar(7) });
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .26, 6), flareM); f.rotation.z = Math.PI / 2; f.position.set(rnd(-1, 1), .04, -9 - i * 7); g.add(f);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1, .12, .05).multiplyScalar(2), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); s.position.set(f.position.x, .35, f.position.z); s.scale.set(2.2, 2.2, 1); g.add(s); flares.push(s);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: poolTex, color: new THREE.Color(1, .1, .05).multiplyScalar(.35), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); pl.rotation.x = -Math.PI / 2; pl.position.set(f.position.x, .03, f.position.z); g.add(pl); flares.push(pl);
  }
  const tri = new THREE.Mesh(new THREE.RingGeometry(.22, .32, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .1, .05).multiplyScalar(2.5), side: THREE.DoubleSide })); tri.rotation.z = Math.PI / 2; tri.position.set(0, .35, -7.5); g.add(tri);
  const debM = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: .6, roughness: .4 });
  for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(rnd(.05, .3), .03, rnd(.05, .25)), i % 3 ? debM : M.glass); d.position.set(rnd(-1.8, 1.8), .02, rnd(-1, 7)); d.rotation.y = rnd(0, 3); g.add(d) }
  return { g, hz, flares, parts: [{ x: 0, z: 3.1, w: 2.5, len: 4.6, h: 1.3 }, { x: -.35, z: -3.2, w: 2.3, len: 4.6, h: 1.3 }], w: 3.2, len: 11, h: 1.3, kind: 'wreck', L: null };
}
function makePolice() { // パトカー：白黒、屋根に赤色灯
  const v = makeCar(); v.kind = 'police'; v.h = 1.45; v.L.headMat.color.setRGB(.5, .52, .55);v.bodyMat.color.setHex(0xf2f2f2); // ヘッドライトは控えめにして赤色灯を主役に
  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.02, .42, 4.0), new THREE.MeshStandardMaterial({ color: 0x0b0b0d, metalness: .4, roughness: .35 })); lower.position.y = .42; v.g.add(lower);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.15, .13, .3), new THREE.MeshBasicMaterial({ color: 0x3a0606 })); bar.position.set(0, 1.3, -.2); v.g.add(bar); // 赤色灯の台座は暗い赤（黒いと光の中に黒い点が見える）
  v.strobe = [];
  for (const x of [-.36, .36]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.4, .12, .26), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .04, .04).multiplyScalar(5) })); m.position.set(x, 1.33, -.2); v.g.add(m);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1, .03, .02).multiplyScalar(1.0), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false, transparent: true, toneMapped: false })); s.renderOrder = 5; s.position.set(x * 1.4, 1.4, -.2); s.scale.set(9, 9, 1); v.g.add(s); // 光のにじみは車体に隠されないよう、いつも手前に描く
    const st = mkStreak(new THREE.Color(1, .03, .02).multiplyScalar(1.4), x * 1.4, 1.38, .1); st.material.toneMapped = false; st.material.depthTest = false; st.renderOrder = 5; st.scale.set(12, .45, 1); v.g.add(st); v.streaks = (v.streaks || []).concat(st);
    v.strobe.push({ m, s });
  }
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial({ map: poolTex, color: new THREE.Color(1, .05, .03).multiplyScalar(.6), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); rg.rotation.x = -Math.PI / 2; rg.position.y = .03; v.g.add(rg); v.redGlow = rg;
  return v;
}
// ---------- おじいちゃんと原付 ----------
function std(c, o = {}) { return new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o }) }
function capsule(a, b, r, mat) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const len = A.distanceTo(B); const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), mat); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m }
function sph(r, mat, p, s) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat); m.position.set(...p); if (s) m.scale.set(...s); return m }
const bike = new THREE.Group(); scene.add(bike);
const pitch = new THREE.Group(); pitch.position.z = .6; bike.add(pitch); // 後輪を中心に前輪が上がる
const lean = new THREE.Group(); lean.position.z = -.6; pitch.add(lean);
const red = std(0xa8231f, { roughness: .3, metalness: .2 }), cream = std(0xece3cc, { roughness: .35 }), chrome = M.chrome, seatM = std(0x2a1c14, { roughness: .8 });
const wheels = [];
function wheel(z) {
  const w = new THREE.Group(); w.position.set(0, .3, z);
  const tire = new THREE.Mesh(new THREE.TorusGeometry(.255, .055, 10, 32), M.rubber); tire.rotation.y = Math.PI / 2; w.add(tire);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.2, .012, 6, 32), chrome); rim.rotation.y = Math.PI / 2; w.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .12, 12), chrome); hub.rotation.z = Math.PI / 2; w.add(hub);
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .4, 4), chrome); s.rotation.x = i / 12 * Math.PI; w.add(s) }
  lean.add(w); wheels.push(w); return w;
}
wheel(.6);
const front = new THREE.Group(); front.position.set(0, .3, -.6); lean.add(front); // ハンドル周り（ステア）
{ const fw = new THREE.Group(); front.add(fw); wheels.push(fw);
  const tire = new THREE.Mesh(new THREE.TorusGeometry(.255, .055, 10, 32), M.rubber); tire.rotation.y = Math.PI / 2; fw.add(tire);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.2, .012, 6, 32), chrome); rim.rotation.y = Math.PI / 2; fw.add(rim);
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .4, 4), chrome); s.rotation.x = i / 12 * Math.PI; fw.add(s) }
  const fender = new THREE.Mesh(new THREE.TorusGeometry(.3, .05, 6, 16, Math.PI * .9), red); fender.rotation.y = Math.PI / 2; fender.rotation.z = Math.PI * .05; front.add(fender);
  for (const x of [-.08, .08]) front.add(capsule([x, 0, 0], [x, .62, .16], .022, chrome));
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(.26, .14, .16), red); cowl.position.set(0, .7, .17); front.add(cowl);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .03, 16), M.bikeHead); lamp.rotation.x = Math.PI / 2; lamp.position.set(0, .69, .08); front.add(lamp);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .64, 8), chrome); bar.rotation.z = Math.PI / 2; bar.position.set(0, .76, .22); front.add(bar);
  for (const x of [-.29, .29]) { const gr = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .1, 8), M.rubber); gr.rotation.z = Math.PI / 2; gr.position.set(x, .76, .22); front.add(gr) }
  for (const x of [-.25, .25]) { const mr = capsule([x, .76, .22], [x * 1.2, 1.0, .25], .007, chrome); front.add(mr); front.add(sph(.04, chrome, [x * 1.2, 1.02, .25], [1, .7, .3])) }
  // かご（ネギ入り）
  const bk = new THREE.Group(); bk.position.set(0, .58, -.1); front.add(bk);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.34, .22, .26)), new THREE.LineBasicMaterial({ color: 0xbfc3c7 })); bk.add(edges);
  for (let i = -2; i <= 2; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.004, .22, .26), chrome); l.position.x = i * .07; bk.add(l) }
  const negiW = std(0xf2f1e8), negiG = std(0x3d8a2e, { roughness: .5 });
  for (let i = 0; i < 3; i++) { const n = new THREE.Group(); n.position.set(-.08 + i * .08, 0, 0); n.rotation.set(-.5 - i * .1, 0, (i - 1) * .15); const nw = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .35, 8), negiW); nw.position.y = .1; n.add(nw); const ng = new THREE.Mesh(new THREE.CylinderGeometry(.022, .012, .35, 8), negiG); ng.position.y = .45; n.add(ng); bk.add(n) }
}
{ const shield = new THREE.Mesh(new THREE.CylinderGeometry(.26, .2, .58, 20, 1, true, -Math.PI * .4, Math.PI * .8), cream); shield.material.side = THREE.DoubleSide; shield.rotation.y = Math.PI; shield.position.set(0, .66, -.36); lean.add(shield);
  lean.add(capsule([0, .55, -.38], [0, .45, .2], .06, red));
  const rear = new THREE.Mesh(new THREE.BoxGeometry(.3, .3, .62), red); rear.position.set(0, .62, .42); lean.add(rear);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(.28, .09, .58), seatM); seat.position.set(0, .81, .38); lean.add(seat);
  const eng = new THREE.Mesh(new THREE.BoxGeometry(.22, .22, .3), std(0x404448, { metalness: .6, roughness: .4 })); eng.position.set(0, .32, .05); lean.add(eng);
  const muff = capsule([.17, .3, -.05], [.17, .36, .78], .045, chrome); lean.add(muff);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(.3, .02, .32), chrome); rack.position.set(0, .82, .8); lean.add(rack);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(.12, .07, .04), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .03, .02).multiplyScalar(1.6) })); tl.position.set(0, .72, .76); lean.add(tl);
  for (const x of [-.13, .13]) { const st = new THREE.Mesh(new THREE.BoxGeometry(.14, .02, .05), M.rubber); st.position.set(x, .3, -.05); lean.add(st) }
}
function mergeStatic(grp) { // 同じ材質の部品を1つにまとめて描く回数を減らす（動く部品の単位はそのまま）
  const by = new Map();
  for (const c of [...grp.children]) { if (!c.isMesh || c.isSkinnedMesh || c.isInstancedMesh || c.material.transparent || c.children.length) continue;
    c.updateMatrix(); const g = toFloat(c.geometry.index ? c.geometry.toNonIndexed() : c.geometry, ['position', 'normal', 'uv']); g.applyMatrix4(c.matrix);
    if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push([c, g]) }
  for (const [mat, list] of by) { if (list.length < 2) continue; if (list.some(([, g]) => !g.attributes.uv)) list.forEach(([, g]) => g.deleteAttribute('uv'));
    const geo = mergeGeometries(list.map(x => x[1])); if (!geo) continue; list.forEach(([c]) => grp.remove(c)); grp.add(new THREE.Mesh(geo, mat)) }
}
for (const w of wheels) mergeStatic(w);
mergeStatic(front); mergeStatic(lean); front.traverse(o => { if (o.isGroup && o !== front) mergeStatic(o) });
const streakTex = canvasTex(256, 32, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,1)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, h / 2 - 2, w, 4); const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h / 2); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(w / 2 - h / 2, 0, h, h) });
const mkStreak = (col, x, y, z) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: streakTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0 })); s.position.set(x, y, z); s.renderOrder = 5; return s };
const bikeFlares = [mkStreak(new THREE.Color(.9, .95, 1).multiplyScalar(2), 0, .99, -.72), mkStreak(new THREE.Color(1, .08, .05).multiplyScalar(2.2), 0, .72, .8)]; // 横線のフレア（正面ライトと後ろの赤ランプ）
let bikeFlareT = 0;
const tailGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1, .05, .03), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 })); tailGlow.position.set(0, .72, .8); tailGlow.scale.set(.3, .3, 1); tailGlow.material.opacity = .35; lean.add(tailGlow); bikeFlares.forEach(f => lean.add(f));
// 赤いテールランプの残光：少し前までの位置に光を残し、ジャンプの軌跡が見えるようにする
const TRAIL_N = 48, TRAIL_LIFE = .36;
const trailPts = [], trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 3), 3)); trailGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 3), 3));
const trail = new THREE.Points(trailGeo, new THREE.PointsMaterial({ map: glowTex, size: .4, sizeAttenuation: true, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
trail.frustumCulled = false; scene.add(trail);
const _tp = new THREE.Vector3();
function updateTrail(dt, spd) {
  const on = state === 'play' || state === 'count'; trail.visible = on; if (!on) { trailPts.length = 0; return }
  for (const q of trailPts) { q.a += dt; q.p.z += spd * .1 * dt } // 道路と一緒に少しだけ後ろへ流れる
  while (trailPts.length && trailPts[0].a > TRAIL_LIFE) trailPts.shift();
  tailGlow.getWorldPosition(_tp); const last = trailPts[trailPts.length - 1];
  const w = P.air ? 1 : .07 + Math.min(1, Math.abs(P.vx) / 5) * .75; // 曲がっている時・飛んでいる時ほど濃く残る（まっすぐ走る時はうっすら）
  if (last && last.p.distanceTo(_tp) > .12) trailPts.push({ p: last.p.clone().lerp(_tp, .5), a: dt * .5, w: (last.w + w) / 2 }); // コマが飛んでも途切れないよう間を埋める
  trailPts.push({ p: _tp.clone(), a: 0, w }); while (trailPts.length > TRAIL_N) trailPts.shift();
  const pa = trailGeo.attributes.position.array, ca = trailGeo.attributes.color.array;
  for (let i = 0; i < TRAIL_N; i++) { const q = trailPts[trailPts.length - 1 - i];
    if (!q) { ca[i * 3] = ca[i * 3 + 1] = ca[i * 3 + 2] = 0; continue }
    const k = Math.pow(1 - q.a / TRAIL_LIFE, 1.6) * q.w; pa.set([q.p.x, q.p.y, q.p.z], i * 3); ca[i * 3] = 1.3 * k; ca[i * 3 + 1] = .06 * k; ca[i * 3 + 2] = .04 * k }
  trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true;
}
// 乗り手：にこにこ笑う、ちょっとネジの外れた優しいおじいちゃん（ぼさぼさの白髪、キルティングの上着、緑の腹巻、赤いマフラー）
const rider = new THREE.Group(); lean.add(rider);
function fab(base, w, h, draw) { const tx = canvasTex(w, h, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); if (draw) draw(g, W, H); for (let i = 0; i < W * H / 18; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * .06})`; g.fillRect(Math.random() * W, Math.random() * H, 1, 1) } }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return tx }
const quiltT = fab('#7d8288', 128, 128, (g, W, H) => { g.strokeStyle = 'rgba(30,32,36,.45)'; g.lineWidth = 2; for (let i = -W; i < W * 2; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke(); g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke() } }); quiltT.repeat.set(3, 2);
const haraT = fab('#3d9a4a', 128, 64, (g, W, H) => { g.fillStyle = 'rgba(10,40,15,.4)'; for (let x = 0; x < W; x += 5) g.fillRect(x, 0, 2, H) }); haraT.repeat.set(6, 1);
const pantsT = fab('#2b3242', 64, 64, (g, W, H) => { g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1) });
const skinT = fab('#d39b78', 128, 128, (g, W, H) => { for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(120,65,35,${rnd(.08, .25)})`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, rnd(1.5, 4), 0, 7); g.fill() } });
// 顔：笑って細くなった目、目尻と額のしわ、上がった頬、歯の少ない笑った口（球体に描き込む）
const faceT = canvasTex(512, 256, (g, W, H) => {
  g.fillStyle = '#d6a07d'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(125,70,40,${rnd(.06, .22)})`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, rnd(1, 3.5), 0, 7); g.fill() } // しみ
  const cx = W * .75, cy = H * .5;
  const line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); g.stroke() };
  for (const s of [-1, 1]) {
    const ex = cx + s * 30, ey = cy - 14;
    g.fillStyle = 'rgba(215,105,90,.32)'; g.beginPath(); g.ellipse(cx + s * 34, cy + 6, 20, 13, 0, 0, 7); g.fill();              // 上がった頬
    line([ex - 14, ey + 3, ex, ey - 9, ex + 14, ey + 3], 4, '#3a2418');                                                         // 細くなった目（∩）
    for (let k = 0; k < 3; k++) line([ex + s * 16, ey + 2 + k * 3, ex + s * 22, ey - 2 + k * 5, ex + s * 28, ey + k * 7], 1.6, 'rgba(110,60,35,.6)'); // 目尻のしわ
    line([ex - 13, ey + 7, ex, ey + 11, ex + 12, ey + 8], 1.4, 'rgba(110,60,35,.45)');                                         // 目の下のしわ
    g.fillStyle = '#ece8e0'; for (let k = 0; k < 9; k++) { g.save(); g.translate(ex - 12 + k * 3 + s * 1, ey - 16 + Math.abs(k - 4) * .6 + (s * (k - 4)) * .8); g.rotate(s * .35 + rnd(-.3, .3)); g.fillRect(-1, -4, 2, 7); g.restore() } // 白い眉（外側が下がった優しい眉）
    line([cx + s * 10, cy + 12, cx + s * 22, cy + 22, cx + s * 22, cy + 38], 2, 'rgba(110,55,35,.5)');                         // ほうれい線
  }
  for (let k = 0; k < 3; k++) line([cx - 34, cy - 48 + k * 9, cx, cy - 54 + k * 9, cx + 34, cy - 48 + k * 9], 1.8, 'rgba(110,60,35,.45)'); // 額のしわ
  // 大きく笑った口（歯は少なめ）
  const my = cy + 40;
  g.fillStyle = '#3e110e'; g.beginPath(); g.moveTo(cx - 30, my); g.quadraticCurveTo(cx, my - 4, cx + 30, my); g.quadraticCurveTo(cx, my + 34, cx - 30, my); g.fill();
  g.fillStyle = '#86302a'; g.beginPath(); g.ellipse(cx, my + 16, 15, 7, 0, 0, 7); g.fill();
  g.fillStyle = '#ddd0a2'; for (const [dx, w] of [[-18, 6], [-9, 5], [8, 6], [17, 5]]) g.fillRect(cx + dx, my + 1 - Math.abs(dx) * .08, w, 7); // 上の歯（まばら）
  g.fillStyle = '#cdbb85'; for (const [dx, w] of [[-12, 5], [5, 6]]) g.fillRect(cx + dx, my + 19, w, 6);
  line([cx - 32, my - 1, cx, my - 6, cx + 32, my - 1], 2.4, '#8a4a38'); line([cx - 22, my + 27, cx, my + 33, cx + 22, my + 27], 1.6, 'rgba(120,60,40,.5)');
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(200,200,200,.35)'; g.fillRect(cx + rnd(-40, 40), cy + rnd(46, 80), 1, 1) } // 白い無精ひげ
});
const hairT = fab('#ecebe6', 128, 128, (g, W, H) => { for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? '150,150,150' : '255,255,255'},.5)`; g.lineWidth = 1; g.beginPath(); const x = Math.random() * W; g.moveTo(x, 0); g.quadraticCurveTo(x + rnd(-8, 8), H / 2, x + rnd(-14, 14), H); g.stroke() } });
const RM = {
  skin: new THREE.MeshStandardMaterial({ map: skinT, roughness: .55 }), face: new THREE.MeshStandardMaterial({ map: faceT, roughness: .55 }),
  quilt: new THREE.MeshStandardMaterial({ map: quiltT, roughness: .9, side: THREE.DoubleSide }), hara: new THREE.MeshStandardMaterial({ map: haraT, roughness: .95, side: THREE.DoubleSide }),
  pants: new THREE.MeshStandardMaterial({ map: pantsT, roughness: .9 }), tabi: std(0x1c1d22, { roughness: .7 }), hair: new THREE.MeshStandardMaterial({ map: hairT, roughness: .95 }),
  shirt: std(0xe9e4d8, { roughness: .9 }), nose: new THREE.MeshStandardMaterial({ map: skinT, color: 0xf3c0ae, roughness: .45 }),
};
const lathe = (pts, mat, seg = 28) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);
{ // 胴体（キルティングの上着、少しぽっこりお腹）と緑の腹巻
  const torso = lathe([[.001, 0], [.165, 0], [.2, .07], [.222, .15], [.214, .25], [.192, .33], [.205, .41], [.19, .47], [.12, .52], [.001, .535]], RM.quilt);
  const hara = lathe([[.21, .0], [.232, .06], [.236, .13], [.226, .2]], RM.hara);
  for (const m of [torso, hara]) { m.position.set(0, .84, .33); m.rotation.x = -.32; m.scale.set(1, 1, .86); rider.add(m) }
  const coll = new THREE.Mesh(new THREE.TorusGeometry(.07, .022, 8, 18), RM.shirt); coll.position.set(0, 1.34, .14); coll.rotation.x = Math.PI / 2 - .3; rider.add(coll);
}
// 関節つきの手足（吹っ飛んだ時に自然に動く）
const limbs = [];
function limb(A, B, C, r1, r2, m1, m2, end) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), c = new THREE.Vector3(...C), Y = new THREE.Vector3(0, -1, 0);
  const root = new THREE.Group(); root.position.copy(a); rider.add(root);
  const d1 = b.clone().sub(a), L1 = d1.length(), q1 = new THREE.Quaternion().setFromUnitVectors(Y, d1.normalize()); root.quaternion.copy(q1);
  const s1 = new THREE.Mesh(new THREE.CapsuleGeometry(r1, L1, 6, 14), m1); s1.position.y = -L1 / 2; root.add(s1);
  const j = new THREE.Group(); j.position.y = -L1; root.add(j);
  const d2 = c.clone().sub(b), L2 = d2.length(), q2w = new THREE.Quaternion().setFromUnitVectors(Y, d2.normalize()); j.quaternion.copy(q1.clone().invert().multiply(q2w));
  const s2 = new THREE.Mesh(new THREE.CapsuleGeometry(r2, L2, 6, 14), m2); s2.position.y = -L2 / 2; j.add(s2);
  const e = new THREE.Group(); e.position.y = -L2; e.quaternion.copy(q2w.clone().invert()); j.add(e); end(e);
  const L = { root, j, q1: q1.clone(), q2: j.quaternion.clone(), ph: Math.random() * 6, f: rnd(5, 8) }; limbs.push(L); return L;
}
for (const s of [-1, 1]) {
  limb([s * .19, 1.3, .17], [s * .27, 1.13, -.05], [s * .3, 1.06, -.34], .06, .052, RM.quilt, RM.quilt, e => { // 腕（長袖）と手
    e.add(sph(.043, RM.skin, [0, 0, -.035], [.95, .8, 1.25])); e.add(sph(.018, RM.skin, [s * -.03, .015, -.03], [1, 1, 1.6])) });
  limb([s * .11, .9, .31], [s * .17, .8, -.1], [s * .15, .38, -.06], .078, .06, RM.pants, RM.pants, e => { // 脚と地下足袋
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .14, 4, 10), RM.tabi); f.rotation.x = Math.PI / 2; f.position.set(0, -.04, -.06); e.add(f) });
}
let rig = null; // 届いた3Dモデル（骨入り）を使う時の制御
const restPose = () => { if (rig) { for (const [b, q] of rig.rest) b.quaternion.copy(q); return } for (const L of limbs) { L.root.quaternion.copy(L.q1); L.j.quaternion.copy(L.q2) } };
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
function flail(tt) { // 宙を舞う時：腕も脚もばたばた
  if (rig) { // 骨ごとに関節を自然な範囲で振り回す
    for (const [b, q] of rig.rest) b.quaternion.copy(q);
    rig.flail.forEach(([b, amp, f, p]) => b.quaternion.multiply(_q.setFromEuler(_e.set(Math.sin(tt * f + p) * amp, Math.sin(tt * f * .7 + p * 2) * amp * .5, Math.cos(tt * f * .9 + p) * amp * .8))));
    rig.headCtl.rotation.set(Math.sin(tt * 9) * .35, Math.sin(tt * 6) * .4, Math.cos(tt * 8) * .3); applyHead(); waveScarf(tt, 1.4); return;
  }
  for (const L of limbs) { const p = L.ph, f = L.f;
    L.root.quaternion.copy(L.q1).multiply(_q.setFromEuler(_e.set(Math.sin(tt * f + p) * 1.3, Math.sin(tt * f * .7 + p * 2) * .6, Math.cos(tt * f * .9 + p) * 1.1)));
    L.j.quaternion.copy(L.q2).multiply(_q.setFromEuler(_e.set(.5 + Math.sin(tt * f * 1.3 + p) * .7, 0, 0))) }
  head.rotation.set(Math.sin(tt * 9) * .35, Math.sin(tt * 6) * .4, Math.cos(tt * 8) * .3);
}
rider.add(capsule([0, 1.32, .14], [0, 1.47, .09], .045, RM.skin));
const head = new THREE.Group(); head.position.set(0, 1.6, .06); rider.add(head);
head.add(sph(.14, RM.face, [0, 0, 0], [1, 1.1, 1.03]));
head.add(sph(.042, RM.nose, [0, -.008, -.142], [.85, 1, 1.05]));                                                      // 丸い鼻
for (const s of [-1, 1]) head.add(sph(.044, RM.skin, [s * .137, -.01, .015], [.42, 1, .72]));                       // 大きな耳
{ // ぼさぼさの白髪
  const top = new THREE.Mesh(new THREE.SphereGeometry(.152, 24, 12, 0, Math.PI * 2, 0, Math.PI * .4), RM.hair); top.position.set(0, .018, .022); top.scale.set(1.04, 1.12, 1.04); head.add(top);
  const back = new THREE.Mesh(new THREE.SphereGeometry(.153, 24, 10, -Math.PI * .15, Math.PI * 1.3, Math.PI * .35, Math.PI * .28), RM.hair); back.scale.set(1.05, 1.1, 1.05); back.rotation.y = 0; head.add(back);
  for (let i = 0; i < 44; i++) {
    const an = rnd(-Math.PI, Math.PI), el = rnd(.15, .9); const d = new THREE.Vector3(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)).normalize();
    if (d.z < -.55 && d.y < .6) continue; // 顔の前には垂らさない
    const len = rnd(.04, .09), c = new THREE.Mesh(new THREE.ConeGeometry(rnd(.014, .024), len, 5), RM.hair);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().add(new THREE.Vector3(rnd(-.5, .5), .1, .45)).normalize()); c.position.copy(d).multiplyScalar(.148).addScaledVector(d, len * .2); c.position.y += .015; head.add(c);
  }
}
// マフラー（2本の長い端がなびく）
const scarfGeo = new THREE.PlaneGeometry(.11, 1.0, 1, 18); scarfGeo.translate(0, -.5, 0); scarfGeo.rotateX(-Math.PI / 2);
const scarfMat = std(0xc81e2a, { side: THREE.DoubleSide, roughness: .8 });
const scarf = new THREE.Mesh(scarfGeo, scarfMat); scarf.position.set(.05, 1.42, .15); rider.add(scarf);
const scarf2 = new THREE.Mesh(scarfGeo, scarfMat); scarf2.position.set(-.06, 1.4, .16); scarf2.rotation.set(.08, .12, 0); scarf2.scale.set(1, 1, .8); rider.add(scarf2);
{ const wrap = new THREE.Mesh(new THREE.TorusGeometry(.068, .026, 8, 18), scarfMat); wrap.position.set(0, 1.42, .1); wrap.rotation.x = Math.PI / 2 - .3; wrap.scale.set(1, 1, .7); rider.add(wrap) }
const scarfBase = scarfGeo.attributes.position.array.slice();
const bikeLight = new THREE.SpotLight(0xffe3b0, 260, 60, .5, .6, 1.6); bikeLight.position.set(0, .99, -1.05); lean.add(bikeLight); lean.add(bikeLight.target); bikeLight.target.position.set(0, 0, -16);

const bikeShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.4), new THREE.MeshBasicMaterial({ alphaMap: poolTex, color: 0x000000, transparent: true, opacity: .45, depthWrite: false })); bikeShadow.rotation.x = -Math.PI / 2; bikeShadow.position.y = .015; scene.add(bikeShadow);

// 対向車が近づいた時だけ本物の光で照らす
// タイトルとカウントダウン中だけ、おじいちゃんの顔を照らすライト（街灯のような暖かい光＋少し青い補助光）。走り出す頃に消える
const faceKey = new THREE.SpotLight(0xffd7a8, 0, 7, .55, .9, 1.4); scene.add(faceKey); scene.add(faceKey.target);
function faceLights(k) { // k：0〜1（1で最大）
  faceKey.intensity = 6 * k; if (k > 0) hemi.intensity = .55 + .3 * k; // 補助の明るさは、空の光を少し強めて足す（ライトを増やすと重くなるため）
  faceKey.position.set(P.x + .95, 2.55, -1.75); faceKey.target.position.set(P.x, 1.5, 0); faceKey.target.updateMatrixWorld();
}
const carSpots = [0].map(() => { const s = new THREE.SpotLight(0xd8e6ff, 0, 70, .45, .5, 1.5); scene.add(s); scene.add(s.target); return s });
// ---------- レンズフレア（近い対向車のライトから画面中央を通って伸びる） ----------
const hexTex = canvasTex(64, 64, g => { g.translate(32, 32); g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; g.lineTo(Math.cos(a) * 29, Math.sin(a) * 29) } g.closePath(); const r = g.createRadialGradient(0, 0, 0, 0, 0, 30); r.addColorStop(0, 'rgba(255,255,255,.25)'); r.addColorStop(.85, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = r; g.fill() });
const ringTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 16, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.75, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) });
const starTex = canvasTex(128, 128, g => { g.translate(64, 64); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); const l = g.createLinearGradient(-64, 0, 64, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,1)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(-64, -1.2, 128, 2.4) } const r = g.createRadialGradient(0, 0, 0, 0, 0, 26); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(-26, -26, 52, 52) });
const GHOSTS = [[1, .2, [.75, .88, 1], starTex], [.62, .035, [.3, .9, 1], hexTex], [.3, .025, [.7, .45, 1], hexTex], [-.12, .06, [.3, 1, .75], hexTex], [-.42, .11, [1, .7, .35], ringTex], [-.75, .04, [.4, .6, 1], hexTex], [-1.2, .14, [.65, .4, 1], hexTex]];
const flareSets = [0, 1].map(() => GHOSTS.map(([k, s, c, tx]) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, color: new THREE.Color(...c), blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false, transparent: true, opacity: 0 })); sp.renderOrder = 999; sp.userData = { k, s }; sp.visible = false; camera.add(sp); return sp }));
function updateFlares() {
  const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), asp = camera.aspect;
  const src = enemies.filter(e => e.L && !e.static && e.kind !== 'police' && e.z < -4 && e.z > -170).map(e => ({ e, d: Math.hypot(e.x - camera.position.x, e.z - camera.position.z) })).sort((a, b) => a.d - b.d).slice(0, 2);
  flareSets.forEach((set, i) => {
    const s = src[i]; let I = 0; const v = new THREE.Vector3();
    if (s) { v.set(s.e.x, .75, s.e.z + s.e.len / 2).project(camera); if (v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15) I = Math.exp(-s.d * .011) * .75 * (1 - slowAmt * .95) * (s.e.flashT > 0 ? 1.6 : 1) }
    set[0].material.color.set(s && s.e.jump ? 0xffa030 : 0xc0e0ff);
    for (const sp of set) { const { k, s: sz } = sp.userData; sp.position.set(v.x * k * th * asp, v.y * k * th, -1); const sc = sz * th * (k === 1 ? .5 + I * .8 : 1); sp.scale.set(sc, sc, 1); sp.material.opacity = Math.min(1, I * (k === 1 ? .7 : .28)); sp.visible = I > .02 }
  });
}

// ---------- game state ----------
const LANE = [-5.25, -1.75, 1.75, 5.25];
const XMAX = 7.6;
const P = { x: 1.75, vx: 0, steer: 0, input: 0, iy: 0, lean: 0, speed: 0, phi: 0, psi: 0, th: 0, y: 0, vy: 0, air: false, airT: 0, armed: false, act: null, actT: 0, ax: 0, az: 0, tuck: 0, boostT: 0, wT: 0, wLock: false, trick: null, trT: 0, flipHold: false, ixPrev: 0 };
const G_AIR = 13.8, VY0 = 11.5, AIRT = 2.2, ACT = .6; // ジャンプ：170km/hくらいまでは標識・歩道橋に当たる高さ。175km/hを超えるとぐっと高く飛び、越えられるようになる
let bridgeAt = 0; const overheads = [], cleared = new Map(), under = new Map(); let lastKm = -1, bestPassed = false;
let state = 'loading', t = 0, dist = 0, best = 0, dodges = 0;
let ts = 1, slowT = 0, slowAmt = 0, shake = 0, flash = 0, redA = 0, spawnT = 1.5, obsT = 12, polT = 4, scrapeT = 0, stateT = 0, fovKick = 0, camPush = 0;
let campX = 0, campT = 0;
try { best = +localStorage.getItem('gyakusou3d_dist') || 0 } catch (e) { }
const enemies = [], pool = { car: [], truck: [], works: [], wreck: [], police: [] };
const ST = e => e.kind === 'works' || e.kind === 'wreck' || !!e.static; // 止まっている物
const snd = new Sound(); if (window.__DEV) window.__snd = snd; // テスト用の入口は開発時だけ
const camLook = new THREE.Vector3();
const hemi = scene.children.find(o => o.isHemisphereLight);
const START_DIST = window.START_DIST || (location.hash === '#from1km' ? 1000 : 0);
const fmt = m => (m / 1000).toFixed(2) + ' km';
const nearestLane = x => LANE.reduce((b, l, i) => Math.abs(l - x) < Math.abs(LANE[b] - x) ? i : b, 0);
let crashInfo = null, crashE = null, hist = [], rp = null, titleT = 0;

function make(kind) { return kind === 'car' ? makeCar() : kind === 'truck' ? makeTruck() : kind === 'works' ? makeWorks() : kind === 'wreck' ? makeWreck() : makePolice() }
function getV(kind) {
  const v = pool[kind].pop() || make(kind);
  if (v.w0 === undefined) { v.w0 = v.w; v.len0 = v.len }
  Object.assign(v, { w: v.w0, len: v.len0, static: false, crashed: false, seek: 0, block: false, sliding: false, swerve: false, rotY: 0 });
  v.g.rotation.set(0, 0, 0); v.g.scale.set(1, 1, 1); scene.add(v.g); v.g.visible = true; return v;
}
const tails = []; // 通り過ぎた後も後ろで鳴り続けるサイレン
function release(e) { scene.remove(e.g); if (e.voice && e.kind === 'police' && !e.static && state === 'play') { tails.push({ v: e.voice, x: e.x - P.x, z: e.z, sp: e.speed }); e.voice = null } if (e.voice) { snd.stopVoice(e.voice); e.voice = null } if (e.fx) { e.fx.forEach(n => snd.stopVoice(n)); e.fx = [] } pool[e.kind].push(e) }
function laneFree(x, zMin, zMax, w, self) { return !enemies.some(e => e !== self && Math.abs(e.tx - x) < (e.w + w) / 2 + .3 && e.z + e.len / 2 > zMin && e.z - e.len / 2 < zMax) }
const drift = () => Math.min(.55, .12 + t * .005); // 車線の中での左右のずれ（時間とともに大きく）
function spawn(kind, lane, off) {
  const e = getV(kind); if (off === undefined) off = rnd(-1, 1) * drift();
  const x = clamp(LANE[lane] + off, -6.75, 6.75);
  Object.assign(e, { lane, off, x, tx: x, z: -370, passed: false, checked: false, threat: false, under: false, honk: false, blink: 0, flashT: 0, stuckT: 0, ph: Math.random() * 6,
    lc: kind === 'car' && t > 20 && Math.random() < Math.min(.45, .15 + t * .004), weave: t > 45 && Math.random() < .3 ? rnd(.15, .35) : 0 });
  e.speed = kind === 'car' ? rnd(14, 24) + Math.min(t * .04, 5) : kind === 'police' ? rnd(24, 30) : rnd(12, 18); e.base = e.speed; // 自分が速い分、対向車は少しゆっくり
  if (e.bodyMat && kind === 'car') e.bodyMat.color.setHex(paints[Math.random() * paints.length | 0]);
  e.jump = kind === 'car' && e.h < 1.5 && Math.random() < .45; if (e.L) setLightColor(e.L, e.jump); if (kind === 'police') e.L.headMat.color.setRGB(.5, .52, .55); // ジャンプ台になるのは車高の低い乗用車だけ
  // 0.3km以降：こちらに寄ってくる車が混ざる
  if (kind === 'car' && dist > 600 && Math.random() < Math.min(.3, .15 + (dist - 600) / 4000)) e.seek = rnd(1.5, 3);
  e.voice = snd.voice(kind);
  enemies.push(e); return e;
}
function trySpawn() {
  const free = [0, 1, 2, 3].filter(l => laneFree(LANE[l], -390, -315, 2.4));
  if (free.length <= 1) return;
  let lane = free[Math.random() * free.length | 0];
  if (t > 5 && Math.random() < .35 + Math.min(t * .004, .25)) { const pl = nearestLane(P.x); if (free.includes(pl)) lane = pl } // 自分の車線を狙ってくる
  const kind = t > 10 && Math.random() < .22 ? 'truck' : 'car';
  if (dist > 600) { // 安全地帯をつぶす
    const pl = nearestLane(P.x);
    if (campT > 2.2 && free.includes(pl)) { campT = 0; const e = spawn('car', pl, P.x - LANE[pl]); e.seek = 2.5; return } // 同じ位置に居続けると真正面に来る
    const r = Math.random(), pEdge = Math.min(.18, .1 + (dist - 600) / 5000);
    if (r < pEdge) { const l = free.includes(0) && (P.x < 0 || !free.includes(3)) ? 0 : free.includes(3) ? 3 : -1; if (l >= 0) { spawn('car', l, l === 0 ? -1.45 : 1.45); return } } // 路肩ぎりぎりを走る車
    if (r < pEdge + .18) { const l = free[Math.random() * free.length | 0]; const dir = l === 0 ? 1 : l === 3 ? -1 : (Math.random() < .5 ? -1 : 1); spawn(kind, l, dir * 1.75); return } // 車線の間をまたいで走る車
  }
  // 横並びで車線の間をふさぐ（時間とともに増えて、すき間も狭くなる）
  const pPair = t < 18 ? 0 : Math.min(.35, .12 + (t - 18) / 100);
  if (free.length >= 3 && Math.random() < pPair) {
    const adj = [lane - 1, lane + 1].filter(l => free.includes(l));
    if (adj.length) { const l2 = adj[Math.random() * adj.length | 0], dir = Math.sign(l2 - lane), sq = Math.min(.8, .3 + t * .005); spawn(kind, lane, dir * sq); const e2 = spawn(Math.random() < .3 ? 'truck' : 'car', l2, -dir * sq); e2.z += rnd(-5, 5); e2.speed = e2.base = e2.speed * .9; return }
  }
  spawn(kind, lane);
}
// ---------- ヘリ：1kmから上空に現れ、サーチライトで追いかける ----------
const rotorTex = [0, 1, 2].map(f => canvasTex(256, 256, (g, w, h) => { // 回転する羽：3コマをくり返す
  g.translate(w / 2, h / 2); const R = w / 2 - 2;
  const d = g.createRadialGradient(0, 0, R * .1, 0, 0, R); d.addColorStop(0, 'rgba(40,44,50,.28)'); d.addColorStop(1, 'rgba(40,44,50,.06)'); g.fillStyle = d; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  for (let b = 0; b < 4; b++) { const a = b * Math.PI / 2 + f * Math.PI / 6; for (let k = 0; k < 5; k++) { g.save(); g.rotate(a - k * .07); g.fillStyle = `rgba(20,22,26,${.75 - k * .14})`; g.fillRect(0, -3.5, R, 7); g.restore() } }
  g.fillStyle = '#222'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill() }));
const heliBeamTex = canvasTex(32, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(.06, 'rgba(255,255,255,.55)'); l.addColorStop(.16, 'rgba(255,255,255,.12)'); l.addColorStop(.28, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h) });
const HELI_AT = 2000; // ヘリは2kmから登場
const heliK = () => clamp((dist - HELI_AT) / 3000, 0, 1); // ヘリの手ごわさ：2kmで弱く、5kmで最大
const heli = { g: new THREE.Group(), st: 'off', x: 0, y: 15, z: -60, ph: 0, tx: 0, tvx: 0, mode: 'track', litK: 0, lit: false, nextAt: HELI_AT, vy: 0, spin: 0, f: 0, ft: 0, downs: 0, inT: 0 };
{ const g = heli.g, white = std(0xe8ebef, { roughness: .35, metalness: .2 }), blue = std(0x1d3f8a, { roughness: .4 }), dark = M.dark;
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), white); body.scale.set(1.05, .95, 1.9); g.add(body);
  const band = new THREE.Mesh(new THREE.SphereGeometry(1.01, 14, 6, 0, Math.PI * 2, 1.6, .35), blue); band.scale.copy(body.scale); g.add(band);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(.8, 12, 8, 0, Math.PI * 2, 0, 1.3), M.glass); glass.rotation.x = Math.PI / 2.4; glass.position.set(0, .15, 1.35); g.add(glass);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(.28, .3, 4.2), white); boom.position.set(0, .25, -3.6); g.add(boom);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.1, .7), blue); fin.position.set(0, .7, -5.6); g.add(fin);
  for (const x of [-.75, .75]) { const sk = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, 3.2), dark); sk.position.set(x, -1.15, .1); g.add(sk); for (const z of [-.7, .8]) { const st = new THREE.Mesh(new THREE.BoxGeometry(.06, .5, .06), dark); st.position.set(x * .9, -.9, z); g.add(st) } }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .4, 8), dark); mast.position.y = 1.05; g.add(mast);
  heli.rotor = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), new THREE.MeshBasicMaterial({ map: rotorTex[0], transparent: true, depthWrite: false, side: THREE.DoubleSide })); heli.rotor.rotation.x = -Math.PI / 2; heli.rotor.position.y = 1.25; g.add(heli.rotor);
  heli.tail = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), heli.rotor.material.clone()); heli.tail.rotation.y = Math.PI / 2; heli.tail.position.set(.2, .7, -5.6); g.add(heli.tail);
  heli.navR = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1, .1, .05).multiplyScalar(2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); heli.navR.position.set(-1.1, 0, 0); heli.navR.scale.setScalar(1.4); g.add(heli.navR);
  heli.navG = new THREE.Sprite(heli.navR.material.clone()); heli.navG.material.color.setRGB(.1, 2, .3); heli.navG.position.set(1.1, 0, 0); heli.navG.scale.setScalar(1.4); g.add(heli.navG);
  heli.strobe = new THREE.Sprite(heli.navR.material.clone()); heli.strobe.material.color.setRGB(2.5, 2.5, 2.5); heli.strobe.position.set(0, .9, -5.9); heli.strobe.scale.setScalar(2.2); g.add(heli.strobe);
  heli.lamp = new THREE.Sprite(heli.navR.material.clone()); heli.lamp.material.color.setRGB(2, 2.1, 2.4); heli.lamp.position.set(0, -.75, 1.4); heli.lamp.scale.setScalar(3.2); g.add(heli.lamp);
  g.visible = false; scene.add(g); }
heli.spot = new THREE.SpotLight(0xe8f0ff, 0, 90, .085, .5, 0); scene.add(heli.spot); scene.add(heli.spot.target); // サーチライト（最初からシーンに置き、明るさだけ変える）
{ const cg = new THREE.ConeGeometry(1, 1, 20, 1, true); cg.translate(0, -.5, 0); cg.rotateX(-Math.PI / 2); // 先端が原点、+z 方向へ広がる光の筋
  heli.beam = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: heliBeamTex, color: new THREE.Color(.75, .85, 1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); scene.add(heli.beam);
  heli.pool = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: poolTex, color: new THREE.Color(.85, .92, 1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); heli.pool.rotation.x = -Math.PI / 2; heli.pool.position.y = .04; scene.add(heli.pool) }
heli.boom = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1, .55, .15).multiplyScalar(3), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false })); scene.add(heli.boom);
function resetHeli() { heli.st = 'off'; heli.g.visible = false; heli.spot.intensity = 0; heli.beam.material.opacity = 0; heli.pool.material.opacity = 0; heli.boom.material.opacity = 0; heli.lit = false; heli.litK = 0; heli.nextAt = HELI_AT; heli.downs = 0; snd.setLoop('heli', 0) }
function heliVisual(dt) { // 羽は3コマのくり返し、灯りの点滅
  heli.ft += dt; if (heli.ft > 1 / 30) { heli.ft = 0; heli.f = (heli.f + 1) % 3; heli.rotor.material.map = rotorTex[heli.f]; heli.tail.material.map = rotorTex[(heli.f + 1) % 3] }
  const bl = (clock * 1.6) % 1 < .12; heli.strobe.material.opacity = bl ? 1 : 0; heli.navR.material.opacity = heli.navG.material.opacity = .9;
}
function updateHeli(dt) {
  const H = heli;
  if (H.st === 'off') { if (state === 'play' && dist >= H.nextAt) { H.st = 'in'; H.inT = 0; H.x = P.x + rnd(-6, 6); H.y = 42; H.z = -170; H.tx = P.x + rnd(-5, 5); H.tvx = 0; H.g.visible = true; H.g.rotation.set(0, 0, 0); H.ph = 0 } else return }
  heliVisual(dt);
  if (H.st === 'down') { // 撃墜：回りながら落ちて、地面で爆発
    H.vy -= 9.8 * dt; H.y += H.vy * dt; H.z += P.speed * .85 * dt; H.g.rotation.y += H.spin * dt; H.g.rotation.z += .9 * dt; if (Math.random() < .5) emitSparks(H.g.position, 2, 1.2, new THREE.Vector3(0, 1, 0));
    H.g.position.set(H.x, H.y, H.z); H.spot.intensity = 0; H.beam.material.opacity = 0; H.pool.material.opacity = 0;
    snd.setLoop('heli', Math.max(0, .9 / (1 + (Math.hypot(H.z, H.y) / 25) ** 2)), .8 + H.y * .01);
    if (H.y < .6 || H.z > 80) { H.st = 'off'; H.g.visible = false; H.nextAt = dist + 1200; snd.setLoop('heli', 0); if (H.z < 60) { emitSparks(new THREE.Vector3(H.x, .5, H.z), 70, 6, new THREE.Vector3(0, 5, 0)); H.boom.position.set(H.x, 2, H.z); H.boom.scale.setScalar(26); H.boom.material.opacity = 1; snd.play('crash_far', { vol: 1, noSlow: true }); snd.play('crash_impact', { vol: .7, rate: .7 }); shake = Math.max(shake, .5) } }
    return;
  }
  // 位置：前方の上空。ときどき手前へ低く寄ってくる（この時だけ大ジャンプで届く）
  H.ph += dt * .4; const near = 0;
  const wz = -25 + Math.sin(H.ph) * 2.5, wy = 15.5 + Math.sin(H.ph * .7) * .8, wx = clamp(lerp(P.x, H.tx, .5), -6, 6);
  if (H.st === 'in') { H.inT += dt; const k = 1 - Math.exp(-dt * 1.1); H.z = lerp(H.z, wz, k); H.y = lerp(H.y, wy, k); H.x = lerp(H.x, wx, k); if (H.inT > 3) H.st = 'on' }
  else { const k = 1 - Math.exp(-dt * 2); H.z = lerp(H.z, wz, k); H.y = lerp(H.y, wy, k); H.x = lerp(H.x, wx, 1 - Math.exp(-dt * 1.2)) }
  H.g.position.set(H.x, H.y + Math.sin(clock * 1.7) * .25, H.z); H.g.rotation.set(-.12 - near * .1, 0, clamp(-(wx - H.x) * .08, -.35, .35));
  // サーチライト：少し遅れて追いかける。速く大きく動くと追いつけず、見失うと探しまわる
  const playing = state === 'play';
  { const slow = (P.air ? .6 : 1) * (.6 + .4 * heliK()); H.tvx += ((P.x - H.tx) * 9 * slow - H.tvx * 5.2) * dt; H.tvx = clamp(H.tvx, -7 * slow, 7 * slow); H.tx += H.tvx * dt } // 少し遅れて追いかける
  H.lit = playing && H.st === 'on' && Math.abs(P.x - H.tx) < 1.4 && P.y < 8;
  H.litK = lerp(H.litK, H.lit ? 1 : 0, 1 - Math.exp(-dt * 6));
  const src = tmp.set(H.x, H.y - .8, H.z + 1.4); H.spot.position.copy(src); H.spot.target.position.set(H.tx, 0, 0); H.spot.target.updateMatrixWorld(); H.spot.intensity = H.st === 'on' || H.inT > 1.2 ? 1.15 + H.litK * .25 : 0;
  const tgt = tmp2.set(H.tx, 0, 0), len = src.distanceTo(tgt); H.beam.position.copy(src); H.beam.lookAt(tgt); H.beam.scale.set(1.3, 1.3, len); H.beam.material.opacity = H.spot.intensity ? .22 : 0; // 筋はヘリの根元だけ（地面側はほぼ見せない）
  H.pool.position.set(H.tx, .04, 0); H.pool.material.opacity = H.spot.intensity ? .38 : 0;
  snd.setLoop('heli', 1.05 / (1 + (Math.hypot(H.z, H.y - 2) / 26) ** 2) + .1, 1 + (H.st === 'in' ? .04 : 0));
}
function spawnPolice() { // 1km以降：パトカーが正面から狙ってくる
  const l = nearestLane(P.x); const lanes = [l, l - 1, l + 1].filter(i => i >= 0 && i <= 3 && laneFree(LANE[i], -390, -315, 2.4));
  if (!lanes.length) return;
  family?.event('police'); const e = spawn('police', lanes[0], 0); e.seek = 5.5 + (heli.lit ? 2 * heliK() : 0); // ヘリに照らされていると、より正確に狙ってくる（5kmで最大）
  if (dist > 2000 && Math.random() < Math.min(.45, .12 + Math.max(0, dist - 2000) / 5000 + (heli.lit ? .15 * heliK() : 0))) { e.block = true; e.seek = 4 } // 横向きに止まって道をふさぐ
}
function spawnObstacle() {
  if (enemies.some(o => (o.kind === 'works' || o.kind === 'wreck') && o.z < -120)) return;
  const kind = Math.random() < .5 ? 'works' : 'wreck';
  const lanes = [0, 1, 2, 3].filter(l => laneFree(LANE[l], -420, -340, 3.4));
  if (!lanes.length) return;
  const lane = lanes[Math.random() * lanes.length | 0]; const e = getV(kind);
  Object.assign(e, { lane, x: LANE[lane], tx: LANE[lane], z: -400, speed: 0, base: 0, passed: false, checked: false, threat: false, under: false, voice: null, blink: 0, flashT: 0, lc: false, weave: 0, ph: 0 });
  e.g.scale.x = Math.random() < .5 ? 1 : -1;
  if (e.cones) for (const c of e.cones) { c.g.position.copy(c.base); c.g.rotation.set(0, 0, 0); c.hit = false }
  enemies.push(e);
}
function fx(e, name, kind) { const n = snd.emit(name, kind); if (n) (e.fx = e.fx || []).push(n) }
function crashCar(e, o) { // 後続車がよけきれずに突っ込む
  e.static = true; e.crashed = true; e.speed = e.base = 0; e.rotY = rnd(-.9, .9); e.w = e.w0 * 1.5; e.seek = 0;
  e.z = Math.min(e.z, o.z - o.len / 2 - e.len / 2 + .4);
  if (e.voice) { snd.stopVoice(e.voice); e.voice = null }
  if (e.z > -120) { emitSparks(tmp.set(e.x, .7, e.z + e.len / 2), 30, 4, tmp2.set(0, 1, 2)); snd.play('crash_far', { vol: clamp(.8 + e.z / 150, .1, .8), pan: clamp((e.x - P.x) / 8, -1, 1) }); if (e.z > -40) shake = Math.max(shake, .3) }
}
function vehicleAI(e, dt) {
  // こちらを狙う（パトカーは強く、0.3km以降の一部の車は弱く）
  if (e.seek && !e.sliding && e.z > -230 && e.z < (e.kind === 'police' ? -32 : -45)) { e.tx += clamp(clamp(P.x, -6.6, 6.6) - e.tx, -e.seek * dt, e.seek * dt); e.lane = nearestLane(e.tx) }
  if (e.block && !e.sliding && e.z > -135) { fx(e, 'brake', 'brake'); e.sliding = true; e.slideDir = Math.random() < .5 ? -1 : 1; e.tx = clamp(P.x + rnd(-.8, .8), -5.6, 5.6) }
  if (e.sliding) { // 減速しながら車体を横に向けて止まる
    e.speed = lerp(e.speed, 0, 1 - Math.exp(-dt * 2.4)); e.rotY = lerp(e.rotY, e.slideDir * Math.PI / 2, 1 - Math.exp(-dt * 3));
    if (Math.abs(e.rotY) > .8) { e.w = 4.6; e.len = 2.2 }
    if (e.speed < .8) { e.speed = e.base = 0; e.static = true; e.sliding = false; e.block = false; e.seek = 0; if (e.voice) { snd.stopVoice(e.voice); e.voice = null } }
    return;
  }
  let gapMin = Infinity, blk = null;
  for (const o of enemies) { if (o === e || o.z <= e.z) continue; if (Math.abs(o.x - e.x) > (o.w + e.w) / 2 - .15 && Math.abs(o.tx - e.tx) > (o.w + e.w) / 2 - .15) continue; const gap = (o.z - o.len / 2) - (e.z + e.len / 2); if (gap < gapMin) { gapMin = gap; blk = o } }
  const hard = blk && blk.static; // 止まったパトカーや事故った車：減速せず、よけるか突っ込む
  if (blk && ST(blk) && gapMin < (hard ? 120 : 95)) {
    e.stuckT -= dt;
    if (e.stuckT <= 0) { e.stuckT = hard ? .12 : .35; const cand = [e.lane - 1, e.lane + 1].filter(l => l >= 0 && l <= 3).sort(() => Math.random() - .5);
      for (const nl of cand) { const nx = LANE[nl] + rnd(-.2, .2); if (Math.abs(nx - blk.x) > (blk.w + e.w) / 2 && laneFree(nx, e.z - 12, e.z + gapMin + 25, e.w, e)) { e.lane = nl; e.tx = nx; e.blink = 2.5; e.weave = 0; e.seek = 0; if (hard) { e.swerve = true; if (e.z > -150) fx(e, 'brake', 'brake') } break } } }
  }
  if (blk && !hard && gapMin < 32) { const bs = ST(blk) ? 0 : blk.speed; e.speed = lerp(e.speed, Math.min(e.base, bs + Math.max(0, gapMin - 7) * .7), 1 - Math.exp(-dt * 3)); if (gapMin < 1.5) e.speed = Math.min(e.speed, bs) }
  else e.speed = lerp(e.speed, e.base, 1 - Math.exp(-dt * .6));
  if (hard && gapMin < .2 && Math.abs(blk.x - e.x) < (blk.w + e.w) / 2 - .2) crashCar(e, blk);
  if (e.lc && e.z > -120) { e.lc = false; const nl = clamp(e.lane + (Math.random() < .5 ? -1 : 1), 0, 3); const nx = LANE[nl] + rnd(-.3, .3); if (nl !== e.lane && laneFree(nx, e.z - 15, e.z + 20, e.w, e)) { e.lane = nl; e.tx = nx; e.blink = 2.5 } }
}

function setBestSign() { if (best > 0) setGuide(bestSign, { bg: SIGN_BLUE, route: 'BEST', main: '自己ベスト', roman: 'Personal Best', value: (best / 1000).toFixed(2) }) }
let plays = 1; const PLAYS_KEY = 'gyakusou3d_plays';
function resetGame() {
  family?.reset(plays); cutin.visible = false; crashTxt.visible = false; res.still = null; snd.bgmStop(0); clearActionCut(); snd.sayStop(0); resVoice = null;
  emo = 0; setEmo(0); resetHeli();
  for (const e of enemies.splice(0)) release(e);
  Object.assign(P, { x: 1.75, vx: 0, steer: 0, input: 0, iy: 0, lean: 0, speed: 0, phi: 0, psi: 0, th: 0, y: 0, vy: 0, air: false, airT: 0, armed: false, act: null, actT: 0, ax: 0, az: 0, tuck: 0, boostT: 0, wT: 0, wLock: false, trick: null, trT: 0, flipHold: false, ixPrev: 0 }); bridgeAt = 0;
  t = START_DIST / (150 / 3.6); dist = START_DIST; dodges = 0;ts = 1; slowT = 0; slowAmt = 0; shake = 0; flash = 0; redA = 0; spawnT = .3; obsT = 12; polT = 4; campT = 0; crashInfo = null; crashE = null; hist = []; rp = null; // 試遊版は途中の距離から始められる
  rider.position.set(0, 0, 0); rider.rotation.set(0, 0, 0); if (rider.parent !== lean) lean.add(rider);
  bike.position.set(P.x, 0, 0); bike.rotation.set(0, 0, 0); lean.rotation.set(0, 0, 0); bike.visible = true;
  spk.forEach(s => s.life = 0);
  $('lb').className = 'ui';
  kmSign.val = null; setBestSign(); lastKm = Math.floor(START_DIST / 1000); bestPassed = false;
}

// ---------- input：指を置いた場所からのスティック（左右＝ハンドル、前＝加速、後ろ＝ウィリー） ----------
let touch0 = null, keyL = 0, keyR = 0, keyU = 0, keyD = 0;
const family = createFamily({ scoreEl: $('score'), onChime: () => snd.chime() }); // 家族からのメッセージ通知（部品が読めなければ null で、通知なし）
let paused = false; // 別のアプリに切り替えた時は、走行中なら一時停止して音も止める（戻ったらタップで再開）
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (snd.ctx && snd.ctx.state === 'running') snd.ctx.suspend();
    touch0 = null; P.input = 0; P.iy = 0; keyL = keyR = keyU = keyD = 0; ring.style.opacity = 0;
    if (state === 'play' || state === 'count') { paused = true; $('pause').classList.add('on') }
  } else { last = performance.now(); if (!paused && snd.ctx && snd.ctx.state !== 'running') snd.ctx.resume() }
});
const ring = $('ring');
// ── 一時停止メニュー（2026-11-25）：プレイ中に左上の歯車を押すと一時停止し、「再開／遊び方／設定／タイトルに戻る」を選べる
const SET_KEY = 'gyakusou3d_settings';
const settings = Object.assign({ all: 1, bgm: 1, fx: 1, voice: true, msg: true, lite: false }, (() => { try { return JSON.parse(localStorage.getItem(SET_KEY)) || {} } catch (e) { return {} } })());
function applySettings() { snd.setVolumes(settings.bgm, settings.fx, settings.all ?? 1); if (window.__lite !== !!settings.lite) { window.__lite = !!settings.lite; resize() } try { localStorage.setItem(SET_KEY, JSON.stringify(settings)) } catch (e) { } }
applySettings();
{ const st = document.createElement('style'); st.textContent = `
#gearBtn{position:fixed;left:12px;top:calc(env(safe-area-inset-top) + 12px);width:42px;height:42px;border-radius:50%;border:1.5px solid rgba(255,255,255,.45);background:rgba(3,5,11,.45);display:flex;align-items:center;justify-content:center;padding:0;z-index:4;transition:opacity .25s;-webkit-tap-highlight-color:transparent}
#gearBtn.hide{opacity:0;pointer-events:none}
#pmenu .pbtns{display:flex;flex-direction:column;gap:10px;margin:6px 0 2px}
#pmenu .pbtns button{height:46px;border-radius:999px;border:1.5px solid rgba(255,255,255,.35);background:rgba(255,255,255,.08);color:#fff;font:700 16px/1 var(--jp);display:flex;align-items:center;justify-content:center;padding-top:2px}
#pmenu .pbtns button.pri{background:#ffb347;border-color:#ffb347;color:#03050b}
#psettings .row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 2px;border-bottom:1px solid rgba(255,255,255,.08);font-size:15px;font-weight:700}
#psettings input[type=range]{width:52%;accent-color:#ffb347}
#psettings .sw{flex:none;width:52px;height:30px;border-radius:15px;background:#3a3f4c;position:relative;transition:background .2s;border:0;padding:0}
#psettings .sw::after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:left .2s}
#psettings h4{margin:14px 2px 0;font-size:12px;color:#ffb347;letter-spacing:.08em;border-bottom:1px solid rgba(255,179,71,.35);padding-bottom:4px}#psettings .row span small{display:block;font-size:11px;font-weight:400;opacity:.65;margin-top:3px}
#psettings .sw.on{background:#ffb347}#psettings .sw.on::after{left:25px}
/* 自己ランキング：スマホの画面に収まるように、行の高さを画面の高さに合わせて詰める */
.panel{padding:12px}.panel .card{max-height:calc(100dvh - 24px)}
#rank h3{margin-bottom:6px}
#rank ol li{padding:clamp(3px,.7vh,9px) 4px;gap:12px}
#rank ol li .rk{height:clamp(22px,3.1vh,30px);line-height:clamp(22px,3.1vh,30px);font-size:clamp(13px,1.8vh,15px)}
#rank ol li b{font-size:clamp(17px,2.5vh,22px)}
#rank ol li small{font-size:clamp(11px,1.5vh,12px)}
#rank p{margin:6px 0 0;font-size:12px}
#panelClose{margin-top:10px}
#panelBack{display:none;align-items:center;justify-content:center;height:42px;margin:14px auto 0;font:700 15px/1 var(--jp);color:#fff;background:rgba(255,255,255,.1);border:1.5px solid rgba(255,255,255,.4);border-radius:999px;padding:3px 30px 0}
`; document.head.appendChild(st) }
const gearBtn = document.createElement('button'); gearBtn.id = 'gearBtn'; gearBtn.type = 'button'; gearBtn.className = 'hide'; gearBtn.setAttribute('aria-label', '一時停止・設定');
gearBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
document.body.appendChild(gearBtn);
{ const card = $('panel').querySelector('.card'), close = $('panelClose');
  const menu = document.createElement('div'); menu.id = 'pmenu'; menu.style.display = 'none';
  menu.innerHTML = '<h3>一時停止中</h3><div class="pbtns"><button type="button" class="pri" data-m="resume">再開</button><button type="button" data-m="howto">遊び方</button><button type="button" data-m="settings">設定</button><button type="button" data-m="title">タイトルに戻る</button></div>';
  const set = document.createElement('div'); set.id = 'psettings'; set.style.display = 'none';
  // 共通の並び（2026-12-15）：音→画面→操作→その他。全画面はPCだけ
  const PC = matchMedia('(hover:hover) and (pointer:fine)').matches && !!document.documentElement.requestFullscreen;
  set.innerHTML = '<h3>設定</h3><h4>音</h4><div class="row"><span>全体の音量</span><input type="range" min="0" max="100" data-s="all"></div><div class="row"><span>BGM</span><input type="range" min="0" max="100" data-s="bgm"></div><div class="row"><span>効果音</span><input type="range" min="0" max="100" data-s="fx"></div><div class="row"><span>おじいちゃんの声</span><button type="button" class="sw" data-s="voice" aria-label="おじいちゃんの声"></button></div>'
    + '<h4>画面</h4><div class="row"><span>画質を軽くする<small>動きが重い時に。少し粗くなります</small></span><button type="button" class="sw" data-s="lite" aria-label="画質を軽くする"></button></div>' + (PC ? '<div class="row"><span>全画面<small>Escで戻ります</small></span><button type="button" class="sw" data-s="fs" aria-label="全画面"></button></div>' : '') + '<div class="row"><span>家族のメッセージ</span><button type="button" class="sw" data-s="msg" aria-label="家族のメッセージ"></button></div>'
    + (PC ? '<h4>操作</h4><div class="row keys"><span>キー操作<small>←→↑↓ または WASD：動く／Space・Enter：決定</small></span></div>' : '');
  card.insertBefore(menu, close); card.insertBefore(set, close);
  const back = document.createElement('button'); back.id = 'panelBack'; back.type = 'button'; back.textContent = 'メニューに戻る'; card.appendChild(back);
}
let inMenu = false;
function syncSettingsUI() {
  document.querySelectorAll('#psettings input[type=range]').forEach(r => r.value = Math.round(settings[r.dataset.s] * 100));
  document.querySelectorAll('#psettings .sw').forEach(b => b.classList.toggle('on', b.dataset.s === 'fs' ? !!document.fullscreenElement : !!settings[b.dataset.s]));
}
function showMenuSection(which) { // 'pmenu' | 'psettings' | 'howto'
  for (const id of ['howto', 'rank', 'notice', 'pmenu', 'psettings']) $(id).style.display = id === which ? '' : 'none';
  if (which === 'howto') markHowto();
  $('panelClose').style.display = 'none'; $('panelBack').style.display = which === 'pmenu' ? 'none' : 'flex';
  if (which === 'psettings') syncSettingsUI();
  $('panel').classList.remove('off');
}
function openMenu() { // 歯車：一時停止してメニューを出す
  if (!(state === 'play' || state === 'count') || inMenu) return;
  inMenu = true; paused = true; touch0 = null; P.input = 0; P.iy = 0; keyL = keyR = keyU = keyD = 0; ring.style.opacity = 0;
  if (snd.ctx && snd.ctx.state === 'running') snd.ctx.suspend();
  showMenuSection('pmenu');
}
function closeMenu(resume = true) {
  inMenu = false; $('panel').classList.add('off'); $('panelClose').style.display = ''; $('panelBack').style.display = 'none';
  for (const id of ['pmenu', 'psettings']) $(id).style.display = 'none';
  if (resume) { paused = false; $('pause').classList.remove('on'); last = performance.now(); snd.unlock() }
}
function goTitle() { // タイトルに戻る（今の走りは記録しない）
  closeMenu(false); paused = false; $('pause').classList.remove('on'); snd.unlock();
  family?.clear(); clearActionCut(); snd.sayStop(0); snd.bgmStop(.3);
  resetGame(); state = 'title'; stateT = 0; showHud(false);
  $('result').classList.add('off'); $('title').classList.remove('off'); $('tbest').textContent = best ? 'BEST ' + fmt(best) : '';
}
gearBtn.addEventListener('pointerdown', e => e.stopPropagation());
gearBtn.addEventListener('click', e => { e.stopPropagation(); snd.play('ui_tap', { noSlow: true }); openMenu() });
$('pmenu').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); snd.unlock(); snd.play('ui_tap', { noSlow: true });
  const m = b.dataset.m; if (m === 'resume') closeMenu(); else if (m === 'howto') showMenuSection('howto'); else if (m === 'settings') showMenuSection('psettings'); else if (m === 'title') goTitle();
});
$('panelBack').addEventListener('click', e => { e.stopPropagation(); showMenuSection('pmenu') });
$('psettings').addEventListener('input', e => { const r = e.target; if (r.dataset && r.dataset.s && r.type === 'range') { settings[r.dataset.s] = r.value / 100; applySettings() } });
$('psettings').addEventListener('click', e => { const b = e.target.closest('.sw'); if (!b) return; e.stopPropagation(); snd.play('ui_tap', { noSlow: true }); if (b.dataset.s === 'fs') { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { }).finally(() => setTimeout(syncSettingsUI, 150)); return } settings[b.dataset.s] = !settings[b.dataset.s]; b.classList.toggle('on', settings[b.dataset.s]); applySettings(); if (!settings.msg) family?.clear() });
canvas.addEventListener('pointerdown', e => { e.preventDefault(); const wasPaused = paused; onTap(); if (!wasPaused && (state === 'play' || state === 'count')) { touch0 = [e.clientX, e.clientY]; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; ring.style.opacity = 1; ring.firstChild.style.transform = 'translate(0,0)' } });
addEventListener('pointermove', e => { if (!touch0) return; const R = Math.max(50, wide() ? innerHeight * .18 : innerWidth * .13); let dx = (e.clientX - touch0[0]) / R, dy = (e.clientY - touch0[1]) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m } P.input = dx; P.iy = dy; ring.firstChild.style.transform = `translate(${dx * 34}px,${dy * 34}px)` });
const up = () => { touch0 = null; P.input = 0; P.iy = 0; ring.style.opacity = 0 };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
for (const el of [$('title'), $('result')]) el.addEventListener('pointerdown', e => { e.preventDefault(); onTap() });
const KEYS = { ArrowLeft: 'L', a: 'L', ArrowRight: 'R', d: 'R', ArrowUp: 'U', w: 'U', ArrowDown: 'D', s: 'D' };
addEventListener('keydown', e => { const k = KEYS[e.key]; if (k === 'L') keyL = 1; if (k === 'R') keyR = 1; if (k === 'U') keyU = 1; if (k === 'D') keyD = 1; if (k) e.preventDefault(); if (e.key === ' ' || e.key === 'Enter') onTap() });
addEventListener('keyup', e => { const k = KEYS[e.key]; if (k === 'L') keyL = 0; if (k === 'R') keyR = 0; if (k === 'U') keyU = 0; if (k === 'D') keyD = 0 });
// スマホで長押しした時のルーペ（拡大鏡）や文字選択を出さない。ボタン・リンク・説明パネルの中はふつうに触れる
document.addEventListener('touchstart', e => { if (!e.target.closest('button, a, .card, details')) e.preventDefault() }, { passive: false });
$('credits').addEventListener('pointerdown', e => e.stopPropagation()); // クレジットを開閉してもゲームは始まらない
for (const ev of ['contextmenu', 'selectstart', 'dragstart']) document.addEventListener(ev, e => e.preventDefault());
const NOTICE_KEY = 'gyakusou3d_notice'; let afterNotice = false;
function noticeSeen() { try { return localStorage.getItem(NOTICE_KEY) === '1' } catch (e) { return false } }
const HOWTO_KEY = 'gyakusou3d_howto'; const howtoSeen = () => { try { return localStorage.getItem(HOWTO_KEY) === '1' } catch (e) { return false } }; const markHowto = () => { try { localStorage.setItem(HOWTO_KEY, '1') } catch (e) { } };
function onTap() { if (!$('panel').classList.contains('off') || inMenu) return; snd.unlock();
  if (paused) { paused = false; $('pause').classList.remove('on'); last = performance.now(); return } // 一時停止中は、タップで再開するだけ
  if (state === 'title' || (state === 'result' && stateT > 1)) { // スタート時はタップ音を鳴らさない（「3」のカウント音と重ならないように）
    if (state === 'title' && !howtoSeen()) { markHowto(); afterNotice = true; showPanel('howto', true); return } // 初めて遊ぶ時だけ、スタート前に遊び方を出す
    if (state === 'result' && !noticeSeen()) { try { localStorage.setItem(NOTICE_KEY, '1') } catch (e) { } afterNotice = true; showPanel('notice', true); return } // 初めて次のゲームへ進む時だけ、逆走と安全運転のお知らせを1回出す
    startCountdown() } }
function startCountdown() {
  plays = (+localStorage.getItem(PLAYS_KEY) || 0) + 1; try { localStorage.setItem(PLAYS_KEY, plays) } catch (e) { } // 遊んだ回数（家族のセリフが回数で変わる）
  resetGame(); state = 'count'; stateT = 0; P.speed = 150 / 3.6; bgmSync = snd.bgmStart(BGM_BAND - 3) != null; bgmLate = false; // 曲のバンドが入る瞬間に GO! が来るように、カウントダウンと同時に鳴らす
  // タイトルから走ったまま、カウントダウン後にスタート
  $('score').textContent = fmt(START_DIST); $('spd').firstChild.textContent = 150; // 前回の記録を消す
  $('title').classList.add('off'); $('result').classList.add('off'); showHud(true);
}
let lastCount = 0, lastCountSnd = 0, bgmSync = false, bgmLate = false; const BGM_BAND = 3.2; // 曲の中でバンドが入る秒
function showHud(v) { for (const id of ['score', 'best', 'spd']) $(id).style.opacity = v ? 1 : 0; gearBtn.classList.toggle('hide', !v); $('best').textContent = best ? 'BEST ' + fmt(best) : '' }
function countText(s, col) { $('count').innerHTML = `<span style="color:${col}">${s}</span>` }
function popup(txt, col) { const d = document.createElement('div'); d.className = 'pop'; d.style.color = col; d.textContent = txt; $('pops').appendChild(d); setTimeout(() => d.remove(), 950) }

function justDodge(e, gap) { // 直前までぶつかるコースだった車をギリギリでかわした → スロー（文字は出さない）
  const sup = gap < .35; dodges++;
  slowT = sup ? 1.15 : .85; shake = Math.max(shake, sup ? .5 : .3); flash = sup ? .14 : .08; fovKick = sup ? 9 : 5;
  snd.play(sup ? 'nearmiss_super' : 'nearmiss'); snd.play('slowmo_in'); family?.event('dodge'); dodgeCut();
}
function crash(e, mode) { // ① ぶつかった瞬間をその画面のまま止める（e：ぶつかった車、mode：flip=ウィリー転倒 / land=着地失敗 / over=上の障害物）
  if (state !== 'play') return;
  for (const q of tails.splice(0)) snd.stopVoice(q.v);
  gearBtn.classList.add('hide'); family?.clear(); if (settings.msg) family?.crash(dist); snd.bgmStop(.12); clearActionCut(); snd.sayStop(.05);
  resVoice = pickResultVoice(dist, best); if (resVoice.at === 'crash' && settings.voice) snd.say(resVoice.name); // best はまだ上書き前
  state = 'impact'; // ぶつかった瞬間に家族から1通 stateT = 0; crashE = e || null; shake = 1.3; flash = .9; redA = .8; slowT = 0; ts = 1;
  const side = (e && Math.sign(P.x - e.x)) || (Math.random() < .5 ? -1 : 1);
  crashInfo = { side, mode, rv: new THREE.Vector3(side * rnd(1, 2), rnd(10, 11.5), rnd(12, 14)), rs: new THREE.Vector3(rnd(-7, 7), rnd(-4, 4), rnd(-8, 8)), bv: new THREE.Vector3(side * rnd(1.5, 2.5), rnd(4, 4.6), rnd(5.5, 6.5)), bs: new THREE.Vector3(rnd(-6, 6), rnd(-4, 4), rnd(-6, 6)) };
  if (mode === 'flip') { crashInfo.rv.set(side * .6, 6.5, 9); crashInfo.rs.set(9, rnd(-2, 2), rnd(-2, 2)); crashInfo.bv.set(side * .8, 3.5, 7); crashInfo.bs.set(8, 0, rnd(-3, 3)) }
  if (mode === 'over') { crashInfo.rv.set(side * .8, -1, 14); crashInfo.rs.set(12, 0, rnd(-3, 3)) }
  for (const k of ['rv', 'rs', 'bv', 'bs']) crashInfo[k + '0'] = crashInfo[k].clone();
  emitSparks(new THREE.Vector3(P.x, P.y + .8, -.6), 60, 4, new THREE.Vector3(0, 2, 6)); updSparks(.03);
  snd.play('crash_impact', { noSlow: true }); snd.play('crash_metal', { noSlow: true }); snd.play('glass', { noSlow: true });
}
function takeoff(e) { // ウィリーで低い車に当たると屋根を駆け上がってジャンプ
  e.under = true; P.air = true; P.airT = 0; P.trick = null; P.trT = 0; P.flipHold = P.pull > .45; P.ixPrev = 0; P.y = e.h; P.vy = VY0 * clamp(1 + .6 * Math.pow(Math.max(0, P.speed * 3.6 - 168) / 32, 1.3), .8, 1.6); /* 170km/hくらいまではほぼ一定で標識に当たる高さ。175km/hを超えるとぐっと高く飛ぶ */P.armed = false; P.act = null; P.actT = 0; P.th = 0; P.psi = 0; P.phi *= .3; P.vx = 0; // 速いほど高く遠くへ（200km/hで飛距離 約2倍）
  shake = Math.max(shake, .35); flash = .12; snd.play('roof_hit'); family?.event('jump'); bigJumpCut(); bikeFlareT = Math.max(bikeFlareT, .7); // ボンネットに乗り上げる低い「ゴン」
}
function roofBounce(e, h) { // 車の屋根に着地：ワンバウンドしてそのまま走り続ける
  family?.event('roof');
  e.under = true; P.y = h; P.vy = 6.2; P.airT = Math.min(P.airT, .5); shake = Math.max(shake, .3); bikeFlareT = Math.max(bikeFlareT, .5);
  snd.play('land_heavy', { vol: .9 }); emitSparks(new THREE.Vector3(P.x, h, .3), 14, 1.6, new THREE.Vector3(0, 1.5, 3));
}
function land() {
  P.y = 0; P.vy = 0; P.air = false; P.vx *= .5;
  P.wT = 0; P.wLock = false; if (P.pull > .45) P.th = .6; // 後ろに倒したままなら、着地した瞬間に前輪が上がっていてすぐ次のジャンプができる
  snd.play('land_heavy'); // 重めの「ダダン」
  P.act = null; P.ax = P.az = P.tuck = 0; P.ay = P.rLift = P.rPitch = 0; P.rCounter = false; P.trick = null; shake = Math.max(shake, .3); emitSparks(new THREE.Vector3(P.x, .1, .5), 12, 1.5, new THREE.Vector3(0, 1, 4));
}
function startReplay(cut = 2) { // ② 2カメ（斜め上）→ ③ 3カメ（真横）で、ぶつかる直前からスロー再生
  state = 'replay'; stateT = 0; rp = { cut, t: hist.length ? Math.max(cut === 2 ? -.32 : -.14, hist[0].t - t) : 0, launched: false };
  $('lb').className = 'ui on'; showHud(false); flash = .55;
  P.ay = P.rLift = P.rPitch = 0; P.rCounter = false;
  if (rider.parent !== lean) lean.add(rider); rider.position.set(0, 0, 0); rider.rotation.set(0, 0, 0); restPose();
  spk.forEach(s => s.life = 0); updSparks(0);
}
// 結果の静止画に入れる、吹き飛んだおじいちゃんの漫画カットインと「CRASH!」の文字（2026-11-25）
// 3Dの画面の中（カメラの前）に板として置くので、レトロ調・色づけ・光のにじみなどのエフェクトが上からかかる。シェア画像にもそのまま写る
// 動き：大きい状態から高速で回りながら飛んできて、バン！と打ち付けられる → その瞬間に画面がガクッと揺れ、色味がエモーショナルに切り替わり、CRASH!も同時にバン！と出る
const CUTIN = ['01-upside-down', '02-side-roll', '03-diagonal-flight', '04-close-up'].map(n => { const tx = new THREE.TextureLoader().load(`./assets/cutin/${n}.webp`); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx });
const boardMat = () => new THREE.MeshBasicMaterial({ color: 0xa8a8a8, transparent: true, depthTest: false, depthWrite: false, fog: false }); // 明るさを少し落として、光のにじみで白く飛ばないように
const cutin = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), boardMat()); cutin.renderOrder = 999; cutin.frustumCulled = false; cutin.visible = false; camera.add(cutin);
const crashCv = document.createElement('canvas'); crashCv.width = 1024; crashCv.height = 300;
const crashTx = new THREE.CanvasTexture(crashCv); crashTx.colorSpace = THREE.SRGBColorSpace;
const crashTxt = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), boardMat()); crashTxt.material.map = crashTx; crashTxt.material.color.setHex(0xd0d0d0); crashTxt.renderOrder = 1000; crashTxt.frustumCulled = false; crashTxt.visible = false; camera.add(crashTxt);
function drawCrashText() { // 赤い文字＋白いフチ＋外側に細い黒線
  const g = crashCv.getContext('2d'), W = crashCv.width, H = crashCv.height; g.clearRect(0, 0, W, H);
  g.font = 'italic 800 210px Saira, "Gyakusou JP", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const x = W / 2, y = H / 2 + 8;
  g.strokeStyle = '#000'; g.lineWidth = 44; g.strokeText('CRASH!', x, y);
  g.strokeStyle = '#fff'; g.lineWidth = 32; g.strokeText('CRASH!', x, y);
  g.fillStyle = '#ff3b2f'; g.fillText('CRASH!', x, y); crashTx.needsUpdate = true;
}
(document.fonts ? document.fonts.load('italic 800 100px Saira').catch(() => { }) : Promise.resolve()).then(drawCrashText);
const res = { t: 0, hit: false, side: 1, img: 0, still: null, jolt: 0, share: false };
const HIT_AT = .62; // 結果が出てから、カットインが打ち付けられるまでの秒数（ここまで回りながら飛んでくる）
function pickCutin() { // ぶつかり方で絵を選ぶ：標識・歩道橋＝逆さま、トラック＝横回転、パトカー＝アップ、乗用車など＝斜めに吹っ飛ぶ（ときどきアップ）
  if (crashInfo && crashInfo.mode === 'over') return 0;
  const k = crashE && crashE.kind;
  if (k === 'truck') return 1; if (k === 'police') return 3;
  return Math.random() < .75 ? 2 : 3;
}
function camHalf() { const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); return [hh * camera.aspect, hh] }
function placeBoard(m, cx, cy, h, aspect, sc, rot, op) { // cx,cy：画面上の位置（0〜1、左上が0）、h：画面の高さに対する大きさ
  const [hw, hh] = camHalf(), H = h * 2 * hh * sc;
  m.position.set((cx * 2 - 1) * hw, (1 - cy * 2) * hh, -1); m.scale.set(H * aspect, H, 1); m.rotation.set(0, 0, rot); m.material.opacity = op;
}
function startResultFx() { // finish() から呼ぶ
  res.t = 0; res.hit = false; res.jolt = 0; res.img = pickCutin();
  res.still = { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov };
  const rp2 = tmp.copy(rider.position).add(tmp2.set(0, 1, 0)).project(camera); res.side = rp2.x > 0 ? -1 : 1; // 吹き飛んだおじいちゃんと反対側の上に出す
  cutin.material.map = CUTIN[res.img]; cutin.material.needsUpdate = true; cutin.visible = true; cutin.material.opacity = 0;
  crashTxt.visible = true; crashTxt.material.opacity = 0;
}
function cutinLayout(share) { // 置き場所：画面（ふだん）／シェア画像（1080×1350に切り抜いた時）
  const [hw, hh] = camHalf();
  if (!share) {
    const h = wide() ? .5 : Math.min(.27, .62 * camera.aspect), wFrac = h * hh / hw; // 絵の幅（画面の幅に対する割合）。横長の画面は左右が空くので大きく
    const cx = .5 + res.side * (.5 - wFrac / 2 - (wide() ? .06 : .035)), cy = wide() ? .48 : .1 + h / 2 + .01;
    const r = $('result').querySelector('h2').getBoundingClientRect(), W = innerWidth, Hh = innerHeight; // CRASH! は結果画面の見出しの場所に
    return { cx, cy, h, tx: (r.left + r.width / 2) / W, ty: (r.top + r.height / 2) / Hh, th: r.height / Hh * 1.55 };
  }
  const cw = canvas.width, ch = canvas.height, W = 1080, H = 1350, s = Math.max(W / cw, H / ch);
  const top = Math.max(0, (ch * s - H) / 2) / (ch * s), spanY = Math.min(1, H / (ch * s)), spanX = Math.min(1, W / (cw * s));
  const h = spanY * .3, wFrac = h * hh / hw;
  return { cx: .5 + res.side * (spanX / 2 - wFrac / 2 - spanX * .045), cy: top + spanY * .335, h, tx: .5, ty: top + spanY * .615, th: spanY * .165 };
}
function cutinStep(dt, share) {
  res.t += dt; const L = cutinLayout(share), t = res.t - .05;
  let sc = 1, rot = -.05 * res.side, op = 1, tsc = 1, top = 1;
  if (!share && t < HIT_AT) { // 飛んでくる途中：大きい → 小さく、高速回転、どんどん速く
    const k = clamp(t / HIT_AT, 0, 1), e = k * k;
    sc = 3.4 - 2.4 * e; rot = -.05 * res.side + (1 - e) * Math.PI * 4 * res.side; op = clamp(t / .1, 0, 1); top = 0;
  } else if (!share) {
    const a = t - HIT_AT; sc = 1 + Math.exp(-a * 16) * Math.sin(a * 55) * .05; tsc = 1 + Math.exp(-a * 14) * .5; // 打ち付けた反動で少し弾む
  }
  if (!share && resVoice && resVoice.at === 'result' && !resVoice.done && t >= HIT_AT + .3) { resVoice.done = true; if (settings.voice) snd.say(resVoice.name) } // 結果の一言は、カットインが打ち付けられた直後
  if (!res.hit && !share && t >= HIT_AT) { // バン！
    res.hit = true; res.jolt = 1; shake = Math.max(shake, 1); flash = .45;
    snd.play('crash_impact', { noSlow: true, vol: .9 }); snd.play('land_heavy', { noSlow: true, vol: .8 });
  }
  placeBoard(cutin, L.cx, L.cy, L.h, 1, sc, rot, op);
  placeBoard(crashTxt, L.tx, L.ty, L.th, crashCv.width / crashCv.height, tsc, -.09, share || res.hit ? top : 0);
  // 打ち付けた瞬間、画面ごとガクッと揺れて少し寄る
  const st = res.still; if (!st) return;
  res.jolt *= Math.exp(-dt * 7); const j = share ? 0 : res.jolt, c = clock;
  camera.position.copy(st.p); camera.quaternion.copy(st.q);
  camera.translateX(Math.sin(c * 61) * .09 * j); camera.translateY(Math.sin(c * 47 + 1) * .07 * j - .05 * j);
  camera.rotateZ(Math.sin(c * 37) * .035 * j - .025 * j * res.side); camera.fov = st.fov * (1 - .08 * j); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
function resultEmo() { return res.hit ? .6 + .35 * res.jolt : 0 } // 打ち付けるまでは元の色、打ち付けた瞬間にエモーショナルな色へ（最初は強め）
// 走行中のカットイン（ジャンプ＝橙、ギリギリ回避＝青）とおじいちゃんの声（2026-11-25）
// 3Dの画面の中（カメラの前）に板として置くので、結果画面と同じくエフェクトが上からかかる
// 画面右側、メッセージ通知の下あたりに、右からシュッと入って一瞬止まり、右へ抜ける（約0.76秒）。同時に出すのは1枚だけ
const ACT_TX = { jump: './assets/cutin/action-jump.webp', dodge: './assets/cutin/action-dodge.webp' };
for (const k in ACT_TX) { const tx = new THREE.TextureLoader().load(ACT_TX[k]); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; ACT_TX[k] = tx }
const actBoard = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), boardMat()); actBoard.material.color.setHex(0xc8c8c8); actBoard.renderOrder = 998; actBoard.frustumCulled = false; actBoard.visible = false; camera.add(actBoard);
const ACT_LEN = 2, ACT_ASPECT = 680 / 450; // 出ている時間（秒）：入る0.12秒 → 止まる → 抜ける0.18秒
let actT = -9, lastDodgeAt = -9, lastJumpVoice = '';
function actionCut(kind, voiceName) { // kind：'jump' | 'dodge'
  if (clock - actT < .6) return; actT = clock; // 出た直後（0.6秒以内）は連打しない。それ以降なら新しい絵に入れかえる
  actBoard.material.map = ACT_TX[kind]; actBoard.material.needsUpdate = true; actBoard.visible = true; actStep();
  if (voiceName && settings.voice) snd.say(voiceName);
}
function actStep() { // 毎フレーム（実時間で進む。スロー中も同じ速さ）
  if (!actBoard.visible) return; const p = (clock - actT) / ACT_LEN; if (p >= 1) { actBoard.visible = false; return }
  const [hw, hh] = camHalf(), h = wide() ? .36 : Math.min(.235, .8 * camera.aspect / ACT_ASPECT), wFrac = h * ACT_ASPECT * hh / hw; // 絵の高さ（画面の高さの割合）と幅（画面の幅の割合）
  const e = (a, b, k) => a + (b - a) * k, sm = k => k * k * (3 - 2 * k);
  const u = clock - actT, tIn = .12, tOut = ACT_LEN - .18;
  const off = u < tIn ? e(1.1, .14, sm(u / tIn)) : u < tIn + .06 ? e(.14, .18, (u - tIn) / .06) : u < tOut ? e(.18, .2, (u - tIn - .06) / (tOut - tIn - .06)) : e(.2, 1.15, Math.pow((u - tOut) / .18, 2)); // 絵の幅に対するずれ（止まっている時も右端が2割ほど見切れる）
  placeBoard(actBoard, 1 - wFrac / 2 + off * wFrac, wide() ? .5 : .32, h, ACT_ASPECT, 1, 0, 1);
}
function clearActionCut() { actBoard.visible = false; actT = -9 }
const BIG_JUMP_KMH = 172; // これ以上の速さで跳んだ大ジャンプだけ、カットインと声を出す（175km/hあたりから高く飛ぶ）
const ANY_VOICES = ['act_01_dodge_amainou', 'act_02_dodge_mietoru', 'act_03_dodge_hyoitto', 'act_04_dodge_nenki']; // ジャンプにも回避にも使えるセリフ
const JUMP_VOICES = ['act_01_jump_yokkora', 'act_01_jump_kaze', 'act_02_jump_tsukamaran', ...ANY_VOICES];
const DODGE_VOICES = ['act_02_near_miss_kasuri', 'act_01_dodge_amainou', 'act_02_dodge_mietoru', 'act_03_dodge_hyoitto'];
const RARE_VOICES = ['act_03_rare_joko', 'act_04_dodge_nenki']; // 続けて回避した時のレア
let lastActVoice = '';
const pickVoice = list => { const c = list.filter(v => v !== lastActVoice), v = c[Math.floor(Math.random() * c.length)]; lastActVoice = v; return v }; // 直前と同じセリフは避ける
function bigJumpCut() {
  if (P.speed * 3.6 < BIG_JUMP_KMH) return;
  actionCut('jump', pickVoice(JUMP_VOICES));
}
function dodgeCut() { // ギリギリ回避が成立した瞬間（スローと同時）。3秒以内に続けて回避したら、レアなセリフに入れ替える
  const combo = clock - lastDodgeAt < 3; lastDodgeAt = clock;
  actionCut('dodge', pickVoice(combo ? RARE_VOICES : DODGE_VOICES));
}
// 結果の声：1プレイにつき1本。判定は保存する前の自己ベストで行う（更新 → 惜しい → 大幅未達 → 通常の順）
let resVoice = null;
function pickResultVoice(d, oldBest) {
  const one = a => a[Math.floor(Math.random() * a.length)];
  if (d > oldBest) return { name: one(['res_04_record_recorded', 'res_05_record_no_regrets']), at: 'result' }; // 自己ベスト更新（初回も含む）
  if (d >= oldBest * .9) return { name: one(['res_06_close_new_record', 'res_07_close_oshikatta', 'res_08_close_next']), at: 'result' }; // 惜しい（ベストの9割以上）
  if (d < oldBest * .5) return { name: 'res_09_short_warmup', at: 'result' }; // 大幅に未達（ベストの半分未満）
  const n = one(['res_01_fail_dowaa', 'res_02_fail_yotsu', 'res_03_fail_no_count']); return { name: n, at: n === 'res_01_fail_dowaa' ? 'crash' : 'result' };
}
const GAME_URL = /claude/.test(location.hostname) ? 'https://claude.ai/artifact/88XZfVLyDkoKP5Ys93e2cv' : 'https://gyakusou-highway.netlify.app/', TAG = '逆走ハイウェイ'; // シェアするリンク（Claudeの中で開いた時だけClaudeのページ）
let lastResult = null;
const logoImg = new Image(); logoImg.src = './assets/logo.webp'; // シェア画像の上部に載せるタイトルロゴ
function shareCard() { // 吹き飛んだ瞬間の画面に記録を重ねた画像（1080×1350）
  const W = 1080, H = 1350; if (cutin.visible) cutinStep(0, true); composer.render(0); if (cutin.visible) cutinStep(0); const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d');
  const s = Math.max(W / canvas.width, H / canvas.height), sw = canvas.width * s, sh = canvas.height * s; q.imageSmoothingEnabled = false; q.drawImage(canvas, (W - sw) / 2, (H - sh) / 2, sw, sh);
  const gr = q.createLinearGradient(0, H * .45, 0, H); gr.addColorStop(0, 'rgba(3,5,11,0)'); gr.addColorStop(1, 'rgba(3,5,11,.92)'); q.fillStyle = gr; q.fillRect(0, 0, W, H);
  q.textAlign = 'center'; if (logoImg.complete && logoImg.naturalWidth) { const lw = 820, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth; q.drawImage(logoImg, (W - lw) / 2, 40, lw, lh) } else { q.fillStyle = '#ffb347'; q.font = '700 64px "Gyakusou JP", sans-serif'; q.fillText('逆走ハイウェイ', W / 2, 120) }
  // CRASH! は3Dの画面の中に入れてあるので、ここでは描かない
  q.fillStyle = '#fff'; q.font = '700 38px "Gyakusou JP", sans-serif'; q.fillText('逆走した距離', W / 2, H - 350);
  q.font = 'italic 800 170px Saira, sans-serif'; q.fillText(lastResult.km, W / 2, H - 200);
  if (lastResult.nb) { q.fillStyle = '#ffe14f'; q.font = '700 44px "Gyakusou JP", sans-serif'; q.fillText('ベスト更新！', W / 2, H - 120) }
  q.fillStyle = 'rgba(255,255,255,.75)'; q.font = '700 34px "Gyakusou JP", sans-serif'; q.fillText('#' + TAG, W / 2, H - 50);
  return new Promise(res => c.toBlob(b => res(b), 'image/png'));
}
function shareText() { return `おじいちゃんは夜の高速を ${lastResult.km} 逆走した！${lastResult.nb ? '（ベスト更新）' : ''}\n#${TAG}\n` }
function xIntent() { return 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(shareText()) + '&url=' + encodeURIComponent(GAME_URL) }
function lineURL() { return 'https://social-plugins.line.me/lineit/share?url=' + encodeURIComponent(GAME_URL) + '&text=' + encodeURIComponent(shareText()) }
async function prepareShare() { try { await Promise.all(['italic 800 100px Saira', '700 40px "Gyakusou JP"'].map(f => document.fonts.load(f, '0123456789CRASH!逆走距離'))) } catch (e) { } // 結果画面が出たら、シェア用の画像を先に作っておく（押した瞬間にすぐ共有メニューを開けるように）
  const r = lastResult; const blob = await shareCard(); if (lastResult !== r || !blob) return;
  r.file = new File([blob], 'gyakusou-highway.png', { type: 'image/png' }); if (r.url) URL.revokeObjectURL(r.url); r.url = URL.createObjectURL(blob);
}
let dlNS; const getDL = () => dlNS !== undefined ? Promise.resolve(dlNS) : (window.claude && window.claude.use ? window.claude.use('downloads').then(d => (dlNS = d)).catch(() => (dlNS = null)) : Promise.resolve(dlNS = null));
async function saveImage(msg) { // Claudeの画面の中では、保存の確認（iPhoneアプリでは共有メニュー）を出す
  const r = lastResult; const d = await getDL();
  if (d) { try { await d.save({ filename: 'gyakusou-highway.png', data: await r.file.arrayBuffer() }); return true } catch (e) { if (e && e.code === 'declined') return true } }
  const a = document.createElement('a'); a.href = r.url; a.download = 'gyakusou-highway.png'; document.body.appendChild(a); a.click(); a.remove(); msg.textContent = '画像を保存しました。X・LINE・Instagramの投稿に添付してください'; return true;
}
function doShare() { // 画像つきで、スマホの共有メニュー（X・LINE・Instagram など）を開く
  if (!lastResult) return; const msg = $('shareMsg'), r = lastResult; msg.textContent = '';
  if (!r.file) { msg.textContent = '画像を準備中です。もう一度押してください'; prepareShare(); return }
  const data = { files: [r.file], text: shareText() + GAME_URL };
  if (navigator.canShare && navigator.canShare(data)) { navigator.share(data).catch(e => { if (!e || e.name !== 'AbortError') msg.textContent = '共有できませんでした。下の「画像を保存」から投稿してください' }); return }
  saveImage(msg); // 共有メニューが使えない画面では、画像を保存してもらう
}
for (const id of ['shareBtn', 'shareSave', 'shareX', 'shareLine']) $(id).addEventListener('pointerdown', e => e.stopPropagation()); // 押してもリスタートしない
$('shareBtn').addEventListener('click', e => { e.stopPropagation(); doShare() });
for (const id of ['shareX', 'shareLine']) $(id).addEventListener('click', e => e.stopPropagation());
$('shareSave').addEventListener('click', e => { e.stopPropagation(); if (!(lastResult && lastResult.file)) { $('shareMsg').textContent = '画像を準備中です。もう一度押してください'; prepareShare(); return } saveImage($('shareMsg')) });
// ---------- 自己ランキング（この端末の上位10件）と遊び方 ----------
const RANK_KEY = 'gyakusou3d_rank';
const RANK_SEED = best; // ランキング導入前のベスト記録を引き継ぐ
function loadRank() { let r = []; try { r = JSON.parse(localStorage.getItem(RANK_KEY) || '[]') } catch (e) { } if (!r.length && RANK_SEED > 0) r = [{ d: RANK_SEED, at: 0 }]; return r }
function addRank(d) { const r = loadRank(), me = { d, at: Date.now() }; r.push(me); r.sort((a, b) => b.d - a.d); const top = r.slice(0, 10); try { localStorage.setItem(RANK_KEY, JSON.stringify(top)) } catch (e) { } const i = top.indexOf(me); return i }
function showPanel(which, toStart) {
  if (which === 'howto') markHowto();
  $('pmenu').style.display = 'none'; $('psettings').style.display = 'none';
  $('howto').style.display = which === 'howto' ? '' : 'none'; $('rank').style.display = which === 'rank' ? '' : 'none'; $('notice').style.display = which === 'notice' ? '' : 'none';
  $('panelClose').textContent = toStart ? (which === 'howto' ? 'はじめる' : '次のゲームへ') : '閉じる';
  if (which === 'rank') { const r = loadRank(); const ol = $('rankList'); ol.innerHTML = '';
    if (!r.length) ol.innerHTML = '<li style="opacity:.6">まだ記録がありません</li>';
    r.forEach((x, i) => { const li = document.createElement('li'); if (x.at && x.at === (lastResult && lastResult.at)) li.className = 'me'; const dt = x.at ? new Date(x.at) : null;
      if (i < 3) li.classList.add('top' + (i + 1)); li.innerHTML = `<span class="rk">${i + 1}<i>位</i></span><b>${(x.d / 1000).toFixed(2)}<i>km</i></b><small>${dt ? `${dt.getMonth() + 1}月${dt.getDate()}日` : ''}</small>`; ol.appendChild(li) }) } // 順位はバッジ、距離は単位つき、日付だけ
  $('panel').classList.remove('off');
}
document.querySelectorAll('[data-panel]').forEach(b => { b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); snd.unlock(); snd.play('ui_tap', { noSlow: true }); showPanel(b.dataset.panel) }) });
$('panel').addEventListener('pointerdown', e => e.stopPropagation());
$('panel').addEventListener('click', e => { if (inMenu) { if (e.target.id === 'panel') { if ($('pmenu').style.display === 'none') showMenuSection('pmenu'); else closeMenu() } return } if (e.target.id === 'panel' || e.target.id === 'panelClose') { $('panel').classList.add('off'); if (afterNotice) { afterNotice = false; startCountdown() } } });
function setEmo(k) { // 結果の静止画の色づけ（0：通常 → 1：鮮やか）
  lens.uniforms.uEmo.value = k; sky.material.uniforms.uEmo.value = k; bloom.strength = .6 + k * .45; if (starMat) { starMat.size = 1.6 + k * 1.2; starMat.opacity = .8 + k * .2; starMat.color.setRGB(.67 + k * .25, .7 + k * .1, 1) }
  moonSpr.scale.setScalar(60 + k * 30);
}
function finish() { // ③ 吹き飛んだ瞬間の静止画を背景に結果
  state = 'result'; stateT = 0; flash = 0; redA = 0; shake = 0; lens.uniforms.uFlash.value = 0; lens.uniforms.uRed.value = 0; lens.uniforms.uSlow.value = 0; emo = 0;
  const nb = dist > best; if (nb) { best = dist; try { localStorage.setItem('gyakusou3d_dist', best) } catch (e) { } }
  snd.play('result', { noSlow: true }); if (nb) setTimeout(() => snd.play('new_best', { noSlow: true }), 900);
  const rk = addRank(dist); lastResult = { km: fmt(dist), nb, rk, at: rk >= 0 ? loadRank()[rk].at : 0 }; $('shareX').href = xIntent(); $('shareLine').href = lineURL(); $('shareMsg').textContent = ''; setTimeout(prepareShare, 1300);
  $('rs').textContent = fmt(dist); $('nb').textContent = (nb ? 'ベスト更新！' : 'BEST ' + fmt(best)) + (rk > 0 ? `　自己ランキング ${rk + 1}位` : '');
  $('lb').className = 'ui on still'; $('result').classList.remove('off');
  family?.clear(); startResultFx();
}
function updSparks(dt) {
  const sm = new THREE.Object3D();
  spk.forEach((s, i) => { if (s.life > 0) { s.life -= dt; s.v.y -= 14 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < .02) { s.p.y = .02; s.v.y *= -.3; s.v.x *= .7 } sm.position.copy(s.p); sm.lookAt(tmp.copy(s.p).add(s.v)); sm.scale.setScalar(Math.max(0, s.life) * .8) } else sm.scale.setScalar(0); sm.updateMatrix(); sparks.setMatrixAt(i, sm.matrix) });
  sparks.instanceMatrix.needsUpdate = true;
}
const wrapZ = (v, span) => { let f = (30 - v) % span; if (f < 0) f += span; return 30 - f };
function setScenery() { // 走った量から景色の位置を決める（リプレイでも同じ景色を再現）
  roadC.offset.y = travel / TILE; roadR.offset.y = roadC.offset.y; concreteTex.offset.x = -travel / 6;
  for (const r of repeaters) { const off = travel % r.spacing; for (let i = 0; i < r.count; i++) { const z = 30 - i * r.spacing + off; r.place(r.dummy, z, i); r.dummy.updateMatrix(); r.mesh.setMatrixAt(i, r.dummy.matrix) } r.mesh.instanceMatrix.needsUpdate = true }
  for (const l of lamps) l.g.position.z = wrapZ(l.base + travel, 480); updateLamps();
  for (const g of plainGantries) { g.g.position.z = wrapZ(g.base + travel, 1040); const idx = Math.floor((30 - g.base - travel) / 1040); if (g.val !== idx) { g.val = idx; setGuide(g, ROAD_SIGNS[((idx * 7 + g.base) % ROAD_SIGNS.length + ROAD_SIGNS.length) % ROAD_SIGNS.length]) } }
  const nk = Math.max(0, Math.floor((dist - 30) / 1000) + 1);
  if (kmSign.val !== nk) { kmSign.val = nk; setGuide(kmSign, { bg: SIGN_GREEN, route: 'E∞', main: '逆走記録', roman: 'Wrong-way Record', value: String(nk) }) }
  kmSign.g.position.z = -(nk * 1000 - dist); kmSign.g.visible = kmSign.g.position.z > -460 && nk * 1000 - START_DIST > 50; // スタート地点の真上には出さない
  const bz = -(best - dist); bestSign.g.position.z = bz; bestSign.g.visible = best > 0 && bz > -460 && bz < 40 && Math.abs(best - nk * 1000) > 60;
  const kb = Math.floor((dist - 30) / 100) + 1;
  kps.forEach((k, i) => { const n = kb + i; if (k.val !== n) { k.val = n; drawKp(k, Math.max(0, n)) } k.g.position.z = -(n * 100 - dist); k.g.visible = n > 0 });
  const bzz = -(bridgeAt - dist); bridge.g.position.z = bzz; bridge.g.visible = bridgeAt > 0 && bzz > -470 && bzz < 40;
  const wz = -(bridgeAt - 300 - dist); warnSign.g.position.z = wz; warnSign.g.visible = bridgeAt > 0 && wz > -470 && wz < 40;
  overheads.length = 0;
  for (const G of [kmSign, bestSign, ...plainGantries]) if (G.g.visible) overheads.push({ id: G, z: G.g.position.z, d: .8, hb: 4.4, top: 7.6 });
  if (bridge.g.visible) overheads.push({ id: bridge, z: bzz, d: 3.0, hb: 4.75, top: 7.4 });
}
function applyHead() { if (!rig) return; rig.head.quaternion.copy(rig.headRest).multiply(_q.setFromEuler(rig.headCtl.rotation)) }
function waveScarf(tt, amp) { if (!rig) return; rig.scarf.forEach(([b, q, i, side]) => { b.quaternion.copy(q).multiply(_q.setFromEuler(_e.set(Math.sin(tt * (7 + P.speed * .12) - i * 1.1 + side) * amp * (.12 + i * .05), 0, Math.sin(tt * 5 - i * .9 + side * 2) * amp * .1))) }) }
function poseBike(dt) {
  bike.rotation.set(P.ax, -P.psi * .9 + (P.ay || 0), P.az);
  const ctr = tmp2.set(0, .85, 0), rc = ctr.clone().applyEuler(bike.rotation); // 回転の中心を車体の真ん中に
  bike.position.set(P.x + ctr.x - rc.x, P.y + ctr.y - rc.y, ctr.z - rc.z);
  pitch.rotation.x = P.th;
  lean.rotation.z = P.lean + Math.sin(clock * 9) * .004 * (P.speed > 1 && !P.air ? 1 : 0);
  rider.rotation.set(-P.th * .45 + P.tuck * .5 + (P.rPitch || 0), P.rCounter ? -P.ay : 0, P.lean * .3); rider.position.set(0, P.rLift || 0, 0); rider.scale.y = 1 - P.tuck * .2; restPose();
  front.rotation.y = -P.steer * .18 * (1 - Math.abs(P.phi));
  head.rotation.z = -P.lean * .55; head.rotation.y = state === 'title' ? Math.sin(clock * .7) * .15 : -P.steer * .12; head.rotation.x = P.th * .3;
  if (rig) { rig.headCtl.rotation.set(head.rotation.x, head.rotation.y, head.rotation.z * .6); applyHead(); waveScarf(clock, .6 + Math.min(1, P.speed / 40)) }
  for (const w of wheels) w.rotation.x -= Math.max(P.speed, 3) * dt / .3;
  bikeFlareT = Math.max(0, bikeFlareT - dt * 1.4);
  { const k = bikeFlareT * bikeFlareT, tw = P.trick && P.trick !== 'done' ? .6 + .4 * Math.abs(Math.sin(P.trT * 14)) : 1; // 技の回転に合わせてきらめく
    bikeFlares.forEach((f, i) => { f.material.opacity = k * tw * (i ? 1 : .85); f.scale.set(1.2 + 6 * k, .22 + .25 * k, 1); f.visible = k > .01 }) }
  bikeShadow.position.set(P.x, .015, .1); const sh = 1 / (1 + P.y * .35); bikeShadow.scale.set(sh, sh, 1); bikeShadow.material.opacity = .45 * sh;
  const sa = scarfGeo.attributes.position.array, flap = .02 + P.speed * .0028;
  for (let i = 0; i < sa.length; i += 3) { const z = scarfBase[i + 2]; sa[i + 1] = scarfBase[i + 1] + Math.sin(z * 9 - clock * (6 + P.speed * .45)) * flap * z * 1.5 + z * .2; sa[i] = scarfBase[i] + Math.sin(z * 6.5 - clock * 9) * flap * z * .8 - P.vx * .02 * z }
  scarfGeo.attributes.position.needsUpdate = true;
  for (const p of bridge.people) { p.position.x += p.userData.v * dt; if (Math.abs(p.position.x) > 10) p.userData.v *= -1; p.rotation.y = p.userData.v > 0 ? -Math.PI / 2 : Math.PI / 2 }
}
function enemyLook(e, lightK) { // ライト・ハザード・赤色灯の見た目
  if (e.detail) { const near = e.g.position.z > -140; e.detail.visible = near; if (e.shadowM) e.shadowM.visible = near } // 140mより遠い車は車体を描かない（夜なのでライトしか見えない）
  if (e.L) { const d = Math.max(1, -e.z); const k = (e.static ? .25 : e.kind === 'police' ? .18 : 1) * Math.exp(-d * .004) * (e.flashT > 0 ? 2 : 1) * lightK * .8; for (const s of e.L.sprites) { s.material.opacity = k; const sc = 1.1 + d * .011; s.scale.set(sc, sc, 1) } e.L.streak.material.opacity = .3 * k; e.L.streak.scale.x = 6 + d * .045; e.L.pool.material.opacity = Math.exp(-d * .006) * lightK * .8 }
  if (e.kind === 'works' && e.cones) for (const c of e.cones) if (c.hit && c.g.position.y > -1) { const d = curDt; c.v.y -= 14 * d; c.g.position.addScaledVector(c.v, d); c.g.rotation.x += c.spin.x * d; c.g.rotation.y += c.spin.y * d; c.g.rotation.z += c.spin.z * d; if (c.g.position.y < 0) { c.g.position.y = 0; c.v.y *= -.35; c.v.x *= .6; c.v.z *= .6; c.spin.multiplyScalar(.6) } }
  if (e.kind === 'works') { e.arrows.forEach((a, j) => a.visible = ((clock * 6 | 0) % 4) > j - 1); e.glow.material.opacity = ((clock * 3 | 0) % 2 ? 1 : .05) * lightK }
  if (e.kind === 'wreck') { const on = (clock * 3.2 | 0) % 2; e.hz.forEach(s => s.material.opacity = on ? lightK : .04); e.flares.forEach((s, j) => s.material.opacity = (.65 + .35 * Math.sin(clock * 31 + j * 2.1)) * (s.isSprite ? lightK : 1)) }
  if (e.kind === 'police') { e.L.pool.material.opacity *= .3; const ph = (clock * 7 | 0) % 2; e.strobe.forEach((q, j) => { const on = (j === ph); q.m.visible = on; q.s.material.opacity = on ? Math.max(lightK, .7) : 0; if (e.streaks) e.streaks[j].material.opacity = on ? Math.max(lightK, .6) * Math.min(1, 60 / Math.max(10, -e.z)) : 0 }); e.redGlow.material.opacity = (.55 + .45 * ph) * lightK }
}

// ---------- update ----------
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
let clock = 0, travel = 0, curDt = 0;
function update(rdt) {
  clock += rdt; stateT += rdt;
  shake *= Math.exp(-rdt * 4); flash *= Math.exp(-rdt * 5); redA *= Math.exp(-rdt * 1.4); fovKick *= Math.exp(-rdt * 3); camPush *= Math.exp(-rdt * 3);
  if (state === 'impact') { if (stateT > .55) startReplay(); return }
  if (state === 'replay') { updateReplay(rdt); return }
  if (state === 'result') { emo = window.__DEV && window.__noEmo ? 0 : resultEmo(); setEmo(emo); return } // カットインが打ち付けられた瞬間に色づけ（落ち着いて6割）
  if (slowT > 0) { slowT -= rdt; if (slowT <= 0 && state === 'play') snd.play('slowmo_out', { noSlow: true }) }
  ts = lerp(ts, slowT > 0 ? .22 : 1, 1 - Math.exp(-rdt * (slowT > 0 ? 18 : 3.2)));
  slowAmt = clamp((1 - ts) / .75, 0, 1);
  const dt = rdt * ts;
  const pdt = rdt * Math.max(ts, .6 + .3 * slowAmt); // スロー中も自分だけ速く動ける（ギリギリ回避のごほうび：スロー中はほぼ通常の9割の速さ。まわりは約2割）
  const lightK = 1 - slowAmt * .85;   // スロー中は対向車の光を抑える

  if (state === 'title') { // タイトル：150km/hで走りながら、となりの車線を対向車がすれ違っていく
    P.speed = 150 / 3.6; P.phi = Math.sin(clock * .55) * .05 + Math.sin(clock * 1.3) * .015; P.lean = -P.phi; P.steer = Math.sin(clock * .55 + .6) * .15;
    titleT -= dt; if (titleT <= 0) { titleT = rnd(.55, 1.3); const ls = [0, 1, 3].filter(l => laneFree(LANE[l], -390, -320, 2.4)); if (ls.length) { const l = ls[Math.random() * ls.length | 0]; spawn(Math.random() < .2 ? 'truck' : 'car', l, l === 1 ? -.4 : rnd(-.3, .3)) } }
  }
  if (state === 'play' || state === 'count') {
    const playing = state === 'play';
    if (playing) t += dt;
    const ix = playing ? clamp(P.input + keyR - keyL, -1, 1) : 0, iy = playing ? clamp(P.iy + keyD - keyU, -1, 1) : 0;
    const dzn = v => Math.abs(v) < .2 ? 0 : (v - Math.sign(v) * .2) / .8;
    const sx = dzn(ix), fwd = Math.max(0, dzn(-iy)), mag = Math.hypot(ix, iy), pull = iy > 0 && iy > mag * .5 ? Math.max(0, dzn(Math.min(1, mag))) : Math.max(0, dzn(iy)); P.pull = pull; // 斜め下（真下から60度以内）なら、倒した量そのままでウィリー → 曲がりながらでもできる
    P.fwd = fwd; // アクセルの「グッ」はエンジン音側で表現（単発の空ぶかしは外した）
    // 速度：100km/h固定。スティックを前に倒すと最大150km/h
    if (P.boostT > 0) P.boostT -= dt;
    const vT = state === 'count' ? 150 / 3.6 : (150 + 50 * fwd) / 3.6 + (P.boostT > 0 ? 7 : 0);
    P.audioDrive = playing ? clamp((vT - P.speed) / (50 / 3.6), 0, 1) : 0; // 加速中の負荷（エンジン音用）
    P.speed = lerp(P.speed, vT, 1 - Math.exp(-dt * (playing ? (P.speed < vT ? 1.8 : .3) : 1.5)));
    if (!P.air) {
      // ウィリー：後ろに倒している間は前輪が上がる。上げすぎると勝手に起き上がって後ろへ転倒
      // ウィリー：しっかり後ろに倒した時だけ。続けられるのは約2秒まで（上限で前輪が下り、一度離すまで再ウィリー不可）
      const pullOn = playing && pull > .45 && !P.wLock; // 後ろに半分くらい倒せばウィリー（前は7割）
      if (pullOn) { if (!P.wheelOn && !P.air) { P.wheelOn = true; snd.play('bike_rev', { vol: .85 }) } P.th = Math.min(.72, P.th + 3.5 * pdt); P.wT += pdt } // 前輪が上がった瞬間に「ブォン！」 // 約0.1秒でジャンプできる角度に。ウィリーは倒している間ずっと続く
      else { if (P.th < .05) P.wheelOn = false; P.th = Math.max(0, P.th - 1.9 * pdt); P.wT = Math.max(0, P.wT - pdt * .8); if (P.wLock && pull < .2 && P.th === 0) P.wLock = false }
      // バイクらしいハンドル：車体を倒す→向きが変わる→横に動く。直進からは素直に倒れ、深く倒した状態からの切り返しは遅い
      const wf = 1 - Math.min(1, P.th / .9) * .8; // ウィリー中は曲がりにくい（時間制限なしの代わり）
      const phiT = clamp(sx * .62 * wf - P.psi * 3.2, -.7, .7);
      if (Math.abs(sx) < .1) P.psi *= Math.exp(-pdt * 1.6); // 手を離すと自然にまっすぐに戻る
      const rate = (Math.abs(P.phi) < .15 || Math.sign(phiT - P.phi) === Math.sign(P.phi) ? 4.4 : 2.1) * (1 + .4 * slowAmt); // スロー中は車体を倒す反応も1.4倍速く
      P.phi += clamp(phiT - P.phi, -rate * pdt, rate * pdt);
      const psiM = Math.asin(Math.min(.36, 10.5 / Math.max(10, P.speed))); P.psi = clamp(P.psi + 3.1 * 9.8 * Math.tan(P.phi) / Math.max(10, P.speed) * pdt, -psiM, psiM); // 横に動く速さは最大 約10.5m/秒（前は8.5）
      P.vx = P.speed * Math.sin(P.psi);
      P.x += P.vx * pdt;
      if (Math.abs(P.x) > XMAX) { P.x = Math.sign(P.x) * XMAX; if (Math.abs(P.vx) > 1) { emitSparks(new THREE.Vector3(P.x + Math.sign(P.x) * .3, .5, .2), 3, 1.5, new THREE.Vector3(0, 0, P.speed * .5)); shake = Math.max(shake, .12); scrapeT = .1 } P.psi *= -.2; P.vx = 0 }
    } else {
      // ジャンプ中：左右に少しだけ軌道を修正できる（最大 約3m/秒）
      const gm = fwd > 0 ? lerp(1.35, 3.6, fwd) : pull > .3 ? 1 : 1.35; // 前：早く着地／後ろ：いちばん遠くまで（従来と同じ）／何もしない：その中間
      P.yPrev = P.y; P.airT += dt; P.vy -= G_AIR * gm * dt; P.y += P.vy * dt;
      P.vx = lerp(P.vx, sx * 4.2, 1 - Math.exp(-pdt * 4)); P.x = clamp(P.x + P.vx * pdt, -XMAX, XMAX);
      P.phi = lerp(P.phi, sx * .18, 1 - Math.exp(-pdt * 4)); P.psi = 0;
      // 見た目だけの空中技：飛んですぐ（0.45秒以内）に左右フリック → 横に1回転／飛んだ瞬間から後ろに倒し続ける → 後方宙返り
      if (!P.trick && P.airT < .45 && Math.abs(ix) > .7 && Math.abs(P.ixPrev) <= .7) { // 左右フリック：バイクごと向きを回す（まれに派手な技）
        const r = Math.random(), dir = ix < 0 ? 1 : -1; P.trick = r < .15 ? 'super' : r < .32 ? 'whip' : 'spin'; P.trDir = dir; P.trT = 0; snd.play('trick'); bikeFlareT = 1 }
      if (P.flipHold && pull < .3) P.flipHold = false;
      if (!P.trick && P.flipHold && P.airT > .22) { P.trick = 'flip'; P.trT = 0; snd.play('trick'); bikeFlareT = 1 }
      P.ixPrev = ix;
      if (P.trick && P.trick !== 'done') { P.trT += dt; const dur = { flip: .95, spin: .8, whip: .75, super: 1.0 }[P.trick], k = ease(clamp(P.trT / dur, 0, 1)), hump = Math.sin(clamp(P.trT / dur, 0, 1) * Math.PI);
        P.ax = P.trick === 'flip' ? k * Math.PI * 2 : 0;
        P.ay = (P.trick === 'spin' || P.trick === 'whip') ? P.trDir * k * Math.PI * 2 : 0;   // バイクの向きごと1回転
        P.rLift = P.trick === 'whip' ? hump * .55 : P.trick === 'super' ? hump * .7 : 0;     // 人がバイクから浮く
        P.rCounter = P.trick === 'whip';                                                      // 人は正面を向いたまま、バイクだけ回す
        P.rPitch = P.trick === 'super' ? hump * 1.15 : 0;                                    // ハンドルを握ったまま体を後ろに伸ばす
        if (k >= 1) { P.ax = P.ay = P.rLift = P.rPitch = 0; P.rCounter = false; P.trick = 'done' } }
      if (P.y <= 0 && P.vy < 0) land();
    }
    scrapeT -= rdt; snd.setLoop('scrape', scrapeT > 0 ? .5 : 0);
    P.steer = sx; P.lean = -P.phi;
    if (playing) {
      dist += P.speed * dt;
      if (Math.abs(P.x - campX) < .7) campT += dt; else { campX = P.x; campT = 0 }
      spawnT -= dt; if (spawnT <= 0) { trySpawn(); spawnT = Math.max(.45, .85 - t * .007) * rnd(.75, 1.25) }
      if (t > 10) { obsT -= dt; if (obsT <= 0) { spawnObstacle(); obsT = rnd(9, 15) } }
      if (dist > 1000) { polT -= dt * (heli.lit ? 1 + .8 * heliK() : 1); if (polT <= 0) { spawnPolice(); polT = rnd(7, 11) - Math.min(2, (dist - 1000) / 1500) } } // パトカーは1kmから。間隔は最短でも5〜9秒
    }
  }
  const spd = P.speed; curDt = dt;
  let sirenD = 999;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (!ST(e)) vehicleAI(e, dt);
    const vrel = spd + e.speed;
    e.z += vrel * dt;
    const tgt = e.tx + (e.weave ? Math.sin(clock * .9 + e.ph) * e.weave : 0);
    if (!ST(e)) { e.x = lerp(e.x, tgt, 1 - Math.exp(-dt * (e.swerve ? 3.2 : e.kind === 'police' ? 2.2 : 1.4))); e.g.rotation.y = e.sliding ? e.rotY : (tgt - e.x) * .07 }
    else if (e.rotY) e.g.rotation.y = e.rotY;
    if (e.blink > 0) e.blink -= dt;
    if (e.flashT > 0) e.flashT -= dt;
    e.g.position.set(e.x, 0, e.z);
    enemyLook(e, lightK);
    if (e.kind === 'police') sirenD = Math.min(sirenD, Math.hypot(e.x - P.x, e.z));
    if (state === 'play' && !ST(e) && !e.honk && e.z > -85 && e.z < -30 && Math.abs(e.x - P.x) < 2) { // こちらに気づいた車（すれ違う直前で鳴り始め、抜けて小さくなる）：クラクション・急ブレーキ
      e.honk = true; const r = Math.random();
      if (r < .6) { e.flashT = .6; const hs = e.kind === 'truck' ? 'horn_truck' : ['horn', 'horn_long', 'horn_long', 'horn_double', 'horn_short', 'horn_angry'][Math.random() * 6 | 0]; fx(e, hs, 'horn') }
      if (e.kind !== 'police' && (r > .45 || Math.random() < .25)) { fx(e, 'brake', 'brake'); e.base *= .8 } }
    if (state === 'play') {
      const dx = Math.abs(e.x - P.x), hw = e.w / 2 + .3;
      if (!e.checked && vrel > 1) { const ttc = (-(e.z + e.len / 2) - .9) / vrel; if (ttc < .75) { e.checked = true; e.threat = dx < hw + .05 } } // ぶつかる0.75秒前にぶつかるコースだったか
      if (e.cones && !P.air) for (const c of e.cones) { // コーンを弾き飛ばす
        if (c.hit) continue; const sxw = e.g.scale.x, cx = e.x + c.g.position.x * sxw, cz = e.z + c.g.position.z;
        if (Math.abs(cx - P.x) < .45 && Math.abs(cz) < 1.0) { c.hit = true; c.v.set(rnd(-1, 1) * 3 + Math.sign(cx - P.x || 1) * 2.5, rnd(4.5, 7), -spd * rnd(.55, .8)); c.v.x *= sxw; c.spin.set(rnd(-14, 14), rnd(-8, 8), rnd(-14, 14)); shake = Math.max(shake, .15); snd.play('cone', { pan: clamp(cx - P.x, -1, 1) }) } }
      const solid = e.parts ? e.parts.some(pt => Math.abs(e.x + pt.x * e.g.scale.x - P.x) < pt.w / 2 + .25 && Math.abs(e.z + pt.z) < pt.len / 2 + .8 && (!P.air || P.y < pt.h - .1))
                            : dx < hw - .05 && Math.abs(e.z) < e.len / 2 + .85;
      if (solid && e.parts) crash(e);
      else if (solid && !e.under) {
        if (P.air) { const h = e.h || 1.3; if (P.y < h - .1) { if (e.jump && P.vy < 0 && P.pull > .45) takeoff(e); else if (P.vy < 0 && (P.yPrev ?? 0) >= h - .25) roofBounce(e, h); else crash(e) } } // 車の上に降りたらワンバウンド、正面からは追突 // 空中：低い車の上は通れる。黄色い車の屋根に後ろ入力で降りると、そのまま連続ジャンプ
        else if (P.th > .35 && e.jump) takeoff(e);                                           // ウィリーで黄色いライトの車に当たる → ジャンプ
        else crash(e);
      }
      else if (!e.passed && e.z > 0) {
        e.passed = true; const gap = dx - hw;
        if (e.threat && gap < 1.25 && !P.air) justDodge(e, gap);
        if (!ST(e)) snd.play(e.kind === 'truck' ? 'pass_truck' : 'pass_car', { pan: clamp((e.x - P.x) / 5, -1, 1), vol: clamp(1.6 / (gap + .8), .1, 1) });
        if (gap < 2.5) { shake = Math.max(shake, (e.kind === 'truck' ? .35 : .18) / (gap + .6)); camPush += Math.sign(P.x - e.x) * (e.kind === 'truck' ? .25 : .12) }
      }
    }
    if (e.voice || (e.fx && e.fx.length)) { const dx = e.x - P.x, d = Math.hypot(dx, e.z) + .5; const vr = vrel * (-e.z / d); const o = { dist: d, pan: clamp(dx / (Math.abs(e.z) + 3), -1, 1), doppler: 343 / (343 - clamp(vr, -150, 150)), ts, behind: e.z > 0 };
      if (e.voice) snd.updateVoice(e.voice, o); if (e.fx) { e.fx = e.fx.filter(n => !n.done); for (const n of e.fx) snd.updateVoice(n, o) } } // エンジン・クラクション・ブレーキが近づいて大きく高く、抜けて小さく低く
    if (e.z > 40) { release(e); enemies.splice(i, 1) }
  }
  if (state === 'play' || heli.st !== 'off') updateHeli(dt);
  if (heli.boom.material.opacity > 0) heli.boom.material.opacity = Math.max(0, heli.boom.material.opacity - dt * 1.5);
  for (let i = tails.length - 1; i >= 0; i--) { const q = tails[i]; const vr = spd + q.sp; q.z += vr * dt; const d = Math.hypot(q.x, q.z);
    if (d > 260 || state !== 'play') { snd.stopVoice(q.v); tails.splice(i, 1); continue } snd.updateVoice(q.v, { dist: d, pan: clamp(q.x / (q.z + 3), -1, 1), doppler: 343 / (343 + clamp(vr, -150, 150)), ts, behind: true }) }
  const ahead = enemies.filter(e => e.L && !e.static && e.kind !== 'police' && e.z < -2 && e.z > -90).sort((a, b) => b.z - a.z);
  carSpots.forEach((s, i) => { const e = ahead[i]; if (!e) { s.intensity = 0; return } s.intensity = 110 * Math.exp(-(-e.z) * .01) * lightK; s.color.setHex(e.jump ? 0xffa21a : 0xd8e6ff); s.position.set(e.x, .9, e.z + e.len / 2); s.target.position.set(e.x, 0, e.z + 30) });
  hemi.intensity = .55 + slowAmt * 1.5; // スロー中は車体が見やすいように全体を少し明るく

  travel += spd * dt;
  if (state === 'play' && dist > 350 && bridgeAt < dist - 60) { bridgeAt = dist + rnd(420, 700); const r = bridgeAt % 1000; if (r < 80 || r > 920) bridgeAt += 160 } // 歩道橋は0.8km以降、標識より少なめ
  setScenery();
  if (state === 'play' && P.air && !(window.__DEV && window.__noOver)) for (const o of overheads) if (Math.abs(o.z) < o.d / 2 + .5 && P.y + 1.8 > o.hb && P.y < o.top) { crash(null, 'over'); break }
  if (state === 'play' && P.air) for (const o of overheads) if (Math.abs(o.z) < o.d / 2 + .5 && P.y >= o.top && P.y < o.top + 3 && cleared.get(o.id) !== Math.round(dist / 50)) { cleared.set(o.id, Math.round(dist / 50)); slowT = Math.max(slowT, .55); flash = .1; fovKick = 6; bikeFlareT = 1; snd.play('clear_over') } // 標識・歩道橋のすぐ上をきれいに飛び越えた // 飛んでいると標識・歩道橋にぶつかる
  if (state === 'play') { const km = Math.floor(dist / 1000); if (km > lastKm) { if (lastKm >= 0) { flash = Math.max(flash, .08) } lastKm = km }
    if (best > 0 && !bestPassed && dist >= best) { bestPassed = true; family?.event('best'); flash = Math.max(flash, .15) } } // 1kmごと・自己ベスト地点の通過
  if (state === 'play') for (const o of overheads) { const k = 'u' + Math.round(dist / 60); if (o.z > -1.5 && o.z < 1.5 && P.y + 1.8 < o.hb && under.get(o.id) !== k) { under.set(o.id, k); snd.play(o.id === bridge ? 'under_bridge' : 'under_sign', { vol: P.y > 1 ? .6 : 1 }); shake = Math.max(shake, o.id === bridge ? .18 : .08) } } // くぐった瞬間の「ブォン」
  updSparks(dt);
  if (state !== 'impact') poseBike(dt);
  updateTrail(dt, P.speed);
  if (state === 'count') {
    if (bgmSync) { const bt = snd.bgmTime(); if (bt >= 0) stateT = Math.max(0, bt - (BGM_BAND - 3)) } // カウントダウンは曲の時計に合わせて進める
    const n = 3 - Math.floor(stateT);
    if (n !== lastCount && n > 0) { lastCount = n; countText(n, '#fff') } if (n > 0 && lastCountSnd !== n && (snd.buf.count || stateT % 1 > .4)) { lastCountSnd = n; snd.play('count', { noSlow: true }) } // 音の読み込みが少し遅れても「3」を鳴らす // スロー演出の音の高さを引き継がない（前は「3」だけ低く鳴っていた）
    if (stateT >= 3) { state = 'play'; stateT = 0; lastCount = 0; lastCountSnd = 0; countText('GO!', '#ffb347'); snd.play('go', { noSlow: true }); flash = .2; P.speed = 150 / 3.6 } // 最初から150km/h
  }
  snd.update({ speed: spd, kmh: spd * 3.6, accel: state === 'play' ? P.fwd || 0 : 0, drive: P.audioDrive || 0, wheelie: state === 'play' && !P.air ? Math.min(1, P.th / .6) : 0, air: P.air && state === 'play', ts, slow: slowAmt, playing: state === 'play' || state === 'count', engineMode: state === 'play' || state === 'count' ? 'ride' : 'off' });
  if (state === 'play') {
    if (!snd.bgm && !bgmLate && snd.bgmBuf) { bgmLate = true; snd.bgmStart(BGM_BAND) } // 曲の読み込みがカウントダウンに間に合わなかった時は、バンドが入る所から鳴らす
    $('score').textContent = fmt(dist); $('spd').firstChild.textContent = Math.round(spd * 3.6);
    if (!hist.length || t - hist[hist.length - 1].t >= 1 / 30) hist.push({ t, travel, dist, x: P.x, lean: P.lean, steer: P.steer, vx: P.vx, speed: P.speed, y: P.y, th: P.th, ax: P.ax, az: P.az, tuck: P.tuck, psi: P.psi, es: enemies.map(e => [e, e.x, e.z, e.g.rotation.y]) });
    while (hist.length > 2 && hist[0].t < t - 1.2) hist.shift();
  }
}
function updateReplay(rdt) {
  curDt = 0; if (heli.g.visible) heliVisual(rdt * .3);
  snd.update({ speed: 0, kmh: 0, accel: 0, air: false, replay: true, ts: .3, slow: .6, playing: false });
  if (rp.t < 0) { // ぶつかる直前を、記録した動きから再現
    rp.t = Math.min(0, rp.t + rdt * (rp.cut === 2 ? .45 : .32)); const tt = t + rp.t;
    let i = hist.findIndex(h => h.t >= tt); if (i < 0) i = hist.length - 1;
    const b = hist[i], a = hist[Math.max(0, i - 1)], k = b.t > a.t ? clamp((tt - a.t) / (b.t - a.t), 0, 1) : 1;
    for (const f of ['x', 'lean', 'steer', 'vx', 'speed', 'y', 'th', 'az', 'tuck', 'psi']) P[f] = lerp(a[f], b[f], k); P.ax = Math.abs(b.ax - a.ax) > 3 ? b.ax : lerp(a.ax, b.ax, k);
    travel = lerp(a.travel, b.travel, k); dist = lerp(a.dist, b.dist, k);
    for (const [e, x, z, ry] of b.es) { const q = a.es.find(r => r[0] === e) || [e, x, z, ry]; e.g.position.set(lerp(q[1], x, k), 0, lerp(q[2], z, k)); e.g.rotation.y = ry; enemyLook(e, 1) }
    setScenery(); poseBike(rdt * .32);
    for (const e of enemies) if (e !== crashE) { const ex = e.g.position.x, ez = e.g.position.z; e.g.visible = !(Math.abs(ez - camera.position.z) < 9 && (ex - P.x) * (camera.position.x - ex) > 0) }
    if (rp.t >= 0) rp.t = 1e-6;
    return;
  }
  const c = crashInfo;
  if (!rp.launched) { // 衝突 → 吹き飛ぶ
    rp.launched = true; const h = hist[hist.length - 1];
    if (h) { for (const f of ['x', 'lean', 'steer', 'vx', 'speed', 'y', 'th', 'ax', 'az', 'tuck', 'psi']) P[f] = h[f]; travel = h.travel; for (const [e, x, z, ry] of h.es) { e.g.position.set(x, 0, z); e.g.rotation.y = ry } setScenery(); poseBike(0) }
    for (const k of ['rv', 'rs', 'bv', 'bs']) c[k].copy(c[k + '0']);
    scene.attach(rider);
    emitSparks(new THREE.Vector3(P.x, P.y + .8, -.6), 90, 5, new THREE.Vector3(0, 2.5, 7)); flash = .45; shake = .5; snd.play('crash_impact', { vol: .8, rate: rp.cut === 2 ? .7 : .5, noSlow: true }); if (rp.cut === 3) snd.play('crash_tumble', { vol: .8, rate: .6, noSlow: true });
  }
  const dt = rdt * (rp.cut === 2 ? .4 : .26); rp.t += dt; flail(rp.t);
  c.rv.y -= 9.8 * dt; rider.position.addScaledVector(c.rv, dt); rider.rotation.x += c.rs.x * dt; rider.rotation.y += c.rs.y * dt; rider.rotation.z += c.rs.z * dt;
  c.bv.y -= 9.8 * dt; bike.position.addScaledVector(c.bv, dt); bike.rotation.x += c.bs.x * dt; bike.rotation.y += c.bs.y * dt; bike.rotation.z += c.bs.z * dt;
  if (crashE && !ST(crashE)) crashE.g.position.z += P.speed * .15 * dt;
  for (const e of enemies) if (e !== crashE) { const ex = e.g.position.x, ez = e.g.position.z; e.g.visible = !(Math.abs(ez - camera.position.z) < 9 && (ex - P.x) * (camera.position.x - ex) > 0) } // カメラと二人の間の車は映さない
  updSparks(dt);
  if (rp.cut === 2 && rp.t > .18) { startReplay(3); return } // カット：真横へ
  if (rp.t > .34) finish();
}

// ---------- camera ----------
const camPos = new THREE.Vector3(0, 3, 5);
const BEH_Y = 3.05, BEH_Z = 5.0;
function updateCamera(rdt) {
  if (state === 'result') return; // 吹き飛んだ瞬間のまま止める
  const headP = new THREE.Vector3(P.x, 1.62, 0);
  let pos = new THREE.Vector3(), look = new THREE.Vector3(), fov, snap = state === 'count';
  const behind = new THREE.Vector3(P.x * .85 + camPush, BEH_Y - slowAmt * .2 + Math.min(P.y, 12) * .8 + P.th * .4, BEH_Z - slowAmt * .5 + Math.min(P.y, 12) * .35);
  const lookPlay = new THREE.Vector3(P.x * .92, .4 + Math.min(P.y, 12) * .3, -16 - Math.min(P.y, 12) * 1.2);
  faceLights(state === 'title' || state === 'loading' ? 1 : state === 'count' ? 1 - ease(clamp((stateT - 1.2) / 1.6, 0, 1)) : 0);
  if (state === 'title' || state === 'loading') {
    const th = .3 + Math.sin(clock * .35) * .12, r = 1.75;
    pos.set(P.x + Math.sin(th) * r, 1.58 + Math.sin(clock * .5) * .03, -Math.cos(th) * r); look.copy(headP).add(tmp.set(0, -.3, 0)); fov = 44;
  } else if (state === 'count') {
    const k = ease(clamp(stateT / 3, 0, 1));
    const th = lerp(.3, Math.PI, k), r = lerp(1.75, BEH_Z, Math.pow(k, .45));
    pos.set(P.x + Math.sin(th) * r, lerp(1.58, BEH_Y, k) + Math.sin(k * Math.PI) * .7, -Math.cos(th) * r);
    if (k > .97) pos.lerp(behind, (k - .97) / .03);
    const kl = clamp((k - .55) / .45, 0, 1); look.copy(headP).add(tmp2.set(0, -.3 * (1 - k), 0)).lerp(lookPlay, kl * kl); fov = lerp(44, baseFov(0), kl);
  } else if (state === 'replay' && rp.cut === 2) { // 2カメ：斜め上から
    const sd = P.x > 0 ? -1 : 1;
    pos.set(clamp(P.x + sd * 5, -8, 8), 7.5, -7); look.set(P.x, .7, .6); if (rp.launched) look.lerp(tmp.copy(rider.position).add(tmp2.set(0, 1, 0)), .35);
    hemi.intensity = 1.6; fov = 58; snap = true;
  } else if (state === 'replay') { // 3カメ：真横の低いアングル
    const launched = rp && rp.launched, sd = P.x > 0 ? -1 : 1; // 道路の広い側から撮る
    if (!launched) { pos.set(clamp(P.x + sd * 8.5, -8, 8), .95 + P.y * .7, 1.2); look.set(P.x, .95 + P.y, -2.2) }
    else { const rb = tmp2.copy(rider.position).add(tmp.set(0, 1.1, 0)); const my = (rb.y + bike.position.y) / 2, mz = rb.z * .78 + bike.position.z * .22, mx2 = (rb.x + bike.position.x) / 2;
      const lz = mz; pos.set(clamp(P.x + sd * (8.5 + rp.t * 4), -8, 8), .95 + rp.t * 2 + Math.min(P.y, 10) * .85, lz); /* 空中でぶつかった時は高さに合わせる */ look.set(lerp(P.x, mx2, .8), lerp(.95, my - .5, .85), lz) }
    hemi.intensity = 1.6;
    fov = launched ? 66 : 60; snap = true;
  } else { pos.copy(behind); look.copy(lookPlay); fov = baseFov(4 + (P.speed - 41.7) * .45) + fovKick - slowAmt * 8 }
  camPos.lerp(pos, snap ? 1 : 1 - Math.exp(-rdt * 8));
  camLook.lerp(look, snap ? 1 : 1 - Math.exp(-rdt * 10));
  const vib = state === 'play' ? .006 + P.speed * .0004 : 0;
  const s = shake * .35 + vib;
  camera.position.copy(camPos).add(tmp.set(Math.sin(clock * 47.3) * s + Math.sin(clock * 13.1) * s * .6, Math.sin(clock * 53.7) * s * .8, 0));
  camera.lookAt(camLook);
  { const tgt = wide() && (state === 'title' || state === 'loading') ? .2 : 0; const ns = tgt > viewShift ? Math.min(tgt, viewShift + rdt * .8) : Math.max(tgt, viewShift - rdt * .45); if (ns !== viewShift) setShift(ns) } // スタートすると、ゆっくり真ん中に戻る
  camera.rotateZ((state === 'replay' || P.air ? 0 : P.lean * .18) + Math.sin(clock * 31) * shake * .02);
  camera.fov = lerp(camera.fov, fov, snap ? 1 : 1 - Math.exp(-rdt * 6)); camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  lens.uniforms.uSpeed.value = state === 'play' ? clamp((P.speed - 30) / 26, 0, 1) : 0;
  lens.uniforms.uSlow.value = state === 'replay' ? .35 : slowAmt; lens.uniforms.uFlash.value = flash; lens.uniforms.uRed.value = redA; lens.uniforms.uTime.value = clock; retro.uniforms.uTime.value = clock;
  bloom.strength = .6 - slowAmt * .35;
  if (state === 'play' || state === 'count') updateFlares(); else flareSets.forEach(set => set.forEach(sp => sp.visible = false));
}

// ---------- loop ----------
let last = performance.now(), slowFrames = 0;
function loop(now) {
  const raw = Math.min(.2, (now - last) / 1000); last = now;
  const rdt = state === 'impact' || state === 'replay' ? Math.min(.07, raw) : Math.min(.05, raw); // リプレイは1コマの進みに上限（重い端末でも飛ばずに映る）
  try { if (!paused) { if (state !== 'loading') update(rdt); updateCamera(rdt); family?.update(rdt, { playing: state === 'play' && settings.msg, dist, kmh: P.speed * 3.6, heli: heli.st !== 'off' && dist >= HELI_AT }); if (cutin.visible && state === 'result') cutinStep(rdt); actStep() } family?.layout() } catch (err) { console.error(err); if (state === 'impact' || state === 'replay') { try { finish() } catch (e2) { } } } // 万一エラーが出ても止まらない
  if (raw > .026 && raw < .15) slowFrames++; else slowFrames = Math.max(0, slowFrames - 1); // 読み込み直後などの一瞬の引っかかりは数えない
  if (needResize) { needResize = false; resize() }
  if (slowFrames > 45 && renderH > 320) { renderH -= 40; slowFrames = 0; resize() } // 重い端末は解像度を下げる（描く前に切り替えて、画面が一瞬暗くならないようにする）
  composer.render(rdt);
  requestAnimationFrame(loop);
}

// ---------- 届いた3Dモデルのおじいちゃんを原付に座らせる ----------
function setupRider(gltf) {
  const model = gltf.scene; const B = n => model.getObjectByName(n) || model.getObjectByName(n.replace(/\./g, '')) || model.getObjectByName(n.replace(/\./g, '_'));
  if (!B('pelvis') || !B('hand.L')) return;
  // 自作の仮の体を外す
  for (const c of [...rider.children]) rider.remove(c);
  model.rotation.y = Math.PI; // モデルは+zが正面 → 進行方向（-z）へ
  model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.material.side = THREE.DoubleSide } });
  rider.add(model);
  const pelvis = B('pelvis'); pelvis.position.y = 0; model.position.set(0, 0, 0); model.updateMatrixWorld(true);
  // 骨盤をシートの上に合わせる
  const lp = v => rider.localToWorld(v.clone()), V = (x, y, z) => new THREE.Vector3(x, y, z);
  rider.updateMatrixWorld(true);
  const pw = pelvis.getWorldPosition(new THREE.Vector3()), want = lp(V(0, .9, .28));
  model.position.copy(rider.worldToLocal(want.clone()).sub(rider.worldToLocal(pw.clone())).add(model.position)); model.updateMatrixWorld(true);
  const wq = new THREE.Quaternion(), pq = new THREE.Quaternion(), a = new THREE.Vector3(), c = new THREE.Vector3();
  const aim = (bone, child, target, k = 1) => { bone.updateWorldMatrix(true, true); bone.getWorldPosition(a); child.getWorldPosition(c);
    const cur = c.clone().sub(a).normalize(), des = target.clone().sub(a).normalize(); const qd = new THREE.Quaternion().setFromUnitVectors(cur, des); if (k < 1) qd.slerp(new THREE.Quaternion(), 1 - k);
    bone.getWorldQuaternion(wq); bone.parent.getWorldQuaternion(pq); bone.quaternion.copy(pq.invert().multiply(qd.multiply(wq))); bone.updateWorldMatrix(false, true) };
  const ik = (b1, b2, b3, target, pole) => { // 2本の骨で目標に届かせる（ひじ・ひざの曲がる向きはpole）
    b1.updateWorldMatrix(true, true); const H = b1.getWorldPosition(new THREE.Vector3()), K = b2.getWorldPosition(new THREE.Vector3()), F = b3.getWorldPosition(new THREE.Vector3());
    const l1 = H.distanceTo(K), l2 = K.distanceTo(F); const d = Math.min(H.distanceTo(target), l1 + l2 - .002); const u = target.clone().sub(H).normalize();
    const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1); const w = pole.clone().sub(u.clone().multiplyScalar(pole.dot(u))).normalize();
    const knee = H.clone().add(u.clone().multiplyScalar(l1 * ca)).add(w.multiplyScalar(l1 * Math.sqrt(1 - ca * ca)));
    aim(b1, b2, knee); aim(b2, b3, H.clone().add(u.multiplyScalar(d))) };
  const dirW = v => rider.localToWorld(v.clone()).sub(rider.localToWorld(V(0, 0, 0))).normalize();
  // 上半身を前に倒してハンドルに手を届かせる
  const spine = B('spine'), chest = B('chest'), neck = B('neck');
  aim(spine, chest, lp(V(0, 1.4, .05)), 1); aim(chest, neck, lp(V(0, 1.6, -.08)), 1);
  for (const s of ['L', 'R']) { const sx = s === 'L' ? -1 : 1; // 180度回したので、モデルの左は画面の左側（-x）
    const ua = B('upper_arm.' + s), fa = B('forearm.' + s), hd = B('hand.' + s);
    ik(ua, fa, hd, lp(V(sx * .29, 1.06, -.37)), dirW(V(sx * .7, -1, .5)));
    const th = B('thigh.' + s), sh = B('shin.' + s), ft = B('foot.' + s);
    ik(th, sh, ft, lp(V(sx * .16, .4, -.08)), dirW(V(sx * .2, .4, -1)));
  }
  // 顔はまっすぐ前を向く
  const hb = B('head'); hb.updateWorldMatrix(true, true); const up = V(0, 1, 0).applyQuaternion(hb.getWorldQuaternion(wq)); const fix = new THREE.Quaternion().setFromUnitVectors(up, dirW(V(0, 1, -.15)));
  hb.parent.getWorldQuaternion(pq); const hw = hb.getWorldQuaternion(new THREE.Quaternion()); hb.quaternion.copy(pq.clone().invert().multiply(fix.multiply(hw)));
  // マフラーは後ろへなびかせる
  for (const n of ['scarf_long_01', 'scarf_short_01']) { const b = B(n), ch = B(n.replace('01', '02')); if (b && ch) { b.updateWorldMatrix(true, true); aim(b, ch, b.getWorldPosition(new THREE.Vector3()).add(dirW(V(n.includes('long') ? .05 : -.05, .25, 1)))) } }
  const names = []; model.traverse(o => { if (o.isBone) names.push(o) });
  rig = { model, rest: names.map(b => [b, b.quaternion.clone()]), head: hb, headRest: hb.quaternion.clone(), headCtl: new THREE.Object3D(),
    scarf: [...['scarf_long_02', 'scarf_long_03', 'scarf_long_04'].map((n, i) => [B(n), B(n).quaternion.clone(), i + 1, 0]), ...['scarf_short_02', 'scarf_short_03'].map((n, i) => [B(n), B(n).quaternion.clone(), i + 1, 1.3])].filter(x => x[0]),
    flail: [['upper_arm.L', 1.4, 7], ['upper_arm.R', 1.4, 6.3], ['forearm.L', .9, 8], ['forearm.R', .9, 7.4], ['thigh.L', 1.0, 5.5], ['thigh.R', 1.0, 6.1], ['shin.L', .8, 7], ['shin.R', .8, 6.6], ['spine', .35, 4], ['neck', .3, 5]].map(([n, amp, f]) => [B(n), amp, f, Math.random() * 6]).filter(x => x[0]) };
}

// ---------- load ----------
async function load() {
  const pm = new THREE.PMREMGenerator(renderer);
  const gltf = new GLTFLoader(); gltf.setMeshoptDecoder(MeshoptDecoder); // 3Dモデルは圧縮ファイル（.glb）を読み込んで展開する
  const loadModel = n => /claude/.test(location.hostname) // Claude上の公開ページは .glb を置けないので、同じ中身を文字にしたファイルから読む
    ? fetch(`./assets/${n}.glb.b64.txt`).then(r => r.text()).then(t => gltf.parseAsync(Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0)).buffer, './'))
    : gltf.loadAsync(`./assets/${n}.glb`);
  const tasks = [
    Promise.resolve().then(() => { // 夜の反射用の環境光を自前で作る（空のグラデーション＋街灯の光）
      const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), sky.material));
      const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .6, .25).multiplyScalar(6), side: THREE.DoubleSide });
      for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1), lm); const a = i / 6 * Math.PI * 2; b.position.set(Math.cos(a) * 20, 14, Math.sin(a) * 20); b.lookAt(0, 0, 0); es.add(b) }
      const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(.8, .85, 1).multiplyScalar(2), side: THREE.DoubleSide });
      for (const x of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 8), wm); b.position.set(x * 22, 6, 0); b.lookAt(0, 6, 0); es.add(b) }
      scene.environment = pm.fromScene(es, .03).texture; scene.environmentIntensity = .55;
    }),
    new THREE.TextureLoader().loadAsync('./assets/ferrari_ao.png').then(tx => { cache.aoTex = tx }).catch(() => { }),
    loadModel('grandpa').then(g => setupRider(g)).catch(e => console.warn('grandpa', e)),
    loadModel('car').then(g => { carTpl = prepCar(g) }).catch(e => console.warn('car', e)),
    document.fonts ? document.fonts.ready.catch(() => { }) : null,
    document.fonts ? Promise.race([Promise.all(['500 16px "Gyakusou JP"', '700 16px "Gyakusou JP"'].map(f => document.fonts.load(f, '逆走'))), new Promise(r => setTimeout(r, 3000))]).catch(() => { }) : null, // 看板など canvas に描く文字も同梱の書体で（待つのは最大3秒、2026-12-17）
  ];
  await Promise.all(tasks);
  for (let i = 0; i < 8; i++) pool.car.push(makeCar()); for (let i = 0; i < 3; i++) pool.truck.push(makeTruck()); pool.works.push(makeWorks()); pool.wreck.push(makeWreck());
  const warm = [pool.car[0], pool.truck[0], pool.works[0], pool.wreck[0]]; warm.forEach((v, i) => { v.g.position.set(i * 4 - 6, 0, -25); scene.add(v.g) });
  renderer.compile(scene, camera); composer.render(0.016); warm.forEach(v => scene.remove(v.g));
  snd.load(); setBestSign(); kmSign.val = null;
  state = 'title'; $('loading').style.opacity = 0; setTimeout(() => $('loading').remove(), 600);
  $('tbest').textContent = best ? 'BEST ' + fmt(best) : '';
}
showHud(false);
resetGame();
requestAnimationFrame(loop);
load();
if (window.__DEV) window.__G = { heli, family, crashNow(m) { crash(null, m) }, dodgeNow() { dodgeCut() }, jumpNow() { P.speed = 52; bigJumpCut() }, get resVoice() { return resVoice }, get voicing() { return snd.saying }, get res() { return res }, get bgmT() { return snd.bgmTime() }, composer, camera, get lastResult() { return lastResult }, freeze() { state = 'result'; $('result').classList.add('off'); showHud(false) }, view(p, l, fov = 40) { camera.position.set(...p); camera.fov = fov; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); camera.lookAt(...l); camera.updateMatrixWorld(); lens.uniforms.uFlash.value = 0; lens.uniforms.uRed.value = 0; lens.uniforms.uSlow.value = 0; composer.render(0) }, get tails() { return tails.length }, get rp() { return rp && { t: rp.t, cut: rp.cut, l: rp.launched, h: hist.length, st: stateT } }, sfx() { return Object.keys(snd.buf).filter(k => snd.buf[k]) }, signURL() { return plainGantries[0].cv.toDataURL() }, get ci() { return crashInfo && { mode: crashInfo.mode, kind: crashE && crashE.kind, jump: crashE && crashE.jump, y: P.y, th: P.th, pull: P.pull } }, jump() { P.th = .6 }, get P2() { return { y: P.y, air: P.air, th: P.th, act: P.act, speed: P.speed, psi: P.psi, phi: P.phi, x: P.x } }, setBridge(d) { bridgeAt = d }, dbg() { const v = new THREE.Vector3(); rider.getWorldPosition(v); return { rider: v.toArray().map(n => +n.toFixed(2)), bike: bike.position.toArray().map(n => +n.toFixed(2)), cam: camera.position.toArray().map(n => +n.toFixed(2)), look: camLook.toArray().map(n => +n.toFixed(2)), parent: rider.parent && rider.parent.type, vis: rider.visible } }, police() { spawnPolice() }, get hist() { return hist.length }, scene, carSpots, bloom, renderer, get state() { return state }, start: startCountdown, near(l, z, k) { const e = k === 'works' || k === 'wreck' ? (spawnObstacle(), enemies[enemies.length - 1]) : spawn(k || 'car', l); if (e) { if (ST(e)) { e.lane = l; e.x = e.tx = LANE[l] } e.z = z } return e }, P, enemies, spawn, get t() { return t }, setDist(d) { dist = d }, obs(kind, lane, z) { const e = getV(kind); Object.assign(e, { lane, x: LANE[lane], tx: LANE[lane], z, speed: 0, base: 0, passed: false, checked: false, threat: false, under: false, voice: null, blink: 0, flashT: 0, lc: false, weave: 0, ph: 0 }); enemies.push(e); return e.kind }, setBest(b) { best = b; setBestSign() }, dodge: () => justDodge({ kind: 'car' }, .2) };
