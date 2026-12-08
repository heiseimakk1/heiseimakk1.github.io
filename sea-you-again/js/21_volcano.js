/* ---------- 光る鍵石と祭壇（3か所）・持てる物の青いしるし・地底火山の熱水域・ユノハナガニ ---------- */
/* 祭壇1（鯨骨の庭）：石が目の前にある、ごく簡単なもの。神殿への道の石扉を開ける */
{const bi=G.objs.findIndex(o=>o.kind==='boulder');if(bi>=0){const b=G.objs[bi];b.b.on=false;G.objs.splice(bi,1)}}
door('TD',684,4380,698,4500,0,-1);
/* 祭壇1は、石扉（TD）のすぐ手前に置く。台座の下に石の柱を立て、浮いて見えないようにする。光る石は柱の足もとの地面に置いて、最初に気づきやすくする */
const A1X=718,A1F=floorBelow(A1X,4440),A1Y=A1F-24;G.sockets.push({x:A1X,y:A1Y,door:'TD',filled:false,big:true,pillar:A1F});
OBJ({kind:'orb',x:A1X+20,y:floorBelow(A1X+20,4440)-6,r:5});
/* 潜水艇：ダイオウイカだけが動かせる。下の縦穴（火山への道）をふさいでいる */
{const o=OBJ({kind:'sub',x:1745,y:4556,r:30});o.b={x:o.x,y:o.y,r:34,on:true};blocks.push(o.b)}
frailAt('gsquid',1050,4186,-1.9);frails[frails.length-1].key=true;/* 骨をかくさないよう、左上の天井ぞいに浮かせる */
/* 火山の鍵石は、神殿の祭壇に捧げる1個だけ（下に置く）。
   3個目は、クジラの骨の庭の東に新しく掘った「東の祠」にあり、ボスの間へ通じる最後の扉（D3）の祭壇に捧げる */
/* 祠の入り口は大きな石でふさがれている（イカが運ぶ） */
/* 神殿の右の部屋：ダイオウイカが閉じこめられている。入り口（柱の下半分）は大きな岩でふさがれていて、小魚で入ってイカに乗り移り、イカで岩をどけると出られる */
/* （神殿の下の部屋のイカと岩は撤去） */
/* 祠の中：台座の上の鍵石 */
OBJ({kind:'orb',x:738,y:floorBelow(738,4100)-6,r:5});/* 3個目の鍵石：ダイオウイカの巣の奥（左端）。イカで運び出す */
/* ボスの間の手前、壁画の下の祭壇（D3を開ける） */
G.sockets.push({x:114,y:4170,door:'D3',filled:false,big:true});/* 縦穴の左の壁に張り出した石の台。小さな通路を通れない大きな生き物でも、ここまでは運べる */
/* 神殿の祭壇（祭壇2）に捧げる石は、火山のいちばん奥に */
OBJ({kind:'orb',x:835,y:floorBelow(835,4690)-6,r:5});/* 神殿の入り口の右下の地面の下の小部屋。地面の割れ目から見える */
/* ユノハナガニの衰弱体（入口の部屋） */
HD.yeti={hp:4,ac:.034,dm:.93,bx:7,by:5,ab:'grab',cd:.35};HPMAX.yeti=4;FR.yeti=7;
for(const x of[1676,1716,1490,1090]){frailAt('yeti',x,floorBelow(x,4700)-6,x<1600?Math.PI:0);frails[frails.length-1].key=true}/* 入口の部屋に2匹、道中（噴出孔の部屋・長い通路）に1匹ずつ */

/* ---------- 持つ・はさむ：生き物ごとに持てる物が違う ---------- */
function canCarry(h,o){if(!h||o.placed||o.dead)return false;const k=h.kind;
  if(o.kind==='sub')return k==='gsquid';if(o.kind==='boulder')return k==='squid'||k==='gsquid';
  if(k==='yeti')return(o.r||6)<=6;return k==='squid'||k==='gsquid'}
