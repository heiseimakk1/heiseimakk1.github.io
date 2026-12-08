// 独自の2D剛体（地面を滑る学校）と、壊れる街との衝突
// ※演出以外では乱数を使わない＝同じ入力で同じ結果（リプレイの再計算に使う）
export const STEP = 1 / 120;

export class World {
  constructor(cell = 16) { this.cell = cell; this.grid = new Map(); this.obs = []; this.movers = []; this.stamp = 0; this.pending = []; }
  key(ix, iz) { return ix * 100003 + iz; }
  add(o) {
    o.id = this.obs.length; this.obs.push(o); o.alive = true; o.hp0 = o.hp ?? 0; o.hp = o.hp0; o.seen = 0;
    if (o.mover) { this.movers.push(o); return o; }
    const c = this.cell, r = o.r || 0;
    const x0 = Math.floor(((o.x0 ?? o.x - r)) / c), x1 = Math.floor(((o.x1 ?? o.x + r)) / c);
    const z0 = Math.floor(((o.z0 ?? o.z - r)) / c), z1 = Math.floor(((o.z1 ?? o.z + r)) / c);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) { const k = this.key(ix, iz); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(o); }
    return o;
  }
  query(x, z, r, out) {
    out.length = 0; this.stamp++;
    const c = this.cell;
    for (let ix = Math.floor((x - r) / c); ix <= Math.floor((x + r) / c); ix++) for (let iz = Math.floor((z - r) / c); iz <= Math.floor((z + r) / c); iz++) {
      const a = this.grid.get(this.key(ix, iz)); if (!a) continue;
      for (const o of a) if (o.alive && o.seen !== this.stamp) { o.seen = this.stamp; out.push(o); }
    }
    for (const o of this.movers) if (o.alive && Math.abs(o.x - x) < r + 4 + (o.hx || 0) && Math.abs(o.z - z) < r + 4 + (o.hz || 0)) out.push(o);
    return out;
  }
  // 地面の性質（コースが差し替える）
  surface(x, z) { return 0; }
  height(x, z) { return 0; }
  water(x, z) { return false; }
  carry(x, z) { return null; }   // 船などの動く足場の速度
  push(x, z) { return null; }    // ベルトコンベアの加速
  spring(x, z) { return 0; }     // バネ台の跳ね上げ
  grad(x, z, y) { const h = this.height.bind(this); return [(h(x + 0.5, z, y) - h(x - 0.5, z, y)), (h(x, z + 0.5, y) - h(x, z - 0.5, y))]; }
}

export function makeBody(profile, x, z, ang) {
  const I = profile.mass * ((profile.hw * 2) ** 2 + (profile.hd * 2) ** 2) / 12;
  return { p: profile, x, z, a: ang, y: 0, vy: 0, air: false, sunk: false, skips: 0, vx: 0, vz: 0, w: 0, invM: 1 / profile.mass, invI: 1 / I, still: 0, moving: false, t: 0, impact: 0, lastHit: 0, tumble: false, ori: 0, shotOri: 0, ra: 0, tp: 0, rp: 0, tripping: false, ghost: false, flipP: 0, flipT: 0, tphase: 0, tdist: 0, h3: 1, tcv: 0, tx: 0, tz: 0, hx: Math.sin(ang), hz: -Math.cos(ang) };
}

// 校門のワールド座標
export function gatePos(b) {
  const c = Math.cos(b.a), s = Math.sin(b.a), lz = b.p.gateZ;
  return { x: b.x - lz * s, z: b.z + lz * c, fx: s, fz: -c };
}
// ローカル→ワールド（2Dの反時計回り：three.jsのrotation.y = -a）
export function toWorld(b, lx, lz) { const c = Math.cos(b.a), s = Math.sin(b.a); return [b.x + lx * c - lz * s, b.z + lx * s + lz * c]; }
export function toLocal(b, x, z) { const c = Math.cos(b.a), s = Math.sin(b.a), dx = x - b.x, dz = z - b.z; return [dx * c + dz * s, -dx * s + dz * c]; }

// 発射：中心からずれた力の作用線ほど回転、その分推進力が落ちる
export function launchParams(profile, dirx, dirz, power, leverNorm) {
  const s = Math.max(-1, Math.min(1, leverNorm));
  const speed = profile.maxSpeed * power * (1 - profile.spinCost * Math.abs(s));
  return { vx: dirx * speed, vz: dirz * speed, w: s * profile.maxSpin * power * (0.35 + 0.65 * Math.min(1, power * 1.4)), spin: s };
}

