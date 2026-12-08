/* ---------- 異界の仕掛けと生き物 ---------- */
const G={gates:[],pillars:[],doors:{},objs:[],pods:[],sockets:[],hazards:[],descended:false,sgOpen:false,conduit:0,mural:0};
/* 扉（石の板）：動く障害物として登録 */
function door(id,x0,y0,x1,y1,dirx,diry){const b={x0,y0,x1,y1,ox:0,oy:0,on:true,open:0,dx:dirx,dy:diry,id};blocks.push(b);G.doors[id]=b;return b}
door('SG',1912,4058,2042,4094,1,0);
door('D1',382,4408,392,4480,0,-1);
door('D2',100,4288,190,4310,1,0);
door('D3',330,3958,410,3992,1,0);
door('HOLE',345,3596,420,3646,0,-1);
/* 重い石の扉が動く音：低いうなりと、ざらざらした石のこすれ（ズズズ…ゴゴゴ…） */
function rumbleSE(sec){if(!AC)return;const n=AC.currentTime,len=AC.sampleRate*sec|0,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);let l=0;
  for(let i=0;i<len;i++){const e=Math.min(1,i/(AC.sampleRate*.3))*Math.min(1,(len-i)/(AC.sampleRate*1.2)),st=.55+.45*Math.sin(i/AC.sampleRate*11);l=(l+.06*(Math.random()*2-1))/1.06;d[i]=l*5*e*st}
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=buf;f.type='lowpass';f.frequency.value=260;g.gain.value=.9;s.connect(f).connect(g).connect(master);s.start(n);
  const o=AC.createOscillator(),og=AC.createGain();o.type='sawtooth';o.frequency.setValueAtTime(34,n);o.frequency.linearRampToValueAtTime(27,n+sec);og.gain.setValueAtTime(0,n);og.gain.linearRampToValueAtTime(.12,n+.5);og.gain.linearRampToValueAtTime(0,n+sec);
  const of=AC.createBiquadFilter();of.type='lowpass';of.frequency.value=140;o.connect(of).connect(og).connect(master);o.start(n);o.stop(n+sec+.1)}
/* 扉が開くときは、いったんその場で止めて、カメラが扉まで動いて見せ、また戻って操作できるようにする */
const DC={on:false,t:0,x:0,y:0,id:null};
function openDoor(id){const d=G.doors[id];if(!d||d.open>0)return;d.open=.001;rumbleSE(4.6);tone(48,3.5,.2,'sawtooth',36);tone(70,3,.06,'sine',45);shake=Math.max(shake,6);
  if(state==='play'&&id!=='HOLE'&&!DC.on){DC.on=true;DC.t=0;DC.id=id;DC.x=(d.x0+d.x1)/2;DC.y=(d.y0+d.y1)/2;state='doorcam';joy.on=false;joy.x=joy.y=0;jel.style.opacity=0}}
function doorCamUpdate(dt){if(!DC.on)return;DC.t+=dt;const d=G.doors[DC.id];
  if(DC.t>.5&&d&&d.open>0&&d.open<1)shake=Math.max(shake,5);
  if(DC.t>3.4&&(!d||d.open>=1||DC.t>6)){DC.on=false;state='play';if(typeof saveNow==='function'&&(host||soul))saveNow()}}
/* 光の花の門 */
for(const[x,y,r]of[[1090,3445,36],[1112,3801,32]]){const b={x,y,r,on:true};blocks.push(b);G.gates.push({x,y,r,b,open:0,ph:R()*6})}
/* 雷の柱（雷の海域） */
for(const[x,y,up]of[[1790,0,1],[1985,0,0],[2170,0,1]]){let yy;if(up){yy=floorBelow(x,3820)}else{yy=3600;for(let k=0;k<400;k++)if(!solidM(x,3600+k)){yy=3600+k;break}}
  const p={x,y:up?yy-24:yy+24,up,lit:0,ph:R()*6};G.pillars.push(p);blocks.push({x0:x-6,y0:p.y-24,x1:x+6,y1:p.y+24,on:true})}
/* 運べる物：大岩・鍵石 */
const OBJ=(o)=>{o.vx=0;o.vy=0;o.held=false;G.objs.push(o);if(o.kind==='boulder'){o.b={x:o.x,y:o.y,r:o.r+12,on:true};blocks.push(o.b)}return o};
OBJ({kind:'boulder',x:690,y:4436,r:25});
G.sockets.push({x:485,y:4479,door:'D1',filled:false});
/* 衰弱体の寝床（使っても少しするとまた来る） */
for(const[x,y,kind]of[[110,4548,'ejelly'],[196,4548,'angler'],[566,4508,'squid'],[150,3944,'ejelly'],[370,3946,'squid'],[590,3944,'angler']])G.pods.push({x,y,kind,cool:0});
for(const p of G.pods)frailAt(p.kind,p.x,p.y-8,R()<.5?0:Math.PI);
/* 森・峡谷・雷・庭の衰弱体 */
function frailAt(kind,x,y,ang=0){[x,y]=freeFor(kind,x,y);frails.push({kind,x,y,vx:0,vy:0,dir:Math.cos(ang)<0?-1:1,tilt:.2,tt:.2,ph:R()*6,mouth:.35,col:[210,52,40],glow:.5,ok:true,ang})}
frailAt('coel',760,floorBelow(760,3330)-8,Math.PI);frailAt('angler',1030,floorBelow(1030,3320)-8);frailAt('minnow',1190,3230);frailAt('minnow',1060,3640);frailAt('lancet',1402,3546,Math.PI);frailAt('minnow',1522,3540);
frailAt('ejelly',1880,3810);frailAt('ejelly',2120,3760);frailAt('minnow',1700,3980);
frailAt('coel',905,floorBelow(905,3900)-8,0);frailAt('lancet',1232,floorBelow(1232,3915)-8,Math.PI);
frailAt('squid',1262,4505,Math.PI);frailAt('minnow',1600,4480);frailAt('minnow',520,3420);frailAt('minnow',498,4440);
/* 雷の海域の危ないクラゲ */
for(let k=0;k<22;k++){const[x,y]=freeSpot(1690,2280,3660,4040);G.hazards.push({kind:'ejelly',x,y,hx:x,hy:y,vx:0,vy:0,ph:R()*6,ph2:R()*6,pulse:0})}
/* 峡谷の流れ */
const CP=[[1385,3490],[1480,3470],[1580,3498],[1680,3470],[1800,3482],[1905,3460]],EDD=[[1402,3540],[1522,3532],[1722,3522]];
const MCP=[[1250,3922],[1320,3906],[1352,3842],[1360,3762],[1380,3662],[1400,3572]];
function mazeCurrent(x,y){if(x<1230||x>1420||y<3560||y>3945)return null;for(const e of[[1356,3792],[1374,3702],[1392,3622]])if(Math.hypot(x-e[0],(y-e[1])*1.2)<24)return null;let best=1e9,tx=0,ty=0;
  for(let i=0;i<MCP.length-1;i++){const[ax0,ay0]=MCP[i],[bx,by]=MCP[i+1],dx=bx-ax0,dy=by-ay0,L2=dx*dx+dy*dy,s=clamp(((x-ax0)*dx+(y-ay0)*dy)/L2,0,1),px=ax0+dx*s,py=ay0+dy*s,d=Math.hypot(x-px,y-py);if(d<best){best=d;const l=Math.sqrt(L2);tx=dx/l;ty=dy/l}}
  if(best>26)return null;return[-tx*1.15,-ty*1.15]}
