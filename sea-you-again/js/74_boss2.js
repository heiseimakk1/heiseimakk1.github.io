/* ---------- ボス戦の作り直し ----------
   ・最初は広間が真っ暗。チョウチンアンコウの光でボスの目をくらませる（気絶10秒）
   ・気絶していない間は、どんな攻撃も「カンッ」とはじかれる（無敵）
   ・気絶中だけ、イカ（つかむ）かミズウオ（体当たり）の攻撃が通る。3回当てると倒せる
   ・ボスの間では、宿主は死なずに追い出されるだけ。撃破ムービーに入ったら、ほかの乗り移れる体は消す */

/* ---- はじかれる（無敵）：カンッ ---- */
function bossClank(h){h=h||host;if(BOSS.clT>0)return;BOSS.clT=.45;
  tone(2400,.16,.13,'square',1500);tone(3600,.09,.06,'triangle',2400);tone(170,.14,.12,'sine',80);shake=Math.max(shake,4);
  if(h){h.clankT=.5;let bx=BOSS.x,by=BOSS.y,bd=1e9;for(let i=0;i<SP.length;i+=6){const d=Math.hypot(h.x-SP[i][0],h.y-SP[i][1]);if(d<bd){bd=d;bx=SP[i][0];by=SP[i][1]}}
    const q=Math.hypot(h.x-bx,h.y-by)||1;h.vx=(h.x-bx)/q*2.4;h.vy=(h.y-by)/q*2.4;
    for(let i=0;i<8;i++)burst.push({x:bx,y:by,vx:(R()-.5)*2.4,vy:(R()-.5)*2.4,l:.5,c:[255,245,200]})}}
/* ---- 気絶：10秒。ぐったり倒れて、ときどきピクッ。体は黄色く点滅 ---- */
function bossStun(){if(BOSS.stun>0)return;BOSS.stun=10;BOSS.mode='stun';BOSS.mt=0;BOSS.pyT=0;BOSS.twT=1.2;BOSS.vx*=.2;BOSS.vy*=.2;shake=Math.max(shake,3);
  tone(300,.6,.1,'sine',90);tone(1200,.3,.05,'triangle',400);
  if(!BOSS.lit){BOSS.lit=true;let n=0;for(const p of LT.list)if(p.hall){const q=p;setTimeout(()=>lanternLit(q),300+n*350);n++}}}
{const _bu=bossUpdate;bossUpdate=function(dt){
  if(BOSS.on){BOSS.clT=Math.max(0,(BOSS.clT||0)-dt);
    if(BOSS.stun>0){if(BOSS.mode!=='stun')BOSS.stun=0;else{BOSS.stun-=dt;if(BOSS.stun<=0){BOSS.stun=0;BOSS.mode='circle';BOSS.mt=0}}}}
  _bu(dt);
  if(!BOSS.on)return;
  if(BOSS.stun>0&&BOSS.mode==='stun'){
    BOSS.op+=(1-BOSS.op)*.1;BOSS.vy+=.004;BOSS.glow=.55+.6*Math.max(0,Math.sin(t*12));BOSS.lure=0;
    BOSS.pyT-=dt;if(BOSS.pyT<=0){BOSS.pyT=.75;const P=host||soul,d=Math.hypot(P.x-BOSS.x,P.y-BOSS.y);pyo(.05*clamp(1.2-d/520,.25,1))}
    BOSS.twT-=dt;if(BOSS.twT<=0){BOSS.twT=1.2+R()*1.8;BOSS.vx+=(R()-.5)*2.4;BOSS.vy-=.6+R()*.7;BOSS.tw=1;tone(170,.12,.05,'sine',110)}
    BOSS.tw=Math.max(0,(BOSS.tw||0)-dt*3)}
  /* 攻撃の当たり判定 */
  if(state==='play'&&host&&SP.length&&['circle','tele','lunge','charge','stun'].includes(BOSS.mode)){
    const a=host.ang||0,k=host.kind;let atk=0,reach=14,rad=15;
    if(k==='lancet'&&host.dashT>.05){atk=1;reach=20}
    else if(k==='squid'&&host.grabT>.1&&host.grabT<.5){atk=1;reach=0;rad=34}
    else if(host.bashT>.05||(host.grabT>.1&&host.grabT<.5)){atk=2;reach=16}/* シーラカンスやカニ：置いてあるだけ。ダメージは通らない */
    if(atk&&!(BOSS.clT>0)){const hx=host.x+Math.cos(a)*reach,hy=host.y+Math.sin(a)*reach;let hit=Math.hypot(hx-BOSS.x,hy-BOSS.y)<rad+8;
      if(!hit)for(let i=0;i<SP.length;i+=3){if(Math.hypot(hx-SP[i][0],hy-SP[i][1])<rad){hit=true;break}}
      if(hit){if(atk===1&&BOSS.stun>0&&BOSS.mode==='stun'){BOSS.clT=.6;bossHit()}else bossClank(host)}}}
  /* 広間に必要な体（アンコウ・イカ・ミズウオ）を、ときどき確認して補う */
  BOSS.enT=(BOSS.enT||0)+dt;if(BOSS.enT>3){BOSS.enT=0;if(state==='play')hallEnsure()}
  /* 撃破ムービー中は、乗り移れる体を広間に残さない */
  if(DEF.on||BOSS.mode==='down')for(let i=frails.length-1;i>=0;i--)if(inHall(frails[i].x,frails[i].y))frails.splice(i,1)}}