const near = [], near2 = [];
export const GRAV = 30, SKIM = 30;
// 会社が跳ねたり前転したりするのは、小さな家以上の大きさの物に当たったときだけ（車・電柱・塀・木・水では跳ねない）
const LOW_HOUSE = new Set(['house', 'shop', 'apt']);
const BIG = new Set(['house', 'shop', 'apt', 'tough', 'wall', 'sky', 'hw', 'rock', 'bumper', 'train', 'ship']);
// 1ステップ進める。ev = { onBreak(o, hit), onWall(o, hit), onScrape(speed), onLand(b, impact), onSplash(b, sp), onSink(b) }
// 会社は「立ち」と「横倒し」で性能が変わる
export function effProfile(b) { return b.p.lie && b.ori === 1 ? b.p.lie : b.p; }
function syncMass(b, P) { if (b._po !== P) { b._po = P; b.invM = 1 / P.mass; b.invI = 12 / (P.mass * ((P.hw * 2) ** 2 + (P.hd * 2) ** 2)); } }
export function stepBody(b, world, ev) {
  if (world.falls && world.falls.length) runFalls(b, world, ev, STEP);
  if (b.air) b.airT = (b.airT || 0) + STEP;   // 空中にいる時間（着地の衝撃に使う）
  if (b.t === 0) { b._wireT = undefined; b._padT = undefined; if (b.wire) { b.wire.stretch = null; b.wire = null; } }   // 新しい打：前の打の高圧線の記録を消す
  // あふれた水：広がる輪の内側にいると、外向きに流される（約3.5秒で引く）
  if (world.floods && world.floods.length && !fallen(b)) for (const f of world.floods) {
    f.t += STEP; if (f.t > 3.5 || !b.moving) continue;
    const dx = b.x - f.x, dz = b.z - f.z, d = Math.hypot(dx, dz) || 1, R = 7 + f.t * 17;   // 広がる範囲：最大約66m
    if (d < R) { const k = 52 * (1 - f.t / 3.5) * (1 - d / (R + 8)); b.vx += dx / d * k * STEP; b.vz += dz / d * k * STEP; }
  }
  const P = effProfile(b), dt = STEP;
  syncMass(b, P);
  runPending(b, world, ev, dt);
  if (world.rollers && world.rollers.length) rollerStep(b, world, ev, dt);
  if (b.p.lie && companyAnim(b, world, ev, dt)) return;
  const sp = Math.hypot(b.vx, b.vz);
  // 回転で少し曲がる（フック／スライス）
  if (sp > 0.5 && !b.air) {
    const lat = P.curve * b.w * sp;
    b.vx += (-b.vz / sp) * lat * dt; b.vz += (b.vx / sp) * lat * dt;
  }
  if (!b.air) {
    // 坂：上りは減速、下りは加速
    const [gx, gz] = world.grad(b.x, b.z, b.y);
    b.vx -= GRAV * gx * 0.9 * dt; b.vz -= GRAV * gz * 0.9 * dt;
    // 摩擦（地面を擦る）
    const surf = world.surface(b.x, b.z, b.y);
    // 滑る路面は、遅くなったら一気に止まる（だらだら滑り続けない）
    const tail = surf.tail && sp < surf.tail[0] ? surf.tail[1] * (1 - sp / surf.tail[0]) : 0;
    const fr = Math.max(0.6, P.friction + (surf.extraFriction || 0)) + P.drag * sp + tail;
    if (sp > 0) { const s2 = Math.hypot(b.vx, b.vz), nsp = Math.max(0, s2 - fr * dt); if (s2 > 0) { b.vx *= nsp / s2; b.vz *= nsp / s2; } }
    const wa = Math.abs(b.w);
    if (wa > 0) { const nw = Math.max(0, wa - (P.angFric + P.angDrag * wa) * dt); b.w *= nw / wa; }
  } else {
    b.w *= 1 - 0.2 * dt;
  }
  if (!b.air) {
    const cv = world.carry(b.x, b.z);            // 船の上：船と一緒に動く
    if (cv) { b.x += cv[0] * dt; b.z += cv[1] * dt; }
    if (world.pads && world.pads.length && b.t - (b._padT ?? -9) > 0.45) for (const p of world.pads) {   // ピンクの加速板：乗ると矢印の向きへ超加速（ガソスタの爆発より強い）
      const rx = b.x - p.x, rz = b.z - p.z, u = rx * p.dx + rz * p.dz, v = -rx * p.dz + rz * p.dx;
      if (Math.abs(u) > p.hl + 2 || Math.abs(v) > p.hw + 2) continue;
      const sp0 = Math.hypot(b.vx, b.vz), ns = Math.max(sp0, 30) + 95 * (world.blastMul || 1);
      b.vx = p.dx * ns; b.vz = p.dz * ns; b._padT = b.t; ev.onPad && ev.onPad(b, p); break;
    }
    const pu = world.push(b.x, b.z);             // コンベア：流れの向きへ加速（上限あり）
    if (pu) { const along = b.vx * pu[0] + b.vz * pu[1]; if (along < pu[2]) { b.vx += pu[0] * 55 * dt; b.vz += pu[1] * 55 * dt; } }
    const sv = world.spring(b.x, b.z);           // バネ台：真上に跳ねる
    if (sv && b.vy <= 0.5) { b.air = true; b.vy = sv; b.vx *= 1.05; b.vz *= 1.05; ev.onSpring && ev.onSpring(b); }
    // 薄氷：勢いが落ちたら割れて落ちる（すべり抜ければ渡れる）
    if (world.thin && b.t > 0.25 && Math.hypot(b.vx, b.vz) < 20 && world.thin(b.x, b.z)) { b.sunk = true; b.ice = true; b.moving = false; b.vx = b.vz = b.w = 0; ev.onIceBreak && ev.onIceBreak(b); return; }
  }
  // 吹雪：風の帯の中では、地上でも空中でも風下へ流される（止まりかけの時は押さない。風下の速さには上限）
  if (world.wind) {
    const wd = world.wind(b.x, b.z);
    if (wd && Math.hypot(b.vx, b.vz) > 6) { const along = b.vx * wd[0] + b.vz * wd[1]; if (along < 55) { b.vx += wd[0] * wd[2] * dt; b.vz += wd[1] * wd[2] * dt; } }
  }
  b.x += b.vx * dt; b.z += b.vz * dt; b.a += b.w * dt; b.t += dt;
  // 高さ：地面に沿う／宙に浮く
  const ground = world.height(b.x, b.z, b.y);
  if (b.air) {
    b.vy -= GRAV * dt; b.y += b.vy * dt;
    if (b.y <= ground) {
      const impact = -b.vy;
      const roof = world.roofAt ? world.roofAt(b.x, b.z, b.y + 2) : null;
      if (roof && roofLand(b, roof, world, ev, impact, ground)) { /* 屋上で跳ねた／突き破った */ }
      else { b.y = ground; b.vy = 0; b.air = false; landing(b, world, ev, impact); if (P.landBounce && b.tumble && impact > 9 && !world.water(b.x, b.z)) { b.air = true; b.vy = impact * P.landBounce; } if (!b.air) b.tumble = false; }
    }
  } else {
    const vyG = (ground - b.y) / dt;
    if (vyG < b.vy - GRAV * dt * 1.6 && b.vy - GRAV * dt > -50 && b.y - ground > 0.08) {
      b.air = true; b.vy -= GRAV * dt; b.y += b.vy * dt; // 地面が落ちていく → 飛ぶ
    } else if (ground - b.y > 1.5) { // 段差（ジャンプ台の裏側など）は壁として跳ね返す
      b.x -= b.vx * dt; b.z -= b.vz * dt; b.vx *= -0.3; b.vz *= -0.3;
    } else { b.vy = Math.min(56, vyG); b.y = ground; }
  }
  // 水の上
  if (!b.air && world.water(b.x, b.z, b.y)) {
    const s3 = Math.hypot(b.vx, b.vz);
    if (s3 >= SKIM) { // 水切り
      b.air = true; b.vy = 3.5 + s3 * 0.11; b.vx *= 0.78; b.vz *= 0.78; b.skips++;
      ev.onSplash && ev.onSplash(b, s3);
    } else { b.sunk = true; b.moving = false; b.vx = b.vz = b.w = 0; ev.onSink && ev.onSink(b); return; }
  }
  // 工事の穴：地面を走っていて落ちたら、打ち直し
  if (!b.air && world.pit && world.pit(b.x, b.z)) { b.sunk = true; b.pit = true; b.moving = false; b.vx = b.vz = b.w = 0; ev.onPit && ev.onPit(b); return; }
  ev.onScrape && !b.air && ev.onScrape(sp);

  // 衝突
  const c = Math.cos(b.a), s = Math.sin(b.a), R = P.radius;
  world.query(b.x, b.z, Math.hypot(P.hw, P.hd) + R + 1, near);
  if (b.ghost) { let k = 0; for (const o of near) if (o.kind === 'home' || o.kind === 'bed') near[k++] = o; near.length = k; }   // 会社のつまずきジャンプ中（斜めで流れている間）は自宅以外すり抜ける
  b.impact = 0;
  for (const o of near) {
    if (!o.alive) continue;
    if (b.y > (o.baseY || 0) + (o.h || 3) - 0.4) continue; // 飛び越えている
    if (b.y + 7 < (o.baseY || 0)) continue;                 // 高架の下をくぐっている
    if (o.piece && o.kind === 'rail' && ((o.piece.obs && !o.piece.obs.alive) || (o.piece.piers && o.piece.piers.some(p => !p.alive)))) continue; // 壊れた高架のガードレール
    for (const [lx, lz] of P.circles) {
      if (!o.alive) break;
      const cx = b.x + lx * c - lz * s, cz = b.z + lx * s + lz * c;
      let nx, nz, pen, qx, qz;
      if (o.r) { // 円
        const dx = cx - o.x, dz = cz - o.z, d = Math.hypot(dx, dz);
        pen = R + o.r - d; if (pen <= 0) continue;
        nx = d > 1e-6 ? dx / d : 1; nz = d > 1e-6 ? dz / d : 0; qx = o.x + nx * o.r; qz = o.z + nz * o.r;
      } else { // 箱
        qx = Math.max(o.x0, Math.min(o.x1, cx)); qz = Math.max(o.z0, Math.min(o.z1, cz));
        let dx = cx - qx, dz = cz - qz, d = Math.hypot(dx, dz);
        if (d > R) continue;
        if (d < 1e-6) { // 中心が箱の中：一番近い辺から押し出す
          const l = cx - o.x0, r = o.x1 - cx, t = cz - o.z0, bt = o.z1 - cz, m = Math.min(l, r, t, bt);
          if (m === l) { nx = -1; nz = 0; } else if (m === r) { nx = 1; nz = 0; } else if (m === t) { nx = 0; nz = -1; } else { nx = 0; nz = 1; }
          pen = R + m;
        } else { nx = dx / d; nz = dz / d; pen = R - d; }
      }
      // 接触点の速度
      const rx = qx - b.x, rz = qz - b.z;
      const vpx = b.vx - b.w * rz - (o.vx || 0), vpz = b.vz + b.w * rx - (o.vz || 0);
      const vn = vpx * nx + vpz * nz;
      const rn = rx * nz - rz * nx;
      const k = b.invM + rn * rn * b.invI;
      const hit = { x: qx, z: qz, nx, nz, vn, vpx, vpz, speed: Math.hypot(vpx, vpz) };
      // 回転しているほど破壊力が上がる（同じ当たりでも壊れやすく、勢いも失いにくい）
      const spinF = Math.min(1, Math.abs(b.w) / P.maxSpin);
      const hitPow = -vn * (1 + 1.6 * spinF) * (P.power || 1);
      if (vn < 0 && o.breakable && hitPow >= o.breakSpeed && (o.hp -= hitPow) <= 0) {
        // 壊して突き抜ける：相手の質量ぶんだけ勢いを渡す（完全非弾性）
        const j = -vn / (k + 1 / (o.mass * (1 - 0.6 * spinF))) * (P.plow || 1);
        hit.spin = spinF;
        b.vx += j * nx * b.invM; b.vz += j * nz * b.invM; b.w += rn * j * b.invI;
        o.alive = false; b.impact = Math.max(b.impact, -vn);
        if (o.carryV) { b.vx += (o.vx || 0) * 0.95; b.vz += (o.vz || 0) * 0.95; b.air = true; b.vy = Math.max(b.vy, 7); } // 電車：進んでいた向きの力をもらう
        if (o.boost) gasBoost(b, o, world, ev);
        if (o.push && !fallen(b)) { const sp = Math.hypot(o.vx || 0, o.vz || 0) || 1; b.vx += (o.vx || 0) / sp * o.push * 0.6; b.vz += (o.vz || 0) / sp * o.push * 0.6; }   // 壊したブルドーザー：進む向きへ少し押される
        if (o.stone) o.stone.alive = false;
        if (o.geyser && !fallen(b)) { b.air = true; b.vy = Math.max(b.vy, o.geyser); }   // 水道工事：吹き上がる水で真上へ
        if (o.flood && world.floods) world.floods.push({ x: o.x, z: o.z, t: 0 });   // 給水塔：水があふれて広がる   // クレーンの柱が倒れたら、つり下げた石材もなくなる
        // 会社（立ち）：小さな家に足をすくわれ、つっかえて前転しながら少し跳ぶ。着地で横倒しになって止まる
        if (P.trip && !b.air && b.ori === 0 && !b.tripping && LOW_HOUSE.has(o.kind) && !homeGone(world) && (o.h || 3) < 10 && hitPow > 14) {
          // 勢いを残したまま前のめりに低く跳ぶ（速く当たるほど遠くまで）
          const s0 = Math.hypot(b.vx, b.vz) || 1;
          b.hx = b.vx / s0; b.hz = b.vz / s0; b.w = 0;
          b.tdist = Math.max(P.tripMin, Math.min(P.tripMax, 40 + s0 * 0.45));   // 空中で前へ進む距離（速く当たるほど遠く）
          b.air = true; b.tripping = true; b.flipP = 0; b.flipT = 0; b.tphase = 1; b.vy = Math.max(b.vy, P.trip);
          ev.onTrip && ev.onTrip(b, o);
        }
        ev.onBreak && ev.onBreak(o, hit, b);
        continue;
      }
      // 会社（立ち）：岩につまずいて、前転しながら乗り越える（壊さずに飛び越える）
      if (P.trip && o.kind === 'rock' && !b.air && b.ori === 0 && !b.tripping && -vn > 10 && !homeGone(world)) {
        const s0 = Math.hypot(b.vx, b.vz) || 1;
        b.hx = b.vx / s0; b.hz = b.vz / s0; b.w = 0;
        b.tdist = Math.max(P.tripMin, Math.min(P.tripMax, 40 + s0 * 0.45));
        b.air = true; b.tripping = true; b.flipP = 0; b.flipT = 0; b.tphase = 1; b.vy = Math.max(b.vy, P.trip);
        ev.onTrip && ev.onTrip(b, o);
        continue;
      }
      // 壊れない（or 遅すぎる）：跳ね返る＋めり込み解消
      const corr = Math.min(pen, 0.6);
      b.x += nx * corr; b.z += nz * corr;
      if (vn < 0) {
        const e = -vn > 3 ? (o.bounce ?? P.restitution) : 0;
        const j = -(1 + e) * vn / k;
        b.vx += j * nx * b.invM; b.vz += j * nz * b.invM; b.w += rn * j * b.invI;
        if (o.kick && -vn > 2) { b.vx += nx * o.kick; b.vz += nz * o.kick; } // バンパー：弾き返す
        // クレーンの石材：回る向きへ、爆発したように吹っ飛ばされる
        if (o.shove && !fallen(b) && b.t - (b._shT ?? -9) > 0.6) {
          const sp = Math.hypot(o.vx || 0, o.vz || 0) || 1, ux = (o.vx || 0) / sp, uz = (o.vz || 0) / sp;
          b.vx = ux * o.shove + nx * 8; b.vz = uz * o.shove + nz * 8; b.air = true; b.vy = Math.max(b.vy, o.lift || 12); b._shT = b.t;
          ev.onShove && ev.onShove(o, hit, b);
        }
        // ブルドーザー：進んでいる向きへ押し出される（当たった向きの力も少し残る）
        if (o.push && !fallen(b) && b.t - (b._shT ?? -9) > 0.4) {
          const sp = Math.hypot(o.vx || 0, o.vz || 0) || 1;
          b.vx += (o.vx || 0) / sp * o.push + nx * 6; b.vz += (o.vz || 0) / sp * o.push + nz * 6; b.air = true; b.vy = Math.max(b.vy, 5); b._shT = b.t;
          ev.onShove && ev.onShove(o, hit, b);
        }
        if (P.wild && BIG.has(o.kind) && -vn > 6 && b._ws !== b.t) {
          b._ws = b.t; // 会社：跳ね返る向きが少しぶれ、回転がかかり、跳ね上がる（位置から決まるので再現できる）
          const k = Math.sin(b.x * 12.9898 + b.z * 78.233 + o.x * 3.1) * P.wild, c2 = Math.cos(k), s2 = Math.sin(k);
          const vx2 = b.vx * c2 - b.vz * s2, vz2 = b.vx * s2 + b.vz * c2; b.vx = vx2; b.vz = vz2; b.w += k * 3;
          if (P.hop && !b.air && -vn > 9) { b.air = true; b.tumble = true; b.vy = Math.min(18, -vn * P.hop); }
        }
        // 接線方向の摩擦 → 斜めに当たると回転がかかる
        const tx = -nz, tz = nx, vt = vpx * tx + vpz * tz;
        const rt = rx * tz - rz * tx, kt = b.invM + rt * rt * b.invI;
        let jt = -vt / kt; const lim = P.wallFriction * j * (o.slick ? 0.08 : 1); jt = Math.max(-lim, Math.min(lim, jt));
        b.vx += jt * tx * b.invM; b.vz += jt * tz * b.invM; b.w += rt * jt * b.invI;
        b.impact = Math.max(b.impact, -vn);
        if (-vn > 1.5) ev.onWall && ev.onWall(o, hit, b);
      }
    }
  }
  if (world.wires && world.wires.length) wireStep(b, world, ev, dt);
  const sp2 = Math.hypot(b.vx, b.vz);
  if (!b.air && sp2 < 0.7 && Math.abs(b.w) < 0.25) { b.still += dt; if (b.still > 0.25 && !(world.pending && world.pending.length)) { b.vx = b.vz = b.w = 0; b.moving = false; } }
  else b.still = 0;
  // 岩のすき間などに挟まって、その場で震え続ける時の保険：1.5秒たっても2.5mも進んでいなければ止める
  if (b.t < STEP * 1.5 || b.stallT === undefined) { b.stallT = 0; b.stallX = b.x; b.stallZ = b.z; }
  b.stallT += dt;
  if (b.stallT >= 1.5) {
    if (!b.air && !b.tripping && !(b.rp > 0) && !(b.tp > 0) && Math.hypot(b.x - b.stallX, b.z - b.stallZ) < 2.5 && !(world.pending && world.pending.length) && b.t > 2) { b.vx = b.vz = b.w = 0; b.moving = false; }
    b.stallT = 0; b.stallX = b.x; b.stallZ = b.z;
  }
}