function currentAt(x,y){const mc=mazeCurrent(x,y);if(mc)return mc;if(x<1360||x>1930||y<3400||y>3580)return null;for(const e of EDD)if(Math.hypot(x-e[0],(y-e[1])*1.4)<44)return null;
  let best=1e9,tx=0,ty=0;for(let i=0;i<CP.length-1;i++){const[ax0,ay0]=CP[i],[bx,by]=CP[i+1],dx=bx-ax0,dy=by-ay0,L2=dx*dx+dy*dy,s=clamp(((x-ax0)*dx+(y-ay0)*dy)/L2,0,1),px=ax0+dx*s,py=ay0+dy*s,d=Math.hypot(x-px,y-py);if(d<best){best=d;const l=Math.sqrt(L2);tx=dx/l;ty=dy/l}}
  if(best>54)return null;const k=1-Math.max(0,best-30)/24;return[-tx*1.05*k,-ty*1.05*k]}
function soulWall(x,y){return false}

/* ---------- 能力 ---------- */
function onLight(x,y){for(const g of G.gates)if(g.open===0&&Math.hypot(g.x-x,g.y-y)<140){g.open=.001;setTimeout(()=>{tone(523,2.5,.05);tone(784,2.5,.04);tone(1046,2,.03)},200)}
  
  if(typeof bossLight==='function')bossLight(x,y)}
function doDash(){const a=host.ang||0;host.vx+=Math.cos(a)*3.1;host.vy+=Math.sin(a)*3.1;host.dashT=.55;tone(220,.5,.08,'sawtooth',900);
  for(let k=0;k<6;k++)bubbles.push({x:host.x-Math.cos(a)*14+(R()-.5)*4,y:host.y-Math.sin(a)*14+(R()-.5)*4,r:.5+R()*.8,vy:-.3,ph:R()*6})}
function doBash(){const a=host.ang||0;host.vx+=Math.cos(a)*2.4;host.vy+=Math.sin(a)*2.4;host.bashT=.5;tone(90,.4,.12,'sawtooth',60)}
/* ひび割れた岩（シーラカンスの頭突きで壊れる） */
G.breaks=[];function breakRock(x,y,r){const b={x,y,r:r+18,on:true};blocks.push(b);G.breaks.push({x,y,r,b,ph:R()*6});}
breakRock(936,3328,50);breakRock(1172,3930,22);
function breakUpdate(){if(!host||host.kind!=='coel'||!(host.bashT>0))return;const a=host.ang||0,hx=host.x+Math.cos(a)*16,hy=host.y+Math.sin(a)*16;
  for(const g of G.breaks)if(g.b.on&&Math.hypot(hx-g.x,hy-g.y)<g.r+30){g.b.on=false;sfxPebble(.55);setTimeout(()=>sfxPebble(.45),90);setTimeout(()=>sfxPebble(.35),210);shake=9;flash=.3;flc=[220,210,200];host.vx*=-.3;host.vy*=-.3;
    tone(60,.8,.3,'sawtooth',30);tone(140,.4,.12,'square',50);for(let k=0;k<60;k++){const an=R()*6.283,v=.5+R()*2.5;dust.push({x:g.x+(R()-.5)*g.r,y:g.y+(R()-.5)*g.r,vx:Math.cos(an)*v,vy:Math.sin(an)*v,l:1.5+R()})}
    for(let k=0;k<10;k++){const o=OBJ({kind:'rock',x:g.x+(R()-.5)*g.r,y:g.y+(R()-.5)*g.r,r:4});o.vx=(R()-.5)*2;o.vy=(R()-.5)*2}}}
