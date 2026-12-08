/* ---------- リヴァイアサン戦（神殿の大広間） ----------
   段階1：イカで岩を食わせる → 段階2：クラゲで柱から感電 → 段階3：暗闇でアンコウの光。
   攻撃が当たるたびに暴れ、今の宿主は耐えきれず倒れて魂になる（次の衰弱体へ自然に誘う）。 */
const HALL=TEMPLE.B,HC=[370,3800];
const BOSS={on:false,done:false,phase:1,x:370,y:3700,vx:0,vy:0,trail:[],mode:'hide',mt:0,op:0,glow:1,hurt:0,ang:0,lure:0,red:0,fade:1,layer:0,last:'',next:'',dx:1,cross:null,roared:false};
const TOTEM=[];/* 感電の柱は撤去 */
let rockT=0,dark=0;
function bossSave(){return BOSS.done?{done:1}:{phase:BOSS.phase}}
/* 詰み防止：フェーズごとに必要な体（1=イカ 2=電気クラゲ 3=アンコウ）が広間に必ず残るようにする */
const HALLNEED=[['squid',364,3933],['lancet',470,3935],['angler',585,3940]];
function hallEnsure(){if(BOSS.done||DEF.on||BOSS.mode==='down')return;for(const n of HALLNEED){if(host&&host.kind===n[0])continue;if(frails.some(f=>f.kind===n[0]&&inHall(f.x,f.y)))continue;try{frailAt(n[0],n[1],n[2])}catch(e){}}}
function bossLoad(v){if(v.done){BOSS.done=true;BOSS.on=false}else{BOSS.phase=v.phase||1;BOSS.lit=BOSS.phase>1;BOSS.on=false;BOSS.mode='hide';hallEnsure()}}
function inHall(x,y){return x>HALL[0]&&x<HALL[2]&&y>HALL[1]&&y<HALL[3]}
/* 体の形：頭の通った道をたどる。ただし1歩ごとに曲がれる角度を制限して、体が折れ重なって崩れないようにする */
const SP=[];
function buildSpine(){const tr=BOSS.trail,STEP=2,N=230;SP.length=0;let px=BOSS.x,py=BOSS.y,dx=-Math.cos(BOSS.ang),dy=-Math.sin(BOSS.ang),j=0,acc=0;SP.push([px,py,dx,dy]);
  for(let i=1;i<N;i++){const want=i*STEP;while(j<tr.length-2&&acc+Math.hypot(tr[j+1][0]-tr[j][0],tr[j+1][1]-tr[j][1])<want){acc+=Math.hypot(tr[j+1][0]-tr[j][0],tr[j+1][1]-tr[j][1]);j++}
    const tp=tr[Math.min(j+1,tr.length-1)]||[px+dx,py+dy];let nx=tp[0]-px,ny=tp[1]-py;const l=Math.hypot(nx,ny);if(l<.01){nx=dx;ny=dy}else{nx/=l;ny/=l}
    let a0=Math.atan2(dy,dx),a1=Math.atan2(ny,nx),da=a1-a0;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;da=clamp(da,i<40?-.035:-.07,i<40?.035:.07);const a=a0+da;dx=Math.cos(a);dy=Math.sin(a);px+=dx*STEP;py+=dy*STEP;SP.push([px,py,dx,dy])}}
function bossFill(X0,Y0,NX,NY,N0,S){let sx=0;for(let i=0;i<60;i++)sx+=SP[i][2];const sg=sx>0?-1:1;
  for(let k=0;k<N0;k++){const u=k/4-20,d=u*S;let px,py,txv,tyv;
    if(d<=0){const s=SP[0];px=s[0]+s[2]*d;py=s[1]+s[3]*d;txv=s[2];tyv=s[3]}
    else{const f=d/2,i=Math.min(SP.length-2,Math.floor(f)),r=Math.min(1,f-i),a=SP[i],b=SP[i+1];px=a[0]+(b[0]-a[0])*r;py=a[1]+(b[1]-a[1])*r;txv=a[2];tyv=a[3];if(f>SP.length-1){const e=SP[SP.length-1];px=e[0]+e[2]*(f-SP.length+1)*2;py=e[1]+e[3]*(f-SP.length+1)*2}}
    X0[k]=px;Y0[k]=py;NX[k]=tyv*sg;NY[k]=-txv*sg}}
function bossStart(){BOSS.on=true;BOSS.mode='intro';BOSS.mt=0;BOSS.x=HC[0]+120;BOSS.y=HC[1]-60;BOSS.ang=Math.PI;BOSS.trail=[];for(let i=0;i<600;i++)BOSS.trail.push([BOSS.x+i*.9,BOSS.y+Math.sin(i*.02)*10]);state='bossIntro';
  joy.on=false;joy.x=joy.y=0;jel.style.opacity=0;sfxMonster('boss');shake=8;bgmBoss(true)}
/* 攻撃が当たった：赤く波打って暴れ、宿主は倒れる */
function bossHit(){if(BOSS.mode==='rage'||BOSS.mode==='down')return;if(!(BOSS.stun>0)){bossClank();return}BOSS.stun=0;BOSS.hurt=1;BOSS.mode='rage';BOSS.mt=0;flash=.9;flc=[255,90,70];shake=16;tone(60,2,.35,'sawtooth',25);tone(800,.6,.06,'square',200);
  setTimeout(()=>{if(host&&state==='play'){hostDown(true);soul.vy=-1.5}},500);
  BOSS.phase++;if(BOSS.phase>3){bossDefeat();return}setTimeout(()=>{hallEnsure();chime();saveNow()},2600)}
