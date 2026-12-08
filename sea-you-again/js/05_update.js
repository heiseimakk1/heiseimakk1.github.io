/* ---------- 更新 ---------- */
function introUpdate(dt){const p=it;it+=dt;const at=s=>p<s&&it>=s;
  if(it>10.2&&soul.form<1){soul.form=Math.min(1,soul.form+dt/3);if(R()<.7)trail.push({x:CORPSE.x+(R()-.5)*30,y:CORPSE.y+(R()-.5)*12,l:1,tx:1})}
  if(at(10.3))tone(220,4,.05,'sine',440);
  if(at(10.2)){flash=.4;flc=[180,230,255];tone(440,1,.05,'sine',220);if(typeof sfxOne==='function')sfxOne('pop',.55,{rate:.72,cd:.3});for(let k=0;k<24;k++){const a=R()*6.283;burst.push({x:CORPSE.x,y:CORPSE.y+4,vx:Math.cos(a)*1.2,vy:Math.sin(a)*1.2,l:.8,c:[180,230,255]})}}
  if(it>=13.5){state='play';setTimeout(saveNow,50);soul.on=true;soul.form=1;$('skip').style.display='none';$('hud').style.opacity=1;gest();playT=0}}
function corpseUpdate(){if(state==='ending'&&EN.carry)return;const k=state==='intro'?Math.min(1,it/10):state==='title'?0:1,e=1-Math.pow(1-k,3);
  CORPSE.x=150+Math.sin(t*.045)*16;const sy=surf(CORPSE.x)+2.5;
  CORPSE.y=230+(sy-230)*e+(k<1?Math.sin(t*1.1)*1.2:0);
  const sl=Math.atan2(surf(CORPSE.x+8)-surf(CORPSE.x-8),16);
  CORPSE.ang=-.85*(1-e)+e*sl*.9+Math.sin(t*.7)*.04*(1-e*.5);
  if(k<1&&R()<.25){const m=diverPt(12,2);bubbles.push({x:m[0],y:m[1],r:.4+R()*.6,vy:-.35-R()*.2,ph:R()*6})}}
function bump(sp,x,y){if(sp<.22||bumpCd>0)return;bumpCd=.2;const v=Math.min(1,sp/1.5);
  tone(host?110:170,.26,.05+.14*v,'sine',host?45:60);tone(host?260:420,.1,.02+.05*v,'triangle',140);shake=Math.max(shake,1+v*(host?4:2));
  for(let k=0;k<3+v*8;k++)dust.push({x:x+(R()-.5)*3,y:y+(R()-.5)*3,vx:(R()-.5)*.6,vy:(R()-.5)*.6,l:1+R()})}
function useAbility(){if(!host||abilCd>0||state!=='play')return;const d=hdef(host);if(!d.ab)return;abilCd=d.cd;const a=$('abil');a.classList.add('hit');setTimeout(()=>a.classList.remove('hit'),150);
  if(d.ab==='light'){abil=1;flash=.25;flc=[200,240,255];if(SFX.buf.shim)sfxOne('shim',.38,{cd:.3});else{tone(300,1.8,.08,'sine',1200);tone(1500,1.2,.03,'sine',3000)}
    for(const p of plank)if(Math.hypot(p.x-host.x,p.y-host.y)<170)p.f=1;for(const f of ferns)if(Math.hypot(f.x-host.x,f.y-host.y)<170)f.g=1;
    for(const s of schools)for(const f of s.f){const dx=f.x-host.x,dy=f.y-host.y,dd=Math.hypot(dx,dy);if(dd<120&&dd>0){f.vx+=dx/dd*1.5;f.vy+=dy/dd*1.5}}
    onLight(host.x,host.y)}
  else if(d.ab==='dash')doDash();else if(d.ab==='bash')doBash();else if(d.ab==='shock')doShock();else if(d.ab==='grab')doGrab()}