/* 電気を通せる物に共通の「雷のマーク」 */
function bolt(x,y,on,sc=1){const P=[[1,-4],[0,-3],[0,-2],[-1,-1],[0,-1],[1,0],[0,1],[0,2],[-1,3]];for(const[a,b]of P){const px=x+a*sc,py=y+b*sc;aP(px,py,[60,64,80]);eP(px,py,on?[190,245,255]:[120,170,230],on?.95:.32+.12*Math.sin(t*2.4))}if(on)L(x,y,22,[170,235,255],.25)}
const arcs=[];
function arc(x0,y0,x1,y1,c=[200,240,255],l=.35){arcs.push({x0,y0,x1,y1,c,l,seed:R()*1000})}
function doShock(){host.zap=1;flash=.3;flc=[190,230,255];shake=Math.max(shake,3);
  // バチバチという音
  if(AC){const n=AC.currentTime,len=AC.sampleRate*.5,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2)*(Math.random()<.3?1:.2);const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=900;s.buffer=buf;g.gain.value=.25;s.connect(f).connect(g).connect(master);s.start(n)}
  tone(110,.6,.1,'square',55);
  for(let k=0;k<6;k++){const a=R()*6.283,r=30+R()*30;arc(host.x,host.y,host.x+Math.cos(a)*r,host.y+Math.sin(a)*r)}
  for(const p of G.pillars)if(Math.hypot(p.x-host.x,p.y-host.y)<90){arc(host.x,host.y,p.x,p.y-10,[220,250,255],.6);if(!p.lit){p.lit=.001;tone(330,2,.06);tone(495,2,.04)}}
  if(Math.hypot(72-host.x,4420-host.y)<80&&!G.conduit){G.conduit=.001;arc(host.x,host.y,72,4420,[220,250,255],.7)}
  for(const a of anglers)if(Math.hypot(a.x-host.x,a.y-host.y)<80){a.stun=3;arc(host.x,host.y,a.x,a.y)}
  for(const h of G.hazards)if(Math.hypot(h.x-host.x,h.y-host.y)<70)arc(host.x,host.y,h.x,h.y,[160,200,255],.3);
  for(const p of plank)if(Math.hypot(p.x-host.x,p.y-host.y)<120)p.f=1;
  if(typeof bossShock==='function')bossShock(host.x,host.y)}
function releaseHeld(h){const o=h.held;if(!o)return;o.held=false;o.vx=h.vx*.6;o.vy=h.vy*.6;if(o.b)o.b.on=true;h.held=null;tone(160,.3,.06,'sine',90)}
function doGrab(){if(host.held){releaseHeld(host);return}
  let best=null,bd=1e9;const gx=host.gx||host.x,gy=host.gy||host.y;for(const o of G.objs){if(o.placed)continue;const d=Math.min(Math.hypot(o.x-gx,o.y-gy),Math.hypot(o.x-host.x,o.y-host.y))-o.r;if(d<bd){bd=d;best=o}}
  if(best&&bd<34){host.held=best;best.held=true;if(best.b)best.b.on=false;sfxPebble(.4);tone(90,.4,.12,'sine',140);tone(300,.2,.04,'triangle',200)}else tone(200,.15,.03,'sine',160)}

/* ---------- 保存と復元 ---------- */
function saveGim(){return JSON.stringify({g:G.gates.map(g=>g.open>0?1:0),p:G.pillars.map(p=>p.lit>0?1:0),d:Object.fromEntries(Object.entries(G.doors).map(([k,d])=>[k,d.open>0?1:0])),o:G.objs.map(o=>[o.x,o.y,o.placed?1:0]),s:G.sockets.map(s=>s.filled?1:0),c:G.conduit>0?1:0,m:G.mural,de:G.descended?1:0,b:typeof bossSave==='function'?bossSave():null})}
function loadGim(js){if(!js)return;const v=JSON.parse(js);G.gates.forEach((g,i)=>{if(v.g[i]){g.open=1;g.b.on=false}});G.pillars.forEach((p,i)=>{if(v.p[i])p.lit=1});
  for(const k in v.d){const d=G.doors[k];if(v.d[k]){d.open=1;d.on=false}else{d.open=0;d.on=true;d.ox=d.oy=0}}
  G.objs.forEach((o,i)=>{o.x=v.o[i][0];o.y=v.o[i][1];o.placed=!!v.o[i][2];o.held=false;o.vx=o.vy=0;if(o.b){o.b.x=o.x;o.b.y=o.y;o.b.on=true}});G.sockets.forEach((s,i)=>s.filled=!!v.s[i]);
  G.conduit=v.c;G.mural=v.m;G.descended=!!v.de;if(v.b&&typeof bossLoad==='function')bossLoad(v.b)}