const REACH={squid:34,gsquid:52,yeti:16};
doGrab=function(){host.grabT=0;if(host.held){releaseHeld(host);return}let best=null,bd=1e9;const gx=host.gx||host.x,gy=host.gy||host.y;
  for(const o of G.objs){if(!canCarry(host,o))continue;const d=Math.min(Math.hypot(o.x-gx,o.y-gy),Math.hypot(o.x-host.x,o.y-host.y))-(o.kind==='sub'?20:o.r);if(d<bd){bd=d;best=o}}
  if(best&&bd<(REACH[host.kind]||30)){host.held=best;best.held=true;if(best.b)best.b.on=false;if(best.kind==='sub'){tone(50,1.2,.2,'sawtooth',40);shake=Math.max(shake,4)}tone(90,.4,.12,'sine',140);tone(300,.2,.04,'triangle',200)}else tone(200,.15,.03,'sine',160)};
/* 近くに持てる物があると、青く淡く光る */
function carryHint(){for(const o of G.objs)o.hint=0;if(!host)return;for(const o of G.objs){if(o.dead||o.placed||o.held)continue;const d=Math.hypot(o.x-host.x,o.y-host.y);if(d>80||!canCarry(host,o)||!vis(o.x,o.y,40))continue;
  o.hint=(1-d/80)*(.55+.45*Math.sin(t*3))}}
/* 潜水艇の絵 */
function drawSub(o){const c=SUB.c;if(!vis(o.x,o.y,90))return;const dx=Math.round(o.x-SUB.ax-cx),dy=Math.round(o.y-SUB.ay-cy);
  const g=c.getContext('2d');if(!c.px){c.px=g.getImageData(0,0,c.width,c.height).data}const d=c.px;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(!d[i+3])continue;const wx=o.x-SUB.ax+x,wy=o.y-SUB.ay+y;if(solidM(wx,wy))continue;aP(wx,wy,[d[i],d[i+1],d[i+2]])}}
/* 祭壇：いかにも「ここに置いて」と分かる光 */
function drawAltar(s){if(!vis(s.x,s.y,60))return;const pul=.5+.5*Math.sin(t*2.2),f=s.filled;
  /* 台座を支える石の柱（地面まで）。下ほど少し太く、足もとに土台 */
  if(s.pillar){for(let x=-9;x<=9;x++){const flare=Math.abs(x)>4,top=s.y+10;/* 足もとの土台：右が斜面でも、地面に着くまで柱を伸ばす */
      for(let y=top;y<top+70;y++){if(solidM(s.x+x,y))break;const dy=y-(s.pillar-6),inBody=Math.abs(x)<=4,inFoot=dy>=0&&Math.abs(x)<=4+Math.min(5,dy+1);
        if(!inBody&&!inFoot)continue;const ed=Math.abs(x)===4&&!inFoot||(inFoot&&Math.abs(x)===Math.min(9,4+Math.min(5,dy+1))),row=(y>>2)&1,mort=(y%4===0)||(((x+(row?3:0))%6)===0);
        const b=ed?[62,68,72]:mort?[78,86,90]:[104+((x*7+y*3)&7),112+((x*5+y)&7),116];aP(s.x+x,y,x<-1?[b[0]*.85,b[1]*.85,b[2]*.85]:b)}}}
  for(let y=1;y<=9;y++)for(let x=-8;x<=8;x++){const ed=Math.abs(x)===8||y===9;aP(s.x+x,s.y+y,ed?[70,78,84]:(x+y)%5===0?[96,104,108]:[112,122,126])}
  for(let x=-10;x<=10;x++){aP(s.x+x,s.y,[132,142,146]);aP(s.x+x,s.y+1,[90,98,102])}
  for(let x=-4;x<=4;x++){aP(s.x+x,s.y-1,[40,44,48]);eP(s.x+x,s.y-1,[150,255,230],f?.9:.25+.35*pul)}
  for(const sx of[-7,7])for(let y=2;y<8;y+=2)eP(s.x+sx,s.y+y,[150,255,230],f?.6:.15+.2*pul);
  if(!f){for(let y=1;y<46;y++)eP(s.x+Math.sin(y*.3+t*2)*.4,s.y-1-y,[150,255,230],.25*(1-y/46)*(.6+.4*pul));const rr=6+((t*14)%14);for(let a=0;a<6.283;a+=.35)eP(s.x+Math.cos(a)*rr,s.y-2+Math.sin(a)*rr*.35,[170,255,235],.35*(1-(rr-6)/14));
    if(R()<.15)burst.push({x:s.x+(R()-.5)*8,y:s.y-2,vx:0,vy:-.3-R()*.3,l:.9,c:[150,255,230]})}
  L(s.x,s.y-6,f?70:44+pul*14,[150,255,230],f?.55:.3+.15*pul)}