const REDC=[255,64,52];
function newHost(x,y,dir,tilt,col,wake,kind='angler',ang){return{x,y,vx:0,vy:0,dir,mouth:.8,tilt,ph:R()*6,col,glow:1,wake,kind,hp:HPMAX[kind],max:HPMAX[kind],rg:0,ang:ang===undefined?(dir<0?Math.PI:0):ang}}
let possCd=0;
function possess(c,fromCut){possCd=2;pushT=0;pushTgt=null;{const f=freeFor(c.kind||'angler',c.x,c.y);c.x=f[0];c.y=f[1]}host=newHost(c.x,c.y,c.dir||1,c.tilt||0,[210,52,40],0,c.kind||'angler',c.ang);if(c.onPossess)c.onPossess();if(c===weak)weak.on=false;else frails.splice(frails.indexOf(c),1);
  soul.timed=false;ejectT=0;soul.form=1;state='cut2';cutT=fromCut?0:.9;flash=fromCut?1.3:.9;flc=[255,255,255];shake=fromCut?12:7;
  for(let k=0;k<(fromCut?70:40);k++){const a=R()*6.283,v=.4+R()*2.4;burst.push({x:host.x,y:host.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1+R()*.6})}
  tone(55,3,.3,'sine',30);try{sfxBlop(.4)}catch(e){}}
function makeFrail(h){if(h.held)releaseHeld(h);frails.push({x:h.x,y:h.y,vx:h.vx*.3,vy:0,dir:h.dir||1,tilt:h.tilt||0,tt:.2*(h.dir||1),ph:h.ph,mouth:.35,col:[210,52,40],glow:.5,ok:true,kind:h.kind,ang:h.ang})}
function makeDown(h){if(h.held)releaseHeld(h);downs.push({kind:h.kind,ang:h.ang,x:h.x,y:h.y,vx:h.vx*.3,vy:0,dir:h.dir||1,tilt:h.tilt||0,tt:Math.PI*.9,ph:h.ph,mouth:.6,col:[0,0,0],glow:0,life:9})}
function hostDown(kill){if(kill)makeDown(host);else makeFrail(host);possCd=2;soul.x=host.x;soul.y=host.y-4;soul.vx=host.vx*.5;soul.vy=-1.2;host=null;soul.timed=true;ejectT=0;soul.form=1;abil=0;
  $('abil').classList.remove('on');flash=.45;flc=[200,225,255];shake=10;tone(80,1.6,.3,'sawtooth',30);tone(600,1,.06,'sine',150)}
function leaveBody(){if(!host||state!=='play')return;makeFrail(host);soul.x=host.x;soul.y=host.y-3;soul.vx=host.vx;soul.vy=host.vy-.5;host=null;soul.timed=true;ejectT=0;soul.form=1;abil=0;possCd=2;
  $('abil').classList.remove('on');flash=.4;flc=[180,230,255];tone(440,1,.05,'sine',220);for(let k=0;k<24;k++){const a=R()*6.283;burst.push({x:soul.x,y:soul.y,vx:Math.cos(a)*1.2,vy:Math.sin(a)*1.2,l:.8,c:[180,230,255]})}}
function saveNow(){const P=host||soul;sv={kind:host?host.kind:'angler',x:P.x,y:P.y,host:!!host,dir:host?host.dir:1,gim:saveGim(),frails:frails.map(c=>({...c})),weak:weak.on}}
function gameOver(){state='dead';deadT=0;const f=$('fade');f.style.transition='opacity 1.4s';f.style.opacity=1;tone(45,3,.25,'sine',25)}
function respawn(){const f=$('fade');frails=sv.frails.map(c=>({...c}));weak.on=sv.weak;
  loadGim(sv.gim);if(sv.host){host=newHost(sv.x,sv.y,sv.dir,0,SOULC.slice(),1,sv.kind);host.mouth=.15;$('abil').classList.add('on')}else host=null;
  soul.x=sv.x;soul.y=sv.y;soul.vx=soul.vy=0;soul.timed=false;soul.form=1;ejectT=0;burst.length=0;trail.length=0;
  camY=sv.y-H*.42;camX=clamp(sv.x-W/2,0,WW-W);state='play';f.style.transition='opacity 2s';f.style.opacity=0}
/* 魂の色：入り込むときと、追い出されてからの時間で変わる */
function soulLook(){
  if(state==='cut'){const k=clamp((cutT-.5)/2.2,0,1),sp=cutT<4.8?1.6:3+(cutT-4.8)*1.6,bl=k>.3?(Math.sin(cutT*sp*6.283)>0?1:.35):1;return{c:mix([150,220,255],REDC,k),a:bl,r:1}}
  if(soul.timed){const T=ejectT;if(T<15)return{c:[150,220,255],a:1,r:1};
    const k=clamp((T-15)/2,0,1),wk=clamp((T-17)/8,0,1),c=mix([150,220,255],REDC,k);let a=1-wk*.5;
    if(T>25){const sp=T<30?1.3:5+(T-30)*2;a*=Math.sin(T*sp*6.283)>0?1:.15}
    return{c,a,r:1-wk*.45}}
  return{c:[150,220,255],a:1,r:1}}