function bossShock(x,y){if(!BOSS.on||BOSS.phase!==2)return;for(const tm of TOTEM){if(Math.hypot(tm[0]-x,tm[1]-y)>95)continue;arc(x,y,tm[0],tm[1],[220,250,255],.6);
  let near=null;for(let i=0;i<SP.length;i+=8){const p=SP[i];if(Math.hypot(p[0]-tm[0],p[1]-tm[1])<80){near=p;break}}
  if(near){arc(tm[0],tm[1],near[0],near[1],[240,255,255],.9);arc(tm[0],tm[1],BOSS.x,BOSS.y,[240,255,255],.9);bossHit();return}}}
function bossLight(x,y,R){if(!BOSS.on||BOSS.stun>0||!['circle','tele','lunge','charge','roar'].includes(BOSS.mode))return;R=R||170;let hit=Math.hypot(BOSS.x-x,BOSS.y-y)<R;if(!hit)for(let i=0;i<SP.length;i+=8)if(Math.hypot(SP[i][0]-x,SP[i][1]-y)<R*.8){hit=true;break}if(hit)bossStun()}
/* 倒したあと：赤く弱った巨体。自分は魂になり、ほかに入れる体はない。別の魂がやってきてリヴァイアサンに入り、天井を崩す */
const OTHER={on:false,x:0,y:0};
/* 助けてくれた魂は小魚になって、主人公のそばを泳ぐ */
const COMP={on:false,x:0,y:0,vx:0,vy:0,dir:1,ph:0};
function compUpdate(dt){if(!COMP.on)return;const P=host||soul;const tx=P.x-18*(P.dir||1),ty=P.y+10+Math.sin(t*1.3)*6;if(Math.hypot(tx-COMP.x,ty-COMP.y)>220){COMP.x=tx-30;COMP.y=ty+20}COMP.vx+=(tx-COMP.x)*.004;COMP.vy+=(ty-COMP.y)*.004;COMP.vx*=.94;COMP.vy*=.94;if(state==='ending'&&EN.sc===0){/* 下から、ゆっくり泳いで追いつく */const sp=Math.hypot(COMP.vx,COMP.vy),cap=EN.t<.8?0:EN.t<3?1.1:1.9;if(sp>cap){COMP.vx*=cap/sp;COMP.vy*=cap/sp}}COMP.x+=COMP.vx;COMP.y+=COMP.vy;if(Math.abs(COMP.vx)>.1&&(Math.abs(COMP.vx)>Math.abs(COMP.vy)*.7||Math.abs(COMP.vx)>.3))COMP.dir=COMP.vx>0?1:-1;COMP.ph+=dt*8}
function compDraw(){if(!COMP.on||!vis(COMP.x,COMP.y,20))return;drawCreature({kind:'minnow',x:COMP.x,y:COMP.y,dir:COMP.dir,ang:COMP.dir>0?0:Math.PI,ph:COMP.ph,tilt:0,mouth:0,col:[255,230,190],glow:.8,ok:true});eP(COMP.x,COMP.y-1,[255,235,200],.5);L(COMP.x,COMP.y,26,[255,225,180],.35)}
/* ---------- 倒したあとのムービー ----------
   ①倒れたリヴァイアサンがゆっくり沈む → ②今の体が死んだように魂がはじき出される（寄り）
   ③画面が引いて、リヴァイアサンが生きていて襲いかかる（スロー）→ ④上へ逃げる魂、上から別の魂が来て体に入る
   → 一瞬止まって赤く光り暴れる → ⑤天井が崩れ、巨体も瓦礫と一緒に沈む → 操作パートへ */
const DEF={on:false,t:0,s:0,ej:false,fz:0,cx:0,cy:0},RINGS=[];
function bossDefeat(){BOSS.mode='down';BOSS.mt=0;BOSS.red=0;DEF.on=true;DEF.t=0;DEF.s=0;DEF.ej=false;DEF.fz=0;DEF.cx=BOSS.x;DEF.cy=BOSS.y;state='bossEnd';joy.on=false;joy.x=joy.y=0;jel.style.opacity=0;$('abil').classList.remove('on');bgmBoss(false);
  for(let i=frails.length-1;i>=0;i--)if(inHall(frails[i].x,frails[i].y)||inRect(frails[i].x,frails[i].y,TEMPLE.G))frails.splice(i,1)}