/* ---------- ユノハナガニ：白い毛のはさみ。海底を歩き、脚をかいてなんとか泳ぐ ---------- */
function drawYeti(h,mode){const wk=mode==='frail'||mode==='down',d=(h.vx||0)<-.05?-1:(h.vx||0)>.05?1:(h.dir||1);if(!wk)h.dir=d;const x=h.x,y=h.y,tt=t+h.ph,sw=Math.min(1,Math.hypot(h.vx||0,h.vy||0)*2);
  const BD=wk?[128,70,64]:[244,240,226],BS=wk?[94,52,50]:[204,198,178],HR=wk?[160,98,90]:[255,252,244],LG=wk?[110,64,60]:[226,220,200];
  // 脚（4対）：泳ぐときは大きくかく
  for(let k=0;k<4;k++)for(const sd of[-1,1]){const ph=tt*(wk?.8:5)*(.3+sw)+k*1.3+(sd>0?1.5:0),bx=x+sd*2-d*(k-1.5)*1.6,kx=bx+sd*(4+k*.3),ky=y-1+Math.sin(ph)*1.5*sw,fx=kx+sd*2+Math.cos(ph)*2*sw,fy=y+4+Math.sin(ph+1)*1.2;
    line(bx,y+1,kx,ky,(px,py)=>aP(px,py,LG));line(kx,ky,fx,fy,(px,py)=>aP(px,py,LG))}
  // 胴（こうら）
  for(let dy=-3;dy<=3;dy++)for(let dx=-5;dx<=5;dx++){if(dx*dx/30+dy*dy/11>1)continue;aP(x+dx,y+dy,dy<-1?BD:dy>1?BS:mix(BD,BS,.4))}
  aP(x+d*4,y-3,[20,20,20]);aP(x+d*3,y-3,[20,20,20]);
  // 毛むくじゃらの長いはさみ（前へ）
  const op=h.grabT!==undefined&&h.grabT<.3?Math.sin(h.grabT/.3*Math.PI):h.held?.2:0;
  for(const sd of[-1,1]){let px=x+d*4,py=y+sd*1.5;for(let i=0;i<11;i++){px+=d*.9;py+=wk?(i<4?.25*sd:.5):sd*(i<4?.5:-.15)*(1+op);aP(px,py,BD);if(i>2&&i%2===0){aP(px,py-1,HR);aP(px,py+1,HR);if(i%4===0){aP(px+d*.5,py-2,HR);aP(px-d*.5,py+2,HR)}}}
    aP(px+d,py-sd*op*2,BD);aP(px+d,py+sd*.5,BS)}
  if(!wk){eP(x+d*12,y,[255,240,220],.08)}}
const _drawC2=drawCreature;drawCreature=function(c,mode){if(c.kind==='yeti')drawYeti(c,mode);else _drawC2(c,mode)};
const _hostA2=hostAnim;hostAnim=function(h,dt){if(h.kind==='yeti'){if(Math.abs(h.vx)>.05&&(Math.abs(h.vx)>Math.abs(h.vy)*.7||Math.abs(h.vx)>.3))h.dir=h.vx>0?1:-1;h.grabT=(h.grabT===undefined?9:h.grabT)+dt;if(!hostHit(h,h.x,h.y+1.5))h.vy+=.016;h.gx=h.x+(h.dir||1)*15;h.gy=h.y;h.ang=(h.dir||1)<0?Math.PI:0}else _hostA2(h,dt)};