/* ---------- 毎フレームの更新 ---------- */
const flowP=[];
function realmUpdate(dt){gardenLifeUpdate(dt);volcUpdate(dt);
  // 扉
  for(const k in G.doors){const d=G.doors[k];if(d.open>0&&d.open<1){d.open=Math.min(1,d.open+dt*.45);const w=d.x1-d.x0,h=d.y1-d.y0;d.ox=d.dx*w*d.open*1.05;d.oy=d.dy*h*d.open*1.05;if(R()<.4)dust.push({x:d.x0+R()*w+d.ox,y:d.y1+d.oy,vx:(R()-.5)*.5,vy:-.1,l:1});if(d.open>=1)d.on=false}}
  // 花の門
  for(const g of G.gates)if(g.open>0&&g.open<1){g.open=Math.min(1,g.open+dt*.7);if(g.open>.45)g.b.on=false}
  breakUpdate();
  // 雷の柱
  for(const p of G.pillars)if(p.lit>0&&p.lit<1)p.lit=Math.min(1,p.lit+dt*.8);
  if(!G.sgOpen&&G.pillars.every(p=>p.lit>=1)){G.sgOpen=true;setTimeout(()=>{openDoor('SG');chime()},600)}
  if(G.conduit>0&&G.conduit<1){G.conduit=Math.min(1,G.conduit+dt*.6);if(G.conduit>=1)openDoor('D2')}
  // 運べる物
  for(const o of G.objs){if(o.placed){continue}
    if(o.held&&host&&host.held===o){const tx=host.gx||host.x,ty=host.gy||host.y,sb=o.kind==='sub';o.vx+=(tx-o.x)*(sb?.025:.15);o.vy+=(ty-o.y)*(sb?.025:.15);o.vx*=sb?.86:.7;o.vy*=sb?.86:.7}
    else if(o.kind==='sub'){o.vx*=.9;o.vy*=.9}
    else if(o.fall&&!o.landed){o.vy=Math.min(5.6,o.vy+.22);o.vx*=.96}else{o.vy+=o.kind==='boulder'?.03:.012;o.vx*=.96;o.vy*=.97}
    const SOL=o.kind==='orb'?solid:solidM;/* 結晶は扉にもぶつかる（扉の向こうへ通りぬけない） */
    let nx=o.x+o.vx;if(SOL(nx+Math.sign(o.vx)*o.r,o.y)){o.vx*=-.3}else o.x=nx;
    let ny=o.y+o.vy;if(SOL(o.x,ny+Math.sign(o.vy||1)*o.r)||SOL(o.x-o.r*.6,ny+o.r*.8)||SOL(o.x+o.r*.6,ny+o.r*.8)){if(o.vy>.6&&o.kind==='boulder'){shake=Math.max(shake,3);tone(60,.5,.15,'sine',40)}if(o.fall)o.landed=true;o.vy*=-.2}else o.y=ny;
    if(o.b){o.b.x=o.x;o.b.y=o.y}
    if(o.kind==='orb')for(const s of G.sockets)if(!s.filled&&Math.hypot(o.x-s.x,o.y-s.y)<(o.held?18:26)&&(typeof lineClear!=='function'||lineClear(o.x,o.y,s.x,s.y))){if(o.held&&host&&host.held===o){host.held=null;o.held=false}s.filled=true;s.fillT=t;o.placed=true;o.x=s.x;o.y=s.y-3;if(typeof SFX!=='undefined'&&SFX.buf&&SFX.buf.acc)sfxOne('acc',.9,{cd:.5});else if(typeof sfxPow==='function')sfxPow();else chime();setTimeout(()=>openDoor(s.door),1300)}}
  // 寝床
  // 危ないクラゲ
  for(const h of G.hazards){h.ph2+=dt*1.6;h.pulse=Math.pow(Math.max(0,Math.sin(h.ph2)),2);h.vy+=-h.pulse*.012+.003;h.vy*=.97;h.vx+=(h.hx+Math.sin(t*.1+h.ph)*30-h.x)*.0003;h.vx*=.98;if(h.y>h.hy+30)h.vy-=.01;if(h.y<h.hy-30)h.vy+=.01;h.x+=h.vx;h.y+=h.vy;ejellyChains(h);
    if(host&&host.kind!=='ejelly'&&state==='play'&&inv<=0&&Math.hypot(host.x-h.x,host.y-h.y)<14){inv=1.4;host.hp--;host.rg=0;const q=Math.hypot(host.x-h.x,host.y-h.y)||1;host.vx=(host.x-h.x)/q*2.2;host.vy=(host.y-h.y)/q*2.2;flash=.5;flc=[180,220,255];arc(h.x,h.y,host.x,host.y,[230,250,255],.5);tone(140,.4,.2,'square',60);if(host.hp<=0)hostDown()}}
  if(R()<.06){const a=G.hazards[(R()*G.hazards.length)|0],b=G.hazards[(R()*G.hazards.length)|0];if(a!==b&&Math.hypot(a.x-b.x,a.y-b.y)<90&&vis(a.x,a.y,40))arc(a.x,a.y,b.x,b.y,[150,190,255],.25)}
  for(let i=arcs.length-1;i>=0;i--){arcs[i].l-=dt;if(arcs[i].l<=0)arcs.splice(i,1)}
  // 峡谷の流れの粒
  if(camX+W>1230&&camX<1950&&camY<3950&&camY+H>3380)for(let k=0;k<4;k++){const x=camX+R()*(W+60),y=camY+R()*H,c=currentAt(x,y);if(c)flowP.push({x,y,l:1+R()})}
  for(let i=flowP.length-1;i>=0;i--){const p=flowP[i],c=currentAt(p.x,p.y);if(!c){flowP.splice(i,1);continue}p.x+=c[0]*2.6;p.y+=c[1]*2.6;p.l-=dt*.8;if(p.l<=0)flowP.splice(i,1)}
  if(flowP.length>220)flowP.splice(0,flowP.length-220);
  // エリアに入ったらオートセーブ
  {const rg=regionAt((host||soul).x,(host||soul).y);if(state==='play'&&host&&!soul.timed&&rg!==G.lastReg&&G.descended){G.lastReg=rg;saveNow()}}
  // 裂け目へ降りるムービー
  const P=host||soul;if(state==='play'&&!G.descended&&P.y>2520&&Math.abs(P.x-RIFT_X)<160)startDescend();
  realmLifeUpdate(dt)}
let desT=0;
function startDescend(){state='descend';desT=0;joy.on=false;joy.x=joy.y=0;jel.style.opacity=0;if(SFX.buf.horn)sfxOne('horn',1,{cd:30,rate:1});tone(55,8,.3,'sine',41);tone(82,8,.14,'sine',61)}
function descendUpdate(dt){desT+=dt;const P=host||soul;P.vx+=((RIFT_X+Math.sin(desT*.6)*20)-P.x)*.002;P.vx*=.95;P.vy+=(1.35-P.vy)*.04;
  let ny=P.y+P.vy;P.x+=P.vx;P.y=ny;if(host){hostAnim(host,dt);host.vx=P.vx;host.vy=P.vy;soul.x=host.x;soul.y=host.y}
  if(P.y>LAKE_Y&&!G.descended){G.descended=true;sfxBlop(.7);shake=4;[262,330,392,523,659].forEach((f,i)=>setTimeout(()=>tone(f,4,.05),i*120));lakeDisturb(P.x,1.6);for(let k=0;k<16;k++){burst.push({x:P.x+(R()-.5)*14,y:LAKE_Y-1,vx:(R()-.5)*.7,vy:-.3-R()*.7,l:.9,c:[220,235,255]})}}
  if(P.y>LAKE_Y+70){state='play';saveNow();setTimeout(gest,800)}}