function ring(x,y,sp){RINGS.push({x,y,r:2,l:1,sp:sp||1.3})}
function ringsUpdate(dt){for(let i=RINGS.length-1;i>=0;i--){const q=RINGS[i];q.r+=q.sp*SLOW;q.l-=dt*(SLOW<1?.9/SLOW*.45:.9);if(q.l<=0)RINGS.splice(i,1)}}
function defScript(dt){const D=DEF;D.t+=dt;const k=D.t;
  if(D.s===0){// ① ゆっくり沈む
    BOSS.mode='down';BOSS.op=.7;BOSS.glow=1.2;D.cx=BOSS.x;D.cy=BOSS.y+20;ZMT=.8;SLOW=1;if(host){host.vx*=.9;host.vy*=.9}
    if(k>5.2){D.s=1;D.t=0}}
  else if(D.s===1){// ② 寄り：宿主が痙攣して、魂がはじかれる
    ZMT=1.55;const hx=host?host.x:soul.x,hy=host?host.y:soul.y;D.cx=hx;D.cy=hy-6;
    if(host&&!D.ej){host.vx*=.9;host.vy*=.9;if(k>.8&&k<1.6)host.x+=Math.sin(k*70)*.35;if(k>1.1&&k<1.6&&((k*20)|0)%2===0)eP(host.x,host.y,[255,255,255],.5)}
    if(!D.ej&&k>1.7&&host){D.ej=true;const dir=BOSS.x>host.x?-1:1,ex=host.x,ey=host.y;makeDown(host);host=null;soul.x=ex;soul.y=ey-3;soul.vx=dir*2.6;soul.vy=-1.8;soul.form=1;soul.timed=false;possCd=3;
      flash=.9;flc=[255,255,255];shake=9;tone(140,.5,.3,'square',40);tone(880,.6,.1,'sine',200);sfxOne('bub',.55,{lp:3500,cd:.5});ring(ex,ey,1.6);setTimeout(()=>ring(ex,ey,1),160);
      for(let i=0;i<34;i++){const a=R()*6.283,sp=.8+R()*2;burst.push({x:ex,y:ey-2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:1,c:[255,240,220]})}}
    if(D.ej){soul.vx*=.965;soul.vy*=.965;if(R()<.5)burst.push({x:soul.x,y:soul.y,vx:(R()-.5)*.4,vy:(R()-.5)*.4,l:.6,c:[200,230,255]});D.cx=soul.x;D.cy=soul.y-4}
    if(k>5.3){D.s=2;D.t=0;sfxMonster('boss')}}
  else if(D.s===2){// ③ 引き：リヴァイアサンが生きていた。スローで襲いかかる
    ZMT=.7;SLOW+=(.3-SLOW)*.12;BOSS.mode='awake';BOSS.op+=(1-BOSS.op)*.05;BOSS.red=0;BOSS.glow=1.4;
    soul.vy+=(-.9-soul.vy)*.03;soul.vx+=((soul.x<BOSS.x?-1:1)*.5-soul.vx)*.03;soul.vx*=SLOW<1?.98:1;
    D.cx=(soul.x*2+BOSS.x)/3;D.cy=(soul.y*2+BOSS.y)/3;
    if(k>.9&&!OTHER.on){OTHER.on=true;OTHER.a=0;OTHER.x=clamp(soul.x+(BOSS.x>soul.x?30:-30),HALL[0]+20,HALL[2]-20);OTHER.y=HALL[1]+8;D.s=3;D.t=0;tone(660,3,.05,'sine',990)}}
  else if(D.s===3){// ④ 少し寄る：逃げる魂、上から別の魂が体に飛び込む
    ZMT=1.15;SLOW+=(.3-SLOW)*.12;BOSS.mode='awake';BOSS.op=1;BOSS.glow=1.4;
    soul.vy+=(-.9-soul.vy)*.03;soul.vx*=.98;
    const dx=BOSS.x-OTHER.x,dy=BOSS.y-OTHER.y,d=Math.hypot(dx,dy)||1;OTHER.a=Math.min(1,OTHER.a+.03);OTHER.x+=dx/d*Math.min(d,3.4*SLOW);OTHER.y+=dy/d*Math.min(d,3.4*SLOW);
    D.cx=(soul.x+OTHER.x+BOSS.x*2)/4;D.cy=(soul.y+OTHER.y+BOSS.y*2)/4;
    if(d<6){D.s=4;D.t=0;OTHER.on=false;BOSS.mode='frozen';BOSS.vx=BOSS.vy=0;flash=.7;flc=[255,240,215];shake=5;tone(300,1.2,.1,'sine',60);ring(BOSS.x,BOSS.y,1.1)}}
  else if(D.s===4){// 一瞬止まる
    ZMT=1.15;BOSS.mode='frozen';BOSS.vx=BOSS.vy=0;soul.vy+=(-.9-soul.vy)*.03;D.cx=(soul.x+BOSS.x)/2;D.cy=(soul.y+BOSS.y)/2;
    if(k>.45){D.s=5;D.t=0;BOSS.mode='possessed';BOSS.mt=0;BOSS.red=1;flash=1.3;flc=[255,120,90];shake=12;tone(55,3,.3,'sawtooth',30);tone(220,3,.08,'sine',110);ring(BOSS.x,BOSS.y,2)}}
  else if(D.s===5){// 赤く光って暴れる → 崩落 → 沈む
    SLOW+=(1-SLOW)*.2;if(SLOW>.97)SLOW=1;ZMT=.85;D.cx=BOSS.x;D.cy=BOSS.y-20;soul.vy+=(-.5-soul.vy)*.03;
    if(G.collapsed){D.cy=BOSS.y+10}}}