/* ---------- 熱水域：熱・噴き出す煙・溶岩の光・揺らぎ ---------- */
const inVolc=(x,y)=>y>4604&&x>720&&x<1920;
const VENTS2=[];for(const x of[1574,1500,1428,1378,1292]){const fy=floorBelow(x,4690);VENTS2.push({x,y:fy,ph:R()*7,st:0,hit:false})}
const LAVA=[];for(let x=1290;x<1366;x+=2){const fy=floorBelow(x,4700);if(fy<4795)LAVA.push([x,fy])}
const VLIFE={lob:[],snail:[],shrimp:[],tubes:[],muss:[]};
for(const v of VENTS2){for(let k=0;k<5;k++){const x=v.x+(R()-.5)*30;VLIFE.lob.push({x,y:floorBelow(x,v.y-20)-1,ph:R()*6})}for(let k=0;k<10;k++)VLIFE.shrimp.push({v,a:R()*6.283,r:6+R()*16,h:10+R()*30,sp:(R()<.5?-1:1)*(.6+R())})
  const n=1+(R()*2|0);for(let i=0;i<n;i++){const x=Math.round(v.x+(R()<.5?-1:1)*(16+i*5)),y=floorBelow(x,v.y-25);VLIFE.tubes.push({x,y,h:7+R()*12,ph:R()*6})}}
for(let k=0;k<6;k++){const x=1250+R()*540,y=floorBelow(x,4700);if(inVolc(x,y-4))VLIFE.snail.push({x,y:y-1,vx:(R()<.5?-1:1)*.03})}
for(let k=0;k<26;k++){const x=1250+R()*540,y=floorBelow(x,4700);if(inVolc(x,y-4)&&y<4775)VLIFE.muss.push([x,y-1,R()<.5])}
let heatT=0;

/* ---------- 熱水の噴出口：大きな煙突。噴き出す前は強いオレンジで点滅。噴出は大きな泡と煙が勢いよく ---------- */
const VPT=[],VEMB=[];
function ventSpew(v,dt){
  for(let k=0;k<2;k++)if(R()<.9)VPT.push({k:'b',x:v.x+(R()-.5)*7,y:v.y-16,vx:(R()-.5)*.5,vy:-2.6-R()*2.2,ay:-.035,r:1.6+R()*3.2,l:1.8+R()*.6,ph:R()*6});
  if(R()<.75)VPT.push({k:'s',x:v.x+(R()-.5)*6,y:v.y-17,vx:(R()-.5)*.7,vy:-1.5-R()*1.4,ay:-.01,r:3+R()*3,gr:.1+R()*.06,l:2.4+R()*1,ph:R()*6});
  if(R()<.5)VPT.push({k:'e',x:v.x+(R()-.5)*5,y:v.y-17,vx:(R()-.5)*1.2,vy:-2.8-R()*2.4,ay:.012,r:1,l:1+R()*.7,ph:0})}
function ventParticlesUpdate(dt){for(let i=VPT.length-1;i>=0;i--){const p=VPT[i];p.l-=dt;p.x+=p.vx+Math.sin(t*3+p.ph)*.12;p.y+=p.vy;p.vy+=p.ay;p.vy*=p.k==='e'?.99:.985;if(p.k==='s')p.r+=p.gr;if(p.l<=0||solidM(p.x,p.y))VPT.splice(i,1)}
  if(VPT.length>700)VPT.splice(0,VPT.length-700)}
