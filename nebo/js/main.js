// 学校が来い。— 本体（状態・入力・カメラ・演出・リプレイ）
import * as THREE from 'three';
import { Assets, KOBO, ZERO } from './assets.js';
import { FX, setGroundFn } from './fx.js';
import { COURSES, buildCourse, THEMES, setHomeModels, destroyDef } from './course.js';
import { PROFILES, buildSchool, buildCompany } from './school.js';
import { STEP, makeBody, stepBody, predict, effProfile, gatePos, toWorld, toLocal, launchParams, SKIM, worldTick, areaHit } from './physics.js';
import { Audio } from './audio.js';

const $ = (id) => document.getElementById(id);
const DEBUG = /debug/.test(location.search);
const canvas = $('game'), overlay = $('overlay'), octx = overlay.getContext('2d');

// ---------- 描画：わざと解像度を落としたドット感 ----------
const RES_Q = Number(new URLSearchParams(location.search).get('res')) || 0;
let RES_H = RES_Q || 400;   // 画面の縦の描画の細かさ（設定の「画質」で変わる）
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setPixelRatio(1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 3200);
{
  const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#6fa3d6'); gr.addColorStop(0.55, '#b9d4e6'); gr.addColorStop(0.8, '#f1dcc0'); gr.addColorStop(1, '#f6e3c8');
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
function applyTheme(name) {
  const th = THEMES[name || 'town'];
  const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); th.sky.forEach((col, i) => gr.addColorStop([0, 0.55, 0.8, 1][i], col));
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
  scene.fog.color.setHex(th.fog);
  hemi.groundColor.setHex(name === 'snow' ? 0xdfe6ea : 0x8f8467);
  // 破壊者モードは夜：空は紺、明かりは落とすが、物の形が見える程度には残す
  const night = !!S.destroy;
  if (night) {
    g.fillStyle = (() => { const n = g.createLinearGradient(0, 0, 0, 256); n.addColorStop(0, '#060a1c'); n.addColorStop(0.55, '#16204a'); n.addColorStop(0.8, '#2b2f5c'); n.addColorStop(1, '#3a3458'); return n; })();
    g.fillRect(0, 0, 2, 256); t.needsUpdate = true; scene.fog.color.setHex(0x1c2342);
  }
  hemi.color.setHex(night ? 0x8aa6ff : 0xdcecff); hemi.intensity = night ? 0.62 : 1.25;
  hemi.groundColor.multiplyScalar(night ? 0.45 : 1);
  sun.color.setHex(night ? 0xa9bcff : 0xfff0d8); sun.intensity = night ? 0.9 : 2.3;
}
scene.fog = new THREE.Fog(0xdfe0d8, 230, 700);
const hemi = new THREE.HemisphereLight(0xdcecff, 0x8f8467, 1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.3);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -105, right: 105, top: 105, bottom: -105, near: 1, far: 360 }); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);
const SUN_DIR = new THREE.Vector3(0.55, 0.75, 0.35).normalize();