/* ---- 気絶中のボス：黄色の警戒色の点滅と、頭の上のピヨピヨ星 ---- */
{const _bd=bossDraw;bossDraw=function(){_bd();
  if(!BOSS.on||!(BOSS.stun>0)||BOSS.mode!=='stun')return;
  const bl=.5+.5*Math.sin(t*12);
  /* 黄色の点滅は、もとの発光器官そのものを黄色にして行う（83_batch.js） */
  for(let i=0;i<3;i++){const a=t*4+i*2.09;eP(BOSS.x+Math.cos(a)*16,BOSS.y-14+Math.sin(a)*5,[255,240,120],.9)}}}
/* ---- ボスの間では、宿主は死なずに追い出されるだけ（撃破ムービーに入ったら通常どおり） ---- */
{const _hd=hostDown;hostDown=function(kill){if(host&&inHall(host.x,host.y)&&!BOSS.done&&!DEF.on&&BOSS.mode!=='down'&&BOSS.phase<=3)kill=false;return _hd.call(this,kill)}}
bossEnsure=function(){if(BOSS.on&&state==='play'&&!DEF.on)hallEnsure()};
/* ---- 配置 ---- */
/* ボス戦前の扉の前：チョウチンアンコウ（最初に使ってもらう） */
try{frailAt('angler',370,4082);frails[frails.length-1].key=true}catch(e){}
/* ボスの広間：赤い（乗り移れる）ユノハナガニとシーラカンス。置いてあるだけで、攻撃は通らない */
try{frailAt('yeti',255,3946);frailAt('coel',130+60,3940,0)}catch(e){}
/* ---- 見張り：数値がおかしく（数字でなく）なったら、その場で直して続けさせる。何が原因だったかを画面の左下に出す ---- */
const NG={el:null,til:0};
function nanGuard(){const bad=[],fx=(v,d,n)=>{if(typeof v==='number'&&!isFinite(v)){bad.push(n);return d}return v};
  shake=fx(shake,0,'shake');vshake=fx(vshake,0,'vshake');flash=fx(flash,0,'flash');ZM=fx(ZM,1,'ZM');ZMT=fx(ZMT,1,'ZMT');SLOW=fx(SLOW,1,'SLOW');dark=fx(dark,0,'dark');
  camX=fx(camX,clamp(soul.x-W/2,0,WW-W),'camX');camY=fx(camY,soul.y-H*.42,'camY');
  for(const k of['x','y','vx','vy'])soul[k]=fx(soul[k],k==='x'?370:k==='y'?3860:0,'soul.'+k);
  if(host)for(const k of['x','y','vx','vy','ang'])host[k]=fx(host[k],k==='x'?soul.x:k==='y'?soul.y:0,'host.'+k);
  for(const k of['x','y','vx','vy','ang','mt','op','glow','stun','clT','fade'])if(typeof BOSS[k]==='number'&&!isFinite(BOSS[k])){BOSS[k]=k==='x'?HC[0]:k==='y'?HC[1]:k==='fade'?1:0;bad.push('BOSS.'+k)}
  if(bad.length){try{if(!NG.el){NG.el=document.createElement('div');NG.el.style.cssText='position:fixed;left:6px;bottom:6px;z-index:80;color:#ffe9a0;font:11px monospace;background:rgba(0,0,0,.6);padding:3px 6px;border-radius:6px;pointer-events:none';document.body.appendChild(NG.el)}
    NG.el.textContent='自動回復: '+bad.join(',');NG.el.style.display='block';NG.til=t+8;(window.__nanLog=window.__nanLog||[]).push(bad.join(','))}catch(e){}}
  else if(NG.el&&t>NG.til)NG.el.style.display='none'}
{const _ug=update;update=function(dt){_ug(dt);nanGuard()}}