function ventDraw(v){const st=v.st,fl=st===1?.5+.5*Math.sin(t*16):0,hot=st===2?1:st===1?.35+.65*fl:.12;
  /* 煙突の本体：下が太い岩の山。縁と割れ目が熱で光る */
  for(let y=0;y<18;y++){const hw=Math.round(9-y*.28)+(y<3?2:0);for(let x=-hw;x<=hw;x++){const ed=Math.abs(x)>=hw-1,n=h1(x*7+y*13+v.x);
      const c=ed?[26,22,22]:y>14?[88,54,40]:n>.8?[84,66,58]:[52+((n*30)|0),42+((n*20)|0),38];aP(v.x+x,v.y-y,c)}}
  for(let y=1;y<16;y+=3)for(const q of[-1,1]){const x=v.x+q*(2+((y*5)%4));eP(x,v.y-y,[255,120,40],.25+.6*hot);aP(x,v.y-y,[170,70,30])}
  /* 噴出口の縁 */
  for(let x=-5;x<=5;x++){aP(v.x+x,v.y-18,[36,28,26]);eP(v.x+x,v.y-18,[255,140,50],(.25+.9*hot)*(1-Math.abs(x)/7))}
  for(let x=-3;x<=3;x++){aP(v.x+x,v.y-19,[255,150+(st?60:0),60]);eP(v.x+x,v.y-19,[255,130,40],.4+1.1*hot)}
  const g=st===2?1:st===1?.4+.9*fl:.15;
  L(v.x,v.y-18,34+g*46,[255,110,36],.28+g*.6);if(st===1)L(v.x,v.y-18,70,[255,150,60],.55*fl);
  if(st===1){for(let k=0;k<5;k++)aP(v.x+(R()-.5)*8,v.y-20-R()*5,[255,200+(R()*55|0),120]);if(R()<.3)VPT.push({k:'e',x:v.x+(R()-.5)*6,y:v.y-19,vx:(R()-.5)*.6,vy:-1+R()*-.8,ay:.01,r:1,l:.8,ph:0})}
  else if(st===0&&R()<.04)VPT.push({k:'b',x:v.x+(R()-.5)*5,y:v.y-19,vx:0,vy:-.6,ay:0,r:1+R(),l:1.6,ph:R()*6})}
function ventParticlesDraw(){
  for(const p of VPT){if(!vis(p.x,p.y,12))continue;
    if(p.k==='s'){const a=Math.min(.7,p.l*.5),R2=Math.ceil(p.r);for(let dy=-R2;dy<=R2;dy++)for(let dx=-R2;dx<=R2;dx++)if(dx*dx+dy*dy<=p.r*p.r)aMul(p.x+dx,p.y+dy,1-a*(.55+.35*h1(dx*5+dy*9+p.ph)))}
    else if(p.k==='e'){aP(p.x,p.y,[255,190,90]);eP(p.x,p.y,[255,150,50],.9*Math.min(1,p.l))}
    else{const r=p.r,a=Math.min(1,p.l*.8);for(let th=0;th<6.2832;th+=.55/Math.max(1,r*.7)){const bx=p.x+Math.cos(th)*r,by=p.y+Math.sin(th)*r;aP(bx,by,[190,150,130]);eP(bx,by,[255,190,140],.5*a)}
      eP(p.x-r*.4,p.y-r*.4,[255,255,255],.9*a);if(r>2.4)eP(p.x,p.y,[255,160,100],.12*a)}}}
/* 熱水域の空気：赤い熱、床の溶岩の筋、舞う火の粉 */
const VFLO=[];{for(let x=700;x<1900;x+=9){const fy=floorBelow(x,4700);if(fy>4640&&fy<4800&&!solidM(x,fy-3))VFLO.push([x,fy])}}
function volcAmbientDraw(){
  for(let i=0;i<VFLO.length;i++){const f=VFLO[i];if(!vis(f[0],f[1],40))continue;const fl=.55+.45*Math.sin(t*1.7+i*1.3);
    eP(f[0],f[1]-1,[255,110,40],.35+.35*fl);if(i%3===0){aP(f[0],f[1]-1,[200,70,30]);L(f[0],f[1]-5,34,[255,85,30],.22+.12*fl)}if(i%5===1)L(f[0],f[1]-30,60,[255,60,30],.1)}
  if(R()<.35&&(cy+H>4600)){const x=cx+R()*W,y=cy+H*(.4+R()*.6);if(inVolc(x,y)&&!solidM(x,y))VEMB.push({x,y,vx:(R()-.5)*.3,vy:-.25-R()*.35,l:2+R()*2,ph:R()*6})}
  for(let i=VEMB.length-1;i>=0;i--){const e=VEMB[i];e.l-=.016;e.x+=e.vx+Math.sin(t*2+e.ph)*.15;e.y+=e.vy;if(e.l<=0||solidM(e.x,e.y)){VEMB.splice(i,1);continue}if(vis(e.x,e.y,3)){aP(e.x,e.y,[255,170,70]);eP(e.x,e.y,[255,120,40],.8*Math.min(1,e.l))}}}