function cutUpdate(dt){cutT+=dt;
  if(state==='cut'){const dx=weak.x-soul.x,dy=weak.y-soul.y,d=Math.hypot(dx,dy)||1;
    hbT-=dt;if(hbT<=0){hbT=cutT<4.8?1.15:Math.max(.32,1-(cutT-4.8)*.12);tone(62,.35,.22,'sine',38)}
    if(cutT<4.8){// 何かを感じて、あたりを探す
      const WPT=[[0,0,0],[1.1,-16,-3],[1.7,-16,-3],[2.6,18,1],[3.2,18,1],[4.0,-2,9],[4.8,-2,10]];let k=1;while(k<WPT.length-1&&cutT>WPT[k][0])k++;
      const a=WPT[k-1],b=WPT[k],e=clamp((cutT-a[0])/(b[0]-a[0]),0,1),q=e*e*(3-2*e),tx=cutS.x+a[1]+(b[1]-a[1])*q,ty=cutS.y+a[2]+(b[2]-a[2])*q;
      soul.vx+=(tx-soul.x)*.02;soul.vy+=(ty-soul.y)*.02;soul.vx*=.86;soul.vy*=.86;
}
    else{// 見つけた → 強く引き寄せられる
      if(cutT-dt<4.8){shake=4;tone(98,3,.12,'sine',196)}
      threadSpawn(weak,d,.6*clamp((cutT-4.8)/4,.06,1));
      if(cutT<6.2){soul.vx*=.9;soul.vy*=.9}else{const k=cutT-6.2;soul.vx+=dx/d*.05*(1+k*2.2);soul.vy+=dy/d*.05*(1+k*2.2);soul.vx*=.93;soul.vy*=.93;shake=Math.max(shake,k*1.5)}}
    weak.glow=.5+clamp((cutT-4.8)/3,0,1)*.8;
    if(d<5||cutT>11)possess(weak,true)}
  else if(state==='cut2'){host.wake=Math.min(1,cutT/1.4);host.col=mix([210,52,40],SOULC,host.wake);host.mouth=.8*(1-host.wake)+.15;host.tilt*=.96;
    if(cutT>1.8){state='play';saveNow();$('abil').classList.add('on');if(!cutDone2){cutDone2=true;setTimeout(()=>{const a=$('abil');a.style.animation='blink .6s 4';setTimeout(()=>a.style.animation='',2500)},400)}}}
  else if(state==='dead'){deadT+=dt;if(deadT>2.2&&sv)respawn()}}