/* ---------- 異界の生き物・植物・飾り ---------- */
const RL={ribbons:[],eyes:[],shells:[],sands:[],tubes:[],crabs:[],clione:[],gold:[],strata:[],lamps:[],glyphs:[]};
// 森：リボン状の海藻・目玉の胞子玉・開閉する貝
for(let k=0;k<70;k++){const p=pick(ups,3160,3780,740,1320);if(p)RL.ribbons.push({x:p[0],y:p[1],L:24+R()*60,ph:R()*6,w:R()<.5?2:3,c:R()<.5?[60,140,110]:[110,90,150]})}
for(let k=0;k<26;k++){const p=pick(ups,3160,3780,740,1320);if(p)RL.eyes.push({x:p[0],y:p[1],h:6+R()*14,ph:R()*6,blink:0})}
for(let k=0;k<16;k++){const p=pick(ups,3160,3780,740,1320);if(p)RL.shells.push({x:p[0],y:p[1],ph:R()*6,s:4+R()*4})}
// 庭：チューブワーム・カニ・クリオネ・金色の魚
for(let k=0;k<18;k++){const p=pick(ups,4300,4700,760,1880);if(p)RL.crabs.push({x:p[0],y:p[1]-1,vx:(R()-.5)*.2,ph:R()*6})}
for(let k=0;k<24;k++){const[x,y]=freeSpot(780,1840,4180,4520);RL.clione.push({x,y,hx:x,hy:y,ph:R()*6})}
schools.push(school(1200,4300,26,'g'),school(1550,4380,18,'g'),school(1000,3330,14,'l'),school(1150,3560,12,'l'),school(640,3300,20,'s2'));
// 裂け目の地層の光
for(let k=0;k<60;k++){const s=pick(edge,2520,3150,480,840);if(!s)continue;const pts=[];let x=s[0],y=s[1];for(let i=0;i<16;i++){pts.push([x,y]);x+=R()<.5?1:-1;y+=R()<.3?1:0;if(!M[y*WW+x])break}RL.strata.push({pts,ph:R()*6,c:R()<.6?[255,120,70]:[255,190,120]})}
// 神殿の灯り
for(const[x,y]of[[400,4380],[590,4380],[80,4320],[210,4320],[130,4010],[600,4010],[140,3660],[600,3660]])RL.lamps.push({x,y,ph:R()*6});
// 植物などの毎フレームの更新
function realmLifeUpdate(dt){for(const c of RL.crabs){c.ph+=dt;if(R()<.005)c.vx=(R()-.5)*.25;const nx=c.x+c.vx;if(!solidM(nx,c.y+1)||solidM(nx,c.y-1))c.vx*=-1;else c.x=nx}
  for(const c of RL.clione){c.x=c.hx+Math.sin(t*.2+c.ph)*20;c.y=c.hy+Math.sin(t*.33+c.ph)*12}
  for(const e of RL.eyes){if(e.blink>0)e.blink-=dt;else if(R()<.003)e.blink=.25;const P=host||soul;e.look=Math.atan2(P.y-(e.y-e.h),P.x-e.x)}}

/* ---------- 描画 ---------- */
function drawObj1(o){if(!vis(o.x,o.y,40))return;const _nk=olNear(o.x,o.y,o.kind==='boulder'?140:120),_hk=!o.placed&&!o.dead&&o.kind!=='rock'&&(_nk>0||o.held||(o.hint||0)>0.02);if(_hk)olBegin();try{if(o.kind==='rock'){if(o.dead)return;drawRockObj(o);L(o.x,o.y,(o.r||6)*2.6+9,[185,200,220],.2);return}if(o.kind==='sub'){drawSub(o);return}
    if(o.kind==='boulder'){drawBoulder(o)}
    else{drawCrystal(o.x,o.y,o.held?1.1:1)}}finally{if(_hk)olEnd([110,200,255],(1.3+.5*Math.sin(t*3))*(o.held?1:_nk)+1.2*(o.hint||0))}}