function volcUpdate(dt){ventParticlesUpdate(dt);
  for(const v of VENTS2){v.ph+=dt;const c=v.ph%6.5;v.st=c<3.4?0:c<4.9?1:2;if(v.st!==2)v.hit=false;
    if(v.st===2&&vis(v.x,v.y,200)){ventSpew(v,dt);
      if(host&&!v.hit&&inv<=0&&Math.abs(host.x-v.x)<15&&host.y<v.y&&host.y>v.y-95){v.hit=true;inv=1.2;host.hp--;host.rg=0;host.vy-=2;host.vx+=(host.x>v.x?1:-1)*1.5;flash=.5;flc=[255,140,60];shake=Math.max(shake,5);tone(90,.5,.15,'sawtooth',50);if(host.hp<=0)hostDown(true)}
      if(v.st===2&&c-dt<4.9)tone(70,1.2,.06,'sawtooth',40)}}
  // ユノハナガニ以外は熱でどんどん弱る
  if(host&&state==='play'&&inVolc(host.x,host.y)&&host.kind!=='yeti'){heatT+=dt;if(heatT>.9){heatT=0;host.hp--;host.rg=0;flash=.35;flc=[255,120,50];tone(200,.3,.08,'square',120);if(host.hp<=0)hostDown(true)}}else heatT=0;
  for(const s of VLIFE.snail){s.x+=s.vx;const f=floorBelow(s.x,s.y-6);if(Math.abs(f-1-s.y)>3)s.vx=-s.vx;else s.y=f-1}}
function volcDraw(){if(cy+H<4600||cx+W<720||cx>1920)return;
  for(const[x,y]of LAVA){if(!vis(x,y,4))continue;const f=.6+.4*Math.sin(t*2+x*.3);aP(x,y-1,[255,120,40]);aP(x+1,y-1,[255,160,60]);eP(x,y-1,[255,110,40],.9*f);eP(x,y-2,[255,90,30],.3*f);if(x%14===0)L(x,y-4,30,[255,110,40],.45*f)}
  for(const m of VLIFE.muss)if(vis(m[0],m[1],4)){aP(m[0],m[1],[40,36,44]);aP(m[0]+1,m[1],[60,54,66]);if(m[2])eP(m[0],m[1]-1,[255,200,150],.1)}
  for(const tb of VLIFE.tubes){if(!vis(tb.x,tb.y,30))continue;for(let i=0;i<tb.h;i++){const sx=Math.sin(t*.7+tb.ph)*.2*i/tb.h;aP(tb.x+sx,tb.y-1-i,i%3?[234,228,214]:[190,182,166]);aP(tb.x+sx+1,tb.y-1-i,[176,170,156])}const tx=tb.x+Math.sin(t*.7+tb.ph)*.2,ty=tb.y-1-tb.h;for(let j=0;j<3;j++)for(const q of[-1,0,1]){aP(tx+q,ty-j,[220,36,40]);eP(tx+q,ty-j,[255,60,50],.25)}}
  for(const l of VLIFE.lob){if(!vis(l.x,l.y,6))continue;const tw=Math.sin(t*4+l.ph)>.9?1:0;aP(l.x,l.y,[240,236,226]);aP(l.x+1,l.y,[230,226,214]);aP(l.x-1,l.y+tw,[250,250,244]);aP(l.x,l.y+1,[250,250,244]);aP(l.x+2,l.y-1,[236,230,218])}
  for(const s of VLIFE.snail)if(vis(s.x,s.y,4)){aP(s.x,s.y,[30,30,36]);aP(s.x+1,s.y,[50,50,60]);aP(s.x,s.y-1,[70,70,84]);eP(s.x,s.y-1,[180,200,255],.06)}
  for(const sh of VLIFE.shrimp){const v=sh.v;if(!vis(v.x,v.y,60))continue;sh.a+=sh.sp*.02;const x=v.x+Math.cos(sh.a)*sh.r,y=v.y-sh.h+Math.sin(sh.a*1.3)*4;aP(x,y,[230,200,190]);eP(x,y,[255,220,200],.05)}
  for(const v of VENTS2){if(!vis(v.x,v.y,130))continue;ventDraw(v)}
  ventParticlesDraw();volcAmbientDraw();
  for(const d of dust)if(d.smoke&&vis(d.x,d.y,4))aMul(d.x,d.y,.6)}