function sm0(){return SLOW}
function bossHurtHost(fx,fy){if(!host)return;inv=1.5;host.hp--;host.rg=0;const q=Math.hypot(host.x-fx,host.y-fy)||1;host.vx=(host.x-fx)/q*3;host.vy=(host.y-fy)/q*3;flash=.6;flc=[255,80,80];shake=8;tone(120,.5,.2,'square',50);if(host.hp<=0)hostDown()}
function bossNextPat(){if(BOSS.next==='cross'){BOSS.mode='warn';BOSS.mt=0;sfxMonster('tele')}else{BOSS.mode='roar';BOSS.mt=0;BOSS.roared=false}}
/* ②手前をよこぎる：1番前のレイヤーを巨大な体が一瞬よこぎり、画面が上下に揺れて上から岩が降る */
function bossCrossStart(){BOSS.cross={t:0,dir:R()<.5?1:-1,y:cy+H*(.38+R()*.2),rocks:false};
  for(const o of G.objs)if(o.fall&&!o.held)o.dead=true;/* 前に降った岩は片づける（増え続けない） */
  const P=host||soul,n=7+((R()*3)|0);
  for(let i=0;i<n;i++){const x=clamp(P.x+(i-(n-1)/2)*(W*.9/n)+(R()-.5)*14,HALL[0]+14,HALL[2]-14),o=OBJ({kind:'rock',x,y:Math.max(HALL[1]+8,cy-6)-R()*40,r:5+R()*3.5});o.vy=2+R()*2;o.fall=true;o.landed=false}
  tone(45,1.8,.35,'sawtooth',26);sfxMonster('roar')}
/* ③咆哮のあと、上下左右のどこかから直線に泳いで突っ込んでくる */
function bossCharge(){const P=host||soul,side=(R()*4)|0,off=(R()-.5)*50,sp=6.2;let x,y,dx=0,dy=0;
  if(side===0){x=HALL[0]-120;y=clamp(P.y+off,HALL[1]+20,HALL[3]-20);dx=1}else if(side===1){x=HALL[2]+120;y=clamp(P.y+off,HALL[1]+20,HALL[3]-20);dx=-1}
  else if(side===2){x=clamp(P.x+off,HALL[0]+20,HALL[2]-20);y=HALL[1]-120;dy=1}else{x=clamp(P.x+off,HALL[0]+20,HALL[2]-20);y=HALL[3]+120;dy=-1}
  BOSS.x=x;BOSS.y=y;BOSS.vx=dx*sp;BOSS.vy=dy*sp;BOSS.ang=Math.atan2(dy,dx);BOSS.layer=0;BOSS.trail=[];for(let i=0;i<400;i++)BOSS.trail.push([x-dx*i*2.2,y-dy*i*2.2]);BOSS.mode='charge';BOSS.mt=0;tone(70,1,.3,'sawtooth',30);shake=Math.max(shake,6)}