function drawHeldObj(){if(host&&host.held&&G.objs.includes(host.held))drawObj1(host.held)}
function realmDraw(){
  drawHang();
  forestDraw();
  // 裂け目の地層
  for(const s of RL.strata){const p0=s.pts[0];if(!vis(p0[0],p0[1],30))continue;s.pts.forEach((p,i)=>eP(p[0],p[1],s.c,.2+.6*Math.pow(Math.max(0,Math.sin(t*.8+s.ph-i*.3)),4)));L(p0[0],p0[1],24,s.c,.1)}
  if(cy<LAKE_Y+40&&cy+H>LAKE_Y-200)L(RIFT_X,LAKE_Y,220,[160,190,220],.35);
  // 森
  for(const r of RL.ribbons){if(!vis(r.x,r.y-r.L,r.L+20))continue;for(let i=0;i<r.L;i++){const s=i/r.L,x=r.x+Math.sin(t*.6+r.ph+i*.07)*s*s*10+Math.sin(i*.4+r.ph)*1.2,y=r.y-i;aP(x,y,r.c);if(r.w>2)aP(x+1,y,r.c.map(v=>v*.7));if(i%9===4)eP(x,y,[150,255,210],.25+.3*Math.sin(t*1.2+i*.2+r.ph))}}
  for(const e of RL.eyes){if(!vis(e.x,e.y,30))continue;for(let i=0;i<e.h;i++)aP(e.x+Math.sin(t*.5+e.ph+i*.1)*i*.08,e.y-i,[70,60,90]);const ex=e.x+Math.sin(t*.5+e.ph+e.h*.1)*e.h*.08,ey=e.y-e.h-2;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(dx*dx+dy*dy<=5)aP(ex+dx,ey+dy,e.blink>0&&Math.abs(dy)<2?[90,70,110]:[220,214,200]);
    if(e.blink<=0){const lx2=ex+Math.cos(e.look)*1.2,ly2=ey+Math.sin(e.look)*1.2;aP(lx2,ly2,[20,10,30]);eP(lx2,ly2,[255,200,120],.5);eP(ex-1,ey-1,[255,255,255],.25)}}
  for(const s of RL.shells){if(!vis(s.x,s.y,20))continue;const op=.5+.5*Math.sin(t*.5+s.ph);for(let dx=-s.s;dx<=s.s;dx++){const h=Math.sqrt(1-(dx/s.s)**2)*s.s*.6;aP(s.x+dx,s.y-1,[150,130,160]);for(let y=1;y<=h;y++)aP(s.x+dx,s.y-1-y-op*3,[170,150,180])}
    eP(s.x,s.y-3,[255,220,240],.3+op*.6);if(op>.6)L(s.x,s.y-4,20,[255,200,230],.25*op)}
  // 光の花の門
  for(const g of G.gates){if(!vis(g.x,g.y,60))continue;const o=g.open,P=host||soul,near=Math.hypot(P.x-g.x,P.y-g.y)<150?1:0,pul=.3+.3*Math.sin(t*2+g.ph);
    for(let k=0;k<7;k++){const a=k/7*6.283+t*.05,sp=o*1.2,len=g.r*(1-o*.55);for(let i=0;i<len;i++){const s=i/len,an=a+Math.sin(s*3)*.15+sp*(s),x=g.x+Math.cos(an)*i*(1+o*.4),y=g.y+Math.sin(an)*i*(1+o*.4),w=(1-s)*5*(1-o*.3)+1;
      for(let j=-w;j<=w;j+=1){const px=x-Math.sin(an)*j,py=y+Math.cos(an)*j;aP(px,py,o>0?[110,70,120]:[60,90,80]);if(Math.abs(j)<1)eP(px,py,[180,255,220],(o>0?.6:.15+near*pul*.4)*(1-s*.5))}}}
    eP(g.x,g.y,[255,255,230],.4+o);L(g.x,g.y,30+o*60,[170,255,210],.2+o*.5+near*pul*.15)}
  // 峡谷の砂の流れ
  for(const p of flowP){const c=currentAt(p.x,p.y);if(!c)continue;for(let i=0;i<5;i++){aP(p.x-c[0]*i*1.4,p.y-c[1]*i*1.4,[200,176,130]);}eP(p.x,p.y,[255,230,180],.08)}
  // 雷の柱
  for(const p of G.pillars){if(!vis(p.x,p.y,60))continue;for(let y=-24;y<24;y++)for(let x=-6;x<6;x++){const edge=x===-6||x===5;aP(p.x+x,p.y+y,edge?[70,66,90]:[96,92,118])}
    for(let k=0;k<5;k++){const ry=p.y-18+k*9;for(let x=-3;x<=3;x++){aP(p.x+x,ry,[50,46,70]);if(p.lit>0)eP(p.x+x,ry,[160,230,255],p.lit*(.6+.4*Math.sin(t*3+k)))}}
    bolt(p.x,p.y,p.lit>0,.85);
    if(p.lit>0){L(p.x,p.y,70,[150,220,255],.5*p.lit);if(R()<.05)arc(p.x,p.y-24,p.x+(R()-.5)*30,p.y-50,[200,240,255],.2)}else L(p.x,p.y,24,[120,140,200],.1)}
  // 危ないクラゲ
  for(const h of G.hazards)if(vis(h.x,h.y,40))drawEjelly(h,'hazard');
  // 稲妻
  for(const a of arcs){let px=a.x0,py=a.y0;const n=8;for(let k=1;k<=n;k++){const s=k/n,nx=a.x0+(a.x1-a.x0)*s+(k<n?(R()-.5)*8:0),ny=a.y0+(a.y1-a.y0)*s+(k<n?(R()-.5)*8:0);line(px,py,nx,ny,(x,y)=>eP(x,y,a.c,Math.min(1,a.l*3)));px=nx;py=ny}L((a.x0+a.x1)/2,(a.y0+a.y1)/2,40,a.c,Math.min(.5,a.l))}
  // 庭
  for(const c of RL.crabs){if(!vis(c.x,c.y,10))continue;const x=Math.round(c.x),y=Math.round(c.y),lg=Math.sin(c.ph*8)>0?1:0;aP(x-1,y-1,[230,226,220]);aP(x,y-1,[240,236,230]);aP(x+1,y-1,[230,226,220]);aP(x-2,y-lg,[200,196,190]);aP(x+2,y-1+lg,[200,196,190]);aP(x-2,y-2,[220,220,210]);aP(x+2,y-2,[220,220,210])}
  for(const c of RL.clione){if(!vis(c.x,c.y,10))continue;const fl=Math.sin(t*6+c.ph)>0?1:0;eP(c.x,c.y,[200,230,255],.35);eP(c.x,c.y+1,[200,230,255],.3);eP(c.x,c.y+2,[200,230,255],.2);eP(c.x,c.y,[255,90,90],.5);eP(c.x-1-fl,c.y,[200,230,255],.2);eP(c.x+1+fl,c.y,[200,230,255],.2)}
  gardenLifeDraw();volcDraw();
  // 神殿：灯り・台座・寝床・扉
  for(const l of RL.lamps){if(!vis(l.x,l.y,40))continue;if(BOSS.on&&!BOSS.lit&&inHall(l.x,l.y))continue;aP(l.x,l.y,[120,130,130]);aP(l.x,l.y+1,[90,96,98]);const g=.6+.2*Math.sin(t*1.3+l.ph);eP(l.x,l.y-1,[140,255,230],g);eP(l.x,l.y-2,[200,255,240],g*.6);L(l.x,l.y-1,44,[110,220,210],.35*g)}
  // 雷の回路：壁の紋様から扉まで光が走る
  if(vis(100,4380,140)){const path=[[72,4420],[72,4330],[100,4318],[145,4318]];for(let a2=0;a2<6.28;a2+=.35){aP(72+Math.cos(a2)*6,4420+Math.sin(a2)*6,[130,140,140]);eP(72+Math.cos(a2)*6,4420+Math.sin(a2)*6,[160,240,255],G.conduit>0?.8:.12+.1*Math.sin(t*2))}
    let tot=0;for(let i=0;i<path.length-1;i++)tot+=Math.hypot(path[i+1][0]-path[i][0],path[i+1][1]-path[i][1]);let acc=0;
    for(let i=0;i<path.length-1;i++){const[a0,b0]=path[i],[a1,b1]=path[i+1];line(a0,b0,a1,b1,(x,y,s2)=>{const d=(acc+Math.hypot(a1-a0,b1-b0)*s2)/tot;aP(x,y,[60,66,70]);if(G.conduit>=d)eP(x,y,[170,245,255],.7+.3*Math.sin(t*8-d*20))});acc+=Math.hypot(a1-a0,b1-b0)}
    bolt(72,4420,G.conduit>0,1.2);if(G.conduit>0)L(72,4420,50,[160,240,255],.4)}
  for(const s of G.sockets)drawAltar(s);
  // ひび割れた岩
  for(const g of G.breaks){if(!g.b.on||!vis(g.x,g.y,g.r+10))continue;drawBreakRock(g)}
  // 運べる物
  for(const o of G.objs){if(host&&host.held===o)continue;drawObj1(o)}
  carryHint();
  // 壁画の発光（照らされたあと）
  if(vis(370,4040,300)&&typeof SE_GEMS!=='undefined')for(const q of SE_GEMS)eP(q[0],q[1],[70,235,215],(q[2]>1?.75:.45)+.15*Math.sin(t*1.7+q[0]*.21));
  if(G.doors.D3&&G.doors.D3.open>0&&vis(370,4040,300)){for(const l of MURAL_GLOW)eP(l[0],l[1],[255,220,150],.25+.2*Math.sin(t*1.5+l[0]*.05))}
}
/* 海底の湖の水面（裂け目の底） */
/* 水面のゆれ：何かが通ると、通った場所から水面そのものが左右へ波打って、だんだんおさまる（楕円の波紋は出さない） */
const LKD=[];let lkPrev=null;
function lakeDisturb(x,amp){LKD.push({x,t0:t,a:amp});if(LKD.length>6)LKD.shift()}
function lakeCross(){const P=host||soul;if(!P||Math.abs(P.x-RIFT_X)>140){lkPrev=null;return}const s2=P.y<LAKE_Y?-1:1;if(lkPrev!==null&&s2!==lkPrev&&state!=='descend'&&state!=='ending')lakeDisturb(P.x,.9+Math.min(1,Math.hypot(P.vx||0,P.vy||0)*.5));lkPrev=s2}
function lakeY(wx){let y=LAKE_Y+Math.sin(wx*.05+t*.7)*1.4+Math.sin(wx*.13-t*1.1)*.6;for(let i=LKD.length-1;i>=0;i--){const d=LKD[i],age=t-d.t0;if(age>6){LKD.splice(i,1);continue}const dx=Math.abs(wx-d.x),front=age*34;/* 波の先頭は毎秒34pxで左右に進む */
    if(dx<front+14){const env=Math.exp(-age*.7)*Math.exp(-dx*.018);y+=d.a*3.2*env*Math.sin(dx*.16-age*6.5)*Math.min(1,(front+14-dx)/14)}}return y}
