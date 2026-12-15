// 効果音の仕組み。assets/sfx/<名前>.mp3 を置けば鳴る。無いファイルは無音のまま動く。
// 一覧と鳴らし方の意図は「逆走ハイウェイ_音の設計.md」を参照。
const ONESHOT = ['count', 'go', 'bike_rev', 'pass_car', 'pass_truck', 'pass_police', 'horn', 'horn_truck',
  'nearmiss', 'nearmiss_super', 'slowmo_in', 'slowmo_out', 'under_sign', 'under_bridge', 'clear_over',
  'jump', 'trick', 'land', 'cone', 'crash_impact', 'crash_metal', 'glass', 'crash_tumble', 'crash_far', 'result', 'ui_tap', 'new_best',
  'brake', 'horn_long', 'horn_double', 'horn_short', 'horn_angry', 'land_heavy', 'roof_hit'];
const LOOPS = ['bike_idle', 'bike_cruise', 'bike_mid', 'bike_high', 'bike_road', 'wind', 'wind_air', 'scrape', 'heartbeat', 'heli'];
// エンジン（V3のミキサーを移植）：同じ実録の3つの回転域を、速度とアクセルで重ねて切り替える
const ENGINE = [['bike_cruise', 20.75], ['bike_mid', 29.75], ['bike_high', 35.8]];
const sat = x => Math.max(0, Math.min(1, x));
const ease = x => { x = sat(x); return x * x * (3 - 2 * x) };
const lag = (value, target, dt, seconds) => value + (target - value) * -Math.expm1(-dt / seconds);
const layerBlend = x => [Math.cos(ease(x) * Math.PI / 2), Math.sin(ease(x) * Math.PI / 2)];      // 常に1本ずつ鳴らすループ
const VOICES = { car: 'car_loop', truck: 'truck_loop', police: 'siren_close' };          // 車1台ごとに鳴らすループ（パトカーは遠い音 siren_far と重ねる）
// おじいちゃんの声（assets/voice/）。act_：走行中、res_：結果
const VOICE_LINES = ['act_01_jump_yokkora', 'act_01_jump_kaze', 'act_02_jump_tsukamaran', 'act_02_near_miss_kasuri', 'act_03_rare_joko',
  'act_01_dodge_amainou', 'act_02_dodge_mietoru', 'act_03_dodge_hyoitto', 'act_04_dodge_nenki',
  'res_01_fail_dowaa', 'res_02_fail_yotsu', 'res_03_fail_no_count', 'res_04_record_recorded', 'res_05_record_no_regrets',
  'res_06_close_new_record', 'res_07_close_oshikatta', 'res_08_close_next', 'res_09_short_warmup'];