function bossReturn(){BOSS.layer=0;BOSS.mode='circle';BOSS.mt=0;const sd=R()<.5?-1:1;BOSS.x=HC[0]+sd*210;BOSS.y=HC[1]-30;BOSS.vx=BOSS.vy=0;BOSS.ang=sd>0?Math.PI:0;BOSS.trail=[];for(let i=0;i<400;i++)BOSS.trail.push([BOSS.x+sd*i*1.6,BOSS.y]);BOSS.op=.1}
function bossUpdate(dt){
  for(const o of G.objs)if(o.rubble&&!o.dead){o.life-=dt;if(o.life<0){o.dead=true;o.x=-999;for(let i=0;i<4;i++)dust.push({x:o.x,y:o.y,vx:0,vy:0,l:1})}}
  if(!BOSS.done&&!BOSS.on&&state==='play'&&G.doors.D3.open>=1){const P=host||soul;if(inHall(P.x,P.y)&&P.y<3930)bossStart()}
  if(!BOSS.on)return;const P=host||soul;BOSS.mt+=dt;BOSS.hurt=Math.max(0,BOSS.hurt-dt*.45);
  dark+=((BOSS.lit?0:.93)-dark)*Math.min(1,dt*(BOSS.lit?1.2:2.5));/* 最初の気絶までは広間が真っ暗 */
  BOSS.glow=BOSS.lit?1:0;BOSS.lure=!BOSS.lit?.25+.2*Math.sin(t*1.3)+(BOSS.mode==='tele'?.5:0):0;
  let ax=0,ay=0;if(DEF.on)defScript(dt);ringsUpdate(dt);const m=BOSS.mode;
  if(m==='intro'){const k=BOSS.mt;BOSS.op=clamp((k-1)/1.5,0,1)*.9;ax=(HC[0]-BOSS.x)*.002;ay=(HC[1]-BOSS.y)*.002+Math.sin(k*2)*.05;if(k>4.2){BOSS.mode='circle';BOSS.mt=0;state='play';$('abil').classList.add('on')}}
  else if(m==='circle'){const a=t*(BOSS.phase===2?.55:.45)+(BOSS.phase===2?Math.sin(t*.3)*.8:0),rx=BOSS.phase===2?190:150,ry=BOSS.phase===2?110:95,tx=HC[0]+Math.cos(a)*rx,ty=HC[1]+Math.sin(a)*ry;ax=(tx-BOSS.x)*.0025;ay=(ty-BOSS.y)*.0025;BOSS.op+=(.15-BOSS.op)*.05;
    if(BOSS.mt>(BOSS.phase===3?2.6:3.4)&&state==='play'&&host){const r=R();let pat=r<.4?'tele':r<.7?'cross':'charge';if(pat===BOSS.last&&pat!=='tele')pat='tele';BOSS.last=pat;BOSS.mt=0;
      if(pat==='tele'){BOSS.mode='tele';sfxMonster('tele')}else{BOSS.mode='dive';BOSS.next=pat;BOSS.dx=BOSS.x<HC[0]?-1:1;sfxMonster('tele')}}}
  else if(m==='dive'){/* ①の泳ぎから離れて、画面の外へ泳ぎ去る（横切りのときは1つ奥の層へ潜る） */
    const tx=HC[0]+BOSS.dx*520;ax=(tx-BOSS.x)*.0042;ay=(HC[1]+Math.sin(BOSS.mt*2)*40-BOSS.y)*.003;BOSS.op+=(.8-BOSS.op)*.05;BOSS.layer+=((BOSS.next==='cross'?1:0)-BOSS.layer)*.07;
    if(BOSS.mt>1.7){BOSS.mode='gone';BOSS.mt=0}}
  else if(m==='gone'){BOSS.vx=BOSS.vy=0;BOSS.op=0;BOSS.mt>.8&&bossNextPat()}
  else if(m==='warn'){BOSS.vx=BOSS.vy=0;BOSS.op=0;shake=Math.max(shake,2.5+BOSS.mt*3);vshake=Math.max(vshake,2+BOSS.mt*3);if(R()<.5)dust.push({x:camX+R()*W,y:Math.max(HALL[1]+2,cy),vx:0,vy:.8+R(),l:1.6});if(BOSS.mt>1){BOSS.mode='cross';BOSS.mt=0;bossCrossStart()}}
  else if(m==='cross'){BOSS.vx=BOSS.vy=0;BOSS.op=0;BOSS.cross.t=BOSS.mt;vshake=Math.max(vshake,11);shake=Math.max(shake,5);if(BOSS.mt>1.8)bossReturn()}
  else if(m==='roar'){BOSS.vx=BOSS.vy=0;BOSS.op=0;if(!BOSS.roared){BOSS.roared=true;sfxMonster('roar');vshake=Math.max(vshake,7)}shake=Math.max(shake,3);if(BOSS.mt>1.5)bossCharge()}
  else if(m==='charge'){BOSS.op=1;BOSS.x+=BOSS.vx*sm0();BOSS.y+=BOSS.vy*sm0();BOSS.ang=Math.atan2(BOSS.vy,BOSS.vx);BOSS.glow=BOSS.lit?1.4:0;
    if(host&&inv<=0){const hd=Math.hypot(host.x-BOSS.x,host.y-BOSS.y);let touch=hd<26,body=false;if(!touch)for(let i=4;i<SP.length;i+=5){const p=SP[i];if(Math.hypot(host.x-p[0],host.y-p[1])<12){touch=true;body=true;break}}
      if(touch){if(BOSS.phase===1&&!body&&host.held&&host.held.kind==='rock'){const o=host.held;releaseHeld(host);o.dead=true;bossHit()}else{bossHurtHost(BOSS.x,BOSS.y)}}}
    if(BOSS.mt>5.5||BOSS.x<HALL[0]-700||BOSS.x>HALL[2]+700||BOSS.y<HALL[1]-700||BOSS.y>HALL[3]+700)bossReturn()}
  else if(m==='tele'){const dx=P.x-BOSS.x,dy=P.y-BOSS.y,d=Math.hypot(dx,dy)||1;ax=-dx/d*.02;ay=-dy/d*.02;BOSS.op+=(1-BOSS.op)*.06;BOSS.glow=BOSS.lit?2.2:0;if(BOSS.mt>1.2){BOSS.mode='lunge';BOSS.mt=0;BOSS.vx=dx/d*4.2;BOSS.vy=dy/d*4.2;tone(80,.8,.25,'sawtooth',30)}}
  else if(m==='lunge'){BOSS.op=1;BOSS.vx*=.985;BOSS.vy*=.985;
    if(host&&inv<=0&&Math.hypot(host.x-BOSS.x,host.y-BOSS.y)<(host.held&&host.held.kind==='rock'?40:24)){
      if(BOSS.phase===1&&host.held&&host.held.kind==='rock'){const o=host.held;releaseHeld(host);o.dead=true;bossHit()}
      else{inv=1.5;host.hp--;host.rg=0;const q=Math.hypot(host.x-BOSS.x,host.y-BOSS.y)||1;host.vx=(host.x-BOSS.x)/q*3;host.vy=(host.y-BOSS.y)/q*3;flash=.6;flc=[255,80,80];shake=8;tone(120,.5,.2,'square',50);if(host.hp<=0)hostDown()}}
    if(BOSS.mt>1)BOSS.mode='circle',BOSS.mt=0}
  else if(m==='rage'){// 赤く波打って暴れる（大きく揺れる）
    BOSS.op=.9+.1*Math.sin(t*16);const a=BOSS.mt*5;ax=Math.cos(a)*.12+(HC[0]-BOSS.x)*.002;ay=Math.sin(a*1.3)*.12+(HC[1]-BOSS.y)*.002;shake=Math.max(shake,8*(1-BOSS.mt/2.4));if(R()<.3)dust.push({x:HALL[0]+R()*(HALL[2]-HALL[0]),y:HALL[1]+2,vx:0,vy:.6+R(),l:2});
    if(BOSS.mt>2.4){BOSS.mode='circle';BOSS.mt=0}}
  else if(m==='down'){// 倒れて、ゆっくり沈む
    ax=(HC[0]-BOSS.x)*.0006;ay=.004}
  else if(m==='awake'){// 生きていた：魂めがけて襲いかかる
    const dx=soul.x-BOSS.x,dy=soul.y-BOSS.y,d=Math.hypot(dx,dy)||1;ax=dx/d*.06;ay=dy/d*.06}
  else if(m==='frozen'){BOSS.vx=BOSS.vy=0}
  else if(m==='possessed'){// 別の魂が入り、天井に何度も体当たりして崩す
    const k=BOSS.mt;BOSS.op=1;BOSS.red=1;BOSS.glow=1.5;const ram=Math.floor(k/1.4),ph=k%1.4;
    if(k<4.2){ax=(HC[0]+(ram%2?-60:60)-BOSS.x)*.004;ay=ph<.7?-.18:.12;if(BOSS.y<HALL[1]+16&&ph<.75&&ph>.6){shake=14;tone(50,1,.3,'sawtooth',30);for(let i=0;i<30;i++)dust.push({x:BOSS.x+(R()-.5)*80,y:HALL[1]+4,vx:(R()-.5),vy:R()*2,l:2})}}
    else if(k<4.3){collapseCeiling()}
    else{BOSS.fade=Math.max(0,BOSS.fade-dt*.22);ay=.05;ax=0;BOSS.glow=BOSS.fade;if(R()<.5)dust.push({x:BOSS.x+(R()-.5)*120,y:BOSS.y-20-R()*60,vx:(R()-.5)*.4,vy:.5+R(),l:2});if(BOSS.fade<=0){BOSS.on=false;BOSS.done=true;DEF.on=false;afterCollapse()}}}
  const sm=SLOW;if(m==='charge')ax=ay=0;if(m==='rage'||m==='possessed'){BOSS.x+=BOSS.vx*sm;BOSS.y+=BOSS.vy*sm}
  if(m!=='charge'){BOSS.vx+=ax*sm;BOSS.vy+=ay*sm;BOSS.vx*=1-.03*sm;BOSS.vy*=1-.03*sm}if(m!=='rage'&&m!=='possessed'&&m!=='charge'){BOSS.x+=BOSS.vx*sm;BOSS.y+=BOSS.vy*sm}
  if(m!=='dive'&&m!=='gone'&&m!=='warn'&&m!=='cross'&&m!=='roar'&&m!=='charge'){BOSS.x=clamp(BOSS.x,HALL[0]+10,HALL[2]-10);BOSS.y=clamp(BOSS.y,HALL[1]+12,HALL[3]-14)}
  if(Math.hypot(BOSS.vx,BOSS.vy)>.05){const ta=Math.atan2(BOSS.vy,BOSS.vx);let da=ta-BOSS.ang;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;BOSS.ang+=da*.06*sm}
  const hd=BOSS.trail[0];if(!hd||Math.hypot(hd[0]-BOSS.x,hd[1]-BOSS.y)>2){BOSS.trail.unshift([BOSS.x,BOSS.y]);if(BOSS.trail.length>400)BOSS.trail.pop()}
  buildSpine();
  {const sp=Math.hypot(BOSS.vx,BOSS.vy);BOSS.gp=(BOSS.gp===undefined?BOSS.op:BOSS.gp)+(BOSS.op-(BOSS.gp===undefined?BOSS.op:BOSS.gp))*Math.min(1,dt*2.6);/* 口の開きはなめらかに追いかける（パカパカ防止） */
   const ft=1-.55*clamp(sp/3,0,1);BOSS.fp=(BOSS.fp===undefined?1:BOSS.fp)+(ft-(BOSS.fp===undefined?1:BOSS.fp))*Math.min(1,dt*1.8)}
  // 段階1：天井から岩が落ちる
  if(false&&BOSS.phase===1&&state==='play'&&m!=='rage'){rockT+=dt;if(rockT>3.5&&G.objs.filter(o=>o.kind==='rock'&&!o.dead&&inHall(o.x,o.y)).length<3){rockT=0;const o=OBJ({kind:'rock',x:HALL[0]+40+R()*(HALL[2]-HALL[0]-80),y:HALL[1]+8,r:6});o.vy=.5;shake=Math.max(shake,2);tone(70,.4,.1,'sine',40)}}
  for(const o of G.objs)if(o.kind==='rock'&&!o.dead&&!o.held&&BOSS.phase===1&&(BOSS.mode==='lunge'||BOSS.mode==='tele'||BOSS.mode==='charge')&&!o.fall&&Math.hypot(o.x-BOSS.x,o.y-BOSS.y)<38&&Math.hypot(o.vx,o.vy)>.18){o.dead=true;bossHit()}
  /* イカの回転（つかむ動作）で、持っている岩ごとボスに当てられる */
  if(BOSS.phase===1&&host&&(host.kind==='squid'||host.kind==='gsquid')&&host.grabT>.05&&host.grabT<.6&&host.held&&host.held.kind==='rock'&&(m==='lunge'||m==='tele'||m==='charge'||m==='circle'))
    {let hit=Math.hypot(host.x-BOSS.x,host.y-BOSS.y)<(host.kind==='gsquid'?70:56);if(!hit)for(let i=0;i<SP.length;i+=6){if(Math.hypot(host.x-SP[i][0],host.y-SP[i][1])<44){hit=true;break}}if(hit){const o=host.held;releaseHeld(host);o.dead=true;bossHit()}}
  /* 降ってくる岩に当たると痛い */
  if(host&&inv<=0)for(const o of G.objs)if(o.fall&&!o.landed&&!o.held&&!o.dead&&o.vy>1.2&&Math.hypot(host.x-o.x,host.y-o.y)<o.r+9){bossHurtHost(o.x,o.y-6);break}
  for(let i=G.objs.length-1;i>=0;i--)if(G.objs[i].dead){G.objs[i].x=-999;G.objs[i].placed=true}}