// ---------- 送電鉄塔の高圧線：引っかかると伸びて、ゴムのように弾き返す ----------
// 線に向かって進んでくると捕まり、押し込んだ深さに応じて押し返される。戻りきった瞬間に勢いを増して弾き出す。
// 線は斜めに張ってあるので、弾かれる向きが変わる（方向転換＋加速）。鉄塔が壊れたら、その両側の線はなくなる
const WIRE_RB = 5;
function wireTop(b) { return b.p.lie ? (b.ori === 1 ? 13 : 28) : 13; }
export function wireHeight(w, t) { return w.hEnd - (w.hEnd - w.hMid) * 4 * t * (1 - t); }
function wireStep(b, world, ev, dt) {
  const W = world.wires;
  for (const w of W) if (w !== b.wire && w.stretch) w.stretch = null;
  if (b.wire) {
    const w = b.wire, sg = b.wside;
    if (!w.A.alive || !w.B.alive) { b.wire = null; w.stretch = null; return; }
    if (b.tripping || b.ghost) { const hn = (b.hx * w.nx + b.hz * w.nz) * sg; if (hn < 0) { b.hx -= 2 * hn * w.nx * sg; b.hz -= 2 * hn * w.nz * sg; } b.wire = null; w.stretch = null; b._wireT = b.t; return; }   // 線の上でつまずいたら、内側へ向けて手放す
    const ux = b.x - w.ax, uz = b.z - w.az, t = (ux * w.ux + uz * w.uz) / w.L, sd = (ux * w.nx + uz * w.nz) * sg;
    const depth = WIRE_RB - sd;
    if (t < 0.02 || t > 0.98 || b.y > wireHeight(w, Math.max(0, Math.min(1, t))) + 2) { b.wire = null; w.stretch = null; b._wireT = b.t; return; }   // 端から外れた／上に抜けた
    if (depth > 0) {
      const k = w.k || 42;
      b.vx += w.nx * sg * k * depth * dt; b.vz += w.nz * sg * k * depth * dt; b.w *= 1 - 4 * dt;
      w.stretch = { t, depth, side: sg, y: b.y };
      return;
    }
    // 戻りきった：勢いを増して弾き出す
    const vn = (b.vx * w.nx + b.vz * w.nz) * sg, out = Math.min(w.max || 105, Math.max(vn * (w.gain || 1.45), w.min ?? 32));
    b.vx += w.nx * sg * (out - vn); b.vz += w.nz * sg * (out - vn);
    if (!w.edge) { b.air = true; b.vy = Math.max(b.vy, 4.5); }
    if (w.zap) { b.air = true; b.vy = Math.max(b.vy, 7); shockwave(b, world, ev, b.x, b.z, 34, 80, null); }   // 雷の高圧線：跳ね返った瞬間、周りへ衝撃波
    b.wire = null; w.stretch = null; b._wireT = b.t;
    ev.onWireSnap && ev.onWireSnap(w, b, out);
    return;
  }
  const since = b.t - (b._wireT ?? -9);   // 前の打の記録が残っていても効かないように（1打ごとに b.t は0に戻る）
  if (since >= 0 && since < 0.35) return;
  if (b.ghost || b.tripping) {   // つまずきジャンプ中：端っこの線にかかったら、向きを内側へ反転して押し戻す（場外へすり抜けない）
    for (const w of W) {
      if (!w.edge || !w.A.alive || !w.B.alive) continue;
      const ux = b.x - w.ax, uz = b.z - w.az, t = (ux * w.ux + uz * w.uz) / w.L; if (t < 0.04 || t > 0.96) continue;
      const sd = ux * w.nx + uz * w.nz; if (Math.abs(sd) > WIRE_RB) continue;
      const side = sd >= 0 ? 1 : -1, hn = (b.hx * w.nx + b.hz * w.nz) * side;
      if (hn >= 0 || b.y > wireHeight(w, t)) continue;
      b.hx -= 2 * hn * w.nx * side; b.hz -= 2 * hn * w.nz * side; b._wireT = b.t;
      ev.onWireSnap && ev.onWireSnap(w, b, 30);
      break;
    }
    return;
  }
  if (fallen(b)) return;   // 倒れた会社は引っかからない
  const top = wireTop(b);
  for (const w of W) {
    if (!w.A.alive || !w.B.alive) continue;
    const ux = b.x - w.ax, uz = b.z - w.az, t = (ux * w.ux + uz * w.uz) / w.L; if (t < 0.04 || t > 0.96) continue;
    const sd = ux * w.nx + uz * w.nz; if (Math.abs(sd) > WIRE_RB) continue;
    const side = sd >= 0 ? 1 : -1, vn = (b.vx * w.nx + b.vz * w.nz) * side;
    if (vn > -3) continue;                        // 線に向かっていない
    const h = wireHeight(w, t); if (b.y > h || (!w.edge && b.y + top < h)) continue;   // 上を飛び越える／下をくぐる（端っこの線は下をくぐれない）
    b.wire = w; b.wside = side; w.stretch = { t, depth: 0, side, y: b.y };
    ev.onWireCatch && ev.onWireCatch(w, b);
    break;
  }
}