function lakeFX(o){lakeCross();if(cy>LAKE_Y+14||cy+H<LAKE_Y-22)return;for(let y=0;y<H;y++){const wy=cy+y;if(wy<LAKE_Y-22||wy>LAKE_Y+14)continue;for(let x=0;x<W;x++){const wx=cx+x;if(wx<0||wx>=WW||M[wy*WW+wx])continue;
  const ly=lakeY(wx),d=wy-ly,j=(y*W+x)*4,sh=.6+.4*Math.sin(wx*.3+t*2+Math.sin(wx*.07)*3);
  if(Math.abs(d)<.9){o[j]=180*sh+40;o[j+1]=200*sh+40;o[j+2]=220*sh+35}else if(d<0&&d>-14){const a=(1+d/14)*sh;o[j]+=36*a;o[j+1]+=52*a;o[j+2]+=70*a}else if(d>0&&d<4){o[j]+=20;o[j+1]+=26;o[j+2]+=30}}}}
/* オリジナルの生き物：サカサボタル（天井から垂れる光の房）— 淵と森の天井に */
const HANG=[];{let n=0;for(let k=0;k<4000&&n<70;k++){const x=(320+R()*1000)|0,y=(3120+R()*640)|0;if(x<0||x>=WW)continue;const p=y*WW+x;if(M[p]&&!M[p+WW]&&!M[p+2*WW]){HANG.push({x,y,L:8+R()*26,ph:R()*6,c:R()<.5?[255,214,140]:[170,255,230]});n++}}}
function drawHang(){for(const h of HANG){if(!vis(h.x,h.y+h.L,h.L+10))continue;for(let i=0;i<h.L;i++){const x=h.x+Math.sin(t*.5+h.ph+i*.08)*i*.06,y=h.y+1+i;aP(x,y,[90,84,96]);if(i%5===3)eP(x+(i%10<5?1:-1),y,h.c,.35+.35*Math.sin(t*1.4+h.ph+i*.3))}
  const ex=h.x+Math.sin(t*.5+h.ph+h.L*.08)*h.L*.06,ey=h.y+1+h.L,g=.6+.3*Math.sin(t*1.1+h.ph);eP(ex,ey,h.c,g);eP(ex,ey+1,h.c,g*.6);L(ex,ey,26,h.c,.22*g)}}