/* 熱で揺らぐ画面（出力画像の行を少しずつずらす） */
let HROW=null;
function heatFX(o){if(cy+H<4600||cx+W<720||cx>1920)return;for(let y=0;y<H;y++){const k=clamp((cy+y-4585)/55,0,1);if(k<=0)continue;for(let x=0;x<W;x++){const wx=cx+x;if(wx<705||wx>1915)continue;const kk=k*clamp((wx-705)/40,0,1)*clamp((1915-wx)/40,0,1),i=(y*W+x)*4;o[i]=Math.min(255,o[i]*(1+.32*kk)+16*kk);o[i+1]*=1-.15*kk;o[i+2]*=1-.42*kk}}if(!HROW||HROW.length!==W*4)HROW=new Uint8ClampedArray(W*4);
  for(let y=0;y<H;y++){if(cy+y<4600)continue;const s=Math.round(Math.sin(t*5+(cy+y)*.32)*1.3);if(!s)continue;const r=y*W*4;HROW.set(o.subarray?o.subarray(r,r+W*4):o.slice(r,r+W*4));for(let x=0;x<W;x++){const sx=clamp(x-s,0,W-1);o[r+x*4]=HROW[sx*4];o[r+x*4+1]=HROW[sx*4+1];o[r+x*4+2]=HROW[sx*4+2]}}}

/* 東の祠：石の台座と柱、青白い灯り。入り口は大きな石でふさがれている */
function shrineDraw(){const S=G.shrine;if(!S||!vis(S.x,S.y,140))return;const fy=S.y;
  for(let y=0;y<7;y++)for(let x=-12;x<=12;x++){const ed=Math.abs(x)>=11||y===6,pn=(x+y)%6===0;aP(S.x+x,fy-6+y,ed?[64,72,76]:pn?[94,102,106]:[110,120,124])}
  for(let x=-14;x<=14;x++){aP(S.x+x,fy-7,[134,144,148]);aP(S.x+x,fy-8,[88,96,100])}
  for(const sx of[-56,56])for(let y=0;y<46;y++)for(let x=-4;x<=4;x++){const ed=Math.abs(x)===4;aP(S.x+sx+x,fy-y,ed?[66,74,78]:(y%8===0?[84,92,96]:[108,118,122]));if(y<44&&Math.abs(x)<2&&y%6===3)eP(S.x+sx+x,fy-y,[150,255,230],.35+.2*Math.sin(t*2+sx))}
  for(const sx of[-56,56])for(let x=-6;x<=6;x++){aP(S.x+sx+x,fy-46,[132,142,146]);aP(S.x+sx+x,fy-47,[90,98,102])}
  for(const sx of[-56,56])L(S.x+sx,fy-40,40,[130,235,225],.22+.05*Math.sin(t*1.7+sx));
  L(S.x,fy-24,90,[120,220,215],.14)}
const _volcDraw=volcDraw;volcDraw=function(){_volcDraw();shrineDraw()};