// ---------- 観覧車：壊すと外れて、決まった道すじを転がり、通り道の物をなぎ倒す ----------
const _rq = [];
// 打ち終わった後（狙っている間）も、観覧車は転がり続ける。誘爆の続きもここで進める
export function worldTick(b, world, ev, dt) {
  if (world.falls && world.falls.length) runFalls(b, world, ev, dt);
  if (world.pending && world.pending.length) runPending(b, world, ev, dt);
  if (world.rollers && world.rollers.some((r) => !r.done && (r.active || !r.obs.alive))) rollerStep(b, world, ev, dt);
}
function rolling(world) { return !!(world.rollers && world.rollers.some((r) => r.active)); }
export function rollerAt(r, s) {
  let i = 0; while (i < r.cum.length - 2 && s > r.cum[i + 1]) i++;
  const a = r.pts[i], c = r.pts[i + 1], L = r.cum[i + 1] - r.cum[i], t = L ? Math.max(0, Math.min(1, (s - r.cum[i]) / L)) : 0;
  return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, (c[0] - a[0]) / (L || 1), (c[1] - a[1]) / (L || 1)];
}
function rollerStep(b, world, ev, dt) {
  for (const r of world.rollers) {
    if (!r.active && !r.done && !r.obs.alive) { r.active = true; r.s = 0; ev.onRollStart && ev.onRollStart(r, b); }
    if (!r.active) continue;
    r.s = Math.min(r.L, r.s + r.v * Math.min(1, 0.25 + r.s / 40) * dt);   // 外れた直後はゆっくり、すぐに速くなる
    const [x, z, dx, dz] = rollerAt(r, r.s); r.x = x; r.z = z; r.dx = dx; r.dz = dz;
    world.query(x, z, r.crush + 14, _rq);
    for (const o of [..._rq]) {
      if (!o.alive || !o.breakable || o === r.obs || o.kind === 'home' || o.kind === 'bed') continue;
      let d; if (o.r) d = Math.hypot(o.x - x, o.z - z) - o.r; else { const qx = Math.max(o.x0, Math.min(o.x1, x)), qz = Math.max(o.z0, Math.min(o.z1, z)); d = Math.hypot(qx - x, qz - z); }
      if (d > r.crush) continue;
      o.alive = false; if (o.hp0) o.hp = 0;
      const sx = (o.x - x) * dz - (o.z - z) * dx >= 0 ? 1 : -1;   // 進む向きに対して左右どちらへ飛ばすか
      const hit = { x: o.x, z: o.z, nx: -dx, nz: -dz, vn: -60, vpx: dx * 34 - dz * sx * 22, vpz: dz * 34 + dx * sx * 22, speed: 55, shock: true };
      if (o.boost && world.pending) { world.pending.push({ o, hit, depth: 1, t: 0.05 }); continue; }
      ev.onBreak && ev.onBreak(o, hit, b);
    }
    // 学校が通り道にいたら、ひかれて前へ運ばれる
    if (b.moving && !fallen(b) && Math.hypot(b.x - x, b.z - z) < r.crush + 6 && !(b.t - (b._rollT ?? -9) >= 0 && b.t - (b._rollT ?? -9) < 0.5)) { b._rollT = b.t; b.vx = dx * (r.v + 18); b.vz = dz * (r.v + 18); b.air = true; b.vy = Math.max(b.vy, 14); ev.onRollHit && ev.onRollHit(r, b); }
    if (r.s >= r.L) { r.active = false; r.done = true; shockwave(b, world, ev, x, z, r.crush + 26, 120, null); ev.onRollEnd && ev.onRollEnd(r, b); }
  }
}