function resize() {
  const w = innerWidth, h = innerHeight, s = Math.min(1, RES_H / h);
  renderer.setSize(Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const d = Math.min(2, devicePixelRatio || 1); overlay.width = w * d; overlay.height = h * d; octx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', resize); resize();

// ---------- 状態 ----------
const audio = new Audio();
const assets = new Assets(renderer);
const CHAR_KEY = 'gakko_char';
let CHAR = (() => { try { return localStorage.getItem(CHAR_KEY) === 'company' ? 'company' : 'school'; } catch (e) { return 'school'; } })();
let fx, C, school, body, profile = PROFILES[CHAR];
// 会社を選んだときは言葉も入れ替える（登校→出社、学校→会社、校門→玄関）
const W = (t) => CHAR === 'company' ? String(t).replace(/登 校/g, '出 社').replace(/登校/g, '出社').replace(/学校/g, '会社').replace(/校門/g, '会社の玄関') : t;
const bestId = (id) => CHAR === 'company' ? id + 'c' : id;
const S = {
  mode: 'loading', strokes: 0, damage: 0, broken: 0, combo: 0, comboT: 0, best: 0,
  yaw: 0, yawT: 0, pan: new THREE.Vector2(), zoom: 1, shake: 0, tilt: { x: 0, z: 0, vx: 0, vz: 0, y: 0, vy: 0 },
  shot: null, snap: null, shotSteps: 0, acc: 0, silent: false, bedHit: false, homeHitSpeed: 0, outcome: null,
  hudT: 0, t: 0, rimA: 0, introT: 0, scrapeD: 0, lastShotStart: null, camPos: new THREE.Vector3(), camLook: new THREE.Vector3(), fov: 42, rp: null,
};
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpC = new THREE.Color();

// ---------- 読み込み ----------
(async function boot() {
  const fails = await assets.loadAll((p) => { $('loadbar').style.width = Math.round(p * 100) + '%'; });
  if (fails.length) console.warn('読み込めなかったモデル', fails);
  { // 寝ている本人（AIで作った3Dモデル）
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), gl = new GLTFLoader();
    // Claudeのページでは .glb を置けないので、base64 の文字ファイルにして読み込む
    const load = async (n) => { const t = await (await fetch(`models/${n}.glb.b64.txt`)).text(), bin = atob(t.trim()), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return gl.parseAsync(u.buffer, ''); };
    setHomeModels(await load('futon'));
  }
  { const d = S.destroy; S.destroy = false; startCourse(DEMO.course); S.destroy = d; }   // タイトルの背景はいつもの昼の町
  $('loading').hidden = true;
  showTitle();
  requestAnimationFrame(loop);
})().catch((e) => { console.error(e); $('loadtext').textContent = '読み込みに失敗しました：' + e.message; });

function startCourse(i) {
  clipReset();
  const def = S.destroy ? destroyDef(COURSES[i]) : COURSES[i];
  S.remShown = false; for (const f of fallViz) scene.remove(f.piv); fallViz.length = 0;
  document.body.classList.toggle('destroy', !!S.destroy);
  if (S.root) { scene.remove(S.root); S.root.traverse(o => { if (o.isMesh && o.geometry && !o.isInstancedMesh) o.geometry.dispose(); }); }
  S.root = new THREE.Group(); scene.add(S.root);
  S.course = i; S.silent = false; document.body.classList.remove('dfade');
  S.dtut = false; if (S.tut !== -1) { S.tut = -1; $('tut').hidden = true; $('tutmark').hidden = true; S.tutP = null; }
  fx = new FX(S.root, assets, audio);
  C = buildCourse(def, S.root, assets, profile);
  setGroundFn((x, z) => C.world.height(x, z));
  wobbles.length = 0;
  S.route = []; S.ptr = null; waters.length = 0;
  Object.assign(S, { strokes: 0, damage: 0, broken: 0, combo: 0, outcome: null, hbStep: null, bedHit: false, homeHitSpeed: 0 });
  S.tilt = { x: 0, z: 0, vx: 0, vz: 0, y: 0, vy: 0 };
  profile = PROFILES[CHAR]; S.flip = 0;
  const sb = CHAR === 'company' ? buildCompany() : buildSchool(); school = sb; S.root.add(sb.root);
  applyTheme(def.theme);
  audio.ambient(S.mode === 'demo' ? null : ['amb_town', 'amb_field', 'amb_town', 'amb_airport', 'amb_sea', 'amb_factory', 'amb_ice', 'amb_city', 'amb_city', 'amb_city'][i] || null);
  S.lieT = null; body = makeBody(profile, def.start.x, def.start.z, def.start.a);
  body.y = C.world.height(def.start.x, def.start.z);
  // 学校の跡地（えぐれた地面）
  const pit = new THREE.Mesh(new THREE.PlaneGeometry(profile.hw * 2 + 0.5, profile.hd * 2 + 0.5), new THREE.MeshLambertMaterial({ color: 0x5a4532 }));
  pit.material.polygonOffset = true; pit.material.polygonOffsetFactor = -2; pit.material.polygonOffsetUnits = -2;
  pit.rotation.x = -Math.PI / 2; pit.position.set(def.start.x, body.y + 0.03, def.start.z); S.root.add(pit);
  S.yaw = S.yawT = yawToHome();
  placeSchool();
  { const nm = def.name, k = nm.length >= 7 ? (nm.indexOf('の') > 0 ? nm.indexOf('の') + 1 : Math.ceil(nm.length / 2)) : 0; $('coursename').innerHTML = k ? nm.slice(0, k) + '<br>' + nm.slice(k) : nm; }   // 長い名前は意味の切れ目で2行に $('courseno').textContent = i + 1; requestAnimationFrame(() => fitText($('dist'), 21, 12)); $('best').textContent = S.destroy ? (loadDBest()[bestId(def.id)] ? yen(loadDBest()[bestId(def.id)]) : '—') : loadBest()[bestId(def.id)] ? loadBest()[bestId(def.id)] + '打' : '—';
  if (DEBUG) console.log('course stats', C.stats);
}

// ---------- 画面とUI ----------
function showTitle() { $('title').hidden = false; setHud(false); startDemo(); if (firstPlay()) startChoose(true); }   // はじめての人は「はじめる」を挟まず、ロゴの下ですぐ学校か会社を選ぶ
// ---------- タイトルの背景：学校と会社が交互に打ち出されて街を壊すループ ----------
// 工場地帯で、誘爆が派手に連鎖する打ち方（試し打ちで壊れた数が多かったもの）を交互に流す
const DEMO = { course: 5, shots: [ // [キャラ, 角度（自宅方向からのずれ）, 回転]
  ['school', 0, -0.6], ['company', 0.3, 0], ['school', 0.25, -0.6], ['company', 0, 0]] };
function setBodyChar(c) {
  if (school) school.root.removeFromParent();
  profile = PROFILES[c]; S.flip = 0;
  school = c === 'company' ? buildCompany() : buildSchool(); S.root.add(school.root);
  const st = C.def.start; body = makeBody(profile, st.x, st.z, st.a); body.y = C.world.height(st.x, st.z);
}
function startDemo() {
  S.mode = 'demo'; S.silent = true; fx.audio = null; audio.ambient(null); DEMO.run = -1; DEMO.snap = snapshot(); DEMO.char = CHAR;
  nextDemoRun();
}
function nextDemoRun() {
  DEMO.run++; const [c, da, lever] = DEMO.shots[DEMO.run % DEMO.shots.length];
  restore(DEMO.snap);
  if (c !== DEMO.char) { setBodyChar(c); DEMO.char = c; }
  const st = C.def.start; Object.assign(body, makeBody(profile, st.x, st.z, st.a)); body.y = C.world.height(st.x, st.z);
  const yaw = yawToHome() + da;
  const L = launchParams(profile, Math.sin(yaw), Math.cos(yaw), 1, lever);
  fx.shotId++;
  body.vx = L.vx; body.vz = L.vz; body.w = L.w; body.moving = true; body.still = 0; body.t = 0; body.shotOri = body.ori || 0;
  S.shotSteps = 0; S.acc = 0; DEMO.t = 0; DEMO.end = 0;
  S.yaw = S.yawT = yaw; S.pan.set(0, 0); S.zoom = 1;
  { const fx_ = Math.sin(yaw), fz_ = Math.cos(yaw), lx = body.x - fx_ * 34, lz = body.z - fz_ * 34, dist = 125, pitch = 0.82;
    S.camPos.set(lx - fx_ * dist * Math.cos(pitch), dist * Math.sin(pitch) + body.y, lz - fz_ * dist * Math.cos(pitch)); S.camLook.set(lx, body.y, lz); S.fov = 52; }
  document.body.classList.remove('dfade');
}
function demoUpdate(dt) {
  DEMO.t += dt;
  if (fx.hitstop > 0) fx.hitstop -= dt;
  else if (!DEMO.end) {
    S.acc += dt; let n = 0;
    while (S.acc >= STEP && n++ < 10) {
      S.acc -= STEP; simStep();
      if (C.world.outOfBounds(body.x, body.z) || body.sunk || !body.moving || DEMO.t > 8.5) { DEMO.end = DEMO.t; break; }
      if (fx.hitstop > 0) { S.acc = 0; break; }
    }
  }
  const sp = Math.hypot(body.vx, body.vz);
  if (sp > 4) S.yawT = Math.atan2(body.vx, body.vz);
  S.yaw = lerpAngle(S.yaw, S.yawT, 1 - Math.exp(-1.5 * dt));
  // 学校がロゴとボタンの間（画面の上寄り）に映るよう、学校より手前を注視して後ろ上から追う
  const fx_ = Math.sin(S.yaw), fz_ = Math.cos(S.yaw), dist = 125 + Math.min(40, sp * 0.6), pitch = 0.82, by = Math.max(0, body.y) * 0.9;
  const lx = body.x - fx_ * 34, lz = body.z - fz_ * 34;
  const k = 1 - Math.exp(-4 * dt);
  S.camPos.lerp(tmpV.set(lx - fx_ * dist * Math.cos(pitch), dist * Math.sin(pitch) + by, lz - fz_ * dist * Math.cos(pitch)), k);
  S.camLook.lerp(tmpV.set(lx, by, lz), k);
  S.fov += (52 - S.fov) * k;
  scene.fog.near = 260; scene.fog.far = 760;
  applyCamera(0.6);
  // 止まって少し余韻 → 暗転して次の1打
  if (DEMO.end && DEMO.t - DEMO.end > 1.1 && !DEMO.fading) { DEMO.fading = true; document.body.classList.add('dfade'); setTimeout(() => { DEMO.fading = false; if (S.mode === 'demo') nextDemoRun(); }, 380); }
}
// ---------- はじめる：初めての時はキャラを選んで、ステージ1（チュートリアル）へ ----------
const PLAYED_KEY = 'gakko_played';
const firstPlay = () => { try { return !localStorage.getItem(PLAYED_KEY); } catch (e) { return false; } };
const markPlayed = () => { try { localStorage.setItem(PLAYED_KEY, '1'); } catch (e) { } };
// タイトル画面で最初にどこかを触った時に音を始める（ブラウザは触るまで音を出せない）。BGMはここから流れる
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => audio.init(), { once: true, capture: true });
$('startbtn').addEventListener('click', () => { audio.init(); audio.click(); if (firstPlay()) startChoose(); else { $('title').hidden = true; showStages(); } });
function startChoose(direct) {
  if (S.choosing) return;
  const logo = $('logo3d'), r0 = logo.getBoundingClientRect();
  $('title').classList.add('choosing'); $('choose').hidden = false; S.choosing = true;
  if (direct) return;   // 最初から選ぶ画面で出す時は、ロゴを動かさない
  const r1 = logo.getBoundingClientRect();
  logo.animate([{ transform: `translateY(${r0.top - r1.top}px)` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.3,0,.2,1)' });
}
function endChoose() { $('title').classList.remove('choosing'); $('choose').hidden = true; S.choosing = false; }
function pickChar(c) {
  audio.init(); audio.click();
  CHAR = c; try { localStorage.setItem(CHAR_KEY, CHAR); } catch (e) { }
  $('title').hidden = true; endChoose();
  if (firstPlay()) { S.tutorial = true; markPlayed(); startCourse(0); startIntro(); } else showStages();   // 選んだ時点で「遊んだ」扱い（途中で閉じても、次はステージ選択から）
}
addEventListener('pickchar', (e) => pickChar(e.detail));
for (const b of document.querySelectorAll('.pv')) b.addEventListener('click', () => pickChar(b.dataset.c));
// キャラ選びの画面：学校と会社のモデルを回して見せる（本体の描画の上に、ボタンの場所だけ重ねて描く）
const pv = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(28, 1, 1, 600), models: null };
pv.scene.add(new THREE.HemisphereLight(0xffffff, 0x8f8467, 1.7));
{ const dl = new THREE.DirectionalLight(0xfff4e0, 2.2); dl.position.set(40, 70, 50); pv.scene.add(dl); }
function renderPreview(dt) {
  if (!S.choosing) return;
  if (!pv.models) { pv.models = { school: buildSchool(), company: buildCompany() }; for (const k in pv.models) pv.scene.add(pv.models[k].root); }
  const size = renderer.getSize(new THREE.Vector2()), kx = size.x / innerWidth, ky = size.y / innerHeight;
  renderer.autoClear = false; renderer.setScissorTest(true);
  for (const c of ['school', 'company']) {
    const r = $('pv-' + c).getBoundingClientRect(); if (r.width < 4) continue;
    for (const k in pv.models) pv.models[k].root.visible = k === c;
    const m = pv.models[c].root; m.rotation.y += dt * 0.9;
    const x = r.left * kx, y = (innerHeight - r.bottom) * ky, w = r.width * kx, h = r.height * ky;
    renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
    renderer.setClearColor(c === 'company' ? 0x16243a : 0x3a1a1a, 1); renderer.clear(true, true, false);
    const ty = c === 'company' ? 14 : 6, dist = c === 'company' ? 84 : 62;
    pv.cam.aspect = w / h; pv.cam.position.set(0, ty + dist * 0.42, dist); pv.cam.lookAt(0, ty, 0); pv.cam.updateProjectionMatrix();
    renderer.render(pv.scene, pv.cam);
  }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, size.x, size.y); renderer.autoClear = true; renderer.setClearColor(0x000000, 1);
}
// ---------- 初めてのプレイ：かんたんなチュートリアル（ガソスタ → ジャンプ台 → 打ち方） ----------
const TUT = [
  { at: null, home: true, text: () => W('<b>遊び方</b>行きたくない？なら学校に来てもらおう。学校をはじき飛ばして、寝ているキミの家まで届けよう。少ない打数ほど★が増える') },
  { at: null, text: () => W('<b>打ち方</b>学校をつかんで、引っぱって離す。引っぱった反対の方へ飛ぶ。強く引くほど遠くまで。') + (CHAR === 'company' ? '会社は1打ごとに「立ち」と「横倒し」が入れ替わる' : '端をつかむと回転がかかって曲がる') },
  { at: () => C.def.gas && C.def.gas[0], text: () => '<b>ガソリンスタンド</b>ぶつけると大爆発。爆風に乗って一気に飛ぶ' },
  { at: () => { const r = C.def.ramps && C.def.ramps[0]; return r && { x: r.x + r.dx * r.len / 2, z: r.z + r.dz * r.len / 2 }; }, text: () => '<b>ジャンプ台</b>乗り上げると大ジャンプ。家の上も飛び越える' },
  { at: null, text: () => '<b>あとは自由に</b>ステージごとの仕掛けを使いこなして、少ない打数で家に届けよう！' },
];
// 破壊者モードのはじめて：かんたんな説明
const DTUT = [
  { at: null, home: true, text: () => W('<b>破壊モード</b>夜の町を、決められた打数以内に家まで届けよう（ステージごとに違う。左上に表示）。たどり着くまでに壊した金額が記録になる。届かなければ失敗') },
  { at: null, text: () => '<b>超パワー</b>引っぱっている間、ゲージの中を青いバーが上へ走る。バーと同じ強さで離すと威力アップ。上で合わせるほど強い' },
  { at: () => { const o = C.movers.find((m) => m.kind === 'lorry'); return o && { x: o.x, z: o.z }; }, text: () => '<b>タンクローリー</b>ぶつけると大爆発。車が走っていた向きへ吹っ飛ぶ' },
  { at: null, text: () => '<b>町は電線で囲まれている</b>外周の高圧線は雷つき。当たると2倍の力で弾き返され、周りに衝撃波が出る。沈んだり場外になったりしても、壊した物はそのまま' },
];
const tutList = () => S.dtut ? DTUT : TUT;
S.tut = -1;
function tutShow(i) {
  const L = tutList(); S.tut = i; const st = L[i];
  $('tut').hidden = false; $('tuttext').innerHTML = st.text(); $('tutnext').textContent = i < L.length - 1 ? 'つぎへ' : 'やってみる';
  $('aimhint').hidden = true;
  const p = st.home ? { x: C.def.home.x, z: C.def.home.z } : st.at && st.at();
  if (p && !st.home) S.pan.set(p.x - body.x, p.z - body.z); else S.pan.set(0, 0);
  S.tutP = p || null;
  $('tutskip').hidden = true;
}
// はじめて遊ぶ時：まず「遊び方を見ますか？」と聞く
function tutAsk() {
  S.tut = -2; $('tut').hidden = false; $('aimhint').hidden = true;
  $('tuttext').innerHTML = S.dtut ? '<b>破壊モードの遊び方を見ますか？</b>いつもと違うところを、かんたんに説明します' : '<b>遊び方を見ますか？</b>はじめての方は、30秒ほどで分かる説明があります';
  $('tutnext').textContent = S.dtut ? 'はい' : '見る'; $('tutskip').textContent = S.dtut ? 'いいえ' : '見ないで始める'; $('tutskip').hidden = false;
}
function tutEnd() { if (S.dtut) { S.dtut = false; try { localStorage.setItem('gakko_dtut_seen', '1'); } catch (e) { } } $('tut').hidden = true; $('tutmark').hidden = true; $('tutskip').hidden = true; S.tut = -1; S.tutorial = false; S.tutP = null; S.pan.set(0, 0); markPlayed(); $('aimhint').hidden = false; }
$('tutskip').addEventListener('click', () => { audio.click(); tutEnd(); });
$('tutnext').addEventListener('click', () => { audio.play('ui_next', 0.6, 1, 0);
  audio.click();
  if (S.tut === -2) { tutShow(0); return; }
  if (S.tut < tutList().length - 1) { tutShow(S.tut + 1); return; }
  tutEnd();
});
function drawTutMark() {
  const el = $('tutmark');
  if (S.tut < 0 || !S.tutP) { el.hidden = true; return; }
  const p = tmpV.set(S.tutP.x, C.world.height(S.tutP.x, S.tutP.z) + 6, S.tutP.z).project(camera);
  el.hidden = p.z > 1; el.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - p.y) / 2 * innerHeight).toFixed(1)}px)`;
}
// ---------- ステージ選択と最短記録（この端末に保存） ----------
const BEST_KEY = 'gakko_best_v3';
function loadBest() { try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}') || {}; } catch (e) { return {}; } }
function saveBest(b) { try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) { } }
// 星の線（コースごと）：[星3, 星2, 星1] の打数。星3は工夫すれば取れる、星2は普通に遊べば取れる線
const STAR_LINES = { 1: [3, 6, 10], 2: [4, 7, 10], 3: [4, 7, 10], 4: [4, 7, 10], 5: [4, 7, 12], 6: [4, 7, 10], 7: [5, 8, 12], 8: [4, 7, 10], 9: [4, 7, 10], 10: [5, 8, 12] };
const starLine = (id) => STAR_LINES[id] || [3, 6, 10];
// ---------- 破壊者モード（裏ステージ）：全コースをクリアすると解放。10打以内に、どれだけ壊してゴールできるか ----------
const DBEST_KEY = 'gakko_dbest_v1', DMODE_KEY = 'gakko_destroy_on';
// 破壊者モードの打数制限（ステージごと）：マップの広さに合わせて、寄り道して壊す余裕をたっぷり
const D_LIMITS = { 1: 10, 2: 13, 3: 15, 4: 14, 5: 14, 6: 11, 7: 14, 8: 15, 9: 14, 10: 20 };   // マップが広いほど多め（大都会は20打）
const dLimit = () => (C && D_LIMITS[C.def.id]) || 10;
function loadDBest() { try { return JSON.parse(localStorage.getItem(DBEST_KEY) || '{}') || {}; } catch (e) { return {}; } }
function saveDBest(b) { try { localStorage.setItem(DBEST_KEY, JSON.stringify(b)); } catch (e) { } }
const FORCE_D = !!window.FORCE_DESTROY;   // お試し版のページ：はじめから破壊者モード
const STAR_KEY = 'gakko_stars_v1';
const totalStars = () => Object.values(loadStars()).reduce((a, v) => a + (Number(v) || 0), 0);
const D_STARS = 0;
const allCleared = () => true;   // 破壊モードは最初から選べる（以前は★10個で解放）
S.destroy = FORCE_D || (() => { try { return allCleared() && localStorage.getItem(DMODE_KEY) === '1'; } catch (e) { return false; } })();
function loadStars() { try { return JSON.parse(localStorage.getItem(STAR_KEY) || '{}') || {}; } catch (e) { return {}; } }
function saveStars(b) { try { localStorage.setItem(STAR_KEY, JSON.stringify(b)); } catch (e) { } }
// ステージの開放に必要なスター（学校と会社の合計、最大60）
const UNLOCK = [0, 1, 3, 5, 7, 9, 12, 14, 17, 20];
let lockTimer = 0;
function lockMsg(t) { audio.play('ui_locked', 0.6, 1, 0); const el = $('locktoast'); el.textContent = t; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(lockTimer); lockTimer = setTimeout(() => el.classList.remove('on'), 1800); }
function showStages() {
  if (S.mode !== 'demo') S.mode = 'title'; setHud(false); $('result').hidden = true; $('stages').hidden = false;
  const best = loadBest();
  const stars = loadStars();
  const total = totalStars();
  { let seen = 0; try { seen = Number(localStorage.getItem('gakko_seen_unlock') || 0); } catch (e) { }
    const nOpen = UNLOCK.filter((u) => total >= u).length; if (seen && nOpen > seen) { audio.play('unlock', 0.6, 1, 0, 0.95); showStages.fresh = [seen, nOpen]; } else showStages.fresh = null;
    try { localStorage.setItem('gakko_seen_unlock', String(nOpen)); } catch (e) { } }
  audio.ambient(null);
  $('startotal').innerHTML = `<i>★</i><b>${total}</b><small>/ 60</small>`;
  const unlockedD = allCleared(); if (!unlockedD) S.destroy = false;
  $('dbtn').hidden = false; $('dbtn').classList.toggle('locked', !unlockedD); $('dbtn').classList.toggle('on', !!S.destroy); document.body.classList.toggle('destroy', !!S.destroy);
  const dbest = loadDBest();
  $('stagelist').innerHTML = COURSES.map((c, i) => {
    const need = UNLOCK[i] || 0;
    if (total < need && !S.destroy) return `<button class="stage locked" data-i="${i}" data-need="${need}"><span class="no">${i + 1}</span><span class="tx"><b>？？？</b><span><i>★</i>${need}個で開放</span></span><span class="bs"><i class="lock" aria-label="未開放"></i></span><i class="chev" aria-hidden="true"></i></button>`;
    const b = best[bestId(c.id)], n = stars[bestId(c.id)] || 0, fr = showStages.fresh, isNew = fr && i >= fr[0] && i < fr[1];
    if (S.destroy) { const d = dbest[bestId(c.id)]; return `<button class="stage${d ? ' done' : ''}" data-i="${i}"><span class="no">${i + 1}</span><span class="tx"><b>${c.name}<span class="st" aria-hidden="true">☆☆☆</span></b><span>${c.sub}</span></span><span class="bs">${d ? `<small class="lb">最高</small><b class="yen">${yenH(d)}</b>` : '<b class="none">未挑戦</b>'}</span><i class="chev" aria-hidden="true"></i></button>`; }
    const veil = isNew ? `<span class="veil" aria-hidden="true"><span class="no">${i + 1}</span><b>？？？</b><i class="lock"></i></span>` : '';
    const st = `<span class="st" aria-label="星${n}つ">${'<i>★</i>'.repeat(n)}${'☆'.repeat(3 - n)}</span>`;
    return `<button class="stage${b ? ' done' : ''}${n === 3 ? ' ace' : ''}${isNew ? ' fresh' : ''}" data-i="${i}">${veil}<span class="no">${i + 1}</span><span class="tx"><b>${c.name}${st}</b><span>${c.sub}</span></span><span class="bs">${b ? `<small class="lb">最短</small><b>${b}<small>打</small></b>` : `<b class="none">未クリア</b>`}</span><i class="chev" aria-hidden="true"></i></button>`;
  }).join('');
  for (const b of document.querySelectorAll('#charsel button')) b.classList.toggle('on', b.dataset.c === CHAR);
  $('charnote').innerHTML = '<b>動き：</b>' + (CHAR === 'company'
    ? '1打ごとに「立ち」と「横倒し」が入れ替わる。立ちは力が強いが小さい家につまずく。横倒しはすべって曲がれる。'
    : 'まっすぐ速くすべる。端をつかむと回転がかかって少し曲がり、壊す力も上がる。速さで勝負する素直なタイプ。');
  { const fe = $('stagelist').querySelector('.fresh'); if (fe) setTimeout(() => fe.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50); }
  for (const el of $('stagelist').querySelectorAll('.stage')) el.addEventListener('click', () => {
    if (!el.classList.contains('locked')) audio.click();
    if (el.classList.contains('locked')) { lockMsg(`あと${Number(el.dataset.need) - totalStars()}個スターを集めてください`); return; }
    $('stages').hidden = true;
    const i = Number(el.dataset.i);
    startCourse(i); startIntro();
  });
}
for (const b of document.querySelectorAll('#charsel button')) b.addEventListener('click', () => { if (!audio.uiPlay('ui_toggle', 0.6, 1, 0)) audio.click(); CHAR = b.dataset.c; try { localStorage.setItem(CHAR_KEY, CHAR); } catch (e) { } showStages(); });
// 打って動いている最中・沈んでいる最中でも、やり直し・ステージ選択はできる
const CAN_LEAVE = ['aim', 'settle', 'moving', 'sinking'];
function stopShot() { audio.scrape(0); audio.air(false); $('speedlines').style.opacity = 0; fx.hitstop = 0; S.acc = 0; S.wacc = 0; }
$('menu').addEventListener('click', () => { audio.click(); if (CAN_LEAVE.includes(S.mode)) { stopShot(); showStages(); } });
$('dbtn').addEventListener('click', () => { if (!allCleared()) { lockMsg(`破壊者モードはスター${D_STARS}個で解放（あと${D_STARS - totalStars()}個）`); return; } S.destroy = !S.destroy; try { localStorage.setItem(DMODE_KEY, S.destroy ? '1' : '0'); } catch (e) { } audio.play(S.destroy ? 'explosion_small' : 'ui_toggle', 0.7, S.destroy ? 0.8 : 1, 0); showStages(); });
// ---------- 設定（右上の歯車）：音・画面・遊び方・テクニック。この端末に保存 ----------
const SET_KEY = 'gakko_settings';
const SET = Object.assign({ snd: 1, bgm: 2, shake: 1, q: 1, shadow: 1 }, (() => { try { return JSON.parse(localStorage.getItem(SET_KEY) || '{}') || {}; } catch (e) { return {}; } })());
if (SET.vol === undefined) SET.vol = SET.snd === 0 ? 0 : 2;   // 以前の「音 ON/OFF」から引き継ぐ
for (const [k, v] of [['se', 2], ['uis', 1], ['flash', 0]]) if (SET[k] === undefined) SET[k] = v;
function applySettings(first) {
  audio.setVol([0, 0.5, 1][SET.vol] ?? 1); audio.setBgm([0, 0.45, 1][SET.bgm] ?? 1); audio.setSfx([0, 0.5, 1][SET.se] ?? 1); audio.setUi(SET.uis ? 1 : 0);
  if (!RES_Q) { const h = [300, 400, 560][SET.q] ?? 400; if (h !== RES_H) { RES_H = h; resize(); } }
  if (sun.castShadow !== !!SET.shadow) { sun.castShadow = !!SET.shadow; scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
  for (const seg of document.querySelectorAll('#settings .seg[data-k]')) for (const b of seg.children) b.classList.toggle('on', String(SET[seg.dataset.k]) === b.dataset.v);
}
function openSettings() {
  audio.init(); audio.click();
  const inPlay = document.body.classList.contains('playing') && $('stages').hidden && $('result').hidden;
  $('tutagain').hidden = !(inPlay && S.mode === 'aim');
  for (const b of document.querySelectorAll('#settings .inplay')) b.hidden = !inPlay;   // やり直す・ステージ選択はプレイ中だけ
  $('setclose').textContent = inPlay ? 'ゲームにもどる' : 'もどる'; wipeArm(false);
  for (const t of document.querySelectorAll('#settabs button')) t.classList.toggle('on', t.dataset.t === 'cfg');
  for (const pn of document.querySelectorAll('#settings .setpane')) pn.hidden = pn.dataset.p !== 'cfg';
  $('settings').hidden = false;
}
for (const seg of document.querySelectorAll('#settings .seg[data-k]')) seg.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  SET[seg.dataset.k] = Number(b.dataset.v); try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (er) { }
  audio.init(); applySettings(); audio.click();
});
for (const t of document.querySelectorAll('#settabs button')) t.addEventListener('click', () => {
  audio.click();
  for (const u of document.querySelectorAll('#settabs button')) u.classList.toggle('on', u === t);
  for (const pn of document.querySelectorAll('#settings .setpane')) pn.hidden = pn.dataset.p !== t.dataset.t;
  $('setbody').scrollTop = 0;
});
$('gear').addEventListener('click', openSettings); $('sgear').addEventListener('click', openSettings);
$('retry').addEventListener('click', () => { $('settings').hidden = true; }); $('menu').addEventListener('click', () => { $('settings').hidden = true; });
{ // 全画面（PCだけ表示）
  const fs = $('fsSeg'), sync = () => { for (const b of fs.children) b.classList.toggle('on', b.dataset.f === (document.fullscreenElement ? '1' : '0')); };
  if (!document.documentElement.requestFullscreen) fs.closest('.srow').remove();
  else { sync(); document.addEventListener('fullscreenchange', sync); fs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; audio.click(); const on = b.dataset.f === '1'; if (on !== !!document.fullscreenElement) (on ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => { }); }); }
}
// タイトルへ：今の打ちを止めて、タイトル画面（昼の町のデモ）に戻る
$('totitle').addEventListener('click', () => {
  audio.click(); $('settings').hidden = true;
  stopShot(); $('stages').hidden = true; $('result').hidden = true; setHud(false); $('tut').hidden = true; $('aimhint').hidden = true; hideGuide();
  if (S.success) { S.success.parts.forEach(dropBubble); S.success = null; }
  { const d = S.destroy; S.destroy = false; startCourse(DEMO.course); S.destroy = d; }
  showTitle();
});
// データを消す：1回目で確かめる表示に変わり、3秒以内にもう1回押すと、記録・設定をすべて消して最初からにする
let wipeT = 0;
function wipeArm(on) { const b = $('wipe'); b.classList.toggle('armed', on); b.textContent = on ? 'もう一度押すと、記録と設定がすべて消えます' : 'データを消す'; clearTimeout(wipeT); if (on) wipeT = setTimeout(() => wipeArm(false), 3000); }
$('wipe').addEventListener('click', () => {
  audio.click();
  if (!$('wipe').classList.contains('armed')) { wipeArm(true); return; }
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('gakko_')) localStorage.removeItem(k); } catch (e) { }
  location.reload();
});
$('setclose').addEventListener('click', () => { audio.click(); $('settings').hidden = true; });
$('settings').addEventListener('click', (e) => { if (e.target === $('settings')) $('settings').hidden = true; });
$('tutagain').addEventListener('click', () => { $('settings').hidden = true; S.dtut = !!S.destroy; tutShow(0); });
applySettings(true);
// 遊んでいる間だけ右上に歯車を出す（ステージ選択の時は、カードの左上の歯車）
setInterval(() => { const g = $('gear'), v = document.body.classList.contains('playing') && $('stages').hidden && $('result').hidden && $('settings').hidden && $('sharebox').hidden; if (g.hidden === v) g.hidden = !v; }, 200);
$('recenter').addEventListener('click', () => { S.pan.set(0, 0); S.zoom = 1; if (S.rotated) { S.yawT = yawToHome(); S.rotated = false; } $('recenter').hidden = true; });
const updRecenter = () => { $('recenter').hidden = S.pan.length() < 4 && S.zoom < 1.05 && !S.rotated; };
$('retry').addEventListener('click', () => { audio.click(); if (CAN_LEAVE.includes(S.mode)) { stopShot(); startCourse(S.course); S.mode = 'aim'; setHud(true); S.yaw = S.yawT = yawToHome(); const t = playTargetPos(); S.camPos.copy(t.pos); S.camLook.copy(t.look); updateHud(); } });
$('again').addEventListener('click', () => { audio.click(); $('result').hidden = true; startCourse(S.course); startIntro(); });
$('tostages').addEventListener('click', () => { audio.click(); showStages(); });
$('skip').addEventListener('click', () => skipCinematic());
function setHud(v) { document.body.classList.toggle('playing', v); }
function callout(text, sub = '', big = false, small = false) {
  if (S.mode === 'replay' && !big) return;
  const el = document.createElement('div'); el.className = 'callout' + (big ? ' big' : '') + (small ? ' small' : '');
  el.innerHTML = `<b>${text}</b>${sub ? `<small>${sub}</small>` : ''}`;
  $('callouts').appendChild(el); setTimeout(() => el.remove(), big ? 2200 : 1300);
  while ($('callouts').children.length > 4) $('callouts').firstChild.remove();
}
const yenH = (man) => { const y = yen(man), m = y.match(/^(.*?)(億円|万円)$/); return m ? `${m[1]}<small class="u">${m[2]}</small>` : y; };   // 数字と単位を分けて、単位は日本語の字体で
const yen = (man) => man >= 10000 ? (man / 10000).toFixed(man >= 100000 ? 0 : 1) + '億円' : Math.round(man).toLocaleString() + '万円';
// 枠からはみ出す時だけ、文字を1pxずつ小さくして収める
// 超パワーの成功：離した時の引っぱりの強さと、バーの高さの差が7%以内（見た目のバーの位置どおりに判定する）
const zTol = () => 0.07;
function fitText(el, max, min) { el.style.fontSize = max + 'px'; for (let f = max; f > min && el.scrollWidth > el.clientWidth + 0.5; f--) el.style.fontSize = (f - 1) + 'px'; }
function updateHud() {
  $('strokes').innerHTML = S.destroy ? `${S.strokes}<small>/${dLimit()}</small>` : S.strokes;
  $('strokes').classList.toggle('warn', !!S.destroy && dLimit() - S.strokes <= 3);   // 破壊者モードで残り3打以下は赤く
  const g = gatePos(body);
  const d = Math.hypot(g.x - C.door.x, g.z - C.door.z);
  $('dist').textContent = Math.max(0, Math.round(d)) + 'm';
  const dt = yen(S.damage); if ($('damage').textContent !== dt) { $('damage').textContent = dt; fitText($('damage'), 20, 11); }   // 桁が増えても見切れないよう、長い金額は文字を小さく
}

// ---------- 学校の見た目 ----------
const slopeT = { x: 0, z: 0 };
// 会社の見た目：辺を軸に前へ倒れる（物理の roll の状態から姿勢を計算）
// 実際の建物の箱の辺の上の点を地面と比べ、めり込んでいたらその分だけ持ち上げる（最後の保険）
const _gv = new THREE.Vector3(), _gb = new THREE.Box3();
function groundFix(r) {
  const B = lbox(r), worst = lieWorst(r, B);
  if (worst > B.tol) r.position.y += worst - B.tol;
}
function lbox(r) {
  if (!r.userData.lbox) {
    const p = r.position.clone(), q = r.quaternion.clone(); r.position.set(0, 0, 0); r.quaternion.identity(); r.updateMatrixWorld(true);
    // 建物の頂点を1m刻みに間引いて、外側の点だけ取っておく（地面との当たりを調べる用）
    _gb.makeEmpty(); r.traverse((m) => { if (m.isMesh && m.visible) _gb.expandByObject(m); });
    const box = _gb.clone(), seen = new Map(), v = new THREE.Vector3();
    r.traverse((m) => { if (!m.isMesh || !m.visible) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const k = Math.round(v.x) + ',' + Math.round(v.y) + ',' + Math.round(v.z); if (!seen.has(k)) seen.set(k, v.clone()); } });
    box.pts = [...seen.values()];
    // 平らな地面に寝かせた時に、もともと地面の下に入っている深さ（根こそぎの土台の出っぱり）。ここまでは埋まっていてよい
    { const R = profile.roll, o = new THREE.Object3D(); o.position.set(0, R.D / 2, -R.cy); o.rotation.set(-Math.PI / 2, 0, 0, 'YXZ'); o.updateMatrix(); let m = 0; for (const p of box.pts) m = Math.max(m, -v.copy(p).applyMatrix4(o.matrix).y); box.tol = Math.max(0.4, m); }
    r.userData.lbox = box;
    r.position.copy(p); r.quaternion.copy(q); r.updateMatrixWorld(true);
  }
  return r.userData.lbox;
}
// 横倒しの会社を坂に寝かせる傾き：いくつかの傾きで実際の箱を地面に当て、いちばん低く収まる傾きを選ぶ
const _lo = new THREE.Object3D(), _lfC = { k: '', v: null };
function lieWorst(o, B) {
  const W = C.world; o.updateMatrix(); let worst = -1e9;
  for (const p of B.pts) { _gv.copy(p).applyMatrix4(o.matrix); const d = W.height(_gv.x, _gv.z, _gv.y + 1) - _gv.y; if (d > worst) worst = d; }
  return worst;
}
function lieFit(x, z, y, fx, fz) {
  const key = [x.toFixed(1), z.toFixed(1), y.toFixed(1), fx.toFixed(3), fz.toFixed(3)].join();
  if (_lfC.k === key) return _lfC.v;
  const R = profile.roll, B = lbox(school.root), lc = B.getCenter(new THREE.Vector3());
  const px = x - fx * R.cy, py = y + R.D / 2, pz = z - fz * R.cy, ry = Math.atan2(-fx, -fz);
  _lo.position.set(px, py, pz); _lo.rotation.set(-Math.PI / 2, ry, 0, 'YXZ'); _lo.updateMatrix();
  const c0 = lc.clone().applyMatrix4(_lo.matrix);
  let best = null;
  for (let k = -8; k <= 8; k++) {
    const sl = k * 0.075;
    // 建物の真ん中を軸に傾ける（根もとを軸にすると端が坂に刺さる）
    _lo.position.set(px, py, pz); _lo.rotation.set(-Math.PI / 2 + sl, ry, 0, 'YXZ'); _lo.updateMatrix();
    const c1 = lc.clone().applyMatrix4(_lo.matrix), ox = c0.x - c1.x, oy = c0.y - c1.y, oz = c0.z - c1.z;
    _lo.position.set(px + ox, py + oy, pz + oz);
    const lift = Math.max(0, lieWorst(_lo, B) - B.tol), cost = lift + Math.abs(sl) * 0.6;
    if (!best || cost < best.cost) best = { cost, sl, lift, ox, oy, oz };
  }
  _lfC.k = key; _lfC.v = best; return best;
}
function lieT() { return S.lieT || (S.lieT = { sl: 0, lift: 0, ox: 0, oy: 0, oz: 0 }); }
function placeRoller() {
  const R = profile.roll, b = body, adv = (R.H + R.D) / 2, r = school.root;
  school.tilt.rotation.set(0, 0, 0); school.tilt.position.y = 0;
  if (school.flipper) school.flipper.quaternion.identity();
  if (b.tp > 0) { // 前の辺を軸に倒れ込む途中
    const hx = b.hx, hz = b.hz, p = b.ra || 0, d = p * Math.PI / 2, L0 = R.D, h0 = R.H, vs = -L0 / 2, vy = h0 / 2;
    const cs = L0 / 2 + (vs * Math.cos(d) + vy * Math.sin(d)), cy = -vs * Math.sin(d) + vy * Math.cos(d);
    const os = cs - Math.sin(d) * R.cy, oyy = cy - Math.cos(d) * R.cy;
    // 倒れきった時の地面へのなじませ方に、倒れながら少しずつ寄せる
    const e = p * p, F = lieFit(b.tx + hx * adv, b.tz + hz * adv, b.y, hx, hz);
    const lt = lieT(); lt.sl = F.sl * e; lt.lift = F.lift * e; lt.ox = F.ox * e; lt.oy = F.oy * e; lt.oz = F.oz * e;
    r.position.set(b.tx + hx * os + lt.ox, b.y + oyy + lt.lift + lt.oy, b.tz + hz * os + lt.oz);
    r.rotation.set(-d + lt.sl, Math.atan2(-hx, -hz), 0, 'YXZ'); if (!b.air) groundFix(r); return;
  }
  // それ以外は建物の真ん中を軸に回す：th＝0 立ち、π/2 横倒し
  let th, fx = Math.sin(b.a), fz = -Math.cos(b.a), hop = 0;
  if (b.tripping) { // 前の辺を軸に倒れる（建物の真ん中は前へ流れていき、着地の瞬間に物理の位置と一致）
    const d = (b.flipP || 0) * Math.PI / 2, hx = b.hx, hz = b.hz, L0 = R.D, h0 = R.H, vs = -L0 / 2, vy = h0 / 2, back = adv * (b.flipP || 0);
    const cs = L0 / 2 + (vs * Math.cos(d) + vy * Math.sin(d)), cy = -vs * Math.sin(d) + vy * Math.cos(d);
    const os = cs - Math.sin(d) * R.cy - back, oyy = cy - Math.cos(d) * R.cy;
    r.position.set(b.x + hx * os, b.y + oyy, b.z + hz * os);
    r.rotation.set(-d, Math.atan2(-hx, -hz), 0, 'YXZ'); return;
  }
  else if (b.rp > 0) { const u = b.rp; th = (1 - u * u * (3 - 2 * u)) * Math.PI / 2; hop = Math.sin(u * Math.PI) * 3; }
  else th = b.ori === 1 ? Math.PI / 2 : 0;
  const hc = R.D / 2 + (R.cy - R.D / 2) * Math.cos(th) + hop;   // 建物の中心の高さ
  // 横倒しで坂や段に乗った時：長い向きの両端の地面の高さに合わせて傾け、へこんだ所では持ち上げる（地面に埋まらないように）
  let sl = 0, lift = 0, ox = 0, oy = 0, oz = 0;
  const ly = Math.sin(th);
  if (ly > 0.01 && !b.air && C) { const f = lieFit(b.x, b.z, b.y, fx, fz); sl = f.sl * ly; lift = f.lift * ly; ox = f.ox * ly; oy = f.oy * ly; oz = f.oz * ly; }
  const lt = lieT();
  // 崖からずり落ちた時など、物理の位置が一気に動いたら、見た目はするっと滑らせる
  if (b.slideJ) { lt.jx = (lt.jx || 0) + b.slideJ[0]; lt.jz = (lt.jz || 0) + b.slideJ[1]; lt.jy = (lt.jy || 0) + b.slideJ[2]; b.slideJ = null; }
  lt.jx = (lt.jx || 0) * 0.9; lt.jz = (lt.jz || 0) * 0.9; lt.jy = (lt.jy || 0) * 0.9;
  ox += lt.jx; oz += lt.jz; oy += lt.jy;
  lt.sl += (sl - lt.sl) * 0.3; lt.lift += (lift - lt.lift) * 0.3; lt.ox += (ox - lt.ox) * 0.3; lt.oy += (oy - lt.oy) * 0.3; lt.oz += (oz - lt.oz) * 0.3;
  r.position.set(b.x - fx * Math.sin(th) * R.cy + lt.ox, b.y + hc - Math.cos(th) * R.cy + lt.lift + lt.oy, b.z - fz * Math.sin(th) * R.cy + lt.oz);
  r.rotation.set(-th + lt.sl, Math.atan2(-fx, -fz), 0, 'YXZ');
  if (!b.air && !b.tripping && ly > 0.3) groundFix(r);
}
function placeSchool() {
  if (profile.roll) { placeRoller(); return; }
  school.root.position.set(body.x, body.y, body.z);
  school.root.rotation.y = -body.a;
  // 地面の傾きに合わせる（空中では機首を少し振る）
  let sx = 0, sz = 0;
  if (!body.air && C) { const [gx, gz] = C.world.grad(body.x, body.z), c = Math.cos(body.a), s = Math.sin(body.a); sx = Math.atan(gx * c + gz * s); sz = -Math.atan(-gx * s + gz * c); }
  else if (body.air) { sz = slopeT.z; sx = slopeT.x; }
  slopeT.x += (sx - slopeT.x) * 0.25; slopeT.z += (sz - slopeT.z) * 0.25;
  const t = S.tilt;
  if (S.mode !== 'sinking') school.tilt.rotation.set(t.x + slopeT.z, 0, t.z + slopeT.x); school.tilt.position.y = t.y;
  if (school.flipper) { // 会社：空中では縦にくるくる回り、着地したらまっすぐに戻る
    const now = performance.now() / 1000, dt = Math.min(0.05, now - (S.flipT || now)); S.flipT = now;
    const spd = Math.hypot(body.vx, body.vz);
    if (body.air && body.tumble && spd > 8) {
      // 進む向きに向かって前転：上側が進行方向へ倒れ込む軸（建物の向きに合わせてローカルに直す）
      if (!S.flipAxis || !S.flipping) { const [lx, lz] = toLocal(body, body.x + body.vx, body.z + body.vz), L = Math.hypot(lx, lz) || 1; S.flipAxis = new THREE.Vector3(lz / L, 0, -lx / L); S.flipping = true; }
      S.flip += dt * (5 + spd * 0.05);
    } else { S.flipping = false; const tgt = Math.round(S.flip / (Math.PI * 2)) * Math.PI * 2; S.flip += (tgt - S.flip) * Math.min(1, dt * 10); }
    if (S.flipAxis) school.flipper.quaternion.setFromAxisAngle(S.flipAxis, S.flip);
  }
}
function springTilt(dt) {
  const t = S.tilt, k = 70, d = 9;
  t.vx += (-k * t.x - d * t.vx) * dt; t.vz += (-k * t.z - d * t.vz) * dt; t.vy += (-k * 0.8 * t.y - d * t.vy) * dt;
  t.x += t.vx * dt; t.z += t.vz * dt; t.y += t.vy * dt; if (t.y < 0) { t.y = 0; t.vy = Math.abs(t.vy) * 0.2; }
  // 走行中の細かい振動
  const sp = Math.hypot(body.vx, body.vz);
  if (sp > 2 && S.mode !== 'aim') { t.x += (Math.random() - .5) * sp * 0.00012; t.z += (Math.random() - .5) * sp * 0.00012; }
}
function bumpTilt(hit, power) {
  // 当たった方向に前のめり（ローカル座標で）
  const [lx, lz] = toLocal(body, body.x - hit.nx, body.z - hit.nz);
  const p = Math.min(0.12, power * 0.004);
  S.tilt.vx += -lz * p * 12; S.tilt.vz += lx * p * 12; S.tilt.vy += Math.min(4, power * 0.12);
}

// ---------- 物理イベント ----------
const events = {
  onPad(b, p) {   // ピンクの加速板：ドン！と超加速
    fx.flash = 0.25; fx.addShake(0.9); fx.groundWave(b.x, b.z, 16, [1, 0.45, 0.75], 30);
    fx.sparks(b.x, b.y + 1, b.z, 50, -p.dx, -p.dz, 30, 1.8, 1.2);
    if (!S.silent) { audio.boost(); audio.play('launch_strong', 0.8, 1.2, 0); }
  },
  onBreak(o, hit, b) {
    S.damage += o.value || 0; S.broken++;
    const sp = hit.speed, vx = hit.vpx, vz = hit.vpz;
    const quiet = S.silent;
    if (['house', 'shop', 'apt', 'tough', 'wall', 'sky', 'mega', 'snow', 'sculpt', 'ice'].includes(o.kind)) {
      o.batch.hide(o.index);
      if (C.world.bigFall && (o.kind === 'sky' || o.kind === 'mega' || ((o.kind === 'apt' || o.kind === 'tough') && (o.h || 0) >= 24)) && startFall(o, hit, b)) { if (o.crack) o.crack.visible = false; combo(o, sp); return; }
      const sf = hit.spin || 0;
      const power = Math.min(2.2, (0.45 + sp / 30) * (1 + 0.7 * sf));
      fx.shatter(o.batch.info, o.matrix, vx * (0.85 + 0.4 * sf), vz * (0.85 + 0.4 * sf), power, b.x, b.z);
      fx.addShake(0.3 + power * 0.2); if (S.t - (S.lastStop || 0) > 0.15) { fx.addHitstop(0.03); S.lastStop = S.t; }
      if (o.crack) o.crack.visible = false;
      if (o.kind === 'tough' || o.kind === 'wall' || o.kind === 'sky' || o.kind === 'sculpt') { fx.groundWave(o.x, o.z, o.kind === 'wall' ? 22 : 16, [0.78, 0.74, 0.66], 34); fx.flash = 0.2; fx.addShake(0.8); fx.addHitstop(0.16); fx.puff(o.x, 2, o.z, 18, 12, 8); if (!S.silent) audio.explosion(0.8); }
      if (!quiet) o.kind === 'ice' ? audio.play('glass', 0.8, 1.1) : (o.kind === 'tough' || o.kind === 'wall' || o.kind === 'sky' || o.kind === 'sculpt') ? audio.breakBuilding(power) : audio.breakHouse(power);
      bumpTilt(hit, sp);
      combo(o, sp);
    } else if (o.kind === 'fence') {
      if (o.homeMesh) launchMesh(o.homeMesh, vx, vz, sp);
      else {
        o.batch.hide(o.index);
        tmpC.setHex(o.color || 0xb8b7ad);
        const n = Math.max(2, Math.min(6, Math.round(Math.max(o.w, o.d) / 1.2)));
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n - 0.5;
          fx.box(o.x + (o.w > o.d ? t * o.w : 0), 0.6, o.z + (o.d > o.w ? t * o.d : 0), vx * (0.5 + Math.random() * 0.8) + (Math.random() - .5) * 4, 3 + Math.random() * 6, vz * (0.5 + Math.random() * 0.8) + (Math.random() - .5) * 4, 0.9, 0.5, 0.25 + Math.random() * 0.3, tmpC);
        }
      }
      if (!quiet && Math.random() < 0.6) audio.fence();
      if (S.combo > 0) S.comboT = Math.max(S.comboT, 0.6);
    } else if (o.kind === 'home') {
      breakHome(hit, sp);
    } else if (o.kind === 'train') {
      // 電車：車両ごと吹っ飛ぶ（進んでいた向きへ）
      launchMesh(o.mesh, o.vx * 1.3 + vx * 0.5, o.vz * 1.3 + vz * 0.5, sp + 20, 1.5);
      fx.explosion(o.x, 2, o.z, 0.9); fx.puff(o.x, 2, o.z, 14, 10, 6);
      for (let i = 0; i < 14; i++) { const s2 = 0.6 + Math.random() * 1.6; fx.box(o.x + (Math.random() - .5) * 14, 2 + Math.random() * 3, o.z + (Math.random() - .5) * 4, o.vx * 0.8 + (Math.random() - .5) * 20, 6 + Math.random() * 14, o.vz * 0.8 + (Math.random() - .5) * 20, s2, s2 * 0.4, s2, tmpC.setHex(i % 2 ? 0xe8e8e2 : 0x2f8a5a)); }
      fx.addShake(1.4); fx.addHitstop(0.14); fx.flash = 0.35;
      S.airByT = S.t; if (!S.silent) audio.hitTrain();
    } else if (o.kind === 'hw') {
      // 高架橋・橋：区画ごと崩れる（橋は片方の橋脚が折れたら、もう片方も一緒に）
      o.mesh.visible = false; if (o.piece && o.piece.piers) o.piece.piers.forEach(p => { p.alive = false; });
      fx.groundWave(o.x, o.z, 26, [0.78, 0.76, 0.7], 34); fx.puff(o.x, 6, o.z, 26, 18, 12);
      for (let i = 0; i < 30; i++) { const s2 = 1 + Math.random() * 3; fx.box(o.x + (Math.random() - .5) * 20, 4 + Math.random() * 8, o.z + (Math.random() - .5) * 20, vx * 0.5 + (Math.random() - .5) * 26, 4 + Math.random() * 12, vz * 0.5 + (Math.random() - .5) * 26, s2, s2 * 0.5, s2, tmpC.setHex(i % 3 ? 0xc6c3b9 : 0x4a4f53)); }
      fx.addShake(1.6); fx.addHitstop(0.18); fx.flash = 0.25;
      if (!S.silent) audio.bridge();
    } else if (o.kind === 'wtower') {
      // 給水塔：その場で水が爆発して、周りへあふれ出す
      o.batch.hide(o.index); waterFx('flood', o.x, o.z);
      for (let i = 0; i < 12; i++) { const s2 = 0.6 + Math.random() * 1.6; fx.box(o.x + (Math.random() - .5) * 8, 6 + Math.random() * 8, o.z + (Math.random() - .5) * 8, vx * 0.4 + (Math.random() - .5) * 16, 4 + Math.random() * 10, vz * 0.4 + (Math.random() - .5) * 16, s2, s2 * 0.5, s2, tmpC.setHex(0xd94b3c)); }
      fx.addShake(1); fx.addHitstop(0.1); if (!quiet) { audio.play('splash', 1, 0.8); audio.play('impact_sub', 0.9); audio.play('explosion_small', 0.6, 0.8); }
      combo(o, sp);
    } else if (o.kind === 'pipe') {
      // 水道工事：バリケードが飛び、水が高く吹き上がる
      o.mesh.visible = false; waterFx('geyser', o.x, o.z); S.airByT = S.t;
      fx.addShake(0.8); fx.addHitstop(0.06); if (!quiet) { audio.play('splash', 1, 1.1); audio.play('boost', 0.7, 1.2); }
      combo(o, sp);
    } else if (o.kind === 'pylon') {
      // 送電鉄塔：鉄骨が飛び散り、つながっていた電線が火花を散らして落ちる
      o.mesh.visible = false;
      fx.explosion(o.x, 20, o.z, 1.2); fx.puff(o.x, 3, o.z, 24, 14, 8); fx.groundWave(o.x, o.z, 24, [0.78, 0.76, 0.7], 30);
      for (let i = 0; i < 34; i++) { const s2 = 0.5 + Math.random() * 2.2, y = Math.random() * (o.H || 50); fx.box(o.x + (Math.random() - .5) * 8, y, o.z + (Math.random() - .5) * 8, vx * 0.5 + (Math.random() - .5) * 22, 2 + Math.random() * 12, vz * 0.5 + (Math.random() - .5) * 22, s2 * 0.4, s2 * 2, s2 * 0.4, tmpC.setHex(0xa3a8ad)); }
      for (const w of C.world.wires || []) if (w.A === o || w.B === o) for (let k = 1; k < 6; k++) { const t = k / 6, x = w.ax + w.ux * w.L * t, z = w.az + w.uz * w.L * t; fx.sparks(x, w.hEnd * 0.6, z, 10, 0, 0, 14); }
      fx.addShake(1.4); fx.addHitstop(0.14); fx.flash = 0.35;
      if (!quiet) { audio.bridge(); audio.play('hit_pole', 1, 0.6); }
      combo(o, sp);
    } else if (o.kind === 'ferris') {
      // 観覧車の支柱：折れて、車輪が外れる
      o.mesh.visible = false;
      fx.explosion(o.x, 10, o.z, 1.8); fx.puff(o.x, 3, o.z, 30, 18, 10); fx.groundWave(o.x, o.z, 34, [0.8, 0.78, 0.72], 34);
      for (let i = 0; i < 30; i++) { const s2 = 0.8 + Math.random() * 2.4; fx.box(o.x + (Math.random() - .5) * 20, 2 + Math.random() * 20, o.z + (Math.random() - .5) * 20, vx * 0.5 + (Math.random() - .5) * 24, 6 + Math.random() * 14, vz * 0.5 + (Math.random() - .5) * 24, s2, s2 * 0.5, s2, tmpC.setHex(i % 3 ? 0xeeeeea : 0xd8432e)); }
      fx.addShake(1.6); fx.addHitstop(0.18); fx.flash = 0.4;
      if (!quiet) { audio.bridge(); audio.explosion(0.9); }
      combo(o, sp);
    } else if (o.kind === 'net' || o.kind === 'golfhouse') {
      // ゴルフ練習場：ネットが破れる／打席の建物が崩れる
      o.mesh.visible = false; const house = o.kind === 'golfhouse';
      for (let i = 0; i < (house ? 26 : 16); i++) { const s2 = 0.6 + Math.random() * (house ? 2 : 1.4); fx.box(o.x + (Math.random() - .5) * 12, 1 + Math.random() * (house ? 8 : 20), o.z + (Math.random() - .5) * 12, vx * 0.7 + (Math.random() - .5) * 14, 3 + Math.random() * 8, vz * 0.7 + (Math.random() - .5) * 14, s2, house ? s2 * 0.5 : 0.15, s2, tmpC.setHex(house ? (i % 2 ? 0xe8e6df : 0x2f6a3e) : 0x5f8f5a)); }
      fx.puff(o.x, 2, o.z, house ? 16 : 6, 8, 4); fx.addShake(house ? 0.8 : 0.4); fx.addHitstop(house ? 0.08 : 0.04);
      if (!quiet) { house ? audio.breakBuilding(1) : audio.fence(); }
      combo(o, sp);
    } else if (o.kind === 'dozer' || o.kind === 'bus' || o.kind === 'mast') {
      // ブルドーザー・バス・クレーン：形ごと消して、破片と爆発
      o.mesh.visible = false; const big = o.kind === 'mast';
      fx.explosion(o.x, big ? 8 : 2, o.z, big ? 1.6 : 0.9); fx.puff(o.x, 2, o.z, big ? 24 : 12, big ? 16 : 8, 6);
      for (let i = 0; i < (big ? 30 : 14); i++) { const s2 = 0.6 + Math.random() * (big ? 2.4 : 1.4); fx.box(o.x + (Math.random() - .5) * (big ? 10 : 6), 1 + Math.random() * (big ? 20 : 3), o.z + (Math.random() - .5) * (big ? 10 : 6), vx * 0.6 + (Math.random() - .5) * 16, 6 + Math.random() * 12, vz * 0.6 + (Math.random() - .5) * 16, s2, s2 * 0.6, s2, tmpC.setHex(o.kind === 'bus' ? 0xf2f2ee : 0xf2b21c)); }
      fx.addShake(big ? 1.4 : 0.7); fx.addHitstop(big ? 0.16 : 0.06); if (big) fx.flash = 0.3;
      if (!quiet) { if (big) audio.bridge(); else audio.hitCar(); }
      combo(o, sp);
    } else if (o.kind === 'gas' || o.kind === 'ship' || o.kind === 'boat' || o.kind === 'lorry') {
      // ガソリンスタンド・タンク・船など：大爆発。学校は爆風で加速
      o.mesh.visible = false;
      const big = o.dome ? 1.9 : o.plane ? 1.7 : o.kind === 'ship' ? (o.value >= 3000000 ? 2.2 : 1.5) : o.kind === 'boat' ? 0.7 : o.kind === 'lorry' ? 1.2 : o.small ? 0.5 : 1;
      fx.explosion(o.x, 2 + (o.dome ? 10 : 0), o.z, 2.4 * big);
      if (o.dome) { fx.explosion(o.x + 8, 4, o.z - 6, 2.6); fx.explosion(o.x - 7, 6, o.z + 7, 2.6); }
      fx.smoke(o.x, 1, o.z, 7 * big);
      const cols = [0xf4f4ef, 0xd6392b, 0xe8e8e2, 0x6a7a80];
      for (let i = 0; i < 26 * big; i++) { const s = (0.8 + Math.random() * 2.2) * big; fx.box(o.x + (Math.random() - .5) * 16 * big, 2 + Math.random() * 4, o.z + (Math.random() - .5) * 12, (Math.random() - .5) * 40 + vx * 0.3, 10 + Math.random() * 22, (Math.random() - .5) * 40 + vz * 0.3, s, s * 0.3, s, tmpC.setHex(cols[i % 4])); }
      fx.addShake(1.6 * big); fx.addHitstop(0.16 * big); fx.flash = o.dome ? 1 : 0.8;
      S.airByT = S.t; if (!S.silent) { audio.boom(big); if (o.boost) audio.boost(); }
    } else {
      // 車・電柱・自販機・木：丸ごと吹っ飛ぶ
      const k = (o.kind === 'car' ? 1.15 : 1.35) * (1 + 0.5 * (hit.spin || 0));
      let batch = o.batch;
      if (o.kind === 'tree') batch = { set: (i, m) => o.batch.set(i, m, false) };
      const boom = o.kind === 'car' && (o.id % 3 === 0 || sp > 30) ? 0.45 + (o.id % 5) * 0.06 : -1;
      fx.launch(batch, o.index, o.mover ? o.matrix : o.matrix, vx * k + (Math.random() - .5) * 3, 4 + sp * 0.35 + Math.random() * 3, vz * k + (Math.random() - .5) * 3, {
        boom, h: o.h || 1,
        onBoom: (f) => { fx.explosion(f.x, f.y, f.z, 1); if (!S.silent) audio.boom(0.5); fx.smokers.push({ f, x: f.x, y: f.y, z: f.z, t: 5, max: 5, acc: 0 }); if (o.batch.tint) o.batch.tint(o.index, tmpC.setHex(0x2a2522)); S.damage += 120; },
      });
      fx.sparks(hit.x, 1, hit.z, o.kind === 'car' ? 14 : 6, vx / (sp || 1), vz / (sp || 1), 12);
      if (!quiet) { o.kind === 'car' || o.kind === 'crate' ? audio.hitCar() : audio.hitThing(o.kind === 'tree'); }
      if (o.kind === 'car' || o.kind === 'pole') { fx.addShake(0.15); fx.addHitstop(0.02); }
      combo(o, sp);
    }
  },
  onRoof(b, o, impact) { S.airByT = S.t;
    // 屋上に着地して跳ねる
    fx.puff(b.x, b.y + 0.5, b.z, 10, 8, 4); fx.addShake(Math.min(1.2, impact * 0.04)); if (impact > 10) fx.addHitstop(0.06);
    if (!S.silent) audio.thud(Math.min(1, impact * 0.04));
    if (o.hp0 && o.batch && o.batch.tint) damageTint(o);
  },
  onLand(b, impact) {
    if (impact < 4) return;
    if (impact >= 12) paddyCrater(b.x, b.z, Math.min(30, 4 + impact * 0.22));
    const p = Math.min(1.6, impact / 18);
    fx.puff(b.x, b.y + 0.5, b.z, 10 + Math.round(p * 14), 6 + p * 10, 4 + p * 3, [0.72, 0.66, 0.55], 2);
    if (impact > 9) { fx.groundWave(b.x, b.z, Math.min(90, 10 + impact * 1.2), [0.7, 0.64, 0.55], 30); if (impact > 55) { fx.flash = 0.4; fx.addShake(1.2); fx.groundWave(b.x, b.z, Math.min(110, impact), [0.95, 0.85, 0.6], 40); } fx.addHitstop(0.12); fx.flash = 0.15; for (let i = 0; i < 20; i++) fx.box(b.x + (Math.random() - .5) * 16, 0.5, b.z + (Math.random() - .5) * 12, (Math.random() - .5) * 30, 6 + Math.random() * 12, (Math.random() - .5) * 30, 0.6, 0.3, 0.6, tmpC.setHex(0x8a7d6a)); }
    fx.addShake(0.3 + p * 0.6);
    S.tilt.vy += Math.min(6, impact * 0.25);
    if (!S.silent) audio.land(p);
  },
  onSplash(b, sp) { S.airByT = S.t;
    fx.ripple(b.x, b.z, 9 + Math.min(10, sp * 0.15));
    for (let i = 0; i < 22; i++) { const a = Math.random() * 6.283, s = 3 + Math.random() * 8; fx.dust.spawn({ x: b.x + Math.cos(a) * 8, y: 0.4, z: b.z + Math.sin(a) * 6, vx: Math.cos(a) * s + b.vx * 0.3, vy: 6 + Math.random() * 9, vz: Math.sin(a) * s + b.vz * 0.3, life: 0.9 + Math.random() * 0.5, s0: 1.6, s1: 3.2, c0: [0.9, 0.96, 1], a: 0.85, drag: 1.2, grav: 18 }); }
    if (!S.silent) audio.skip();
  },
  onFlop(b, sp, rad = 17, fwd = false) { // 会社が倒れて地面を叩いた（倒れた建物の真ん中）。バターン！
    paddyCrater(b.x, b.z, Math.min(30, rad * 0.75));
    const p = Math.min(1.5, sp / 40), x = b.x, z = b.z;
    if (fwd) { // 前方へ走る衝撃波：倒れた先に土煙の帯と波紋
      const R = profile.roll;
      for (let i = 0; i < 4; i++) { const d = R.H / 2 + 6 + i * 11; fx.groundWave(x + b.hx * d, z + b.hz * d, 16 + i * 6, [0.86, 0.8, 0.68], 34); }
      for (let i = 0; i < 26; i++) { const d = R.H / 2 + Math.random() * 46, sd = (Math.random() - 0.5) * (10 + d * 0.5), px = x + b.hx * d - b.hz * sd, pz = z + b.hz * d + b.hx * sd;
        fx.dust.spawn({ x: px, y: 0.6, z: pz, vx: b.hx * (18 + Math.random() * 20), vy: 4 + Math.random() * 8, vz: b.hz * (18 + Math.random() * 20), life: 0.8 + Math.random() * 0.5, s0: 2.5, s1: 6, c0: [0.78, 0.72, 0.6], a: 0.8, drag: 2, grav: 6 }); }
      fx.addShake(0.9);
    }
    fx.addHitstop(0.06 + p * 0.05); fx.flash = 0.18;
    fx.groundWave(x, z, rad * 1.9, [0.86, 0.8, 0.68], 40);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r0 = rad * 0.6; fx.puff(x + Math.cos(a) * r0, 0.8, z + Math.sin(a) * r0, 2, 5 + p * 4, 3, [0.74, 0.68, 0.57], 1.6); }
    if (!S.silent) audio.flop(p);
    fx.puff(x, 0.5, z, 10 + Math.round(p * 12), 6 + p * 10, 4 + p * 3, [0.72, 0.66, 0.55], 2);
    fx.groundWave(x, z, 10 + sp * 0.4, [0.7, 0.64, 0.55], 26); fx.addShake(0.25 + p * 0.5);
    if (sp > 14) fx.addHitstop(0.03);
  },
  onTrip(b) { S.airByT = S.t; fx.addShake(0.35); fx.addHitstop(0.05); if (!S.silent) audio.trip(); },
  onTopple(b) { if (!S.silent) audio.topple(); },
  onRise(b) { fx.puff(b.x, 0.5, b.z, 10, 6, 3, [0.72, 0.66, 0.55], 1.5); },
  onRiseStart(b, dur) { if (!S.silent) audio.rise(dur); },
  onPit(b) { if (S.mode === 'replay') return; fx.addShake(0.5); },
  onIceBreak(b) { fx.ripple(b.x, b.z, 18, 4); fx.addShake(0.6); for (let i = 0; i < 18; i++) fx.box(b.x + (Math.random() - .5) * 16, 0.4, b.z + (Math.random() - .5) * 16, (Math.random() - .5) * 10, 3 + Math.random() * 5, (Math.random() - .5) * 10, ...((k) => [k, k * 0.3, k])(0.8 + Math.random() * 1.6), tmpC.setHex(0xdff3ff)); },
  onShove(o, hit, b) {   // クレーンの石材・ブルドーザーに当たった
    S.airByT = S.t;
    if (o.kind === 'crane') { fx.explosion(hit.x, 4, hit.z, 1.4); fx.addShake(1.3); fx.addHitstop(0.14); fx.flash = 0.35; fx.puff(hit.x, 3, hit.z, 14, 10, 6); if (!S.silent) { audio.boom(1); audio.play('impact_sub', 1); audio.play('hit_pole', 0.8, 0.7); } }
    else { fx.sparks(hit.x, 1.5, hit.z, 14, hit.nx, hit.nz, 14); fx.addShake(0.6); fx.addHitstop(0.06); if (!S.silent) audio.hitCar(); }
  },
  onSink(b) { S.sinking = 1.4; fx.ripple(b.x, b.z, 16, 4); },
  onSpring(b) { S.airByT = S.t; fx.groundWave(b.x, b.z, 8, [0.85, 0.85, 0.8], 14); if (!S.silent) audio.bump(false); },
  onWireCatch(w, b) {   // 高圧線に引っかかった：ビヨーン
    fx.sparks(b.x, b.y + 8, b.z, 12, -w.nx * b.wside, -w.nz * b.wside, 10); fx.addShake(0.4);
    if (!S.silent) { audio.play('fence', 0.9, 0.55); audio.play('charge', 0.7, 1.4); }
  },
  onWireSnap(w, b, out) {   // 弾き出された
    S.airByT = S.t; fx.addShake(0.9); fx.addHitstop(0.07); fx.flash = 0.15;
    fx.sparks(b.x, b.y + 6, b.z, 22, w.nx * (b.wside || 1), w.nz * (b.wside || 1), 18);
    fx.groundWave(b.x, b.z, 14, [0.86, 0.84, 0.78], 26);
    if (w.zap) { fx.flash = 0.6; fx.addShake(1.6); fx.groundWave(b.x, b.z, 34, [0.45, 0.7, 1], 46); fx.sparks(b.x, b.y + 10, b.z, 40, 0, 0, 26); if (!S.silent) { audio.explosion(0.7); audio.play('glass', 0.6, 1.6, 0.05); } }
    if (!S.silent) { audio.play('release_snap', 1, 0.7); audio.boost(); }
  },
  onRollStart(r) { S.airByT = S.t; S.rollCam = 1; if (!S.silent) audio.play('rise_up', 1, 0.7); },
  onRollHit() { S.airByT = S.t; fx.addShake(1); if (!S.silent) audio.play('impact_sub', 1); },
  onRollEnd(r) {   // 転がりきって、ドーンと倒れる
    fx.explosion(r.x, 6, r.z, 2.2); fx.groundWave(r.x, r.z, 60, [0.8, 0.76, 0.68], 40); fx.puff(r.x, 3, r.z, 40, 22, 12);
    fx.addShake(2); fx.addHitstop(0.2); fx.flash = 0.5;
    if (!S.silent) { audio.explosion(1); audio.bridge(); }
  },
  onWall(o, hit, b) {
    const v = -hit.vn;
    if (o.kind === 'net') {   // ネット：破れずにボヨンと跳ね返る
      if (v < 2) return;
      o.wobT = S.t; o.wobA = Math.min(4, v * 0.18) * (hit.nx * o.nrm[0] + hit.nz * o.nrm[1] > 0 ? -1 : 1);
      fx.puff(hit.x, 2, hit.z, 4, 4, 2, [0.7, 0.8, 0.65], 1.2); fx.addShake(Math.min(0.6, v * 0.02));
      if (!S.silent) audio.play('fence', Math.min(1, 0.3 + v / 30), 0.6);
      return;
    }
    if (o.kind === 'bed') {
      // 布団の手前で急停止（神のブレーキ）
      b.vx = b.vz = b.w = 0; S.bedHit = true;
      fx.puff(hit.x, 0.6, hit.z, 6, 4, 2); fx.addShake(0.4);
      if (!S.silent) audio.thud(1);
      return;
    }
    if (v < 3) return;
    // 壊れない建物：欠片と火花だけ散って跳ね返す
    const n = Math.min(14, Math.round(v / 3));
    tmpC.copy(o.batch && o.batch.info.colors ? o.batch.info.colors.wall : tmpC.setHex(0xcccccc));
    for (let i = 0; i < n; i++) fx.box(hit.x, 1 + Math.random() * 8, hit.z, hit.nx * (4 + Math.random() * 8) + (Math.random() - .5) * 6, 2 + Math.random() * 6, hit.nz * (4 + Math.random() * 8) + (Math.random() - .5) * 6, 0.5, 0.3, 0.5, tmpC);
    fx.sparks(hit.x, 1.5, hit.z, Math.round(v), hit.nx, hit.nz, 10 + v * 0.4);
    fx.puff(hit.x, 1, hit.z, 3 + Math.round(v / 6), 5, 3);
    fx.addShake(Math.min(1, v * 0.03)); fx.addHitstop(Math.min(0.08, v * 0.003));
    if (o.batch && o.batch.mesh && (o.kind === 'wall' || o.kind === 'tough' || o.kind === 'sculpt')) { wobble(o, v); damageTint(o); }
    if (!S.silent) audio.wall(v / 20);
    bumpTilt(hit, v);
  },
};
function combo(o, sp) {
  S.combo++; S.comboT = 1.4;
  if (S.silent) return;
  audio.pop(S.combo);
  if (S.combo === 5 || S.combo === 10 || S.combo === 20 || S.combo === 40) audio.play('combo_big', 0.55 + Math.min(0.35, S.combo / 60), 1 + Math.min(0.3, S.combo / 80), 0);
}
// 傷んだ建物ほど黒ずむ
function damageTint(o) {
  if (!o.hp0 || !o.batch.tint) return;
  const k = 1 - Math.max(0, o.hp) / o.hp0;
  o.batch.tint(o.index, tmpC.setRGB(1 - k * 0.3, 1 - k * 0.34, 1 - k * 0.34));
  crackFor(o, k);
}
// ヒビ：傷んだ建物に、外壁のヒビを重ねる（2段階。半分を超えると大きく割れる）
const CRACK_TEX = [1, 2].map((lv) => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  let seed = lv * 97; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const crack = (x, y, a, len, w, depth) => {
    g.strokeStyle = 'rgba(25,20,18,.95)'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < len; i++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 5; y += Math.sin(a) * 5; g.lineTo(x, y); if (depth && rnd() < 0.18) { g.stroke(); crack(x, y, a + (rnd() < 0.5 ? 0.9 : -0.9), len * 0.5, w * 0.6, depth - 1); g.beginPath(); g.moveTo(x, y); } }
    g.stroke();
  };
  const n = lv === 1 ? 5 : 9;
  for (let i = 0; i < n; i++) crack(rnd() * 128, rnd() * 128, rnd() * 6.28, lv === 1 ? 11 : 15, lv === 1 ? 3.2 : 4.6, lv);
  if (lv === 2) for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(30,24,20,.85)'; const x = rnd() * 120, y = rnd() * 120; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 6, y + 2); g.lineTo(x + 3, y + 7 + rnd() * 5); g.fill(); }   // 欠け
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
});
const CRACK_MAT = CRACK_TEX.map((t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
const NO_MAT = new THREE.MeshBasicMaterial({ visible: false });
function crackFor(o, k) {
  const lv = k < 0.2 ? 0 : k < 0.55 ? 1 : 2;
  if (!lv) { if (o.crack) o.crack.visible = false; return; }
  if (!o.crack) {
    if (o.x0 === undefined) return;
    const w = o.x1 - o.x0 + 0.3, d = o.z1 - o.z0 + 0.3, h = (o.h || 6) * 0.9, geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];   // 面ごとに、大きさに合わせて模様をくり返す（約10mで1枚）
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / 10, uv.getY(i) * dims[f][1] / 10); }
    o.crack = new THREE.Mesh(geo, [CRACK_MAT[0], CRACK_MAT[0], NO_MAT, NO_MAT, CRACK_MAT[0], CRACK_MAT[0]]);
    o.crack.position.set((o.x0 + o.x1) / 2, (o.baseY || 0) + h / 2 - 0.05, (o.z0 + o.z1) / 2); o.crack.renderOrder = 2; S.root.add(o.crack);
  }
  const m = CRACK_MAT[lv - 1]; o.crack.material = [m, m, NO_MAT, NO_MAT, m, m]; o.crack.visible = true;
}
// 揺れる大きな建物
const wobbles = [];
function wobble(o, v) { const w = wobbles.find(w => w.o === o) || (wobbles.push({ o, t: 0, a: 0 }), wobbles[wobbles.length - 1]); w.t = 0; w.a = Math.min(0.05, v * 0.0025); w.nx = o.x - body.x; w.nz = o.z - body.z; }
// 水の見た目：あふれる水（広がる青い円）と、吹き上がる水（白い水柱）。見た目だけ（押し流す力は物理の側）
const waters = [];
const waterMatF = () => new THREE.MeshBasicMaterial({ color: 0x5fb4e8, transparent: true, opacity: 0.6, depthWrite: false, fog: false });
function waterFx(kind, x, z) {
  if (S.silent) return;
  const gy = C.world.height(x, z);
  if (kind === 'flood') {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 1, 40), waterMatF()); m.rotation.x = -Math.PI / 2; m.position.set(x, gy + 0.25, z); m.renderOrder = 3; S.root.add(m);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(1, 40), waterMatF()); inner.rotation.x = -Math.PI / 2; inner.position.set(x, gy + 0.2, z); inner.material.opacity = 0.35; S.root.add(inner);
    waters.push({ kind, m, inner, t: 0, x, z, gy });
    fx.ripple(x, z, 30, 6);
  } else {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.4, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(x, gy, z); S.root.add(m);
    waters.push({ kind, m, t: 0, x, z, gy });
  }
  for (let i = 0; i < (kind === 'flood' ? 60 : 50); i++) { const a = Math.random() * 6.283, sp = kind === 'flood' ? 8 + Math.random() * 18 : 2 + Math.random() * 5;
    fx.dust.spawn({ x: x + Math.cos(a) * 3, y: kind === 'flood' ? 8 + Math.random() * 6 : 1, z: z + Math.sin(a) * 3, vx: Math.cos(a) * sp, vy: kind === 'flood' ? 2 + Math.random() * 8 : 22 + Math.random() * 18, vz: Math.sin(a) * sp, life: 1 + Math.random() * 0.8, s0: 1.4, s1: 3.2, c0: [0.82, 0.93, 1], a: 0.85, drag: 0.8, grav: 16 }); }
}
// ---------- 高いビルが倒れる（破壊者モード）：当たった向きへゆっくり倒れ、倒れた跡に沿って衝撃波 ----------
const fallViz = [];
function startFall(o, hit, b) {
  const info = o.batch && o.batch.info; if (!info || !info.geo) return false;
  let dx = hit.vpx || b.vx, dz = hit.vpz || b.vz; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  const h = o.h || info.size.y, w = Math.max(o.x1 - o.x0, o.z1 - o.z0) || 20, half = Math.abs(dx) * (o.x1 - o.x0) / 2 + Math.abs(dz) * (o.z1 - o.z0) / 2;
  C.world.falls.push({ o, x: o.x + dx * half, z: o.z + dz * half, dx, dz, len: h, w, n: Math.max(4, Math.round(h / 14)), k: 0, t: 0 });
  // 見た目：根もとの辺を軸にして倒す
  const piv = new THREE.Group(); piv.position.set(o.x + dx * half, C.world.height(o.x, o.z), o.z + dz * half); scene.add(piv);
  const m = new THREE.Mesh(info.geo, info.materials[0]); m.matrixAutoUpdate = false;
  m.matrix.copy(new THREE.Matrix4().makeTranslation(-piv.position.x, -piv.position.y, -piv.position.z).multiply(o.matrix)); m.castShadow = true; piv.add(m);
  fallViz.push({ piv, m, o, info, dx, dz, axis: new THREE.Vector3(dz, 0, -dx), t: 0, h });
  if (!S.silent) { audio.breakBuilding(1.6); audio.play('rise', 0.6, 0.6, 0); }
  fx.addShake(0.8); return true;
}
function updateFalls(dt) {
  for (let i = fallViz.length - 1; i >= 0; i--) {
    const f = fallViz[i]; f.t += dt;
    const p = Math.min(1, Math.pow(f.t / (0.45 + f.h / 14 * 0.07), 1.8));   // 最初はゆっくり、だんだん速く（衝撃波と同じ時間で倒れきる）
    f.piv.quaternion.setFromAxisAngle(f.axis, p * Math.PI / 2 * 0.97);
    if (f.t > 0.4 && Math.random() < 0.6) fx.puff(f.piv.position.x + f.dx * f.h * p * Math.random(), 1, f.piv.position.z + f.dz * f.h * p * Math.random(), 4, 6, 4, [0.6, 0.58, 0.55], 2);
    if (p >= 1) {   // 倒れきった：地面にたたきつけて砕ける
      f.piv.updateMatrixWorld(true);
      fx.shatter(f.info, f.m.matrixWorld.clone(), f.dx * 20, f.dz * 20, 2.2, f.piv.position.x, f.piv.position.z);
      for (let k = 1; k <= 4; k++) fx.groundWave(f.piv.position.x + f.dx * f.h * k / 4, f.piv.position.z + f.dz * f.h * k / 4, 26, [0.78, 0.74, 0.66], 34);
      fx.flash = 0.35; fx.addShake(1.6); if (!S.silent) { audio.explosion(0.9); audio.play('impact_sub', 1, 0.8, 0); }
      scene.remove(f.piv); fallViz.splice(i, 1);
    }
  }
}
function updateWaters(dt) {
  for (let i = waters.length - 1; i >= 0; i--) {
    const w = waters[i]; w.t += dt;
    if (w.kind === 'flood') {
      const R = 7 + Math.min(3.5, w.t) * 17, k = Math.max(0, 1 - w.t / 3.8);
      w.m.scale.setScalar(R); w.m.material.opacity = 0.7 * k; w.inner.scale.setScalar(R * 0.98); w.inner.material.opacity = 0.32 * k;
      if (w.t > 3.8) { S.root.remove(w.m, w.inner); waters.splice(i, 1); }
    } else {
      const h = w.t < 0.3 ? w.t / 0.3 * 32 : w.t < 2 ? 32 + Math.sin(w.t * 9) * 1.5 : Math.max(0, 32 * (1 - (w.t - 2) / 0.8));
      w.m.scale.set(1 + Math.sin(w.t * 7) * 0.08, Math.max(0.01, h), 1 + Math.cos(w.t * 6) * 0.08); w.m.position.y = w.gy + h / 2; w.m.material.opacity = 0.8 * Math.min(1, (2.8 - w.t) / 0.5);
      if (Math.random() < 0.6) fx.dust.spawn({ x: w.x + (Math.random() - .5) * 4, y: w.gy + h, z: w.z + (Math.random() - .5) * 4, vx: (Math.random() - .5) * 10, vy: 4 + Math.random() * 6, vz: (Math.random() - .5) * 10, life: 0.9, s0: 1.2, s1: 2.6, c0: [0.85, 0.95, 1], a: 0.8, drag: 0.6, grav: 18 });
      if (w.t > 2.8) { S.root.remove(w.m); waters.splice(i, 1); }
    }
  }
}
function updateWobbles(dt) {
  for (let i = wobbles.length - 1; i >= 0; i--) {
    const w = wobbles[i]; w.t += dt;
    const a = w.a * Math.exp(-w.t * 3) * Math.sin(w.t * 18);
    const l = Math.hypot(w.nx, w.nz) || 1;
    tmpQ.setFromAxisAngle(tmpV.set(w.nz / l, 0, -w.nx / l), a);
    tmpM.copy(w.o.matrix).multiply(new THREE.Matrix4().makeRotationFromQuaternion(tmpQ));
    w.o.batch.set(w.o.index, w.t > 2 ? w.o.matrix : tmpM);
    if (w.t > 2) wobbles.splice(i, 1);
  }
}
// 自宅のメッシュを飛ばす
function launchMesh(mesh, vx, vz, sp, up = 1) {
  mesh.updateMatrix();
  const adapter = { set: (i, m) => { mesh.matrixAutoUpdate = false; mesh.matrix.copy(m); mesh.matrixWorldNeedsUpdate = true; } };
  fx.launch(adapter, 0, mesh.matrix.clone(), vx * (0.6 + Math.random() * 0.6) + (Math.random() - .5) * 5, (3 + Math.random() * 5 + sp * 0.2) * up, vz * (0.6 + Math.random() * 0.6) + (Math.random() - .5) * 5, { h: 0.5 });
}
function breakHome(hit, sp) {
  const H = C.home; H.broken = true; if (S.hbStep == null) S.hbStep = S.shotSteps; S.homeHitSpeed = Math.max(S.homeHitSpeed, sp);
  const strong = sp > 15;
  for (const p of H.pieces) {
    const d = (p.position.x - H.obstacle.x) * hit.nx + (p.position.z - H.obstacle.z) * hit.nz;
    if (strong || d > -1.5) launchMesh(p, hit.vpx, hit.vpz, sp, strong ? 1.4 : 0.8);
  }
  fx.puff(hit.x, 1.2, hit.z, 8, 6, 3); fx.addShake(1); fx.addHitstop(0.12); fx.flash = 0.3;
  if (!S.silent) audio.homeCrash();
}

// ---------- シミュレーション ----------
function moveTraffic(dt) {
  for (const o of C.movers) { if (!o.alive) continue; o.s += o.v * dt; o.place ? o.place() : C.placeMover(o); }
}
function simStep() {
  moveTraffic(STEP);
  const wasAir = body.air;
  stepBody(body, C.world, events);
  if (S.whirl && S.superShot && body.moving && S.shotSteps % 10 === 0) areaHit(body, C.world, events, 9 + 13 * S.whirl, 22 + 30 * S.whirl);   // つむじ風：まわりも巻き込んで壊す
  // ジャンプ台・坂から飛び出した瞬間（爆風・バネ・つまずき・屋上の跳ね返りなど、ほかの理由で浮いた時は除く）
  if (!wasAir && body.air && !body.tripping && body.vy > 5 && !S.silent && (S.mode === 'moving' || S.mode === 'replay') && S.t - (S.airByT || -9) > 0.25) audio.bump(true);
  homeSweep();
  paddyTrail();
  scrapeFx();
  S.shotSteps++;
  if (S.mode === 'moving' && !S.silent && S.route.length && S.shotSteps % 5 === 0) S.route[S.route.length - 1].pts.push([body.x, body.z]);
}
// 空中・倒れ込み・すり抜け中に建物が自宅の上を通ったら、自宅に届いたことにする（飛び越え・すり抜け防止）
function homeSweep() {
  if (S.bedHit) return;
  const ho = C.homeObs || (C.homeObs = C.world.obs.find(o => o.kind === 'home')); if (!ho) return;
  const b = body, R = profile.roll;
  if (!(b.air || b.ghost || b.tp > 0)) return;
  let fx_, fz_, hl, hw;
  if (R) {
    if (b.tripping) { fx_ = b.hx; fz_ = b.hz; hl = R.D / 2 + (R.H - R.D) / 2 * (b.flipP || 0); }
    else if (b.tp > 0) { fx_ = b.hx; fz_ = b.hz; hl = R.D / 2 + (R.H - R.D) / 2 * (b.ra || 0); }
    else { fx_ = Math.sin(b.a); fz_ = -Math.cos(b.a); hl = b.ori === 1 ? R.H / 2 : R.D / 2; }
    hw = R.W / 2;
  } else { const P = effProfile(b); fx_ = Math.sin(b.a); fz_ = -Math.cos(b.a); hl = P.hd; hw = P.hw; }
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) {
    const u = i / 2 * hl, v = j * hw, x = b.x + fx_ * u - fz_ * v, z = b.z + fz_ * u + fx_ * v;
    if (x > ho.x0 - 1.5 && x < ho.x1 + 1.5 && z > ho.z0 - 1.5 && z < ho.z1 + 1.5) {
      const sp = Math.max(20, Math.hypot(b.vx, b.vz));
      if (ho.alive) { ho.alive = false; events.onBreak(ho, { x: ho.x, z: ho.z, nx: 0, nz: 0, vn: -sp, vpx: b.vx, vpz: b.vz, speed: sp }, b); }
      S.bedHit = true;
      b.vx *= 0.25; b.vz *= 0.25; if (b.tdist) b.tdist *= 0.25;   // 家に落ちる：その場でドスン
      return;
    }
  }
}
function scrapeFx() {
  const sp = Math.hypot(body.vx, body.vz);
  if (sp < 2.5) return;
  S.scrapeD += sp * STEP;
  if (S.scrapeD < 0.9) return;
  S.scrapeD = 0;
  const dirA = Math.atan2(body.vx, body.vz);
  for (const [lx, lz] of [[-9.6, -6.6], [9.6, -6.6], [-9.6, 6.6], [9.6, 6.6]]) {
    const [x, z] = toWorld(body, lx, lz);
    fx.skid(x, z, dirA, 0.9, 1.3);
    if (Math.random() < 0.25 + sp / 80) fx.puff(x, 0.3, z, 1, 2 + sp * 0.06, 2.2, [0.72, 0.68, 0.6], 1.2);
  }
  if (sp > 18 && Math.random() < 0.5) { const [x, z] = toWorld(body, (Math.random() - .5) * 20, (Math.random() - .5) * 14); fx.sparks(x, 0.2, z, 3, -body.vx / sp, -body.vz / sp, 8); }
}

// ---------- 巻き戻し（リプレイ用） ----------
// 田んぼを荒らす：通った所に茶色い跡を残し、荒らした面積でだいたいの被害額を足す（1㎡あたり500円＝稲と田んぼの直し代のつもり）
const PADDY_YEN = 0.15, PCELL = 4;   // 田んぼの被害：1㎡あたり0.15万円（1,500円）。4m四方のマスで2.4万円
const _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pc = new THREE.Color(), _ps = new THREE.Vector3(), _pp = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function paddyTrail() {
  const T = C.trail, W = C.world; if (!T || !W.isPaddy) return;
  const b = body, st = S.ptr || (S.ptr = { x: b.x, z: b.z, cells: [], set: new Set() });
  if (!b.moving || b.air || b.sunk) { st.x = b.x; st.z = b.z; return; }
  const dx = b.x - st.x, dz = b.z - st.z, d = Math.hypot(dx, dz); if (d < 3) return;
  const mx = (b.x + st.x) / 2, mz = (b.z + st.z) / 2; st.x = b.x; st.z = b.z;
  if (d > 20 || !W.isPaddy(mx, mz)) return;
  const P = effProfile(b), wid = Math.min(P.hw, P.hd) * 2 * 0.9;
  if (T.count < T.instanceMatrix.count) {
    const k = (Math.sin(mx * 3.1 + mz * 7.7) * 0.5 + 0.5);
    _pq.setFromAxisAngle(_up, Math.atan2(-dx, -dz)); _ps.set(wid * (0.9 + k * 0.2), 1, d + 1.5); _pp.set(mx, W.height(mx, mz) + 0.06, mz);
    T.setMatrixAt(T.count, _pm.compose(_pp, _pq, _ps)); T.setColorAt(T.count, _pc.setRGB(0.34 + k * 0.06, 0.25 + k * 0.04, 0.16));
    T.count++; T.instanceMatrix.needsUpdate = true; T.instanceColor.needsUpdate = true;
  }
  // 面積：4m四方のマスで数える（同じマスは1回だけ）
  const ux = dx / d, uz = dz / d;
  for (let a = 0; a <= d; a += PCELL) for (let w = -wid / 2; w <= wid / 2; w += PCELL) {
    const x = st.x - ux * a - uz * w, z = st.z - uz * a + ux * w, key = Math.round(x / PCELL) * 100000 + Math.round(z / PCELL);
    if (!st.set.has(key) && W.isPaddy(x, z)) { st.set.add(key); st.cells.push(key); S.damage += PADDY_YEN * PCELL * PCELL; }
  }
}
// 田んぼのクレーター：着地や会社の倒れ込みの衝撃で、田んぼを丸くえぐる（面積の分だけ被害額も足す）
function paddyCrater(x, z, R) {
  const T = C.trail, W = C.world; if (!T || !W.isPaddy || !W.isPaddy(x, z) || R < 3) return;
  const st = S.ptr || (S.ptr = { x: body.x, z: body.z, cells: [], set: new Set() });
  for (let i = 0; i < 3 && T.count < T.instanceMatrix.count; i++) {   // 少しずつ回した四角を重ねて丸っぽく
    _pq.setFromAxisAngle(_up, i * Math.PI / 6); _ps.set(R * 1.7, 1, R * 1.7); _pp.set(x, W.height(x, z) + 0.07 + i * 0.004, z);
    T.setMatrixAt(T.count, _pm.compose(_pp, _pq, _ps)); T.setColorAt(T.count, _pc.setRGB(0.27 - i * 0.03, 0.19 - i * 0.02, 0.12 - i * 0.01)); T.count++;
  }
  T.instanceMatrix.needsUpdate = true; T.instanceColor.needsUpdate = true;
  for (let cx = -R; cx <= R; cx += PCELL) for (let cz = -R; cz <= R; cz += PCELL) {
    if (cx * cx + cz * cz > R * R) continue;
    const px = x + cx, pz = z + cz, key = Math.round(px / PCELL) * 100000 + Math.round(pz / PCELL);
    if (!st.set.has(key) && W.isPaddy(px, pz)) { st.set.add(key); st.cells.push(key); S.damage += PADDY_YEN * PCELL * PCELL; }
  }
  if (!S.silent) for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, r = R * Math.random(); fx.dust.spawn({ x: x + Math.cos(a) * r, y: 0.5, z: z + Math.sin(a) * r, vx: Math.cos(a) * 6, vy: 6 + Math.random() * 8, vz: Math.sin(a) * 6, life: 0.8, s0: 1.2, s1: 3, c0: [0.45, 0.36, 0.24], c1: [0.4, 0.33, 0.24], a: 0.7, drag: 1.2, grav: 12 }); }
}
function snapshot() {
  return {
    body: { ...body }, alive: C.world.obs.map(o => o.alive), hp: C.world.obs.map(o => o.hp),
    pending: C.world.pending.map(p => ({ ...p })), movers: C.movers.map(o => o.s), damage: S.damage, broken: S.broken, trailN: C.trail ? C.trail.count : 0, floods: (C.world.floods || []).map((f) => ({ ...f })), cellsN: S.ptr ? S.ptr.cells.length : 0, homeBroken: C.home.broken, fx: fx.snapshotSlots(), shotId: fx.shotId, rollers: (C.world.rollers || []).map((r) => ({ active: r.active, s: r.s, done: r.done })),
  };
}
function restore(sn) {
  for (const f of fallViz) scene.remove(f.piv); fallViz.length = 0; if (C.world.falls) C.world.falls.length = 0;
  S.lieT = null;
  Object.assign(body, sn.body);
  if (C.trail) C.trail.count = sn.trailN || 0;
  if (C.world.floods) C.world.floods = (sn.floods || []).map((f) => ({ ...f }));
  if (S.ptr) { while (S.ptr.cells.length > (sn.cellsN || 0)) S.ptr.set.delete(S.ptr.cells.pop()); S.ptr.x = body.x; S.ptr.z = body.z; }
  C.world.obs.forEach((o, i) => {
    const hpChanged = o.hp !== sn.hp[i];
    o.hp = sn.hp[i];
    if (hpChanged && o.hp0 && o.batch && o.batch.tint) damageTint(o);
    if (sn.alive[i] && !o.alive) {
      o.alive = true;
      if (o.homeMesh) { o.homeMesh.matrixAutoUpdate = true; }
      else if (o.kind === 'gas' || o.kind === 'ship' || o.kind === 'boat' || o.kind === 'lorry' || o.kind === 'hw' || o.kind === 'dozer' || o.kind === 'bus' || o.kind === 'mast' || o.kind === 'pipe' || o.kind === 'pylon' || o.kind === 'ferris' || o.kind === 'net' || o.kind === 'golfhouse') o.mesh.visible = true;
      else if (o.kind === 'train') o.mesh.matrixAutoUpdate = true;
      else if (o.batch && o.index !== undefined && !o.mover) o.batch.set(o.index, o.matrix);
      if (o.kind === 'car' && o.batch.tint) o.batch.tint(o.index, tmpC.setHex([0xffffff, 0xd9d9d9, 0x2c3e50, 0xc0392b, 0xf1c40f, 0x7f8c8d, 0x1abc9c, 0xeeeeee][o.colorIdx || 0]));
    }
  });
  C.world.pending = (sn.pending || []).map(p => ({ ...p }));
  (C.world.rollers || []).forEach((r, i) => { const q = (sn.rollers || [])[i]; if (q) Object.assign(r, q); });
  for (const w of C.world.wires || []) w.stretch = null;
  C.movers.forEach((o, i) => { o.s = sn.movers[i]; if (o.alive) (o.place ? o.place() : C.placeMover(o)); });
  if (!sn.homeBroken && C.home.broken) { C.home.broken = false; for (const p of C.home.pieces) p.matrixAutoUpdate = true; }
  S.damage = sn.damage; S.broken = sn.broken; S.bedHit = false;
  fx.clearShot(sn.shotId); fx.restoreSlots(sn.fx);
  wobbles.length = 0;
  S.tilt = { x: 0, z: 0, vx: 0, vz: 0, y: 0, vy: 0 };
  S.shotSteps = 0; S.combo = 0;
}

// ---------- 入力：学校を引っぱって離す／背景ドラッグで見回す ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const pointers = new Map();
let aim = null, pan = null, pinch = null;
const ZOOM_MAX = 3.4;
const pdist = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
const pangle = () => { const [a, b] = [...pointers.values()]; return Math.atan2(b.y - a.y, b.x - a.x); };
const pmid = () => { const [a, b] = [...pointers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
function groundAt(cx, cy) {
  ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const p = new THREE.Vector3(); return ray.ray.intersectPlane(groundPlane, p) ? p : null;
}
function hitsSchool(cx, cy) {
  ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObject(school.root, true);
  if (hits.length) return hits[0].point;
  const g = groundAt(cx, cy); if (!g) return null;
  const [lx, lz] = toLocal(body, g.x, g.z);
  const EP = effProfile(body); return Math.abs(lx) < EP.hw + 3 && Math.abs(lz) < EP.hd + 3 ? g : null;
}
function camBasis() { // 画面右・画面下に対応する地面上の向き
  const f = tmpV.set(Math.sin(S.yaw), 0, Math.cos(S.yaw)).clone();
  return { R: new THREE.Vector3(-f.z, 0, f.x), Bk: f.clone().multiplyScalar(-1) };
}
canvas.addEventListener('pointerdown', (e) => {
  // 新しく触り始めた時（1本目の指・マウス）は、離した知らせを取りこぼして残っている「押しっぱなしの指」を捨てる
  if (e.isPrimary || e.pointerType === 'mouse') { pointers.clear(); pinch = null; pan = null; if (aim) { aim = null; audio.charge(0, false); } }
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size > 1) { if (aim) { aim = null; audio.charge(0, false); callout('キャンセル'); } pan = null; if (pointers.size === 2) { const m = pmid(); pinch = { d0: pdist(), z0: S.zoom, x: m.x, y: m.y, a0: pangle(), y0: S.yawT, rot: false }; } return; }
  if (S.mode === 'intro' || S.mode === 'replay' || S.mode === 'demo' || S.tut !== -1) return;
  if (S.mode !== 'aim' && S.mode !== 'settle') return;
  const hit = S.mode === 'aim' ? hitsSchool(e.clientX, e.clientY) : null;
  if (hit) {
    const [lx, lz] = toLocal(body, hit.x, hit.z);
    audio.play('grab', 0.7);
    aim = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, lx: Math.max(-effProfile(body).hw, Math.min(effProfile(body).hw, lx)), lz: Math.max(-effProfile(body).hd, Math.min(effProfile(body).hd, lz)), power: 0, spin: 0, t0: performance.now() };
    $('aimhint').hidden = true;
  } else {
    pan = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pointers.size >= 2) { // 二本指：つまむと引いて広く見る／広げると戻す。二本指のまま動かすと見回し
    S.zoom = Math.max(1, Math.min(ZOOM_MAX, pinch.z0 * pinch.d0 / pdist()));
    // 二本指をひねると向きを変える（少しひねってから効き始める＝つまむだけの時に回らない）
    let da = pangle() - pinch.a0; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (!pinch.rot && Math.abs(da) > 0.14) { pinch.rot = true; pinch.a0 += Math.sign(da) * 0.14; da -= Math.sign(da) * 0.14; }
    if (pinch.rot) { S.yawT = S.yaw = pinch.y0 + da; S.rotated = true; }
    const m = pmid(); panBy(m.x - pinch.x, m.y - pinch.y); pinch.x = m.x; pinch.y = m.y; updRecenter(); return;
  }
  if (aim && aim.id === e.pointerId) { aim.x = e.clientX; aim.y = e.clientY; computeAim(); }
  else if (pan && pan.id === e.pointerId) {
    const dx = e.clientX - pan.x, dy = e.clientY - pan.y; pan.x = e.clientX; pan.y = e.clientY;
    panBy(dx, dy);
  }
});
function panBy(dx, dy) {
  {
    const mpp = (S.dist || 70) * 2 * Math.tan(camera.fov * Math.PI / 360) / innerHeight * 1.2;
    const { R, Bk } = camBasis();
    S.pan.x -= (R.x * dx + Bk.x * dy * 1.6) * mpp; S.pan.y -= (R.z * dx + Bk.z * dy * 1.6) * mpp;
    // マップの外までは行かない（マップの中ならどこでも見られる）
    if (C) { const b = C.bounds; S.pan.x = Math.max(b[0] - 40 - body.x, Math.min(b[1] + 40 - body.x, S.pan.x)); S.pan.y = Math.max(b[2] - 40 - body.z, Math.min(b[3] + 40 - body.z, S.pan.y)); }
    updRecenter();
  }
}
canvas.addEventListener('wheel', (e) => { e.preventDefault(); S.zoom = Math.max(1, Math.min(ZOOM_MAX, S.zoom * Math.exp(e.deltaY * 0.0012))); updRecenter(); }, { passive: false });
function endPointer(e) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (aim && aim.id === e.pointerId) { const a = aim; aim = null; audio.charge(0, false); if (a.power >= CANCEL_P) shoot(a); else if (a.power > 0.03) { if (!audio.play('cancel', 0.6)) audio.click(); } }
  if (pan && pan.id === e.pointerId) pan = null;
}
canvas.addEventListener('pointerup', endPointer); canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); pinch = null; if (aim && aim.id === e.pointerId) { aim = null; audio.charge(0, false); } pan = null; });
addEventListener('blur', () => { aim = null; pan = null; pinch = null; pointers.clear(); audio.charge(0, false); });
canvas.addEventListener('lostpointercapture', (e) => { if (pointers.has(e.pointerId)) endPointer(e); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { aim = null; pan = null; pinch = null; pointers.clear(); audio.charge(0, false); } });

function computeAim() {
  const dx = aim.x - aim.sx, dy = aim.y - aim.sy, len = Math.hypot(dx, dy);
  const full = Math.min(innerWidth, innerHeight) * 0.42;
  aim.power = Math.max(0, Math.min(1, (len - 14) / full));
  const { R, Bk } = camBasis();
  // 引いた向きの逆へ飛ぶ
  let wx = -(R.x * dx + Bk.x * dy), wz = -(R.z * dx + Bk.z * dy);
  const wl = Math.hypot(wx, wz) || 1; wx /= wl; wz /= wl;
  const [gx, gz] = toWorld(body, aim.lx, aim.lz);
  const EP = effProfile(body), lever = EP.curve ? ((gx - body.x) * wz - (gz - body.z) * wx) / EP.hw : 0;
  let L = launchParams(EP, wx, wz, aim.power, lever);
  if (S.destroy) L = { ...L, vx: L.vx * 1.38, vz: L.vz * 1.38 };   // 破壊者モード：基本の速さ1.38倍（1.15×1.2）
  aim.dir = [wx, wz]; aim.L = L; aim.spin = L.spin;
  audio.charge(aim.power, aim.power > 0.02);
  // ガイド
  predict(profile, body.x, body.z, body.a, L.vx, L.vz, L.w, aimPath, 14, C.world, body.y, body.ori || 0);
}
const aimPath = [];
const CANCEL_P = 0.2; // これより弱く引いて離すとキャンセル
function shoot(a) {
  CLIP.ring = []; CLIP.acc = 0;   // 1打ごとに録画を区切る（打つ前の待ち時間はつながない）
  let L = a.L;
  S.superShot = 0; S.whirl = 0;
  if (S.destroy && S.zpos != null && a.power >= 0.3 && Math.abs(a.power - S.zpos) < zTol(a.power)) {   // 超パワー：バーが上にあるほど強い
    const k = (1 + 0.25 + 0.75 * S.zpos) * 1.2;   // 約1.5倍〜2.4倍
    L = { ...L, vx: L.vx * k, vz: L.vz * k }; S.superShot = k;
    S.whirl = Math.abs(L.spin || 0) * a.power > 0.15 ? Math.min(1, Math.abs(L.spin) * a.power * 1.3) : 0;   // ぴったり＋回転：つむじ風
    fx.flash = 0.7; fx.addShake(1.2); for (let i = 0; i < 3; i++) fx.sparks(body.x, body.y + 3 + i * 4, body.z, 60, 0, 0, 30, 2.4, 1.5);   // 成功の瞬間：火花が爆ぜる
    if (!S.silent) { audio.play('charge_max', 1, 1.2); audio.play('explosion_small', 0.8, 1.3); audio.boost(); }
  }

  S.strokes++;
  fx.shotId++;
  S.lastShotStart = { x: body.x, z: body.z, a: body.a, y: body.y };
  S.route.push({ pts: [[body.x, body.z]], miss: false });
  S.shot = { vx: L.vx, vz: L.vz, w: L.w };
  body.vx = L.vx; body.vz = L.vz; body.w = L.w; body.moving = true; body.still = 0; body.t = 0; body.shotOri = body.ori || 0;
  S.snap = snapshot();
  S.shotSteps = 0; S.combo = 0; S.mode = 'moving'; S.bedHit = false; S.hbStep = null;
  S.pan.set(0, 0); updRecenter();
  fx.addHitstop(0.06); fx.addShake(0.25 + a.power * 0.3);
  fx.puff(body.x - L.vx * 0.1, 0.5, body.z - L.vz * 0.1, 10, 8, 4);
  audio.launch(a.power);
  aimPath.length = 0; hideGuide(); $('aimhint').hidden = true;
  if (S.superShot) {   // 成功：バーはすぐ消さず、その場で白く光らせてから消す（いちばん上で止めたら2秒ほど点滅）
    const ab = $('aimbar'); ab.classList.add('lock'); clearTimeout(shoot.lt);   // 成功：ゲージを2秒残して、白く速めに点滅させてから消す
    shoot.lt = setTimeout(() => { ab.classList.remove('on', 'lock', 'top'); }, 2000);
  } else $('aimbar').classList.remove('on', 'lock');
}

// ---------- 照準ガイド（地面の点列と、止まる位置のゴースト） ----------
const dotMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.7, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, depthWrite: false }), 200);
dotMesh.frustumCulled = false; dotMesh.renderOrder = 7; dotMesh.count = 0; scene.add(dotMesh);
const ghost = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-10, -7], [10, -7], [10, 7], [-10, 7]].map(([x, z]) => new THREE.Vector3(x, 0.15, z))), new THREE.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9 }));
const ghostGate = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.3, 1.2), new THREE.MeshBasicMaterial({ color: 0xff8a3d }));
ghostGate.position.set(0, 0.2, -7.2); ghost.add(ghostGate); ghost.visible = false; scene.add(ghost);
function hideGuide() { dotMesh.count = 0; ghost.visible = false; }
function drawGuide() {
  if (!aim || aim.power < CANCEL_P || !aimPath.length) { hideGuide(); return; }
  let n = 0;
  for (let i = 1; i < aimPath.length && n < 200; i++) {
    const [x, z, , y] = aimPath[i];
    tmpM.makeTranslation(x, (y || 0) + 0.25, z); dotMesh.setMatrixAt(n++, tmpM);
  }
  dotMesh.count = n; dotMesh.instanceMatrix.needsUpdate = true;
  const e = aimPath[aimPath.length - 1];
  ghost.visible = true; ghost.position.set(e[0], e[3] || 0, e[1]); ghost.rotation.y = -e[2];
}
function drawOverlay() {
  octx.clearRect(0, 0, innerWidth, innerHeight);
  // 自宅の方向（画面外のとき）
  if (S.mode === 'aim' || S.mode === 'moving' || S.mode === 'settle') drawHomeArrow(); else $('homearrow').hidden = true;
  if (!aim) { if (!$('aimbar').classList.contains('lock')) $('aimbar').classList.remove('on'); return; }
  const [gx, gz] = toWorld(body, aim.lx, aim.lz);
  const p = tmpV.set(gx, 1.2, gz).project(camera);
  const sx = (p.x + 1) / 2 * innerWidth, sy = (1 - p.y) / 2 * innerHeight;
  // ゴムひも
  const cancel = aim.power < CANCEL_P;
  const col = cancel ? 'rgba(200,210,215,.8)' : aim.power > 0.85 ? '#ff5a36' : aim.power > 0.5 ? '#ffb02e' : '#ffe08a';
  octx.lineCap = 'round';
  octx.strokeStyle = 'rgba(0,0,0,.35)'; octx.lineWidth = 10; octx.beginPath(); octx.moveTo(sx, sy); octx.lineTo(aim.x, aim.y); octx.stroke();
  octx.strokeStyle = col; octx.lineWidth = 5; octx.beginPath(); octx.moveTo(sx, sy); octx.lineTo(aim.x, aim.y); octx.stroke();
  octx.fillStyle = col; octx.beginPath(); octx.arc(aim.x, aim.y, 12, 0, 7); octx.fill();
  octx.fillStyle = '#fff'; octx.beginPath(); octx.arc(sx, sy, 7, 0, 7); octx.fill();
  octx.strokeStyle = '#333'; octx.lineWidth = 2; octx.stroke();
  // 回転の向きと強さ（学校の周りの弧）
  const sc = tmpV.set(body.x, 7, body.z).project(camera);
  const cx = (sc.x + 1) / 2 * innerWidth, cy = (1 - sc.y) / 2 * innerHeight;
  const s = aim.spin;
  if (Math.abs(s) > 0.08) {
    const r = Math.min(innerWidth, innerHeight) * 0.2, a0 = -Math.PI / 2, a1 = a0 - s * Math.PI * 1.2;
    octx.strokeStyle = 'rgba(120,220,255,.95)'; octx.lineWidth = 6; octx.beginPath(); octx.arc(cx, cy, r, Math.min(a0, a1), Math.max(a0, a1)); octx.stroke();
    const ax = cx + Math.cos(a1) * r, ay = cy + Math.sin(a1) * r, tg = a1 - Math.sign(s) * Math.PI / 2;
    octx.fillStyle = 'rgba(120,220,255,.95)'; octx.beginPath(); octx.moveTo(ax + Math.cos(tg) * 14, ay + Math.sin(tg) * 14); octx.lineTo(ax + Math.cos(tg + 2.4) * 11, ay + Math.sin(tg + 2.4) * 11); octx.lineTo(ax + Math.cos(tg - 2.4) * 11, ay + Math.sin(tg - 2.4) * 11); octx.fill();
  }
  // 下のバー
  (clearTimeout(shoot.lt), $('aimbar').classList.remove('lock', 'top'), $('aimbar').classList.add('on'));
  const pc = Math.round(aim.power * 100) + '%';
  $('pfill').style.height = pc; $('pknob').style.bottom = pc;
  $('pnum').textContent = Math.round(aim.power * 100);
  $('aimbar').classList.toggle('cancel', cancel); $('aimbar').classList.toggle('max', aim.power > 0.85);
}
function drawHomeArrow() {
  const H = C.home.obstacle;
  const p = tmpV.set(H.x, 6, H.z).project(camera);
  let sx = (p.x + 1) / 2 * innerWidth, sy = (1 - p.y) / 2 * innerHeight;
  const behind = p.z > 1;
  const m = 46, top = $('hud').getBoundingClientRect().bottom + 30, bot = innerHeight - 120, inside = !behind && sx > m && sx < innerWidth - m && sy > top && sy < bot;
  const el = $('homearrow');
  if (inside) { el.hidden = true; return; }
  if (behind) { sx = innerWidth - sx; sy = innerHeight - sy; }
  const cx = innerWidth / 2, cy = (top + bot) / 2, dx = sx - cx, dy = sy - cy;
  const k = Math.min((innerWidth / 2 - m) / Math.abs(dx || 1), ((bot - top) / 2) / Math.abs(dy || 1));
  el.hidden = false;
  el.style.transform = `translate(${cx + dx * k}px, ${cy + dy * k}px)`;
  el.querySelector('i').style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
}

// ---------- カメラ ----------
const CAM_DIST = 140, CAM_PITCH = 1.0, CAM_FOV = 50, CAM_AHEAD = 18;
function yawToHome() {
  const H = C.home.obstacle;
  const R = (C.def.corridor && C.def.corridor.pts) || C.def.guide;
  if (!R) return Math.atan2(H.x - body.x, H.z - body.z);
  // ルート上で学校に一番近い所から、少し先の地点を向く
  let best = 1e9, bi = 0, bt = 0;
  for (let i = 0; i < R.length - 1; i++) { const a = R[i], b = R[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((body.x - a[0]) * dx + (body.z - a[1]) * dz) / L2)), d = Math.hypot(body.x - a[0] - dx * t, body.z - a[1] - dz * t); if (d < best) { best = d; bi = i; bt = t; } }
  let left = 150, i = bi, t = bt, px = 0, pz = 0;
  while (true) { const a = R[i], b = R[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), rem = (1 - t) * L; if (rem >= left || i === R.length - 2) { const tt = Math.min(1, t + left / L); px = a[0] + (b[0] - a[0]) * tt; pz = a[1] + (b[1] - a[1]) * tt; break; } left -= rem; i++; t = 0; }
  if (Math.hypot(H.x - body.x, H.z - body.z) < 170) { px = H.x; pz = H.z; }
  return Math.atan2(px - body.x, pz - body.z);
}
function lerpAngle(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
function playCamera(dt) {
  const sp = Math.hypot(body.vx, body.vz);
  if (S.mode === 'aim' && !aim) S.yaw = lerpAngle(S.yaw, S.yawT, 1 - Math.exp(-2.5 * dt));
  const look = sp > 1 ? 0.55 : 0;
  let tx = body.x + body.vx * look + S.pan.x, tz = body.z + body.vz * look + S.pan.y, extra = 0;
  const dist = (CAM_DIST + extra + Math.min(40, sp * 0.7)) * S.zoom, pitch = C.def.camPitch || CAM_PITCH;
  S.dist = dist;
  scene.fog.near = 230 * S.zoom; scene.fog.far = 700 * S.zoom;
  const fx_ = Math.sin(S.yaw), fz_ = Math.cos(S.yaw);
  // 学校を画面のやや下に置き、前方（自宅方向）を広く見せる
  const ahead = CAM_AHEAD;
  const lx = tx + fx_ * ahead, lz = tz + fz_ * ahead;
  const px = lx - fx_ * dist * Math.cos(pitch), pz = lz - fz_ * dist * Math.cos(pitch), py = dist * Math.sin(pitch);
  const k = 1 - Math.exp(-(S.mode === 'moving' ? 6 : 4) * dt);
  const by = Math.max(0, body.y) * 0.92;
  S.camPos.lerp(tmpV.set(px, py + by, pz), k); S.camLook.lerp(tmpV.set(lx, by, lz), k);
  S.fov += ((CAM_FOV + Math.min(12, sp * 0.22)) - S.fov) * k;
}
function applyCamera(shakeMul = 1) {
  camera.position.copy(S.camPos); camera.lookAt(S.camLook);
  // 近くを映さない場面では手前の描画範囲を広げて、地面のちらつき（奥行きの精度不足）を防ぐ
  const close = (S.mode === 'intro' && S.introT < 2.3) || (S.mode === 'replay' && S.rp && S.rp.cam >= 1);
  // オープニングで屋根を抜けて上がるあいだは、高さに合わせて少しずつ広げる（布団の中が透けないように）
  camera.near = close ? 0.1 : S.mode === 'intro' ? Math.max(0.1, Math.min(3, (S.camPos.y - 8) / 8)) : (S.mode === 'replay' ? 1 : 3);
  camera.fov = S.fov; camera.updateProjectionMatrix();
  const sh = fx.shake * shakeMul * (SET.shake ? 1 : 0);
  if (sh > 0.01) { camera.position.x += (Math.random() - .5) * sh * 1.6; camera.position.y += (Math.random() - .5) * sh * 1.6; camera.rotation.z += (Math.random() - .5) * sh * 0.03; }
  // 影の範囲をカメラの注視点へ
  sun.target.position.copy(S.camLook); sun.position.copy(S.camLook).addScaledVector(SUN_DIR, 170);
}

// ---------- オープニング：寝ている本人 → 自宅の光 → グイーンと学校へ ----------
// ---------- 3Dの中に置く吹き出し・目印（画面の効果が上からかかるように、絵として描く） ----------
function bubbleSprite(text) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), F = '700 58px "IBM Plex Sans JP", "Hiragino Sans", sans-serif';
  g.font = F; const tw = Math.ceil(g.measureText(text).width);
  c.width = tw + 96; c.height = 170; g.font = F;
  const w = c.width - 16, h = 118, r = 50, x0 = 8, y0 = 8;
  const path = () => { g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + h, r); g.arcTo(x0 + w, y0 + h, x0, y0 + h, r); g.lineTo(x0 + w / 2 + 22, y0 + h); g.lineTo(x0 + w / 2 - 14, y0 + h + 40); g.lineTo(x0 + w / 2 - 6, y0 + h); g.arcTo(x0, y0 + h, x0, y0, r); g.arcTo(x0, y0, x0 + w, y0, r); g.closePath(); };
  path(); g.lineWidth = 12; g.strokeStyle = '#16161a'; g.lineJoin = 'round'; g.stroke(); g.fillStyle = '#ffffff'; g.fill();
  g.fillStyle = '#16161a'; g.textBaseline = 'middle'; g.fillText(text, 48, y0 + h / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false }));
  sp.center.set(0.5, 0); sp.renderOrder = 9; sp.userData.aspect = c.width / c.height; scene.add(sp); return sp;
}
// ゴールの瞬間の「逆登校 / SUCCESS!!」：3Dの中の絵としてカメラの前に置く（画面のドット感・ぼかしが上からかかる）
// アメコミ風の見出し：太い角ゴシック（Dela Gothic One）、黒い墨のフチ＋白フチ、ずらした黒い影、下半分に網点
const COMIC_FONT = '"MPlusHead", "IBM Plex Sans JP", "Hiragino Sans", sans-serif';   // M PLUS 1 Black（太い角ゴシック）
try { document.fonts.load(`900 100px ${COMIC_FONT}`, '逆登校出社SUCCESS!!水没した！地盤沈下場外氷が割れた+1打ち直し'); } catch (e) { }
function titleSprite(text, H, skew, cols) {
  const font = `900 ${H}px ${COMIC_FONT}`;
  const m = document.createElement('canvas').getContext('2d'); m.font = font;
  const mt = m.measureText(text), asc = mt.actualBoundingBoxAscent || H * 0.8, desc = mt.actualBoundingBoxDescent || H * 0.1;
  const pad = Math.round(H * 0.2), sh = Math.round(H * 0.08), th = asc + desc, tw = mt.width;
  const c = document.createElement('canvas'); c.width = Math.ceil(tw + th * skew + pad * 2 + sh); c.height = Math.ceil(th + pad * 2 + sh);
  const g = c.getContext('2d'); g.font = font; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  g.setTransform(1, 0, -skew, 1, th * skew, 0);
  const x = pad, y = pad + asc;
  const draw = (fn) => { fn(); };
  // ずらした黒い影 → 白い外フチ → 黒い墨フチ → 塗り
  g.fillStyle = '#16161a'; g.strokeStyle = '#16161a'; g.lineWidth = H * 0.3; g.strokeText(text, x + sh, y + sh); g.fillText(text, x + sh, y + sh);
  g.strokeStyle = '#ffffff'; g.lineWidth = H * 0.26; g.strokeText(text, x, y);
  g.strokeStyle = '#16161a'; g.lineWidth = H * 0.09; g.strokeText(text, x, y);
  const gr = g.createLinearGradient(0, y - asc, 0, y + desc); gr.addColorStop(0, cols[0]); gr.addColorStop(0.5, cols[1]); gr.addColorStop(1, cols[2]);
  g.fillStyle = gr; g.fillText(text, x, y);
  // 網点（下へいくほど大きい）と、上の細いつや
  g.save(); g.globalCompositeOperation = 'source-atop';
  const step = Math.max(6, Math.round(H * 0.075));
  for (let yy = y - asc * 0.35; yy < y + desc + step; yy += step) for (let xx = 0; xx < c.width; xx += step) {
    const k = (yy - (y - asc * 0.35)) / (asc * 0.35 + desc); g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.arc(xx + ((yy / step) % 2) * step / 2, yy, step * 0.18 * (0.5 + k), 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(0, y - asc + H * 0.06, c.width, H * 0.05);
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true, fog: false }));
  sp.renderOrder = 20; sp.userData.aspect = c.width / c.height; sp.userData.padFrac = (pad + sh) / c.height; sp.visible = false; scene.add(sp); return sp;
}
// 2行の見出しを3Dの中に出す（1行目は打ち付け、2行目は右から滑り込む）。ws＝画面幅に対する各行の幅
function showBanner(l1, c1, l2, c2, ws) {
  if (S.success) S.success.parts.forEach(dropBubble);
  const a = titleSprite(l1, 150, 0.16, c1), b = titleSprite(l2, 150, 0.16, c2);
  a.center.set(0.5, 0); b.center.set(0.5, 1);   // 1行目は下端、2行目は上端を基準に：大きくなっても互いに重ならない
  a.renderOrder = 20; b.renderOrder = 21;   // 2行が重なる行間で、上下の描く順が毎フレーム入れ替わってチラつかないよう、2行目を常に上に固定
  S.success = { parts: [a, b], t: 0, hit: [false, false], ws, snd: showBanner.snd || null }; showBanner.snd = null;
}
function showSuccess() {
  showBanner.snd = ['success_hit', 'success_slide'];
  showBanner(W('逆登校'), CHAR === 'company' ? ['#6cc0ff', '#1f6fe5', '#123f9e'] : ['#ff7a5c', '#e5352b', '#a8170f'], 'SUCCESS!!', ['#ffe14d', '#ffa20a', '#f05a00'], [0.6, 0.88]);
}
const easeBack = (u) => { const c1 = 2.2; return 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
function updateSuccess(dt) {
  const s = S.success; if (!s) return;
  s.t += dt; const t = s.t, END = 2.0;
  if (t > END) { s.parts.forEach(dropBubble); S.success = null; return; }
  camera.updateMatrixWorld();
  const D = 20, vh = 2 * D * Math.tan(camera.fov * Math.PI / 360), vw = vh * camera.aspect;
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const out = t > END - 0.25 ? (t - (END - 0.25)) / 0.25 : 0;                 // 最後はふっと大きくなって消える
  s.parts.forEach((sp, i) => {
    const t0 = i * 0.16, u = Math.max(0, Math.min(1, (t - t0) / 0.22));
    sp.visible = t >= t0;
    if (u >= 1 && !s.hit[i]) { s.hit[i] = true; fx.addShake(i ? 0.55 : 0.35); if (!S.silent && s.snd) { if (!audio.play(s.snd[i], 0.9, 1, 0)) { audio.wall(i ? 1 : 0.7); if (i) audio.explosion(0.35); } } }
    const w = vw * s.ws[i], h = w / sp.userData.aspect;
    // 1行目：奥から打ち付ける（大→等倍、少し回転）／2行目：右から滑り込んでオーバーシュート
    let sc = 1, dx = 0, rot = -0.07;
    if (i === 0) { sc = 1 + (1 - u) * 0.9; rot = -0.07 - (1 - u) * 0.2; }
    else { dx = (1 - easeBack(u)) * vw * 0.9; rot = -0.07; }
    const bob = u >= 1 ? Math.sin((t - t0) * 7) * 0.012 * Math.exp(-(t - t0) * 1.5) : 0;
    sc *= (1 + bob) * (1 + out * 0.2);
    sp.material.opacity = (i === 0 ? Math.min(1, u * 2) : 1) * (1 - out);
    sp.material.rotation = rot;
    sp.scale.set(w * sc, h * sc, 1);
    const yOff = vh * 0.1 + (i ? 1 : -1) * h * sc * 0.07;   // 余白の分だけ寄せて、2行をぴったり組む
    sp.position.copy(camera.position).addScaledVector(fwd, D).addScaledVector(up, yOff).addScaledVector(rt, dx);   // 2行とも中央そろえ
  });
}
function dropBubble(sp) { if (sp) { sp.removeFromParent(); sp.material.map.dispose(); sp.material.dispose(); } }
// ゴールの目印：家の上で弾む下向きの矢印と、地面で広がる輪（黄色・黒いフチ）
const goalMark = (() => {
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const x = c.getContext('2d');
  x.beginPath(); x.moveTo(40, 10); x.lineTo(88, 10); x.lineTo(88, 74); x.lineTo(118, 74); x.lineTo(64, 148); x.lineTo(10, 74); x.lineTo(40, 74); x.closePath();
  x.lineJoin = 'round'; x.lineWidth = 14; x.strokeStyle = '#16161a'; x.stroke(); x.fillStyle = '#ffd60a'; x.fill();
  x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(46, 16, 10, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const arrow = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); arrow.center.set(0.5, 0); arrow.renderOrder = 9; g.add(arrow);
  const ring = new THREE.Mesh(new THREE.RingGeometry(7, 8.6, 40), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, fog: false, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.renderOrder = 4; g.add(ring);
  return { g, arrow, ring };
})();
function startIntro() {
  S.mode = 'intro'; S.introT = 0; setHud(false);
  document.body.classList.add('cinema'); $('skip').hidden = false;
  $('caption').innerHTML = ''; setCaption('');
  dropBubble(S.bubble); S.bubble = bubbleSprite(`${W('学校')}が来ればいいのに…`); S.bubble.visible = false;
  S.ip = introPath(); S.ip.ru = false;
  audio.play('alarm', 0.35, 1, 0, 0.1); if (!audio.loop('snore', 0.45)) audio.snore();
}
// オープニングのカメラの道すじ：寝顔 → 屋根を抜けて上空へ → 家の真上 → 自宅からスタート位置へ、を1本のなめらかな線で
function introPath() {
  const H = C.home, head = H.headG.getWorldPosition(new THREE.Vector3()), ho = H.obstacle, sl = H.sleeper, st = playTargetPos();
  const D = Math.hypot(body.x - sl.x, body.z - sl.z), dx = (body.x - sl.x) / D, dz = (body.z - sl.z) / D;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Wd = C.world;
  const dur = 1.8 + D / 380;
  const keys = [
    [0.0, V(head.x + 0.55, head.y + 2.9, head.z + 3.1), V(head.x, head.y + 0.25, head.z + 0.3)],
    [2.5, V(head.x + 0.5, head.y + 2.3, head.z + 2.55), V(head.x, head.y + 0.2, head.z + 0.3)],
    [3.0, V(head.x + 0.4, 13, head.z + 1.6), V(head.x, 0.5, head.z - 0.5)],
    [3.5, V(ho.x - dx * 14, 34, ho.z - dz * 14), V(ho.x, 1, ho.z)],
    [4.3, V(ho.x - dx * 40, 82, ho.z - dz * 40), V(ho.x + dx * 6, 0, ho.z + dz * 6)],
    [5.3, V(ho.x - dx * 44, 92, ho.z - dz * 44), V(ho.x + dx * 14, 0, ho.z + dz * 14)],
  ];
  for (const f of [0.35, 0.7]) { const px = sl.x + dx * D * f, pz = sl.z + dz * D * f; keys.push([5.3 + dur * f, V(px - dx * 60, 88 + Math.max(Wd.height(px, pz), 0), pz - dz * 60), V(px + dx * 30, Wd.height(px + dx * 30, pz + dz * 30), pz + dz * 30)]); }
  keys.push([5.3 + dur, st.pos, st.look]);
  const pos = new THREE.CatmullRomCurve3(keys.map(k => k[1]), false, 'centripetal'), look = new THREE.CatmullRomCurve3(keys.map(k => k[2]), false, 'centripetal');
  // 時間 → 曲線上の位置：なめらかに（速さが途中で途切れないように）つなぐ
  const T = keys.map(k => k[0]), n = T.length, m = T.map((_, i) => i === 0 || i === n - 1 ? 0 : 1 / ((T[i + 1] - T[i - 1]) / 2));
  m[0] = 0; m[n - 1] = 1 / (T[n - 1] - T[n - 2]) * 0.6;
  const uAt = (t) => {
    if (t >= T[n - 1]) return 1; let i = 0; while (t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], s2 = (t - T[i]) / h, h00 = 2 * s2 ** 3 - 3 * s2 ** 2 + 1, h10 = s2 ** 3 - 2 * s2 ** 2 + s2, h01 = -2 * s2 ** 3 + 3 * s2 ** 2, h11 = s2 ** 3 - s2 ** 2;
    return Math.min(1, Math.max(0, (h00 * i + h10 * h * m[i] + h01 * (i + 1) + h11 * h * m[i + 1]) / (n - 1)));
  };
  return { pos, look, uAt, end: T[n - 1], head };
}
function introCamera(dt) {
  S.introT += dt; const t = S.introT, H = C.home, ip = S.ip;
  if (t > 2.35 && !ip.ru) { ip.ru = true; audio.play('rise_up', 0.5, 1, 0); audio.loop('snore', 0, 1, 0.3); }
  const u = ip.uAt(t);
  S.camPos.copy(ip.pos.getPoint(u)); S.camLook.copy(ip.look.getPoint(u)); S.fov = 48;
  // 屋根・天井は、カメラが屋根の高さを越える頃にふわっと現れる
  const roofA = Math.max(0, Math.min(1, (S.camPos.y - 18) / 14));
  for (const r of [...H.roof, H.ceil]) { r.material.transparent = roofA < 1; r.material.opacity = roofA; r.visible = roofA > 0.02; }
  H.zzz.visible = true; H.zzz.material.opacity = Math.max(0, Math.min(1, (S.camPos.y - 45) / 25));
  S.pillarA = Math.max(0, Math.min(1, (S.camPos.y - 30) / 30));
  // 吹き出し：寝顔の上にポンと出て、上がり始めたらしぼむ
  const bk = t < 0.55 ? 0 : t < 0.8 ? 1.15 * Math.sin((t - 0.55) / 0.25 * Math.PI / 2) : t < 2.45 ? 1 : Math.max(0, 1 - (t - 2.45) / 0.2);
  const B = S.bubble; B.visible = bk > 0.01;
  if (B.visible) { const hw = H.headG.getWorldPosition(tmpV2); B.position.set(hw.x, hw.y + 0.7, hw.z + 0.1); B.scale.set(0.3 * B.userData.aspect * bk, 0.3 * bk, 1); }
  // ゴールの目印：家の上で弾む
  const gk = t < 4.0 ? 0 : t < ip.end - 0.6 ? Math.min(1, (t - 4.0) / 0.3) : Math.max(0, (ip.end - t) / 0.6);
  goalMark.g.visible = gk > 0.01;
  if (goalMark.g.visible) {
    const ho = H.obstacle, pop = gk < 1 ? 1 + Math.sin(gk * Math.PI) * 0.4 : 1;
    if (!goalMark.label) { const L = titleSprite('GOAL', 110, 0.16, ['#fff3a0', '#ffd60a', '#f29a0c']); scene.remove(L); L.center.set(0.5, 0); L.visible = true; goalMark.g.add(L); goalMark.label = L; }
    const by = 11 + Math.abs(Math.sin(S.t * 3.2)) * 1.6, lab = goalMark.label;
    goalMark.g.position.set(ho.x, 0.3, ho.z); goalMark.arrow.position.y = by; goalMark.arrow.scale.set(4.5 * gk * pop, 5.6 * gk * pop, 1);
    lab.position.y = by + 5.6 * gk * pop - 0.6; lab.scale.set(5.2 * lab.userData.aspect * gk * pop, 5.2 * gk * pop, 1);
    const rk = (S.t * 0.9) % 1; goalMark.ring.scale.setScalar(0.6 + rk * 0.9); goalMark.ring.material.opacity = (1 - rk) * gk;
  }
  introLine(H.sleeper, Math.max(0, Math.min(1, (t - 5.3) / (ip.end - 5.3))));
  if (t >= ip.end) { setBlur(0); endIntro(); }
}
function setBlur(px) { const v = px > 0.3 ? `blur(${px.toFixed(1)}px)` : ''; if (canvas.style.filter !== v) canvas.style.filter = v; }
function playTargetPos() {
  const dist = CAM_DIST, pitch = C.def.camPitch || CAM_PITCH, fx_ = Math.sin(S.yaw), fz_ = Math.cos(S.yaw), ahead = CAM_AHEAD;
  const lx = body.x + fx_ * ahead, lz = body.z + fz_ * ahead;
  const by = Math.max(0, body.y) * 0.92;
  return { pos: new THREE.Vector3(lx - fx_ * dist * Math.cos(pitch), dist * Math.sin(pitch) + by, lz - fz_ * dist * Math.cos(pitch)), look: new THREE.Vector3(lx, by, lz) };
}
function setAimHint() { $('aimhint').innerHTML = `<b>${W('学校')}をつかんで、引っぱって離す</b>` + (CHAR === 'company' ? `<small>${body.ori === 1 ? 'いまは横倒し：すべる・端をつかむと曲がる' : 'いまは立ち：パワー強め・小さい家につっかえる'}</small>` : ''); }
function endIntro() {
  audio.loop('snore', 0, 1, 0.2);
  const t = playTargetPos(); S.camPos.copy(t.pos); S.camLook.copy(t.look); S.fov = CAM_FOV;
  C.home.roof.forEach(r => r.visible = true); C.home.ceil.visible = true;
  document.body.classList.remove('cinema'); $('skip').hidden = true; setCaption(''); lineMesh.visible = false;
  if (S.bubble) S.bubble.visible = false; goalMark.g.visible = false; setBlur(0);
  for (const r of [...C.home.roof, C.home.ceil]) { r.material.opacity = 1; r.material.transparent = false; r.visible = true; } C.home.zzz.material.opacity = 1;
  S.mode = 'aim'; setHud(true); setAimHint(); $('aimhint').hidden = false; updateHud();
  if (S.tutorial) tutAsk();
  else if (S.destroy) {
    // 破壊者モード：最初に目標を真ん中に出す（はじめての時は、そのあと遊び方を聞く）
    const el = $('remain'); el.innerHTML = `<span class="goal"><b>${dLimit()}</b>打以内でゴールして<br><em>最多被害総額を狙え！</em></span>`; el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on', 'long');
    if (!S.silent) audio.play('impact_sub', 0.7, 0.8, 0);
    clearTimeout(remainPop.t); remainPop.t = setTimeout(() => { el.hidden = true; el.classList.remove('on', 'long'); }, 2600);
    if ((() => { try { return localStorage.getItem('gakko_dtut_seen') !== '1'; } catch (e) { return false; } })()) setTimeout(() => { if (S.mode === 'aim' && S.destroy) { S.dtut = true; try { localStorage.setItem('gakko_dtut_seen', '1'); } catch (e) { } tutAsk(); } }, 2700);   // 一度聞いたら、断っても途中でやめても、もう聞かない（設定からいつでも見られる）
  }
}
function setCaption(html) { html = W(html); if ($('caption').dataset.h !== html) { $('caption').dataset.h = html; $('caption').innerHTML = html; $('caption').classList.toggle('on', !!html); } }
const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const lineMesh = new THREE.Line(lineGeo, new THREE.LineDashedMaterial({ color: 0xffd36a, dashSize: 6, gapSize: 4, depthTest: false, transparent: true }));
lineMesh.renderOrder = 8; lineMesh.visible = false; scene.add(lineMesh);
function introLine(sl, k) {
  const a = new THREE.Vector3(sl.x, 3, sl.z), b = new THREE.Vector3(sl.x + (body.x - sl.x) * k, 3, sl.z + (body.z - sl.z) * k);
  lineGeo.setFromPoints([a, b]); lineMesh.computeLineDistances(); lineMesh.visible = true;
}
function routeAt(R, k) {
  let tot = 0; const L = []; for (let i = 0; i < R.length - 1; i++) { const l = Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]); L.push(l); tot += l; }
  let d = k * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const t = Math.min(1, d / L[i]); return [R[i][0] + (R[i + 1][0] - R[i][0]) * t, R[i][1] + (R[i + 1][1] - R[i][1]) * t]; } d -= L[i]; }
  return R[R.length - 1];
}
const ease = (k) => (k = Math.max(0, Math.min(1, k)), k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const bez = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
function skipCinematic() {
  if (S.mode === 'intro') endIntro();
  else if (S.mode === 'replay') finishReplay(true);
}

// ---------- ショット終了と判定 ----------
function rollOutcome() {
  const H = C.home, sl = H.sleeper, R = profile.roll, b = body, L = b.ori === 1 ? R.H : R.D, hx = Math.sin(b.a), hz = -Math.cos(b.a);
  const inRect = (x, z, m) => { const dx = x - b.x, dz = z - b.z; return Math.abs(dx * hx + dz * hz) < L / 2 + m && Math.abs(-dx * hz + dz * hx) < R.W / 2 + m; };
  if (S.bedHit || (H.broken && inRect(sl.x, sl.z, 9))) return 'crush';
  if (inRect(C.door.x, C.door.z, 7)) return 'door';
  return null;
}
function goalOutcome() {
  if (profile.roll) return rollOutcome();
  const H = C.home, sl = H.sleeper, g = gatePos(body);
  const dG = Math.hypot(g.x - sl.x, g.z - sl.z), dC = Math.hypot(body.x - sl.x, body.z - sl.z), dDoor = Math.hypot(g.x - C.door.x, g.z - C.door.z), facing = dG < dC;
  if (S.bedHit || (H.broken && dC < 11)) return 'crush';
  if (facing && dDoor < 10) return 'door';
  return null;
}
function onStopped() {
  const H = C.home, sl = H.sleeper, g = gatePos(body);
  const dG = Math.hypot(g.x - sl.x, g.z - sl.z), dC = Math.hypot(body.x - sl.x, body.z - sl.z);
  const dDoor = Math.hypot(g.x - C.door.x, g.z - C.door.z);
  const facing = dG < dC;
  let outcome = null;
  if (profile.roll) outcome = rollOutcome();
  else if ((S.bedHit || (H.broken && dC < 11))) outcome = 'crush';
  else if (facing && dDoor < 10) outcome = 'door';
  if (outcome) { S.outcome = outcome; startReplay(); return; }
  if (destroyOver()) return;
  S.mode = 'settle'; S.settleT = 0.7;
  S.yawT = yawToHome();
}
function outOfBounds() {
  S.strokes++; if (S.route.length) S.route[S.route.length - 1].miss = true;
  showBanner('場外！', ['#ffb3a0', '#ff5a36', '#a8170c'], '+1打 打ち直し', ['#4a4a55', '#2a2a32', '#121218'], [0.72, 0.58]); audio.play('out', 0.7, 1, 0);   // 水没・地盤沈下と同じアメコミ風の見出し
  if (!S.destroy) restore(S.snap);   // 破壊者モード：壊した物はそのまま
  Object.assign(body, { x: S.lastShotStart.x, z: S.lastShotStart.z, a: S.lastShotStart.a, y: S.lastShotStart.y ?? C.world.height(S.lastShotStart.x, S.lastShotStart.z), vy: 0, air: false, vx: 0, vz: 0, w: 0, moving: false });
  S.yawT = yawToHome();
  S.mode = 'settle'; S.settleT = 0.8;
  if (S.destroy) { body.wire = null; setTimeout(() => { if (S.mode === 'settle' || S.mode === 'aim') destroyOver(); }, 900); }
}

// ---------- リプレイ：3カメ ----------
const CAMS = [
  { name: '最後の1打', pre: 2.3, post: 0.9 },
  { name: '自宅の前から', pre: 1.7, post: 0.25 },
  { name: '寝ている本人', pre: 1.8, post: 1.6 },
];
function startReplay() {
  S.mode = 'replay'; S.finalSteps = S.shotSteps;
  S.hb = S.hbStep != null ? S.hbStep : S.finalSteps;
  S.rp = { cam: -1, holdT: 0 }; setHud(false); document.body.classList.add('cinema'); $('skip').hidden = false;
  showSuccess();
  setTimeout(() => nextCam(), 1300);
  S.rp.wait = true;
}
function nextCam() {
  if (S.mode !== 'replay') return;
  const rp = S.rp; rp.cam++; rp.wait = false;
  if (rp.cam >= CAMS.length) { finishReplay(false); return; }
  const cam = CAMS[rp.cam];
  restore(S.snap);
  const startStep = Math.max(0, S.hb - Math.round(cam.pre / STEP));
  S.silent = true;
  for (let i = 0; i < startStep; i++) { simStep(); fx.update(STEP); }
  S.silent = false;
  rp.step = startStep; rp.end = Math.min(S.finalSteps, S.hb + Math.round(cam.post / STEP)); rp.hold = 0; rp.acc = 0;

  if (rp.cam === 2) faceBedTowardSchool();
  setReplayCam(0, true);
}
function replayUpdate(dt) {
  const rp = S.rp; if (rp.wait) { playCamera(dt); applyCamera(0.5); return; }
  const cam = CAMS[rp.cam];
  const nearHit = Math.abs(rp.step - S.hb) * STEP;
  const scale = nearHit < 0.45 ? 0.28 : nearHit < 0.8 ? 0.6 : 1;
  // 自宅前カメ：学校がカメラに重なる直前でカット
  if (rp.cam === 1 && rp.step < rp.end && Math.hypot(body.x - S.camPos.x, body.z - S.camPos.z) < 15) rp.end = rp.step;
  if (rp.step < rp.end) {
    if (fx.hitstop > 0) { fx.hitstop -= dt; }
    else {
      rp.acc += dt * scale;
      while (rp.acc >= STEP && rp.step < rp.end) { simStep(); rp.step++; rp.acc -= STEP; fx.update(STEP); }
    }
  } else {
    const first = rp.hold === 0;
    rp.hold += dt; fx.update(dt * 0.6);
    if (rp.cam === 2) {
      // 玄関で止まった場合も、最後の揺れで壁だけパタンと倒れて校門が見える
      if (first && !C.home.broken) {
        const H = C.home, g = gatePos(body);
        const dx = g.x - H.obstacle.x, dz = g.z - H.obstacle.z, l = Math.hypot(dx, dz) || 1;
        for (const p of H.pieces) {
          const d = ((p.position.x - H.obstacle.x) * dx + (p.position.z - H.obstacle.z) * dz) / l;
          if (d > 2 && p.position.y < 3) launchMesh(p, -dx / l * 3, -dz / l * 3, 2, 0.4);
        }
        fx.puff(g.x, 1, g.z, 6, 3, 3); fx.addShake(0.5); audio.thud(1);
      }
      // 最後：本人が上半身を起こす
      const H = C.home, k = Math.max(0, Math.min(1, (rp.hold - 0.45) / 0.55)), e = 1 - Math.pow(1 - k, 3);
      H.sit(e); if (k > 0 && !rp.woke) { rp.woke = true; audio.play('wake', 0.7, 1, 0); }
      if (rp.hold > 1.15) {
        if (!S.bubble2) S.bubble2 = bubbleSprite(`…ほんとに${W('学校')}来た`);
        const hw = H.headG.getWorldPosition(tmpV2), bk = Math.min(1, (rp.hold - 1.15) / 0.2);
        S.bubble2.position.set(hw.x, hw.y + 0.55, hw.z); S.bubble2.scale.set(0.38 * S.bubble2.userData.aspect * bk, 0.38 * bk, 1);
      }
    }
    if (rp.hold > (rp.cam === 2 ? 3.0 : 0.35)) { setCaption(''); dropBubble(S.bubble2); S.bubble2 = null; nextCam(); }
  }
  setReplayCam(dt, false);
  placeSchool();
}
// 自宅まわりの候補地点から、学校が建物に隠れにくい場所を選ぶ
function pickCam2() {
  const H = C.home.obstacle, sl = C.home.sleeper;
  const cands = [[0, 7.6], [-6.4, 7.6], [6.4, 7.6], [-6.4, -7.4], [6.4, -7.4], [0, -7.6], [-6.6, 0], [6.6, 0]].map(([x, z]) => new THREE.Vector3(H.x + x, 1.8, H.z + z));
  const near = [];
  let best = cands[0], bestScore = 1e9;
  for (const c of cands) {
    let blocked = 0;
    const dx = body.x - c.x, dz = body.z - c.z, L = Math.hypot(dx, dz);
    C.world.query((c.x + body.x) / 2, (c.z + body.z) / 2, L / 2 + 5, near);
    for (const o of near) {
      if (o.r || !['house', 'shop', 'apt', 'tough', 'wall'].includes(o.kind)) continue;
      // 線分と箱の交差（スラブ法）
      let t0 = 0, t1 = 1;
      for (const [p, d, a, b] of [[c.x, dx, o.x0, o.x1], [c.z, dz, o.z0, o.z1]]) {
        if (Math.abs(d) < 1e-6) { if (p < a || p > b) { t0 = 2; break; } continue; }
        let ta = (a - p) / d, tb = (b - p) / d; if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      }
      if (t0 <= t1 && t1 > 0.05) blocked += o.kind === 'wall' || o.kind === 'tough' ? 3 : 1;
    }
    // 迫ってくる正面に近いほど良い
    const side = Math.abs(((c.x - sl.x) * dz - (c.z - sl.z) * dx) / (L || 1));
    const score = blocked * 10 + side * 0.4 - ((c.x - sl.x) * dx + (c.z - sl.z) * dz) / (L || 1);
    if (score < bestScore) { bestScore = score; best = c; }
  }
  return best;
}
function setReplayCam(dt, snap) {
  const rp = S.rp, H = C.home, sl = H.sleeper;
  const sx = body.x, sz = body.z;
  const ap = S.finalApproach; // 最後の一打の進行方向
  if (rp.cam === 0) {
    // 斜め：家の手前の斜め前方に据えたカメラが、迫る学校を追う
    // 中継の横カメラ：家の手前の進路を真横の高い所から見る。学校と家が両方入る
    const fx_ = Math.sin(ap), fz_ = Math.cos(ap), px_ = -fz_, pz_ = fx_;
    const side = S.cam1Side || 1;
    S.camPos.set(sl.x - fx_ * 22 + px_ * 48 * side, 34, sl.z - fz_ * 22 + pz_ * 48 * side);
    const k = snap ? 1 : 1 - Math.exp(-4 * dt);
    S.camLook.lerp(tmpV.set(sx * 0.6 + sl.x * 0.4, 4, sz * 0.6 + sl.z * 0.4), k); S.fov = 46;
    applyCamera(1);
  } else if (rp.cam === 1) {
    // 自宅前の低い位置から、迫ってくる学校を見上げる
    if (snap) S.cam2 = pickCam2();
    S.camPos.copy(S.cam2);
    const k = snap ? 1 : 1 - Math.exp(-8 * dt);
    S.camLook.lerp(tmpV.set(sx, 7, sz), k); S.fov = 62;
    applyCamera(1.3);
  } else {
    // 枕元の少し上から、寝ている本人と布団を画面下に入れて、学校が来る壁を見る
    const bx = -Math.sin(ap), bz = -Math.cos(ap);
    const d = Math.hypot(sx - sl.x, sz - sl.z);
    const hx = H.bed.position.x - Math.sin(H.bed.rotation.y) * 1.4, hz = H.bed.position.z - Math.cos(H.bed.rotation.y) * 1.4;
    S.camPos.set(hx - bx * 2.6 - bz * 0.35, 3.3, hz - bz * 2.6 + bx * 0.35);
    S.camLook.set(hx + bx * 7, 1.4, hz + bz * 7); S.fov = 62;
    const near = Math.max(0, 1 - (d - 8) / 45);
    fx.shake = Math.max(fx.shake, near * near * 0.8);
    if (Math.random() < near * 0.4) audio.rumble(near);
    H.alarm.position.y = 0.25 + Math.random() * near * 0.15; H.alarm.rotation.z = (Math.random() - .5) * near * 0.5;
    if (Math.random() < near * 0.5) fx.dust.spawn({ x: sl.x + (Math.random() - .5) * 5, y: 3.5, z: sl.z + (Math.random() - .5) * 5, vy: -1, life: 1.5, s0: 0.12, s1: 0.08, c0: [0.8, 0.75, 0.65], a: 0.9, drag: 0.5, grav: 4 });
    applyCamera(0.6);
  }
}
// 布団の足元を学校が来る方へ向ける（リプレイ3カメ用）
function faceBedTowardSchool() {
  const ap = S.finalApproach, bed = C.home.bed;
  bed.rotation.y = Math.atan2(-Math.sin(ap), -Math.cos(ap));
}
function finishReplay(skipped) {
  if (skipped && S.rp.cam < CAMS.length) { restore(S.snap); S.silent = true; for (let i = 0; i < S.finalSteps; i++) { simStep(); fx.update(STEP); } S.silent = false; }
  C.home.head.visible = true; setCaption('');
  S.mode = 'result'; document.body.classList.remove('cinema'); $('skip').hidden = true; $('rplabel').innerHTML = ''; $('rplabel').classList.remove('slow'); dropBubble(S.bubble2); S.bubble2 = null;
  C.home.sit(1);
  audio.chime(CHAR === 'company');
  showResult();
}
// その回でいちばん目立ったことを、起き上がった本人がつぶやく（上から順に当てはまったもの）
function mutter(o) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  if (S.destroy) {   // 破壊者モードは夜：寝ぼけたまま、ムニャムニャ言う
    const N = [
      [o.n === 1, ['ムニャ…夜中に、一瞬で来た…？', 'ムニャ…今の、夢…？']],
      [o.broken && o.dmg >= 1e6, ['ムニャ…町が燃えてる夢を見た…', 'ムニャ…夜景が明るすぎる…', 'ムニャ…花火大会…？']],
      [o.broken, ['ムニャ…天井が無い…星がきれい…', 'ムニャ…夜風が寒い…', 'ムニャ…布団しか残ってない…']],
      [o.n >= 8, ['ムニャ…何時だと思ってるの…', 'ムニャ…待ってたら朝になる…']],
      [o.dmg >= 5e5, ['ムニャ…サイレンがうるさい…', 'ムニャ…外が昼みたいに明るい…']],
      [true, ['ムニャ…まだ夜中だよ…', 'ムニャムニャ…あと5時間…', 'ムニャ…おやすみ…', 'ムニャ…学校、夜は来なくていい…']],
    ];
    return pick(N.find(([c]) => c)[1]);
  }
  const L = [
    [o.n === 1, ['…え、一瞬で来た？', '寝返りしたら、もう学校だった', '目覚ましより早い']],
    [o.broken && o.dmg >= 1e6, ['家どころか、町が無い…', '窓の外、何も無いんだけど', 'これ、誰が弁償するの']],
    [o.broken, ['…家、無いんだけど', '起きたら、天井が無かった', '布団しか残ってない', '風通しが良すぎる']],
    [o.n >= 10, ['…待ちくたびれて二度寝してた', '遅い。もう昼だよ', 'どこで道草してたの']],
    [o.dmg >= 5e5, ['外がやけに騒がしいな…', 'サイレンが鳴りやまない', 'ヘリの音で目が覚めた']],
    [o.n <= 2, ['早っ。まだ目覚まし鳴ってない', 'これなら毎日来てほしい']],
    [o.n >= 6, ['…けっこう待った', '途中で寝返り3回した']],
    [!o.broken, ['玄関開けたら、学校がいた', 'ちゃんと玄関まで来てくれた', '家が無事で、ほっとした']],
    [true, ['…ほんとに来た', 'まだ眠い']],
  ];
  return pick(L.find(([c]) => c)[1]);
}
// 残り3打になったら、画面の真ん中に残りの数をバンと出す
function remainPop(n) {
  const el = $('remain'); el.innerHTML = `<small>あと</small><b>${n}</b><small>打</small>`; el.hidden = false;
  el.classList.remove('on', 'long'); void el.offsetWidth; el.classList.add('on'); fx.addShake(0.5);
  if (!S.silent) { audio.play('impact_sub', 0.8, 0.9, 0); audio.play('ui_locked', 0.5, 0.8, 0); }
  clearTimeout(remainPop.t); remainPop.t = setTimeout(() => { el.hidden = true; el.classList.remove('on'); }, 1300);
}
// 破壊者モード：決められた打数を使い切ってもゴールできなければ失敗
function destroyOver() {
  if (!S.destroy) return false;
  const left = dLimit() - S.strokes;
  if (left > 0) { if (left <= 3 && !S.remShown) { S.remShown = true; remainPop(left); } return false; }
  S.outcome = 'fail'; S.mode = 'result'; setHud(false); audio.scrape(0); audio.play('sink_fail', 0.7, 0.9, 0);
  showResult(); return true;
}
function showResult() {
  if (S.destroy) { showDestroyResult(); return; }
  $('share').hidden = false;
  const broken = !!C.home.broken, n = S.strokes;
  const SL = starLine(C.def.id), got = [n <= SL[2], n <= SL[1], n <= SL[0]], cnt = got.filter(Boolean).length;
  $('callouts').innerHTML = '';
  $('rtitle').textContent = W('逆登校ランク');
  // 星は1個ずつ、光りながら埋まっていく
  clearTimeout(showResult.st || 0); (showResult.sts || []).forEach(clearTimeout);
  [...$('rstars').children].forEach((el) => { el.classList.remove('on', 'pop'); });
  showResult.sts = [...$('rstars').children].map((el, i) => i < cnt ? setTimeout(() => { el.classList.add('on', 'pop'); audio.play('star', 0.6, 1 + i * 0.12, 0); }, 450 + i * 420) : 0);
  if (cnt === 3) audio.play('fanfare', 0.5, 1, 0, 0.45 + 3 * 0.42);
  const mt = W(mutter({ n, broken, dmg: S.damage }));
  S.res = { n, cnt, mt };
  $('rsub').innerHTML = `<small>本人</small>「${mt}」`;
  const best = loadBest(), id = bestId(C.def.id), prev = best[id];
  const record = !prev || n < prev;
  if (record) { best[id] = n; saveBest(best); if (prev) audio.play('new_record', 0.55, 1, 0, cnt === 3 ? 2.2 : 0.7); }
  const stars = loadStars(); if ((stars[id] || 0) < cnt) { stars[id] = cnt; saveStars(stars); }
  $('rgolf').innerHTML = `<b>${n}</b><span>${W('打で逆登校')}</span>`;
  const cond = (ok, t) => `<div class="cond${ok ? ' ok' : ''}"><i>★</i>${W(t)}</div>`;
  $('rnums').innerHTML = cond(got[0], `${SL[2]}打以内に逆登校`) + cond(got[1], `${SL[1]}打以内に逆登校`) + cond(got[2], `${SL[0]}打以内に逆登校`)
    + `<div><small>最短記録</small><b class="${record ? 'rec' : ''}">${best[id]}打</b>${record ? '<em class="rec">記録更新</em>' : ''}</div><div><small>被害総額</small><b>${yen(S.damage)}</b></div>`;
  $('rlabel').textContent = W(`ステージ ${S.course + 1}　${C.def.name}`);
  $('again').textContent = 'もう一度';
  $('result').hidden = false; $('result').dataset.kind = S.outcome;
  prepareShare();
}
function showDestroyResult() {
  const fail = S.outcome === 'fail', n = S.strokes, id = bestId(C.def.id), db = loadDBest(), prev = db[id] || 0;
  const record = !fail && S.damage > prev;
  if (record) { db[id] = S.damage; saveDBest(db); }
  $('callouts').innerHTML = '';
  $('rtitle').textContent = fail ? W('逆登校失敗') : W('逆登校成功');
  $('rsub').innerHTML = fail ? `${dLimit()}打以内に家まで届かなかった…` : `<small>本人</small>「${W(mutter({ n, broken: !!C.home.broken, dmg: S.damage }))}」`;
  { const man = S.damage, big = man >= 10000, num = big ? (man / 10000 >= 100 ? Math.round(man / 10000).toLocaleString() : (man / 10000).toFixed(1)) : Math.round(man).toLocaleString();
    $('rgolf').innerHTML = `<span class="dl">被害総額</span><span class="dv"><b${num.length >= 6 ? ' class="long"' : ''}>${num}</b><i>${big ? '億円' : '万円'}</i></span>`; }
  $('rnums').innerHTML = `<div><small>打数</small><b>${fail ? `${dLimit()}打で届かず` : n + '打'}</b></div>`
    + `<div><small>最高記録</small><b class="${record ? 'rec' : ''}">${(record ? S.damage : prev) ? yenH(record ? S.damage : prev) : '—'}</b>${record ? '<em class="rec">記録更新</em>' : ''}</div>`
    + (fail ? '<div><small>記録</small><b>失敗のため記録なし</b></div>' : '');
  $('rlabel').textContent = W(`破壊モード　ステージ ${S.course + 1}　${C.def.name}`);
  $('again').textContent = 'もう一度';
  S.res = { n, cnt: 0, mt: '' };
  $('result').hidden = false; $('result').dataset.kind = fail ? 'fail' : S.outcome;
  if (!fail) { audio.play('fanfare', 0.5, 1, 0, 0.4); prepareShare(); }
  $('share').hidden = fail;
}
// ---------- 結果の共有画像（上：真上から見た打ち筋、下：家の前に学校が来ている絵） ----------
// その瞬間のシーンを、一時的に画面の大きさを変えて描き、すぐ2Dのキャンバスへ写す
function grabScene(cam, w, h, retro) {
  const s0 = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio(), fog = scene.fog;
  const hidden = []; scene.traverse((o) => { if ((o.isSprite || o === lineMesh) && o.visible) { o.visible = false; hidden.push(o); } });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  if (cam.isOrthographicCamera) scene.fog = null;
  if (retro && RETRO) { postRT.setSize(w, h); renderer.setRenderTarget(postRT); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(postScene, postCam); }
  else renderer.render(scene, cam);
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0);
  scene.fog = fog; hidden.forEach((o) => { o.visible = true; });
  renderer.setPixelRatio(pr); renderer.setSize(s0.x, s0.y, false);
  return c;
}
// 斜体の見出しを、文字ごとに大きさと色を変えて1行に組む（黒い影 → 黒フチ → 塗り）
function drawTitleRun(g, segs, x, y, skew) {
  g.save(); g.lineJoin = 'round'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.transform(1, 0, -skew, 1, y * skew, 0);
  const ws = segs.map((sg) => { g.font = sg.font; return g.measureText(sg.t).width + (sg.gap || 0); });
  for (const pass of [0, 1, 2]) {
    let cx = x;
    segs.forEach((sg, k) => {
      g.font = sg.font; const sz = sg.size, by = y + (sg.dy || 0);
      if (pass === 0) { g.fillStyle = 'rgba(0,0,0,.55)'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = sz * 0.2; g.strokeText(sg.t, cx + sz * 0.06, by + sz * 0.07); }
      else if (pass === 1) { g.strokeStyle = '#141417'; g.lineWidth = sz * 0.17; g.strokeText(sg.t, cx, by); }
      else {
        if (Array.isArray(sg.fill)) { const gr = g.createLinearGradient(0, by - sz * 0.8, 0, by + sz * 0.05); sg.fill.forEach((c, n) => gr.addColorStop(n / (sg.fill.length - 1), c)); g.fillStyle = gr; } else g.fillStyle = sg.fill;
        g.fillText(sg.t, cx, by);
      }
      cx += ws[k];
    });
  }
  g.restore();
  return ws.reduce((a, b) => a + b, 0);
}
// 星（文字の★はフォントに無いので図形で描く）
function starPath(g, cx, cy, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); }
function drawStars(g, x, y, sz, cnt) {
  for (let i = 0; i < 3; i++) { const cx = x + sz / 2 + i * sz * 1.12, cy = y + sz / 2;
    g.lineJoin = 'round'; starPath(g, cx, cy + 3, sz / 2); g.fillStyle = 'rgba(0,0,0,.5)'; g.fill();
    starPath(g, cx, cy, sz / 2); g.lineWidth = sz * 0.16; g.strokeStyle = '#141417'; g.stroke();
    g.fillStyle = i < cnt ? '#ff9f0a' : '#55555e'; g.fill(); if (i < cnt) { g.save(); g.clip(); g.fillStyle = '#ffd60a'; g.fillRect(cx - sz, cy - sz, sz * 2, sz * 0.55); g.restore(); } }
}
// 共有画像の見出し。いくつかの案を描き分ける（x,y は1行目のベースライン左端。戻り値は見出しの下端）
const SHARE_TITLE = 'G';
function drawShareTitle(g, style, n, word, x, y, maxW) {
  const NUMF = (px) => `italic 800 ${px}px "Saira", ${COMIC_FONT}`, JF = (px) => `900 ${px}px ${COMIC_FONT}`;
  const grad = (y0, y1, cols) => { const gr = g.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c)); return gr; };
  const YEL = ['#fff6b0', '#ffd60a', '#ff9f0a'], ORG = ['#ffe14d', '#ff9f0a', '#ff5a00'];
  const meas = (t, f) => { g.font = f; return g.measureText(t).width; };
  const run = (segs, skew, outer, inner, shadow) => {   // segs: {t,f,size,fill,gap,dy}
    let w = 0; segs.forEach((sg) => { sg.w = meas(sg.t, sg.f) + (sg.gap || 0); w += sg.w; });
    const sc = Math.min(1, maxW / (w + 40));
    g.save(); g.translate(x, y); g.scale(sc, sc); g.transform(1, 0, -skew, 1, 0, 0); g.lineJoin = 'round'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    const pass = (fn) => { let cx = 0; segs.forEach((sg) => { g.font = sg.f; fn(sg, cx, sg.dy || 0); cx += sg.w; }); };
    if (shadow) pass((sg, cx, dy) => { g.fillStyle = 'rgba(0,0,0,.55)'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = sg.size * (outer ? 0.34 : 0.2); g.strokeText(sg.t, cx + sg.size * 0.05, dy + sg.size * 0.07); });
    if (outer) pass((sg, cx, dy) => { g.strokeStyle = outer; g.lineWidth = sg.size * 0.3; g.strokeText(sg.t, cx, dy); });
    if (inner) pass((sg, cx, dy) => { g.strokeStyle = inner; g.lineWidth = sg.size * (outer ? 0.13 : 0.17); g.strokeText(sg.t, cx, dy); });
    pass((sg, cx, dy) => { g.fillStyle = Array.isArray(sg.fill) ? grad(dy - sg.size * 0.75, dy + sg.size * 0.05, sg.fill) : sg.fill; g.fillText(sg.t, cx, dy); });
    g.restore(); return { w: w * sc, sc };
  };
  const N = String(n);
  if (style === 'A') { // 黄色の大きい数字＋黒フチ。「で」は小さく灰色
    run([{ t: N, f: NUMF(260), size: 260, fill: YEL, gap: 12 }, { t: '打', f: JF(118), size: 118, fill: '#fff', gap: 6 }, { t: 'で', f: JF(80), size: 80, fill: '#b9b9c4', gap: 12 }, { t: word, f: JF(128), size: 128, fill: ORG }], 0.12, null, '#141417', true);
    return y + 40;
  }
  if (style === 'B') { // スポーツ中継風：黒い斜めの帯の上に、黄色い数字と白・オレンジの文字
    const segs = [{ t: N, f: NUMF(230), size: 230, fill: '#ffd60a', gap: 14 }, { t: '打', f: JF(104), size: 104, fill: '#fff', gap: 4 }, { t: 'で', f: JF(72), size: 72, fill: '#9a9aa6', gap: 10 }, { t: word, f: JF(112), size: 112, fill: '#ff9f0a' }];
    let w = 0; segs.forEach((sg) => { w += meas(sg.t, sg.f) + (sg.gap || 0); }); const sc = Math.min(1, maxW / (w + 80));
    g.save(); g.translate(x - 20, y); g.scale(sc, sc); g.transform(1, 0, -0.2, 1, 0, 0);
    g.fillStyle = 'rgba(16,16,20,.88)'; g.fillRect(-10, -170, w + 80, 200); g.fillStyle = '#ff9f0a'; g.fillRect(-10, 30, w + 80, 14); g.fillStyle = '#ffd60a'; g.fillRect(-10, -170, 18, 200);
    g.restore();
    run(segs, 0.12, null, null, false);
    return y + 60;
  }
  if (style === 'C') { // ステッカー風：太い白フチ＋黒フチ、数字はオレンジ
    run([{ t: N, f: NUMF(250), size: 250, fill: ['#ffb04a', '#ff6a00', '#e23a00'], gap: 18 }, { t: '打', f: JF(112), size: 112, fill: '#16161a', gap: 8 }, { t: 'で', f: JF(76), size: 76, fill: '#8a8a96', gap: 14 }, { t: word, f: JF(124), size: 124, fill: ['#ffe14d', '#ffc400', '#ff9f0a'] }], 0.1, '#ffffff', '#141417', true);
    return y + 50;
  }
  if (style === 'D') { // 2段組み：1段目に「数字＋打」を特大、2段目に「で逆登校」をオレンジの帯で
    run([{ t: N, f: NUMF(300), size: 300, fill: YEL, gap: 14 }, { t: '打', f: JF(150), size: 150, fill: '#fff' }], 0.12, null, '#141417', true);
    const y2 = y + 130, tw = meas(word, JF(96)) + meas('で', JF(70)) + 90;
    g.save(); g.translate(x + 30, y2); g.transform(1, 0, -0.18, 1, 0, 0); g.fillStyle = '#ff9f0a'; g.fillRect(0, -92, tw, 116); g.fillStyle = '#141417'; g.fillRect(6, -86, tw - 12, 104); g.restore();
    const yy = y; y = y2; const sx = x; x = x + 70;
    run([{ t: 'で', f: JF(70), size: 70, fill: '#9a9aa6', gap: 10 }, { t: word, f: JF(96), size: 96, fill: ORG }], 0.12, null, null, false);
    x = sx; y = yy; return y2 + 50;
  }
  if (style === 'E') { // 数字をオレンジのバッジに入れる
    const bs = 230, bx = x, by = y - bs + 30;
    g.save(); g.translate(bx + bs / 2, by + bs / 2); g.rotate(-0.08);
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.roundRect(-bs / 2 + 8, -bs / 2 + 10, bs, bs, 44); g.fill();
    g.fillStyle = '#141417'; g.beginPath(); g.roundRect(-bs / 2 - 8, -bs / 2 - 8, bs + 16, bs + 16, 52); g.fill();
    g.fillStyle = grad(-bs / 2, bs / 2, ['#ffd24a', '#ff9f0a', '#ff6a00']); g.beginPath(); g.roundRect(-bs / 2, -bs / 2, bs, bs, 44); g.fill();
    g.font = NUMF(n >= 10 ? 170 : 220); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#141417'; g.fillText(N, 4, 12); g.fillStyle = '#fff'; g.fillText(N, 0, 6);
    g.restore();
    const sx = x, yy = y; x = sx + bs + 30; y = yy - 104;
    run([{ t: '打', f: JF(104), size: 104, fill: '#fff', gap: 6 }, { t: 'で', f: JF(72), size: 72, fill: '#b9b9c4' }], 0.1, null, '#141417', true);
    y = yy + 14;
    run([{ t: word, f: JF(132), size: 132, fill: ORG }], 0.1, null, '#141417', true);
    x = sx; y = yy; return y + 60;
  }
  if (style === 'F') { // 縦に積む：「数字打」を特大、下に「で逆登校」を黄色〜オレンジで
    run([{ t: N, f: NUMF(320), size: 320, fill: ['#ffffff', '#fff2a8', '#ffd60a'], gap: 6 }, { t: '打', f: JF(140), size: 140, fill: YEL }], 0.14, null, '#141417', true);
    const yy = y, sx = x; y = y + 130; x = x + 40;
    run([{ t: 'で', f: JF(84), size: 84, fill: '#c8c8d0', gap: 10 }, { t: word, f: JF(124), size: 124, fill: ORG }], 0.14, null, '#141417', true);
    const ret = y + 40; y = yy; x = sx; return ret;
  }
  if (style === 'G') { // 2段・中央揃え：1段目「数字・打・で」、2段目「逆登校」
    const L1 = [{ t: N, f: NUMF(300), size: 300, fill: ['#ffffff', '#fff2a8', '#ffd60a'], gap: 6 }, { t: '打', f: JF(136), size: 136, fill: '#fff', gap: 4 }, { t: 'で', f: JF(96), size: 96, fill: '#fff' }];
    const L2 = [{ t: word, f: JF(132), size: 132, fill: ORG }];
    const wOf = (segs) => segs.reduce((a, sg) => a + meas(sg.t, sg.f) + (sg.gap || 0), 0);
    // ここでの y は見出しの「上辺」。数字の頭（黒フチ込み）がそこに来るように1段目の基準線を決める
    const SK = 0.22, w1 = wOf(L1), w2 = wOf(L2), bw = Math.max(w1, w2), sc = Math.min(1, maxW / (bw + 300 * SK + 40));
    g.font = L1[0].f; const asc = g.measureText(N).actualBoundingBoxAscent || 215;
    const sx = x + 300 * SK * sc, b1 = y + (asc + 2) * sc, mw = maxW; maxW = 1e9;
    g.save(); g.translate(sx, b1); g.scale(sc, sc);
    x = (bw - w1) / 2; y = 0; run(L1, SK, null, '#141417', true);
    x = (bw - w2) / 2 - 150 * SK; y = 152; run(L2, SK, null, '#141417', true);
    g.restore(); maxW = mw;
    drawShareTitle.right = sx + bw * sc + 20 * sc;   // 見出しの右端（目安）
    return b1 + 152 * sc;   // 2段目の基準線
  }
  return y;
}
async function buildShareCard() {
  try { await Promise.all([document.fonts.load('italic 800 100px "Saira"', '0123456789'), document.fonts.load(`900 100px ${COMIC_FONT}`, '打で逆登校出社ネボケモンスター学来い被害総額円億万')]); } catch (e) { }
  const CW = 1080, CH = 1350, out = document.createElement('canvas'); out.width = CW; out.height = CH;
  const g = out.getContext('2d'), F = (wt, px) => `${wt} ${px}px ${COMIC_FONT}`;
  const H = C.home, ho = H.obstacle, res = S.res || { n: S.strokes, cnt: 0, mt: '' }, b = body;
  // --- 全面：布団の本人ごしに、来てしまった学校を見上げる（ゲームと同じ粗さと色味） ---
  const tall = CHAR === 'company' && b.ori !== 1 ? 28 : 12, K = window.__shotK || [5.5, 2.4, 0.35, 74, 0.5, 0.42];
  const sl = H.sleeper, fx_ = b.x - sl.x, fz_ = b.z - sl.z, fl = Math.hypot(fx_, fz_) || 1, vx = fx_ / fl, vz = fz_ / fl;
  const pc = new THREE.PerspectiveCamera(K[3], CW / CH, K[0] * 0.75, 2000), gy = C.world.height(b.x, b.z); // 布団より手前のがれきは写さない
  pc.position.set(sl.x - vx * K[0] + vz * K[0] * K[2], sl.y + K[1], sl.z - vz * K[0] - vx * K[0] * K[2]);
  pc.lookAt(sl.x + fx_ * K[5], gy + Math.min(tall * K[4], 5), sl.z + fz_ * K[5]); pc.updateMatrixWorld();
  const pil = H.pillar && H.pillar.visible; if (H.pillar) H.pillar.visible = false;
  // 壊れた家のかけらは手前をふさぐので写さない（布団と本人だけ残る）
  const hidP = H.broken ? H.pieces.filter((m) => m.visible) : []; hidP.forEach((m) => { m.visible = false; });
  const RH = Math.min(RES_H, 400), shot = grabScene(pc, Math.round(RH * CW / CH), RH, true);   // ゲーム画面と同じ縦400ドット
  if (H.pillar) H.pillar.visible = pil; hidP.forEach((m) => { m.visible = true; });
  g.imageSmoothingEnabled = false; g.drawImage(shot, 0, 0, CW, CH);
  // 上下を少し暗くして文字を読みやすく
  let gr = g.createLinearGradient(0, 0, 0, 520); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, CW, 520);
  gr = g.createLinearGradient(0, CH - 330, 0, CH); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.78)'); g.fillStyle = gr; g.fillRect(0, CH - 330, CW, 330);
  // 背景（絵）だけをレトロ調に仕上げる。ワイプと文字はこの後にくっきり描く
  if (!window.__noRetroCard) { const r = retroCard(out); g.clearRect(0, 0, CW, CH); g.drawImage(r, 0, 0); }
  // --- 一番上：正式なタイトルと #ボケモン を1行で中央に ---
  g.textBaseline = 'alphabetic'; g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
  { const T1 = 'ネボケモンスター 学校が来い／会社が来い　', T2 = '#ボケモン'; let fs = 36; g.font = F(900, fs);
    let w = g.measureText(T1 + T2).width; if (w > CW - 70) { fs = Math.floor(fs * (CW - 70) / w); g.font = F(900, fs); w = g.measureText(T1 + T2).width; }
    const x = (CW - w) / 2; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText(T1, x, 76); g.fillStyle = '#ff9f0a'; g.fillText(T2, x + g.measureText(T1).width, 76); }
  g.restore();
  // --- 左：見出し（2段・中央揃え）。右：ルート図とステージ名。上辺と下辺をそろえる ---
  // ルート図は見出しと同じ高さ（上辺＝数字の頭、下辺＝2段目の下）にして、残りの幅いっぱいに置く
  const TOP = 124, tBase = drawShareTitle(g, window.__titleStyle || SHARE_TITLE, res.n, W('逆登校'), 40, TOP, 600);
  const MX = Math.round(Math.min(CW - 36 - 300, drawShareTitle.right + 40)), MY = TOP, MW = CW - 36 - MX, MH = Math.round(tBase + 14 - MY);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  const pts = S.route.flatMap((r) => r.pts).concat([[ho.x, ho.z]]);
  for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const BAND = 92, asp = MW / (MH - BAND);   // 下の帯（ステージ名）にかからない範囲に打ち筋を収める
  let cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  let vw = Math.max(x1 - x0, 60) * 1.18 + 30, vh = Math.max(z1 - z0, 60) * 1.18 + 30; if (vw / vh > asp) vh = vw / asp; else vw = vh * asp;
  { const vh2 = vh * MH / (MH - BAND); cz += (vh2 - vh) / 2; vh = vh2; }
  const oc = new THREE.OrthographicCamera(-vw / 2, vw / 2, vh / 2, -vh / 2, 1, 900);
  oc.position.set(cx, 400, cz); oc.up.set(0, 0, -1); oc.lookAt(cx, 0, cz); oc.updateMatrixWorld();
  const map = grabScene(oc, MW, MH, false);
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 24; g.shadowOffsetY = 8; g.fillStyle = '#141417'; rr(MX - 6, MY - 6, MW + 12, MH + 12, 26); g.fill(); g.restore();
  g.save(); rr(MX, MY, MW, MH, 20); g.clip(); g.drawImage(map, MX, MY, MW, MH); g.fillStyle = 'rgba(10,10,20,.25)'; g.fillRect(MX, MY, MW, MH);
  const P = (x, z) => [MX + ((x - cx) / vw + 0.5) * MW, MY + ((z - cz) / vh + 0.5) * MH];
  const COLS = ['#ff9f0a', '#ffd60a', '#30d158', '#64d2ff', '#bf5af2', '#ff375f'];
  g.lineCap = 'round'; g.lineJoin = 'round';
  S.route.forEach((r, i) => {
    g.setLineDash(r.miss ? [9, 9] : []);
    for (const [lw, st] of [[10, '#141417'], [5, COLS[i % COLS.length]]]) { g.lineWidth = lw; g.strokeStyle = st; g.beginPath(); r.pts.forEach(([x, z], k) => { const [px, py] = P(x, z); k ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); }
  });
  g.setLineDash([]);
  { const [px, py] = P(ho.x, ho.z); g.fillStyle = '#141417'; g.beginPath(); g.arc(px, py, 18, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 14, 0, 7); g.fill();
    g.fillStyle = '#e5352b'; g.beginPath(); g.moveTo(px - 8, py + 1); g.lineTo(px, py - 7); g.lineTo(px + 8, py + 1); g.fill(); g.fillRect(px - 6, py, 12, 7); }
  S.route.forEach((r, i) => {
    const [px, py] = P(r.pts[0][0], r.pts[0][1]);
    g.fillStyle = '#141417'; g.beginPath(); g.arc(px, py, 16, 0, 7); g.fill(); g.fillStyle = COLS[i % COLS.length]; g.beginPath(); g.arc(px, py, 12.5, 0, 7); g.fill();
    g.fillStyle = '#141417'; g.font = F(900, 17); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), px, py + 1);
  });
  g.restore();
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; rr(MX, MY, MW, MH, 20); g.stroke();
  // ステージ名はルート図の下の端に帯で重ねる
  g.save(); rr(MX, MY, MW, MH, 20); g.clip();
  const lg = g.createLinearGradient(0, MY + MH - 96, 0, MY + MH); lg.addColorStop(0, 'rgba(10,10,14,0)'); lg.addColorStop(0.45, 'rgba(10,10,14,.75)'); lg.addColorStop(1, 'rgba(10,10,14,.9)');
  g.fillStyle = lg; g.fillRect(MX, MY + MH - 96, MW, 96);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ff9f0a'; g.font = F(900, 24); g.fillText(`ステージ${S.course + 1}`, MX + 18, MY + MH - 50);
  g.fillStyle = '#fff'; g.font = F(900, 32); g.fillText(C.def.name, MX + 18, MY + MH - 16); g.restore();
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; rr(MX, MY, MW, MH, 20); g.stroke();
  g.textBaseline = 'alphabetic';
  // --- 下：被害総額 ---
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(255,255,255,.65)'; g.font = F(700, 30); g.fillText('被害総額', 44, CH - 56);
  g.fillStyle = '#ffd60a'; g.font = F(900, 48); g.fillText(yen(S.damage), 184, CH - 54);
  return out;
}
// 共有画像の背景の仕上げ：レトロゲームの画面写真風（1/2のドット・色数を減らして網目でつなぐ・うすい走査線）
function retroCard(src) {
  const D = 2, w = Math.round(src.width / D), h = Math.round(src.height / D);
  const sm = document.createElement('canvas'); sm.width = w; sm.height = h;
  const sg = sm.getContext('2d'); sg.imageSmoothingEnabled = true; sg.imageSmoothingQuality = 'high'; sg.drawImage(src, 0, 0, w, h);
  const im = sg.getImageData(0, 0, w, h), d = im.data;
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], LV = [6, 6, 5];   // 赤・緑・青の段階（6×6×5＝180色。網目は控えめ）
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, t = (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
    for (let c = 0; c < 3; c++) { const n = LV[c] - 1, v = d[i + c] / 255 * n + t * 0.7; d[i + c] = Math.round(Math.min(n, Math.max(0, Math.round(v))) / n * 255); }
  }
  sg.putImageData(im, 0, 0);
  const out = document.createElement('canvas'); out.width = src.width; out.height = src.height;
  const g = out.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(sm, 0, 0, out.width, out.height);
  g.fillStyle = 'rgba(0,0,0,.1)'; for (let y = D - 1; y < out.height; y += D) g.fillRect(0, y, out.width, 1);   // ドット1段ごとに1本の走査線
  return out;
}
// 共有の準備：結果が出たらすぐ画像を作っておく（ボタンを押した瞬間に待たずに共有メニューを開くため。
// iPhoneは「押してから時間がたつ」と共有を止めることがある）
let SHARE = null;
// 共有する文に入れる、遊べるページのURL（ページの中から見える自分のURLは、外の人には開けない仮のものなので使わない）
const GAME_URL = /(^|\.)(github\.io|heiseimakki\.com|heiseimakki\.games|pages\.dev)$/.test(location.hostname) ? location.origin + location.pathname.replace(/index\.html$/, '') : 'https://claude.ai/artifact/7sgi9KCCgHKFCWpvyV12qT';   // GitHubに置いた版はそのページのURL
// ---------- いちばん壊した5秒を動画にする ----------
// 打っている間だけ、画面の絵を小さく（長い辺640px）JPEGにして1秒12枚ためる。
// 「直前3.5秒で被害額がいちばん増えた所」を見つけたら、その後1.5秒も足した5秒をとっておく。結果画面で動画にする
const CLIP = { fps: 12, ring: [], best: null, gain: 0, until: 0, acc: 0, cv: null, g: null, video: null, id: 0 };
function clipReset() { CLIP.ring = []; CLIP.best = null; CLIP.gain = 0; CLIP.until = 0; CLIP.acc = 0; CLIP.id++; CLIP.making = false; if (CLIP.video && CLIP.video.url) URL.revokeObjectURL(CLIP.video.url); CLIP.video = null; }
function clipCapture(dt) {
  if (!dt || S.silent || !document.body.classList.contains('playing')) return;
  if (S.mode !== 'moving' && S.mode !== 'settle' && S.mode !== 'sinking') return;
  CLIP.acc += dt; if (CLIP.acc < 1 / CLIP.fps) return; CLIP.acc %= 1 / CLIP.fps;
  const src = renderer.domElement, k = 640 / Math.max(src.width, src.height), w = Math.round(src.width * k / 2) * 2, h = Math.round(src.height * k / 2) * 2;
  if (!CLIP.cv) { CLIP.cv = document.createElement('canvas'); CLIP.g = CLIP.cv.getContext('2d'); }
  if (CLIP.cv.width !== w || CLIP.cv.height !== h) { CLIP.cv.width = w; CLIP.cv.height = h; }
  try { CLIP.g.drawImage(src, 0, 0, w, h); } catch (e) { return; }
  const f = { t: S.t, dmg: S.damage, w, h, blob: null };
  CLIP.cv.toBlob((b) => { f.blob = b; }, 'image/jpeg', 0.72);
  const ring = CLIP.ring; ring.push(f);
  while (ring.length && f.t - ring[0].t > 5) ring.shift();
  if (CLIP.best && f.t <= CLIP.until) { CLIP.best.push(f); while (f.t - CLIP.best[0].t > 5) CLIP.best.shift(); }   // 見つけた後の1.5秒を足す
  let i0 = 0; while (i0 < ring.length - 1 && f.t - ring[i0].t > 3.5) i0++;
  const gain = f.dmg - ring[i0].dmg;
  if (gain > CLIP.gain * 1.05 && gain > 0) { CLIP.gain = gain; CLIP.best = ring.slice(); CLIP.until = f.t + 1.5; }
}
// 動画を作る（約5秒かかる。録画は画面の絵を2倍に拡大してドットのまま。上にタイトル、下にステージ名と被害額）
const clipLogo = new Image(); clipLogo.src = 'logo/title.webp';
async function makeClip() {
  const stageNo = S.course + 1, stageName = C.def.name, stageId = C.def.id;   // 時間のかかる処理の前に控える（途中でステージが変わってもずれない）
  const fr = (CLIP.best || []).filter((f) => f.blob); if (fr.length < CLIP.fps * 1.5 || !window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return null;
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const type = types.find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }); if (!type) return null;
  const imgs = []; for (const f of fr) { try { imgs.push(await createImageBitmap(f.blob)); } catch (e) { } }
  if (imgs.length < fr.length * 0.8) return null;
  const sc = 2, CW = fr[0].w * sc, CH = fr[0].h * sc, cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const g = cv.getContext('2d'), name = stageName, d0 = fr[0].dmg, U = Math.min(CW, CH) / 720;
  const draw = (i) => {
    g.imageSmoothingEnabled = false; g.drawImage(imgs[Math.min(i, imgs.length - 1)], 0, 0, CW, CH);
    g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, 0, CW, 150 * U); g.fillRect(0, CH - 170 * U, CW, 170 * U);
    g.imageSmoothingEnabled = true;
    if (clipLogo.complete && clipLogo.naturalWidth) { const lw = Math.min(CW * 0.62, 520 * U), lh = lw * clipLogo.naturalHeight / clipLogo.naturalWidth; g.drawImage(clipLogo, (CW - lw) / 2, (150 * U - lh) / 2, lw, lh); }
    const f = fr[Math.min(i, fr.length - 1)];
    g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    const txt = (t, x, y, size, col, al = 'left', font = 'var(--jp)') => { g.font = `900 ${size}px ${font === 'num' ? '"Saira", sans-serif' : '"Hiragino Sans","Noto Sans JP",sans-serif'}`; g.textAlign = al; g.lineWidth = size * 0.22; g.strokeStyle = '#121216'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
    txt(`ステージ${stageNo}　${name}`, 28 * U, CH - 112 * U, 30 * U, '#fff');
    txt('被害', 28 * U, CH - 40 * U, 30 * U, 'rgba(255,255,255,.85)');
    txt(yen(f.dmg), 108 * U, CH - 38 * U, 58 * U, '#ffb020');
    txt('#ボケモン', CW - 28 * U, CH - 112 * U, 28 * U, 'rgba(255,255,255,.85)', 'right');
  };
  draw(0);
  const stream = cv.captureStream(30), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4e6 }), parts = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
  const done = new Promise((r) => { rec.onstop = r; });
  rec.start();
  const step = 1000 / CLIP.fps, t0 = performance.now(), total = imgs.length + Math.round(CLIP.fps * 0.6);   // 最後に0.6秒止める
  for (let i = 0; i < total; i++) { draw(i); const wait = t0 + (i + 1) * step - performance.now(); await new Promise((r) => setTimeout(r, Math.max(0, wait))); }
  rec.stop(); await done; stream.getTracks().forEach((t) => t.stop()); imgs.forEach((b) => b.close && b.close());
  const mime = type.split(';')[0], blob = new Blob(parts, { type: mime }); if (!blob.size) return null;
  const ext = mime === 'video/mp4' ? 'mp4' : 'webm';
  return { blob, url: URL.createObjectURL(blob), file: new File([blob], `bokemon_${stageId}.${ext}`, { type: mime }), ext };
}
function prepareClip() {
  const id = CLIP.id; if (CLIP.video || CLIP.making || !CLIP.best) return;
  CLIP.making = true; setShareTab();
  // 最後の数コマのJPEG変換が終わるのを少し待ってから作る（最大0.6秒）
  const ready = () => new Promise((r) => { const t0 = performance.now(); const chk = () => ((CLIP.best || []).every((f) => f.blob) || performance.now() - t0 > 600) ? r() : setTimeout(chk, 50); chk(); });
  ready().then(makeClip).then((v) => { if (CLIP.id === id) CLIP.video = v; else if (v) URL.revokeObjectURL(v.url); })
    .catch((e) => console.error(e)).finally(() => { if (CLIP.id === id) { CLIP.making = false; setShareTab(); } });
}
// 共有の箱：「動画」「画像」の切り替え（動画は作れた時だけ）
let SHARE_TAB = 'video';
function setShareTab(tab) {
  if (tab) SHARE_TAB = tab;
  const hasV = !!CLIP.video, can = hasV || CLIP.making, vid = SHARE_TAB === 'video' && can;
  $('sharetabs').hidden = !can;
  for (const b of $('sharetabs').children) b.classList.toggle('on', b.dataset.t === (vid ? 'video' : 'img'));
  $('sharevid').hidden = !vid || !hasV; $('shareimg').hidden = vid; $('clipwait').hidden = !(vid && !hasV);
  if (vid && hasV && $('sharevid').src !== CLIP.video.url) { $('sharevid').src = CLIP.video.url; $('sharevid').play().catch(() => { }); }
  if (!vid) $('sharevid').pause();
  $('sharehint').textContent = vid ? (hasV ? 'いちばん壊した5秒の動画' : '') : '画像を長押しして「写真に保存」';
  $('sharesave').textContent = vid ? '動画を保存' : '画像を保存';
  $('sharego').textContent = vid ? '動画と文をいっしょに共有' : '画像と文をいっしょに共有';
}
for (const b of document.querySelectorAll('#sharetabs button')) b.addEventListener('click', () => { audio.click(); setShareTab(b.dataset.t); });
const shareFile = () => (SHARE_TAB === 'video' && CLIP.video ? CLIP.video.file : SHARE && SHARE.file);
function prepareShare() {
  SHARE = null; const id = Symbol(); prepareShare.id = id; $('share').classList.add('wait');
  SHARE_TAB = 'video'; prepareClip();
  setTimeout(async () => {
    if (prepareShare.id !== id || $('result').hidden) return;
    try {
      const cv = await buildShareCard(), res = S.res || { n: S.strokes };
      const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
      if (prepareShare.id !== id) return;
      if (SHARE && SHARE.url) URL.revokeObjectURL(SHARE.url);
      SHARE = { cv, file: new File([blob], 'bokemon_result.png', { type: 'image/png' }), url: URL.createObjectURL(blob),
        text: W(`${C.def.name}を${res.n}打で逆登校！ 被害総額${yen(S.damage)}`) + ' #ボケモン\n' + GAME_URL };
    } catch (e) { console.error(e); }
    $('share').classList.remove('wait');
  }, 450);
}
// 画像と文をいっしょに共有メニューへ（文は自動で入る。受け取るアプリによっては画像だけになることがある）
function nativeShare() {
  if (!SHARE) return Promise.resolve(false);
  const data = { files: [shareFile()], text: SHARE.text };
  try {
    if (!navigator.share || (navigator.canShare && !navigator.canShare(data))) return Promise.resolve(false);
    return navigator.share(data).then(() => true, (e) => !!(e && e.name === 'AbortError'));
  } catch (e) { return Promise.resolve(false); }
}
// 共有メニューが使えない所（Claudeのページの中など）：画像の長押し保存と、文のコピー・Xへの投稿で共有する
function openShareBox() {
  if (!SHARE.data) { try { SHARE.data = SHARE.cv.toDataURL('image/png'); } catch (e) { } }
  $('shareimg').src = SHARE.data || SHARE.url;   // 長押しで保存しやすい形（data URL）で表示
  $('sharebox').hidden = false; $('sharego').hidden = !navigator.share; $('sharesave').hidden = !navigator.share;
  $('sharehint').textContent = '画像を長押しして「写真に保存」';
  $('sharesave').hidden = false; setShareTab();
}
$('sharecopy').addEventListener('click', () => {   // 文とURLをコピー（LINEなどに貼り付ける用）
  audio.click(); if (!SHARE) return;
  const done = (ok) => { $('sharehint').textContent = ok ? 'コピーしました。LINEなどに貼り付けてね' : 'コピーできませんでした'; };
  const fallback = () => { const t = document.createElement('textarea'); t.value = SHARE.text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, 99999); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } t.remove(); done(ok); };
  try { navigator.clipboard.writeText(SHARE.text).then(() => done(true), fallback); } catch (e) { fallback(); }
});
$('crbtn').addEventListener('click', () => { audio.click(); $('credits').hidden = false; });
$('crclose').addEventListener('click', () => { audio.click(); $('credits').hidden = true; });
$('share').addEventListener('click', () => {
  if (!SHARE) return;   // 準備中（ボタンは薄く表示）
  if (!audio.uiPlay('shutter', 0.6)) audio.click();
  if (CLIP.making) { openShareBox(); return; }   // 動画を作っている途中なら、箱を開いて待てるように（できたら「共有」で動画を送れる）
  nativeShare().then((ok) => { if (!ok) openShareBox(); });
});
$('sharego').addEventListener('click', () => { audio.click(); nativeShare().then((ok) => { if (!ok) $('sharego').hidden = true; }); });
$('sharesave').addEventListener('click', () => {   // 画像だけ保存
  audio.click(); if (!SHARE) return;
  // iPhoneなどは共有メニューの「画像を保存」で保存する（ダウンロードの形だと、外では開けない仮のURLが開いてしまうため）
  const data = { files: [shareFile()] };
  try { if (navigator.share && (!navigator.canShare || navigator.canShare(data))) { navigator.share(data).catch(() => { }); return; } } catch (e) { }
  if (SHARE_TAB === 'video' && CLIP.video) { try { const a = document.createElement('a'); a.href = CLIP.video.url; a.download = CLIP.video.file.name; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { } $('sharehint').textContent = '保存できない時は、遊べるページ（公開版）で試してね'; return; }
  $('sharehint').textContent = '画像を長押しして「写真に保存」してね';   // ダウンロードはClaudeのページでは使えない
});
$('sharex').addEventListener('click', () => {   // X：文は自動で入る（画像は保存してから添付）
  audio.click(); if (!SHARE) return;
  window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(SHARE.text), '_blank', 'noopener');
});
$('shareclose').addEventListener('click', () => { audio.click(); $('sharebox').hidden = true; $('sharevid').pause(); });
// ---------- 学校の輪郭線（画面上でシルエットを広げて外側だけ描く） ----------
const rimRT = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true });
const maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
const rimMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false,
  uniforms: { uMask: { value: rimRT.texture }, uPx: { value: new THREE.Vector2() }, uA: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
  fragmentShader: `uniform sampler2D uMask; uniform vec2 uPx; uniform float uA; varying vec2 vUv;
    void main(){
      if (texture2D(uMask, vUv).r > 0.5) discard;
      float m = 0.0;
      for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; vec2 d = vec2(cos(a), sin(a));
        m = max(m, texture2D(uMask, vUv + d * uPx * 1.5).r); m = max(m, texture2D(uMask, vUv + d * uPx * 2.6).r); }
      if (m < 0.5) discard;
      gl_FragColor = vec4(1.0, 1.0, 1.0, uA);
    }`,
});
const rimScene = new THREE.Scene(), rimCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
rimScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), rimMat));
function drawRim(alpha) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  if (rimRT.width !== size.x || rimRT.height !== size.y) rimRT.setSize(size.x, size.y);
  const bg = scene.background, fog = scene.fog;
  scene.background = null; scene.fog = null; scene.overrideMaterial = maskMat;
  camera.layers.set(1);
  const sm = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(rimRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate = sm;
  camera.layers.set(0); scene.overrideMaterial = null; scene.background = bg; scene.fog = fog;
  rimMat.uniforms.uPx.value.set(1 / size.x, 1 / size.y); rimMat.uniforms.uA.value = alpha;
  const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(rimScene, rimCam); renderer.autoClear = ac;
}
// ---------- レトロな色味（低解像度の画面に1回だけかける軽い仕上げ） ----------
// 色を少し暖かく・鮮やかにして、色数を減らし（各色11段階）、色の境目だけ4×4の網目ディザでつなぐ。?retro=0 で切れる
const RETRO = new URLSearchParams(location.search).get('retro') !== '0';
const postRT = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true });
postRT.texture.colorSpace = THREE.SRGBColorSpace;
const postMat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tDiffuse: { value: postRT.texture }, uLevels: { value: 11 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uLevels; varying vec2 vUv;
    vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    float bayer(vec2 p){ vec2 q = mod(floor(p), 4.0); float i = q.x + q.y * 4.0;
      return (i < 1.0 ? 0.0 : i < 2.0 ? 8.0 : i < 3.0 ? 2.0 : i < 4.0 ? 10.0 : i < 5.0 ? 12.0 : i < 6.0 ? 4.0 : i < 7.0 ? 14.0 : i < 8.0 ? 6.0
        : i < 9.0 ? 3.0 : i < 10.0 ? 11.0 : i < 11.0 ? 1.0 : i < 12.0 ? 9.0 : i < 13.0 ? 15.0 : i < 14.0 ? 7.0 : i < 15.0 ? 13.0 : 5.0) / 16.0; }
    void main(){
      vec3 c = toSRGB(texture2D(tDiffuse, vUv).rgb);
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.18);                                  // 少し鮮やかに
      c = c * vec3(1.03, 1.0, 0.94) + vec3(0.02, 0.01, 0.035);    // 明るい所は少し暖かく、暗い所は紫寄りに浮かせる
      c = (c - 0.5) * 1.07 + 0.5;
      c = floor(c * uLevels + 0.25 + bayer(gl_FragCoord.xy) * 0.5) / uLevels;  // 色数を減らし、境目だけ網目でつなぐ
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
});
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
function renderMain() {
  if (!RETRO) { renderer.render(scene, camera); return; }
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  if (postRT.width !== size.x || postRT.height !== size.y) postRT.setSize(size.x, size.y);
  renderer.setRenderTarget(postRT); renderer.render(scene, camera); renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
}
// ---------- メインループ ----------
let last = performance.now(), fpsT = 0, fpsN = 0, fpsV = 0;
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!$('settings').hidden) dt = 0;   // 設定を開いている間は、時間を止める（画面の描画だけ続ける）
  S.t += dt;
  if (!C) return;
  if (S.mode === 'demo') demoUpdate(dt);
  else if (S.mode === 'title') {
    // タイトル：自宅の上をゆっくり回る
    const H = C.home.obstacle, a = S.t * 0.12;
    S.camPos.set(H.x + Math.sin(a) * 70, 55, H.z + Math.cos(a) * 70); S.camLook.set(H.x, 4, H.z); S.fov = 45;
    moveTraffic(dt); applyCamera(0);
  } else if (S.mode === 'intro') { moveTraffic(dt); introCamera(dt); applyCamera(0.5); }
  else if (S.mode === 'aim' || S.mode === 'settle') {
    moveTraffic(dt);
    // 観覧車が転がっている間も、待たずに次の打を構えられる（転がる・なぎ倒すのは裏で続く）
    if ((C.world.rollers && C.world.rollers.some((r) => !r.done && (r.active || !r.obs.alive))) || (C.world.pending && C.world.pending.length) || (C.world.falls && C.world.falls.length)) {
      S.wacc = (S.wacc || 0) + dt; let n = 0;
      while (S.wacc >= STEP && n++ < 10) { S.wacc -= STEP; worldTick(body, C.world, events, STEP); }
      fx.hitstop = 0;
    } else S.wacc = 0;
    if (S.mode === 'settle') { S.settleT -= dt; if (S.settleT <= 0) { S.mode = 'aim'; S.rotated = false; if (CHAR === 'company') { setAimHint(); $('aimhint').hidden = false; } S.yawT = yawToHome(); updateHud(); } }
    playCamera(dt); applyCamera(1); drawGuide();
    // 破壊者モード：ゲージの中を青いバーが上へ走る（上ほど速い）。バーと同じ強さで離せたら超パワー
    if (S.destroy && aim) { S.zt = (S.zt || 0) + dt; const ct = S.zt % 1.75; S.zpos = ct < 1.5 ? Math.pow(ct / 1.5, 2.3) : 1; /* 1.5秒で上がり、いちばん上で0.25秒止まってから下へ戻る */ $('pzone').style.bottom = (S.zpos * 100) + '%'; $('pzone').classList.toggle('hit', Math.abs(aim.power - S.zpos) < zTol(aim.power) && aim.power >= 0.3); }
    else S.zt = 0;
  } else if (S.mode === 'moving') {
    if (C.world.rollers && C.world.rollers.some((r) => r.active)) fx.hitstop = 0;   // 観覧車が転がる間は、壊すたびに止めない（だれないように）
    if (fx.hitstop > 0) fx.hitstop -= dt;
    else {
      S.acc += dt;
      let n = 0;
      while (S.acc >= STEP && n++ < 10) {
        S.acc -= STEP; simStep();
        if (C.world.outOfBounds(body.x, body.z)) { outOfBounds(); break; }
        if (body.sunk) { S.mode = 'sinking'; S.sinkT = 0; for (let i = 0; i < 30; i++) fx.dust.spawn({ x: body.x + (Math.random() - .5) * 18, y: 0.5, z: body.z + (Math.random() - .5) * 12, vy: 4 + Math.random() * 8, vx: (Math.random() - .5) * 6, vz: (Math.random() - .5) * 6, life: 1.2, s0: 2, s1: 4, c0: body.pit ? [0.55, 0.44, 0.32] : [0.9, 0.96, 1], a: 0.8, drag: 1, grav: 14 }); if (body.ice) audio.play('glass', 0.8, 0.8, 0.05); audio.sinkFail(body.pit); (body.pit ? showBanner('地盤沈下した！', ['#ffd24a', '#e8962a', '#8a5414'], '+1打 打ち直し', ['#4a4a55', '#2a2a32', '#121218'], [0.86, 0.58]) : body.ice ? showBanner('氷が割れた！', ['#e8fbff', '#8fd3ff', '#2b7fc8'], '+1打 打ち直し', ['#4a4a55', '#2a2a32', '#121218'], [0.86, 0.58]) : showBanner('水没した！', ['#7fd8ff', '#2b8fe5', '#0f4a9e'], '+1打 打ち直し', ['#4a4a55', '#2a2a32', '#121218'], [0.72, 0.58])); break; }
        if (!body.moving) { S.finalApproach = Math.atan2(S.shot.vx, S.shot.vz); onStopped(); break; }
        if (fx.hitstop > 0) { S.acc = 0; break; }
      }
    }
    { const sp = Math.hypot(body.vx, body.vz), sf = C.world.surface ? C.world.surface(body.x, body.z, body.y) : null, ef = sf ? sf.extraFriction || 0 : 0;
      audio.scrape(body.air ? 0 : sp, ef > 8 ? 'mud' : ef < -3 ? 'ice' : null); audio.air(body.air && body.y > 2, sp); }
    if (S.superShot && body.moving) {   // 超パワーの打：激しく火花を散らしながら走る
      const sp = Math.hypot(body.vx, body.vz) || 1, k = Math.min(1, sp / 40), bx = -body.vx / sp, bz = -body.vz / sp;
      // 地面をこすって後ろへ吹き出す火花（左右の角から）＋建物のまわりで弾ける火花
      for (const sx of [-1, 1]) fx.sparks(body.x - bz * sx * 6, body.y + 0.8, body.z + bx * sx * 6, Math.round(4 + 10 * k), bx, bz, 16 + sp * 0.45, 2.2, 1.4);
      fx.sparks(body.x + (Math.random() - .5) * 12, body.y + 2 + Math.random() * 14, body.z + (Math.random() - .5) * 12, Math.round(3 + 6 * k), 0, 0, 22, 1.8, 1.1);
      if (Math.random() < 0.12 * (0.3 + k)) { fx.flash = Math.max(fx.flash || 0, 0.12); if (!S.silent) audio.play('glass', 0.25, 1.8, 0.1); }
      if (S.whirl) {   // つむじ風：回転の向きにぐるぐる回る風と土ぼこり
        const R = 9 + 13 * S.whirl, dir = Math.sign(body.w || 1);
        for (let i = 0; i < 3 + Math.round(5 * S.whirl); i++) {
          const an = Math.random() * 6.283, r = R * (0.5 + Math.random() * 0.6), tv = (14 + 22 * S.whirl) * dir;
          fx.dust.spawn({ x: body.x + Math.cos(an) * r, y: 0.6 + Math.random() * 3, z: body.z + Math.sin(an) * r, vx: -Math.sin(an) * tv + body.vx * 0.5, vy: 2 + Math.random() * 5, vz: Math.cos(an) * tv + body.vz * 0.5, life: 0.5 + Math.random() * 0.4, s0: 1.4, s1: 3.6, c0: [0.92, 0.95, 1], c1: [0.7, 0.78, 0.85], a: 0.55, drag: 1.4, grav: -1 });
        }
      }
    }
    playCamera(dt); applyCamera(1);
    $('speedlines').style.opacity = Math.max(0, Math.min(0.7, (Math.hypot(body.vx, body.vz) - 18) / 40));
  } else if (S.mode === 'sinking') {
    S.sinkT += dt; body.y = -S.sinkT * S.sinkT * 6; school.tilt.rotation.x = S.sinkT * 0.3;
    if (Math.random() < 0.5) fx.dust.spawn({ x: body.x + (Math.random() - .5) * 16, y: 0.3, z: body.z + (Math.random() - .5) * 10, vy: 2 + Math.random() * 3, life: 0.8, s0: 1, s1: 2, c0: body.pit ? [0.55, 0.44, 0.32] : [0.9, 0.96, 1], a: 0.7, drag: 1, grav: 6 });
    playCamera(dt); applyCamera(1);
    if (S.sinkT > 1.5) { body.sunk = false; body.pit = false; body.ice = false; body.y = 0; S.strokes++; if (S.route.length) S.route[S.route.length - 1].miss = true; if (!S.destroy) restore(S.snap); Object.assign(body, { x: S.lastShotStart.x, z: S.lastShotStart.z, a: S.lastShotStart.a, y: S.lastShotStart.y ?? C.world.height(S.lastShotStart.x, S.lastShotStart.z), vx: 0, vz: 0, w: 0, vy: 0, air: false, sunk: false, moving: false }); S.mode = 'settle'; S.settleT = 0.6; S.yawT = yawToHome(); if (S.destroy) setTimeout(() => { if (S.mode === 'settle' || S.mode === 'aim') destroyOver(); }, 700); }
  } else if (S.mode === 'replay') { replayUpdate(dt); audio.scrape(Math.hypot(body.vx, body.vz) * (S.rp && S.rp.cam === 2 ? 0.6 : 1)); }
  else if (S.mode === 'result') { fx.update(dt); playCamera(dt); applyCamera(0.3); audio.scrape(0); }
  if (S.mode !== 'moving' && S.mode !== 'replay') audio.scrape(0);
  if (S.mode !== 'moving') audio.air(false);
  if (S.mode !== 'replay' && S.mode !== 'moving') $('speedlines').style.opacity = 0;
  if (S.mode !== 'replay') fx.update(dt);
  S.comboT -= dt; if (S.comboT <= 0 && S.mode !== 'moving') S.combo = 0;
  springTilt(dt); placeSchool(); updateWobbles(dt); if (waters.length) updateWaters(dt); if (fallViz.length) updateFalls(dt);
  // 布団の呼吸、Zzz、光の柱
  const H = C.home;
  H.kake.scale.y = 1 + Math.sin(S.t * 1.6) * 0.03; H.zzz.position.y = 8.5 + Math.sin(S.t * 1.3) * 0.4;
  if (H.zzzNear) {
    const hw = H.headG.getWorldPosition(tmpV2), awake = H.sitK > 0.15;
    H.zzzNear.forEach((z, i) => { const ph = (S.t * 0.45 + i / 3) % 1; z.position.set(hw.x + 0.3 + ph * 0.6, hw.y + 0.45 + ph * 1.4, hw.z + 0.1 - ph * 0.25); z.scale.setScalar(0.22 + ph * 0.35); z.material.opacity = awake ? 0 : Math.min(1, (1 - ph) * 1.6, ph * 6); });
  }
  H.pillar.material.uniforms.uTime.value = S.t;
  if (C.waterMat) C.waterMat.uniforms.uTime.value = S.t;
  C.anim && C.anim(S.t);
  if (C.def.theme === 'snow' && S.mode !== 'replay') for (let i = 0; i < 3; i++) fx.dust.spawn({ x: S.camLook.x + (Math.random() - .5) * 160, y: 40 + Math.random() * 30, z: S.camLook.z + (Math.random() - .5) * 160, vx: 2, vy: -6, vz: 0.5, life: 6, s0: 0.5, s1: 0.5, c0: [1, 1, 1], a: 0.9, drag: 0 });
  const nearHome = Math.hypot(body.x - H.obstacle.x, body.z - H.obstacle.z);
  H.pillar.material.uniforms.uAlpha.value = S.mode === 'replay' ? 0 : S.mode === 'intro' ? (S.pillarA ?? 0) : Math.min(1, Math.max(0.15, (nearHome - 20) / 60));
  school.flag.rotation.y = Math.sin(S.t * 5) * 0.3;
  $('flash').style.opacity = fx.flash * (SET.flash ? 0.25 : 1);   // 設定「点滅をひかえめにする」で白い光を弱める
  { const now = performance.now(), dt = Math.min(0.05, (now - (S.sucT || now)) / 1000); S.sucT = now; updateSuccess(dt); }
  if (S.debugCam) { camera.position.copy(S.debugCam[0]); camera.lookAt(S.debugCam[1]); camera.near = 0.1; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
  renderMain();
  clipCapture(dt);   // いちばん壊した5秒の録画（画面の絵を小さく保存）
  // 止まっている間だけ、学校全体のシルエットの外側に白い縁
  const want = (S.mode === 'aim' || S.mode === 'settle') ? 1 : 0;
  S.rimA += (want - S.rimA) * Math.min(1, dt * 8);
  if (S.rimA > 0.02) drawRim(S.rimA * (0.75 + Math.sin(S.t * 4) * 0.25));
  drawOverlay(); renderPreview(dt); drawTutMark();
  S.hudT -= dt; if (S.hudT <= 0 && (S.mode === 'moving' || S.mode === 'aim')) { S.hudT = 0.1; updateHud(); }
  if (DEBUG) {
    fpsN++; fpsT += dt; if (fpsT > 0.5) { fpsV = fpsN / fpsT; fpsN = 0; fpsT = 0; }
    $('debug').textContent = `${fpsV.toFixed(0)}fps  draw ${renderer.info.render.calls}  tri ${(renderer.info.render.triangles / 1000).toFixed(0)}k  ${renderer.domElement.width}x${renderer.domElement.height}`;
  }
}
window.__game = {
  debugCam: (p, l) => { S.debugCam = p ? [new THREE.Vector3(...p), new THREE.Vector3(...l)] : null; },
  successTest: () => showSuccess(),
  audio,
  crackTest: (f) => { const os = C.world.obs.filter((o) => o.hp0 && o.alive && o.batch && o.batch.tint); os.forEach((o, i) => { o.hp = o.hp0 * (1 - f[i % f.length]); damageTint(o); }); return os.slice(0, 6).map((o) => [o.kind, Math.round(o.x), Math.round(o.z), Math.round(o.h)]); },
  shareCard: async () => (await buildShareCard()).toDataURL('image/png'),
  introTest: (i = 0) => { $("title").hidden = true; $("stages").hidden = true; startCourse(i); startIntro(); },
  sinkTest: (pit) => pit ? showBanner('地盤沈下した！', ['#ffd24a', '#e8962a', '#8a5414'], '+1打 打ち直し', ['#4a4a55', '#2a2a32', '#121218'], [0.86, 0.58]) : showBanner('水没した！', ['#7fd8ff', '#2b8fe5', '#0f4a9e'], '+1打 打ち直し', ['#4a4a55', '#2a2a32', '#121218'], [0.72, 0.58]),
  resultTest: (k, n = 3, broken = false, dmg = 3000) => { S.outcome = k; S.strokes = n; S.damage = dmg; C.home.broken = broken; showResult(); },
  // 開発用：1打を打って止まるまで進める（元に戻さない）
  play: (ang, power, lever = 0) => {
    const L = launchParams(effProfile(body), Math.sin(ang), -Math.cos(ang), power, lever), o0 = body.ori;
    Object.assign(body, { vx: L.vx, vz: L.vz, w: L.w, moving: true, still: 0, t: 0, shotOri: body.ori || 0 });
    const log = []; let n = 0, br0 = S.broken, x0 = body.x, z0 = body.z, ev = '';
    while (body.moving && n < 4800) { const tr = body.tripping, tp = body.tp > 0, rp = body.rp > 0; simStep(); n++;
      if (!tr && body.tripping) ev += 'trip@' + (n / 120).toFixed(2) + ' '; if (!tp && body.tp > 0) ev += 'topple@' + (n / 120).toFixed(2) + ' '; if (!rp && body.rp > 0) ev += 'rise@' + (n / 120).toFixed(2) + ' '; if (tr && !body.tripping) ev += 'land@' + (n / 120).toFixed(2) + ' v' + Math.round(Math.hypot(body.vx, body.vz)) + ' '; }
    return { from: o0, to: body.ori, t: (n / 120).toFixed(2), dist: Math.round(Math.hypot(body.x - x0, body.z - z0)), broke: S.broken - br0, ev };
  },
  // 1打で届く打ち方を総当たりで探す（開発用）
  trace: (ang, power, lever) => {
    const snap = snapshot(), start = { ...body }; S.silent = true;
    const L = launchParams(effProfile(body), Math.sin(ang), -Math.cos(ang), power, lever);
    Object.assign(body, { vx: L.vx, vz: L.vz, w: L.w, moving: true, still: 0, t: 0, shotOri: body.ori || 0 });
    const out = []; let n = 0, br0 = S.broken;
    while (body.moving && n < 4800) { simStep(); n++; if (n % 60 === 0) out.push([Math.round(body.x), Math.round(body.z), Math.round(Math.hypot(body.vx, body.vz)), S.broken - br0]); }
    restore(snap); Object.assign(body, start); S.silent = false; return out;
  },
  search: (cands) => {
    const res = [];
    const snap = snapshot(), start = { ...body };
    S.silent = true;
    for (const [ang, power, lever] of cands) {
      restore(snap); Object.assign(body, start);
      const dx = Math.sin(ang), dz = -Math.cos(ang);
      const L = launchParams(effProfile(body), dx, dz, power, lever);
      Object.assign(body, { vx: L.vx, vz: L.vz, w: L.w, moving: true, still: 0, t: 0, shotOri: body.ori || 0, tp: 0, rp: 0, tripping: false, ghost: false }); S.bedHit = false; C.home.broken = false;
      let n = 0, oob = false;
      while (body.moving && n < 120 * 40) { simStep(); n++; if (C.world.outOfBounds(body.x, body.z) || body.sunk) { oob = true; S.oobInfo = [Math.round(body.x), Math.round(body.z), +body.y.toFixed(1), Math.round(Math.hypot(body.vx, body.vz)), body.tripping, body.ori, body.shotOri, body.tp > 0, body.air, +body.t.toFixed(2), body.sunk]; break; } }
      res.push({ ang: +ang.toFixed(3), power, lever, x: Math.round(body.x), z: Math.round(body.z), a: +body.a.toFixed(3), ori: body.ori || 0, out: oob ? 'oob' : goalOutcome(), t: (n / 120).toFixed(1) });
    }
    restore(snap); Object.assign(body, start); S.silent = false;
    return res;
  },
  // 開発用：会社の見た目が地面にどれだけ埋まっているか（m）
  buried: () => { for (let i = 0; i < 40; i++) placeSchool(); school.root.updateMatrixWorld(true); let mx = -1e9; const v = new THREE.Vector3(); school.root.traverse((m) => { if (!m.isMesh || !m.visible) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 1) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const d = C.world.height(v.x, v.z, v.y) - v.y; if (d > mx) mx = d; } }); return +mx.toFixed(1); },
  buriedProf: () => { for (let i = 0; i < 40; i++) placeSchool(); school.root.updateMatrixWorld(true); const b = body, fx = Math.sin(b.a), fz = -Math.cos(b.a), bins = {}; const v = new THREE.Vector3(); school.root.traverse((m) => { if (!m.isMesh || !m.visible) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const u = Math.round(((v.x - b.x) * fx + (v.z - b.z) * fz) / 4) * 4; const y = v.y - b.y; if (!(u in bins) || y < bins[u][0]) bins[u] = [+y.toFixed(1), +(C.world.height(b.x + fx * u, b.z + fz * u) - b.y).toFixed(1)]; } }); return bins; },
  // 開発用：打ってから n ステップだけ進め、状態を記録する
  stepLog: (ang, power, lever, n, every = 12) => { const L = launchParams(effProfile(body), Math.sin(ang), -Math.cos(ang), power, lever); Object.assign(body, { vx: L.vx, vz: L.vz, w: L.w, moving: true, still: 0, t: 0, shotOri: body.ori || 0 }); const out = []; for (let i = 0; i < n && body.moving; i++) { simStep(); if (i % every === 0) out.push([Math.round(body.x), Math.round(body.z), +body.y.toFixed(1), Math.round(Math.hypot(body.vx, body.vz)), body.wire ? 'W' : '', body.air ? 'A' : '', body.ghost ? 'G' : '', body._wireT, +body.t.toFixed(2), body.tripping ? 'T' : '']); } return out; },
  rootC: () => { const c = lbox(school.root).getCenter(new THREE.Vector3()); school.root.updateMatrixWorld(true); c.applyMatrix4(school.root.matrixWorld); return [c.x, c.y, c.z]; },
  course: (i) => { $('title').hidden = true; startCourse(i); endIntro(); }, drop: (x, z, y, vx = 0, vz = 0) => { const sn = snapshot(); Object.assign(body, { x, z, y, vx, vz, vy: 0, w: 0, air: true, moving: true }); const ys = []; for (let i = 0; i < 600 && body.moving; i++) { simStep(); if (i % 20 === 0) ys.push(Math.round(body.y)); } const r = { ys, x: Math.round(body.x), z: Math.round(body.z), broke: C.world.obs.filter(o => !o.alive && o.roof).length }; restore(sn); return r; }, place: (x, z, a) => { Object.assign(body, { x, z, a, y: C.world.height(x, z), vy: 0, air: false, vx: 0, vz: 0, w: 0 }); S.yaw = S.yawT = yawToHome(); }, topView: () => { const [x0, x1, z0, z1] = C.bounds; const cam = new THREE.OrthographicCamera(x0 - 10, x1 + 10, -(z0 - 10), -(z1 + 10), 1, 500); cam.position.set(0, 300, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); const s0 = renderer.getSize(new THREE.Vector2()); renderer.setSize(900, Math.round(900 * (z1 - z0 + 20) / (x1 - x0 + 20)), false); renderer.render(scene, cam); const url = renderer.domElement.toDataURL(); renderer.setSize(s0.x, s0.y, false); return url; }, S, get body() { return body; }, get C() { return C; }, fx: () => fx, renderer, shootTest: (dx, dz, power, lever) => { const L = launchParams(effProfile(body), dx, dz, power, lever); shoot({ L, power }); }, skip: skipCinematic, clip: CLIP, makeClip };