/* 天井ごと崩れる：大広間の上を淵までくり抜き、瓦礫を降らせる */
function collapseCeiling(){if(G.collapsed)return;G.collapsed=true;carveNow(390,3540,190,125);G.doors.HOLE.on=false;G.doors.HOLE.open=1;flash=1;flc=[220,210,190];shake=20;tone(30,5,.4,'sawtooth',18);tone(45,4,.3,'square',25);
  for(let i=0;i<70;i++){const o=OBJ({kind:'rock',x:HALL[0]+30+R()*(HALL[2]-HALL[0]-60),y:3420+R()*200,r:4+R()*9});o.vy=1+R()*2;o.vx=(R()-.5)*.6;o.rubble=true;o.life=5+R()*4}
  for(let i=0;i<200;i++)dust.push({x:220+R()*340,y:3440+R()*220,vx:(R()-.5)*1.5,vy:R()*2.5,l:3})}
function afterCollapse(){escaping=true;state='play';SLOW=1;ZMT=1;RINGS.length=0;frails.push(WHALE);WHALE.onPossess=()=>{setTimeout(startEnding,50)};$('abil').classList.remove('on');soul.timed=true;ejectT=14;possCd=0;LEASH.last=[soul.x,soul.y];saveNow()}
function bossDraw(){compDraw();for(const q of RINGS){const n=Math.max(16,q.r*5|0);for(let i=0;i<n;i++){const a=i/n*6.283;eP(q.x+Math.cos(a)*q.r,q.y+Math.sin(a)*q.r,[255,235,205],q.l*.85)}L(q.x,q.y,q.r*1.4+10,[255,225,190],q.l*.25)}
  if(OTHER.on){const oa=OTHER.a===undefined?1:OTHER.a;eP(OTHER.x,OTHER.y,[255,250,235],1.2*oa);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])eP(OTHER.x+a,OTHER.y+b,[255,220,170],.7);L(OTHER.x,OTHER.y,50,[255,225,180],.6*oa)}
  if(escaping&&state==='play')L(WHALE.x,WHALE.y,110,[255,70,50],.3+.15*Math.sin(t*2.2));/* 弱ったクジラの赤い光：遠くからでも目印になる */
  if(!BOSS.on)return;if(BOSS.mode==='warn'||BOSS.mode==='cross'||BOSS.mode==='roar'||BOSS.mode==='gone')return;drawLevi({S:1-.22*BOSS.layer,dim:BOSS.layer*.85,fill:bossFill,op:BOSS.gp===undefined?BOSS.op:BOSS.gp,fp:BOSS.fp,glow:BOSS.glow*BOSS.fade*(1-.55*BOSS.layer),wsp:BOSS.mode==='tele'?6:1.4,hurt:0,lure:BOSS.lure,fade:BOSS.fade});
  // 赤く波打つ光（攻撃を受けたとき／弱ったとき）
  const hr=Math.max(BOSS.hurt,BOSS.red*.5);if(hr>0){for(let k=0;k<X0.length;k+=6){const u=k/4-20;if(u<0||u>LV.Ln)continue;const w=Math.pow(Math.max(0,Math.sin(u*.06-t*(BOSS.red>0?2:10))),3)*hr*BOSS.fade;if(w<.02)continue;eP(X0[k],Y0[k],[255,70,50],w);eP(X0[k]+NX[k]*4,Y0[k]+NY[k]*4,[255,70,50],w*.6);eP(X0[k]-NX[k]*4,Y0[k]-NY[k]*4,[255,70,50],w*.6);if(k%48===0)L(X0[k],Y0[k],40,[255,60,40],w*.5)}}
  for(const tm of TOTEM){if(!vis(tm[0],tm[1],40))continue;for(let y=-18;y<18;y++)for(let x=-4;x<4;x++)aP(tm[0]+x,tm[1]+y,(x===-4||x===3)?[80,86,90]:[108,116,120]);
    let near=false;if(BOSS.phase===2)for(let i=0;i<SP.length;i+=8){const p=SP[i];if(Math.hypot(p[0]-tm[0],p[1]-tm[1])<80){near=true;break}}
    bolt(tm[0],tm[1],BOSS.phase===2&&near,1.1);if(near)L(tm[0],tm[1],50,[170,240,255],.4)}}