/* 鍵石：六角の結晶。面ごとに明るさが違い、芯だけが淡く光る */
function drawCrystal(x,y,sc){x=Math.round(x);y=Math.round(y);const g=.75+.25*Math.sin(t*2+x*.1);
  for(let dy=-8;dy<=8;dy++){const w=dy<-3?Math.round(((dy+8)/5)*4.2):dy>3?Math.round(((8-dy)/5)*4.2):4;
    for(let dx=-w;dx<=w;dx++){const face=dx<-w*.35?0:dx>w*.35?2:1,top=dy<-3,bot=dy>3;
      let c=face===0?[64,150,150]:face===2?[28,86,104]:[110,210,200];if(top)c=face===1?[190,250,240]:c.map(v=>v*1.25);if(bot)c=c.map(v=>v*.6);
      if(Math.abs(dx)===w&&!top)c=[24,60,72];if(dy===-8||dy===8)c=[160,235,225];aP(x+dx,y+dy,c)}}
  for(let dy=-4;dy<=4;dy++)for(let dx=-1;dx<=1;dx++)eP(x+dx,y+dy,[150,255,230],g*.55*(1-Math.abs(dy)/6));
  eP(x-2,y-5,[230,255,250],.8);eP(x-2,y-4,[230,255,250],.5);
  L(x,y,46,[120,235,220],.38*g)}

/* 扉の石枠・暗がり・扉板：生き物よりも奥の層に描く（gardenBackLifeの直前に呼ぶ） */
function doorsDraw(){
  for(const k in G.doors){const d=G.doors[k];if(k==='HOLE')continue;if(!vis((d.x0+d.x1)/2,(d.y0+d.y1)/2,90))continue;
    const W=d.x1-d.x0,Hh=d.y1-d.y0,F=5,vert=Hh>=W,o=Math.min(1,d.open||0),sh=(x,y)=>.82+.3*h2(x*7,y*5);
    /* 石の枠：穴の左右（と上下）に太い石組み。外側にもう一段の縁取りがあり、背景の壁から「建物の入口」に見える */
    for(let y=d.y0-F-2;y<d.y1+F+2;y++)for(let x=d.x0-F-2;x<d.x1+F+2;x++){if(x>=d.x0&&x<d.x1&&y>=d.y0&&y<d.y1)continue;
      if(vert?(x<d.x0||x>=d.x1):(y<d.y0||y>=d.y1))continue;/* 通り道の側（扉の正面・背面）には石を置かない：生き物が通る側は開けておく */
      const dx=Math.max(d.x0-x,x-(d.x1-1),0),dy=Math.max(d.y0-y,y-(d.y1-1),0),dist=Math.max(dx,dy);
      const row=y>>2,mortar=(y%4===0)||(((x+((row&1)?4:0))%8)===0),lit=(y<d.y0||x<d.x0)?1.1:.88;
      let c;if(dist>F)c=[44*sh(x,y),48*sh(x,y),52*sh(x,y)];                     /* 外側の縁取り（暗い） */
      else{const b0=mortar?.6:1;c=[98*lit*b0*sh(x,y),104*lit*b0*sh(x,y),106*lit*b0*sh(x,y)];if(dist===1)c=[56,62,64]}
      aP(x,y,c)}
    /* 左右（または上下）の柱頭：扉が引っこむ「溝」の口 */
    if(vert){for(const sy of[d.y0-F,d.y1+F-1])for(let x=d.x0;x<d.x1;x++)aP(x,sy,[136,144,148])}else{for(const sx of[d.x0-F,d.x1+F-1])for(let y=d.y0;y<d.y1;y++)aP(sx,y,[136,144,148])}
    /* 扉の奥：暗がり */
    if(o>0||!d.on)for(let y=d.y0;y<d.y1;y++)for(let x=d.x0;x<d.x1;x++)aP(x,y,[12,16,18]);
    /* 扉：中央で二つに分かれ、それぞれ長いほうの両端へ、石の枠の中へ引っこむ（岩には埋まらない） */
    if(o<1){const half=(vert?Hh:W)/2,sf=o*half;
      for(let y=d.y0;y<d.y1;y++)for(let x=d.x0;x<d.x1;x++){const p=vert?y-d.y0:x-d.x0,L2=(vert?Hh:W),m=L2/2;let sp;if(p<m){sp=p+sf;if(sp>=m)continue}else{sp=p-sf;if(sp<m)continue}
        const sx=vert?x-d.x0:sp,sy=vert?sp:y-d.y0,ed=sx===0||sx===W-1||sy===0||sy===Hh-1||Math.abs(sp-m)<1,pn=(vert?(sx===(W>>1)&&W>8):((sy===(Hh>>1))&&Hh>8))||((sp%14)===7&&L2>30);
        aP(x,y,ed?[58,64,68]:pn?[80,88,92]:[104*sh(sx,sy),112*sh(sx,sy),116*sh(sx,sy)])}}
    const mx=(d.x0+d.x1)/2,my=(d.y0+d.y1)/2;
    if(o<1){if(k==='SG'){const n=G.pillars.filter(p=>p.lit>=1).length;for(let i=0;i<3;i++)bolt(mx-24+i*24,my,i<n,1.2)}}}
}