const FR={angler:8,lancet:6,ejelly:8,squid:8,minnow:3,coel:9,whale:40};let pushTgt=null;
let cutDone2=false,cutS={x:0,y:0};
/* 乗り移り先までの距離：リュウグウノツカイのように長い体は、頭だけでなく体のいちばん近い所で測る（押しつけやすくする） */
function frPt(c,P){if(c.kind==='oar'&&c.ch){let bx=c.x,by=c.y,bd=Math.hypot(c.x-P.x,c.y-P.y);for(let i=2;i<c.ch.length;i+=2){const q=c.ch[i],d=Math.hypot(q.x-P.x,q.y-P.y);if(d<bd){bd=d;bx=q.x;by=q.y}}return[bx,by,bd]}return[c.x,c.y,Math.hypot(c.x-P.x,c.y-P.y)]}
function playerUpdate(dt){
  let ix=joy.x+((keys.ArrowRight||keys.d)?1:0)-((keys.ArrowLeft||keys.a)?1:0),iy=joy.y+((keys.ArrowDown||keys.s)?1:0)-((keys.ArrowUp||keys.w)?1:0);
  const l=Math.hypot(ix,iy);if(l>1){ix/=l;iy/=l}INP[0]=ix;INP[1]=iy;INP[2]=Math.hypot(ix,iy);
  try{if(!(host&&host.kind==='scrab'))sfxSwim(ix,iy)}catch(e){}
  if(!soul.on||state!=='play'){ix=iy=0}if(host&&host.kind==='scrab')iy=0;/* タカアシガニは泳げない（横歩きだけ） */
  const P=host||soul,HDf=host?hdef(host):null,ac=host?HDf.ac*(host.held?.8:1)*(host.kind==='yeti'?(hostHit(host,host.x,host.y+1.5)?1.9:1.25):1):.075,dm=host?(host.dashT>0?.985:HDf.dm):.95;
  P.vx+=ix*ac;P.vy+=iy*ac+(host?0:Math.sin(t*2)*.003);P.vx*=dm;P.vy*=dm;
  {const cf=currentAt(P.x,P.y);if(host)host.inCur=!!cf;if(cf){const k=host?(host.dashT>0?.15:1)*.8:1.4;P.vx+=cf[0]*.06*k;P.vy+=cf[1]*.06*k}}
  if(host&&hostHit(host,host.x,host.y)){const f=freeFor(host.kind,host.x,host.y);host.x=f[0];host.y=f[1]}
  const hit=host?(x,y)=>hostHit(host,x,y):(x,y)=>solid(x,y)||(soulWall(x,y));
  let nx=P.x+P.vx;if(hit(nx,P.y)){bump(Math.abs(P.vx),P.x+Math.sign(P.vx)*(host?hdef(host).bx+1:1.5),P.y);P.vx*=-.4}else P.x=nx;
  let ny=P.y+P.vy;if(hit(P.x,ny)){bump(Math.abs(P.vy),P.x,P.y+Math.sign(P.vy)*(host?hdef(host).by+1:1.5));P.vy*=-.4}else P.y=ny;
  const top=surf(P.x)+(host?10:4);if(P.y<top){P.y=top;if(P.vy<0)P.vy*=-.3}
  if(host&&state==='play'){host.rg+=dt;if(host.hp<host.max&&host.rg>12){host.hp++;host.rg=0;tone(880,1.2,.03);tone(1320,1,.015)}
    const r=host.hp/host.max,tc=r<=.34?mix(SOULC,[255,80,70],.5):r<1?mix(SOULC,[255,150,140],.18):SOULC;host.col=mix(host.col,tc,.05)}
  if(host){if(state==='play')hostAnim(host,dt);soul.x=host.x;soul.y=host.y;
    if(R()<.01)bubbles.push({x:host.x-2*host.dir,y:host.y-3,r:.4,vy:-.3,ph:R()*6})}
  else if(R()<.6&&!(state==='intro'&&soul.form<=0))trail.push({x:soul.x+(R()-.5)*2,y:soul.y+(R()-.5)*2,l:1});
  if(soul.on&&!host){const dx=soul.x-CORPSE.x,dy=soul.y-CORPSE.y,d=Math.hypot(dx,dy);
    if(d<15){soul.vx=dx/d*2.4;soul.vy=Math.abs(dy/d*2.4)+.4;flash=.9;flc=[255,255,255];shake=7;tone(520,.5,.12,'triangle',120);tone(90,.8,.15,'sine',40);if(!bounced){bounced=true;setTimeout(gest,1500)}}
    if(state==='play'&&!cutDone&&soul.y>760){cutDone=true;state='cut';cutT=0;hbT=.6;cutS={x:soul.x,y:soul.y};joy.on=false;joy.x=joy.y=0;jel.style.opacity=0;tone(110,4,.08,'sine',55)}}
  inv-=dt;
  if(soul.timed&&!host&&state==='play'){ejectT+=dt*2.4*(typeof escortBonus==='function'?15/(15+escortBonus()):1);const T=ejectT;
    if(T>15&&T-dt<=15)tone(300,1.5,.06,'sine',150);
    if(T>17){hbT-=dt;if(hbT<=0){hbT=T<25?1.1:T<30?.7:.3;tone(58,.3,.18,'sine',36)}}
    if(T>34){soul.form=Math.max(0,soul.form-dt/1.6);const lk=soulLook();for(let i=0;i<3;i++)burst.push({x:soul.x+(R()-.5)*6,y:soul.y+(R()-.5)*6,vx:(R()-.5)*.8,vy:-R()*.6,l:.8,c:lk.c})}
    if(T>36){soul.timed=false;gameOver()}
    if(T>17){const w=1-clamp((T-17)/17,0,.6);soul.vx*=.97+.03*w;soul.vy*=.97+.03*w}}
  // 赤く光る死体へ：魂は触れるだけ、宿主は体を押し当て続けると乗り移る
  possCd=Math.max(0,possCd-dt);
  if(state==='play'&&soul.on&&possCd<=0){let near=null,nd=1e9,npt=null;for(const c of frails){if(!c.ok)continue;const pp=frPt(c,P),d=pp[2];if(d<nd){nd=d;near=c;npt=pp}}
    for(const c of frails)if(c.ok)c.glow=.5;
    if(near){if(!host&&nd<(near.kind==='whale'?46:10))possess(near,false);
      else if(host){const rr=hdef(host).bx*.7+(FR[near.kind||'angler']||8);
        if(nd<rr&&nd>0){const nx=(P.x-npt[0])/nd,ny=(P.y-npt[1])/nd,px=npt[0]+nx*rr,py=npt[1]+ny*rr;if(!hostHit(host,px,py)){P.x=px;P.y=py}const vn=P.vx*nx+P.vy*ny;if(vn<0){P.vx-=vn*nx;P.vy-=vn*ny}}
        const ix2=joy.x+((keys.ArrowRight||keys.d)?1:0)-((keys.ArrowLeft||keys.a)?1:0),iy2=joy.y+((keys.ArrowDown||keys.s)?1:0)-((keys.ArrowUp||keys.w)?1:0),dx=npt[0]-P.x,dy=npt[1]-P.y,dd=Math.hypot(dx,dy)||1;
        if(nd<rr+7&&(ix2*dx+iy2*dy)/dd>.15){pushT+=dt;pushTgt=near;near.glow=.5+pushT*2.5;if(pushT>.45){const old=host;makeFrail(old);possess(near,false);pushT=0;pushTgt=null}}else{pushT=Math.max(0,pushT-dt*2);if(pushT<=0)pushTgt=null}}
      else pushT=0}}
  if(state==='play'&&!soul.timed&&host){const band=Math.floor(P.y/280);if(band>maxSave){maxSave=band;saveNow()}}
  if(host&&!levi&&P.y>1640){levi={t0:t};sfxMonster('levi')}}