// ---------- 会社：立ち ⇄ 横倒しを1打ごとに交互 ----------
// ori：0＝立ち、1＝横倒し（長い辺が b.a の向き）。shotOri＝その1打を打った時の姿勢
// tp：前へ倒れ込む途中（0〜1）／rp：起き上がる途中／tripping・flipP：つっかえて前転ジャンプ中
const TOPPLE_T = 0.42, RISE_T = 0.5;
// 立って打った会社が倒れ込んだ後（倒れる途中も）は、周りの水や爆風・重機に押されない（その打はもう終わり）
export function fallen(b) { return !!b.p.lie && b.shotOri === 0 && (b.ori === 1 || b.tp > 0 || b.tripping); }
// 家（ゴール）にもう届いたか：届いた後の会社は、つまずいたり倒れたりしない
function homeGone(world) { const h = world._home || (world._home = world.obs.find((o) => o.kind === 'home')); return !!h && !h.alive; }
// 倒れた先（横倒しの足もと）が壊れない建物にめり込んでいたら、手前へ押し戻して弾かれたように跳ね返す
const _us = [];
function unstick(b, world, ev) {
  const R = b.p.roll, L = R.H / 2, Wd = R.W / 2 - 1, hx = b.hx, hz = b.hz;
  const blocked = (cx, cz) => {
    world.query(cx, cz, L + 6, _us);
    for (const o of _us) {
      if (!o.alive || o.kind === 'home' || o.kind === 'bed' || o.kind === 'rail' || o.kind === 'fence') continue;
      if (b.y > (o.baseY || 0) + (o.h || 3) - 0.4 || b.y + 7 < (o.baseY || 0)) continue;
      for (let u = -L; u <= L; u += 2) for (const v of [-Wd, 0, Wd]) {
        const x = cx + hx * u - hz * v, z = cz + hz * u + hx * v;
        if (o.r ? (x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r : x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) return o;
      }
    }
    return null;
  };
  const o = blocked(b.x, b.z); if (!o) return;
  for (let d = 1; d <= R.H + 6; d++) {
    const x = b.x - hx * d, z = b.z - hz * d;
    if (!blocked(x, z)) {
      b.x = x; b.z = z; b.vx = -hx * 7; b.vz = -hz * 7; b.w = 0;
      ev.onWall && ev.onWall(o, { x: x + hx * L, z: z + hz * L, nx: -hx, nz: -hz, vn: -12, vpx: hx * 12, vpz: hz * 12, speed: 12 }, b);
      return;
    }
  }
}
// 横倒しの会社が崖や段々にまたがって止まったら、平らなところまでずり落とす（山に埋まらないように）
function lieSpread(b, world, x, z) {
  const R = b.p.roll, fx = b.hx, fz = b.hz; let lo = 1e9, hi = -1e9, sum = 0, n = 0;
  for (let u = -R.H / 2; u <= R.H / 2 + 0.01; u += 2) for (const v of [-R.W / 2 + 0.5, 0, R.W / 2 - 0.5]) {
    const h = world.height(x + fx * u - fz * v, z + fz * u + fx * v, b.y + 2); lo = Math.min(lo, h); hi = Math.max(hi, h); sum += h; n++;
  }
  return { sp: hi - lo, mean: sum / n };
}
function settleLie(b, world) {
  const s0 = lieSpread(b, world, b.x, b.z); if (s0.sp <= 4) return;
  const dirs = []; for (let k = 0; k < 16; k++) dirs.push([Math.cos(k * Math.PI / 8), Math.sin(k * Math.PI / 8)]);
  for (let d = 2; d <= 44; d += 2) {
    let best = null;
    for (const [dx, dz] of dirs) {
      const x = b.x + dx * d, z = b.z + dz * d; if (world.outOfBounds && world.outOfBounds(x, z)) continue;
      if (world.water && world.water(x, z)) continue;
      const s = lieSpread(b, world, x, z); if (s.sp > 3 || s.mean > s0.mean + 1) continue;
      if (!best || s.mean < best.mean) best = { x, z, mean: s.mean };
    }
    if (best) { const ox = b.x, oz = b.z, oy = b.y; b.x = best.x; b.z = best.z; b.y = world.height(b.x, b.z, b.y + 2); b.slideJ = [ox - b.x, oz - b.z, oy - b.y]; return; }   // slideJ：見た目をするっと滑らせる用
  }
}
function overEdge(b, world, hx, hz) {
  const R = b.p.roll, d = R.H + R.D / 2 + 3, x = b.x + hx * d, z = b.z + hz * d;
  if (world.outOfBounds && world.outOfBounds(x, z)) return true;
  for (const w of world.wires || []) {
    if (!w.edge || !w.A.alive || !w.B.alive) continue;
    const t0 = ((b.x - w.ax) * w.ux + (b.z - w.az) * w.uz) / w.L; if (t0 < -0.05 || t0 > 1.05) continue;
    const s1 = (x - w.ax) * w.nx + (z - w.az) * w.nz, sIn = w.inSide || 1;   // inSide：線のどちら側がマップの内側か
    if (s1 * sIn < 0) return true;
  }
  return false;
}
function companyAnim(b, world, ev, dt) {
  const R = b.p.roll, adv = (R.H + R.D) / 2;
  if (b.tp > 0) { // 前の辺を軸に、ドーンと倒れ込む
    b.tp = Math.min(1, b.tp + dt / TOPPLE_T);
    const e = b.tp * b.tp; b.ra = e;
    b.tx += b.hx * b.tcv * dt; b.tz += b.hz * b.tcv * dt; b.tcv *= Math.exp(-2.5 * dt);   // 勢いのぶん流れながら倒れる
    b.x = b.tx + b.hx * adv * e; b.z = b.tz + b.hz * adv * e;
    if (b.tp >= 1) { b.tp = 0; b.ra = 0; b.ori = 1; b.a = Math.atan2(b.hx, -b.hz); b.vx = b.hx * b.tcv * 0.6; b.vz = b.hz * b.tcv * 0.6; flopHit(b, world, ev, 50, 20); unstick(b, world, ev); settleLie(b, world); }
    return true;
  }
  if (b.rp > 0) { // よいしょ、と起き上がる
    b.rp = Math.min(1, b.rp + dt / RISE_T);
    if (b.rp >= 1) { b.rp = 0; b.ori = 0; b.vx = b.vz = b.w = 0; b.moving = false; ev.onRise && ev.onRise(b); }
    return true;
  }
  if (b.tripping) {
    // 空中：最初はゆっくり前のめり、落ちながら一気に倒れて、着地の瞬間に真横になる
    if (b.air) {
      // ①ガクッ：一気に斜めになりながら跳び上がる
      // ②ふわっ：スローモーションのように、ゆっくり前へ流れながら少しずつ傾く（この間は家をすり抜ける）
      // ③バターン：急に落ちて、地面に近づくほど一気に倒れきる
      b.flipT += dt; const T1 = 0.16, T2 = 0.6, T3 = 0.42, TT = T1 + T2 + T3, t = b.flipT;
      // 前へ進む勢い：飛び出した瞬間がいちばん速く、後半ほど一気に減速（イーズアウト）。合計で b.tdist 進む
      const p = Math.min(1, t / TT), sp3 = b.tdist * 3 * (1 - p) * (1 - p) / TT;
      b.vx = b.hx * sp3; b.vz = b.hz * sp3;
      let f;
      if (t < T1) { const v = t / T1; f = 0.34 * (1 - (1 - v) * (1 - v)); }
      else if (t < T1 + T2) {
        if (b.tphase !== 2) b.tphase = 2;
        b.vy = b.vy * Math.exp(-3.5 * dt) + GRAV * dt * 0.9;       // 重さをほとんど消して、ふわっと浮く
        f = 0.34 + 0.16 * (t - T1) / T2; b.ghost = true;
      } else {
        if (b.tphase !== 3) { // ちょうど T3 秒で地面に着くように落とす
          b.tphase = 3; b.ghost = false; b.h3 = Math.max(1, b.y - world.height(b.x, b.z, b.y));
          b.vy = (0.5 * GRAV * 2.4 * T3 * T3 - b.h3) / T3;
        }
        b.vy -= GRAV * dt * 1.4;                                   // 落ちるのは速く
        const h = Math.max(0, b.y - world.height(b.x, b.z, b.y)), k = 1 - h / b.h3;
        f = 0.5 + 0.47 * k * k;
      }
      b.flipP = Math.min(0.97, f); return false;
    }
    // 着地：バターン！と横倒し。少しだけずざっと滑って止まる
    b.tripping = false; b.ghost = false; b.tphase = 0; b.flipP = 0; b.ori = 1; b.a = Math.atan2(b.hx, -b.hz); b.vx = b.hx * 6; b.vz = b.hz * 6; b.w = 0;
    flopHit(b, world, ev, 60, 20, true); unstick(b, world, ev); settleLie(b, world);
    return false;
  }
  if (!b.moving || b.air) return false;
  const sp = Math.hypot(b.vx, b.vz);
  if (b.ori === 0 && sp > 2) { b.hx = b.vx / sp; b.hz = b.vz / sp; }
  // 倒れた後のずざっと滑りは短く（だらだらさせない）
  if (b.ori === 1 && b.shotOri === 0) { const k = Math.exp(-4.5 * dt); b.vx *= k; b.vz *= k; b.w *= k; }
  // 立ちの1打：勢いが落ちたら、その場で前へ倒れ込んで終わる（だらだら止まらない）
  if (b.ori === 0 && b.shotOri === 0 && b.t > 0.2 && sp < b.p.toppleV && !homeGone(world)) {
    // 倒れる先が上り坂・崖なら、山にめり込まないよう坂の下側（後ろ）へ倒れる
    const rise = (sx, sz) => { let m = -1e9; for (let u = R.D / 2; u <= R.H + R.D / 2; u += 2) m = Math.max(m, world.height(b.x + sx * u, b.z + sz * u, b.y + 2) - b.y); return m; };
    const fwd = rise(b.hx, b.hz);
    let cv = sp;
    if (fwd > 4 && rise(-b.hx, -b.hz) < fwd) { b.hx = -b.hx; b.hz = -b.hz; cv = 0; }
    // 倒れた先が場外、または端っこの高圧線の向こうなら、内側へ倒れる
    else if (overEdge(b, world, b.hx, b.hz) && !overEdge(b, world, -b.hx, -b.hz)) { b.hx = -b.hx; b.hz = -b.hz; cv = 0; }
    b.tp = 1e-6; b.tx = b.x; b.tz = b.z; b.tcv = cv; b.vx = b.vz = b.w = 0; ev.onTopple && ev.onTopple(b); return true; }
  // 横倒しの1打：止まりかけたら起き上がって終わる
  if (b.ori === 1 && b.shotOri === 1 && b.t > 0.3 && sp < 4 && Math.abs(b.w) < 1.2) { b.rp = 1e-6; b.vx = b.vz = b.w = 0; ev.onRiseStart && ev.onRiseStart(b, RISE_T); return true; }
  return false;
}
function flopHit(b, world, ev, pow, rad = 17, fwd = false) {
  const m = world.flopMul || 1; pow *= m; rad *= 1 + (m - 1) * 0.5;   // 破壊者モード：倒れた時の衝撃波を強く・少し広く
  ev.onFlop && ev.onFlop(b, pow, rad, fwd);
  shockwave(b, world, ev, b.x, b.z, rad, pow, null, 0, true);
  if (fwd) { // 倒れた先（頭の方）へ強く吹き飛ばす
    const R = b.p.roll, d = R.H / 2 + 10;
    shockwave(b, world, ev, b.x + b.hx * d, b.z + b.hz * d, 26, pow * 1.4, null);
    shockwave(b, world, ev, b.x + b.hx * (d + 22), b.z + b.hz * (d + 22), 18, pow * 0.9, null);
  }
}

// ガソリンスタンドの爆風：進んでいた向きに加速。当たった位置がずれているほど横へぶれる
// ガソリンスタンド：その場で大爆発して周りを壊し、学校は爆風に乗って向こう側へ抜ける。
// 真ん中に当てればまっすぐ、端に当てるほど当てた側へ大きく曲がる（ずれ角の2倍、最大約80度）
export function gasBoost(b, o, world, ev) {
  if (o.vdir) {   // タンクローリー：車が走っていた向きへ吹っ飛ぶ
    const ov = Math.hypot(o.vx || 0, o.vz || 0);
    if (ov > 0.1) {
      const M = world.blastMul || 1, dx = o.vx / ov, dz = o.vz / ov, sp = Math.hypot(b.vx, b.vz), ns = Math.max(sp * 0.5, 25) + o.boost * M * (effProfile(b).boostMul || 1);
      b.vx = dx * ns; b.vz = dz * ns; b.air = true; b.vy = (o.lift || 9) * M; b.w += 1.2;
      shockwave(b, world, ev, o.x, o.z, o.blastR || 30, (o.blastP || 34) * M, o);
      return;
    }
  }
  const sp = Math.hypot(b.vx, b.vz) || 1, fx = b.vx / sp, fz = b.vz / sp;
  let nx = b.x - o.x, nz = b.z - o.z; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
  const along = -(fx * nx + fz * nz);                 // 正面からの当たり具合（1＝ど真ん中）
  const sx = nx + along * fx, sz = nz + along * fz;    // 進行方向に対する横ずれ成分
  const side = Math.hypot(sx, sz);
  const phi = Math.atan2(side, Math.max(-1, along));   // ずれ角
  const sign = (fx * sz - fz * sx) >= 0 ? 1 : -1;
  const turn = Math.sin(Math.min(Math.PI / 2, phi) * 2) * 1.62 * sign; // 斜め45度で当てると最大（約80度）
  const c = Math.cos(turn), s = Math.sin(turn);
  const dx = fx * c - fz * s, dz = fx * s + fz * c;
  const M = world.blastMul || 1, ns = Math.max(sp, 25) + o.boost * M * (effProfile(b).boostMul || 1);   // 破壊者モード：爆発の勢い・威力を強化
  b.vx = dx * ns; b.vz = dz * ns; b.air = true; b.vy = (o.lift || 7) * M; b.w += sign * 1.5;
  shockwave(b, world, ev, o.x, o.z, o.blastR || 30, (o.blastP || 34) * M, o);
}
// 高いビルが倒れる（破壊者モード）：倒れる向きに沿って、根もとから先へ順番に衝撃波が走る（下や周りの物が壊れる）
function runFalls(b, world, ev, dt) {
  for (let i = world.falls.length - 1; i >= 0; i--) {
    const f = world.falls[i]; f.t += dt;
    while (f.k < f.n && f.t >= 0.45 + f.k * 0.07) {
      f.k++; const s = f.len * f.k / f.n, last = f.k === f.n;
      shockwave(b, world, ev, f.x + f.dx * s, f.z + f.dz * s, (last ? 18 : 10) + f.w * 0.55, last ? 110 : 80, f.o);
    }
    if (f.k >= f.n) world.falls.splice(i, 1);
  }
}
// 回転のつむじ風（破壊者モード）：学校のまわりをまとめて壊す
export function areaHit(b, world, ev, R, power) { shockwave(b, world, ev, b.x, b.z, R, power, null); }
// 衝撃波：中心から半径Rの壊せる物をまとめて吹き飛ばす（着地・爆発で共通）
function shockwave(b, world, ev, cx, cz, R, power, skip, depth = 0, hwBreak = false) {
  world.query(cx, cz, R, near2);
  const srcY = skip ? (skip.baseY || 0) : b.y;   // 爆風・衝撃の出どころの高さ
  for (const o of [...near2]) {
    if (o === skip || !o.alive || !o.breakable) continue;
    if (o.kind === 'hw' && srcY > (o.baseY || 0) + (o.h || 3) - 1.5) continue;   // 高速道路の上での爆発・着地では、足もとの橋や高架は壊れない
    const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz) || 1;
    if (d > R) continue;
    let f = power * (1 - d / R) * 1.8;
    if (hwBreak && o.kind === 'hw' && o.hp0) f = Math.max(f, o.hp + 1);   // 会社が倒れ込んだ衝撃：範囲内の高速道路は一発で崩れる
    if (o.hp0) { o.hp -= f; if (o.hp > 0) continue; }
    else if (f < (o.breakSpeed || 0)) continue;
    o.alive = false;
    const out = 6 + f * 0.8;
    const hit = { x: o.x, z: o.z, nx: -dx / d, nz: -dz / d, vn: -f, vpx: dx / d * out + b.vx * 0.3, vpz: dz / d * out + b.vz * 0.3, speed: out, shock: true };
    // タンクやガソスタは誘爆する。距離に応じて少し遅れて順番に爆発する（ドドドド）
    if (o.boost && depth < 10) {
      if (world.pending) { world.pending.push({ o, hit, depth: depth + 1, t: 0.07 + d / 190 }); continue; }
      ev.onBreak && ev.onBreak(o, hit, b);
      detonate(b, world, ev, o, depth + 1);
      continue;
    }
    ev.onBreak && ev.onBreak(o, hit, b);
  }
}
// 誘爆した物の爆発：近くにいる学校は前へ押し出され、さらに周りへ誘爆が広がる
function detonate(b, world, ev, o, depth) {
  const R2 = o.blastR || 30, ex = b.x - o.x, ez = b.z - o.z, ed = Math.hypot(ex, ez) || 1;
  const M = world.blastMul || 1;
  if (b.moving !== false && !fallen(b) && ed < R2 && ex * b.vx + ez * b.vz >= 0) { const push = ((o.blastP || 34) * 1.4 * (1 - ed / R2) + 8) * M * (effProfile(b).boostMul || 1); b.vx += ex / ed * push; b.vz += ez / ed * push; b.air = true; b.vy = Math.max(b.vy, 5 + push * 0.12); }
  shockwave(b, world, ev, o.x, o.z, R2, (o.blastP || 34) * M, o, depth);
}
function runPending(b, world, ev, dt) {
  const P = world.pending; if (!P || !P.length) return;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.t -= dt; if (p.t > 0) continue;
    P.splice(i, 1);
    ev.onBreak && ev.onBreak(p.o, p.hit, b);
    detonate(b, world, ev, p.o, p.depth);
  }
}
// 屋上に着地：耐久を超えたら突き破って崩す。超えなければ跳ねる（勢いは少し残る）
function roofLand(b, o, world, ev, impact, top) {
  const spinF = Math.min(1, Math.abs(b.w) / effProfile(b).maxSpin);
  const pow = impact * (1 + 1.2 * spinF) * 2.2;
  if (o.breakable && pow >= (o.hp0 ? o.hp : (o.breakSpeed || 5) * 3)) {
    o.alive = false;
    ev.onBreak && ev.onBreak(o, { x: b.x, z: b.z, nx: 0, nz: 0, vn: -impact, vpx: b.vx * 0.4, vpz: b.vz * 0.4, speed: impact + 10, shock: true, crush: true }, b);
    shockwave(b, world, ev, o.x, o.z, 22, impact * 0.9, o);
    b.vy = -impact * 0.35; return true;  // そのまま落ちていく
  }
  if (o.hp0) o.hp -= pow * 0.45;
  b.y = top;
  if (impact > 6) { b.vy = impact * 0.52; b.vx *= 0.93; b.vz *= 0.93; ev.onRoof && ev.onRoof(b, o, impact); return true; }
  b.vy = 0; b.air = false; ev.onRoof && ev.onRoof(b, o, impact); return true;
}
// 着地の衝撃：周りの小さな建物を吹き飛ばす
// 空中にいた時間が長いほど、着地の衝撃波の威力と範囲が右肩上がりに大きくなる（0.5秒を超えた分から、最大約4倍）
function landing(b, world, ev, impact) {
  const air = b.airT || 0; b.airT = 0;
  const m = 1 + Math.min(3, Math.max(0, air - 0.5) * 0.75);
  const keep = world.water(b.x, b.z) ? 1 : Math.max(0.6, 1 - impact * 0.017);
  b.vx *= keep; b.vz *= keep;
  const eff = impact * m;
  ev.onLand && ev.onLand(b, eff);
  if (eff < 9 || world.water(b.x, b.z)) return;
  shockwave(b, world, ev, b.x, b.z, (12 + impact * 0.85) * (1 + 0.4 * (m - 1)), eff, null);
}
// 照準ガイド用：障害物を無視した滑走予測
export function predict(profile, x, z, a, vx, vz, w, out, maxT = 14, world = null, y0 = null, ori = 0) {
  const b = makeBody(profile, x, z, a); b.ori = ori; b.shotOri = ori;
  Object.assign(b, { vx, vz, w, y: y0 ?? (world ? world.height(x, z) : 0), moving: true });
  // ガソリンスタンドだけは当たった後の曲がり方まで予測する（写しを使うので本物は壊れない）
  const gas = world ? world.obs.filter(o => o.kind === 'gas' && o.alive).map(o => ({ ...o })) : [];
  const empty = {
    query: (qx, qz, r, o) => { o.length = 0; for (const g of gas) if (g.alive && Math.abs(g.x - qx) < r + g.r && Math.abs(g.z - qz) < r + g.r) o.push(g); return o; },
    surface: world ? (x, z, y) => world.surface(x, z, y) : () => 0, movers: [], height: world ? (x, z, y) => world.height(x, z, y) : () => 0, grad: world ? (x, z, y) => world.grad(x, z, y) : () => [0, 0], water: () => false,
    carry: () => null, push: world ? (x, z) => world.push(x, z) : () => null, spring: world ? (x, z) => world.spring(x, z) : () => 0,
  };
  out.length = 0;
  let n = 0;
  for (let t = 0; t < maxT && b.moving; t += STEP) {
    stepBody(b, empty, {});
    if (n++ % 10 === 0) out.push([b.x, b.z, b.a, b.y]);
  }
  out.push([b.x, b.z, b.a, b.y]);
  return out;
}