const BGM = { url: './assets/bgm/rock_sport.mp3', vol: .22, band: 3.2, loopStart: 3.2, loopEnd: 108.8 }; // 曲の入り・ループの位置（1小節1.6秒のきりのいい所）
export class Sound {
  constructor() { this.ctx = null; this.buf = {}; this.loops = {}; this.loaded = false; this.rate = 1; this.loadNow = 0; this.toneNow = 0; this.engineT = null; this.throttleFast = 0; this.throttleSlow = 0 }
  chime(vol = .22) { // メッセージ通知の「ポロン」（短い2音。スローの影響を受けない）
    const c = this.ctx; if (!c || !this.master) return; const t0 = c.currentTime;
    [[1318.5, 0], [1760, .085]].forEach(([f, d]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(vol, t0 + d + .006); g.gain.exponentialRampToValueAtTime(.0005, t0 + d + .32); o.connect(g); g.connect(this.fx); o.start(t0 + d); o.stop(t0 + d + .36) });
  }
  // ── BGM（Rock Sport）。1小節1.6秒、3.20秒でバンドが入る。カウントダウンと同時に鳴らして、バンドの入りに GO! を合わせる
  _bgmLoad() {
    if (this.bgmReq || !this.ctx) return; this.bgmReq = true;
    fetch(BGM.url).then(r => r.arrayBuffer()).then(a => new Promise((ok, ng) => this.ctx.decodeAudioData(a, ok, ng))).then(b => { this.bgmBuf = b }).catch(() => { this.bgmReq = false });
  }
  bgmStart(offset = 0) { // 曲の offset 秒の所から鳴らす。鳴らせた時は、曲の時計の基準を返す
    this.bgmStop(0); const c = this.ctx; if (!c || !this.bgmBuf || c.state !== 'running') return null;
    const s = c.createBufferSource(); s.buffer = this.bgmBuf; s.loop = true; s.loopStart = BGM.loopStart; s.loopEnd = BGM.loopEnd;
    const g = c.createGain(); g.gain.value = BGM.vol * (this.bgmUser ?? 1); s.connect(this.bgmLP); this.bgmLP.connect(g); g.connect(this.master);
    const t0 = c.currentTime + .05; s.start(t0, offset); this.bgm = { s, g, base: t0 - offset }; return this.bgm.base;
  }
  // おじいちゃんの声：スローやこもりの影響を受けずにはっきり聞こえるよう、全体の音量の直前につなぐ。同時に鳴るのは1本だけ
  say(name, vol = 1) {
    this.sayStop(.04); const c = this.ctx, b = this.buf[name]; if (!c || !b || !this.master) return false;
    const s = c.createBufferSource(); s.buffer = b; const g = c.createGain(); g.gain.value = .95 * vol; s.connect(g); g.connect(this.fx); s.start();
    const v = { s, g }; this.vo = v; s.onended = () => { if (this.vo === v) this.vo = null }; return true;
  }
  sayStop(fade = .08) {
    const v = this.vo; if (!v) return; this.vo = null; const t = this.ctx.currentTime;
    try { v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + fade); v.s.stop(t + fade + .02) } catch (e) { }
  }
  get saying() { return !!this.vo }
  setVolumes(bgm, fx, all = 1) { // 設定画面から（0〜1）
    this.bgmUser = bgm; this.fxUser = fx; this.allUser = all; const t = this.ctx ? this.ctx.currentTime : 0;
    if (this.master) this.master.gain.setTargetAtTime(.9 * all, t, .03);
    if (this.fx) this.fx.gain.setTargetAtTime(fx, t, .03);
    if (this.bgm) this.bgm.g.gain.setTargetAtTime(BGM.vol * bgm, t, .03);
  }
  bgmTime() { return this.bgm && this.ctx ? this.ctx.currentTime - this.bgm.base : -1 } // 曲の中の今の位置（秒。ループ前の位置）
  bgmStop(fade = .2) {
    const b = this.bgm; if (!b) return; this.bgm = null; const t = this.ctx.currentTime;
    try { b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(b.g.gain.value, t); b.g.gain.linearRampToValueAtTime(0, t + Math.max(.01, fade)); b.s.stop(t + Math.max(.01, fade) + .02) } catch (e) { }
  }
  unlock() { if (!this.ctx) this._init(); if (this.ctx && this.ctx.state !== 'running') this.ctx.resume() } // タップで音を出せる状態にする
  _init() { // 音の準備（読み込みはタップ前から始めておき、最初の「3」から鳴るようにする）
    try {
      const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C();
      this.master = this.ctx.createGain(); this.master.gain.value = .9 * (this.allUser ?? 1); // 全体の音量（設定）
      this.duck = this.ctx.createGain();                                                    // ジャンプ中に外の音を遠ざける
      this.lp = this.ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000;
      this.comp = this.ctx.createDynamicsCompressor(); this.comp.threshold.value = -16; this.comp.ratio.value = 5; this.comp.attack.value = .004; this.comp.release.value = .18;
      this.world = this.ctx.createGain(); this.world.connect(this.duck); this.duck.connect(this.lp);  // 外の音（車・風など）
      this.near = this.ctx.createGain(); this.near.connect(this.lp);                         // 自分の音（エンジン・効果音）
      this.engineColor = this.ctx.createBiquadFilter(); this.engineColor.type = 'peaking'; this.engineColor.frequency.value = 620; this.engineColor.Q.value = .78; this.engineColor.connect(this.near); // アクセルを開けた瞬間の「グッ」
      this.fx = this.ctx.createGain(); this.fx.gain.value = this.fxUser ?? 1; this.fx.connect(this.master); // 効果音の音量（設定で変えられる。BGM以外はすべてここを通る）
      this.lp.connect(this.fx); this.master.connect(this.comp); this.comp.connect(this.ctx.destination);
      this.bgmLP = this.ctx.createBiquadFilter(); this.bgmLP.type = 'lowpass'; this.bgmLP.frequency.value = 20000; // スロー中はBGMをこもらせる
      if (this.loaded) this._fetchAll();
    } catch (e) { this.ctx = null }
  }
  load() { this.loaded = true; if (!this.ctx) this._init(); else this._fetchAll(); setTimeout(() => this._bgmLoad(), 600) } // BGMは効果音のあとに読み込む
  _fetchAll() {
    for (const n of VOICE_LINES) { // 声
      if (this.buf[n] !== undefined) continue; this.buf[n] = null;
      fetch(`./assets/voice/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => this.ctx.decodeAudioData(a)).then(b => { this.buf[n] = b }).catch(() => { });
    }
    for (const n of [...ONESHOT, ...LOOPS, ...Object.values(VOICES), 'siren_far']) {
      if (this.buf[n] !== undefined) continue; this.buf[n] = null;
      fetch(`./assets/sfx/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => this.ctx.decodeAudioData(a)).then(b => { this.buf[n] = (LOOPS.includes(n) || Object.values(VOICES).includes(n) || n === 'siren_far') ? this._trim(b) : b; if (LOOPS.includes(n)) this._startLoop(n) }).catch(() => { });
    }
  }
  _bus(name) { if (ENGINE.some(([n]) => n === name)) return this.engineColor; return ['heli', 'bike_road', 'brake', 'horn_long', 'horn_double', 'horn_short', 'horn_angry', 'pass_car', 'pass_truck', 'pass_police', 'horn', 'horn_truck', 'under_sign', 'under_bridge', 'crash_far', 'car_loop', 'truck_loop', 'siren_close', 'siren_far', 'cone'].includes(name) ? this.world : this.near }
  _trim(b) { // ループ素材の頭と終わりの無音（iPhone などで入ることがある）を取り除き、継ぎ目で途切れないようにする
    try { const d = b.getChannelData(0), lim = Math.floor(b.sampleRate * .08); let a = 0, z = d.length - 1;
      while (a < lim && Math.abs(d[a]) < 2e-4) a++; while (d.length - 1 - z < lim && z > a && Math.abs(d[z]) < 2e-4) z--;
      if (a === 0 && z === d.length - 1) return b;
      const nb = this.ctx.createBuffer(b.numberOfChannels, z - a + 1, b.sampleRate);
      for (let c = 0; c < b.numberOfChannels; c++) nb.getChannelData(c).set(b.getChannelData(c).subarray(a, z + 1)); return nb } catch (e) { return b }
  }
  _src(name, loop, filt) {
    const b = this.buf[name]; if (!this.ctx || !b) return null;
    const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = loop;
    const g = this.ctx.createGain(); const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    let f = null, out = g; if (filt) { f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 16000; g.connect(f); out = f } // 車の音：後ろへ抜けるとこもる
    s.connect(g); if (p) { out.connect(p); p.connect(this._bus(name)) } else out.connect(this._bus(name));
    return { s, g, p, f };
  }
  play(name, o = {}) {
    const n = this._src(name, false); if (!n) return;
    n.g.gain.value = o.vol ?? 1; if (n.p) n.p.pan.value = o.pan ?? 0; n.s.playbackRate.value = (o.rate ?? 1) * (o.noSlow ? 1 : this.rate);
    n.s.start();
  }
  _startLoop(name) { const n = this._src(name, true); if (!n) return; n.g.gain.value = 0; n.s.start(0, Math.random() * n.s.buffer.duration); this.loops[name] = n }
  setLoop(name, vol, rate, gainTime = .05) { const n = this.loops[name]; if (!n) return; n.g.gain.setTargetAtTime(vol, this.ctx.currentTime, gainTime); if (rate) n.s.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, .05) }
  voice(kind) { // 車1台ごとの走行音。近づくと高く大きく、すれ違うと低く小さく（ドップラー効果）
    const n = this._src(VOICES[kind] || VOICES.car, true, true); if (!n) return null;
    n.g.gain.value = 0; const off = Math.random() * n.s.buffer.duration; n.s.start(0, off); n.base = .92 + Math.random() * .16; n.kind = kind;
    if (kind === 'police') { // 近い音と遠い音（反響の多い音）を同じ位置から鳴らし、距離で混ぜる
      n.base = .97 + Math.random() * .06; n.near = this.ctx.createGain(); n.s.disconnect(); n.s.connect(n.near); n.near.connect(n.g);
      const fb = this.buf.siren_far; if (fb) { n.s2 = this.ctx.createBufferSource(); n.s2.buffer = fb; n.s2.loop = true; n.farG = this.ctx.createGain(); n.farG.gain.value = 1; n.s2.connect(n.farG); n.farG.connect(n.g); n.s2.start(0, off % fb.duration) } }
    return n;
  }
  updateVoice(v, o) {
    if (!v) return; const t = this.ctx.currentTime;
    const d = o.dist, back = o.behind ? .6 : 1; // 後ろへ抜けた音は小さく、こもる
    let g;
    if (v.kind === 'police') { // サイレン：かなり遠くからうっすら聞こえ、迫るほどぐんぐん大きく、生々しい音に変わる
      g = 1.25 / (1 + (d / 42) ** 1.6); const c = 1 / (1 + (d / 32) ** 2);
      if (v.near) v.near.gain.setTargetAtTime(v.s2 ? c : 1, t, .04); if (v.farG) v.farG.gain.setTargetAtTime(1 - c * .8, t, .04);
    } else { const R = { truck: 17, car: 12, horn: 42, brake: 30 }, vol = { truck: 1.8, car: 1.7, horn: 1.5, brake: 1.35 }; // 遠くから聞こえる順：クラクション＞ブレーキ＞トラック＞乗用車
      g = Math.min(1.25, 1 / (1 + (d / (R[v.kind] || 12)) ** 2)) * (vol[v.kind] || 1.7) }
    v.g.gain.setTargetAtTime(g * back, t, .03);
    if (v.f) v.f.frequency.setTargetAtTime(o.behind ? 900 + 5000 / (1 + d / 12) : 16000, t, .04);
    if (v.p) v.p.pan.setTargetAtTime(o.pan, t, .03);
    const r = v.base * o.doppler * (.45 + .55 * o.ts); v.s.playbackRate.setTargetAtTime(r, t, .025); if (v.s2) v.s2.playbackRate.setTargetAtTime(r, t, .025);
  }
  emit(name, kind) { // 車にくっついて鳴る単発音（クラクション・ブレーキ）。近づくと大きく高く、抜けると低く小さく
    const n = this._src(name, false, true); if (!n) return null;
    n.g.gain.value = 0; n.base = .96 + Math.random() * .08; n.kind = kind; n.done = false; n.s.onended = () => { n.done = true }; n.s.start(); return n;
  }
  stopVoice(v) { try { v.g.gain.setTargetAtTime(0, this.ctx.currentTime, .05); v.s.stop(this.ctx.currentTime + .3); if (v.s2) v.s2.stop(this.ctx.currentTime + .3) } catch (e) { } }
  update(o) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.rate = .45 + .55 * o.ts;                                                           // スロー中は全体の音程が下がる
    const air = o.air ? 1 : 0;
    this.lp.frequency.setTargetAtTime(20000 - o.slow * 19000, t, .05); if (this.bgmLP) this.bgmLP.frequency.setTargetAtTime(20000 - o.slow * 18200, t, .06);
    this.duck.gain.setTargetAtTime(o.replay ? .25 : 1 - air * .65, t, air ? .08 : .15); // リプレイ中は周りの車の音を下げて衝突音を主役に                     // ジャンプ中は外の音がすっと遠のく
    // エンジン：アクセルを入れた瞬間に「グッ」と前に出て、そこから回転が伸びる（V3）
    const mode = o.engineMode ?? (o.playing ? 'ride' : 'off'), ride = mode === 'ride';
    const dt = Math.max(0, Math.min(.1, this.engineT == null ? 1 / 60 : t - this.engineT)); this.engineT = t;
    const speedMix = sat((o.kmh - 150) / 50), travel = sat(o.kmh / 150);
    const throttle = ride ? sat(o.accel || 0) : 0, drive = ride ? sat(o.drive || 0) : 0;
    if (!ride) this.throttleFast = this.throttleSlow = 0;
    this.throttleFast = lag(this.throttleFast, throttle, dt, .025); this.throttleSlow = lag(this.throttleSlow, throttle, dt, .38);
    const bite = sat((this.throttleFast - this.throttleSlow - .025) * 1.42) * (.56 + .44 * drive) * (1 - air * .3); // 開けた直後だけ押し出しを強く
    const load = sat(throttle * .57 + drive * .43);
    this.engineColor.gain.setTargetAtTime(1.6 * this.loadNow + 5.6 * bite, t, .025);
    this.loadNow += (load - this.loadNow) * (1 - Math.exp(-dt / (load > this.loadNow ? .095 : .22)));
    // 加速して速度が上がるほど回転（音の高さ）がぐんぐん上がる「うぃーーーん」（150→200km/hで音の高さが約2.5倍まで上がる）
    const wh = ride ? sat(o.wheelie || 0) : 0; this.whNow = (this.whNow || 0) + (wh - (this.whNow || 0)) * (1 - Math.exp(-dt / .12)); // ウィリー中：回転が上がり、少し大きく
    const goal = 12.5 + 10 * travel + 30 * speedMix + this.loadNow * (air ? 5 : 5.5) + bite * 1.6 + this.whNow * 4.5;
    this.toneNow = ride ? (this.toneNow || 15.8) + (goal - (this.toneNow || 15.8)) * (1 - Math.exp(-dt / .16)) : 0;
    const hz = this.toneNow || 20.75;
    const [low, mediumA] = layerBlend((hz - 22) / (29.9 - 22)), [mediumB, high] = layerBlend((hz - 29.9) / (35.3 - 29.9));
    const onRoad = ride ? ease(o.kmh / 21) : 0;
    const bus = onRoad * (.77 + this.loadNow * .26 + bite * .39) * (1 - air * .15) * .88 * (1 + this.whNow * .18); // 車・クラクションが主役になるよう少しだけ控えめ
    const levels = [low, hz < 29.9 ? mediumA : mediumB, high];
    const present = ENGINE.reduce((sum, [name], i) => sum + (this.loops[name] ? levels[i] ** 2 : 0), 0);
    for (let i = 0; i < ENGINE.length; i++) { const [name, ref] = ENGINE[i]; this.setLoop(name, levels[i] * bus / Math.max(.72, Math.sqrt(present)), Math.max(.57, Math.min(2.3, hz / ref)) * this.rate, bite > .03 ? .022 : .05) }
    this.setLoop('bike_idle', mode === 'idle' ? .55 : ride ? .53 * (1 - onRoad) : 0, (1 + (ride ? .12 * travel : 0)) * this.rate);
    this.setLoop('bike_road', ride ? (.14 + .27 * (sat(o.kmh / 220) ** 1.45)) * ease(o.kmh / 55) * (1 - air) * (1 - this.whNow * .4) : 0, (.76 + .31 * sat(o.kmh / 220)) * this.rate);
    // 風：走行中はごく控えめ（車の音を主役に）。ジャンプすると一気に強い風が吹き抜ける
    const w = o.playing ? Math.min(.2, .2 * (o.kmh / 200) ** 2) : 0;
    this.setLoop('wind', o.playing && air ? .55 : w, (.85 + o.kmh / 400 + air * .25) * this.rate);
    this.setLoop('wind_air', o.playing ? air * 1.1 : 0, this.rate);
    this.setLoop('heartbeat', o.slow > .3 ? o.slow : 0);
  }
}
