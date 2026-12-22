// 効果音：素材（sfx/*.mp3）を読み込んで鳴らす。まだ読めていない音・無い音は、今までの合成音で代わりに鳴らす
// どの候補（A/B）を使うかはここで決める。名前 → ファイル名
export const SFX = {
  air: 'air', alarm: 'alarm_a', amb_airport: 'amb_airport', amb_city: 'amb_city', amb_factory: 'amb_factory', amb_field: 'amb_field', amb_ice: 'amb_ice', amb_sea: 'amb_sea', amb_town: 'amb_town',
  boost: 'boost_a', break_building: 'break_building_a', break_house: 'break_house_a', bridge_collapse: 'bridge_collapse_a', bump: 'bump', cancel: 'cancel',
  charge: 'charge_a', charge_max: 'charge_max_a', charge_max_loop: 'charge_max_loop', chime_office: 'chime_office', chime_school: 'chime_school_a',
  combo_big: 'combo_big_a', combo_pop: 'combo_pop_a', debris: 'debris', explosion_big: 'explosion_big_a', explosion_huge: 'explosion_huge', explosion_small: 'explosion_small_a',
  fanfare: 'fanfare', fence: 'fence', float: 'float_a', flop: 'flop_a', gauge_tick: 'gauge_tick_a', glass: 'glass_a', grab: 'grab_a',
  hit_car: 'hit_car_a', hit_pole: 'hit_pole', hit_train: 'hit_train_a', hit_tree: 'hit_tree', home_crash: 'home_crash_a', impact_sub: 'impact_sub_a', land: 'land_a',
  launch_mid: 'launch_mid_a', launch_strong: 'launch_strong_a', launch_weak: 'launch_weak_a', new_record: 'new_record', out: 'out_a', pit: 'pit_a', pit_fail: 'pit_fail',
  ramp: 'ramp_a', release_snap: 'release_snap_a', rise: 'rise', rise_up: 'rise_up', roof: 'roof', shutter: 'shutter', sink: 'sink', sink_fail: 'sink_fail_a', skip: 'skip_a',
  slide: 'slide_a', slide_ice: 'slide_ice', slide_mud: 'slide_mud', snore: 'snore_a', splash: 'splash_a', star: 'star_a', success_hit: 'success_hit_a', success_slide: 'success_slide_a',
  topple: 'topple', trip: 'trip_a', ui_locked: 'ui_locked_a', ui_next: 'ui_next', ui_tap: 'ui_tap_a', ui_toggle: 'ui_toggle', unlock: 'unlock', wake: 'wake', wall: 'wall_a',
};
const LOOPS = ['charge', 'charge_max_loop', 'slide', 'slide_mud', 'slide_ice', 'air', 'snore'];
export class Audio {
  constructor() { this.ctx = null; this.on = true; this.bgmMul = 1; this.vol = 1; this.sfxMul = 1; this.uiMul = 1; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ctx = this.ctx = new C();
    this.master = ctx.createGain(); this.master.gain.value = this.on ? 0.7 * this.vol : 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    this.master.connect(comp).connect(ctx.destination);
    // 音の通り道を分ける：効果音（sfx）と操作音（ui）はそれぞれの大きさを通してから全体へ。BGMは別の通り道
    this.sfx = ctx.createGain(); this.sfx.gain.value = this.sfxMul; this.sfx.connect(this.master);
    this.ui = ctx.createGain(); this.ui.gain.value = this.uiMul; this.ui.connect(this.master);
    this.out = this.sfx;
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.5 + b * 3; }
    this.noise = buf;
    // 地面を擦る音（ループ）
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    this.scrapeF = ctx.createBiquadFilter(); this.scrapeF.type = 'bandpass'; this.scrapeF.frequency.value = 300; this.scrapeF.Q.value = 0.8;
    this.scrapeG = ctx.createGain(); this.scrapeG.gain.value = 0;
    src.connect(this.scrapeF).connect(this.scrapeG).connect(this.sfx); src.start();
    // 溜めの音
    this.chargeO = ctx.createOscillator(); this.chargeO.type = 'triangle'; this.chargeO.frequency.value = 120;
    this.chargeG = ctx.createGain(); this.chargeG.gain.value = 0;
    this.chargeO.connect(this.chargeG).connect(this.sfx); this.chargeO.start();
    this.loadSfx();
    this.startBgm();
  }
  setOn(v) { this.on = v; if (this.master) this.master.gain.value = v ? 0.7 * this.vol : 0; }
  // 設定画面：全体・効果音・操作音の大きさ（0〜1）
  setVol(m) { this.vol = m; this.setOn(m > 0); }
  setSfx(m) { this.sfxMul = m; if (this.sfx) this.sfx.gain.value = m; }
  setUi(m) { this.uiMul = m; if (this.ui) this.ui.gain.value = m; }
  // ---- BGM（朝／グリーグ「ペール・ギュント」より）：長い曲なので、全部を読み込まずに流しながら鳴らす ----
  startBgm(url = 'bgm/morning_mood.mp3') {
    if (!this.ctx || this.bgmEl) return;
    const el = this.bgmEl = document.createElement('audio'); el.src = url; el.loop = true; el.preload = 'auto'; el.setAttribute('playsinline', '');
    try { const src = this.ctx.createMediaElementSource(el); this.bgmG = this.ctx.createGain(); this.bgmG.gain.value = 0.3; this.bgmU = this.ctx.createGain(); this.bgmU.gain.value = this.bgmMul; src.connect(this.bgmG).connect(this.bgmU).connect(this.master); }
    catch (e) { el.volume = 0.3 * this.bgmMul; }
    const go = () => { const p = el.play(); if (p && p.catch) p.catch(() => { }); };
    go();
    document.addEventListener('visibilitychange', () => { if (document.hidden) el.pause(); else if (this.on) go(); });
  }
  // 設定画面のBGMの大きさ（0＝なし〜1＝普通）
  setBgm(m) { this.bgmMul = m; if (this.bgmU) this.bgmU.gain.value = m; else if (this.bgmEl) this.bgmEl.volume = 0.3 * m; }
  bgmVolume(v, tc = 0.4) { if (this.bgmG) this.bgmG.gain.setTargetAtTime(v, this.t, tc); }
  // ---- 素材の効果音 ----
  loadSfx(base = 'sfx/') {
    if (!this.ctx || this.buf) return; this.buf = {};
    const order = Object.keys(SFX).sort((a, b) => (a.startsWith('amb_') ? 1 : 0) - (b.startsWith('amb_') ? 1 : 0));  // 環境音は最後
    let i = 0; const next = () => { if (i >= order.length) return; const k = order[i++];
      fetch(base + SFX[k] + '.mp3').then((r) => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then((ab) => new Promise((res, rej) => this.ctx.decodeAudioData(ab, res, rej)))
        .then((b) => { this.buf[k] = b; if (LOOPS.includes(k) && this.loops) this.loops[k] = null; }).catch(() => { }).finally(next); };
    for (let n = 0; n < 4; n++) next();   // 4本ずつ並べて読む
    this.loops = {};
  }
  has(k) { return !!(this.buf && this.buf[k]); }
  // 1回鳴らす。vol＝音量、rate＝再生速度（音の高さ）、jit＝高さのばらつき、delay＝遅らせる秒
  play(k, vol = 1, rate = 1, jit = 0.06, delay = 0, dur = 0) {   // dur＝この秒数で音を消す（0なら最後まで）
    if (!this.has(k)) return false;
    const s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * jit);
    const g = this.ctx.createGain(), t0 = this.t + delay; g.gain.value = vol; s.connect(g).connect(this.out || this.master); s.start(t0);
    if (dur > 0) { g.gain.setValueAtTime(vol, t0 + Math.max(0, dur - 0.08)); g.gain.linearRampToValueAtTime(0, t0 + dur); s.stop(t0 + dur + 0.02); }
    return true;
  }
  // ループ音の音量と高さを合わせる（0で止まる。必要になった時だけ作る）
  loop(k, vol, rate = 1, tc = 0.05) {
    if (!this.has(k)) return false;
    let L = this.loops[k];
    if (!L) { if (vol <= 0.001) return true; const s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.loop = true; const g = this.ctx.createGain(); g.gain.value = 0; s.connect(g).connect(this.out || this.master); s.start(); L = this.loops[k] = { s, g }; }
    L.g.gain.setTargetAtTime(Math.max(0, vol), this.t, tc); L.s.playbackRate.setTargetAtTime(rate, this.t, tc); return true;
  }
  stopLoops(except = []) { if (!this.loops) return; for (const k in this.loops) if (this.loops[k] && !except.includes(k)) this.loops[k].g.gain.setTargetAtTime(0, this.t, 0.08); }
  // 環境音：ステージごとに1つ、うすく流す
  ambient(k) {
    if (!this.ctx) return; this.ambK = k;
    if (this.amb) { const o = this.amb; o.g.gain.setTargetAtTime(0, this.t, 0.4); setTimeout(() => { try { o.s.stop(); } catch (e) { } }, 2000); this.amb = null; }
    if (!k || !this.has(k)) return;
    const s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.loop = true; const g = this.ctx.createGain(); g.gain.value = 0;
    s.connect(g).connect((this.out || this.master)); s.start(); g.gain.setTargetAtTime(0.16, this.t, 0.8); this.amb = { s, g };
  }
  get t() { return this.ctx.currentTime; }
  burst(dur, freq, q, gain, type = 'lowpass', sweep = 0, delay = 0) {
    if (!this.ctx) return;
    const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain(); const t = this.t + delay;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + dur);
    s.connect(f).connect(g).connect((this.out || this.master)); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  tone(freq, dur, gain, type = 'sine', slide = 0, delay = 0) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(); o.type = type; const g = this.ctx.createGain(); const t = this.t + delay;
    o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect((this.out || this.master)); o.start(t); o.stop(t + dur + 0.05);
  }
  crash(size = 1) { // 家が崩れる
    const s = Math.min(1.6, size);
    this.tone(70, 0.35 * s, 0.9 * s, 'sine', 0.5);
    this.burst(0.5 + 0.4 * s, 900, 0.7, 0.9 * s, 'lowpass', 0.25);
    this.burst(0.25, 2600, 1.2, 0.35, 'bandpass', 0.6, 0.03);   // 木材・ガラス
    this.burst(0.7 * s, 250, 0.9, 0.6 * s, 'lowpass', 0.6, 0.08);
  }
  thud(v = 1) { if (this.has('roof')) { if (this.t - (this.thudT || 0) > 0.09) { this.thudT = this.t; this.play('roof', 0.2 + 0.6 * v, 1.1, 0.12); } return; } this.tone(90, 0.18, 0.5 * v, 'sine', 0.5); this.burst(0.15, 600, 1, 0.4 * v); }
  clank(v = 1) { if (this.play('hit_pole', 0.4 + 0.6 * v)) return; this.tone(420 + Math.random() * 200, 0.25, 0.25 * v, 'square', 0.6); this.burst(0.2, 3000, 2, 0.3 * v, 'bandpass'); }
  wall(v = 1) {   // 壊れない物にぶつかった：低く重く。強い当たりほど下に「ズン」を重ねる
    if (this.play('wall', Math.min(1, 0.5 + 0.6 * v), 0.72 - Math.min(0.12, v * 0.08))) { this.play('impact_sub', Math.min(0.9, 0.25 + v * 0.6), 1, 0.04); if (v > 0.6) this.play('land', Math.min(0.6, v * 0.4), 0.8); return; } this.tone(55, 0.5, 0.9 * Math.min(1, v), 'sine', 0.6); this.burst(0.4, 400, 0.8, 0.7 * Math.min(1, v)); }
  explosion(p = 1) { if (this.has('explosion_big')) return;   // 素材がある時は boom() が鳴らす（見た目の爆発からの二重鳴りを防ぐ）
 this.tone(48, 1.2, 1, 'sine', 0.4); this.burst(1.6, 1400, 0.6, 1.1 * p, 'lowpass', 0.08); this.burst(0.3, 4000, 0.7, 0.4, 'highpass'); }
  launch(p) {   // 離した瞬間：弾ける音＋強さ別の打ち出し
    if (this.has('release_snap')) {
      this.play('release_snap', 0.6, 1, 0.05);
      if (p >= 0.85) { this.play('launch_strong', 1, 1, 0.03); this.play('impact_sub', 0.8, 1, 0.05); }
      else if (p >= 0.4) this.play('launch_mid', 0.7 + p * 0.3); else this.play('launch_weak', 0.6 + p);
      return;
    } this.tone(140, 0.25, 0.6 * p + 0.2, 'sine', 0.4); this.burst(0.5, 800, 0.5, 0.5 * p + 0.2, 'bandpass', 3); }
  pop(n = 0) { if (this.play('combo_pop', 0.55, Math.pow(2, Math.min(n, 18) / 12), 0)) return; this.tone(660 * Math.pow(1.06, Math.min(n, 18)), 0.12, 0.18, 'square', 1.5); }
  uiPlay(k, v = 0.6) { const o = this.out; this.out = this.ui || o; const r = this.play(k, v, 1, 0); this.out = o; return r; }   // 操作音として鳴らす
  click() { const o = this.out; this.out = this.ui; if (!this.play('ui_tap', 0.7, 1, 0.03)) this.tone(880, 0.05, 0.12, 'square'); this.out = o; }   // 操作音は「操作音」の大きさを通す
  charge(p, on) {
    if (!this.ctx) return;
    if (this.has('charge')) {   // 引き絞る：引くほど高く大きく。目盛りで「カチッ」、最大ゾーンで「キィン」
      this.chargeG.gain.setTargetAtTime(0, this.t, 0.03);
      const q = on ? p : 0, lp = this.lastP || 0;
      this.loop('charge', on ? 0.25 + q * 0.45 : 0, 0.8 + q * 0.65, 0.03);
      if (on) { [0.25, 0.5, 0.75].forEach((m, i) => { if (lp < m && q >= m) this.play('gauge_tick', 0.6, 1 + i * 0.12, 0); }); if (lp < 0.85 && q >= 0.85) this.play('charge_max', 0.7, 1, 0); }
      this.loop('charge_max_loop', on && q >= 0.85 ? 0.22 : 0, 1, 0.05);
      this.lastP = q; return;
    }
    this.chargeG.gain.setTargetAtTime(on ? 0.05 + p * 0.08 : 0, this.t, 0.03);
    this.chargeO.frequency.setTargetAtTime(110 + p * 330, this.t, 0.03);
  }
  scrape(speed, surf = null) {   // すべる音（ループ）。surf＝'mud' | 'ice' | null
    if (!this.ctx) return;
    if (this.has('slide')) {
      const v = Math.min(1, speed / 40), r = 0.75 + v * 0.5;
      this.loop('slide', surf ? v * 0.15 : v * 0.6, r); this.loop('slide_mud', surf === 'mud' ? v * 0.6 : 0, r); this.loop('slide_ice', surf === 'ice' ? v * 0.55 : 0, r);
      return;
    }
    const v = Math.min(1, speed / 40);
    this.scrapeG.gain.setTargetAtTime(v * 0.55, this.t, 0.05);
    this.scrapeF.frequency.setTargetAtTime(180 + v * 500, this.t, 0.05);
  }
  chime(company = false) { if (this.play(company ? 'chime_office' : 'chime_school', 0.6, 1, 0)) return; // キーンコーンカーンコーン
    const n = [659.3, 523.3, 587.3, 392.0, 392.0, 587.3, 659.3, 523.3];
    n.forEach((f, i) => { const d = i * 0.55 + (i >= 4 ? 0.35 : 0); this.tone(f, 1.6, 0.22, 'sine', 0, d); this.tone(f * 2.01, 0.8, 0.06, 'sine', 0, d); this.tone(f * 3.0, 0.4, 0.03, 'sine', 0, d); });
  }
  air(on, speed = 30) { this.loop('air', on ? Math.min(0.45, 0.1 + speed / 120) : 0, 0.85 + Math.min(0.4, speed / 150), 0.12); }
  // 場面ごとの音（素材が無ければ近い合成音）
  breakHouse(p) { if (!this.play('break_house', Math.min(1, 0.45 + p * 0.3), 1.1 - Math.min(0.2, p * 0.08))) return this.crash(p); if (p > 1.2) this.play('glass', 0.35); }
  breakBuilding(p) { if (!this.play('break_building', 1, 1 - Math.min(0.15, p * 0.05))) return this.crash(p + 0.6); this.play('glass', 0.5); this.play('impact_sub', 0.8); this.play('debris', 0.5, 1, 0.08, 0.35); }
  hitCar() { if (!this.play('hit_car', 0.75)) this.crash(0.6); }
  hitThing(tree) { if (!this.play(tree ? 'hit_tree' : 'hit_pole', 0.6)) this.clank(0.7); }
  fence() { if (!this.play('fence', 0.45)) this.thud(0.35); }
  boom(size) {   // 爆発：size 0.5＝車、1＝ガソスタ、1.5〜＝タンク・飛行機
    const k = size >= 1.6 ? 'explosion_huge' : size >= 0.9 ? 'explosion_big' : 'explosion_small';
    if (!this.play(k, Math.min(1, 0.6 + size * 0.25))) return this.explosion(size);
    if (size >= 0.9) this.play('impact_sub', 0.9);
  }
  boost() { this.play('boost', 0.8); }
  hitTrain() { if (!this.play('hit_train', 1)) { this.crash(2); this.explosion(0.8); } else this.play('impact_sub', 0.8); }
  bridge() { if (!this.play('bridge_collapse', 1)) { this.explosion(1); this.crash(1.6); } else this.play('impact_sub', 0.9); }
  land(p) { if (!this.play('land', Math.min(1, 0.4 + p * 0.45), 1.05 - Math.min(0.2, p * 0.12))) return this.wall(p); if (p > 0.5) this.play('impact_sub', Math.min(1, p * 0.7)); }
  homeCrash() { if (!this.play('home_crash', 1, 1, 0.02)) return this.crash(1.6); this.play('impact_sub', 1); this.play('glass', 0.5, 1, 0.05, 0.05); }
  flop(p) { if (!this.play('flop', 1, 1, 0.03)) return this.explosion(0.35 + p * 0.25); this.play('impact_sub', 1); this.play('debris', 0.45, 1, 0.08, 0.4); }
  trip() { if (!this.play('trip', 0.9)) return this.wall(0.7); this.play('float', 0.6, 1, 0.02, 0.16); }
  topple() { if (!this.play('topple', 0.7)) this.tone(140, 0.3, 0.25, 'triangle', 0.5); }
  rise(dur = 0.5) { if (!this.play('rise', 0.4, 0.5, 0.03, 0, dur)) this.tone(130, dur, 0.15, 'triangle', 1.3); }   // 重いビルが起き上がる：起き上がり始めと同時に鳴らし、起ききったら消す（低く、控えめに）
  bump(ramp) { if (!this.play(ramp ? 'ramp' : 'bump', 0.75)) this.tone(220, 0.35, 0.4, 'triangle', 3); }
  skip() { if (!this.play('skip', 0.7)) this.burst(0.5, 1800, 0.6, 0.6, 'bandpass', 0.4); }
  sinkFail(pit) {
    if (pit) { if (!this.play('pit', 0.9)) this.burst(1.2, 600, 0.6, 0.9, 'lowpass', 0.3); this.play('pit_fail', 0.7, 1, 0, 0.35); }
    else { if (!this.play('splash', 0.9)) this.burst(1.2, 600, 0.6, 0.9, 'lowpass', 0.3); this.play('sink', 0.6, 1, 0.03, 0.2); this.play('sink_fail', 0.7, 1, 0, 0.4); }
  }
  rumble(v) { if (this.ctx && Math.random() < v * 0.3) this.burst(0.3, 120, 1, v * 0.5, 'lowpass'); }
  snore() { if (this.has('snore')) return; this.tone(110, 0.9, 0.12, 'sawtooth', 0.7); this.burst(0.9, 500, 2, 0.08, 'bandpass', 0.6); }
}