/* 脱出中の小さな落石とゆれ */
let escaping=false;const WHALE={kind:'whale',x:560,y:3365,vx:0,vy:0,dir:1,tilt:0,ph:0,mouth:0,col:[210,52,40],glow:.5,ok:true,ang:0,isWhale:true};
function beginEscape(){BOSS.on=false;BOSS.done=true;if(!G.collapsed)collapseCeiling();if(host){makeDown(host);soul.x=host.x;soul.y=host.y-6;host=null}soul.timed=true;ejectT=9.6;soul.form=1;afterCollapse()}
/* 崩落のあとは、弱ったクジラのところまでしか行けない（大広間・崩れた穴・クジラのいる淵だけ） */
const LEASH={last:null,P:[[490,3700],[492,3634],[526,3620],[554,3594],[554,3480],[554,3370]]};
function inLeash(x,y){if(x>130&&x<610&&y>3650&&y<3952)return true;if(Math.hypot(x-560,y-3365)<70)return true;if(Math.hypot((x-390)/185,(y-3540)/120)<1)return true;const Q=LEASH.P;for(let i=0;i<Q.length-1;i++){const[ax,ay]=Q[i],[bx,by]=Q[i+1],dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy,u=clamp(((x-ax)*dx+(y-ay)*dy)/l2,0,1);if(Math.hypot(x-(ax+dx*u),y-(ay+dy*u))<80)return true}return false}
function escapeUpdate(dt){compUpdate(dt);if(escaping&&state==='play'&&!host){if(ejectT>33)ejectT=33;if(inLeash(soul.x,soul.y))LEASH.last=[soul.x,soul.y];else if(LEASH.last){soul.x=LEASH.last[0];soul.y=LEASH.last[1];soul.vx*=-.2;soul.vy*=-.2}}if(!escaping)return;if(R()<.35){const x=camX+R()*W,y=camY-10;if(inRect(x,y+20,[0,3560,720,4760])||inRect(x,y+20,[300,3110,920,3580]))dust.push({x,y,vx:(R()-.5)*.3,vy:1+R()*1.5,l:2.5})}shake=Math.max(shake,1.5)}
/* ②で最前面をよこぎる巨大なリヴァイアサン：光の層より手前に、暗い影として描く */
function bossCrossDraw(g){if(!BOSS.on||BOSS.mode!=='cross'||!BOSS.cross)return;const C=BOSS.cross,k=clamp(C.t/1.7,0,1),e=k*k*(3-2*k)*.4+k*.6,Lb=300,HD=34,dir=C.dir,tot=W+Lb+HD+80;
  const hx=dir>0?-HD-20+tot*e:W+HD+20-tot*e,fx=u=>Math.round(hx-dir*u);
  const wob=u=>Math.sin(u*.045-C.t*7)*(10+u*.03)+Math.sin(u*.02-C.t*3)*8,yc=u=>C.y-cy+wob(u)*(.4+Math.min(1,u/120)*.6);
  const th=u=>u<0?0:u<70?24+u*.4:Math.max(3,52*(1-Math.pow((u-70)/(Lb-70),.8))+3);
  const px=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  /* 体 */
  for(let u=0;u<=Lb;u++){const x=fx(u),y=yc(u),T=th(u),top=Math.round(y-T),bot=Math.round(y+T*.82);
    px(x,top,1,bot-top,'rgb(9,13,24)');px(x,top,1,1,'rgb(44,62,92)');px(x,top+1,1,1,'rgb(14,22,36)');px(x,bot-3,1,3,'rgb(12,18,30)');
    if(u%11===3&&u>40)px(x,top-3-((u*7)%5),1,3+((u*7)%5),'rgb(8,12,20)');/* 背びれのとげ */
    if(u%9===0&&u>20&&u<Lb-30){const f=.5+.5*Math.sin(C.t*9-u*.05);px(x,bot-5,1,1,`rgb(${90+110*f|0},${200+40*f|0},255)`)}/* 腹の発光点 */
    if(u>12&&((u*37)%23)===0)px(x,top+3+((u*13)%Math.max(2,bot-top-6)),2,1,'rgb(22,32,48)')}
  /* 頭：開いた口、長い歯、小さな光る目 */
  const gape=16+Math.sin(C.t*6)*3;
  for(let u=-HD;u<0;u++){const f=(u+HD)/HD,x=fx(u),y=yc(0),up=Math.round(y-gape*f-3-6*f),lo=Math.round(y+gape*f*.9+2);
    px(x,up,1,Math.round(gape*f)+3+6*f|0,'rgb(9,13,24)');px(x,up,1,1,'rgb(44,62,92)');px(x,lo,1,Math.round(3+7*f),'rgb(9,13,24)');
    px(x,Math.round(y-gape*f),1,Math.max(0,Math.round(gape*f*1.9)),'rgb(40,8,14)');
    if(u%4===0){px(x,Math.round(y-gape*f),1,3+Math.round(f*3),'rgb(220,224,210)');px(x,lo-2-Math.round(f*3),1,3+Math.round(f*3),'rgb(210,214,200)')}}
  {const ex=fx(-8),ey=Math.round(yc(0)-gape*.9-5);px(ex-1,ey-1,3,3,'rgb(235,240,255)');px(ex,ey,1,1,'rgb(40,50,80)')}
  /* 尾の先の桃色の光 */
  {const x=fx(Lb),y=Math.round(yc(Lb)),f=.6+.4*Math.sin(C.t*10);px(x-1,y-1,3,3,`rgb(255,${110*f|0},210)`)}}