let thrD=null;
function threadSpawn(tg,d,rate){if(R()<rate)pull.push({x:soul.x+(R()-.5)*2,y:soul.y+(R()-.5)*2,tg,d0:d,l:Math.min(4,d/66+.5),ph:R()*6,pr:0})}
function update(dt){t+=dt;zoomUpdate();vshake=Math.max(0,vshake-dt*1.6);
  if(rp&&!rp.done&&host&&performance.now()-rp.t>700){rp.done=true;leaveBody()}
  if(state==='intro')introUpdate(dt);
  if(state==='play')playT+=dt;
  if(state==='cut'||state==='cut2'||state==='dead')cutUpdate(dt);
  if(state==='descend')descendUpdate(dt);
  if(state!=='title'&&state!=='title2'){doorCamUpdate(dt);realmUpdate(dt);beastUpdate(dt);extraUpdate(dt);bossUpdate(dt);escapeUpdate(dt);endingUpdate(dt)}
  if(state!=='title'&&state!=='descend'&&state!=='ending'){playerUpdate(dt);startWall();if(state==='intro'&&soul.form>0){soul.x=CORPSE.x+Math.sin(t*.8)*2;soul.y=CORPSE.y+12+soul.form*6}}
  bgmT+=dt;if(bgmT>.25){try{if(!bgmOff&&state!=='intro'&&state!=='title')bgmUpdate(bgmT)}catch(e){bgmOff=true;showErr('BGM '+e)}try{sfxUpdate(bgmT)}catch(e){showErr('SFX '+e)}bgmT=0}
  corpseUpdate();fishCd-=dt;
  flash*=.9;shake*=.88;bumpCd-=dt;abilCd-=dt;abil=Math.max(0,abil-dt/1.9);$('abil').classList.toggle('rdy',abilCd<=0);
  for(const c of frails){if(c.isWhale)continue;if(c.hx===undefined){c.hx=c.x;c.hy=c.y}const hd=HD[c.kind]||HD.angler,hb=(X,Y)=>solid(X+hd.bx,Y)||solid(X-hd.bx,Y)||solid(X,Y-hd.by)||solid(X,Y+hd.by);
    /* 死んではいない：その場でゆっくり漂い、ときどき身をよじる（元いた場所から離れすぎない） */
    c.vx+=Math.sin(t*.41+c.ph*1.7)*.0042+(c.hx-c.x)*.0007;c.vy+=Math.sin(t*.93+c.ph)*.0042+(c.hy-c.y)*.0007;c.vx*=.955;c.vy*=.955;
    const fx=c.x+c.vx,fy=c.y+c.vy;if(!hb(fx,c.y))c.x=fx;else c.vx*=-.5;if(!hb(c.x,fy))c.y=fy;else c.vy*=-.5;
    if(Math.abs(c.vx)>.07&&(Math.abs(c.vx)>Math.abs(c.vy)*.7||Math.abs(c.vx)>.3))c.dir=c.vx>0?1:-1;c.tt=.2*(c.dir||1)+c.vy*1.6;c.tilt+=(c.tt-c.tilt)*.03;c.mouth=.32+.14*Math.sin(t*.9+c.ph)}
  for(let i=downs.length-1;i>=0;i--){const c=downs[i];c.tilt+=(c.tt-c.tilt)*.02;c.vx*=.98;c.vy=Math.min(.25,c.vy+.004);if(solid(c.x,c.y+7)||solid(c.x+9,c.y+6)||solid(c.x-9,c.y+6))c.vy=0;else c.y+=c.vy;c.x+=c.vx;c.life-=dt;if(c.life<=0)downs.splice(i,1)}
  // 魂のとき：近くの衰弱体へ引き寄せられる粒子（画面の外でも方向が分かる）
  if(state==='play'&&soul.on&&!host){let tg=null,td=110;for(const c of frails){const d=Math.hypot(c.x-soul.x,c.y-soul.y);if(d<td){td=d;tg=c}}
    if(weak.on&&cutDone){const d=Math.hypot(weak.x-soul.x,weak.y-soul.y);if(d<td){td=d;tg=weak}}
    thrD=tg?td:null;if(tg)threadSpawn(tg,td,.35+.3*(1-td/330));}else thrD=null;
  for(let i=pull.length-1;i>=0;i--){const p=pull[i],dx=p.tg.x-p.x,dy=p.tg.y-p.y,d=Math.hypot(dx,dy)||1;p.x+=dx/d*1.1+Math.sin(t*2+p.ph)*.05;p.y+=dy/d*1.1+Math.cos(t*2+p.ph)*.05;p.pr=1-d/p.d0;p.l-=dt*.25;if(d<4||p.l<=0||host)pull.splice(i,1)}
  if(pull.length>260)pull.splice(0,pull.length-260);
  for(let i=dust.length-1;i>=0;i--){const d=dust[i];d.x+=d.vx;d.y+=d.vy;d.vx*=.96;d.vy=d.vy*.96+.004;d.l-=dt*.6;if(d.l<=0)dust.splice(i,1)}
  for(let i=burst.length-1;i>=0;i--){const b=burst[i];b.x+=b.vx;b.y+=b.vy;b.vx*=.95;b.vy*=.95;b.l-=dt*.8;if(b.l<=0)burst.splice(i,1)}
  {const P=host||soul;for(const f of ferns){const d=Math.hypot(f.x-P.x,f.y-f.L*.5-P.y);if(soul.on&&d<(host?44:34))f.g=Math.min(1,f.g+dt*2);else f.g=Math.max(0,f.g-dt*.16);
    if(f.g>.3&&!f.lit){f.lit=true;if(!host){tone(f.note,1.8,.028);tone(f.note*2,1.2,.01)}}if(f.g<.03)f.lit=false}}
  // カメラ
  let tx,ty;if(state==='title'){tx=TT.x+(TT.sx||0)-W/2;ty=TT.y+(TT.sy||0)-H*.5}else if(state==='ending'){tx=EN.cx-W/2;ty=EN.cy-H*.5}else if(state==='doorcam'){const k=DC.t<.4?0:1;tx=(DC.t<3.4?DC.x:(host||soul).x)-W/2;ty=(DC.t<3.4?DC.y:(host||soul).y)-H*.5}else if(state==='bossEnd'){tx=DEF.cx-W/2;ty=DEF.cy-H*.5}else if(state==='cut'){const k=clamp((cutT-4.8)/1.6,0,1),k2=k*k*(3-2*k);if(k<=0){tx=soul.x-W/2;ty=soul.y-H*.56}else{tx=soul.x+(weak.x-soul.x)*.65*k2-W/2;ty=soul.y+(weak.y-soul.y)*.65*k2-H*(.56-.08*k2)}}else if(false){const k=0;tx=soul.x+(weak.x-soul.x)*.65*k-W/2;ty=soul.y+(weak.y-soul.y)*.65*k-H*.48}else{tx=soul.x-W/2;ty=soul.y-H*.42}
  tx=clamp(tx,0,WW-W);ty=clamp(ty,-26,WH-H);{const kk=state==='title'?1:state==='doorcam'?.045:state==='bossEnd'?.09:.06;camX+=(tx-camX)*kk;camY+=(ty-camY)*kk}
  // クラゲ
  for(const j of jellies){j.ph+=dt*j.sp*2.1;const c=Math.pow(Math.max(0,Math.sin(j.ph)),2);j.c=c;j.g=.65+.35*Math.sin(j.ph*.37+1);
    j.vy+=-c*.02*Math.sqrt(j.s/6)+.0045;j.vy*=.97;j.vx+=(j.hx+Math.sin(t*.09+j.ph*.02)*30-j.x)*.00005+Math.sin(t*.3+j.hy)*.002;j.vx*=.98;
    if(j.y<j.hy-50)j.vy+=.01;if(j.y>j.hy+50)j.vy-=.012;
    if(solid(j.x,j.y)||solid(j.x-j.s,j.y)||solid(j.x+j.s,j.y))j.vx+=(150-j.x)*.0006;
    const dx=j.x-soul.x,dy=j.y-soul.y,d=Math.hypot(dx,dy);if(soul.on&&d<j.s+10&&d>0){j.vx+=dx/d*.03;j.vy+=dy/d*.03}
    j.x+=j.vx;j.y+=j.vy;
    const rx=j.s*(1-.18*c);
    j.tent.forEach((tn,k)=>{const f=j.nt>1?k/(j.nt-1)-.5:0;tn[0].x=j.x+f*2*rx*.85;tn[0].y=j.y+.5;
      for(let i=1;i<tn.length;i++){const a=tn[i-1],b=tn[i];b.y+=.12;b.x+=Math.sin(t*1.3+i*.4+k+j.ph*.1)*.06;let ex=b.x-a.x,ey=b.y-a.y,el=Math.hypot(ex,ey)||1;const sg=j.s>12?1.6:1.4;b.x=a.x+ex/el*sg;b.y=a.y+ey/el*sg}})}
  for(const c of combs){c.x=c.hx+Math.sin(t*.13+c.ph)*24;c.y=c.hy+Math.sin(t*.21+c.ph)*16}
  // 魚
  for(const s of schools){s.cx=s.hx+Math.sin(t*.13+s.ph)*42;s.cy=s.hy+Math.sin(t*.19+s.ph)*26;
    for(const f of s.f){f.o+=.006;const tx=s.cx+Math.cos(f.o)*f.r,ty=s.cy+Math.sin(f.o*1.3)*f.r*.45;f.vx+=(tx-f.x)*.0025;f.vy+=(ty-f.y)*.0025;
      const dx=f.x-soul.x,dy=f.y-soul.y,d=Math.hypot(dx,dy);if(soul.on&&d<26&&d>0){f.vx+=dx/d*.12;f.vy+=dy/d*.12;
        if(d<5&&s.kind==='l'&&fishCd<=0){fishCd=4;f.fl=1;flash=.3;flc=[120,210,255];if(!host)chime()}}
      if(f.fl)f.fl*=.97;const sp=Math.hypot(f.vx,f.vy),mx=s.kind==='s'||s.kind==='s2'?1.1:.8;if(sp>mx){f.vx*=mx/sp;f.vy*=mx/sp}f.vx*=.985;f.vy*=.985;
      if(solid(f.x+f.vx*4,f.y)){f.vx*=-1}f.x+=f.vx;f.y+=f.vy}}
  for(const s of siphs){const h=s.n[0];h.x=s.hx+Math.sin(t*.07+s.ph)*70;h.y=s.hy+Math.sin(t*.11+s.ph)*40+Math.sin(t*.5+s.ph)*3;
    for(let i=1;i<s.n.length;i++){const a=s.n[i-1],b=s.n[i];b.y+=Math.sin(t*.8+i*.25)*.05;let ex=b.x-a.x,ey=b.y-a.y,el=Math.hypot(ex,ey)||1;b.x=a.x+ex/el*2.2;b.y=a.y+ey/el*2.2}}
  for(const a of anglers){const tx=a.hx+Math.sin(t*.05+a.ph)*50,ty=a.hy+Math.sin(t*.08+a.ph)*28;a.vx+=(tx-a.x)*.0004;a.vy+=(ty-a.y)*.0004;a.vx*=.97;a.vy*=.97;
    if(Math.abs(a.vx)>.03&&(Math.abs(a.vx)>Math.abs(a.vy)*.7||Math.abs(a.vx)>.3))a.dir=a.vx>0?1:-1;a.cd-=dt;a.mouth*=.97;a.tilt+=(clamp(a.vy*.45,-.4,.4)*a.dir-a.tilt)*.06;
    const mx=a.x+a.dir*8,my=a.y+1,dx=soul.x-mx,dy=soul.y-my,d=Math.hypot(dx,dy);
    if(soul.on&&d<30&&a.cd<=0){a.cd=5;a.mouth=1;a.vx+=dx/d*1.1;a.vy+=dy/d*1.1;a.dir=dx>0?1:-1;tone(70,.9,.2,'sawtooth',35)}
    if(soul.on&&state==='play'&&Math.hypot(soul.x-a.x,soul.y-a.y)<(host?20:11)&&a.mouth>.3){const q=Math.hypot(soul.x-a.x,soul.y-a.y)||1,P=host||soul;P.vx=(soul.x-a.x)/q*2.6;P.vy=(soul.y-a.y)/q*2.6;if(host&&inv<=0){inv=1.4;host.hp--;host.rg=0;tone(140,.4,.2,'square',60);if(host.hp<=0){hostDown()}}flash=.5;flc=[255,255,255];shake=6}
    if(solid(a.x+a.vx*6,a.y+a.vy*6)){a.vx*=-.5;a.vy*=-.5}a.x+=a.vx;a.y+=a.vy}
  // 粒子
  const vx0=camX-20,vy0=camY-20,vw=W+40,vh=H+40;
  for(const p of snow){p.y+=.04+p.z*.06;p.x+=Math.sin(t*.5+p.y*.05)*.03;if(p.y<vy0)p.y+=vh;if(p.y>vy0+vh)p.y-=vh;if(p.x<vx0)p.x+=vw;if(p.x>vx0+vw)p.x-=vw}
  for(const p of plank){p.f*=.965;if(p.y<vy0)p.y+=vh;if(p.y>vy0+vh)p.y-=vh;if(p.x<vx0)p.x+=vw;if(p.x>vx0+vw)p.x-=vw;
    if(soul.on&&p.y>500&&Math.abs(p.x-soul.x)<16&&Math.abs(p.y-soul.y)<16&&p.f<.2){p.f=1;if(sparkT<=0&&AC){if(!host)tone(1600+R()*1600,.6,.012);sparkT=.12}}}
  sparkT-=dt;
  for(const p of trail){p.l-=dt*(p.tx?.55:1.3);if(p.tx){p.x+=(soul.x-p.x)*.05;p.y+=(soul.y-p.y)*.05}else p.y-=.08}
  while(trail.length&&trail[0].l<=0)trail.shift();if(trail.length>200)trail.splice(0,trail.length-200);
  for(const v of vents){if(Math.abs(v.y-camY)>900)continue;v.next-=dt;if(v.next<=0){v.burst=2+(R()*v.n|0);v.next=1.5+R()*v.gap}
    if(v.burst>0&&R()<.22){v.burst--;bubbles.push({x:v.x+(R()-.5)*2,y:v.y-2,r:.35+R()*.5,vy:-.22-R()*.12,ph:R()*6})}}
  for(let i=bubbles.length-1;i>=0;i--){const b=bubbles[i];b.vy=Math.max(-.62,b.vy-.0009);b.r=Math.min(2.7,b.r+.0011);b.x+=Math.sin(t*3.2+b.ph+b.y*.05)*.1*b.r;
    if(solid(b.x,b.y-1.5)){b.x+=b.ph>3?.5:-.5;b.vy*=.5}b.y+=b.vy;
    if(b.y<=surf(b.x)+.5){if(b.r>1.1&&rips.length<10)rips.push({x:b.x,t,s:.35*b.r});if(!host&&Math.abs(b.y-soul.y)<140&&AC&&R()<.3)tone(900+R()*900,.08,.01,'sine',2400);bubbles.splice(i,1)}}
  if(bubbles.length>420)bubbles.splice(0,bubbles.length-420);
  for(let i=rips.length-1;i>=0;i--)if(t-rips[i].t>3)rips.splice(i,1);
  for(const s of spores){s.y-=s.v;s.x+=Math.sin(t+s.y*.1)*.05;s.l-=dt*.12;if(s.l<=0){s.x=TX+(R()-.5)*90;s.y=TY-30-R()*80;s.v=.05+R()*.12;s.l=1}}
  // 音
  if(AC&&lp){const k=clamp(soul.y/2500,0,1);lp.frequency.setTargetAtTime(760-560*k,AC.currentTime,.5);droneG.gain.setTargetAtTime(.25+.9*k,AC.currentTime,.8)}
}

