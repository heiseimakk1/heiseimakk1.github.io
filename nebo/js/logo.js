// タイトルロゴ：3枚の透過画像を2.5Dで動かす（CSSの奥行き）
// 流れ：1行目（ネボケモンスター）がドンと出る → 学校が左から、会社が右からスライドして入り、そのたびに全体が揺れる
//       → 最後は全体が左右に少しずつ回転するだけのループ
(() => {
  const root = document.getElementById('logo3d'); if (!root) return;
  const title = document.getElementById('title');
  const shake = root.querySelector('.lshake'), stage = root.querySelector('.lstage');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [pT, pS, pC] = ['.lp-t', '.lp-s', '.lp-c'].map((q) => root.querySelector(q));
  // 厚み：暗くした同じ絵を少しずつ奥へ重ねる（傾くと側面に見える）
  const LAYERS = 8, GAP = 2.7;
  for (const lpi of root.querySelectorAll('.lpi')) {
    const src = lpi.querySelector('img').getAttribute('src');
    for (let k = LAYERS; k >= 1; k--) {
      const im = document.createElement('img'); im.src = src; im.alt = ''; im.className = 'ex';
      im.style.transform = `translateZ(${-k * GAP}px)`;
      im.style.filter = `brightness(0) invert(1) sepia(1) hue-rotate(-12deg) saturate(2.2) brightness(${(0.55 - k * 0.035).toFixed(3)})`;
      lpi.insertBefore(im, lpi.firstChild);
    }
  }
  const imgs = [...root.querySelectorAll('img')];
  let raf = 0, t0 = 0, token = 0, anims = [];

  function thump(power) { // 全体がドンと揺れる
    const p = power;
    anims.push(shake.animate([
      { transform: 'none' },
      { transform: `translate(${-6 * p}px, ${9 * p}px) rotate(${-1.6 * p}deg) scale(${1 - 0.03 * p})` },
      { transform: `translate(${5 * p}px, ${-5 * p}px) rotate(${1.1 * p}deg)` },
      { transform: `translate(${-3 * p}px, ${2 * p}px) rotate(${-0.5 * p}deg)` },
      { transform: 'none' },
    ], { duration: 420, easing: 'ease-out' }));
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function enter() {
    const my = ++token;
    anims.forEach((a) => a.cancel()); anims = []; stopIdle();
    root.classList.add('wait');
    await Promise.all(imgs.map((im) => (im.decode ? im.decode().catch(() => { }) : Promise.resolve())));
    // 3Dの街の最初の描画（重い）が落ち着くまで待つ（1フレーム50ms未満が8回続くか、最大2.5秒）
    await new Promise((res) => {
      let last = performance.now(), calm = 0; const st = last;
      const tick = (now) => { calm = now - last < 50 ? calm + 1 : 0; last = now; if (calm >= 8 || now - st > 2500) res(); else requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
    if (my !== token || title.hidden) return;
    root.classList.remove('wait');
    if (reduce) return;
    // 1行目：手前から大きく迫って打ち付ける
    anims.push(pT.animate([
      { transform: 'translateZ(420px) scale(1.5) rotateX(-12deg)', opacity: 0 },
      { opacity: 1, offset: 0.6 },
      { transform: 'none', opacity: 1 },
    ], { duration: 380, easing: 'cubic-bezier(.55,0,.9,.4)', fill: 'backwards' }));
    pS.style.opacity = pC.style.opacity = '0';
    await wait(380); if (my !== token) return; thump(1);
    await wait(420); if (my !== token) return;
    // 学校：左から滑り込む
    pS.style.opacity = '';
    anims.push(pS.animate([
      { transform: 'translateZ(28px) translateX(-130%) rotateY(-28deg) skewX(12deg)', opacity: 1 },
      { transform: 'translateZ(28px) translateX(6%) skewX(-6deg)', offset: 0.78 },
      { transform: 'translateZ(28px)' },
    ], { duration: 340, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'backwards' }));
    await wait(265); if (my !== token) return; thump(0.75);
    await wait(380); if (my !== token) return;
    // 会社：右から滑り込む
    pC.style.opacity = '';
    anims.push(pC.animate([
      { transform: 'translateZ(28px) translateX(130%) rotateY(28deg) skewX(-12deg)', opacity: 1 },
      { transform: 'translateZ(28px) translateX(-6%) skewX(6deg)', offset: 0.78 },
      { transform: 'translateZ(28px)' },
    ], { duration: 340, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'backwards' }));
    await wait(265); if (my !== token) return; thump(0.85);
    await wait(450); if (my !== token) return;
    startIdle();
  }
  // 待機：全体が左右に少しずつ回転するだけ
  function frame(now) {
    if (!t0) t0 = now;
    const t = (now - t0) / 1000;
    const k = Math.min(1, t / 1.2); // 動き出しはゆっくり
    stage.style.transform = `rotateY(${(Math.sin(t * 0.9) * 13 * k).toFixed(2)}deg) rotateX(${(Math.sin(t * 0.45) * 3 * k).toFixed(2)}deg)`;
    raf = requestAnimationFrame(frame);
  }
  function startIdle() { if (reduce || raf || title.hidden || document.visibilityState !== 'visible') return; t0 = 0; raf = requestAnimationFrame(frame); }
  function stopIdle() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  new MutationObserver(() => { if (!title.hidden) enter(); else { stopIdle(); token++; } }).observe(title, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') stopIdle(); else if (!title.hidden && !root.classList.contains('wait') && !anims.some((a) => a.playState === 'running')) startIdle(); });
  // 学校／会社のロゴをタップすると、そのキャラを選んでステージ選択へ
  for (const [el, c] of [[pS, 'school'], [pC, 'company']]) {
    const go = () => {
      el.classList.remove('tap'); void el.offsetWidth; el.classList.add('tap');
      setTimeout(() => dispatchEvent(new CustomEvent('pickchar', { detail: c })), 260);
    };
    el.addEventListener('click', go);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  }
  if (!title.hidden) enter();
})();
